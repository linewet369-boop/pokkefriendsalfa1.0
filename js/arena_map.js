/**
 * js/arena_map.js
 * MÓDULO AISLADO: ArenaMap ("La Arena del Planeta Corazón #1")
 * 
 * Cumple estrictamente con AI_RULES.md:
 * - 100% modular, desacoplado del engine monolítico.
 * - Sin mutar ni romper el audio GBA ni los sprites existentes.
 * - Integra el atlas retro sci-fi (assets/sprites/arena_tiles.jpg):
 *   1. Suelo modular sin costuras (seamless tiles 128x128): placas de metal oscuro, rejillas de ventilación y líneas de neón rítmicas (morado y cian).
 *   2. Vallas perimetrales de contención y multitud de alienígenas agolpados, agitándose al ritmo de la música.
 *   3. Gran Escenario central con tarima metálica, escalinatas frontales, pantallas gigantes con ecualizadores LED animados, micrófonos, amplificadores y el Corazón de Cristal holográfico con pulso dinámico de brillo y flotación.
 *   4. Obstáculos físicos sólidos de audio y energía (bafles masivos dual-woofer, gabinetes rack, consolas de sonido, generadores con núcleo resplandeciente, cristales de energía) con colisión deslizable y ordenamiento en profundidad Y.
 *   5. Charcos de Lodo Sónico (-30% velocidad) y Estanques de Energía Bioluminiscente (+2 HP/s de regeneración con chispas de curación).
 * - Rendimiento estricto a 60 FPS con viewport culling en cámara.
 */

