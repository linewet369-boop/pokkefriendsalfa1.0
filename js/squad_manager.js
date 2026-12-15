/**
 * js/squad_manager.js
 * MÓDULO AISLADO: SquadManager (Sistema Táctico de Escuadrón, Sinergias y Reclutamiento)
 * 
 * Cumple estrictamente con AI_RULES.md:
 * - 100% modular, desacoplado del engine monolítico.
 * - Sin mutar ni romper el audio GBA ni los sprites existentes.
 * - Procedural Canvas 2D: sombreado suave, brillo aditivo ('lighter'), screen shake.
 * - Límite de 60 FPS estricto (pooling de partículas y efectos locales).
 * 
 * Cuatro Pilares del Módulo:
 * 1. RECLUTAMIENTO POR SUPERMINIJEFE (min 5, 10, 15):
 *    - Si pierde contra el Superminijefe, la run NO termina (jugador revivido con 50% HP, boss escapa sin recompensa).
 *    - Si gana, modal con 2 opciones:
 *      a) "Reclutar Pokkefriend": elige 1 de 2 integrantes aleatorios que aún no estén en el equipo.
 *      b) "Pasar y Potenciar": +1 nivel inmediato y +150 monedas/fama.
 * 2. LEVEL-UP TÁCTICO & CURVA DE DIFICULTAD (TOPE DE 3 HUECOS):
 *    - Cada integrante equipa un MÁXIMO de 3 habilidades activas por partida.
 *    - Llenos sus 3 huecos, solo salen mejoras para subirlas hasta Nv. 5.
 *    - Nivel 5: Salto masivo de poder ("★ EVOLUCIÓN DEFINITIVA ★").
 *    - Cantidad de cartas: 3 cartas para 1-2 miembros activos; 4 cartas para 3+ miembros.
 * 3. MOTOR DE SINERGIAS CRUZADAS:
 *    - POKKE + CÉSAR ("Pogo Blindado"): CirculoSocial genera púas orbitales perimetrales con daño/nivel de César.
 *    - POKKE + BROOK ("Acople Acuático"): cada pulso de AmplificadorHada emite onda OlasDePlatillo con nivel de Brook.
 *    - FRAN + RANDY ("Estela Eléctrica"): Fran al moverse deja nodos temporales que disparan Cortocircuito con nivel de Randy.
 *    - CÉSAR + BROOK ("Furgoneta Chill"): ModoFurgoneta deja rastro de nubes ColgadoExtremo con nivel de Brook.
 *    - Aviso visual breve ("¡SINERGIA ACTIVADA: [Nombre]!").
 * 4. BANDA COMPLETA (5/5):
 *    - fullBandMode = true: aura grupal conectiva + ataque unificado masivo periódico cada 18s ("¡CONCIERTO DEFINITIVO! ★★★★★").
 */

