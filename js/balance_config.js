/**
 * js/balance_config.js
 * MÓDULO CENTRAL DE BALANCE, PROGRESIÓN FRENÉTICA DE 10 MINUTOS Y SISTEMA ANTI-ONE-SHOT
 * Todas las constantes son fácilmente editables desde window.BALANCE_CONFIG.
 */
(function(window) {
  'use strict';

  const BALANCE_CONFIG = {
    RUN_DURATION_SEC: 600, // 10 minutos frenéticos

    EXP: {
      xpNext(L) {
        const lvl = Math.max(1, Math.floor(L || 1));
        return Math.floor(22 + 13.5 * lvl + 2.35 * Math.pow(lvl, 1.92));
      }
    },

    EVOLUTIONS: [
      {
        stage: 0,
        name: 'Base',
        minLevel: 1,
        maxLevel: 9,
        minRunTime: 0,
        bonuses: { hpPct: 0, dmgPct: 0, atkSpdPct: 0, areaPct: 0 }
      },
      {
        stage: 1,
        name: 'FASE 1',
        sub: '¡Primer Despertar Musical!',
        minLevel: 10,
        minRunTime: 165, // 2:45 min
        bonuses: { hpPct: 0.18, dmgPct: 0.20, atkSpdPct: 0.12, skillDmgPct: 0.14, areaPct: 0, speedPct: 0.08, critChance: 0.04 }
      },
      {
        stage: 2,
        name: 'FASE 2',
        sub: '¡Aura Overdrive Desatada!',
        minLevel: 20,
        minRunTime: 360, // 6:00 min (progresión madura sin sobrepoder temprano)
        bonuses: { hpPct: 0.24, dmgPct: 0.24, atkSpdPct: 0.12, skillDmgPct: 0.22, areaPct: 0.08, speedPct: 0.06, critChance: 0.06 }
      },
      {
        stage: 3,
        name: 'FASE 3',
        sub: '¡Forma Rostremkran Definitiva!',
        minLevel: 26,
        minRunTime: 600,
        requiresFinalBoss: true, // Estrictamente reservada para la llegada del Boss Final
        bonuses: { hpPct: 0.35, dmgPct: 0.38, atkSpdPct: 0.16, skillDmgPct: 0.32, areaPct: 0, speedPct: 0.08, critChance: 0.10 },
        enableDynamicAura: true
      }
    ],

    GEMS: {
      mergeIntervalSec: 1.2,
      periodicVisualMergeSec: 3.8,
      mergeThresholdCount: 55,
      periodicMergeThreshold: 42,
      mergeRadiusPx: 4.5 * 32, // 4.5 metros = 144px
      tiers: [
        { maxVal: 10, variant: 'emerald', color: '#2ed573', radius: 8 },
        { maxVal: 35, variant: 'cyan', color: '#00d2ff', radius: 9 },
        { maxVal: 99, variant: 'amethyst', color: '#e056fd', radius: 11 },
        { maxVal: Infinity, variant: 'crimson', color: '#ff3838', radius: 14 }
      ]
    },

    COMBAT: {
      SKILL_MAX_LEVEL: 8,
      SKILL_DMG_PER_LEVEL: 0.20, // B(n) = B0 * (1 + 0.20 * (n - 1))
      SKILL_POWER_MULT: 1.32,
      SKILL_CADENCE_MULT: 1.00, // Cadencia ágil para viabilidad de builds centradas en habilidades
      MIN_SKILL_CD: 0.40,
      LEADER_MAX_SKILLS: 3,
      FUSION_MAIN_MIN_LEVEL: 8,
      FUSION_PARTNER_MIN_LEVEL: 4,
      FUSION_DPS_MULT: 1.65,
      SKILL_OWNER_MAP: {
        poke:  ['skill_yaringan', 'skill_circulo_social', 'skill_amplificador_hada'],
        cesar: ['skill_modo_furgoneta', 'skill_pua_sismica', 'skill_estereo_blindado'],
        brock: ['skill_cruzada', 'skill_colgado_extremo', 'skill_olas_platillo'],
        fran:  ['skill_locura_cosmica', 'skill_inspiracion_lotus', 'skill_sinte_astral', 'skill_panadero_desencaramamelo'],
        randy: ['skill_acorde_espinoso', 'skill_fotosintesis_sonora', 'skill_resonancia_vegetal']
      },
      SKILL_FUSIONS: [
        {
          id: 'fusion_yaringan_cosmica',
          mainSkillId: 'skill_yaringan',
          compatibleSkills: ['skill_locura_cosmica', 'skill_cruzada', 'skill_modo_furgoneta', 'skill_acorde_espinoso', 'skill_sinte_astral'],
          title: 'FUSIÓN: OJO CUÁNTICO HADA',
          subtitle: '👁️⚡ Sinergia de Banda (x1.65 DPS Base)',
          description: 'Fusiona Yaringan Nv.8 con una habilidad aliada Nv.4+: multiplica x1.65 el DPS base y las marcas estallan con potencia cósmica.',
          icon: '👁️✨',
          color: '#ffea00'
        },
        {
          id: 'fusion_furgoneta_tsunami',
          mainSkillId: 'skill_modo_furgoneta',
          compatibleSkills: ['skill_cruzada', 'skill_olas_platillo', 'skill_circulo_social', 'skill_yaringan', 'skill_acorde_espinoso'],
          title: 'FUSIÓN: CLIO TURBO MAREMOTO',
          subtitle: '🚗🌊 Sinergia de Banda (x1.65 DPS Base)',
          description: 'Fusiona Clio Turbo Nv.8 con un aliado Nv.4+: el Clio derrapa con energía acuática/sónica causando x1.65 DPS base.',
          icon: '🚐🌊',
          color: '#ffea00'
        },
        {
          id: 'fusion_cruzada_sismica',
          mainSkillId: 'skill_cruzada',
          compatibleSkills: ['skill_pua_sismica', 'skill_estereo_blindado', 'skill_fotosintesis_sonora', 'skill_yaringan', 'skill_locura_cosmica'],
          title: 'FUSIÓN: CRUZADA TECTÓNICA',
          subtitle: '🥁🌋 Sinergia de Banda (x1.65 DPS Base)',
          description: 'Fusiona Cruzada Nv.8 con un aliado Nv.4+: cada compás libera mareas sísmicas de x1.65 DPS base.',
          icon: '⚡🌋',
          color: '#ffea00'
        },
        {
          id: 'fusion_locura_astral',
          mainSkillId: 'skill_locura_cosmica',
          compatibleSkills: ['skill_yaringan', 'skill_amplificador_hada', 'skill_resonancia_vegetal', 'skill_cruzada', 'skill_pua_sismica'],
          title: 'FUSIÓN: TRANCE PARALELO',
          subtitle: '🌀🌸 Sinergia de Banda (x1.65 DPS Base)',
          description: 'Fusiona Fran The Creator Nv.8 con un aliado Nv.4+: desata relámpagos astrales de x1.65 DPS base.',
          icon: '🌀⚡',
          color: '#ffea00'
        },
        {
          id: 'fusion_espinoso_lotus',
          mainSkillId: 'skill_acorde_espinoso',
          compatibleSkills: ['skill_inspiracion_lotus', 'skill_sinte_astral', 'skill_pua_sismica', 'skill_yaringan', 'skill_colas', 'skill_olas_platillo'],
          title: 'FUSIÓN: ZARZA ESTELAR',
          subtitle: '🌿🪷 Sinergia de Banda (x1.65 DPS Base)',
          description: 'Fusiona Acorde Espinoso Nv.8 con un aliado Nv.4+: espinas electrificadas con x1.65 DPS base.',
          icon: '🌿⚡',
          color: '#ffea00'
        }
      ],
      CAPS: {
        ARMOR_DENOM: 45,           // armor / (armor + 45)
        MAX_DODGE: 0.60,           // 60% general
        MAX_DODGE_BOSS: 0.50,      // 50% vs Jefes
        BASE_CRIT_MAX: 1.0,        // 100% crit base -> excedente va a Megacrítico
        MEGACRIT_MULT: 2.5,
        MAX_HEAL_PCT_PER_SEC: 0.06 // 6% HP máx. por segundo
      }
    },

    WAVE_DIRECTOR: {
      hpMult(tMin) {
        const late = Math.max(0, tMin - 3.5);
        return 0.92 + 0.21 * tMin + 0.036 * Math.pow(tMin, 1.85) + late * 0.14 + 0.012 * late * late;
      },
      dmgMult(tMin) {
        const late = Math.max(0, tMin - 4.0);
        return 0.78 + 0.12 * tMin + 0.009 * tMin * tMin + late * 0.04;
      },
      maxEnemies(tMin) {
        // Olas tempranas idénticas (2:18 justo), oleadas medias/tardías con mayor presión táctica
        if (tMin >= 22) return 160;
        const cap = tMin <= 5 ? (26 + 5 * tMin) : (52 + 7 * (tMin - 5));
        return Math.min(108, Math.floor(cap));
      },
      spawnInterval(tMin) {
        return Math.max(0.46, 1.28 - 0.068 * tMin);
      },
      packSize(tMin, activeCount = 0) {
        const base = tMin < 2.0 ? 2 : (tMin < 6.0 ? 3 : 4);
        const lowDensityBonus = activeCount < Math.max(10, Math.floor(12 + 3 * tMin)) ? 1 : 0;
        return base + lowDensityBonus;
      },
      bandMult(nb) {
        const clamped = Math.max(1, Math.min(5, nb || 1));
        return 1 + 0.20 * (clamped - 1);
      },
      ELITE_HP_MULT: 3.6,
      ELITE_BASE_RATE: 0.10,
      ELITE_LATE_RATE: 0.28,
      DECLINE_RECRUIT_BUFF: {
        xpBonus: 0.18,
        dmgBonus: 0.14,
        hpFlat: 25
      },
      RIFTS_SEC: [95, 200, 310, 420, 525], // 5 Grietas en 10m (elección táctica real entre Banda 5/5 o aliado Mítico)
      ARENA_MINIBOSSES_SEC: [165, 330, 465], // Min 2:45, 5:30, 7:45
      FINAL_BOSS_SEC: 600,                   // Min 10:00
      PHASES: [
      { startSec: 0,   endSec: 55,  xpRange: [5, 7],   eliteChance: 0.04, roster: ['CELL_ZOMBIE', 'DISCOUNT_RUNNER', 'RUSH_CITIZEN'], isSwarm: true },
        { startSec: 55,  endSec: 135, xpRange: [7, 10],  eliteChance: 0.06, roster: ['CELL_ZOMBIE', 'DISCOUNT_RUNNER', 'RUSH_CITIZEN', 'ALGORITHM_HATER'] },
        { startSec: 135, endSec: 215, xpRange: [9, 12],  eliteChance: 0.10, roster: ['CELL_ZOMBIE', 'RUSH_CITIZEN', 'ALGORITHM_HATER', 'SOUND_ENGINEER_SNIPER', 'AUDIO_CABLE_CREEPER', 'MOSH_PIT_PUNKER'] },
        { startSec: 215, endSec: 360, xpRange: [10, 14], eliteChance: 0.14, roster: ['RUSH_CITIZEN', 'BOUNCER_GUARD', 'ALGORITHM_HATER', 'SILENCE_DRONE', 'SOUND_ENGINEER_SNIPER', 'MOSH_PIT_PUNKER', 'OVERLOAD_FAN'] },
        { startSec: 360, endSec: 495, xpRange: [11, 15], eliteChance: 0.20, roster: ['BOUNCER_GUARD', 'ALGORITHM_HATER', 'SILENCE_DRONE', 'OVERLOAD_FAN', 'CORP_PRODUCER', 'MOSH_PIT_PUNKER', 'SOUND_ENGINEER_SNIPER'] },
        { startSec: 495, endSec: 600, xpRange: [13, 18], eliteChance: 0.24, roster: ['BOUNCER_GUARD', 'ALGORITHM_HATER', 'SILENCE_DRONE', 'OVERLOAD_FAN', 'CORP_PRODUCER', 'MOSH_PIT_PUNKER', 'SOUND_ENGINEER_SNIPER', 'AUDIO_CABLE_CREEPER'] }
      ]
    },

    BOSS_ANTI_ONESHOT: {
      DPS_WINDOW_SEC: 15,
      ENTRY_IMMUNITY_SEC: 1.5,
      COLOSSAL_ENTRY_IMMUNITY_SEC: 3.4,
      PHASE_TRANSITION_IMMUNITY_SEC: 2.0,
      COLOSSAL_PHASE_IMMUNITY_SEC: 4.5,
      RIFT_ENTRY_IMMUNITY_SEC: 0.45,
      RIFT_PHASE_IMMUNITY_SEC: 1.15,
      VULNERABILITY_TIME_MULT: 2.0,
      VULNERABILITY_DMG_MULT: 1.75,
      PLAYER_DAMAGE_FLOORS: {
        NORMAL: 0.095, // 9.5% player.maxHp (justo sin meta-tienda)
        AREA: 0.175,   // 17.5% player.maxHp (castigo táctico ante telegrafiados)
        ULTIMATE: 0.36 // 36% player.maxHp (Final Boss / Hardcore)
      },
      PROFILES: {
        ARENA_MINIBOSS: {
          hpFloorFormula: (hpMobT) => 26 * hpMobT,
          tObj: 22,
          hitCapPct: 0.12,
          phases: 1,
          cutoffs: [],
          barrierDuration: 0
        },
        RIFT_1: { hpFloor: 3500,  hpCeil: 5900,   dpsScale: 0.62, tObj: 24, hitCapPct: 0.10, phases: 3, cutoffs: [0.6667, 0.3333], barrierDuration: 2.2 },
        RIFT_2: { hpFloor: 5600,  hpCeil: 13200,  dpsScale: 0.61, tObj: 25, hitCapPct: 0.10, phases: 3, cutoffs: [0.6667, 0.3333], barrierDuration: 2.3 },
        RIFT_3: { hpFloor: 8400,  hpCeil: 19200,  dpsScale: 0.60, tObj: 25, hitCapPct: 0.11, phases: 3, cutoffs: [0.6667, 0.3333], barrierDuration: 2.4 },
        RIFT_4: { hpFloor: 11800, hpCeil: 26500,  dpsScale: 0.60, tObj: 26, hitCapPct: 0.11, phases: 3, cutoffs: [0.6667, 0.3333], barrierDuration: 2.4 },
        RIFT_5: { hpFloor: 16200, hpCeil: 35000,  dpsScale: 0.62, tObj: 27, hitCapPct: 0.11, phases: 3, cutoffs: [0.6667, 0.3333], barrierDuration: 2.7 },
        RIFT_6: { hpFloor: 21500, hpCeil: 44000,  dpsScale: 0.64, tObj: 27, hitCapPct: 0.12, phases: 3, cutoffs: [0.6667, 0.3333], barrierDuration: 2.9 },
        FINAL_BOSS: { hpFloor: 72000, hpCeil: 175000, dpsScale: 0.94, tObj: 96, hitCapPct: 0.022, phases: 3, cutoffs: [0.6667, 0.3333], barrierDuration: 20 }
      }
    },

    RIFTS: {
      // Probabilidad Mítica ultra baja por grieta (2% a 5.5%): mucho más raro que legendario
      SECRET_ALLY_CHANCE: {
        1: 0.02,
        2: 0.025,
        3: 0.03,
        4: 0.035,
        5: 0.045,
        6: 0.055
      },
      MAX_SECRET_ALLIES_PER_RUN: 1,
      SOLO_DECLINE_XP_PCT: 0.18,
      SOLO_DECLINE_DMG_PCT: 0.14,
      SOLO_DECLINE_HP_FLAT: 25
    },

    META_SHOP: []
  };

  /**
   * Motor utilitario compartido de daño, caps, dps15, barrera y gemas.
   */
  const BalanceEngine = {
    _dmgEvents: [],
    _activeClock: 0,
    _telemetry: {
      totalDmg: 0,
      hits: 0,
      crits: 0,
      maxHit: 0,
      lastHit: 0,
      recent1s: []
    },

    resetDpsWindow() {
      this._dmgEvents = [];
      this._activeClock = 0;
      this.resetTelemetry();
    },

    resetTelemetry() {
      this._telemetry = { totalDmg: 0, hits: 0, crits: 0, maxHit: 0, lastHit: 0, recent1s: [] };
    },

    tickDpsClock(dt) {
      if (dt > 0) this._activeClock += dt;
    },

    recordDamage(amount, isCrit = false, colorHint = '') {
      if (!amount || amount <= 0 || !isFinite(amount)) return;
      const now = this._activeClock;
      this._dmgEvents.push({ t: now, d: amount });
      const cutoff = now - BALANCE_CONFIG.BOSS_ANTI_ONESHOT.DPS_WINDOW_SEC;
      while (this._dmgEvents.length > 0 && this._dmgEvents[0].t < cutoff) {
        this._dmgEvents.shift();
      }
      const tel = this._telemetry;
      tel.totalDmg += amount;
      tel.hits++;
      if (isCrit) tel.crits++;
      tel.lastHit = amount;
      if (amount > tel.maxHit) tel.maxHit = amount;
      tel.recent1s.push({ t: now, d: amount });
      while (tel.recent1s.length > 0 && tel.recent1s[0].t < (now - 1.5)) {
        tel.recent1s.shift();
      }
    },

    getTelemetrySnapshot() {
      const now = this._activeClock;
      const tel = this._telemetry;
      while (tel.recent1s.length > 0 && tel.recent1s[0].t < (now - 1.5)) {
        tel.recent1s.shift();
      }
      let sum1 = 0;
      for (let i = 0; i < tel.recent1s.length; i++) sum1 += tel.recent1s[i].d;
      const dps1s = sum1 / 1.5;
      const dps15s = this.getDps15();
      const critRate = tel.hits > 0 ? Math.round((tel.crits / tel.hits) * 100) : 0;
      return {
        totalDmg: Math.round(tel.totalDmg),
        hits: tel.hits,
        crits: tel.crits,
        critRate,
        lastHit: Math.round(tel.lastHit),
        maxHit: Math.round(tel.maxHit),
        dps1s: Math.round(dps1s),
        dps15s: Math.round(dps15s)
      };
    },

    getDps15() {
      const now = this._activeClock;
      const winSec = BALANCE_CONFIG.BOSS_ANTI_ONESHOT.DPS_WINDOW_SEC;
      const cutoff = now - winSec;
      while (this._dmgEvents.length > 0 && this._dmgEvents[0].t < cutoff) {
        this._dmgEvents.shift();
      }
      let sum = 0;
      for (let i = 0; i < this._dmgEvents.length; i++) sum += this._dmgEvents[i].d;
      const elapsed = Math.min(winSec, Math.max(1, now));
      return sum / elapsed;
    },

    getSkillScaledDamage(baseDmg, level, hasFusion = false) {
      const lvl = Math.max(1, level || 1);
      const scale = 1 + BALANCE_CONFIG.COMBAT.SKILL_DMG_PER_LEVEL * (lvl - 1);
      const fusionMult = hasFusion ? BALANCE_CONFIG.COMBAT.FUSION_DPS_MULT : 1.0;
      return baseDmg * scale * fusionMult;
    },

    getCombatSkillDamage(baseDmg, level, hasFusion = false) {
      const powerMult = BALANCE_CONFIG.COMBAT.SKILL_POWER_MULT || 1.0;
      return this.getSkillScaledDamage(baseDmg, level, hasFusion) * powerMult;
    },

    getPlayerAtkSpdBonus(player) {
      if (!player) return 0;
      if (player.stats && typeof player.stats.atkSpdBonus === 'number') {
        return Math.max(-0.5, player.stats.atkSpdBonus);
      }
      const cdMult = (player.stats && player.stats.cooldownMult) ? player.stats.cooldownMult : 1.0;
      if (cdMult <= 0) return 2.0;
      return Math.max(-0.5, (1 / Math.max(0.18, cdMult)) - 1);
    },

    getEffectiveCooldown(baseCd, sumAtkSpd = 0, cdMin = BALANCE_CONFIG.COMBAT.MIN_SKILL_CD) {
      const bonus = Math.max(-0.5, sumAtkSpd || 0);
      return Math.max(cdMin, baseCd / (1 + bonus));
    },

    getEffectiveSkillCooldown(baseCd, player, cdMin = BALANCE_CONFIG.COMBAT.MIN_SKILL_CD) {
      const cadenceMult = (BALANCE_CONFIG.COMBAT && BALANCE_CONFIG.COMBAT.SKILL_CADENCE_MULT) ? BALANCE_CONFIG.COMBAT.SKILL_CADENCE_MULT : 1.0;
      const safeMin = Math.max(cdMin, BALANCE_CONFIG.COMBAT.MIN_SKILL_CD || 0.36);
      return this.getEffectiveCooldown(baseCd * cadenceMult, this.getPlayerAtkSpdBonus(player), safeMin);
    },

    getSkillOwnerId(skillId) {
      if (!skillId) return null;
      const map = BALANCE_CONFIG.COMBAT.SKILL_OWNER_MAP || {};
      for (const owner of Object.keys(map)) {
        if (map[owner].includes(skillId)) return owner;
      }
      return null;
    },

    getAvailableSkillFusions(player, squadManager) {
      const allSkills = [];
      const addSkillRef = (sk, defaultOwner) => {
        if (!sk || !sk.id) return;
        const owner = this.getSkillOwnerId(sk.id) || defaultOwner || 'poke';
        const existing = allSkills.find(item => item.skill.id === sk.id);
        if (existing) {
          if ((sk.level || 1) > (existing.skill.level || 1)) existing.skill = sk;
        } else {
          allSkills.push({ skill: sk, owner });
        }
      };

      if (player && Array.isArray(player.skills)) {
        const pOwner = player.characterId === 'brook' ? 'brock' : (player.characterId || 'poke');
        player.skills.forEach(s => addSkillRef(s, pOwner));
      }
      if (squadManager && Array.isArray(squadManager.members)) {
        squadManager.members.forEach(m => {
          const mOwner = m.id === 'brook' ? 'brock' : m.id;
          if (Array.isArray(m.skills)) m.skills.forEach(s => addSkillRef(s, mOwner));
        });
      }

      const mainMin = BALANCE_CONFIG.COMBAT.FUSION_MAIN_MIN_LEVEL;
      const partnerMin = BALANCE_CONFIG.COMBAT.FUSION_PARTNER_MIN_LEVEL;
      const fusions = BALANCE_CONFIG.COMBAT.SKILL_FUSIONS || [];
      const available = [];

      for (const f of fusions) {
        const mainEntry = allSkills.find(item => item.skill.id === f.mainSkillId);
        if (!mainEntry || mainEntry.skill.isFused || (mainEntry.skill.level || 1) < mainMin) continue;

        const partnerEntry = allSkills.find(item =>
          item.skill.id !== f.mainSkillId &&
          item.owner !== mainEntry.owner &&
          (item.skill.level || 1) >= partnerMin &&
          (f.compatibleSkills.includes(item.skill.id) || item.level >= partnerMin || (item.skill.level || 1) >= partnerMin)
        );
        if (partnerEntry) {
          available.push({
            type: 'SKILL_FUSION',
            fusionId: f.id,
            skillId: mainEntry.skill.id,
            partnerSkillId: partnerEntry.skill.id,
            mainSkill: mainEntry.skill,
            partnerSkill: partnerEntry.skill,
            title: f.title,
            subtitle: f.subtitle,
            description: `${f.description} (Socio: ${partnerEntry.skill.name} Nv.${partnerEntry.skill.level})`,
            icon: f.icon,
            color: f.color,
            isEvo: true,
            isGolden: true
          });
        }
      }
      return available;
    },

    getArmorReduction(armor) {
      const a = Math.max(0, armor || 0);
      return a / (a + BALANCE_CONFIG.COMBAT.CAPS.ARMOR_DENOM);
    },

    rollCritDamage(baseDmg, stats) {
      const critChance = Math.max(0, stats ? (stats.critChance || 0) : 0);
      const baseCritMult = stats ? (stats.critMult || 2.0) : 2.0;
      const excessCrit = Math.max(0, critChance - BALANCE_CONFIG.COMBAT.CAPS.BASE_CRIT_MAX);
      const isCrit = Math.random() < Math.min(BALANCE_CONFIG.COMBAT.CAPS.BASE_CRIT_MAX, critChance);
      const isMegaCrit = isCrit && excessCrit > 0 && Math.random() < Math.min(1, excessCrit);
      const mult = isMegaCrit ? BALANCE_CONFIG.COMBAT.CAPS.MEGACRIT_MULT : (isCrit ? baseCritMult : 1.0);
      return {
        damage: baseDmg * mult,
        isCrit: isCrit,
        isMegaCrit: isMegaCrit
      };
    },

    getGemTier(value) {
      const v = Math.max(1, value || 1);
      for (const t of BALANCE_CONFIG.GEMS.tiers) {
        if (v <= t.maxVal) return t;
      }
      return BALANCE_CONFIG.GEMS.tiers[0];
    },

    getBandCount() {
      if (window.SquadManager && Array.isArray(window.SquadManager.members)) {
        return Math.max(1, Math.min(5, window.SquadManager.members.length));
      }
      return 1;
    },

    computeBossHp(profileKey, runTimeSec = 0) {
      const prof = BALANCE_CONFIG.BOSS_ANTI_ONESHOT.PROFILES[profileKey] || BALANCE_CONFIG.BOSS_ANTI_ONESHOT.PROFILES.RIFT_1;
      const tMin = Math.max(0, (runTimeSec || 0) / 60);
      const nb = this.getBandCount();
      const bMult = BALANCE_CONFIG.WAVE_DIRECTOR.bandMult(nb);
      let hpFloor = prof.hpFloor || 2800;
      if (typeof prof.hpFloorFormula === 'function') {
        const mobHpT = 46 * BALANCE_CONFIG.WAVE_DIRECTOR.hpMult(tMin);
        hpFloor = prof.hpFloorFormula(mobHpT);
      }
      const rawDps15 = this.getDps15();
      const scaledDps = rawDps15 * (prof.dpsScale !== undefined ? prof.dpsScale : 1.0);
      let rawHp = Math.max(hpFloor, scaledDps * prof.tObj) * bMult;
      if (prof.hpCeil && prof.hpCeil > 0) {
        // Las Grietas 1v1 evitan inflarse con daño AoE masivo manteniendo techo justo dentro del timer
        const bandCeilMult = 1 + 0.08 * Math.max(0, nb - 1);
        rawHp = Math.min(rawHp, prof.hpCeil * bandCeilMult);
      }
      return Math.round(rawHp);
    },

    initBossAntiOneShot(boss, profileKey, runTimeSec = 0, precomputedHp = null) {
      if (!boss) return boss;
      const prof = BALANCE_CONFIG.BOSS_ANTI_ONESHOT.PROFILES[profileKey] || BALANCE_CONFIG.BOSS_ANTI_ONESHOT.PROFILES.RIFT_1;
      const hp = precomputedHp !== null ? Math.round(precomputedHp) : this.computeBossHp(profileKey, runTimeSec);
      boss.maxHp = hp;
      boss.hp = hp;
      boss.antiOneShotProfile = profileKey;
      boss.hitCapPct = prof.hitCapPct;
      boss.totalPhases = prof.phases;
      boss.phaseCutoffs = (prof.cutoffs || []).slice();
      boss.barrierDuration = prof.barrierDuration || 0;
      boss.currentPhase = 1;
      boss.phaseTime = 0;
      boss.entryImmunity = boss.isColossal
        ? (BALANCE_CONFIG.BOSS_ANTI_ONESHOT.COLOSSAL_ENTRY_IMMUNITY_SEC || 3.8)
        : (boss.isRiftGuardian
            ? (BALANCE_CONFIG.BOSS_ANTI_ONESHOT.RIFT_ENTRY_IMMUNITY_SEC || 0.9)
            : BALANCE_CONFIG.BOSS_ANTI_ONESHOT.ENTRY_IMMUNITY_SEC);
      boss.phaseImmunity = 0;
      boss.vulnerabilityTimer = 0;
      boss.lastBarrierPopupTime = -99;
      return boss;
    },

    tickBossAntiOneShot(boss, dt) {
      if (!boss || !boss.antiOneShotProfile) return;
      if (boss.entryImmunity > 0) {
        boss.entryImmunity = Math.max(0, boss.entryImmunity - dt);
        return;
      }
      if (boss.phaseImmunity > 0) {
        boss.phaseImmunity = Math.max(0, boss.phaseImmunity - dt);
        return;
      }
      const isVuln = (boss.vulnerabilityTimer && boss.vulnerabilityTimer > 0) || (boss.isColossal && boss.state === 'VULNERABLE_STUN');
      if (boss.vulnerabilityTimer > 0) boss.vulnerabilityTimer = Math.max(0, boss.vulnerabilityTimer - dt);
      const speedMult = isVuln ? BALANCE_CONFIG.BOSS_ANTI_ONESHOT.VULNERABILITY_TIME_MULT : 1.0;
      boss.phaseTime = (boss.phaseTime || 0) + dt * speedMult;
    },

    getBossPhaseBounds(boss) {
      const cutoffs = boss.phaseCutoffs || [];
      const phase = Math.max(1, boss.currentPhase || 1);
      const hTop = (phase === 1) ? 1.0 : (cutoffs[phase - 2] !== undefined ? cutoffs[phase - 2] : 0.5);
      const hBot = (cutoffs[phase - 1] !== undefined) ? cutoffs[phase - 1] : 0.0;
      return { hTop, hBot };
    },

    applyBossDamageWithBarrier(boss, rawDamage, combatTexts, particles, player) {
      if (!boss || boss.hp <= 0) return { applied: 0, blockedByBarrier: false, phaseChanged: false };
      if (boss.entryImmunity > 0 || boss.phaseImmunity > 0 || boss.isInvulnerable) {
        return { applied: 0, blockedByBarrier: true, immune: true, phaseChanged: false };
      }

      const isVuln = (boss.vulnerabilityTimer && boss.vulnerabilityTimer > 0) || (boss.isColossal && boss.state === 'VULNERABLE_STUN');
      let dmg = rawDamage * (isVuln ? BALANCE_CONFIG.BOSS_ANTI_ONESHOT.VULNERABILITY_DMG_MULT : 1.0);
      const hitCap = Math.max(1, boss.maxHp * (boss.hitCapPct || 0.10));
      dmg = Math.min(dmg, hitCap);

      let nextHp = boss.hp - dmg;
      let hitBarrier = false;

      if (boss.barrierDuration > 0 && boss.totalPhases > 1) {
        const { hTop, hBot } = this.getBossPhaseBounds(boss);
        const prog = Math.min(1, Math.max(0, (boss.phaseTime || 0) / boss.barrierDuration));
        const hpFloor = boss.maxHp * (hTop - (hTop - hBot) * prog);
        if (nextHp < hpFloor) {
          nextHp = hpFloor;
          hitBarrier = true;
        }
      }

      const actualApplied = Math.max(0, boss.hp - nextHp);
      boss.hp = nextHp;

      if (hitBarrier) {
        const now = this._activeClock;
        if (combatTexts && (now - (boss.lastBarrierPopupTime || -99)) >= 0.45 && typeof window.DamageNumber === 'function') {
          boss.lastBarrierPopupTime = now;
          combatTexts.push(new window.DamageNumber(boss.x, boss.y - 52, '🛡️ ¡BARRERA!', true, '#00f3ff', true));
        }
      }

      let phaseChanged = false;
      const cutoffs = boss.phaseCutoffs || [];
      while ((boss.currentPhase || 1) <= cutoffs.length && boss.hp <= boss.maxHp * cutoffs[(boss.currentPhase || 1) - 1] + 0.001) {
        boss.currentPhase = (boss.currentPhase || 1) + 1;
        boss.phase = boss.currentPhase;
        boss.phaseTime = 0;
        boss.phaseImmunity = boss.isColossal
          ? (BALANCE_CONFIG.BOSS_ANTI_ONESHOT.COLOSSAL_PHASE_IMMUNITY_SEC || 5.2)
          : (boss.isRiftGuardian
              ? (BALANCE_CONFIG.BOSS_ANTI_ONESHOT.RIFT_PHASE_IMMUNITY_SEC || 1.0)
              : BALANCE_CONFIG.BOSS_ANTI_ONESHOT.PHASE_TRANSITION_IMMUNITY_SEC);
        phaseChanged = true;

        // Onda de empuje, incremento de velocidad/patrón e inmunidad breve
        const prevSpd = boss.baseSpeed || boss.speed || 90;
        boss.baseSpeed = Math.round(prevSpd * (boss.isRiftGuardian ? 1.14 : 1.18));
        boss.speed = boss.baseSpeed;
        if (typeof boss.onPhaseChange === 'function') {
          boss.onPhaseChange(boss.currentPhase);
        }
        // Solo jefes no-grieta / no-coloso aplican leve empuje; Grietas y Coloso usan sus mecánicas propias
        if (player && !boss.isRiftGuardian && !boss.isColossal) {
          const dx = player.x - boss.x;
          const dy = player.y - boss.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < 260) {
            player.x += (dx / d) * 120;
            player.y += (dy / d) * 120;
          }
        }
        if (particles && particles.burst) {
          particles.burst(boss.x, boss.y, 35, '#ffea00', 260);
          particles.burst(boss.x, boss.y, 28, '#ff2a85', 220);
        }
        if (combatTexts && typeof window.DamageNumber === 'function') {
          let phaseMsg = `⚡ ¡FASE ${boss.currentPhase}! ⚡`;
          let phaseCol = '#ffea00';
          if (boss.isRiftGuardian) {
            if (boss.currentPhase === 2) {
              phaseMsg = '🔥 ¡BARRA ROTA: ENFURECIDO! 🔥';
              phaseCol = '#ffa502';
            } else if (boss.currentPhase >= 3) {
              phaseMsg = '💀 ¡ÚLTIMA BARRA: MODO HARDCORE! 💀';
              phaseCol = '#ff2a85';
            }
          }
          combatTexts.push(new window.DamageNumber(boss.x, boss.y - 72, phaseMsg, true, phaseCol, true));
        }
        if (window.pokkeGame && window.pokkeGame.camera && window.pokkeGame.camera.shake) {
          window.pokkeGame.camera.shake(18, 0.7);
        }
        break;
      }

      return { applied: actualApplied, blockedByBarrier: hitBarrier, phaseChanged };
    }
  };

  window.BALANCE_CONFIG = BALANCE_CONFIG;
  window.BalanceEngine = BalanceEngine;
})(typeof window !== 'undefined' ? window : this);