(function(window) {
  'use strict';

  // Coordenadas exactas en el atlas con margen de recorte limpio de 2px (inset)
  const ATLAS_REGIONS = {
    // 1. Suelo (2px inset)
    tile_metal_plain: { sx: 2, sy: 2, sw: 340, sh: 316 },
    tile_grate: { sx: 682, sy: 2, sw: 340, sh: 316 },
    tile_neon_purple: { sx: 1042, sy: 2, sw: 340, sh: 316 },
    tile_neon_cyan: { sx: 1382, sy: 2, sw: 340, sh: 316 },
    tile_neon_blue: { sx: 1722, sy: 2, sw: 340, sh: 316 },

    // Barreras y Multitud de Fans Alienígenas
    barrier_top: { sx: 2122, sy: 34, sw: 264, sh: 131 },
    barrier_bottom: { sx: 2122, sy: 174, sw: 264, sh: 131 },
    alien_crowd: { sx: 62, sy: 964, sw: 1236, sh: 282 },

    // Gran Escenario y Corazón de Cristal
    stage_platform_left: { sx: 38, sy: 354, sw: 360, sh: 242 },
    stage_platform_right: { sx: 434, sy: 354, sw: 368, sh: 242 },
    stage_stairs_center: { sx: 854, sy: 358, sw: 304, sh: 238 },
    crystal_heart: { sx: 1222, sy: 350, sw: 256, sh: 244 },
    equalizer_screen_flat: { sx: 1558, sy: 350, sw: 316, sh: 246 },
    equalizer_screen_angled: { sx: 1926, sy: 350, sw: 224, sh: 246 },
    spotlight_cyan: { sx: 2198, sy: 352, sw: 176, sh: 116 },
    spotlight_magenta: { sx: 2398, sy: 352, sw: 296, sh: 116 },

    // Bafles de Audio y Equipamiento de Concierto
    speaker_large_1: { sx: 50, sy: 602, sw: 212, sh: 344 },
    speaker_large_2: { sx: 294, sy: 602, sw: 196, sh: 344 },
    speaker_single_3: { sx: 534, sy: 602, sw: 188, sh: 338 },
    amp_combo_1: { sx: 758, sy: 602, sw: 206, sh: 344 },
    amp_combo_2: { sx: 978, sy: 602, sw: 206, sh: 344 },
    mixing_console_large: { sx: 1218, sy: 632, sw: 316, sh: 314 },
    mixer_small: { sx: 1542, sy: 602, sw: 188, sh: 344 },
    mic_stand: { sx: 1960, sy: 602, sw: 76, sh: 336 },
    rack_cabinet_1: { sx: 2206, sy: 636, sw: 204, sh: 308 },
    rack_cabinet_2: { sx: 2434, sy: 602, sw: 248, sh: 344 },

    // Debris y Cristales
    crashed_console: { sx: 1358, sy: 962, sw: 464, sh: 284 },
    crystal_cyan_cluster: { sx: 2472, sy: 962, sw: 196, sh: 266 },

    // Charcos y Estanques
    puddle_sonic_mud_1: { sx: 58, sy: 1272, sw: 288, sh: 216 },
    puddle_sonic_mud_2: { sx: 386, sy: 1272, sw: 288, sh: 216 },
    pool_bioluminescent_1: { sx: 714, sy: 1252, sw: 288, sh: 230 },
    pool_bioluminescent_2: { sx: 1042, sy: 1252, sw: 292, sh: 230 },

    // Generadores Eléctricos
    generator_core_box: { sx: 1382, sy: 1262, sw: 216, sh: 226 },
    transformer_boxes: { sx: 1632, sy: 1262, sw: 266, sh: 226 }
  };

  class ArenaMap {
    constructor(bounds = null) {
      this.tileSize = 32; // Escala real 32x32 px por baldosa matching densidad de personajes

      this.bounds = bounds || {
        minX: -2500, maxX: 2500,
        minY: -1395, maxY: 1395,
        width: 5000, height: 2790,
        walkableMargin: 70
      };

      // Carga del Atlas
      this.atlas = null;
      if (typeof GAME_SPRITE_CACHE !== 'undefined' && GAME_SPRITE_CACHE.arena_tiles) {
        this.atlas = GAME_SPRITE_CACHE.arena_tiles;
      } else if (typeof window !== 'undefined' && window.GAME_SPRITE_CACHE && window.GAME_SPRITE_CACHE.arena_tiles) {
        this.atlas = window.GAME_SPRITE_CACHE.arena_tiles;
      } else if (typeof Image !== 'undefined') {
        this.atlas = new Image();
        this.atlas.src = 'assets/sprites/arena_tiles_clean.png';
      }

      this.regions = ATLAS_REGIONS;

      // 1. Layout estructurado de props con sombra de contacto (sin bafles volando en el centro):
      // - Torres de sonido en las 4 esquinas
      // - Monitores de piso al frente del escenario (fuera del pasillo central |x| < 350)
      // - Consola FOH centrada al fondo sur
      this.obstacles = [
        // Torres de Sonido Esquina Noroeste
        { id: 'corner_nw_spk', x: -2060, y: -1110, radius: 52, height: 105, type: 'speaker_large_1', accent: '#00f3ff' },
        { id: 'corner_nw_rack', x: -1910, y: -1160, radius: 42, height: 84, type: 'rack_cabinet_1', accent: '#9b5de5' },

        // Torres de Sonido Esquina Noreste
        { id: 'corner_ne_spk', x: 2060, y: -1110, radius: 52, height: 105, type: 'speaker_large_2', accent: '#ff007f' },
        { id: 'corner_ne_rack', x: 1910, y: -1160, radius: 42, height: 84, type: 'rack_cabinet_2', accent: '#00f3ff' },

        // Torres de Sonido Esquina Suroeste
        { id: 'corner_sw_spk', x: -2060, y: 1120, radius: 50, height: 96, type: 'speaker_large_1', accent: '#00f3ff' },
        { id: 'corner_sw_gen', x: -1900, y: 1160, radius: 46, height: 76, type: 'generator_core_box', accent: '#00f3ff' },

        // Torres de Sonido Esquina Sureste
        { id: 'corner_se_spk', x: 2060, y: 1120, radius: 50, height: 96, type: 'speaker_large_2', accent: '#ff007f' },
        { id: 'corner_se_gen', x: 1900, y: 1160, radius: 48, height: 76, type: 'transformer_boxes', accent: '#ff9f43' },

        // Monitores de Piso al Frente del Gran Escenario (lados izquierdo/derecho sin tapar el pasillo central)
        { id: 'stage_mon_l1', x: -490, y: -1020, radius: 34, height: 48, type: 'amp_combo_1', accent: '#ff2a85' },
        { id: 'stage_mon_l2', x: -390, y: -1020, radius: 34, height: 48, type: 'amp_combo_2', accent: '#00f3ff' },
        { id: 'stage_mon_r1', x: 390, y: -1020, radius: 34, height: 48, type: 'amp_combo_1', accent: '#00f3ff' },
        { id: 'stage_mon_r2', x: 490, y: -1020, radius: 34, height: 48, type: 'amp_combo_2', accent: '#ff2a85' },

        // Consola Central de Mezcla FOH al fondo sur
        { id: 'console_foh', x: 0, y: 1150, radius: 56, height: 74, type: 'mixing_console_large', accent: '#f1c40f' }
      ];

      // Cajas de equipo rompibles distribuidas lógicamente por el campo (sueltan EXP, Oro o Curación)
      this.breakables = [
        { id: 'brk_1', x: -720, y: -520, radius: 26, hp: 3, maxHp: 3, isBroken: false, respawnTimer: 0, flashTimer: 0 },
        { id: 'brk_2', x: 720, y: -520, radius: 26, hp: 3, maxHp: 3, isBroken: false, respawnTimer: 0, flashTimer: 0 },
        { id: 'brk_3', x: -720, y: 420, radius: 26, hp: 3, maxHp: 3, isBroken: false, respawnTimer: 0, flashTimer: 0 },
        { id: 'brk_4', x: 720, y: 420, radius: 26, hp: 3, maxHp: 3, isBroken: false, respawnTimer: 0, flashTimer: 0 },
        { id: 'brk_5', x: -1380, y: -180, radius: 26, hp: 3, maxHp: 3, isBroken: false, respawnTimer: 0, flashTimer: 0 },
        { id: 'brk_6', x: 1380, y: -180, radius: 26, hp: 3, maxHp: 3, isBroken: false, respawnTimer: 0, flashTimer: 0 },
        { id: 'brk_7', x: -1380, y: 560, radius: 26, hp: 3, maxHp: 3, isBroken: false, respawnTimer: 0, flashTimer: 0 },
        { id: 'brk_8', x: 1380, y: 560, radius: 26, hp: 3, maxHp: 3, isBroken: false, respawnTimer: 0, flashTimer: 0 }
      ];

      // 2. Charcos removidos por diseño limpio del escenario (se conserva el array vacío por compatibilidad)
      this.puddles = [];

      // 3. El Gran Escenario Central (ubicado dentro de la zona norte visible del recital)
      this.stage = {
        x: 0,
        y: -1140,
        width: 1120,
        height: 220,
        baseCollisionY: -1090,
        minX: -540,
        maxX: 540
      };

      this.animTimer = 0;
      this.crowdPanic = false;
      this.crowdEvacProgress = 0;
      this._floorPattern = null;
      this._initProceduralFallbacks();
    }

    _isAtlasReady() {
      return (this.atlas && this.atlas.complete && this.atlas.naturalWidth > 0);
    }

    _initProceduralFallbacks() {
      // Patrón repetible 256x256 pre-renderizado con baldosas pixel-art nítidas de EXACTAMENTE 32x32 px
      // (misma densidad de píxeles que los sprites de personajes, a 60 FPS en 1 sola llamada draw/fillRect)
      this._metaTileCanvas = document.createElement('canvas');
      this._metaTileCanvas.width = 256;
      this._metaTileCanvas.height = 256;
      const mctx = this._metaTileCanvas.getContext('2d');
      mctx.imageSmoothingEnabled = false;

      const ts = 32;
      for (let gx = 0; gx < 8; gx++) {
        for (let gy = 0; gy < 8; gy++) {
          const x = gx * ts;
          const y = gy * ts;
          // Baldosas de hormigón técnico gris-azulado medio para contrastar con enemigos oscuros (#090b10/#2f3542) y proyectiles neón
          mctx.fillStyle = ((gx + gy) % 2 === 0) ? '#3a455e' : '#434f6b';
          mctx.fillRect(x, y, ts, ts);

          // Marco biselado nítido de placa de 32x32
          mctx.fillStyle = '#252d40';
          mctx.fillRect(x, y, ts, 1);
          mctx.fillRect(x, y, 1, ts);
          mctx.fillStyle = '#526082';
          mctx.fillRect(x + 1, y + 1, ts - 2, 1);
          mctx.fillRect(x + 1, y + 1, 1, ts - 2);

          // Remaches sutiles en las 4 esquinas del tile 32x32
          mctx.fillStyle = '#607094';
          mctx.fillRect(x + 3, y + 3, 2, 2);
          mctx.fillRect(x + ts - 5, y + 3, 2, 2);
          mctx.fillRect(x + 3, y + ts - 5, 2, 2);
          mctx.fillRect(x + ts - 5, y + ts - 5, 2, 2);

          // Variación de losetas: rejilla acústica o canal sutil sin competir con auras/proyectiles
          if ((gx + gy * 3) % 7 === 0) {
            // Rejilla metálica de ventilación 32x32
            mctx.fillStyle = '#273045';
            mctx.fillRect(x + 6, y + 6, 20, 20);
            mctx.fillStyle = '#4c5978';
            for (let sl = 8; sl <= 22; sl += 4) {
              mctx.fillRect(x + 8, y + sl, 16, 2);
            }
          } else if (gx === 4) {
            // Canal metálico sutil vertical
            mctx.fillStyle = 'rgba(0, 243, 255, 0.08)';
            mctx.fillRect(x + 14, y, 4, ts);
            mctx.fillStyle = 'rgba(0, 243, 255, 0.16)';
            mctx.fillRect(x + 15, y, 2, ts);
          } else if (gy === 4) {
            // Canal metálico sutil horizontal
            mctx.fillStyle = 'rgba(155, 93, 229, 0.08)';
            mctx.fillRect(x, y + 14, ts, 4);
            mctx.fillStyle = 'rgba(255, 42, 133, 0.12)';
            mctx.fillRect(x, y + 15, ts, 2);
          }
        }
      }
      this._fallbackTileCanvas = this._metaTileCanvas;
    }

    update(dt) {
      this.animTimer += dt;
      const spawner = (window.pokkeGame && window.pokkeGame.spawner) ? window.pokkeGame.spawner : null;
      if (spawner && spawner.finalBossSpawned) {
        this.crowdPanic = true;
        this.crowdEvacProgress = Math.min(1, (this.crowdEvacProgress || 0) + dt * 0.28);
      } else {
        this.crowdPanic = false;
        this.crowdEvacProgress = 0;
      }
      if (this.breakables) {
        for (const brk of this.breakables) {
          if (brk.flashTimer > 0) brk.flashTimer -= dt;
          if (brk.hitCooldown > 0) brk.hitCooldown -= dt;
          if (brk.isBroken) {
            brk.respawnTimer -= dt;
            if (brk.respawnTimer <= 0) {
              brk.isBroken = false;
              brk.hp = brk.maxHp;
            }
          }
        }
      }
    }

    /**
     * Aplica daño sobre una caja rompible y suelta su botín al llegar a 0 HP.
     */
    _damageBreakable(brk, amount, game) {
      if (!brk || brk.isBroken || brk.hitCooldown > 0) return false;
      brk.hitCooldown = 0.22;
      brk.flashTimer = 0.14;
      brk.hp -= Math.max(1, amount || 1);
      if (game && game.particles && game.particles.burst) {
        game.particles.burst(brk.x, brk.y, 6, '#f39c12', 120);
      }
      if (game && game.audio && game.audio.playHit) game.audio.playHit();

      if (brk.hp <= 0) {
        brk.isBroken = true;
        brk.respawnTimer = 60.0;
        if (game && game.particles && game.particles.burst) {
          game.particles.burst(brk.x, brk.y, 18, '#ffea00', 180);
        }
        if (game && game.audio && game.audio.playCrash) game.audio.playCrash(false);
        if (game && game.drops && typeof Drop !== 'undefined') {
          game.drops.push(new Drop(brk.x - 14, brk.y, 'XP', 75));
          game.drops.push(new Drop(brk.x + 14, brk.y, 'XP', 75));
          game.drops.push(new Drop(brk.x, brk.y + 12, 'COIN', 25));
          if (Math.random() < 0.35) {
            game.drops.push(new Drop(brk.x, brk.y - 12, Math.random() < 0.7 ? 'HEALTH' : 'MAGNET', 30));
          }
        }
        if (game && game.combatTexts && typeof DamageNumber !== 'undefined') {
          game.combatTexts.push(new DamageNumber(brk.x, brk.y - 24, '¡BOTÍN!', true, '#ffea00'));
        }
      }
      return true;
    }

    /**
     * Actualiza daño sobre cajas de equipo rompibles cuando cualquier arma, proyectil, onda, área, dash o ultimate las alcanza.
     */
    updateBreakables(dt, game) {
      if (!this.breakables || !game || !game.player) return;
      if (typeof window !== 'undefined' && window.ArenaEvents && window.ArenaEvents.portalChallenge && window.ArenaEvents.portalChallenge.isInsideMiniArena) {
        return;
      }
      const p = game.player;

      // Recolectar fuentes activas de ataque de jugador + armas + banda para dañar cajas a distancia y cuerpo a cuerpo
      const weaponSources = [];
      if (Array.isArray(p.weapons)) weaponSources.push(...p.weapons);
      if (Array.isArray(p.skills)) weaponSources.push(...p.skills);
      if (typeof window !== 'undefined' && window.SquadManager && Array.isArray(window.SquadManager.members)) {
        for (const m of window.SquadManager.members) {
          if (m && !m.isDead && Array.isArray(m.weapons)) weaponSources.push(...m.weapons);
        }
      }

      const checkWeaponOverlap = (brk) => {
        for (const ws of weaponSources) {
          if (!ws) continue;
          // 1. Proyectiles / Orbes / Notas / Discos / Púas
          const arrNames = ['projectiles', 'acoplesProjectiles', 'orbs', 'notes', 'picks', 'slashes', 'waves', 'rings', 'vocalWaves', 'acoplesWaves', 'ansiedadWaves', 'meleeStrikes', 'activeVans', 'flamePools', 'activeZones'];
          for (const key of arrNames) {
            const list = ws[key];
            if (!Array.isArray(list) || list.length === 0) continue;
            for (let idx = list.length - 1; idx >= 0; idx--) {
              const item = list[idx];
              if (!item || item.x === undefined || item.y === undefined) continue;
              const hitR = item.currentRadius || item.radius || item.size || 24;
              if (Math.hypot(item.x - brk.x, item.y - brk.y) <= hitR + brk.radius + 14) {
                if (key === 'projectiles' && item.penetration !== undefined && item.penetration <= 1) {
                  item.life = 0;
                }
                return true;
              }
            }
          }
          // 2. Bloques Tetris aterrizando o explosiones Super Saia
          if (Array.isArray(ws.tetrisBlocks)) {
            for (const tb of ws.tetrisBlocks) {
              if (tb && tb.hasLanded && Math.hypot(tb.targetX - brk.x, tb.targetY - brk.y) <= (tb.radius || 120) + brk.radius) return true;
            }
          }
          if (Array.isArray(ws.superSaiaExplosions)) {
            for (const ex of ws.superSaiaExplosions) {
              if (ex && ex.state !== 'flying' && Math.hypot(ex.x - brk.x, ex.y - brk.y) <= (ex.radius || 80) + brk.radius) return true;
            }
          }
          // 3. Rayo láser frontal (Pokkemirada)
          if (ws.beamTimer > 0 && ws.beamOriginX !== undefined) {
            const dxB = brk.x - ws.beamOriginX;
            const dyB = brk.y - ws.beamOriginY;
            const along = dxB * Math.cos(ws.beamAngle) + dyB * Math.sin(ws.beamAngle);
            const perp = Math.abs(-dxB * Math.sin(ws.beamAngle) + dyB * Math.cos(ws.beamAngle));
            if (along >= 0 && along <= 1200 && perp <= 65 + brk.radius) return true;
          }
        }
        return false;
      };

      for (const brk of this.breakables) {
        if (brk.isBroken || brk.hitCooldown > 0) continue;
        const dist = Math.hypot(p.x - brk.x, p.y - brk.y);
        const hitByDash = (p.dashDuration > 0 && dist < brk.radius + (p.radius || 18) + 28);
        const hitByUlt = (p.ultimate && p.ultimate.isActive && dist < 240);
        const hitByAttack = (p.attackTimer > 0 && dist < 175);
        const hitBySkillObj = dist < 760 && checkWeaponOverlap(brk);

        if (hitByDash || hitByUlt || hitByAttack || hitBySkillObj) {
          this._damageBreakable(brk, (hitByDash || hitByUlt) ? 3 : 1, game);
        }
      }
    }

    drawBreakableShadows(ctx, camera) {
      if (!this.breakables || !ctx || !camera) return;
      for (const brk of this.breakables) {
        if (brk.isBroken || !camera.isInView(brk.x, brk.y, 40)) continue;
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
        ctx.beginPath();
        ctx.ellipse(brk.x, brk.y + 14, 28, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    drawBreakable(ctx, brk, camera) {
      if (!brk || brk.isBroken || !camera.isInView(brk.x, brk.y, 50)) return;
      ctx.save();
      ctx.translate(brk.x, brk.y);
      ctx.imageSmoothingEnabled = false;
      const isFlash = brk.flashTimer > 0;

      // Estilo pixel-art 16-bit de Flight-Case / Caja Rompible con contorno negro 2px
      ctx.fillStyle = '#090b10';
      ctx.fillRect(-22, -30, 44, 42);

      // Cuerpo con tablones escalonados en 3 tonos
      ctx.fillStyle = isFlash ? '#ffffff' : '#6c4218';
      ctx.fillRect(-20, -28, 40, 38);
      ctx.fillStyle = isFlash ? '#ffffff' : '#8f5922';
      ctx.fillRect(-20, -28, 40, 8);
      ctx.fillStyle = isFlash ? '#ffffff' : '#4a2b0d';
      ctx.fillRect(-20, -14, 40, 3);
      ctx.fillRect(-20, -2, 40, 3);

      // Listón diagonal pixelado reforzado
      ctx.fillStyle = isFlash ? '#ffffff' : '#a86b2b';
      for (let d = 0; d < 6; d++) {
        ctx.fillRect(-14 + d * 4, -18 + d * 4, 6, 4);
      }

      // Esquineros de acero remachados
      ctx.fillStyle = '#808e9b';
      ctx.fillRect(-20, -28, 7, 7);
      ctx.fillRect(13, -28, 7, 7);
      ctx.fillRect(-20, 3, 7, 7);
      ctx.fillRect(13, 3, 7, 7);
      ctx.fillStyle = '#dfe6e9';
      ctx.fillRect(-19, -27, 3, 3);
      ctx.fillRect(16, -27, 3, 3);

      // Visor LED neón parpadeante de botín
      const blink = Math.sin(this.animTimer * 5 + brk.x) > 0;
      ctx.fillStyle = '#090b10';
      ctx.fillRect(-8, -12, 16, 6);
      ctx.fillStyle = blink ? '#00f3ff' : '#ffea00';
      ctx.fillRect(-6, -10, 12, 2);

      if (brk.hp < brk.maxHp) {
        ctx.fillStyle = '#090b10';
        ctx.fillRect(-18, -38, 36, 6);
        ctx.fillStyle = '#ffea00';
        ctx.fillRect(-17, -37, Math.round(34 * Math.max(0, brk.hp / brk.maxHp)), 4);
      }
      ctx.restore();
    }

    /**
     * Dibuja los tiles 32x32 del piso en cámara (via CanvasPattern nítido a 60 FPS),
     * la Nave Pokkefriends estacionada atrás, el Gran Escenario y el público alien tras las vallas.
     */
    drawFloor(ctx, camera) {
      if (!ctx || !camera) return;

      // 1. RENDERIZADO DEL SUELO MODULAR 32x32 PX NÍTIDO Y REPETIBLE
      if (!this._floorPattern && this._metaTileCanvas) {
        this._floorPattern = ctx.createPattern(this._metaTileCanvas, 'repeat');
      }
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (this._floorPattern) {
        ctx.fillStyle = this._floorPattern;
        ctx.fillRect(this.bounds.minX, this.bounds.minY, this.bounds.width, this.bounds.height);
      } else {
        ctx.fillStyle = '#111521';
        ctx.fillRect(this.bounds.minX, this.bounds.minY, this.bounds.width, this.bounds.height);
      }
      ctx.restore();

      const atlasReady = this._isAtlasReady();

      // 2. NAVE DE POKKEFRIENDS (STAR-RUNNER) ESTACIONADA DETRÁS DEL ESCENARIO + GRAN ESCENARIO
      this._drawParkedSpaceship(ctx, camera);
      this._drawGrandStage(ctx, camera, atlasReady);

      // 3. PERÍMETRO SÓLIDO (TARIMA METÁLICA + VALLAS NEÓN + PÚBLICO ALIEN SALTANDO AL RITMO EN 4 LADOS / EVACUACIÓN EN COLOSO)
      this._drawPerimeterAndCrowd(ctx, camera, atlasReady);
    }

    /**
     * Nave Rostremkran de Pokkefriends estacionada detrás del escenario principal como punto de referencia visual.
     */
    _drawParkedSpaceship(ctx, camera) {
      if (typeof window !== 'undefined' && window._pokkeShipCutsceneActive) return;
      const sx = 0;
      const sy = -1465;
      if (!camera.isInView(sx, sy, 460)) return;

      const t = this.animTimer;
      const thrusterPulse = 0.7 + 0.3 * Math.sin(t * 9);
      const shipSpr = (typeof GAME_SPRITE_CACHE !== 'undefined') ? GAME_SPRITE_CACHE.nave_rostremkran : null;

      ctx.save();
      ctx.translate(sx, sy);

      // Sombra de contacto gigante en la plataforma de aterrizaje
      ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
      ctx.beginPath();
      ctx.ellipse(-16, 78, 198, 56, -0.15, 0, Math.PI * 2);
      ctx.fill();

      if (shipSpr && shipSpr.complete && shipSpr.naturalWidth > 0) {
        const cw = shipSpr.naturalWidth / 4;
        const ch = shipSpr.naturalHeight;
        const dw = 380;
        const dh = 380;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(0, 243, 255, ${0.32 * thrusterPulse})`;
        ctx.beginPath();
        ctx.ellipse(142, -62, 20, 14 * thrusterPulse, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(shipSpr, 1 * cw, 0, cw, ch, -dw / 2, -dh / 2, dw, dh);
      } else {
        // Fallback geométrico si aún no cargó el spritesheet
        ctx.fillStyle = '#3b4559';
        ctx.strokeStyle = '#00f3ff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -105); ctx.lineTo(210, 28); ctx.lineTo(140, 46); ctx.lineTo(-140, 46); ctx.lineTo(-210, 28);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }

      ctx.restore();
    }

    /**
     * Dibuja el Gran Escenario de concierto sci-fi y el Corazón de Cristal holográfico.
     */
    _drawGrandStage(ctx, camera, atlasReady) {
      const stageX = this.stage.x;
      const stageY = this.stage.y;

      if (!camera.isInView(stageX, stageY, 900)) return;

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      const t = this.animTimer;
      const beatPulse = 0.55 + 0.45 * Math.sin(t * 6.0);

      // 1. Sombra sólida proyectada sobre el suelo de la pista
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(stageX - 556, stageY - 110, 1112, 185);

      // 2. Estructura principal de tarima Pixel Art 16-bit (con contorno oscuro sólido y escalinata central)
      ctx.fillStyle = '#090b10';
      ctx.fillRect(stageX - 548, stageY - 148, 1096, 206);
      // Plataforma principal
      ctx.fillStyle = '#1b2030';
      ctx.fillRect(stageX - 542, stageY - 142, 1084, 152);
      // Piso de tablones metálicos alternados
      ctx.fillStyle = '#252c42';
      for (let tx = stageX - 530; tx < stageX + 520; tx += 32) {
        ctx.fillRect(tx, stageY - 134, 28, 128);
      }
      // Borde frontal LED bicolor pulsante
      ctx.fillStyle = '#111520';
      ctx.fillRect(stageX - 542, stageY + 10, 1084, 44);
      ctx.fillStyle = '#ff2a85';
      ctx.fillRect(stageX - 538, stageY + 12, 1076, 6);
      ctx.fillStyle = '#00f3ff';
      ctx.fillRect(stageX - 538, stageY + 24, 1076, 4);

      // Escalinata central iluminada (sprite pixel-art cuando el atlas está listo)
      if (atlasReady && this.regions.stage_stairs_center) {
        const stReg = this.regions.stage_stairs_center;
        ctx.drawImage(this.atlas, stReg.sx, stReg.sy, stReg.sw, stReg.sh, stageX - 132, stageY - 12, 264, 72);
      } else {
        for (let st = 0; st < 4; st++) {
          ctx.fillStyle = '#090b10';
          ctx.fillRect(stageX - 118, stageY + 8 + st * 11, 236, 10);
          ctx.fillStyle = st % 2 === 0 ? '#2f3852' : '#3d4766';
          ctx.fillRect(stageX - 114, stageY + 10 + st * 11, 228, 7);
          ctx.fillStyle = (st === Math.floor(t * 5) % 4) ? '#ffea00' : '#00f3ff';
          ctx.fillRect(stageX - 110, stageY + 10 + st * 11, 8, 6);
          ctx.fillRect(stageX + 102, stageY + 10 + st * 11, 8, 6);
        }
      }

      // 3. Torres de Iluminación Truss & Reflectores haciendo barrido sobre el escenario
      [-480, 460].forEach((tx, idx) => {
        ctx.fillStyle = '#090b10';
        ctx.fillRect(stageX + tx, stageY - 300, 22, 170);
        ctx.fillStyle = '#485460';
        ctx.fillRect(stageX + tx + 4, stageY - 296, 14, 162);
        // Barras cruzadas pixeladas
        ctx.fillStyle = '#1e272e';
        for (let y = stageY - 290; y < stageY - 140; y += 18) {
          ctx.fillRect(stageX + tx + 4, y, 14, 4);
        }
        // Cabezal de luces superior
        ctx.fillStyle = '#090b10';
        ctx.fillRect(stageX + tx - 14, stageY - 314, 50, 22);
        ctx.fillStyle = idx === 0 ? '#00f3ff' : '#ff2a85';
        ctx.fillRect(stageX + tx - 10, stageY - 308, 12, 10);
        ctx.fillStyle = '#ffea00';
        ctx.fillRect(stageX + tx + 6, stageY - 308, 12, 10);
        ctx.fillStyle = idx === 0 ? '#ff2a85' : '#00f3ff';
        ctx.fillRect(stageX + tx + 22, stageY - 308, 12, 10);
      });

      // Barra Truss horizontal superior conectando las torres
      ctx.fillStyle = '#090b10';
      ctx.fillRect(stageX - 460, stageY - 304, 920, 14);
      ctx.fillStyle = '#485460';
      ctx.fillRect(stageX - 456, stageY - 300, 912, 6);

      // Haces de luz volumétricos suaves barriendo la tarima
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const sway = Math.sin(t * 1.8) * 140;
      const beamSpecs = [
        { ox: stageX - 450, color: 'rgba(0, 243, 255, 0.14)', tx: stageX - 180 + sway },
        { ox: stageX + 450, color: 'rgba(255, 42, 133, 0.14)', tx: stageX + 180 - sway }
      ];
      beamSpecs.forEach((b) => {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.moveTo(b.ox - 12, stageY - 294);
        ctx.lineTo(b.ox + 12, stageY - 294);
        ctx.lineTo(b.tx + 120, stageY + 60);
        ctx.lineTo(b.tx - 120, stageY + 60);
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();

      // 4. Pantallas LED Gigantes con Ecualizadores Pixel Art Flanqueando
      [-410, 190].forEach((sxOff, idx) => {
        const sx = stageX + sxOff;
        const sy = stageY - 266;
        if (atlasReady && this.regions.equalizer_screen_flat) {
          const eqReg = this.regions.equalizer_screen_flat;
          ctx.drawImage(this.atlas, eqReg.sx, eqReg.sy, eqReg.sw, eqReg.sh, sx - 12, sy - 16, 244, 166);
          ctx.fillStyle = idx === 0 ? 'rgba(9, 21, 46, 0.85)' : 'rgba(32, 10, 48, 0.85)';
          ctx.fillRect(sx + 18, sy + 14, 184, 96);
          this._drawEqualizerBars(ctx, sx + 22, sy + 18, 176, 88);
        } else {
          ctx.fillStyle = '#090b10';
          ctx.fillRect(sx, sy, 220, 136);
          ctx.fillStyle = idx === 0 ? '#0f1d38' : '#261138';
          ctx.fillRect(sx + 6, sy + 6, 208, 124);
          ctx.fillStyle = idx === 0 ? '#00f3ff' : '#ff2a85';
          ctx.fillRect(sx + 2, sy + 2, 216, 4);
          ctx.fillRect(sx + 2, sy + 130, 216, 4);
          this._drawEqualizerBars(ctx, sx + 18, sy + 20, 184, 96);
        }
      });

      // 5. Pilas de Amplis, Bafles de Tarima y Pie de Micrófono Pixel Art sobre el Escenario
      [-196, 126].forEach((axOff, idx) => {
        const ax = stageX + axOff;
        const ampKey = idx === 0 ? 'amp_combo_1' : 'amp_combo_2';
        const spkKey = idx === 0 ? 'speaker_large_1' : 'speaker_large_2';
        if (atlasReady && this.regions[ampKey] && this.regions[spkKey]) {
          const spkReg = this.regions[spkKey];
          const ampReg = this.regions[ampKey];
          const outerX = idx === 0 ? (ax - 56) : (ax + 62);
          ctx.drawImage(this.atlas, spkReg.sx, spkReg.sy, spkReg.sw, spkReg.sh, outerX, stageY - 144, 58, 92);
          ctx.drawImage(this.atlas, ampReg.sx, ampReg.sy, ampReg.sw, ampReg.sh, ax, stageY - 134, 68, 90);
        } else {
          ctx.fillStyle = '#090b10';
          ctx.fillRect(ax, stageY - 124, 52, 82);
          ctx.fillStyle = '#181e2c';
          ctx.fillRect(ax + 4, stageY - 120, 44, 74);
          ctx.fillStyle = idx === 0 ? '#ff2a85' : '#00f3ff';
          ctx.fillRect(ax + 8, stageY - 114, 36, 4);
          ctx.fillStyle = '#2d3436';
          ctx.fillRect(ax + 12, stageY - 102, 28, 24);
          ctx.fillRect(ax + 12, stageY - 72, 28, 24);
        }
      });
      // Micrófono central y pedestal
      if (atlasReady && this.regions.mic_stand) {
        const micReg = this.regions.mic_stand;
        ctx.drawImage(this.atlas, micReg.sx, micReg.sy, micReg.sw, micReg.sh, stageX - 18, stageY - 98, 36, 76);
      } else {
        ctx.fillStyle = '#dfe6e9';
        ctx.fillRect(stageX - 2, stageY - 82, 4, 46);
        ctx.fillStyle = '#090b10';
        ctx.fillRect(stageX - 10, stageY - 38, 20, 6);
        ctx.fillStyle = '#ffea00';
        ctx.fillRect(stageX - 5, stageY - 88, 10, 8);
      }

      // 6. ALTAR & CORAZÓN DE CRISTAL HOLOGRÁFICO FLOTANTE
      ctx.fillStyle = '#090b10';
      ctx.fillRect(stageX - 64, stageY - 140, 128, 24);
      ctx.fillStyle = '#2f3640';
      ctx.fillRect(stageX - 60, stageY - 136, 120, 16);
      ctx.fillStyle = `rgba(0, 243, 255, ${0.4 + 0.4 * beatPulse})`;
      ctx.fillRect(stageX - 48, stageY - 134, 96, 4);
      this._drawHolographicCrystalHeart(ctx, stageX, stageY - 210, atlasReady);

      ctx.restore();
    }

    /**
     * Dibuja barras de ecualizador LED bailando al compás de la música.
     */
    _drawEqualizerBars(ctx, x, y, width, height) {
      const bars = 10;
      const barW = (width / bars) - 3;
      const t = this.animTimer * 10;

      for (let i = 0; i < bars; i++) {
        const hNorm = 0.25 + 0.35 * Math.sin(t + i * 1.3) + 0.35 * Math.cos(t * 0.7 + i * 2.1);
        const barH = Math.max(6, Math.min(height, hNorm * height));
        const bx = x + i * (barW + 3);
        const by = y + height - barH;

        // Gradiente vibrante: Cian -> Amarillo -> Fucsia
        const grad = ctx.createLinearGradient(0, y + height, 0, y);
        grad.addColorStop(0, '#00cec9');
        grad.addColorStop(0.6, '#f1c40f');
        grad.addColorStop(1, '#ff007f');

        ctx.fillStyle = grad;
        ctx.fillRect(bx, by, barW, barH);
      }
    }

    /**
     * Dibuja el Corazón de Cristal holográfico con resplandor aditivo y flotación suave.
     */
    _drawHolographicCrystalHeart(ctx, cx, cy, atlasReady) {
      const t = this.animTimer;
      const floatY = Math.sin(t * 2.0) * 8;
      const pulseScale = 1.0 + Math.sin(t * 3.5) * 0.08;
      const glowAlpha = 0.5 + Math.sin(t * 3.0) * 0.3;

      ctx.save();
      ctx.translate(cx, cy + floatY);
      ctx.scale(pulseScale, pulseScale);

      // Resplandor aditivo (Aura mágica de recital)
      ctx.globalCompositeOperation = 'lighter';
      const radGlow = ctx.createRadialGradient(0, 0, 10, 0, 0, 120);
      radGlow.addColorStop(0, `rgba(255, 42, 133, ${glowAlpha * 0.8})`);
      radGlow.addColorStop(0.5, `rgba(0, 243, 255, ${glowAlpha * 0.4})`);
      radGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = radGlow;
      ctx.beginPath();
      ctx.arc(0, 0, 120, 0, Math.PI * 2);
      ctx.fill();

      if (atlasReady) {
        ctx.globalCompositeOperation = 'source-over';
        const ch = this.regions.crystal_heart;
        const hw = 150;
        const hh = 144;
        ctx.drawImage(this.atlas, ch.sx, ch.sy, ch.sw, ch.sh, -hw / 2, -hh / 2, hw, hh);

        // Destello de escáner holográfico sobre el cristal
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.4 + 0.4 * Math.sin(t * 6)})`;
        ctx.lineWidth = 3;
        const scanY = Math.sin(t * 4) * (hh * 0.35);
        ctx.beginPath();
        ctx.moveTo(-hw * 0.3, scanY);
        ctx.lineTo(hw * 0.3, scanY);
        ctx.stroke();
      } else {
        // Fallback diamante holográfico procedural
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#00f3ff';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -50);
        ctx.lineTo(45, -10);
        ctx.lineTo(0, 50);
        ctx.lineTo(-45, -10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }

    /**
     * Dibuja los bordes de tarima metálica, las vallas perimetrales de seguridad con luces neón
     * y las filas de público alienígena animado saltando al ritmo de la música en los 4 lados.
     */
    _drawPerimeterAndCrowd(ctx, camera, atlasReady) {
      const minX = this.bounds.minX;
      const maxX = this.bounds.maxX;
      const minY = this.bounds.minY;
      const maxY = this.bounds.maxY;

      // Borde de tarima metálica exterior perimetral
      ctx.save();
      ctx.strokeStyle = '#252c3f';
      ctx.lineWidth = 26;
      ctx.strokeRect(minX - 13, minY - 13, this.bounds.width + 26, this.bounds.height + 26);
      ctx.restore();

      // 1. VALLA Y FANS SUPERIORES (A izquierda y derecha del escenario central)
      this._drawCrowdSegment(ctx, camera, minX, -540, minY, true, atlasReady);
      this._drawCrowdSegment(ctx, camera, 540, maxX, minY, true, atlasReady);

      // 2. VALLA Y FANS INFERIORES
      this._drawCrowdSegment(ctx, camera, minX, maxX, maxY, false, atlasReady);

      // 3. VALLAS Y FANS LATERALES (Izquierda y Derecha)
      this._drawVerticalCrowdSegment(ctx, camera, minX, minY, maxY, true);
      this._drawVerticalCrowdSegment(ctx, camera, maxX, minY, maxY, false);

      // 4. LÍNEAS DE NEÓN PERIMETRALES + REFLECTORES Y BAFLES DE RECITAL (Brillo de contención sólido de la arena)
      const isGolden = (window.ArenaEvents && window.ArenaEvents.goldenHour && window.ArenaEvents.goldenHour.isActive);
      const neonColorA = isGolden ? '#ffd32a' : '#00f3ff';
      const neonColorB = isGolden ? '#ff9f43' : '#ff007f';

      ctx.save();
      ctx.strokeStyle = neonColorA;
      ctx.lineWidth = 4;
      ctx.strokeRect(minX, minY, this.bounds.width, this.bounds.height);

      ctx.strokeStyle = neonColorB;
      ctx.lineWidth = 2;
      ctx.strokeRect(minX + 8, minY + 8, this.bounds.width - 16, this.bounds.height - 16);

      // Reflectores escénicos suaves en las 4 esquinas y torres Marshall latiendo al ritmo
      const pulse = Math.abs(Math.sin((this.animTimer || 0) * 8.5));
      const beamSweep = Math.sin((this.animTimer || 0) * 1.4) * 0.25;
      const bafXList = [minX + 18, maxX - 54, -560, 524];
      const atlasReadyBaf = this._isAtlasReady();
      bafXList.forEach((bx, idx) => {
        const by = minY - 46;
        if (camera.isInView(bx, by, 220)) {
          const spkKey = (idx % 2 === 0) ? 'speaker_large_1' : 'speaker_large_2';
          if (atlasReadyBaf && this.regions[spkKey]) {
            const reg = this.regions[spkKey];
            const bw = 54 + pulse * 2;
            const bh = 78 + pulse * 2;
            ctx.drawImage(this.atlas, reg.sx, reg.sy, reg.sw, reg.sh, bx - 9, by - 32, bw, bh);
          } else {
            ctx.fillStyle = '#0d1018';
            ctx.strokeStyle = idx % 2 === 0 ? neonColorA : neonColorB;
            ctx.lineWidth = 2;
            ctx.fillRect(bx, by, 36, 44);
            ctx.strokeRect(bx, by, 36, 44);
            const coneR = 8 + pulse * 2.2;
            ctx.fillStyle = '#1b2232';
            ctx.beginPath(); ctx.arc(bx + 18, by + 13, coneR, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(bx + 18, by + 31, coneR, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = idx % 2 === 0 ? neonColorA : neonColorB;
            ctx.beginPath(); ctx.arc(bx + 18, by + 13, 3, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(bx + 18, by + 31, 3, 0, Math.PI * 2); ctx.fill();
          }

          // Haz de luz escénico cruzando la valla
          ctx.save();
          ctx.translate(bx + 18, by + 44);
          ctx.rotate((idx % 2 === 0 ? 0.35 : -0.35) + beamSweep);
          ctx.fillStyle = idx % 2 === 0 ? 'rgba(0, 243, 255, 0.06)' : 'rgba(255, 42, 133, 0.06)';
          ctx.beginPath();
          ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.lineTo(75, 240); ctx.lineTo(-75, 240);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      });
      ctx.restore();
    }

    _drawVerticalCrowdSegment(ctx, camera, fenceX, startY, endY, isLeft) {
      const segH = 120;
      const cache = (typeof window !== 'undefined' && window.PixelArtCache) ? window.PixelArtCache : null;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      for (let y = startY + 60; y < endY - 60; y += segH) {
        if (!camera.isInView(fenceX, y, 160)) continue;
        const dir = isLeft ? -1 : 1;

        // Valla metálica pixel-art con luz neón
        ctx.fillStyle = '#090b10';
        ctx.fillRect(fenceX + (isLeft ? -22 : 2), y - segH / 2, 20, segH - 4);
        ctx.fillStyle = '#252c3f';
        ctx.fillRect(fenceX + (isLeft ? -20 : 4), y - segH / 2 + 2, 16, segH - 8);
        ctx.fillStyle = (Math.floor(y / segH) % 2 === 0) ? '#00f3ff' : '#ff2a85';
        ctx.fillRect(fenceX + (isLeft ? -8 : 4), y - segH / 2 + 4, 4, segH - 12);

        // Fila de espectadores (fanes convertidos con variaciones/retoques + alguno gris oculto; huyen con '!' al salir Coloso)
        const step = Math.floor(this.animTimer * 3.8) % 2;
        const evac = this.crowdEvacProgress || 0;
        if (evac >= 0.98) continue;
        for (let k = 0; k < 3; k++) {
          const ay = y - 34 + k * 34;
          const seed = Math.abs(Math.floor(y / 30)) * 7 + k * 13 + (isLeft ? 5 : 19);
          const panicRun = evac * 320;
          const ax = Math.round(fenceX + dir * (48 + (k % 2) * 26 + panicRun));
          const variant = (Math.abs(Math.floor(y / 30)) + k) % 6;
          const fanSp = (cache && typeof cache.getCrowdSpectator === 'function')
            ? cache.getCrowdSpectator(seed, (k % 2 === 1), evac > 0 ? Math.floor(this.animTimer * 12 + k) % 2 : step)
            : null;

          const jump = evac > 0
            ? Math.round(Math.abs(Math.sin(this.animTimer * 18 + y * 0.04 + k)) * 10)
            : ((fanSp && fanSp.isLurker)
              ? Math.round(Math.abs(Math.sin(this.animTimer * 2.1 + y * 0.02 + k)) * 1.5)
              : Math.round(Math.abs(Math.sin(this.animTimer * 6.5 + y * 0.02 + k)) * 6));

          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.fillRect(ax - 11, ay + 6, 22, 5);
          if (fanSp && fanSp.canvas) {
            ctx.save();
            ctx.translate(ax, ay + 10 - jump);
            if (evac > 0) {
              ctx.globalAlpha = Math.max(0, 1 - evac);
              if (dir < 0) ctx.scale(-1, 1);
            } else {
              if (isLeft !== !!fanSp.mirror) ctx.scale(-1, 1);
              if (fanSp.isLurker) ctx.globalAlpha = 0.84;
            }
            const dw = fanSp.drawSize || 50;
            ctx.drawImage(fanSp.canvas, -dw / 2, -dw, dw, dw);
            ctx.restore();
            if (evac > 0 && evac < 0.85 && k === 0) {
              ctx.fillStyle = '#ff3838';
              ctx.font = 'bold 16px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText('!', ax, ay - 46 - jump);
            }
          } else if (cache && typeof cache.getAlienSpectator === 'function') {
            const sp = cache.getAlienSpectator(variant);
            ctx.drawImage(sp.canvas, ax - sp.width / 2, ay - sp.height + 10 - jump);
          }
        }
      }
      ctx.restore();
    }

    /**
     * Dibuja un segmento de valla de seguridad pixel-art con fans convertidos observando el recital.
     */
    _drawCrowdSegment(ctx, camera, startX, endX, fenceY, isTop) {
      const segW = 240;
      const cache = (typeof window !== 'undefined' && window.PixelArtCache) ? window.PixelArtCache : null;
      const step = Math.floor(this.animTimer * 3.8) % 2;
      ctx.save();
      ctx.imageSmoothingEnabled = false;

      for (let x = startX; x < endX; x += segW) {
        const drawW = Math.min(segW, endX - x);
        if (!camera.isInView(x + drawW / 2, fenceY, segW / 2 + 120)) continue;

        // Valla metálica pixel-art nítida (sin cortes del atlas)
        const barY = isTop ? (fenceY - 18) : (fenceY + 2);
        ctx.fillStyle = '#090b10';
        ctx.fillRect(x, barY, drawW, 16);
        ctx.fillStyle = '#252c3f';
        ctx.fillRect(x + 2, barY + 2, drawW - 4, 12);
        for (let px = x + 16; px < x + drawW - 12; px += 48) {
          ctx.fillStyle = (Math.floor(px / 48) % 2 === 0) ? '#00f3ff' : '#ff2a85';
          ctx.fillRect(px, barY + 4, 24, 3);
          ctx.fillStyle = '#808e9b';
          ctx.fillRect(px - 6, barY - 2, 6, 20);
          // Banderines colgantes de festival sobre la valla
          ctx.fillStyle = (Math.floor(px / 48) % 2 === 0) ? '#ffea00' : '#ff2a85';
          ctx.beginPath();
          ctx.moveTo(px + 2, barY + 12); ctx.lineTo(px + 10, barY + 12); ctx.lineTo(px + 6, barY + 18);
          ctx.closePath(); ctx.fill();
        }

        // Espectadores: mezcla variada de los fanes conquistados (retocados) + grises medio ocultos (huyen al salir Coloso)
        let slot = 0;
        const evac = this.crowdEvacProgress || 0;
        if (evac >= 0.98) continue;
        for (let ax = x + 22; ax < x + drawW - 22; ax += 44) {
          const seedFront = Math.abs(Math.floor(ax / 29)) + slot * 11 + (isTop ? 3 : 41);
          const seedBack = seedFront + 97;
          const panicOutY = (isTop ? -1 : 1) * evac * 310;
          const panicOutX = (ax < 0 ? -1 : 1) * evac * 140;
          const drawAx = Math.round(ax + panicOutX);
          const ay = Math.round((isTop ? (fenceY - 16) : (fenceY + 62)) + panicOutY);
          const variant = Math.abs(Math.floor(ax / 37) + slot) % 6;
          const backRowY = isTop ? (ay - 30) : (ay + 30);

          const backFan = (cache && typeof cache.getCrowdSpectator === 'function')
            ? cache.getCrowdSpectator(seedBack, true, evac > 0 ? Math.floor(this.animTimer * 12 + slot) % 2 : (step + slot) % 2)
            : null;
          const frontFan = (cache && typeof cache.getCrowdSpectator === 'function')
            ? cache.getCrowdSpectator(seedFront, false, evac > 0 ? Math.floor(this.animTimer * 12 + slot + 1) % 2 : (step + slot + 1) % 2)
            : null;

          const jump = evac > 0
            ? Math.round(Math.abs(Math.sin(this.animTimer * 18 + drawAx * 0.05)) * 10)
            : Math.round(Math.abs(Math.sin(this.animTimer * 5.8 + drawAx * 0.04)) * 6);

          if (backFan && backFan.canvas) {
            const bJump = (backFan.isLurker && evac === 0) ? Math.round(jump * 0.25) : Math.round(jump * 0.55);
            const bSize = backFan.drawSize || 48;
            ctx.save();
            ctx.translate(Math.round(drawAx + 16), Math.round(backRowY + 10 - bJump));
            if (backFan.mirror) ctx.scale(-1, 1);
            ctx.globalAlpha = evac > 0 ? Math.max(0, 0.85 * (1 - evac)) : (backFan.isLurker ? 0.78 : 0.90);
            ctx.drawImage(backFan.canvas, -bSize / 2, -bSize, bSize, bSize);
            ctx.restore();
          } else if (cache && typeof cache.getAlienSpectator === 'function') {
            const backSp = cache.getAlienSpectator((variant + 2) % 6);
            ctx.drawImage(backSp.canvas, Math.round(drawAx + 16 - backSp.width / 2), Math.round(backRowY - backSp.height + 10 - (jump * 0.5)));
          }

          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.fillRect(drawAx - 11, ay + 4, 22, 5);
          if (frontFan && frontFan.canvas) {
            const fJump = (frontFan.isLurker && evac === 0) ? Math.round(jump * 0.3) : jump;
            const fSize = frontFan.drawSize || 52;
            ctx.save();
            ctx.translate(drawAx, Math.round(ay + 10 - fJump));
            if (frontFan.mirror) ctx.scale(-1, 1);
            ctx.globalAlpha = evac > 0 ? Math.max(0, 1 - evac) : (frontFan.isLurker ? 0.85 : 1);
            ctx.drawImage(frontFan.canvas, -fSize / 2, -fSize, fSize, fSize);
            ctx.restore();
            if (evac > 0 && evac < 0.85 && (slot % 2 === 0)) {
              ctx.fillStyle = '#ffea00';
              ctx.font = 'bold 16px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText('!', drawAx, ay - 46 - fJump);
            }
          } else if (cache && typeof cache.getAlienSpectator === 'function') {
            const sp = cache.getAlienSpectator(variant);
            ctx.drawImage(sp.canvas, Math.round(drawAx - sp.width / 2), Math.round(ay - sp.height + 10 - jump));
          }
          slot++;
        }
      }
      ctx.restore();
    }

    /**
     * Dibuja los charcos interactivos (Pass 1: Suelo).
     * - 'Charcos de Lodo Sónico': Marrones/verdosos oscuros con ondulación.
     * - 'Estanques de Energía Bioluminiscente': Cian brillante con pulso y partículas.
     */
    drawPuddles(ctx, camera) {
      if (!ctx || !camera) return;

      const atlasReady = this._isAtlasReady();

      for (const p of this.puddles) {
        if (!camera.isInView(p.x, p.y, p.radius + 30)) continue;

        ctx.save();
        ctx.translate(p.x, p.y);

        const pulse = Math.sin(this.animTimer * 2.5 + p.radius) * 0.05 + 1.0;
        ctx.scale(pulse, pulse);

        if (atlasReady && this.regions[p.sprite]) {
          const reg = this.regions[p.sprite];
          const pw = p.radius * 2.1;
          const ph = p.radius * 1.5;

          // Dibujar charco/estanque desde el atlas
          ctx.drawImage(this.atlas, reg.sx, reg.sy, reg.sw, reg.sh, -pw / 2, -ph / 2, pw, ph);

          // Brillo pulsante adicional para los Estanques Bioluminiscentes
          if (p.type === 'bioluminescent') {
            ctx.globalCompositeOperation = 'lighter';
            const rad = ctx.createRadialGradient(0, 0, 5, 0, 0, p.radius);
            rad.addColorStop(0, 'rgba(0, 243, 255, 0.45)');
            rad.addColorStop(0.7, 'rgba(0, 243, 255, 0.15)');
            rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = rad;
            ctx.beginPath();
            ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
            ctx.fill();

            // Anillos concéntricos de energía bioluminiscente
            ctx.strokeStyle = 'rgba(0, 243, 255, 0.4)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(0, 0, p.radius * 0.65, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else {
          // Fallback procedural
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.radius, p.radius * 0.6, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = p.border;
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }

        ctx.restore();
      }
    }

    /**
     * Dibuja las sombras proyectadas en el suelo de los obstáculos (Pass 1: Suelo).
     */
    drawObstacleShadows(ctx, camera) {
      if (!ctx || !camera) return;

      for (const obs of this.obstacles) {
        if (!camera.isInView(obs.x, obs.y, obs.radius + 40)) continue;

        ctx.save();
        ctx.translate(obs.x, obs.y);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.50)';
        ctx.beginPath();
        ctx.ellipse(0, 10, obs.radius * 1.25, obs.radius * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    /**
     * Dibuja un obstáculo individual (Llamado durante Pass 2: Y-Sorting).
     * Renderiza bafles pesados, consolas, racks o generadores del atlas con sombreado y sin textos.
     */
    drawObstacle(ctx, obs, camera) {
      if (!camera.isInView(obs.x, obs.y - obs.height / 2, obs.radius + obs.height + 40)) return;

      ctx.save();
      ctx.translate(obs.x, obs.y);
      ctx.imageSmoothingEnabled = false;

      const cache = (typeof window !== 'undefined' && window.PixelArtCache) ? window.PixelArtCache : null;
      const cached = cache ? cache.getObstacleCanvas(obs) : null;
      if (cached && cached.canvas) {
        ctx.drawImage(cached.canvas, -cached.anchorX, -cached.anchorY);
        if (obs.type === 'generator_core_box') {
          ctx.globalCompositeOperation = 'lighter';
          const coreGlow = 0.5 + 0.5 * Math.sin(this.animTimer * 5);
          ctx.fillStyle = `rgba(0, 243, 255, ${coreGlow * 0.45})`;
          ctx.fillRect(-10, -obs.height * 0.55 - 10, 20, 20);
        }
      } else {
        const r = obs.radius;
        const h = obs.height;
        ctx.fillStyle = '#1e272e';
        ctx.fillRect(-r, -h, r * 2, h);
        ctx.strokeStyle = obs.accent || '#00f3ff';
        ctx.lineWidth = 2;
        ctx.strokeRect(-r, -h, r * 2, h);
      }

      ctx.restore();
    }

    /**
     * Resuelve colisiones físicas con deslizamiento suave (Sliding Physics)
     * tanto contra los 12 obstáculos de la arena como contra la base del Gran Escenario.
     */
    resolveCollision(entity, customRadius = null) {
      if (!entity || entity.isColossal) return;
      if (typeof window !== 'undefined' && window.ArenaEvents && window.ArenaEvents.portalChallenge && window.ArenaEvents.portalChallenge.isInsideMiniArena) {
        return;
      }
      const entR = customRadius || entity.radius || 16;

      // 1. Colisión circular con deslizamiento contra los 12 obstáculos
      for (const obs of this.obstacles) {
        const dx = entity.x - obs.x;
        const dy = entity.y - obs.y;
        const dist = Math.hypot(dx, dy);
        const minDist = obs.radius + entR;

        if (dist < minDist) {
          let nx = 1;
          let ny = 0;
          if (dist > 0.001) {
            nx = dx / dist;
            ny = dy / dist;
          }
          entity.x = obs.x + nx * minDist;
          entity.y = obs.y + ny * minDist;

          if (entity.knockbackX !== undefined) {
            entity.knockbackX *= 0.7;
            entity.knockbackY *= 0.7;
          }
        }
      }

      // 2. Colisión lineal con deslizamiento contra la base del Gran Escenario (y = -1350, x: -540 a 540)
      const st = this.stage;
      if (entity.x >= st.minX - entR && entity.x <= st.maxX + entR) {
        if (entity.y < st.baseCollisionY + entR) {
          entity.y = st.baseCollisionY + entR;
          if (entity.vy !== undefined && entity.vy < 0) entity.vy = 0;
          if (entity.knockbackY !== undefined && entity.knockbackY < 0) entity.knockbackY = 0;
        }
      }
    }

    /**
     * Comprueba si una entidad está sobre un charco y aplica su efecto:
     * - 'sonic_mud': Ralentización del 30% (slowFactor = 0.70).
     * - 'bioluminescent': Regeneración de +2 HP por segundo para jugador y aliados.
     */
    checkPuddles(entity, dt, particles) {
      if (!entity) return;

      const entX = entity.x;
      const entY = entity.y;

      for (const p of this.puddles) {
        const dist = Math.hypot(entX - p.x, entY - p.y);
        if (dist < p.radius) {
          if (p.type === 'sonic_mud') {
            // Ralentización del 30%
            entity.puddleSlowTimer = 0.35;
            entity.puddleSlowFactor = 0.70;

            if (particles && Math.random() < 0.20 && entity.isMoving) {
              particles.burst(entX, entY + (entity.radius || 12), 1, '#44472c', 35);
            }
          } else if (p.type === 'bioluminescent') {
            // Curación de +2 HP/s para el jugador y aliados (no enemigos)
            const isFriendly = !entity.isEnemy;
            if (isFriendly) {
              entity.isInHealingPool = true;
              const maxHp = entity.maxHp || (entity.stats && entity.stats.maxHp) || 100;
              if (entity.hp !== undefined && entity.hp < maxHp) {
                entity.hp = Math.min(maxHp, entity.hp + 2 * dt);
              }

              if (particles && Math.random() < 0.16) {
                particles.burst(entX, entY - 10, 1, '#00f3ff', 40);
              }
            }
          }
          break;
        }
      }

      if (entity.puddleSlowTimer > 0) {
        entity.puddleSlowTimer -= dt;
      }
    }
  }

  window.ArenaMap = ArenaMap;
})(typeof window !== 'undefined' ? window : this);