(function(window) {
  'use strict';

  // Configuración de los 5 integrantes de Pokkefriends
  const BAND_CONFIG = {
    poke: {
      id: 'poke',
      name: 'Pokke',
      role: 'Voz Principal (Hada)',
      color: '#ff2a85',
      weaponClass: 'PokkeMainWeapon',
      skillIds: ['skill_yaringan', 'skill_circulo_social', 'skill_amplificador_hada'],
      avatarShape: 'poke',
      desc: 'Control de multitudes, auras de resonancia sónica y buffs de grupo.',
      buffLabel: '+15 HP Máx · +10% Vel. Ataque · +6% Crítico',
      squadBuff: { maxHpFlat: 15, atkSpdPct: 0.10, critChance: 0.06 }
    },
    cesar: {
      id: 'cesar',
      name: 'César',
      role: '1ra Guitarra Solista (Lucha)',
      color: '#cd6133',
      weaponClass: 'CesarMainWeapon',
      skillIds: ['skill_modo_furgoneta', 'skill_pua_sismica', 'skill_estereo_blindado'],
      avatarShape: 'cesar',
      desc: 'Daño físico contundente, grietas tectónicas y embestida con la furgoneta.',
      buffLabel: '+14% Daño Global · +5 Armadura',
      squadBuff: { dmgPct: 0.14, armor: 5 }
    },
    brock: {
      id: 'brock',
      name: 'Brook',
      role: 'Batería & Percusión (Agua)',
      color: '#00d2d3',
      weaponClass: 'BrookMainWeapon',
      skillIds: ['skill_cruzada', 'skill_colgado_extremo', 'skill_olas_platillo'],
      avatarShape: 'brock',
      desc: 'Ritmos acuáticos de choque, nubes de ralentización y empuje de platillos.',
      buffLabel: '+25 HP Máx · +6 Armadura · +8% Área',
      squadBuff: { maxHpFlat: 25, armor: 6, areaPct: 0.08 }
    },
    fran: {
      id: 'fran',
      name: 'Fran',
      role: 'Sintetizadores & Teclados (Psíquico)',
      color: '#9b5de5',
      weaponClass: 'FranMainWeapon',
      skillIds: ['skill_locura_cosmica', 'skill_inspiracion_lotus', 'skill_sinte_astral'],
      avatarShape: 'fran',
      desc: 'Velocidad psíquica vertiginosa, pétalos Lotus y acordes astrales de sintetizador.',
      buffLabel: '+14% Área · -9% Enfriamiento · +5% Vel.',
      squadBuff: { areaPct: 0.14, cooldownPct: 0.09, speedPct: 0.05 }
    },
    randy: {
      id: 'randy',
      name: 'Randy',
      role: '2da Guitarra & Overclock (Planta)',
      color: '#2ed573',
      weaponClass: 'RandyMainWeapon',
      skillIds: ['skill_acorde_espinoso', 'skill_fotosintesis_sonora', 'skill_resonancia_vegetal'],
      avatarShape: 'randy',
      desc: 'Hojas afiladas de alta precisión, pulsos curativos y espinas botánicas.',
      buffLabel: '+10% Velocidad · +1.2 HP/s · +6% Crítico',
      squadBuff: { speedPct: 0.10, regen: 1.2, critChance: 0.06 }
    }
  };

  // Posiciones de formación relativas al líder (diamante amplio para banda 5/5 sin solapamientos)
  const FORMATION_OFFSETS = [
    { x: 0, y: 0 },
    { x: -64, y: 38 },
    { x: 64, y: 38 },
    { x: -78, y: -32 },
    { x: 78, y: -32 }
  ];

  // ============================================================================
  // CONFIGURACIÓN DE EVOLUCIÓN DE BANDA COMPLETA (5/5 ROSTREMKRAN)
  // Armas y Habilidades compactas (Máx Nv.3) que escalan con TODO lo ya subido
  // ============================================================================
  const FULLBAND_WEAPONS_CONFIG = {
    band_pentagrama: {
      id: 'band_pentagrama',
      name: 'Sinfonía del Pentagrama',
      icon: '⭐🎸',
      color: '#ffea00',
      subtitle: 'Ataque Grupal 5/5 · Estrella Láser & Ondas',
      desc: 'Une a los 5 miembros con rayos dorados en estrella de 5 puntas que queman enemigos + ondas sónicas coordinadas.',
      maxLevel: 3
    },
    band_meteoro_recital: {
      id: 'band_meteoro_recital',
      name: 'Pogo Meteorito 5/5',
      icon: '☄️🥁',
      color: '#ff2a85',
      subtitle: 'Ataque Grupal 5/5 · Salva de 5 Meteoros',
      desc: 'Los 5 canalizan meteoritos elementales sincronizados sobre Jefes y hordas dejando cráteres armónicos en llamas.',
      maxLevel: 3
    },
    band_caravana_cosmica: {
      id: 'band_caravana_cosmica',
      name: 'Caravana Cósmica 5/5',
      icon: '🌠🎹',
      color: '#00f3ff',
      subtitle: 'Ataque Grupal 5/5 · Acordes Rebotantes + Orbes',
      desc: 'Los 5 disparan ráfagas de acordes perseguidores multicolor que rebotan entre enemigos + 5 orbes orbitales.',
      maxLevel: 3
    }
  };

  const FULLBAND_SKILLS_CONFIG = {
    bskill_armonia_total: {
      id: 'bskill_armonia_total',
      name: 'Armonía Total 5/5',
      icon: '💖🎶',
      color: '#2ed573',
      maxLevel: 3,
      getDesc: (lvl) => lvl === 1
        ? '+4 HP/s, +12% Vel/Área y ralentiza enemigos cercanos.'
        : (lvl === 2 ? '+7 HP/s, +20% Vel/Área y aura ralentizadora fuerte.' : 'MÁX: +12 HP/s, +30% Vel/Área y campo de calma sónica.')
    },
    bskill_bis_sincronizado: {
      id: 'bskill_bis_sincronizado',
      name: 'Bis Sincronizado 5/5',
      icon: '⚡🎸',
      color: '#a29bfe',
      maxLevel: 3,
      getDesc: (lvl) => lvl === 1
        ? 'Cada 3.2s los 5 lanzan cadenas eléctricas (7 objetivos + aturde).'
        : (lvl === 2 ? 'Cada 2.4s cadenas de alto voltaje (11 objetivos + +40% daño).' : 'MÁX: Cada 1.7s descarga masiva a 16 enemigos y Jefes.')
    },
    bskill_fiebre_estadio: {
      id: 'bskill_fiebre_estadio',
      name: 'Fiebre de Estadio 5/5',
      icon: '🔥🎤',
      color: '#ff9f43',
      maxLevel: 3,
      getDesc: (lvl) => lvl === 1
        ? '+30% recarga Ultimate, +8% Crít y olas doradas anti-Jefe.'
        : (lvl === 2 ? '+55% recarga Ultimate, +14% Crít y doble ola perforante.' : 'MÁX: +90% recarga Ultimate, +22% Crít y ráfaga estelar x1.45 vs Jefes.')
    }
  };

  class SquadManagerClass {
    constructor() {
      this.game = null;
      this.leader = null;
      this.members = []; // Array of { id, name, role, color, weapon, skills, equippedSkillIds, x, y, walkCycle, facingRight, targetOffset }
      this.fullBandMode = false;
      this.fullBandBuffApplied = false;
      this.pendingFullBandChoice = false;
      this.fullBandChoiceShown = false;
      this.bandWeapon = null;
      this.bandSkills = [];
      this.bandMasteryCounts = {};
      this._armoniaAppliedLvl = 0;
      this._fiebreAppliedLvl = 0;

      // Pools visuales/combate de Banda Completa (con tope estricto 60 FPS)
      this._bandWeaponCooldownTimer = 0.45;
      this._bandSkillBisTimer = 1.0;
      this._bandSkillFiebreTimer = 1.2;
      this._armoniaHealAcc = 0;
      this._bandWispsAngle = 0;
      this._bandWaves = [];
      this._bandMeteors = [];
      this._bandCraters = [];
      this._bandProjectiles = [];
      this._bandChains = [];
      this._bandPentagramFlash = 0;
      this._cachedFullBandResonance = null;

      // Timer para ataque unificado masivo (5/5)
      this.fullBandTimer = 18.0;
      this.fullBandCooldown = 18.0;
      this.fullBandCharging = false;
      this.fullBandChargeTimer = 0;

      // Estado de Sinergias Desbloqueadas
      this.synergies = {
        pogo_blindado: {
          id: 'pogo_blindado',
          name: 'Pogo Blindado',
          pair: ['poke', 'cesar'],
          color: '#ff4757',
          unlocked: false,
          desc: 'CirculoSocial genera púas orbitales con daño de César.',
          orbitalSpikes: [],
          orbitAngle: 0
        },
        acople_acuatico: {
          id: 'acople_acuatico',
          name: 'Acople Acuático',
          pair: ['poke', 'brock'],
          color: '#00d2d3',
          unlocked: false,
          desc: 'AmplificadorHada emite ondas OlasDePlatillo de Brook.',
          waves: []
        },
        estela_electrica: {
          id: 'estela_electrica',
          name: 'Estela Eléctrica',
          pair: ['fran', 'randy'],
          color: '#2ed573',
          unlocked: false,
          desc: 'Fran deja nodos que disparan rayos Cortocircuito de Randy.',
          nodes: [],
          dropTimer: 0
        },
        furgoneta_chill: {
          id: 'furgoneta_chill',
          name: 'Furgoneta Chill',
          pair: ['cesar', 'brock'],
          color: '#48dbfb',
          unlocked: false,
          desc: 'ModoFurgoneta deja nubes ColgadoExtremo de Brook.',
          clouds: []
        },
        marea_psicodelica: {
          id: 'marea_psicodelica',
          name: 'Marea Psicodélica',
          pair: ['brock', 'fran'],
          color: '#9b5de5',
          unlocked: false,
          desc: 'Olas de Brook desatan distorsiones psíquicas de Fran que explotan al contacto.',
          distortions: []
        },
        polinizacion_sonica: {
          id: 'polinizacion_sonica',
          name: 'Polinización Sónica',
          pair: ['poke', 'randy'],
          color: '#26de81',
          unlocked: false,
          desc: 'Aura sónica de Pokke dispara ráfagas de hojas afiladas con daño de Randy.',
          leaves: [],
          shootTimer: 0
        },
        riff_cuantico: {
          id: 'riff_cuantico',
          name: 'Riff Cuántico Sísmico',
          pair: ['cesar', 'fran'],
          color: '#e056fd',
          unlocked: false,
          desc: 'César + Fran: cada riff abre fracturas gravitatorias psíquicas que atraen y dañan hordas.',
          vortices: [],
          timer: 0
        },
        sobrecarga_tectonica: {
          id: 'sobrecarga_tectonica',
          name: 'Sobrecarga Tectónica',
          pair: ['cesar', 'randy'],
          color: '#ff9f43',
          unlocked: false,
          desc: 'César + Randy: descargas marciales y raíces encadenan rayos tectónicos entre 4 enemigos.',
          chains: [],
          timer: 0
        },
        tormenta_hidroponica: {
          id: 'tormenta_hidroponica',
          name: 'Tormenta Hidropónica',
          pair: ['brock', 'randy'],
          color: '#1dd1a1',
          unlocked: false,
          desc: 'Brock + Randy: las olas riegan brotes botánicos generando géiseres curativos que ralentizan.',
          geysers: [],
          timer: 0
        },
        eco_astral: {
          id: 'eco_astral',
          name: 'Eco Astral Hipnótico',
          pair: ['poke', 'fran'],
          color: '#ff79c6',
          unlocked: false,
          desc: 'Poke + Fran: voces estelares refractan prismas teledirigidos que marcan con Yaringan.',
          prisms: [],
          timer: 0
        }
      };

      this._skillMatrixTimer = 2.0;

      // Banner visual flotante para avisos de sinergia y reclutamiento
      this.banner = {
        title: '',
        subtitle: '',
        color: '#00f3ff',
        timer: 0,
        maxTime: 3.5
      };

      // Superminijefe actualmente activo para la mecánica de rescate
      this.activeSuperBoss = null;
    }

    /**
     * Inicializa el escuadrón con el personaje elegido por el jugador
     */
    init(game) {
      this.game = game;
      this.leader = game.player;
      this.members = [];
      this.fullBandMode = false;
      this.fullBandBuffApplied = false;
      this.pendingFullBandChoice = false;
      this.fullBandChoiceShown = false;
      this.bandWeapon = null;
      this.bandSkills = [];
      this.bandMasteryCounts = {};
      this._armoniaAppliedLvl = 0;
      this._fiebreAppliedLvl = 0;
      this._bandWeaponCooldownTimer = 0.45;
      this._bandSkillBisTimer = 1.0;
      this._bandSkillFiebreTimer = 1.2;
      this._armoniaHealAcc = 0;
      this._bandWispsAngle = 0;
      this._bandWaves = [];
      this._bandMeteors = [];
      this._bandCraters = [];
      this._bandProjectiles = [];
      this._bandChains = [];
      this._bandPentagramFlash = 0;
      this._cachedFullBandResonance = null;
      this.fullBandTimer = this.fullBandCooldown;
      this.fullBandCharging = false;
      this.activeSuperBoss = null;

      // Reset sinergias
      for (const k in this.synergies) {
        this.synergies[k].unlocked = false;
        if (this.synergies[k].orbitalSpikes) this.synergies[k].orbitalSpikes = [];
        if (this.synergies[k].waves) this.synergies[k].waves = [];
        if (this.synergies[k].nodes) this.synergies[k].nodes = [];
        if (this.synergies[k].clouds) this.synergies[k].clouds = [];
        if (this.synergies[k].distortions) this.synergies[k].distortions = [];
        if (this.synergies[k].leaves) this.synergies[k].leaves = [];
        if (this.synergies[k].vortices) this.synergies[k].vortices = [];
        if (this.synergies[k].chains) this.synergies[k].chains = [];
        if (this.synergies[k].geysers) this.synergies[k].geysers = [];
        if (this.synergies[k].prisms) this.synergies[k].prisms = [];
      }

      // Normalizar ID del personaje (por ejemplo 'poke_v2' o 'pokke' -> 'poke')
      const rawCharId = (this.leader && this.leader.characterId) ? this.leader.characterId : 'poke';
      const normId = this._normalizeCharId(rawCharId);
      const cfg = BAND_CONFIG[normId] || BAND_CONFIG.poke;

      // El líder es el primer integrante del escuadrón
      this.members.push({
        id: normId,
        name: cfg.name,
        role: cfg.role,
        color: cfg.color,
        isLeader: true,
        entity: this.leader,
        weapon: (this.leader.weapons && this.leader.weapons[0]) || null,
        skills: this.leader.skills || [],
        equippedSkillIds: (this.leader.skills || []).map(s => s.id),
        x: this.leader.x,
        y: this.leader.y,
        walkCycle: 0,
        facingRight: true,
        targetOffset: FORMATION_OFFSETS[0]
      });

      // MODO SOLISTA: Estadísticas 100% normales sin buffs artificiales
      this.isSoloMode = (this.members.length === 1);
      this.soloBuffApplied = false;

      this._checkSynergies();
    }

    _normalizeCharId(charId) {
      if (!charId) return 'poke';
      const c = charId.toLowerCase();
      if (c.includes('poke')) return 'poke';
      if (c.includes('cesar')) return 'cesar';
      if (c.includes('brock') || c.includes('brook')) return 'brock';
      if (c.includes('fran')) return 'fran';
      if (c.includes('randy') || c.includes('lucas')) return 'randy';
      return 'poke';
    }

    hasMember(charId) {
      const norm = this._normalizeCharId(charId);
      return this.members.some(m => m.id === norm);
    }

    getMember(charId) {
      const norm = this._normalizeCharId(charId);
      return this.members.find(m => m.id === norm);
    }

    getActiveCount() {
      return this.members.length;
    }

    /**
     * Regla de cartas:
     * 3 cartas si hay 1 o 2 integrantes; 4 cartas si hay 3 o más.
     */
    getCardCount() {
      return this.members.length >= 3 ? 4 : 3;
    }

    /**
     * Recluta un nuevo integrante al escuadrón
     */
    recruitMember(charId) {
      const norm = this._normalizeCharId(charId);
      if (this.hasMember(norm) || this.members.length >= 5) return false;

      const cfg = BAND_CONFIG[norm];
      if (!cfg) return false;

      // Instanciar arma principal autónoma siempre desde nivel 1 / etapa 1 (sin heredar evoluciones del líder)
      let weaponInstance = null;
      try {
        const WClass = window[cfg.weaponClass];
        if (typeof WClass === 'function') {
          weaponInstance = new WClass();
          weaponInstance.stage = 1;
          weaponInstance.level = 1;
          weaponInstance.isEvolved = false;
          weaponInstance.stage3Variant = null;
        }
      } catch (err) {
        console.warn('[SquadManager] No se pudo instanciar arma para', norm, err);
      }

      const offset = FORMATION_OFFSETS[this.members.length] || { x: 0, y: 0 };
      const newMember = {
        id: norm,
        name: cfg.name,
        role: cfg.role,
        color: cfg.color,
        isLeader: false,
        stats: {
          hp: 200,
          maxHp: 200,
          damageMult: 1.0,
          areaMult: 1.0,
          cooldownMult: 1.0,
          speedMult: 1.0,
          critChance: 0.05,
          critMult: 1.5,
          skillDmgPct: 0
        },
        weapon: weaponInstance,
        skills: [],
        equippedSkillIds: [],
        evolutionStage: (this.leader && this.leader.evolutionStage) ? this.leader.evolutionStage : 0,
        _permDmgBonus: 0,
        _permAreaBonus: 0,
        x: this.leader ? this.leader.x + offset.x : 0,
        y: this.leader ? this.leader.y + offset.y : 0,
        walkCycle: 0,
        setSkillBonus(slotKey, stat, value) {
          if (!this._skillBonuses) this._skillBonuses = {};
          this._skillBonuses[slotKey] = { stat, value };
          const mgr = (typeof window !== 'undefined') ? window.SquadManager : null;
          if (mgr && mgr.leader && typeof mgr.leader.setSkillBonus === 'function') {
            const shareFactor = (stat === 'dodgeChance') ? 0.65 : 1.0;
            mgr.leader.setSkillBonus('comp_' + this.id + '_' + slotKey, stat, value * shareFactor);
          }
        },
        addStatBonus(stat, delta) {
          if (!this.stats) return;
          if (stat === 'dmgPct') this._permDmgBonus = (this._permDmgBonus || 0) + delta;
          else if (stat === 'areaPct') this._permAreaBonus = (this._permAreaBonus || 0) + delta;
          const mgr = (typeof window !== 'undefined') ? window.SquadManager : null;
          if (mgr && mgr.leader && typeof mgr.leader.addStatBonus === 'function') {
            mgr.leader.addStatBonus(stat, delta * 0.5);
          }
        },
        heal(amount) {
          if (!amount || amount <= 0) return 0;
          const before = this.stats ? (this.stats.hp || 0) : 0;
          if (this.stats) this.stats.hp = Math.min(this.stats.maxHp || 200, before + amount);
          const mgr = (typeof window !== 'undefined') ? window.SquadManager : null;
          if (mgr && mgr.leader && typeof mgr.leader.heal === 'function') {
            return mgr.leader.heal(amount);
          }
          return Math.max(0, (this.stats ? this.stats.hp : 0) - before);
        },
        recalculateStats() {
          const mgr = (typeof window !== 'undefined') ? window.SquadManager : null;
          if (mgr && mgr.leader && typeof mgr.leader.recalculateStats === 'function') {
            mgr.leader.recalculateStats();
          }
        },
        facingRight: this.leader ? this.leader.facingRight : true,
        targetOffset: offset
      };

      this.members.push(newMember);
      this.isSoloMode = (this.members.length === 1);
      this.soloBuffApplied = false;

      // Cada Pokkefriend reclutado otorga bonificaciones permanentes características al grupo/líder
      if (cfg.squadBuff && this.leader && typeof this.leader.addStatBonus === 'function') {
        for (const [bKey, bVal] of Object.entries(cfg.squadBuff)) {
          this.leader.addStatBonus(bKey, bVal);
        }
        if (typeof this.leader.recalculateStats === 'function') {
          this.leader.recalculateStats();
        }
        if (cfg.squadBuff.maxHpFlat && this.leader.stats) {
          this.leader.stats.hp = Math.min(this.leader.stats.maxHp, (this.leader.stats.hp || 0) + cfg.squadBuff.maxHpFlat);
        }
      }

      // Desbloquear carta en álbum si existe
      if (window.CardAlbum && typeof window.CardAlbum.unlockCard === 'function') {
        window.CardAlbum.unlockCard(`${norm}_base`);
      }

      // Notificación visual de bienvenida con su bono de característica
      this.triggerBanner(
        `⭐ ¡${cfg.name.toUpperCase()} SE UNE A LA BANDA! ⭐`,
        cfg.buffLabel ? `Bono Grupal: ${cfg.buffLabel}` : `${cfg.role} listo en formación de combate.`,
        cfg.color,
        4.2
      );

      // Reproducir sonido si está disponible
      if (this.game && this.game.audio && this.game.audio.playLevelUp) {
        this.game.audio.playLevelUp();
      }

      // Efecto de partículas en el nuevo miembro
      if (this.game && this.game.particles && this.game.particles.burst) {
        this.game.particles.burst(newMember.x, newMember.y, 25, cfg.color, 180);
      }

      // Verificar sinergias y banda completa
      this._checkSynergies();
      this._checkFullBand();

      return true;
    }

    /**
     * Evalúa qué elementos de habilidades activas (Poke/César/Brock/Fran/Randy) están mezclados
     * actualmente entre jugador y escuadrón para activar combos de 2, 3, 4 y 5 elementos al instante.
     */
    computeActiveSkillCombos(playerOverride = null) {
      const p = playerOverride || this.leader;
      const skillIds = new Set();
      if (p && Array.isArray(p.skills)) p.skills.forEach(s => { if (s && s.id) skillIds.add(s.id); });
      if (Array.isArray(this.members)) {
        this.members.forEach(m => { if (m && Array.isArray(m.skills)) m.skills.forEach(s => { if (s && s.id) skillIds.add(s.id); }); });
      }
      const hasAny = (keys) => keys.some(k => { for (const id of skillIds) { if (id.includes(k)) return true; } return false; });
      const activeEls = [];
      if (hasAny(['yaringan', 'circulo', 'amplificador']) || (p && (p.characterId === 'poke' || p.characterId === 'poke_v2')) || this.hasMember('poke')) activeEls.push('poke');
      if (hasAny(['furgoneta', 'pua', 'estereo']) || (p && p.characterId === 'cesar') || this.hasMember('cesar')) activeEls.push('cesar');
      if (hasAny(['cruzada', 'colgado', 'olas']) || (p && p.characterId === 'brock') || this.hasMember('brock')) activeEls.push('brock');
      if (hasAny(['locura', 'lotus', 'sinte', 'panadero']) || (p && p.characterId === 'fran') || this.hasMember('fran')) activeEls.push('fran');
      if (hasAny(['espinoso', 'fotosintesis', 'resonancia']) || (p && p.characterId === 'randy') || this.hasMember('randy')) activeEls.push('randy');

      const pairLabels = [];
      for (const k in this.synergies) {
        const syn = this.synergies[k];
        if (activeEls.includes(syn.pair[0]) && activeEls.includes(syn.pair[1])) {
          pairLabels.push(syn.name);
        }
      }
      const tier = activeEls.length;
      const bonusPct = tier >= 5 ? 40 : (tier === 4 ? 28 : (tier === 3 ? 15 : 0));
      return { elements: activeEls, tier, bonusPct, pairLabels, skillCount: skillIds.size };
    }

    _checkSynergies() {
      const comboData = this.computeActiveSkillCombos();
      for (const k in this.synergies) {
        const syn = this.synergies[k];
        const hasA = comboData.elements.includes(syn.pair[0]);
        const hasB = comboData.elements.includes(syn.pair[1]);

        if (hasA && hasB && !syn.unlocked) {
          syn.unlocked = true;
          this.triggerBanner(
            `⚡ ¡SINERGIA ACTIVADA: ${syn.name.toUpperCase()}! ⚡`,
            syn.desc,
            syn.color,
            4.2
          );
          if (this.game && this.game.particles && this.game.particles.burstMusicalNote && this.leader) {
            this.game.particles.burstMusicalNote(this.leader.x, this.leader.y, 8, syn.color);
          }
        }
      }
    }

    /**
     * Calcula el multiplicador de Resonancia de Banda sumando TODAS las armas y
     * habilidades subidas de los integrantes para potenciar los ataques 5/5.
     */
    getBandResonancePower() {
      if (this.bandWeapon && this._cachedFullBandResonance) {
        return this._cachedFullBandResonance;
      }
      let totalPoints = 0;
      for (const m of this.members) {
        if (!m) continue;
        if (m.weapon) {
          const st = Math.max(1, m.weapon.stage || 1);
          const lv = Math.max(1, m.weapon.level || 1);
          totalPoints += (st - 1) * 4 + lv;
        }
        if (Array.isArray(m.skills)) {
          for (const s of m.skills) {
            if (s) totalPoints += Math.max(1, s.level || 1);
          }
        }
      }
      if (this.leader && this.leader.equippedItem) {
        totalPoints += 2;
      }
      const mult = Number((1 + totalPoints * 0.035).toFixed(2));
      return { totalPoints, mult };
    }

    getBandSkill(skillId) {
      return this.bandSkills.find(s => s.id === skillId) || null;
    }

    _syncBandPassiveBonuses() {
      const p = this.leader;
      if (!p) return;
      const armonia = this.getBandSkill('bskill_armonia_total');
      if (armonia) {
        const areaTable = [0, 0.12, 0.20, 0.30];
        const spdTable = [0, 0.12, 0.20, 0.30];
        const curLvl = Math.min(3, Math.max(1, armonia.level || 1));
        if (curLvl > this._armoniaAppliedLvl) {
          const prev = this._armoniaAppliedLvl;
          const dArea = areaTable[curLvl] - areaTable[prev];
          const dSpd = spdTable[curLvl] - spdTable[prev];
          if (typeof p.addStatBonus === 'function') {
            p.addStatBonus('areaPct', dArea);
            p.addStatBonus('atkSpdPct', dSpd);
            p.recalculateStats();
          } else if (p.stats) {
            p.stats.areaMult = (p.stats.areaMult || 1) + dArea;
            p.stats.speedMult = (p.stats.speedMult || 1) + dSpd;
          }
          this._armoniaAppliedLvl = curLvl;
        }
      }
      const fiebre = this.getBandSkill('bskill_fiebre_estadio');
      if (fiebre) {
        const critTable = [0, 0.08, 0.14, 0.22];
        const curLvl = Math.min(3, Math.max(1, fiebre.level || 1));
        if (curLvl > this._fiebreAppliedLvl) {
          const dCrit = critTable[curLvl] - critTable[this._fiebreAppliedLvl];
          if (typeof p.addStatBonus === 'function') {
            p.addStatBonus('critChance', dCrit);
            p.recalculateStats();
          } else if (p.stats) {
            p.stats.critChance = (p.stats.critChance || 0.1) + dCrit;
          }
          this._fiebreAppliedLvl = curLvl;
        }
      }
    }

    selectFullBandWeapon(weaponId) {
      // Snapshot resonance BEFORE clearing individual weapons and skills
      this._cachedFullBandResonance = null;
      const preRes = this.getBandResonancePower();
      this._cachedFullBandResonance = {
        totalPoints: Math.max(12, preRes.totalPoints),
        mult: Number((1 + Math.max(12, preRes.totalPoints) * 0.038).toFixed(2))
      };

      const cfg = FULLBAND_WEAPONS_CONFIG[weaponId] || FULLBAND_WEAPONS_CONFIG.band_pentagrama;
      this.fullBandChoiceShown = true;
      this.pendingFullBandChoice = false;
      this.bandWeapon = {
        id: cfg.id,
        name: cfg.name,
        icon: cfg.icon,
        color: cfg.color,
        level: 1,
        maxLevel: cfg.maxLevel || 3,
        isMaxed: false
      };

      // Desbloquea inmediatamente las 3 nuevas habilidades de Banda (Máx Nv.3)
      this.bandSkills = Object.keys(FULLBAND_SKILLS_CONFIG).map(id => {
        const sc = FULLBAND_SKILLS_CONFIG[id];
        return {
          id: sc.id,
          name: sc.name,
          icon: sc.icon,
          color: sc.color,
          level: 1,
          maxLevel: sc.maxLevel || 3,
          isMaxed: false
        };
      });

      // Al completar la Banda 5/5, todas las armas y habilidades individuales de los Pokkefriends desaparecen
      // para fusionarse en 1 Arma de Equipo + 3 Habilidades de Equipo únicas.
      if (this.leader) {
        if (Array.isArray(this.leader.skills)) {
          this.leader.skills.forEach(s => { if (s && s.activeZones) s.activeZones = []; });
        }
        this.leader.weapons = [];
        this.leader.skills = [];
        if (typeof this.leader.addStatBonus === 'function') {
          this.leader.addStatBonus('maxHpFlat', 65);
          this.leader.recalculateStats();
          if (typeof this.leader.heal === 'function') {
            this.leader.heal(Math.round((this.leader.stats.maxHp || 180) * 0.55));
          }
        } else if (this.leader.stats) {
          this.leader.stats.maxHp = (this.leader.stats.maxHp || 150) + 65;
          this.leader.stats.hp = Math.min(this.leader.stats.maxHp, (this.leader.stats.hp || 100) + Math.round(this.leader.stats.maxHp * 0.55));
        }
      }
      if (Array.isArray(this.members)) {
        this.members.forEach(m => {
          if (!m) return;
          if (Array.isArray(m.skills)) {
            m.skills.forEach(s => { if (s && s.activeZones) s.activeZones = []; });
          }
          m.weapon = null;
          m.skills = [];
          m.equippedSkillIds = [];
        });
      }
      if (this.game && this.game.ui && typeof this.game.ui.updateHUD === 'function' && this.leader) {
        this.game.ui.updateHUD(this.leader, this.game.gameTimer || 0, this.game.spawner ? this.game.spawner.activeBoss : null);
      }

      this._syncBandPassiveBonuses();
      this._bandWeaponCooldownTimer = 0.15;
      this._bandSkillBisTimer = 0.45;
      this._bandSkillFiebreTimer = 0.65;

      const res = this.getBandResonancePower();
      this.triggerBanner(
        `👑 ¡EVOLUCIÓN 5/5: ${cfg.name.toUpperCase()}! 👑`,
        `+3 Habilidades Grupales Nv.1/3 activas · Resonancia x${res.mult}`,
        cfg.color,
        5.0
      );
      if (this.game && this.game.audio && typeof this.game.audio.playPowerUp === 'function') {
        this.game.audio.playPowerUp();
      }
      if (this.game && this.game.particles && typeof this.game.particles.burstMusicalNote === 'function') {
        for (const m of this.members) {
          this.game.particles.burstMusicalNote(m.x, m.y, 6, cfg.color);
        }
      }
      if (this.game && this.game.camera && typeof this.game.camera.shake === 'function') {
        this.game.camera.shake(18, 0.75);
      }
      return this.bandWeapon;
    }

    openFullBandChoiceModal(game) {
      const g = game || this.game;
      if (!this.fullBandMode || this.fullBandChoiceShown || !g) return false;
      this.pendingFullBandChoice = false;

      if (typeof document === 'undefined') {
        this.selectFullBandWeapon('band_pentagrama');
        return false;
      }

      let modal = document.getElementById('fullband-evolution-modal');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'fullband-evolution-modal';
        modal.className = 'overlay-modal hidden';
        modal.style.zIndex = '9999';
        modal.style.justifyContent = 'center';
        modal.style.alignItems = 'center';
        document.body.appendChild(modal);
      } else {
        modal.className = 'overlay-modal';
        modal.style.justifyContent = 'center';
        modal.style.alignItems = 'center';
      }

      const prevState = g.state;
      g.state = 'FULLBAND_MODAL';
      const res = this.getBandResonancePower();

      const cardsHtml = Object.values(FULLBAND_WEAPONS_CONFIG).map((w, idx) => `
        <div class="upgrade-card card-evolution fullband-choice-card" data-fb-weapon="${w.id}" style="position:relative; min-width:230px; max-width:270px; border-color:${w.color}; box-shadow:0 0 22px ${w.color}44; cursor:pointer;">
          <div class="card-key-badge" style="position:absolute; top:10px; right:12px; background:rgba(10,8,20,0.9); border:1.5px solid ${w.color}; border-radius:999px; padding:2px 8px; font-size:11px; font-weight:900; color:#fff;">[${idx + 1}]</div>
          <span class="card-kind-pill" style="color:${w.color}; border-color:${w.color}; background:rgba(0,0,0,0.5);">👑 ARMA GRUPAL 5/5 · MÁX Nv.3</span>
          <div class="card-icon" style="font-size:40px; color:${w.color}; margin:8px 0;">${w.icon}</div>
          <h3 class="card-title" style="color:${w.color}; font-size:17px;">${w.name}</h3>
          <span class="card-subtitle" style="color:#fff; border:1px solid rgba(255,255,255,0.18);">${w.subtitle}</span>
          <p class="card-desc" style="font-size:12.5px; color:#eef2f7;">${w.desc}</p>
          <button class="card-select-btn" style="background:${w.color}; color:#120d1d;">EVOLUCIONAR BANDA [${idx + 1}]</button>
        </div>
      `).join('');

      const skillsPreview = Object.values(FULLBAND_SKILLS_CONFIG).map(s =>
        `<span style="display:inline-flex; align-items:center; gap:5px; padding:5px 10px; border-radius:999px; background:rgba(255,255,255,0.06); border:1px solid ${s.color}88; color:${s.color}; font-size:12px; font-weight:700;">${s.icon} ${s.name} (Nv.1/3)</span>`
      ).join('');

      modal.innerHTML = `
        <div style="background:linear-gradient(155deg, rgba(22,12,42,0.98), rgba(8,6,18,0.99)); border:2px solid #ffea00; border-radius:18px; padding:26px; max-width:920px; width:94%; text-align:center; box-shadow:0 0 55px rgba(255,234,0,0.32);">
          <div style="font-size:12px; font-weight:800; letter-spacing:2px; color:#ffea00; text-transform:uppercase; margin-bottom:4px;">👑 BANDA COMPLETA DE ROSTREMKRAN (5/5)</div>
          <h2 style="margin:0 0 8px 0; color:#fff; font-size:26px; text-shadow:0 0 14px rgba(255,234,0,0.5);">¡EVOLUCIÓN DE ATAQUE GRUPAL!</h2>
          <p style="margin:0 0 12px 0; color:#dfe6e9; font-size:13.5px;">
            Todas las armas y habilidades de tus 5 integrantes potencian el ataque unificado (<strong style="color:#ffea00;">${res.totalPoints} pts · Resonancia x${res.mult}</strong>).
            Elige <strong>1 de 3 Armas Grupales (Máx Nv.3)</strong> y desbloquea al instante <strong>3 Habilidades Nuevas (Máx Nv.3)</strong>:
          </p>
          <div style="display:flex; justify-content:center; flex-wrap:wrap; gap:8px; margin-bottom:16px;">
            ${skillsPreview}
          </div>
          <div style="display:flex; gap:16px; justify-content:center; flex-wrap:wrap;">
            ${cardsHtml}
          </div>
        </div>
      `;

      modal.classList.remove('hidden');
      modal.style.display = 'flex';

      const weaponIds = Object.keys(FULLBAND_WEAPONS_CONFIG);
      const finalizePick = (wid) => {
        this.selectFullBandWeapon(wid);
        modal.classList.add('hidden');
        modal.style.display = 'none';
        window._activeFullBandChoiceHandler = null;
        if (g.pendingLevelUps > 0 && typeof g.triggerLevelUp === 'function') {
          g.triggerLevelUp();
        } else {
          g.state = (prevState === 'FULLBAND_MODAL' || prevState === 'RIFT_REWARD_MODAL' || prevState === 'SQUAD_RECRUIT_MODAL') ? 'PLAYING' : prevState;
          if (!g.state || g.state === 'FULLBAND_MODAL') g.state = 'PLAYING';
          g.lastFrameTime = performance.now();
        }
      };

      modal.querySelectorAll('.fullband-choice-card').forEach(card => {
        card.addEventListener('click', () => finalizePick(card.getAttribute('data-fb-weapon')));
      });

      window._activeFullBandChoiceHandler = (idx) => {
        if (weaponIds[idx]) finalizePick(weaponIds[idx]);
      };
      return true;
    }

    getFullBandWeaponChoices() {
      const res = this.getBandResonancePower();
      return Object.values(FULLBAND_WEAPONS_CONFIG).map(w => ({
        type: 'FULLBAND_WEAPON_CHOICE',
        bandItemId: w.id,
        ownerName: `👑 Banda 5/5 · Resonancia x${res.mult}`,
        title: w.name,
        subtitle: `${w.subtitle} (+3 Habilidades 5/5)`,
        description: `${w.desc} Desbloquea al instante Armonía Total, Bis Sincronizado y Fiebre de Estadio.`,
        icon: w.icon,
        color: w.color,
        isEvo: true,
        isGolden: true
      }));
    }

    getFullBandUpgradeCards() {
      if (!this.fullBandMode || !this.bandWeapon) return [];
      const cards = [];
      const bw = this.bandWeapon;
      if (bw.level < bw.maxLevel) {
        const nextLv = bw.level + 1;
        const cfg = FULLBAND_WEAPONS_CONFIG[bw.id];
        cards.push({
          type: 'FULLBAND_WEAPON_UPGRADE',
          bandItemId: bw.id,
          ownerName: '👑 Banda Completa 5/5',
          title: `${bw.name} Nv.${nextLv}`,
          subtitle: nextLv >= bw.maxLevel ? `🔥 EVOLUCIÓN MÁXIMA (Nv.${nextLv}/3)` : `⚔️ ARMA GRUPAL · Nv.${bw.level} → ${nextLv}/3`,
          description: nextLv >= bw.maxLevel
            ? `Lleva ${bw.name} al MÁXIMO Nv.3: +65% daño grupal, mayor cadencia y salvas extra.`
            : `Potencia el ataque conjunto de los 5 miembros (+45% daño y disparo más veloz).`,
          icon: bw.icon,
          color: bw.color,
          isEvo: nextLv >= bw.maxLevel,
          isGolden: true
        });
      }

      let maxedCount = bw.isMaxed ? 1 : 0;
      for (const sk of this.bandSkills) {
        if (!sk) continue;
        if (sk.level >= sk.maxLevel) {
          maxedCount++;
          continue;
        }
        const nextLv = sk.level + 1;
        const cfg = FULLBAND_SKILLS_CONFIG[sk.id];
        cards.push({
          type: 'FULLBAND_SKILL_UPGRADE',
          bandItemId: sk.id,
          ownerName: '👑 Banda Completa 5/5',
          title: `${sk.name.replace(' 5/5', '')} Nv.${nextLv}`,
          subtitle: nextLv >= sk.maxLevel ? `⚡ MÁXIMO (Nv.${nextLv}/3)` : `⚡ HABILIDAD 5/5 · Nv.${sk.level} → ${nextLv}/3`,
          description: cfg ? cfg.getDesc(nextLv) : 'Mejora grupal 5/5.',
          icon: sk.icon,
          color: sk.color,
          isEvo: nextLv >= sk.maxLevel
        });
      }

      // Al subir cualquier arma o habilidad de la Banda a Nv.3, desbloquea poderes superiores 5/5
      if (maxedCount >= 1) {
        this.bandMasteryCounts = this.bandMasteryCounts || {};
        const mc1 = this.bandMasteryCounts.bis_celestial || 0;
        cards.push({
          type: 'FULLBAND_TRANSCENDENT_UPGRADE',
          bandItemId: 'bis_celestial',
          ownerName: `🌟 Desbloqueo por Maestría (${maxedCount}/4 Nv.3)`,
          title: `Bis Celestial 5/5 (Nv.${mc1 + 1})`,
          subtitle: '👑 +25% Daño Grupal & -10% Enfriamiento',
          description: 'Poder superior 5/5 por dominar tu banda: potencia toda la formación y acelera ataques grupales.',
          icon: '👑⚡',
          color: '#ffea00',
          isEvo: true,
          isGolden: true
        });
      }
      if (maxedCount >= 2) {
        this.bandMasteryCounts = this.bandMasteryCounts || {};
        const mc2 = this.bandMasteryCounts.hiper_frecuencia || 0;
        cards.push({
          type: 'FULLBAND_TRANSCENDENT_UPGRADE',
          bandItemId: 'hiper_frecuencia',
          ownerName: `🌟 Maestría Avanzada (${maxedCount}/4 Nv.3)`,
          title: `Hiper-Frecuencia 5/5 (Nv.${mc2 + 1})`,
          subtitle: '🌀 +18% Área, +12% Crítico & +12% Vel. Ataque',
          description: 'Expande el alcance de ondas, pentagramas y meteoros de los 5 músicos.',
          icon: '🌠💥',
          color: '#00f3ff',
          isEvo: true
        });
      }
      if (maxedCount >= 3 || cards.length < 3) {
        this.bandMasteryCounts = this.bandMasteryCounts || {};
        const mc3 = this.bandMasteryCounts.concierto_inmortal || 0;
        if (maxedCount >= 3) {
          cards.push({
            type: 'FULLBAND_TRANSCENDENT_UPGRADE',
            bandItemId: 'concierto_inmortal',
            ownerName: `🌟 Cenit de Rostremkran (${maxedCount}/4 Nv.3)`,
            title: `Concierto Inmortal 5/5 (Nv.${mc3 + 1})`,
            subtitle: '💖 +60 HP Máx, Cura 45 PS & +15% Vel/Daño',
            description: 'Forma suprema de recital: restaura la banda al instante y eleva su aguante y potencia.',
            icon: '🌈🛡️',
            color: '#2ed573',
            isEvo: true,
            isGolden: true
          });
        }
      }
      return cards;
    }

    upgradeFullBandItem(option) {
      if (!option || !option.bandItemId) return false;
      if (option.type === 'FULLBAND_WEAPON_UPGRADE' && this.bandWeapon && this.bandWeapon.id === option.bandItemId) {
        if (this.bandWeapon.level < this.bandWeapon.maxLevel) {
          this.bandWeapon.level++;
          this.bandWeapon.isMaxed = this.bandWeapon.level >= this.bandWeapon.maxLevel;
          if (this.bandWeapon.isMaxed) {
            this.triggerBanner(
              `🌟 ¡${this.bandWeapon.name.toUpperCase()} AL MÁXIMO! 🌟`,
              'Arma Grupal 5/5 al Nv.3 · ¡Poderes Superiores desbloqueados!',
              this.bandWeapon.color,
              4.0
            );
          }
          return true;
        }
      }
      if (option.type === 'FULLBAND_SKILL_UPGRADE') {
        const sk = this.getBandSkill(option.bandItemId);
        if (sk && sk.level < sk.maxLevel) {
          sk.level++;
          sk.isMaxed = sk.level >= sk.maxLevel;
          this._syncBandPassiveBonuses();
          if (sk.isMaxed) {
            this.triggerBanner(
              `⚡ ¡${sk.name.toUpperCase()} AL MÁXIMO! ⚡`,
              'Habilidad 5/5 Nv.3 · ¡Maestrías Supremas habilitadas!',
              sk.color,
              3.5
            );
          }
          return true;
        }
      }
      if (option.type === 'FULLBAND_TRANSCENDENT_UPGRADE') {
        this.bandMasteryCounts = this.bandMasteryCounts || {};
        this.bandMasteryCounts[option.bandItemId] = (this.bandMasteryCounts[option.bandItemId] || 0) + 1;
        const p = this.leader;
        if (p) {
          if (option.bandItemId === 'bis_celestial') {
            if (typeof p.addStatBonus === 'function') {
              p.addStatBonus('dmgPct', 0.25);
              p.addStatBonus('atkSpdPct', 0.12);
              p.recalculateStats();
            } else if (p.stats) {
              p.stats.damageMult = (p.stats.damageMult || 1) + 0.25;
              p.stats.cooldownMult = Math.max(0.25, (p.stats.cooldownMult || 1) * 0.90);
            }
          } else if (option.bandItemId === 'hiper_frecuencia') {
            if (typeof p.addStatBonus === 'function') {
              p.addStatBonus('areaPct', 0.18);
              p.addStatBonus('critChance', 0.12);
              p.addStatBonus('atkSpdPct', 0.15);
              p.recalculateStats();
            } else if (p.stats) {
              p.stats.areaMult = Math.min(1.60, (p.stats.areaMult || 1) + 0.18);
              p.stats.critChance = (p.stats.critChance || 0.1) + 0.12;
            }
          } else if (option.bandItemId === 'concierto_inmortal') {
            if (typeof p.addStatBonus === 'function') {
              p.addStatBonus('maxHpFlat', 60);
              p.addStatBonus('speedPct', 0.15);
              p.addStatBonus('dmgPct', 0.15);
              p.recalculateStats();
              if (typeof p.heal === 'function') p.heal(45);
            } else if (p.stats) {
              p.stats.maxHp = (p.stats.maxHp || 100) + 60;
              p.stats.hp = Math.min(p.stats.maxHp, p.stats.hp + 45);
              p.stats.damageMult = (p.stats.damageMult || 1) + 0.15;
            }
          }
        }
        return true;
      }
      return false;
    }

    _checkFullBand() {
      if (this.members.length === 5 && !this.fullBandMode) {
        this.fullBandMode = true;
        this.pendingFullBandChoice = true;
        if (this.leader && this.leader.stats && !this.fullBandBuffApplied) {
          this.leader.stats.damageMult = (this.leader.stats.damageMult || 1) * 1.10;
          this.leader.stats.speedMult = (this.leader.stats.speedMult || 1) * 1.10;
          this.fullBandBuffApplied = true;
        }
        const res = this.getBandResonancePower();
        this.triggerBanner(
          '👑 ¡BANDA COMPLETA DE ROSTREMKRAN (5/5)! 👑',
          `¡Resonancia x${res.mult}! Sube de nivel para elegir 1 de 3 Armas Grupales + 3 Habilidades 5/5.`,
          '#ffea00',
          5.0
        );
        if (this.game && this.game.camera && typeof this.game.camera.shake === 'function') {
          this.game.camera.shake(16, 0.8);
        }
      }
    }

    /**
     * Rescate de derrota contra Superminijefe:
     * Si el jugador pierde contra un Superminijefe, la run NO termina.
     * El boss escapa, el jugador revive con 50% HP y la partida continúa.
     */
    handlePlayerLethal(game) {
      const activeBoss = (game && game.spawner && game.spawner.activeBoss) || this.activeSuperBoss;
      if (activeBoss && activeBoss.isSuperBoss && !activeBoss.isDead && !activeBoss.isConverting) {
        // Restaurar salud al 50%
        if (game.player && game.player.stats) {
          game.player.stats.hp = Math.max(1, Math.floor(game.player.stats.maxHp * 0.5));
          game.player.flashTimer = 3.2; // 3.2s de invulnerabilidad
        }

        // Despawn del Superminijefe
        if (game.particles && game.particles.burst) {
          game.particles.burst(activeBoss.x, activeBoss.y, 40, '#8c52ff', 240);
        }
        if (game.audio && game.audio.playCrash) {
          game.audio.playCrash();
        }

        const idx = game.enemies ? game.enemies.indexOf(activeBoss) : -1;
        if (idx !== -1) game.enemies.splice(idx, 1);
        if (game.spawner) game.spawner.activeBoss = null;
        this.activeSuperBoss = null;

        // Banner informativo
        this.triggerBanner(
          '⚡ ¡EL SUPERMINIJEFE ESCAPÓ! ⚡',
          'La banda resiste el impacto. Se perdió la recompensa pero el recital continúa.',
          '#ff4757',
          4.5
        );
        return true; // Rescate completado
      }
      return false;
    }

    /**
     * Victoria sobre Superminijefe:
     * Abre el modal con opción de reclutar o pasar y potenciar.
     */
    onSuperBossDefeated(boss, game) {
      this.activeSuperBoss = null;
      this.openRecruitmentModal(game);
    }

    /**
     * Abre el modal de Convocatoria / Reclutamiento de Integrante
     */
    openRecruitmentModal(game) {
      if (!game) game = this.game;
      if (!game) return;

      // Pausar el juego
      const prevState = game.state;
      game.state = 'SQUAD_RECRUIT_MODAL';

      // Obtener los integrantes que aún NO están en el escuadrón
      const unrecruited = Object.keys(BAND_CONFIG).filter(id => !this.hasMember(id));

      // Mezclar y elegir hasta 2 opciones
      const shuffled = unrecruited.sort(() => Math.random() - 0.5);
      const candidates = shuffled.slice(0, 2);

      // Crear o reusar el modal DOM
      let modal = document.getElementById('squad-recruit-modal');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'squad-recruit-modal';
        modal.className = 'overlay-modal';
        modal.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(6,2,14,0.95); backdrop-filter:blur(8px); display:flex; flex-direction:column; align-items:center; justify-content:center; z-index:99999; padding:20px; box-sizing:border-box;';
        document.body.appendChild(modal);
      }

      let candidatesHtml = '';
      if (candidates.length > 0) {
        candidates.forEach(cId => {
          const cfg = BAND_CONFIG[cId];
          candidatesHtml += `
            <div class="upgrade-card recruit-card" data-char="${cfg.id}" style="border:2px solid ${cfg.color}; background:rgba(18,8,38,0.95); padding:20px 16px; border-radius:12px; flex:1; max-width:280px; text-align:center; cursor:pointer; transition:transform 0.2s, box-shadow 0.2s;">
              <div style="font-size:36px; margin-bottom:8px; text-shadow:0 0 15px ${cfg.color};">🎸</div>
              <h3 style="color:${cfg.color}; font-size:22px; margin:0 0 6px 0; text-transform:uppercase;">${cfg.name}</h3>
              <span style="display:inline-block; font-size:13px; color:#ffea00; font-weight:bold; margin-bottom:10px;">${cfg.role}</span>
              <p style="font-size:13px; color:#ddd; line-height:1.4; margin-bottom:16px;">${cfg.desc}</p>
              <button class="neon-btn btn-recruit-choice" style="background:${cfg.color}; color:#000; font-weight:bold; width:100%; padding:10px; border:none; border-radius:6px; cursor:pointer;">RECLUTAR</button>
            </div>
          `;
        });
      } else {
        candidatesHtml = `
          <div style="color:#ffea00; font-size:18px; padding:20px; text-align:center;">
            ¡Todos los integrantes de Pokkefriends ya forman parte del escuadrón!
          </div>
        `;
      }

      modal.innerHTML = `
        <div style="max-width:760px; width:100%; background:rgba(12,4,26,0.98); border:2px solid #00f3ff; border-radius:16px; padding:28px; box-shadow:0 0 40px rgba(0,243,255,0.3); text-align:center;">
          <h2 style="color:#00f3ff; font-size:28px; margin:0 0 8px 0; text-shadow:0 0 20px #00f3ff;">⚡ ¡SUPERMINIJEFE DERROTADO! ⚡</h2>
          <p style="color:#ccc; font-size:15px; margin:0 0 24px 0;">Elige a un nuevo integrante para incorporarlo a la formación o pasa para potenciar al equipo actual:</p>
          
          <div style="display:flex; gap:20px; justify-content:center; flex-wrap:wrap; margin-bottom:24px;">
            ${candidatesHtml}
          </div>

          <div style="border-top:1px solid rgba(255,255,255,0.15); padding-top:20px;">
            <button id="btn-skip-recruit" style="background:linear-gradient(135deg, #f39c12, #e67e22); color:#fff; border:none; border-radius:8px; padding:14px 28px; font-size:16px; font-weight:bold; cursor:pointer; box-shadow:0 0 20px rgba(243,156,18,0.4); transition:transform 0.15s;">
              ⭐ PASAR Y POTENCIAR (+1 Nivel Inmediato & +25 HP Máx)
            </button>
          </div>
        </div>
      `;

      modal.style.display = 'flex';
      modal.classList.remove('hidden');

      // Bind botones de reclutamiento
      const recruitBtns = modal.querySelectorAll('.recruit-card');
      recruitBtns.forEach(card => {
        card.addEventListener('click', () => {
          const charId = card.getAttribute('data-char');
          this.recruitMember(charId);
          modal.style.display = 'none';
          modal.classList.add('hidden');
          game.state = prevState === 'SQUAD_RECRUIT_MODAL' ? 'PLAYING' : prevState;
          game.lastFrameTime = performance.now();
        });
      });

      // Bind botón pasar y potenciar
      const skipBtn = modal.querySelector('#btn-skip-recruit');
      if (skipBtn) {
        skipBtn.addEventListener('click', () => {
          if (game.player) {
            if (typeof game.player.addStatBonus === 'function') {
              game.player.addStatBonus('maxHpFlat', 25);
              game.player.recalculateStats();
            }
            if (typeof game.player.heal === 'function') game.player.heal(25);
          }
          if (game.pendingLevelUps !== undefined) {
            game.pendingLevelUps++;
          }

          this.triggerBanner(
            '⭐ ¡BANDA POTENCIADA! ⭐',
            '+1 Nivel Inmediato y +25 HP Máx concedidos.',
            '#f39c12',
            3.5
          );

          modal.style.display = 'none';
          modal.classList.add('hidden');
          game.state = prevState === 'SQUAD_RECRUIT_MODAL' ? 'PLAYING' : prevState;
          game.lastFrameTime = performance.now();

          // Disparar level up si hay pendientes
          if (game.pendingLevelUps > 0 && typeof game.triggerLevelUp === 'function') {
            game.triggerLevelUp();
          }
        });
      }
    }

    /**
     * Regla de 3 Huecos Máximo por Personaje & Escalado Difícil:
     * Filtra los candidatos de mejora garantizando:
     * 1. Ningún personaje puede tener más de 3 habilidades activas.
     * 2. Si ya tiene 3 habilidades, solo pueden salir mejoras para subirlas hasta Nv. 5.
     * 3. A Nv. 5, las habilidades evolucionan con un salto de poder masivo.
     */
    filterAndEnforceSlotCaps(candidates, player, desiredCount) {
      if (!candidates || candidates.length === 0) return [];

      const filtered = [];

      for (const card of candidates) {
        // Identificar a qué integrante pertenece la carta
        let ownerId = card.ownerId;
        if (!ownerId && card.skillId) {
          if (card.skillId.includes('furgoneta') || card.skillId.includes('pua') || card.skillId.includes('estereo')) ownerId = 'cesar';
          else if (card.skillId.includes('cruzada') || card.skillId.includes('colgado') || card.skillId.includes('olas')) ownerId = 'brock';
          else if (card.skillId.includes('locura') || card.skillId.includes('lotus') || card.skillId.includes('sinte')) ownerId = 'fran';
          else if (card.skillId.includes('espinoso') || card.skillId.includes('fotosintesis') || card.skillId.includes('resonancia')) ownerId = 'randy';
          else if (card.skillId.includes('yaringan') || card.skillId.includes('circulo') || card.skillId.includes('amplificador')) ownerId = 'poke';
        }
        if (!ownerId) ownerId = (player ? player.characterId : 'poke');
        ownerId = this._normalizeCharId(ownerId);

        const member = this.getMember(ownerId);
        const leaderCharNorm = this._normalizeCharId(player ? player.characterId : 'poke');
        // Si el personaje no está reclutado ni es el héroe activo, NO ofrecer sus habilidades
        if (!member && ownerId !== leaderCharNorm) continue;

        const isNewSkill = card.type && card.type.includes('SKILL_NEW');
        const skillCap = (typeof window !== 'undefined' && window.BALANCE_CONFIG && window.BALANCE_CONFIG.COMBAT && window.BALANCE_CONFIG.COMBAT.LEADER_MAX_SKILLS)
          ? window.BALANCE_CONFIG.COMBAT.LEADER_MAX_SKILLS : 3;

        if (member) {
          const isLeaderMember = (this.members && this.members[0] === member) || ownerId === leaderCharNorm;
          const equippedCount = isLeaderMember
            ? Math.max((player && Array.isArray(player.skills) ? player.skills.length : 0), member.equippedSkillIds ? member.equippedSkillIds.length : 0)
            : Math.max((member.skills ? member.skills.length : 0), member.equippedSkillIds ? member.equippedSkillIds.length : 0);
          if (isNewSkill && equippedCount >= 3) {
            continue;
          }
        } else {
          const leaderSkillsLen = (player && Array.isArray(player.skills)) ? player.skills.length : 0;
          if (isNewSkill && leaderSkillsLen >= skillCap) {
            continue;
          }
        }

        // Si es una mejora a Nivel 8, marcar como Maestría habilitadora de Fusión
        if (card.type && card.type.includes('SKILL_UPGRADE')) {
          const currentSkill = (player && player.skills ? player.skills.find(s => s.id === card.skillId) : null)
            || (member && member.skills ? member.skills.find(s => s.id === card.skillId) : null);
          const nextLvl = currentSkill ? (currentSkill.level + 1) : 2;
          if (currentSkill && nextLvl >= (currentSkill.maxLevel || 8)) {
            card.isEvo = true;
            card.title = `★ ${currentSkill.name} (NV. ${nextLvl} MAESTRÍA) ★`;
            card.subtitle = '⚡ MAESTRÍA MÁXIMA (+22% por nivel · Lista para Fusión)';
            card.description = `Alcanza el nivel máximo de ${currentSkill.name} y habilita Carta de Fusión (x1.65 DPS) si un compañero tiene una habilidad compatible en Nv. 4+.`;
            card.color = '#ffea00';
          }
        }

        filtered.push(card);
      }

      // Si no hay suficientes tras el filtro estricto, rellenar con pasivos genéricos de banda
      if (filtered.length < desiredCount) {
        const fallbacks = [
          {
            type: 'SQUAD_STAT_BUFF', stat: 'damage',
            title: 'Potencia Armónica (+20% Daño)', subtitle: '⚡ Ensayo Grupal',
            description: 'Suma +20% aditivo al daño de todos los ataques y habilidades de la banda.',
            icon: '⚡💥', color: '#ff4757', isEvo: false
          },
          {
            type: 'SQUAD_STAT_BUFF', stat: 'speed',
            title: 'Tempo Acelerado (+15% Vel)', subtitle: '🏃 Desplazamiento',
            description: 'Suma +15% aditivo a la velocidad de movimiento de toda la formación.',
            icon: '🏃💨', color: '#00f3ff', isEvo: false
          },
          {
            type: 'SQUAD_STAT_BUFF', stat: 'vitality',
            title: 'Salud Grupal (+50 HP)', subtitle: '💖 Resistencia',
            description: 'Aumenta los puntos de salud máximos (+50 HP) y cura ligeramente al instante.',
            icon: '💖🛡️', color: '#2ed573', isEvo: false
          }
        ];

        for (const fb of fallbacks) {
          if (filtered.length >= desiredCount) break;
          if (!filtered.some(f => f.title === fb.title)) filtered.push(fb);
        }
      }

      return filtered.slice(0, desiredCount);
    }

    /**
     * Aplica la mejora seleccionada al integrante correspondiente
     */
    onUpgradeApplied(upgradeOption, player) {
      if (!upgradeOption) return;

      // 1. Manejo de Buffs Estadísticos Aditivos del Escuadrón
      if (upgradeOption.type === 'SQUAD_STAT_BUFF') {
        if (upgradeOption.stat === 'damage') {
          if (typeof player.addStatBonus === 'function') player.addStatBonus('dmgPct', 0.20);
          else player.stats.damageMult = (player.stats.damageMult || 1.0) + 0.20;
          this.members.forEach(m => {
            if (m.stats) m.stats.damageMult = (m.stats.damageMult || 1.0) + 0.20;
          });
        } else if (upgradeOption.stat === 'speed') {
          if (typeof player.addStatBonus === 'function') player.addStatBonus('speedPct', 0.15);
          else player.stats.speedMult = (player.stats.speedMult || 1.0) + 0.15;
        } else if (upgradeOption.stat === 'vitality') {
          if (typeof player.addStatBonus === 'function') {
            player.addStatBonus('maxHpFlat', 50);
          } else {
            player.stats.maxHp = (player.stats.maxHp || 100) + 50;
          }
          if (typeof player.heal === 'function') player.heal(35);
          else player.stats.hp = Math.min(player.stats.maxHp, (player.stats.hp || 100) + 35);
        }
        if (typeof player.recalculateStats === 'function') player.recalculateStats();
        return;
      }

      // 2. Registro de Habilidades para los Integrantes
      if (upgradeOption.skillId) {
        let ownerId = 'poke';
        if (upgradeOption.skillId.includes('furgoneta') || upgradeOption.skillId.includes('pua') || upgradeOption.skillId.includes('estereo')) ownerId = 'cesar';
        else if (upgradeOption.skillId.includes('cruzada') || upgradeOption.skillId.includes('colgado') || upgradeOption.skillId.includes('olas')) ownerId = 'brock';
        else if (upgradeOption.skillId.includes('locura') || upgradeOption.skillId.includes('lotus') || upgradeOption.skillId.includes('sinte')) ownerId = 'fran';
        else if (upgradeOption.skillId.includes('espinoso') || upgradeOption.skillId.includes('fotosintesis') || upgradeOption.skillId.includes('resonancia')) ownerId = 'randy';

        const member = this.getMember(ownerId);
        if (member) {
          if (upgradeOption.type && upgradeOption.type.includes('SKILL_NEW')) {
            if (!member.equippedSkillIds.includes(upgradeOption.skillId)) {
              member.equippedSkillIds.push(upgradeOption.skillId);
            }
          }

          // Banner sin animación fullscreen al alcanzar Maestría Nv. 8 o Fusión
          const skillObj = (member.skills || []).find(s => s.id === upgradeOption.skillId) || (player.skills || []).find(s => s.id === upgradeOption.skillId);
          if (upgradeOption.type === 'SKILL_FUSION') {
            this.triggerBanner(
              `★ ¡FUSIÓN DE BANDA: ${(skillObj ? skillObj.name : upgradeOption.title).toUpperCase()}! ★`,
              'Sinergia x1.65 DPS Base desbloqueada.',
              '#ffea00',
              4.0
            );
          } else if (skillObj && skillObj.level >= (skillObj.maxLevel || 8)) {
            this.triggerBanner(
              `★ ¡MAESTRÍA NV. ${skillObj.level}: ${skillObj.name.toUpperCase()}! ★`,
              'Lista para Carta de Fusión con un aliado compatible Nv. 4+.',
              '#ffea00',
              4.0
            );
          }
        }
      }
    }

    /**
     * Helper para leer nivel y daño de habilidades en tiempo real para las sinergias
     */
    getMemberAbilityLevel(charId, abilityKey) {
      const member = this.getMember(charId);
      if (!member) return 0;

      // Buscar en skills del miembro o del jugador
      const allSkills = (member.skills || []).concat(this.leader ? (this.leader.skills || []) : []);
      const matched = allSkills.find(s => s.id && s.id.toLowerCase().includes(abilityKey.toLowerCase()));
      if (matched && matched.level) return matched.level;

      // Fallback a nivel del arma principal
      if (member.weapon && member.weapon.level) return member.weapon.level;
      return 1;
    }

    getMemberAbilityDamage(charId, abilityKey) {
      const member = this.getMember(charId);
      if (!member) return 30;

      const allSkills = (member.skills || []).concat(this.leader ? (this.leader.skills || []) : []);
      const matched = allSkills.find(s => s.id && s.id.toLowerCase().includes(abilityKey.toLowerCase()));
      if (matched && matched.damage) return matched.damage;

      if (member.weapon && member.weapon.damage) return member.weapon.damage;
      return 35;
    }

    triggerBanner(title, subtitle = '', color = '#00f3ff', duration = 3.5) {
      this.banner.title = title;
      this.banner.subtitle = subtitle;
      this.banner.color = color;
      this.banner.timer = duration;
      this.banner.maxTime = duration;
    }

    /**
     * Bucle de actualización (dt, game)
     */
    update(dt, game) {
      if (!game || !game.player) return;
      this.game = game;
      this.leader = game.player;

      // Banner timer
      if (this.banner.timer > 0) this.banner.timer -= dt;

      // 1. Actualizar compañeros reclutados (formación y combate autónomo)
      for (let i = 1; i < this.members.length; i++) {
        const m = this.members[i];
        const offset = FORMATION_OFFSETS[i] || { x: 0, y: 0 };
        const targetX = this.leader.x + offset.x;
        const targetY = this.leader.y + offset.y;

        // Desplazamiento elástico suave hacia su punto de formación
        const moveDx = targetX - m.x;
        const moveDy = targetY - m.y;
        const distToTarget = Math.hypot(moveDx, moveDy);
        m.x += moveDx * Math.min(1, 10 * dt);
        m.y += moveDy * Math.min(1, 10 * dt);

        // Movimiento sincronizado como una unidad con el líder: si camina AS/AW/DW/DS/S, toda la banda acompaña la misma dirección
        if (this.leader.isMoving) {
          m.facingRight = this.leader.facingRight;
          m.facingDirection = this.leader.facingDirection || (m.facingRight ? 'right' : 'left');
          m.facing8Dir = this.leader.facing8Dir || m.facingDirection;
        } else if (distToTarget > 22) {
          if (Math.abs(moveDx) > Math.abs(moveDy)) {
            m.facingDirection = moveDx >= 0 ? 'right' : 'left';
            m.facingRight = moveDx >= 0;
          } else {
            m.facingDirection = moveDy >= 0 ? 'down' : 'up';
          }
          m.facing8Dir = m.facingDirection;
        } else {
          m.facingRight = this.leader.facingRight;
          m.facingDirection = this.leader.facingDirection || (m.facingRight ? 'right' : 'left');
          m.facing8Dir = this.leader.facing8Dir || m.facingDirection;
        }
        m.isMoving = !!(this.leader.isMoving || distToTarget > 8);
        if (m.isMoving) m.walkCycle += dt * 9;

        // Ataque autónomo del arma principal del compañero (origen visual explícito en su posición)
        if (m.attackFlashTimer && m.attackFlashTimer > 0) m.attackFlashTimer -= dt;
        // Herencia de evolución visual del líder (Fase Última 3 SOLO se activa al llegar al Boss Final)
        const isFinalBossNow = !!(game && game.spawner && game.spawner.finalBossSpawned);
        const maxStageAllowed = isFinalBossNow ? 3 : 2;
        if (this.leader) {
          m.evolutionStage = Math.min(maxStageAllowed, this.leader.evolutionStage || 0);
        }
        if (this.leader && this.leader.stats && m.stats) {
          const lSt = this.leader.stats;
          const baseDmgMult = lSt.damageMult || 1.0;
          const dmgDelta = Math.max(0, baseDmgMult - 1.0);
          m.stats.damageMult = 1.0 + dmgDelta * 0.50 + (m._permDmgBonus || 0);
          const lArea = lSt.areaMult || 1.0;
          m.stats.areaMult = 1.0 + Math.max(0, lArea - 1.0) * 0.50 + (m._permAreaBonus || 0);
          const lCd = lSt.cooldownMult || 1.0;
          m.stats.cooldownMult = Math.max(0.50, 1.0 - Math.max(0, 1.0 - lCd) * 0.50);
          m.stats.critChance = (lSt.critChance || 0) * 0.50;
          m.stats.critMult = 1.5 + Math.max(0, (lSt.critMult || 1.5) - 1.5) * 0.50;
          m.stats.skillDmgPct = (lSt.skillDmgPct || 0) * 0.50;
        }
        if (!this.fullBandChoiceShown && m.weapon && typeof m.weapon.update === 'function') {
          const prevTimer = m.weapon.timer || 0;
          m.weapon.update(dt, m, game.enemies, game.particles, game.audio, game.combatTexts, game.camera);
          if ((m.weapon.timer || 0) > prevTimer + 0.12) {
            m.attackFlashTimer = 0.26;
            if (typeof window.pokkeEmitCastVfx === 'function') {
              window.pokkeEmitCastVfx(m, m.color || '#00f3ff', 28);
            }
          }
        }

        // Actualización de habilidades equipadas del compañero (desactivadas al consolidar Banda 5/5)
        if (!this.fullBandChoiceShown && m.skills) {
          for (const s of m.skills) {
            if (s && typeof s.update === 'function') {
              const prevSt = s.timer || 0;
              window._pokkeSkillDmgScope = true;
              try {
                s.update(dt, m, game.enemies, game.particles, game.audio, game.combatTexts);
              } finally {
                window._pokkeSkillDmgScope = false;
              }
              if (prevSt <= 0 && (s.timer || 0) > 0.25 && typeof window.pokkeEmitCastVfx === 'function') {
                window.pokkeEmitCastVfx(m, s.color || m.color || '#ffea00', 34);
              }
            }
          }
        }
      }

      // Separación física suave entre todos los integrantes de la banda y el líder para no superponerse ni chocarse
      const minMemberDist = 62;
      for (let i = 1; i < this.members.length; i++) {
        const a = this.members[i];
        const ldx = a.x - this.leader.x;
        const ldy = a.y - this.leader.y;
        const ld = Math.hypot(ldx, ldy);
        if (ld > 0.01 && ld < minMemberDist) {
          const push = (minMemberDist - ld) * 0.55;
          a.x += (ldx / ld) * push;
          a.y += (ldy / ld) * push;
        }
        for (let j = i + 1; j < this.members.length; j++) {
          const b = this.members[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy);
          if (d > 0.01 && d < minMemberDist) {
            const push = (minMemberDist - d) * 0.45;
            const nx = dx / d;
            const ny = dy / d;
            a.x -= nx * push;
            a.y -= ny * push;
            b.x += nx * push;
            b.y += ny * push;
          }
        }
      }

      // 2. Actualizar Motor de Sinergias Cruzadas (solo previo a unificar Banda 5/5)
      if (!this.fullBandChoiceShown) {
        this._updateCrossSynergies(dt, game);
      }

      // 3. Actualizar Banda Completa (5/5)
      if (this.fullBandMode) {
        this._updateFullBand(dt, game);
      }
    }

    _updateCrossSynergies(dt, game) {
      // 1. POKKE + CÉSAR: "Pogo Blindado"
      const synPogo = this.synergies.pogo_blindado;
      if (synPogo && synPogo.unlocked) {
        synPogo.orbitAngle += dt * 3.8;
        const cesarLvl = this.getMemberAbilityLevel('cesar', 'pua');
        const cesarDmg = this.getMemberAbilityDamage('cesar', 'pua');
        const spikeDmg = (36 + cesarLvl * 14) * (this.leader.stats ? (this.leader.stats.damageMult || 1) : 1);

        // Buscar zonas activas de CirculoSocial
        const circuloSkill = (this.leader.skills || []).find(s => s.id === 'skill_circulo_social') ||
          (this.getMember('poke') && this.getMember('poke').skills ? this.getMember('poke').skills.find(s => s.id === 'skill_circulo_social') : null);

        if (circuloSkill && circuloSkill.activeZones) {
          for (const zone of circuloSkill.activeZones) {
            const spikeCount = 6;
            for (let s = 0; s < spikeCount; s++) {
              const ang = synPogo.orbitAngle + (Math.PI * 2 * s) / spikeCount;
              const sx = zone.x + Math.cos(ang) * zone.radius;
              const sy = zone.y + Math.sin(ang) * zone.radius;

              // Dañar enemigos que toquen el perímetro de púas
              if (game.enemies) {
                for (const e of game.enemies) {
                  if (!e || e.isDead || e.isConverting) continue;
                  if (Math.hypot(e.x - sx, e.y - sy) <= 30) {
                    if (!e._lastPogoSpikeHit || performance.now() - e._lastPogoSpikeHit > 450) {
                      e._lastPogoSpikeHit = performance.now();
                      e.takeDamage(spikeDmg, true, '#ff4757', game.combatTexts);
                      e.applyKnockback(Math.cos(ang) * 160, Math.sin(ang) * 160);
                      if (game.particles && game.particles.burst) {
                        game.particles.burst(sx, sy, 3, '#ffa502', 110);
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }

      // 2. POKKE + BROOK: "Acople Acuático"
      const synAcople = this.synergies.acople_acuatico;
      if (synAcople && synAcople.unlocked) {
        const brookLvl = this.getMemberAbilityLevel('brock', 'olas');
        const waveDmg = (35 + brookLvl * 12) * (this.leader.stats ? (this.leader.stats.damageMult || 1) : 1);

        // Buscar bafles de AmplificadorHada
        const ampSkill = (this.leader.skills || []).find(s => s.id === 'skill_amplificador_hada') ||
          (this.getMember('poke') && this.getMember('poke').skills ? this.getMember('poke').skills.find(s => s.id === 'skill_amplificador_hada') : null);

        if (ampSkill && ampSkill.amplifiers) {
          for (const amp of ampSkill.amplifiers) {
            amp._acopleTimer = (amp._acopleTimer || 0) - dt;
            if (amp._acopleTimer <= 0) {
              amp._acopleTimer = 1.35; // Pulso acuático cada 1.35s
              synAcople.waves.push({
                x: amp.x,
                y: amp.y,
                r: 15,
                maxR: 210 + brookLvl * 24,
                life: 0.55,
                maxLife: 0.55,
                damage: waveDmg,
                hits: new Set()
              });
              if (game.particles && game.particles.burst) {
                game.particles.burst(amp.x, amp.y, 6, '#00d2d3', 130);
              }
            }
          }
        }

        // Actualizar ondas acuáticas activas
        for (let i = synAcople.waves.length - 1; i >= 0; i--) {
          const w = synAcople.waves[i];
          w.life -= dt;
          const progress = 1 - Math.max(0, w.life / w.maxLife);
          w.r = 15 + progress * (w.maxR - 15);

          if (game.enemies) {
            for (const e of game.enemies) {
              if (!e || e.isDead || e.isConverting || w.hits.has(e)) continue;
              const d = Math.hypot(e.x - w.x, e.y - w.y);
              if (Math.abs(d - w.r) < 32) {
                w.hits.add(e);
                e.takeDamage(w.damage, false, '#00d2d3', game.combatTexts);
                const a = Math.atan2(e.y - w.y, e.x - w.x);
                e.applyKnockback(Math.cos(a) * 140, Math.sin(a) * 140);
              }
            }
          }

          if (w.life <= 0) synAcople.waves.splice(i, 1);
        }
      }

      // 3. FRAN + RANDY: "Estela Eléctrica"
      const synEstela = this.synergies.estela_electrica;
      if (synEstela && synEstela.unlocked) {
        const randyLvl = this.getMemberAbilityLevel('randy', 'espinoso');
        const randyDmg = (38 + randyLvl * 15) * (this.leader.stats ? (this.leader.stats.damageMult || 1) : 1);
        const franMember = this.getMember('fran');

        if (franMember) {
          const fx = franMember.isLeader ? this.leader.x : franMember.x;
          const fy = franMember.isLeader ? this.leader.y : franMember.y;

          synEstela.dropTimer = (synEstela.dropTimer || 0) - dt;
          if (synEstela.dropTimer <= 0 && this.leader.isMoving) {
            synEstela.dropTimer = 0.45;
            synEstela.nodes.push({
              x: fx,
              y: fy,
              life: 3.5,
              maxLife: 3.5,
              zapCooldown: 0.28
            });
          }
        }

        // Actualizar nodos y disparar rayos
        for (let i = synEstela.nodes.length - 1; i >= 0; i--) {
          const node = synEstela.nodes[i];
          node.life -= dt;
          node.zapCooldown -= dt;

          if (node.zapCooldown <= 0 && game.enemies) {
            let closest = null;
            let minDist = 240;
            for (const e of game.enemies) {
              if (!e || e.isDead || e.isConverting) continue;
              const d = Math.hypot(e.x - node.x, e.y - node.y);
              if (d < minDist) { minDist = d; closest = e; }
            }

            if (closest) {
              node.zapCooldown = 0.40;
              closest.takeDamage(randyDmg, true, '#2ed573', game.combatTexts);
              if (closest.stun) closest.stun(0.20); // Micro-aturdimiento eléctrico
              if (game.particles && game.particles.burst) {
                game.particles.burst(closest.x, closest.y, 4, '#00f3ff', 120);
              }
            }
          }

          if (node.life <= 0) synEstela.nodes.splice(i, 1);
        }
      }

      // 4. CÉSAR + BROOK: "Furgoneta Chill"
      const synFurgoneta = this.synergies.furgoneta_chill;
      if (synFurgoneta && synFurgoneta.unlocked) {
        const brookChillLvl = this.getMemberAbilityLevel('brock', 'colgado');
        const cesarMember = this.getMember('cesar');

        // Buscar furgonetas en movimiento de César
        const furgonetaSkill = (this.leader.skills || []).find(s => s.id === 'skill_modo_furgoneta') ||
          (cesarMember && cesarMember.skills ? cesarMember.skills.find(s => s.id === 'skill_modo_furgoneta') : null);

        if (furgonetaSkill && furgonetaSkill.activeVans) {
          for (const van of furgonetaSkill.activeVans) {
            van._chillTimer = (van._chillTimer || 0) - dt;
            if (van._chillTimer <= 0) {
              van._chillTimer = 0.12;
              synFurgoneta.clouds.push({
                x: van.x,
                y: van.y,
                r: 65 + brookChillLvl * 12,
                life: 4.5,
                maxLife: 4.5
              });
            }
          }
        }

        // Actualizar nubes chill
        for (let i = synFurgoneta.clouds.length - 1; i >= 0; i--) {
          const c = synFurgoneta.clouds[i];
          c.life -= dt;

          if (game.enemies) {
            for (const e of game.enemies) {
              if (!e || e.isDead || e.isConverting) continue;
              if (Math.hypot(e.x - c.x, e.y - c.y) <= c.r) {
                e.slowTimer = 1.0;
                e.slowFactor = 0.55; // -45% velocidad (máx ralentización segura)
                e.takeDamage((14 + brookChillLvl * 6) * dt, false, '#48dbfb');
              }
            }
          }

          if (c.life <= 0) synFurgoneta.clouds.splice(i, 1);
        }
      }

      // 5. BROOK + FRAN: "Marea Psicodélica"
      const synMarea = this.synergies.marea_psicodelica;
      if (synMarea && synMarea.unlocked) {
        const franLvl = this.getMemberAbilityLevel('fran', 'locura');
        const mareaDmg = (36 + franLvl * 14) * (this.leader.stats ? (this.leader.stats.damageMult || 1) : 1);

        // Ondas de Brook desatan distorsiones psíquicas
        const brookSkill = (this.leader.skills || []).find(s => s.id === 'skill_olas_platillo') ||
          (this.getMember('brock') && this.getMember('brock').skills ? this.getMember('brock').skills.find(s => s.id === 'skill_olas_platillo') : null);

        if (brookSkill && brookSkill.waves) {
          for (const w of brookSkill.waves) {
            if (!w._mareaTriggered && w.currentRadius > 80) {
              w._mareaTriggered = true;
              synMarea.distortions.push({
                x: w.x,
                y: w.y,
                r: 10,
                maxR: 180 + franLvl * 25,
                life: 0.6,
                maxLife: 0.6,
                damage: mareaDmg,
                hits: new Set()
              });
            }
          }
        }

        // Actualizar distorsiones psíquicas
        for (let i = synMarea.distortions.length - 1; i >= 0; i--) {
          const d = synMarea.distortions[i];
          d.life -= dt;
          const prog = 1 - (d.life / d.maxLife);
          d.r = 10 + prog * (d.maxR - 10);

          if (game.enemies) {
            for (const e of game.enemies) {
              if (!e || e.isDead || e.isConverting || d.hits.has(e)) continue;
              if (Math.hypot(e.x - d.x, e.y - d.y) <= d.r) {
                d.hits.add(e);
                e.takeDamage(d.damage, true, '#9b5de5', game.combatTexts);
                e.slowTimer = 1.2;
                e.slowFactor = 0.60;
                if (game.particles && game.particles.burst) {
                  game.particles.burst(e.x, e.y, 4, '#9b5de5', 130);
                }
              }
            }
          }

          if (d.life <= 0) synMarea.distortions.splice(i, 1);
        }
      }

      // 6. POKKE + RANDY: "Polinización Sónica"
      const synPoli = this.synergies.polinizacion_sonica;
      if (synPoli && synPoli.unlocked) {
        const randyLvl = this.getMemberAbilityLevel('randy', 'acorde');
        const leafDmg = (35 + randyLvl * 12) * (this.leader.stats ? (this.leader.stats.damageMult || 1) : 1);

        synPoli.shootTimer = (synPoli.shootTimer || 0) - dt;
        if (synPoli.shootTimer <= 0 && game.enemies && game.enemies.length > 0) {
          synPoli.shootTimer = 1.4; // Disparo cada 1.4s
          const leafCount = 4;
          for (let k = 0; k < leafCount; k++) {
            const angle = (Math.PI * 2 * k) / leafCount + Math.random() * 0.4;
            synPoli.leaves.push({
              x: this.leader.x,
              y: this.leader.y,
              vx: Math.cos(angle) * 440,
              vy: Math.sin(angle) * 440,
              life: 1.2,
              maxLife: 1.2,
              damage: leafDmg,
              hits: new Set()
            });
          }
        }

        // Actualizar hojas botánicas
        for (let i = synPoli.leaves.length - 1; i >= 0; i--) {
          const l = synPoli.leaves[i];
          l.life -= dt;
          l.x += l.vx * dt;
          l.y += l.vy * dt;

          if (game.enemies) {
            for (const e of game.enemies) {
              if (!e || e.isDead || e.isConverting || l.hits.has(e)) continue;
              if (Math.hypot(e.x - l.x, e.y - l.y) <= 24 + (e.radius || 16)) {
                l.hits.add(e);
                e.takeDamage(l.damage, true, '#26de81', game.combatTexts);
                if (game.particles && game.particles.burst) {
                  game.particles.burst(e.x, e.y, 3, '#26de81', 110);
                }
                l.life = 0;
                break;
              }
            }
          }

          if (l.life <= 0) synPoli.leaves.splice(i, 1);
        }
      }

      // 7. CÉSAR + FRAN: "Riff Cuántico Sísmico" (Vórtice gravitatorio morado-dorado)
      const synRiff = this.synergies.riff_cuantico;
      if (synRiff && synRiff.unlocked && this.leader && game.enemies) {
        synRiff.timer = (synRiff.timer || 0) - dt;
        if (synRiff.timer <= 0 && game.enemies.length > 0) {
          synRiff.timer = 2.4;
          const live = game.enemies.filter(e => e && !e.isDead && !e.isConverting && Math.hypot(e.x - this.leader.x, e.y - this.leader.y) < 380);
          const tgt = live[0];
          if (tgt) {
            synRiff.vortices.push({ x: tgt.x, y: tgt.y, r: 95, life: 1.5, maxLife: 1.5, damage: 42 * (this.leader.stats ? (this.leader.stats.damageMult || 1) : 1) });
          }
        }
        for (let i = synRiff.vortices.length - 1; i >= 0; i--) {
          const v = synRiff.vortices[i];
          v.life -= dt;
          for (const e of game.enemies) {
            if (!e || e.isDead || e.isConverting) continue;
            const d = Math.hypot(e.x - v.x, e.y - v.y);
            if (d <= v.r && d > 10) {
              if (!e.isBoss && !e.isMiniBoss) { e.x += ((v.x - e.x) / d) * 110 * dt; e.y += ((v.y - e.y) / d) * 110 * dt; }
              e.takeDamage(v.damage * dt, false, '#e056fd');
            }
          }
          if (v.life <= 0) synRiff.vortices.splice(i, 1);
        }
      }

      // 8. CÉSAR + RANDY: "Sobrecarga Tectónica" (Cadena eléctrica de raíz)
      const synTec = this.synergies.sobrecarga_tectonica;
      if (synTec && synTec.unlocked && this.leader && game.enemies) {
        synTec.timer = (synTec.timer || 0) - dt;
        if (synTec.timer <= 0) {
          synTec.timer = 1.9;
          const live = game.enemies.filter(e => e && !e.isDead && !e.isConverting && Math.hypot(e.x - this.leader.x, e.y - this.leader.y) < 340).slice(0, 4);
          if (live.length >= 2) {
            const cDmg = 46 * (this.leader.stats ? (this.leader.stats.damageMult || 1) : 1);
            live.forEach(e => e.takeDamage(cDmg, true, '#ff9f43', game.combatTexts));
            synTec.chains.push({ pts: live.map(e => ({ x: e.x, y: e.y })), life: 0.35, maxLife: 0.35 });
          }
        }
        for (let i = synTec.chains.length - 1; i >= 0; i--) { synTec.chains[i].life -= dt; if (synTec.chains[i].life <= 0) synTec.chains.splice(i, 1); }
      }

      // 9. BROCK + RANDY: "Tormenta Hidropónica" (Géiser botánico curativo + slow)
      const synHidro = this.synergies.tormenta_hidroponica;
      if (synHidro && synHidro.unlocked && this.leader && game.enemies) {
        synHidro.timer = (synHidro.timer || 0) - dt;
        if (synHidro.timer <= 0) {
          synHidro.timer = 2.3;
          const live = game.enemies.filter(e => e && !e.isDead && !e.isConverting && Math.hypot(e.x - this.leader.x, e.y - this.leader.y) < 350);
          if (live.length > 0) {
            const tgt = live[0];
            const gDmg = 48 * (this.leader.stats ? (this.leader.stats.damageMult || 1) : 1);
            tgt.takeDamage(gDmg, true, '#1dd1a1', game.combatTexts);
            tgt.slowTimer = 1.6; tgt.slowFactor = 0.55;
            if (typeof this.leader.heal === 'function') this.leader.heal(2);
            synHidro.geysers.push({ x: tgt.x, y: tgt.y, r: 64, life: 0.5, maxLife: 0.5 });
          }
        }
        for (let i = synHidro.geysers.length - 1; i >= 0; i--) { synHidro.geysers[i].life -= dt; if (synHidro.geysers[i].life <= 0) synHidro.geysers.splice(i, 1); }
      }

      // 10. POKE + FRAN: "Eco Astral Hipnótico" (Prismas estelares que aplican Yaringan)
      const synEco = this.synergies.eco_astral;
      if (synEco && synEco.unlocked && this.leader && game.enemies) {
        synEco.timer = (synEco.timer || 0) - dt;
        if (synEco.timer <= 0) {
          synEco.timer = 1.8;
          const live = game.enemies.filter(e => e && !e.isDead && !e.isConverting && Math.hypot(e.x - this.leader.x, e.y - this.leader.y) < 420).slice(0, 2);
          live.forEach((tgt) => {
            const a = Math.atan2(tgt.y - this.leader.y, tgt.x - this.leader.x);
            synEco.prisms.push({ x: this.leader.x, y: this.leader.y, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480, life: 1.0, damage: 42 * (this.leader.stats ? (this.leader.stats.damageMult || 1) : 1), hits: new Set() });
          });
        }
        for (let i = synEco.prisms.length - 1; i >= 0; i--) {
          const p = synEco.prisms[i];
          p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
          for (const e of game.enemies) {
            if (!e || e.isDead || e.isConverting || p.hits.has(e)) continue;
            if (Math.hypot(e.x - p.x, e.y - p.y) <= 22 + (e.radius || 14)) {
              p.hits.add(e); e.yaringanMarked = true; e.yaringanTimer = 4.0;
              e.takeDamage(p.damage, true, '#ff79c6', game.combatTexts);
              if (p.hits.size >= 3) p.life = 0;
            }
          }
          if (p.life <= 0) synEco.prisms.splice(i, 1);
        }
      }

      // Bonus dinámico Trío (3+ elementos) / Cuarteto (4+ elementos) / Quinto Acorde (5 elementos) en vivo!
      const comboInfo = this.computeActiveSkillCombos();
      if (this.leader && this.leader.stats && typeof this.leader.setSkillBonus === 'function') {
        this.leader.setSkillBonus('band_matrix_dmg', 'skillDmgPct', comboInfo.bonusPct / 100);
      }
      if (comboInfo.tier >= 3 && this.leader && game.enemies) {
        this._skillMatrixTimer = (this._skillMatrixTimer || 2.5) - dt;
        if (this._skillMatrixTimer <= 0) {
          this._skillMatrixTimer = comboInfo.tier >= 4 ? 3.5 : 4.5;
          const r = (comboInfo.tier >= 4 ? 230 : 180) * (this.leader.stats ? (this.leader.stats.areaMult || 1) : 1);
          const dmg = (38 + comboInfo.tier * 16) * (this.leader.stats ? (this.leader.stats.damageMult || 1) : 1);
          let struck = false;
          for (const e of game.enemies) {
            if (!e || e.isDead || e.isConverting) continue;
            if (Math.hypot(e.x - this.leader.x, e.y - this.leader.y) <= r) {
              e.takeDamage(dmg, true, '#ffea00', game.combatTexts);
              struck = true;
            }
          }
          if (struck && game.particles && game.particles.burst) {
            game.particles.burst(this.leader.x, this.leader.y, comboInfo.tier * 4, '#ffea00', 165);
          }
        }
      }
    }

    _distToSegSq(px, py, x1, y1, x2, y2) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq <= 0.0001) return (px - x1) * (px - x1) + (py - y1) * (py - y1);
      let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
      if (t < 0) t = 0; else if (t > 1) t = 1;
      const projX = x1 + t * dx;
      const projY = y1 + t * dy;
      return (px - projX) * (px - projX) + (py - projY) * (py - projY);
    }

    _updateFullBand(dt, game) {
      // Buff pasivo limpio base de +10% daño y velocidad al tener Banda Completa
      if (this.leader && this.leader.stats && !this.fullBandBuffApplied) {
        this.leader.stats.damageMult = (this.leader.stats.damageMult || 1) * 1.10;
        this.leader.stats.speedMult = (this.leader.stats.speedMult || 1) * 1.10;
        this.fullBandBuffApplied = true;
      }

      if (!this.leader || !game) return;
      const enemies = Array.isArray(game.enemies) ? game.enemies : [];
      const res = this.getBandResonancePower();
      const dmgStat = (this.leader.stats ? (this.leader.stats.damageMult || 1) : 1) * res.mult;
      const areaStat = this.leader.stats ? (this.leader.stats.areaMult || 1) : 1;
      const nowMs = performance.now();

      if (this._bandPentagramFlash > 0) this._bandPentagramFlash = Math.max(0, this._bandPentagramFlash - dt);

      // ================================================================
      // A. ARMA GRUPAL ELEGIDA DE BANDA COMPLETA (5/5, Máx Nv.3)
      // ================================================================
      const bw = this.bandWeapon;
      if (bw && this.members.length >= 5) {
        const bwLvl = Math.min(3, Math.max(1, bw.level || 1));
        const bwDmgScale = (1 + (bwLvl - 1) * 0.48) * dmgStat;
        const bwCdMult = 1 / (1 + (bwLvl - 1) * 0.22);

        this._bandWeaponCooldownTimer -= dt;
        if (this._bandWeaponCooldownTimer <= 0) {
          if (bw.id === 'band_pentagrama') {
            this._bandWeaponCooldownTimer = 1.18 * bwCdMult;
            this._bandPentagramFlash = 0.65;
            const starDmg = 86 * bwDmgScale;
            const hitSet = new Set();
            this._bandPentagramTargets = [];
            const outerPts = this.members.slice(1).map(m => ({ x: m.x, y: m.y, color: m.color || '#ffea00', ang: Math.atan2(m.y - this.leader.y, m.x - this.leader.x) }));
            outerPts.sort((a, b) => a.ang - b.ang);
            const segs = [];
            for (let oi = 0; oi < outerPts.length; oi++) {
              segs.push([outerPts[oi], outerPts[(oi + 1) % outerPts.length]]);
            }
            for (const e of enemies) {
              if (!e || e.isDead || e.isConverting) continue;
              const hitRadSq = Math.pow(46 + (e.radius || 16), 2);
              const distLeader = Math.hypot(e.x - this.leader.x, e.y - this.leader.y);
              let hitOuter = (distLeader <= 275 * areaStat);
              if (!hitOuter) {
                for (const [pa, pb] of segs) {
                  if (this._distToSegSq(e.x, e.y, pa.x, pa.y, pb.x, pb.y) <= hitRadSq) {
                    hitOuter = true;
                    break;
                  }
                }
              }
              if (hitOuter && !hitSet.has(e)) {
                hitSet.add(e);
                const isBoss = !!(e.isBoss || e.isSuperBoss || e.isElite);
                e.takeDamage(starDmg * (isBoss ? 1.65 : 1.0), bwLvl === 3 || isBoss, '#ffea00', game.combatTexts);
                const ka = Math.atan2(e.y - this.leader.y, e.x - this.leader.x);
                e.applyKnockback(Math.cos(ka) * 140, Math.sin(ka) * 140);
                if (this._bandPentagramTargets.length < 10) {
                  const srcM = outerPts.length > 0 ? outerPts[this._bandPentagramTargets.length % outerPts.length] : this.leader;
                  this._bandPentagramTargets.push({ x1: srcM.x, y1: srcM.y, x2: e.x, y2: e.y, color: srcM.color || '#ffea00' });
                }
              }
            }
            // Ondas armónicas desde los 5 integrantes
            const waveMaxR = (145 + bwLvl * 30) * areaStat;
            for (const m of this.members) {
              if (this._bandWaves.length >= 24) this._bandWaves.shift();
              this._bandWaves.push({
                x: m.x, y: m.y, r: 16, maxR: waveMaxR,
                life: 0.42, maxLife: 0.42, color: m.color || '#ffea00',
                damage: 44 * bwDmgScale, hit: new Set()
              });
            }
          } else if (bw.id === 'band_meteoro_recital') {
            this._bandWeaponCooldownTimer = 2.05 * bwCdMult;
            const meteorCounts = [5, 5, 7, 10][bwLvl];
            const mColors = ['#ff6b81', '#ff9f43', '#00d2d3', '#a29bfe', '#2ed573'];
            // Priorizar Jefes/Élites y enemigos cercanos
            const live = enemies.filter(e => e && !e.isDead && !e.isConverting && Math.hypot(e.x - this.leader.x, e.y - this.leader.y) < 620);
            live.sort((a, b) => {
              const ba = (a.isBoss || a.isSuperBoss || a.isElite) ? 1 : 0;
              const bb = (b.isBoss || b.isSuperBoss || b.isElite) ? 1 : 0;
              if (ba !== bb) return bb - ba;
              return Math.hypot(a.x - this.leader.x, a.y - this.leader.y) - Math.hypot(b.x - this.leader.x, b.y - this.leader.y);
            });
            for (let k = 0; k < meteorCounts; k++) {
              if (this._bandMeteors.length >= 18) break;
              const target = live.length > 0 ? live[k % Math.min(live.length, 6)] : null;
              const ang = (Math.PI * 2 * k) / meteorCounts + (Math.random() - 0.5) * 0.4;
              const tx = target ? target.x + (Math.random() - 0.5) * 44 : this.leader.x + Math.cos(ang) * 180;
              const ty = target ? target.y + (Math.random() - 0.5) * 44 : this.leader.y + Math.sin(ang) * 180;
              this._bandMeteors.push({
                tx, ty,
                x: tx - 90, y: ty - 280 - k * 24,
                delay: k * 0.06,
                fallTime: 0.28,
                timer: 0.28,
                radius: (88 + bwLvl * 18) * areaStat,
                damage: 88 * bwDmgScale,
                color: mColors[k % mColors.length],
                bwLvl
              });
            }
          } else if (bw.id === 'band_caravana_cosmica') {
            this._bandWeaponCooldownTimer = 0.70 * bwCdMult;
            const live = enemies.filter(e => e && !e.isDead && !e.isConverting && Math.hypot(e.x - this.leader.x, e.y - this.leader.y) < 580);
            live.sort((a, b) => ((b.isBoss || b.isSuperBoss) ? 1 : 0) - ((a.isBoss || a.isSuperBoss) ? 1 : 0)
              || Math.hypot(a.x - this.leader.x, a.y - this.leader.y) - Math.hypot(b.x - this.leader.x, b.y - this.leader.y));
            const bounces = bwLvl; // 1, 2 o 3 rebotes
            const singleBossBonus = (live.length <= 2 && live[0] && (live[0].isBoss || live[0].isSuperBoss || live[0].isColossal)) ? 1.45 : 1.0;
            for (let i = 0; i < this.members.length; i++) {
              if (this._bandProjectiles.length >= 35) this._bandProjectiles.shift();
              const m = this.members[i];
              const tgt = live.length > 0 ? live[i % live.length] : null;
              const ang = tgt ? Math.atan2(tgt.y - m.y, tgt.x - m.x) : ((Math.PI * 2 * i) / 5 + nowMs * 0.002);
              const spd = 580 + bwLvl * 65;
              this._bandProjectiles.push({
                x: m.x, y: m.y,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
                speed: spd,
                damage: 68 * bwDmgScale * singleBossBonus,
                color: m.color || '#00f3ff',
                bouncesLeft: bounces,
                life: 1.6,
                isFiebre: false,
                hitSet: new Set()
              });
            }
          }
        }

        // Orbes orbitales activos para Caravana Cósmica
        if (bw.id === 'band_caravana_cosmica') {
          this._bandWispsAngle += dt * (2.8 + bwLvl * 0.65);
          const orbR = 96 * areaStat;
          for (let i = 0; i < 5; i++) {
            const ang = this._bandWispsAngle + (Math.PI * 2 * i) / 5;
            const ox = this.leader.x + Math.cos(ang) * orbR;
            const oy = this.leader.y + Math.sin(ang) * orbR;
            for (const e of enemies) {
              if (!e || e.isDead || e.isConverting) continue;
              if (Math.hypot(e.x - ox, e.y - oy) <= 30 + (e.radius || 14)) {
                if (!e._lastBandOrbHit || nowMs - e._lastBandOrbHit > 250) {
                  e._lastBandOrbHit = nowMs;
                  e.takeDamage(44 * bwDmgScale, false, this.members[i] ? this.members[i].color : '#00f3ff', game.combatTexts);
                }
              }
            }
          }
        }
      }

      // ================================================================
      // B. LAS 3 HABILIDADES NUEVAS DE BANDA COMPLETA (5/5, Máx Nv.3)
      // ================================================================
      // 1. Armonía Total 5/5 (Curación HP/s + Aura Ralentizadora / Sonic Push)
      const skArmonia = this.getBandSkill('bskill_armonia_total');
      if (skArmonia && this.leader.stats) {
        const aLvl = Math.min(3, Math.max(1, skArmonia.level || 1));
        const healRates = [0, 4, 7, 12];
        this._armoniaHealAcc += healRates[aLvl] * dt;
        if (this._armoniaHealAcc >= 1) {
          const healAmt = Math.floor(this._armoniaHealAcc);
          this._armoniaHealAcc -= healAmt;
          if (typeof this.leader.heal === 'function') this.leader.heal(healAmt);
          else this.leader.stats.hp = Math.min(this.leader.stats.maxHp, this.leader.stats.hp + healAmt);
        }
        const auraR = (175 + aLvl * 35) * areaStat;
        for (const e of enemies) {
          if (!e || e.isDead || e.isConverting) continue;
          const d = Math.hypot(e.x - this.leader.x, e.y - this.leader.y);
          if (d < auraR && (!e._lastArmoniaTick || nowMs - e._lastArmoniaTick > 700)) {
            e._lastArmoniaTick = nowMs;
            e.takeDamage((12 + aLvl * 8) * dmgStat, false, '#2ed573', game.combatTexts);
            if (!e.isBoss && !e.isSuperBoss && d > 1) {
              e.applyKnockback(((e.x - this.leader.x) / d) * (75 + aLvl * 25), ((e.y - this.leader.y) / d) * (75 + aLvl * 25));
            }
          }
        }
      }

      // 2. Bis Sincronizado 5/5 (Cadenas eléctricas desde los 5 integrantes)
      const skBis = this.getBandSkill('bskill_bis_sincronizado');
      if (skBis) {
        const bLvl = Math.min(3, Math.max(1, skBis.level || 1));
        const bCooldowns = [3.2, 3.2, 2.4, 1.7];
        const maxTargets = [7, 7, 11, 16][bLvl];
        this._bandSkillBisTimer -= dt;
        if (this._bandSkillBisTimer <= 0) {
          this._bandSkillBisTimer = bCooldowns[bLvl];
          const nearby = enemies.filter(e => e && !e.isDead && !e.isConverting && Math.hypot(e.x - this.leader.x, e.y - this.leader.y) < 520);
          nearby.sort((a, b) => ((b.isBoss || b.isSuperBoss) ? 1 : 0) - ((a.isBoss || a.isSuperBoss) ? 1 : 0)
            || Math.hypot(a.x - this.leader.x, a.y - this.leader.y) - Math.hypot(b.x - this.leader.x, b.y - this.leader.y));
          const hits = nearby.slice(0, maxTargets);
          const chainDmg = (48 + bLvl * 24) * dmgStat;
          hits.forEach((e, idx) => {
            const origin = this.members[idx % this.members.length] || this.leader;
            const isBoss = !!(e.isBoss || e.isSuperBoss);
            e.takeDamage(chainDmg * (isBoss ? 1.25 : 1), bLvl === 3, '#a29bfe', game.combatTexts);
            e.applyKnockback((e.x - origin.x) * 0.45, (e.y - origin.y) * 0.45);
            if (this._bandChains.length >= 22) this._bandChains.shift();
            this._bandChains.push({
              x1: origin.x, y1: origin.y, x2: e.x, y2: e.y,
              life: 0.24, maxLife: 0.24, color: origin.color || '#a29bfe'
            });
          });
        }
      }

      // 3. Fiebre de Estadio 5/5 (Recarga rápida de Ultimate + Olas Doradas anti-Jefe)
      const skFiebre = this.getBandSkill('bskill_fiebre_estadio');
      if (skFiebre) {
        const fLvl = Math.min(3, Math.max(1, skFiebre.level || 1));
        if (this.leader.ultimate && !this.leader.ultimate.isActive) {
          const ultRates = [0, 1.8, 3.2, 5.2];
          this.leader.ultimate.charge = Math.min(100, (this.leader.ultimate.charge || 0) + ultRates[fLvl] * dt);
        }
        this._bandSkillFiebreTimer -= dt;
        if (this._bandSkillFiebreTimer <= 0) {
          this._bandSkillFiebreTimer = [2.2, 2.2, 1.75, 1.3][fLvl];
          const live = enemies.filter(e => e && !e.isDead && !e.isConverting && Math.hypot(e.x - this.leader.x, e.y - this.leader.y) < 640);
          live.sort((a, b) => (b.hp || 0) - (a.hp || 0));
          if (live.length > 0) {
            const tgt = live[0];
            const baseAng = Math.atan2(tgt.y - this.leader.y, tgt.x - this.leader.x);
            const count = fLvl; // 1, 2 o 3 olas
            for (let s = 0; s < count; s++) {
              if (this._bandProjectiles.length >= 35) this._bandProjectiles.shift();
              const spread = (s - (count - 1) / 2) * 0.16;
              const ang = baseAng + spread;
              this._bandProjectiles.push({
                x: this.leader.x, y: this.leader.y,
                vx: Math.cos(ang) * 660, vy: Math.sin(ang) * 660,
                speed: 660,
                damage: (62 + fLvl * 26) * dmgStat,
                color: '#ff9f43',
                bouncesLeft: 0,
                life: 1.35,
                isFiebre: true,
                bossMult: 1.35 + fLvl * 0.05,
                hitSet: new Set()
              });
            }
          }
        }
      }

      // ================================================================
      // C. SIMULACIÓN DE PROYECTILES, ONDAS, METEOROS, CRÁTERES Y CADENAS
      // ================================================================
      for (let i = this._bandWaves.length - 1; i >= 0; i--) {
        const w = this._bandWaves[i];
        w.life -= dt;
        w.r = w.maxR * (1 - Math.max(0, w.life / w.maxLife));
        for (const e of enemies) {
          if (!e || e.isDead || e.isConverting || w.hit.has(e)) continue;
          if (Math.hypot(e.x - w.x, e.y - w.y) <= w.r + (e.radius || 14)) {
            w.hit.add(e);
            e.takeDamage(w.damage, false, w.color, game.combatTexts);
          }
        }
        if (w.life <= 0) this._bandWaves.splice(i, 1);
      }

      for (let i = this._bandMeteors.length - 1; i >= 0; i--) {
        const mt = this._bandMeteors[i];
        if (mt.delay > 0) {
          mt.delay -= dt;
          continue;
        }
        mt.timer -= dt;
        const p = Math.max(0, 1 - mt.timer / mt.fallTime);
        mt.x = mt.tx - 90 * (1 - p);
        mt.y = mt.ty - 280 * (1 - p);
        if (mt.timer <= 0) {
          for (const e of enemies) {
            if (!e || e.isDead || e.isConverting) continue;
            if (Math.hypot(e.x - mt.tx, e.y - mt.ty) <= mt.radius + (e.radius || 14)) {
              const isBoss = !!(e.isBoss || e.isSuperBoss || e.isElite);
              e.takeDamage(mt.damage * (isBoss ? 1.25 : 1.0), true, mt.color, game.combatTexts);
              const ka = Math.atan2(e.y - mt.ty, e.x - mt.tx);
              e.applyKnockback(Math.cos(ka) * 180, Math.sin(ka) * 180);
            }
          }
          if (game.particles && game.particles.burst) {
            game.particles.burst(mt.tx, mt.ty, 6, mt.color, 180);
          }
          if (this._bandCraters.length >= 16) this._bandCraters.shift();
          this._bandCraters.push({
            x: mt.tx, y: mt.ty, radius: mt.radius * 0.72,
            life: 2.6, maxLife: 2.6, tick: 0.1,
            damage: mt.damage * 0.24, color: mt.color
          });
          this._bandMeteors.splice(i, 1);
        }
      }

      for (let i = this._bandCraters.length - 1; i >= 0; i--) {
        const cr = this._bandCraters[i];
        cr.life -= dt;
        cr.tick -= dt;
        if (cr.tick <= 0) {
          cr.tick = 0.45;
          for (const e of enemies) {
            if (!e || e.isDead || e.isConverting) continue;
            if (Math.hypot(e.x - cr.x, e.y - cr.y) <= cr.radius + (e.radius || 12)) {
              e.takeDamage(cr.damage, false, cr.color, game.combatTexts);
            }
          }
        }
        if (cr.life <= 0) this._bandCraters.splice(i, 1);
      }

      for (let i = this._bandProjectiles.length - 1; i >= 0; i--) {
        const pr = this._bandProjectiles[i];
        pr.life -= dt;
        // Homing suave para Caravana Cósmica
        if (!pr.isFiebre && enemies.length > 0) {
          let best = null;
          let bestD = 320;
          for (const e of enemies) {
            if (!e || e.isDead || e.isConverting || pr.hitSet.has(e)) continue;
            const d = Math.hypot(e.x - pr.x, e.y - pr.y);
            if (d < bestD) { bestD = d; best = e; }
          }
          if (best) {
            const want = Math.atan2(best.y - pr.y, best.x - pr.x);
            const cur = Math.atan2(pr.vy, pr.vx);
            let diff = want - cur;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            const nextAng = cur + diff * Math.min(1, dt * 8.5);
            pr.vx = Math.cos(nextAng) * pr.speed;
            pr.vy = Math.sin(nextAng) * pr.speed;
          }
        }
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;

        let removeProj = pr.life <= 0;
        for (const e of enemies) {
          if (!e || e.isDead || e.isConverting || pr.hitSet.has(e)) continue;
          if (Math.hypot(e.x - pr.x, e.y - pr.y) <= (pr.isFiebre ? 34 : 22) + (e.radius || 14)) {
            pr.hitSet.add(e);
            const isBoss = !!(e.isBoss || e.isSuperBoss || e.isElite);
            const mult = (pr.isFiebre && isBoss) ? (pr.bossMult || 1.35) : 1.0;
            e.takeDamage(pr.damage * mult, pr.isFiebre, pr.color, game.combatTexts);
            if (!pr.isFiebre) {
              if (pr.bouncesLeft > 0) {
                pr.bouncesLeft--;
                let nextT = null;
                let nd = 280;
                for (const cand of enemies) {
                  if (!cand || cand.isDead || cand.isConverting || pr.hitSet.has(cand)) continue;
                  const d2 = Math.hypot(cand.x - pr.x, cand.y - pr.y);
                  if (d2 < nd) { nd = d2; nextT = cand; }
                }
                if (nextT) {
                  const ba = Math.atan2(nextT.y - pr.y, nextT.x - pr.x);
                  pr.vx = Math.cos(ba) * pr.speed;
                  pr.vy = Math.sin(ba) * pr.speed;
                } else {
                  removeProj = true;
                }
              } else {
                removeProj = true;
              }
              break;
            }
          }
        }
        if (removeProj) this._bandProjectiles.splice(i, 1);
      }

      for (let i = this._bandChains.length - 1; i >= 0; i--) {
        this._bandChains[i].life -= dt;
        if (this._bandChains[i].life <= 0) this._bandChains.splice(i, 1);
      }
    }

    /**
     * Renderizado en Canvas 2D
     */
    drawFloorZones(ctx, camera) {
      if (!ctx || !camera) return;
      const reg = (typeof window.pokkeGetVfxRegulator === 'function')
        ? window.pokkeGetVfxRegulator(true)
        : { alpha: 1, allowLighter: true };
      const prevComp = window._pokkeCompanionVfxPass;
      const prevMult = window._pokkeActiveVfxAlphaMult;
      window._pokkeCompanionVfxPass = true;
      window._pokkeActiveVfxAlphaMult = reg.alpha;
      try {
        if (!this.fullBandChoiceShown) {
          for (let i = 1; i < this.members.length; i++) {
            const m = this.members[i];
            if (m && m.skills) {
              for (const s of m.skills) {
                if (s && typeof s.drawFloor === 'function') s.drawFloor(ctx, camera);
              }
            }
          }
          this._drawCrossSynergies(ctx, camera, 'floor');
        }
        if (this.fullBandMode) {
          this._drawFullBandAura(ctx, camera, 'floor');
        }
      } finally {
        window._pokkeCompanionVfxPass = !!prevComp;
        window._pokkeActiveVfxAlphaMult = (prevMult !== undefined ? prevMult : 1);
      }
    }

    drawBodiesOnly(ctx, camera) {
      if (!ctx || !camera) return;
      const sortedCompanions = this.members.slice(1).sort((a, b) => a.y - b.y);
      for (const m of sortedCompanions) {
        if (!camera.isInView(m.x, m.y, 70)) continue;

        ctx.save();
        ctx.translate(m.x, m.y);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.ellipse(0, 16, 18, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        const masterDraw = window.drawProceduralAvatarMaster;
        if (typeof masterDraw === 'function') {
          const isFinalBossNow = !!(this.game && this.game.spawner && this.game.spawner.finalBossSpawned);
          const maxStageAllowed = isFinalBossNow ? 3 : 2;
          const weaponStage = m.weapon ? (m.weapon.stage >= 3 ? 2 : (m.weapon.stage === 2 ? 2 : (m.weapon.level >= 5 ? 1 : 0))) : 0;
          const leaderStage = (this.leader && this.leader.evolutionStage !== undefined) ? this.leader.evolutionStage : 0;
          const visStage = Math.min(maxStageAllowed, Math.max(weaponStage, Math.min(maxStageAllowed, leaderStage)));
          masterDraw.call({
            characterId: m.id,
            color: m.color,
            facingRight: m.facingRight,
            facingDirection: m.facingDirection || (m.facingRight ? 'right' : 'left'),
            facing8Dir: m.facing8Dir,
            isMoving: m.isMoving !== undefined ? m.isMoving : (this.leader ? this.leader.isMoving : false),
            walkCycle: m.walkCycle,
            evolutionStage: visStage,
            attackTimer: m.attackFlashTimer || 0
          }, ctx, 0, 0);
        } else {
          ctx.fillStyle = m.color;
          ctx.beginPath();
          ctx.arc(0, 0, 16, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.font = 'bold 11px "Rajdhani", sans-serif';
        ctx.fillStyle = m.color;
        ctx.textAlign = 'center';
        ctx.shadowColor = m.color;
        ctx.shadowBlur = 8;
        ctx.fillText(m.name, 0, 28);
        ctx.shadowBlur = 0;

        ctx.restore();
      }
    }

    drawCompanionAndBandVfx(ctx, camera) {
      if (!ctx || !camera) return;
      const reg = (typeof window.pokkeGetVfxRegulator === 'function')
        ? window.pokkeGetVfxRegulator(true)
        : { alpha: 1, allowLighter: true };
      const prevComp = window._pokkeCompanionVfxPass;
      const prevMult = window._pokkeActiveVfxAlphaMult;
      window._pokkeCompanionVfxPass = true;
      window._pokkeActiveVfxAlphaMult = reg.alpha;
      try {
        if (!this.fullBandChoiceShown) {
          for (let i = 1; i < this.members.length; i++) {
            const m = this.members[i];
            if (!m) continue;
            if (m.weapon) {
              if (typeof m.weapon.drawDiscs === 'function') m.weapon.drawDiscs(ctx, m);
              if (typeof m.weapon.draw === 'function') m.weapon.draw(ctx, camera);
            }
            if (m.skills) {
              for (const s of m.skills) {
                if (s && typeof s.draw === 'function') s.draw(ctx, camera);
              }
            }
          }
          this._drawCrossSynergies(ctx, camera, 'vfx');
        }
        if (this.fullBandMode) {
          this._drawFullBandAura(ctx, camera, 'vfx');
        }
      } finally {
        window._pokkeCompanionVfxPass = !!prevComp;
        window._pokkeActiveVfxAlphaMult = (prevMult !== undefined ? prevMult : 1);
      }
    }

    draw(ctx, camera) {
      if (!ctx || !camera) return;
      this.drawFloorZones(ctx, camera);
      this.drawBodiesOnly(ctx, camera);
      this.drawCompanionAndBandVfx(ctx, camera);
    }

    /**
     * Renderizado en HUD de pantalla (coordenadas fijas, fuera de cámara)
     */
    drawHUD(ctx) {
      if (!ctx) return;
      this._drawBanner(ctx);
    }

    _drawCrossSynergies(ctx, camera, passFilter = 'all') {
      const drawFloor = (passFilter === 'all' || passFilter === 'floor');
      const drawVfx = (passFilter === 'all' || passFilter === 'vfx');
      const vfxReg = (typeof window.pokkeGetVfxRegulator === 'function')
        ? window.pokkeGetVfxRegulator(true)
        : { alpha: 1, allowLighter: true };
      const applyA = (typeof window.pokkeApplyVfxAlpha === 'function') ? window.pokkeApplyVfxAlpha : (a => a);

      // Zonas en el suelo (debajo de los cuerpos)
      if (drawFloor) {
        const synChill = this.synergies.furgoneta_chill;
        if (synChill && synChill.unlocked) {
          ctx.save();
          for (const c of synChill.clouds) {
            if (!camera.isInView(c.x, c.y, c.r)) continue;
            const alpha = applyA(Math.max(0, c.life / c.maxLife) * 0.25);
            ctx.fillStyle = `rgba(72, 219, 251, ${alpha})`;
            ctx.beginPath();
            ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        const synMarea = this.synergies.marea_psicodelica;
        if (synMarea && synMarea.unlocked) {
          ctx.save();
          if (vfxReg.allowLighter) ctx.globalCompositeOperation = 'lighter';
          for (const d of synMarea.distortions) {
            if (!camera.isInView(d.x, d.y, d.r)) continue;
            const alpha = applyA(Math.max(0, d.life / d.maxLife) * 0.72);
            ctx.strokeStyle = `rgba(155, 93, 229, ${alpha})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }

        const synRiff = this.synergies.riff_cuantico;
        if (synRiff && synRiff.unlocked) {
          ctx.save();
          if (vfxReg.allowLighter) ctx.globalCompositeOperation = 'lighter';
          for (const v of synRiff.vortices) {
            if (!camera.isInView(v.x, v.y, v.r)) continue;
            const a = applyA(Math.max(0, v.life / v.maxLife) * 0.78);
            ctx.strokeStyle = `rgba(224, 86, 253, ${a})`; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(v.x, v.y, v.r * (0.6 + Math.max(0, v.life / v.maxLife) * 0.4), 0, Math.PI * 2); ctx.stroke();
          }
          ctx.restore();
        }

        const synHidro = this.synergies.tormenta_hidroponica;
        if (synHidro && synHidro.unlocked) {
          ctx.save();
          if (vfxReg.allowLighter) ctx.globalCompositeOperation = 'lighter';
          for (const g of synHidro.geysers) {
            if (!camera.isInView(g.x, g.y, g.r)) continue;
            const rawA = Math.max(0, g.life / g.maxLife);
            if (typeof window.pokkeDrawPixelBurst === 'function') {
              window.pokkeDrawPixelBurst(ctx, g.x, g.y, Math.max(36, g.r * 1.25), rawA * 2.0, 2, rawA * 0.80);
            }
          }
          ctx.restore();
        }
      }

      if (!drawVfx) return;

      // 1. Pogo Blindado (Púas orbitales en CirculoSocial)
      const synPogo = this.synergies.pogo_blindado;
      if (synPogo && synPogo.unlocked && this.leader) {
        const circuloSkill = (this.leader.skills || []).find(s => s.id === 'skill_circulo_social') ||
          (this.getMember('poke') && this.getMember('poke').skills ? this.getMember('poke').skills.find(s => s.id === 'skill_circulo_social') : null);

        if (circuloSkill && circuloSkill.activeZones) {
          ctx.save();
          ctx.globalAlpha = applyA(0.95);
          for (const zone of circuloSkill.activeZones) {
            if (!camera.isInView(zone.x, zone.y, zone.radius + 40)) continue;
            const spikeCount = 6;
            for (let s = 0; s < spikeCount; s++) {
              const ang = synPogo.orbitAngle + (Math.PI * 2 * s) / spikeCount;
              const sx = zone.x + Math.cos(ang) * zone.radius;
              const sy = zone.y + Math.sin(ang) * zone.radius;

              ctx.save();
              ctx.translate(sx, sy);
              ctx.rotate(ang + Math.PI / 2);

              ctx.fillStyle = '#ff4757';
              ctx.beginPath();
              ctx.moveTo(-7, 0);
              ctx.lineTo(7, 0);
              ctx.lineTo(0, -22);
              ctx.closePath();
              ctx.fill();

              ctx.strokeStyle = '#ffea00';
              ctx.lineWidth = 2;
              ctx.stroke();

              ctx.restore();
            }
          }
          ctx.restore();
        }
      }

      // 2. Acople Acuático (Ondas expansivas Azul Cian de Brook)
      const synAcople = this.synergies.acople_acuatico;
      if (synAcople && synAcople.unlocked) {
        for (const w of synAcople.waves) {
          if (!camera.isInView(w.x, w.y, w.r)) continue;
          const alpha = Math.max(0, w.life / w.maxLife);
          if (typeof window.pokkeDrawPixelSlash === 'function') {
            window.pokkeDrawPixelSlash(ctx, w.x, w.y, Math.max(24, w.r * 0.9), alpha * 4.5, 2, alpha * 0.78, 0.95);
          }
        }
      }

      // 3. Estela Eléctrica (Nodos Verde Neón de Randy)
      const synEstela = this.synergies.estela_electrica;
      if (synEstela && synEstela.unlocked) {
        for (const node of synEstela.nodes) {
          if (!camera.isInView(node.x, node.y, 40)) continue;
          const alpha = Math.max(0, node.life / node.maxLife);
          if (typeof window.pokkeDrawPixelBurst === 'function') {
            window.pokkeDrawPixelBurst(ctx, node.x, node.y, 26, alpha * 3, 4, alpha * 0.85);
          }
        }
      }

      // 6. Polinización Sónica (Hojas cortantes de Randy & Pokke)
      const synPoli = this.synergies.polinizacion_sonica;
      if (synPoli && synPoli.unlocked) {
        ctx.save();
        ctx.globalAlpha = applyA(0.92);
        for (const l of synPoli.leaves) {
          if (!camera.isInView(l.x, l.y, 16)) continue;
          ctx.save();
          ctx.translate(l.x, l.y);
          ctx.fillStyle = '#26de81';
          ctx.beginPath();
          ctx.ellipse(0, 0, 8, 4, Math.atan2(l.vy, l.vx), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      const synTec = this.synergies.sobrecarga_tectonica;
      if (synTec && synTec.unlocked) {
        for (const c of synTec.chains) {
          if (c.pts.length < 2) continue;
          const ca = Math.max(0, c.life / c.maxLife);
          for (let j = 0; j < c.pts.length - 1; j++) {
            if (typeof window.pokkeDrawPixelBeam === 'function') {
              window.pokkeDrawPixelBeam(ctx, c.pts[j].x, c.pts[j].y, c.pts[j + 1].x, c.pts[j + 1].y, 18, 1, ca * 0.88, true);
            }
          }
        }
      }

      const synEco = this.synergies.eco_astral;
      if (synEco && synEco.unlocked) {
        for (const p of synEco.prisms) {
          if (!camera.isInView(p.x, p.y, 22)) continue;
          if (typeof window.pokkeDrawPixelBurst === 'function') {
            window.pokkeDrawPixelBurst(ctx, p.x, p.y, 24, 0.4, 3, 0.86);
          }
        }
      }
    }

    _drawFullBandAura(ctx, camera, passFilter = 'all') {
      if (this.members.length < 5) return;

      const drawFloor = (passFilter === 'all' || passFilter === 'floor');
      const drawVfx = (passFilter === 'all' || passFilter === 'vfx');
      const vfxReg = (typeof window.pokkeGetVfxRegulator === 'function')
        ? window.pokkeGetVfxRegulator(true)
        : { alpha: 1, allowLighter: true };
      const applyA = (typeof window.pokkeApplyVfxAlpha === 'function') ? window.pokkeApplyVfxAlpha : (a => a);

      ctx.save();
      const time = performance.now() / 1000;

      if (drawFloor) {
        // Cráteres ardientes de Pogo Meteorito
        for (const cr of this._bandCraters) {
          if (!camera.isInView(cr.x, cr.y, cr.radius + 20)) continue;
          const a = Math.max(0, cr.life / cr.maxLife);
          ctx.fillStyle = cr.color;
          ctx.globalAlpha = applyA(a * 0.24);
          ctx.beginPath();
          ctx.arc(cr.x, cr.y, cr.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffea00';
          ctx.globalAlpha = applyA(a * 0.55);
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // Aura pentagonal sutil de Armonía Total alrededor del líder
        const skArm = this.getBandSkill('bskill_armonia_total');
        if (skArm && this.leader && camera.isInView(this.leader.x, this.leader.y, 260)) {
          const auraR = 175 + (skArm.level || 1) * 35;
          ctx.strokeStyle = '#2ed573';
          ctx.globalAlpha = applyA(0.18 + Math.sin(time * 3) * 0.04);
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(this.leader.x, this.leader.y, auraR, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      if (!drawVfx) {
        ctx.restore();
        return;
      }

      // Anillo armónico + haces Pixel-Art de Sinfonía del Pentagrama 5/5 (Dorado Estelar)
      if (this._bandPentagramFlash > 0 && this.members.length === 5) {
        const fa = Math.min(1, this._bandPentagramFlash / 0.65);
        const outerPts = this.members.slice(1).map(m => ({ x: m.x, y: m.y, ang: Math.atan2(m.y - this.leader.y, m.x - this.leader.x) }));
        outerPts.sort((a, b) => a.ang - b.ang);
        if (outerPts.length >= 3 && typeof window.pokkeDrawPixelBeam === 'function') {
          for (let oi = 0; oi < outerPts.length; oi++) {
            const pA = outerPts[oi];
            const pB = outerPts[(oi + 1) % outerPts.length];
            window.pokkeDrawPixelBeam(ctx, pA.x, pA.y, pB.x, pB.y, 14, 5, fa * 0.62, false);
          }
        }
        if (Array.isArray(this._bandPentagramTargets) && typeof window.pokkeDrawPixelBeam === 'function') {
          for (const tgt of this._bandPentagramTargets) {
            window.pokkeDrawPixelBeam(ctx, tgt.x1, tgt.y1, tgt.x2, tgt.y2, 22, 5, fa * 0.88, true);
          }
        }
        if (typeof window.pokkeDrawWeaponPixel === 'function') {
          for (const m of this.members) {
            window.pokkeDrawWeaponPixel(ctx, 'band_pentagrama', m.x, m.y - 2, time * 0.5, 0.95, applyA(fa * 0.92));
          }
        }
      }

      // Ondas expansivas Pixel-Art de Sinfonía del Pentagrama (Dorado Estelar)
      for (const w of this._bandWaves) {
        if (!camera.isInView(w.x, w.y, w.maxR + 20)) continue;
        const wa = Math.max(0, w.life / w.maxLife);
        if (typeof window.pokkeDrawPixelBurst === 'function') {
          window.pokkeDrawPixelBurst(ctx, w.x, w.y, Math.max(36, w.r * 1.15), time * 0.8, 5, wa * 0.72);
        } else {
          ctx.strokeStyle = w.color || '#ffea00';
          ctx.globalAlpha = applyA(wa * 0.85);
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Cadenas eléctricas Pixel-Art de Bis Sincronizado (Verde Voltáico / Cian según cadena)
      for (let chi = 0; chi < this._bandChains.length; chi++) {
        const ch = this._bandChains[chi];
        const a = Math.max(0, ch.life / ch.maxLife);
        const chVar = (chi % 2 === 0) ? 4 : 3;
        if (typeof window.pokkeDrawPixelBeam === 'function') {
          window.pokkeDrawPixelBeam(ctx, ch.x1, ch.y1, ch.x2, ch.y2, 18, chVar, a * 0.88, true);
        } else {
          ctx.strokeStyle = ch.color || '#a29bfe';
          ctx.globalAlpha = applyA(a * 0.9);
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(ch.x1, ch.y1);
          ctx.lineTo(ch.x2, ch.y2);
          ctx.stroke();
        }
      }

      // Meteoros cayendo de Pogo Meteorito (sprite cometa pixel-art 16-bit!)
      for (const mt of this._bandMeteors) {
        if (mt.delay > 0) {
          ctx.strokeStyle = mt.color;
          ctx.globalAlpha = 0.55;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(mt.tx, mt.ty, mt.radius * 0.5, 0, Math.PI * 2);
          ctx.stroke();
          continue;
        }
        ctx.strokeStyle = mt.color;
        ctx.globalAlpha = 0.52;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(mt.tx, mt.ty, mt.radius * 0.75, 0, Math.PI * 2);
        ctx.stroke();

        if (typeof window.pokkeDrawWeaponPixel === 'function') {
          window.pokkeDrawWeaponPixel(ctx, 'band_meteoro_recital', mt.x, mt.y, Math.atan2(mt.ty - mt.y, mt.tx - mt.x) - Math.PI * 0.25, 1.35, 0.98);
        } else {
          ctx.fillStyle = mt.color;
          ctx.globalAlpha = 0.95;
          ctx.beginPath(); ctx.arc(mt.x, mt.y, 16, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Proyectiles de Caravana Cósmica y Olas Fiebre de Estadio
      for (const pr of this._bandProjectiles) {
        if (!camera.isInView(pr.x, pr.y, 40)) continue;
        ctx.fillStyle = pr.color;
        ctx.globalAlpha = 0.95;
        if (pr.isFiebre) {
          const ang = Math.atan2(pr.vy, pr.vx);
          ctx.save();
          ctx.translate(pr.x, pr.y);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.arc(0, 0, 22, -1.1, 1.1);
          ctx.lineWidth = 6;
          ctx.strokeStyle = '#ffea00';
          ctx.stroke();
          ctx.restore();
        } else if (typeof window.pokkeDrawWeaponPixel === 'function') {
          window.pokkeDrawWeaponPixel(ctx, 'band_caravana_cosmica', pr.x, pr.y, Math.atan2(pr.vy, pr.vx) * 0.2, 0.92, 0.96);
        } else {
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, 8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Orbes relicario elementales pixel-art de Caravana Cósmica (5 reliquias únicas en órbita)
      if (this.bandWeapon && this.bandWeapon.id === 'band_caravana_cosmica' && this.leader) {
        const orbR = 92 * (this.leader.stats ? (this.leader.stats.areaMult || 1) : 1);
        const relicKeys = ['poke_eco', 'cesar_realidad', 'brock_manija', 'fran_chamanico', 'randy_botanica'];
        for (let i = 0; i < 5; i++) {
          const ang = this._bandWispsAngle + (Math.PI * 2 * i) / 5;
          const ox = this.leader.x + Math.cos(ang) * orbR;
          const oy = this.leader.y + Math.sin(ang) * orbR;
          if (typeof window.pokkeDrawWeaponPixel === 'function') {
            window.pokkeDrawWeaponPixel(ctx, relicKeys[i % relicKeys.length], ox, oy, ang + Math.PI * 0.5, 0.92, 0.96);
          } else {
            ctx.fillStyle = (this.members[i] && this.members[i].color) || '#00f3ff';
            ctx.globalAlpha = 0.9;
            ctx.beginPath(); ctx.arc(ox, oy, 10, 0, Math.PI * 2); ctx.fill();
          }
        }
      }

      // Notas y destellos individuales armónicos con el color propio de cada integrante
      for (let i = 0; i < this.members.length; i++) {
        const m = this.members[i];
        if (!camera.isInView(m.x, m.y, 48)) continue;
        const sparkleY = m.y - 24 + Math.sin(time * 3.2 + i * 1.4) * 5;
        ctx.fillStyle = m.color || '#00f3ff';
        ctx.globalAlpha = 0.78;
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(i % 2 === 0 ? '♪' : '★', m.x + Math.cos(time * 2.5 + i) * 18, sparkleY);
      }
      ctx.restore();
    }

    _drawBanner(ctx) {
      if (this.banner.timer <= 0) return;
      if (this.game && this.game.state && this.game.state !== 'PLAYING') return;

      const progress = this.banner.timer / this.banner.maxTime;
      const alpha = Math.min(1, progress * 4, (1 - progress) * 4);

      ctx.save();
      // Dibujar centrado en el tercio superior de la pantalla (coordenadas de pantalla fijas)
      const screenW = ctx.canvas.width;
      const centerX = screenW / 2;
      const topY = 90;

      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = 'rgba(8, 2, 16, 0.88)';
      ctx.strokeStyle = this.banner.color;
      ctx.lineWidth = 2;

      const boxW = Math.min(680, screenW - 40);
      const boxH = 68;

      ctx.beginPath();
      ctx.roundRect(centerX - boxW / 2, topY - boxH / 2, boxW, boxH, 10);
      ctx.fill();
      ctx.stroke();

      ctx.font = 'bold 20px "Rajdhani", sans-serif';
      ctx.fillStyle = this.banner.color;
      ctx.textAlign = 'center';
      ctx.shadowColor = this.banner.color;
      ctx.shadowBlur = 12;
      ctx.fillText(this.banner.title, centerX, topY - 6);

      ctx.font = '14px "Rajdhani", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.shadowBlur = 0;
      ctx.fillText(this.banner.subtitle, centerX, topY + 18);

      ctx.restore();
    }
  }

  // Exportar singleton global seguro
  window.SquadManager = new SquadManagerClass();

})(typeof window !== 'undefined' ? window : this);
