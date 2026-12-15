/**
 * js/arena_events.js
 * MÓDULO AISLADO: ArenaEvents (Minijuegos dinámicos en combate)
 * 
 * Cumple estrictamente con AI_RULES.md:
 * - 100% modular y desacoplado del engine monolítico.
 * - Sin mutar ni romper el audio GBA ni los sprites existentes.
 * - Procedural Canvas 2D: sombreado proyectado, pseudo-3D extruido,
 *   brillo aditivo ('lighter') y screen shake.
 * - Límite estricto de partículas (máx. 40 para el módulo).
 * - Indicadores direccionales en el borde de cámara para eventos fuera de pantalla.
 */

(function(window) {
  'use strict';

  // Tipos de Eventos Disponibles
  const EVENT_TYPES = {
    PORTAL: 'PORTAL_CHALLENGE',
    PUZZLE: 'COMBAT_PUZZLE',
    TOTEM: 'ENDURANCE_TOTEM',
    GOLDEN_HOUR: 'GOLDEN_HOUR',
    LOOT_RUNNER: 'LOOT_RUNNER',
    NPC_MISSION: 'NPC_MISSION',
    RUBEN_BAR: 'RUBEN_BAR',
    SIGNAL_ANOMALY: 'SIGNAL_ANOMALY',
    SECRET_PASSAGE: 'SECRET_PASSAGE'
  };

  class ArenaEventsManager {
    constructor() {
      const wd = (typeof window !== 'undefined' && window.BALANCE_CONFIG) ? window.BALANCE_CONFIG.WAVE_DIRECTOR : null;
      this.spawnCooldown = this._getRandomInterval();
      this.lastSpawnType = null;
      // 5 Grietas programadas: 1:35, 3:20, 5:10, 7:00, 8:45 -> permite Banda 5/5 o elegir Mítico con peso estratégico
      this.riftSchedule = (wd && Array.isArray(wd.RIFTS_SEC)) ? wd.RIFTS_SEC.slice() : [95, 200, 310, 420, 525];
      this.nextRiftIndex = 0;
      this.riftsSpawnedCount = 0;
      this.nextPortalTime = this.riftSchedule[0];
      this.totalGameTime = 0;

      // Eventos activos
      this.portalChallenge = null;
      this.combatPuzzle = null;
      this.enduranceTotem = null;
      this.goldenHour = null;
      this.lootRunner = null;
      this.npcMission = null;
      this.rubenBar = null;
      this.signalAnomaly = null;
      this.secretPassage = null;
      this.rubenSpawnCount = 0;
      this.secretPassageSpawned = false;
      this.lastGuardianVariant = null;

      // Partículas locales de efectos (máx. 40)
      this.particles = [];

      // Feedback flotante en pantalla
      this.bannerText = '';
      this.bannerSub = '';
      this.bannerTimer = 0;
      this.bannerColor = '#00f3ff';
    }

    _getRandomInterval() {
      return 19 + Math.random() * 7; // 19s - 26s entre eventos dinámicos en pista
    }

    triggerBanner(text, sub = '', color = '#00f3ff', duration = 3.2) {
      this.bannerText = text;
      this.bannerSub = sub;
      this.bannerColor = color;
      this.bannerTimer = duration;
    }

    _isBossAliveOrInRift(state) {
      if (this.portalChallenge && this.portalChallenge.isInsideMiniArena) return true;
      if (!state) return false;
      const boss = state.spawner && state.spawner.activeBoss;
      if (boss && !boss.isDead && !boss.isConverting && boss.hp > 0) return true;
      if (Array.isArray(state.enemies)) {
        for (let i = 0; i < state.enemies.length; i++) {
          const e = state.enemies[i];
          if (e && !e.isDead && !e.isConverting && e.hp > 0 && (e.isBoss || e.isMiniBoss || e.isSuperBoss || e.isRiftGuardian)) {
            return true;
          }
        }
      }
      return false;
    }

    _getPlayableRect(player, state, clearance = 140) {
      const b = (player && player.stageBounds) || (state && state.currentStageConfig && state.currentStageConfig.bounds) || (state && state.arenaMap && state.arenaMap.bounds) || { minX: -2400, maxX: 2400, minY: -1300, maxY: 1300, walkableMargin: 70 };
      const baseMargin = Math.max(b.walkableMargin || 70, clearance + 24);
      let minX = (b.walkableMinX !== undefined ? Math.max(b.walkableMinX, b.minX + baseMargin) : b.minX + baseMargin);
      let maxX = (b.walkableMaxX !== undefined ? Math.min(b.walkableMaxX, b.maxX - baseMargin) : b.maxX - baseMargin);
      let minY = (b.walkableMinY !== undefined ? Math.max(b.walkableMinY, b.minY + baseMargin) : b.minY + baseMargin);
      let maxY = (b.walkableMaxY !== undefined ? Math.min(b.walkableMaxY, b.maxY - baseMargin) : b.maxY - baseMargin);
      if (minX > maxX) { const cx = (b.minX + b.maxX) * 0.5; minX = cx - 40; maxX = cx + 40; }
      if (minY > maxY) { const cy = (b.minY + b.maxY) * 0.5; minY = cy - 40; maxY = cy + 40; }
      return { minX, maxX, minY, maxY };
    }

    _isValidArenaPoint(x, y, state, rect, clearance = 140) {
      if (x < rect.minX || x > rect.maxX || y < rect.minY || y > rect.maxY) return false;
      const am = state && state.arenaMap;
      if (am) {
        if (am.stage) {
          const st = am.stage;
          if (x >= (st.minX - clearance) && x <= (st.maxX + clearance) && y <= (st.baseCollisionY + clearance)) {
            return false;
          }
        }
        if (Array.isArray(am.obstacles)) {
          for (let i = 0; i < am.obstacles.length; i++) {
            const obs = am.obstacles[i];
            if (Math.hypot(x - obs.x, y - obs.y) < (obs.radius || 40) + clearance) {
              return false;
            }
          }
        }
      }
      return true;
    }

    _pickSafeArenaPoint(player, state, minDist = 260, maxDist = 420, clearance = 140) {
      const rect = this._getPlayableRect(player, state, clearance);
      const px = player ? player.x : 0;
      const py = player ? player.y : 0;
      const baseAngle = Math.random() * Math.PI * 2;
      for (let attempt = 0; attempt < 28; attempt++) {
        const a = baseAngle + (attempt * 0.45);
        const dist = minDist + Math.random() * Math.max(20, maxDist - minDist);
        const cx = Math.max(rect.minX, Math.min(rect.maxX, px + Math.cos(a) * dist));
        const cy = Math.max(rect.minY, Math.min(rect.maxY, py + Math.sin(a) * dist));
        if (this._isValidArenaPoint(cx, cy, state, rect, clearance)) {
          return { x: cx, y: cy };
        }
      }
      // Fallback seguro hacia el centro de la pista (y = 0..200 lejos del escenario norte)
      const fbX = Math.max(rect.minX, Math.min(rect.maxX, px * 0.5));
      const fbY = Math.max(rect.minY, Math.min(rect.maxY, Math.max(py, -600)));
      return { x: fbX, y: fbY };
    }

    /**
     * Spawnea un evento dinámico en las inmediaciones del jugador (siempre dentro de la pista jugable).
     */
    spawnEvent(type = null, player, state) {
      if (!player) return;

      if (type === EVENT_TYPES.PORTAL) {
        if (this.portalChallenge && this.portalChallenge.isInsideMiniArena) {
          this.portalChallenge.exitMiniArena(state, false, this);
        }
        const safePt = this._pickSafeArenaPoint(player, state, 290, 430, 120);
        const totalRifts = this.riftSchedule ? this.riftSchedule.length : 6;
        const tier = Math.min(totalRifts, Math.max(1, this.riftsSpawnedCount || 1));
        const variants = ['QUADRANT_SENTINEL', 'VOLTAIC_GRID', 'ABYSSAL_SPECTER', 'TECTONIC_JUGGERNAUT'];
        const availV = variants.filter(v => v !== this.lastGuardianVariant);
        const chosenVariant = availV[Math.floor(Math.random() * availV.length)] || variants[(tier - 1) % variants.length];
        this.lastGuardianVariant = chosenVariant;
        this.portalChallenge = new PortalChallengeEvent(safePt.x, safePt.y, tier, totalRifts, chosenVariant);
        if (player) {
          player.speechBubble = { text: '🌀 ¡Una grieta! ¿Habrá un fragmento del Corazón adentro?', timer: 4.5 };
        }
        this.triggerBanner(`🌀 ¡GRIETA DIMENSIONAL ${tier}/${totalRifts} ABIERTA!`, 'Duelo 1v1 contra el Guardián · Aliados o mejoras al vencer', '#d63031', 4.5);
        if (state && state.audio && state.audio.playPowerUp) {
          try { state.audio.playPowerUp(); } catch (e) {}
        }
        return;
      }

      // No spawnear eventos aleatorios si hay un Jefe vivo o estamos dentro de una Grieta
      if (this._isBossAliveOrInRift(state)) return;

      // Limpiar cualquier evento menor previo si estaba pendiente (conservando el portal si existe)
      const savedPortal = this.portalChallenge;
      this.portalChallenge = null;
      this.clearAll(state);
      this.portalChallenge = savedPortal;

      if (!type) {
        // Aparición ultra rara de Pasadizo Secreto (Dev Saltando la Soga · ~1-2 de cada 50 runs, máx 1/run)
        if (this.totalGameTime >= 45 && !this.secretPassageSpawned && this.lastSpawnType !== EVENT_TYPES.SECRET_PASSAGE && Math.random() < 0.006) {
          type = EVENT_TYPES.SECRET_PASSAGE;
        // Aparición rara de Rubén de La Zona (~14%, máx. 2 veces por run)
        } else if ((this.rubenSpawnCount || 0) < 2 && this.lastSpawnType !== EVENT_TYPES.RUBEN_BAR && Math.random() < 0.14) {
          type = EVENT_TYPES.RUBEN_BAR;
        } else {
          const types = [EVENT_TYPES.PUZZLE, EVENT_TYPES.TOTEM, EVENT_TYPES.GOLDEN_HOUR, EVENT_TYPES.LOOT_RUNNER, EVENT_TYPES.NPC_MISSION, EVENT_TYPES.SIGNAL_ANOMALY];
          const filtered = types.filter(t => t !== this.lastSpawnType);
          type = filtered[Math.floor(Math.random() * filtered.length)];
        }
      }

      this.lastSpawnType = type;
      this.spawnCooldown = this._getRandomInterval();

      // Distancia y margen según radio real de cada evento para que NUNCA salga fuera de la pista ni sobre el escenario
      const evtClearance = (type === EVENT_TYPES.TOTEM) ? 275 : (type === EVENT_TYPES.PUZZLE ? 220 : 145);
      const minD = (type === EVENT_TYPES.LOOT_RUNNER) ? 240 : (type === EVENT_TYPES.PUZZLE ? 200 : 280);
      const maxD = (type === EVENT_TYPES.LOOT_RUNNER) ? 330 : (type === EVENT_TYPES.PUZZLE ? 290 : 420);
      const safePos = this._pickSafeArenaPoint(player, state, minD, maxD, evtClearance);
      const sx = safePos.x;
      const sy = safePos.y;

      if (type === EVENT_TYPES.PUZZLE) {
        const puzzleRect = this._getPlayableRect(player, state, 65);
        this.combatPuzzle = new CombatPuzzleEvent(sx, sy, puzzleRect);
        this.triggerBanner('🎵 ¡ECOS DE PARTITURA EN LA PISTA!', 'Frecuencia armónica detectada', '#00f3ff', 3.4);
      } else if (type === EVENT_TYPES.TOTEM) {
        this.enduranceTotem = new EnduranceTotemEvent(sx, sy);
        this.triggerBanner('🏛️ ¡MONOLITO DE RESONANCIA!', 'Pulsa en algún sector del estadio', '#f1c40f', 3.4);
      } else if (type === EVENT_TYPES.GOLDEN_HOUR) {
        this.goldenHour = new GoldenHourEvent(player, this);
        this.triggerBanner('✨ ¡HORA DORADA! EXP ×2 · 20s', 'Sobrecarga energética ambiental', '#ffd32a', 3.4);
      } else if (type === EVENT_TYPES.LOOT_RUNNER) {
        this.lootRunner = new LootRunnerEvent(sx, sy, player, state, this);
        this.triggerBanner('💰 ¡CORREDOR FURTIVO EN PISTA!', 'Cargando botín de alta tensión', '#ffd32a', 3.6);
        if (state && state.audio && state.audio.playBossAlert) {
          try { state.audio.playBossAlert(); } catch (e) {}
        }
      } else if (type === EVENT_TYPES.NPC_MISSION) {
        this.npcMission = new NpcMissionEvent(sx, sy, player, state, this, 'HUNTER_SABOTEUR');
        this.triggerBanner('🎯 ¡SABOTEADOR INFILTRADO!', 'Interferencia detectada en la arena', '#00f3ff', 3.6);
      } else if (type === EVENT_TYPES.RUBEN_BAR) {
        this.rubenSpawnCount = (this.rubenSpawnCount || 0) + 1;
        this.rubenBar = new RubenLaZonaEvent(sx, sy);
        this.triggerBanner('🍻 ¡RUBÉN DE LA ZONA INVITA LA MESA!', 'Un respiro misterioso entre el caos', '#e67e22', 3.8);
      } else if (type === EVENT_TYPES.SIGNAL_ANOMALY) {
        const puzzleRect = this._getPlayableRect(player, state, 90);
        this.signalAnomaly = new SignalAnomalyEvent(sx, sy, puzzleRect);
        this.triggerBanner('🔮 ¡ANOMALÍA DE FRECUENCIA TRIAD!', 'Tres señales neutras laten en la pista… ¿cuál resuena?', '#a29bfe', 3.6);
      } else if (type === EVENT_TYPES.SECRET_PASSAGE) {
        this.secretPassageSpawned = true;
        const b = (state && state.currentStageConfig && state.currentStageConfig.bounds) ? state.currentStageConfig.bounds : { walkableMaxX: 2430, minY: -1395, maxY: 1395 };
        const wallX = (b.walkableMaxX !== undefined) ? b.walkableMaxX : 2430;
        const wallY = Math.round((Math.random() - 0.5) * 900);
        this.secretPassage = new SecretPassageJumpRopeEvent(wallX, wallY);
        // SIN aviso en HUD ni flecha: descubrimiento secreto glitcheando a través del muro
      }

      if (type !== EVENT_TYPES.SECRET_PASSAGE && state && state.audio && state.audio.playPowerUp) {
        try { state.audio.playPowerUp(); } catch (e) {}
      }
    }

    /**
     * Acceso directo de Modo Desarrollador para observar e ingresar al Pasadizo Secreto (Dev Saltando la Soga).
     */
    spawnSecretJumpRopeAtPlayer(player, state, teleportNearWall = true) {
      if (!player) return false;
      const savedPortal = this.portalChallenge;
      this.portalChallenge = null;
      this.clearAll(state);
      this.portalChallenge = savedPortal;

      const b = (state && state.currentStageConfig && state.currentStageConfig.bounds)
        ? state.currentStageConfig.bounds
        : { walkableMaxX: 2430, minY: -1395, maxY: 1395 };
      const wallX = (b.walkableMaxX !== undefined) ? b.walkableMaxX : 2430;
      const minSafeY = (b.minY !== undefined) ? (b.minY + 180) : -1180;
      const maxSafeY = (b.maxY !== undefined) ? (b.maxY - 180) : 1180;
      const wallY = Math.round(Math.max(minSafeY, Math.min(maxSafeY, player.y || 0)));

      this.secretPassageSpawned = true;
      this.secretPassage = new SecretPassageJumpRopeEvent(wallX, wallY);

      if (teleportNearWall) {
        player.x = wallX - 108;
        player.y = wallY;
        player.invulnerableTimer = Math.max(player.invulnerableTimer || 0, 2.8);
        if (state && state.camera) {
          state.camera.x = player.x;
          state.camera.y = player.y;
        }
      }
      this.triggerBanner('🪢 ¡PASADIZO SECRETO ABIERTO EN EL MURO ESTE!', 'Caminá hacia la derecha atravesando las rayas glitch', '#ffea00', 4.6);
      if (state && state.audio && state.audio.playPowerUp) {
        try { state.audio.playPowerUp(); } catch (e) {}
      }
      return true;
    }

    clearAll(state) {
      if (this.portalChallenge && this.portalChallenge.isInsideMiniArena) {
        this.portalChallenge.exitMiniArena(state, false);
      }
      this.portalChallenge = null;
      this.combatPuzzle = null;
      this.enduranceTotem = null;
      if (this.goldenHour) {
        this.goldenHour.cleanup(state ? state.player : null);
        this.goldenHour = null;
      }
      if (this.lootRunner) {
        this.lootRunner.cleanup(state);
        this.lootRunner = null;
      }
      if (this.npcMission) {
        this.npcMission.cleanup(state);
        this.npcMission = null;
      }
      this.rubenBar = null;
      this.signalAnomaly = null;
      this.secretPassage = null;
      this.particles = [];
      this.bannerText = '';
      this.bannerSub = '';
      this.bannerTimer = 0;
    }

    reset(state) {
      this.clearAll(state);
      const wd = (typeof window !== 'undefined' && window.BALANCE_CONFIG) ? window.BALANCE_CONFIG.WAVE_DIRECTOR : null;
      this.totalGameTime = 0;
      this.riftSchedule = (wd && Array.isArray(wd.RIFTS_SEC)) ? wd.RIFTS_SEC.slice() : [95, 200, 310, 420, 525];
      this.nextRiftIndex = 0;
      this.riftsSpawnedCount = 0;
      this.rubenSpawnCount = 0;
      this.secretPassageSpawned = false;
      this.nextPortalTime = this.riftSchedule[0];
      this.spawnCooldown = this._getRandomInterval();
    }

    /**
     * Actualización por frame (Game.update)
     */
    update(dt, player, state) {
      if (!player || !state) return;

      const insideRift = !!(this.portalChallenge && this.portalChallenge.isInsideMiniArena);
      if (!insideRift) {
        this.totalGameTime += dt;
      }

      // 4 Grietas programadas: 03:00 (180s), 06:30 (390s), 10:00 (600s), 13:00 (780s)
      if (!insideRift && this.nextRiftIndex < this.riftSchedule.length && this.totalGameTime >= this.nextPortalTime) {
        this.nextRiftIndex++;
        this.riftsSpawnedCount = this.nextRiftIndex;
        this.nextPortalTime = (this.nextRiftIndex < this.riftSchedule.length)
          ? this.riftSchedule[this.nextRiftIndex]
          : 99999;
        if (!this.portalChallenge) {
          this.spawnEvent(EVENT_TYPES.PORTAL, player, state);
        }
      }

      // Banner HUD flotante
      if (this.bannerTimer > 0) {
        this.bannerTimer -= dt;
      }

      // No spawnear eventos aleatorios si hay un Jefe vivo o dentro de Grieta
      const hasActive = this.portalChallenge || this.combatPuzzle || this.enduranceTotem || this.goldenHour || this.lootRunner || this.npcMission || this.rubenBar || this.signalAnomaly || this.secretPassage;
      if (!hasActive && !this._isBossAliveOrInRift(state)) {
        this.spawnCooldown -= dt;
        if (this.spawnCooldown <= 0) {
          this.spawnEvent(null, player, state);
        }
      }

      // 1. PORTAL CHALLENGE
      if (this.portalChallenge) {
        const finished = this.portalChallenge.update(dt, player, state, this);
        if (finished) this.portalChallenge = null;
      }

      // Dentro de la Grieta es un duelo 1v1 puro: pausar cualquier otro evento/NPC externo hasta salir
      const stillInsideRift = !!(this.portalChallenge && this.portalChallenge.isInsideMiniArena);
      if (!stillInsideRift) {
        // 2. COMBAT PUZZLE
        if (this.combatPuzzle) {
          const finished = this.combatPuzzle.update(dt, player, state, this);
          if (finished) this.combatPuzzle = null;
        }

        // 3. ENDURANCE TOTEM
        if (this.enduranceTotem) {
          const finished = this.enduranceTotem.update(dt, player, state, this);
          if (finished) this.enduranceTotem = null;
        }

        // 4. GOLDEN HOUR
        if (this.goldenHour) {
          const finished = this.goldenHour.update(dt, player, state, this);
          if (finished) this.goldenHour = null;
        }

        // 5. LOOT RUNNER
        if (this.lootRunner) {
          const finished = this.lootRunner.update(dt, player, state, this);
          if (finished) this.lootRunner = null;
        }

        // 6. NPC MISSION
        if (this.npcMission) {
          const finished = this.npcMission.update(dt, player, state, this);
          if (finished) this.npcMission = null;
        }

        // 7. RUBÉN DE LA ZONA (Bar raro con 3 acompañantes)
        if (this.rubenBar) {
          const finished = this.rubenBar.update(dt, player, state, this);
          if (finished) this.rubenBar = null;
        }

        // 8. ANOMALÍA DE FRECUENCIA OCULTA (Adivinanza sin color obvio)
        if (this.signalAnomaly) {
          const finished = this.signalAnomaly.update(dt, player, state, this);
          if (finished) this.signalAnomaly = null;
        }

        // 9. PASADIZO SECRETO ULTRA RARO (Dev Saltando la Soga -> Power-Ups directos sin gastar nivel)
        if (this.secretPassage) {
          const finished = this.secretPassage.update(dt, player, state, this);
          if (finished) this.secretPassage = null;
        }
      }

      // Actualizar partículas locales
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        p.alpha = Math.max(0, p.life / p.maxLife);
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        }
      }
    }

    emitParticle(x, y, color = '#00f3ff', count = 1, speed = 80, size = 3) {
      if (!this.particles) this.particles = [];
      if (this.particles.length < 40) {
        const spawnCount = Math.min(count, 40 - this.particles.length);
        for (let i = 0; i < spawnCount; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = (0.3 + Math.random() * 0.7) * speed;
          this.particles.push({
            x: x + (Math.random() - 0.5) * 8,
            y: y + (Math.random() - 0.5) * 8,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            color: color,
            size: size * (0.8 + Math.random() * 0.6),
            life: 0.4 + Math.random() * 0.5,
            maxLife: 0.9,
            alpha: 1.0
          });
        }
      }
      if (typeof window !== 'undefined' && window.pokkeGame && window.pokkeGame.particles && typeof window.pokkeGame.particles.burst === 'function') {
        window.pokkeGame.particles.burst(x, y, count, color, speed);
      }
    }

    drawUnderlay(ctx, camera) {
      if (!ctx || !camera) return;
      const insideRift = !!(this.portalChallenge && this.portalChallenge.isInsideMiniArena);
      if (!insideRift && this.secretPassage && typeof this.secretPassage.drawFloor === 'function') {
        this.secretPassage.drawFloor(ctx, camera);
      }
    }

    /**
     * Renderizado en Canvas 2D
     */
    draw(ctx, camera, player = null) {
      if (!ctx || !camera) return;

      const insideRift = !!(this.portalChallenge && this.portalChallenge.isInsideMiniArena);

      // 1. Dibujar entidades en el espacio de juego (con cámara)
      if (this.portalChallenge) this.portalChallenge.draw(ctx, camera);
      if (!insideRift) {
        if (this.combatPuzzle) this.combatPuzzle.draw(ctx, camera);
        if (this.enduranceTotem) this.enduranceTotem.draw(ctx, camera);
        if (this.goldenHour) this.goldenHour.draw(ctx, camera, player);
        if (this.lootRunner && !this.lootRunner._inEnemiesArray) this.lootRunner.draw(ctx, camera);
        if (this.npcMission) this.npcMission.draw(ctx, camera);
        if (this.rubenBar) this.rubenBar.draw(ctx, camera);
        if (this.signalAnomaly) this.signalAnomaly.draw(ctx, camera);
        if (this.secretPassage) this.secretPassage.draw(ctx, camera, false);
      }

      // Partículas locales aditivas
      if (this.particles.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const p of this.particles) {
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.5, p.size || 2), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 2. Indicadores en el borde de pantalla (Espacio de Pantalla puro)
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0); // Desacoplar cámara temporalmente
      if (insideRift && this.portalChallenge.guardian) {
        this.drawRiftBossHUD(ctx, this.portalChallenge);
      }
      if (!insideRift) {
        this.drawEdgeIndicators(ctx, camera, player);
      }
      this.drawBannerHUD(ctx);
      ctx.restore();
    }

    drawRiftBossHUD(ctx, portalEvt) {
      const g = portalEvt && portalEvt.guardian;
      if (!g || g.isDead) return;
      const vpW = (ctx.canvas ? ctx.canvas.width : window.innerWidth) || 1280;
      const barW = Math.min(460, vpW - 80);
      const barH = 16;
      const barX = vpW / 2 - barW / 2;
      const barY = 58;
      const segGap = 6;
      const segW = (barW - segGap * 2) / 3;
      const hpRatio = Math.max(0, Math.min(1, g.hp / Math.max(1, g.maxHp)));
      const segColors = ['#ff2a85', '#ffa502', '#00f3ff']; // 0..33% Hardcore, 33..66% Enfurecido, 66..100% Normal

      ctx.save();
      // Fondo oscuro translúcido del panel superior del Jefe de Grieta (siempre visible en pantalla)
      ctx.fillStyle = 'rgba(8, 8, 22, 0.86)';
      ctx.strokeStyle = g.currentPhase >= 3 ? '#ff3838' : (g.currentPhase === 2 ? '#ffa502' : '#00f3ff');
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(barX - 18, barY - 26, barW + 36, 68, 12);
      ctx.fill();
      ctx.stroke();

      for (let s = 0; s < 3; s++) {
        const sx = barX + s * (segW + segGap);
        const segLow = s / 3;
        const segHigh = (s + 1) / 3;
        const segFill = Math.max(0, Math.min(1, (hpRatio - segLow) / (segHigh - segLow)));
        ctx.fillStyle = 'rgba(14, 14, 28, 0.95)';
        ctx.fillRect(sx, barY, segW, barH);
        if (segFill > 0) {
          ctx.fillStyle = segColors[s];
          ctx.fillRect(sx, barY, segW * segFill, barH);
        }
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(sx, barY, segW, barH);
      }

      const gPhase = g.currentPhase || 1;
      const phaseStateText = gPhase >= 3 ? '💀 MODO HARDCORE (3/3)' : (gPhase === 2 ? '🔥 ENFURECIDO (2/3)' : '⚔️ FASE 1/3');
      ctx.font = '900 12px "Orbitron", sans-serif';
      ctx.fillStyle = gPhase >= 3 ? '#ff4757' : (gPhase === 2 ? '#ffa502' : '#ffffff');
      ctx.textAlign = 'center';
      ctx.fillText(`👹 ${g.name} · ${phaseStateText} · ${Math.ceil(g.hp)} / ${g.maxHp}`, vpW / 2, barY - 8);

      const statusNote = (g.entryImmunity > 0 || g.phaseImmunity > 0)
        ? '🛡️ ESCUDO DE TRANSICIÓN'
        : (g.recoverTimer > 0 ? '💥 ¡APERTURA DE CONTRAATAQUE!' : '');
      ctx.font = '700 12px "Inter", sans-serif';
      ctx.fillStyle = g.recoverTimer > 0 ? '#2ed573' : '#ffd32a';
      ctx.fillText(`⏳ TIEMPO RESTANTE: ${Math.ceil(Math.max(0, portalEvt.miniArenaTimer))}s${statusNote ? ' · ' + statusNote : ''}`, vpW / 2, barY + 31);
      ctx.restore();
    }

    _drawSingleEdgeIndicator(ctx, camera, player, targetX, targetY, icon, label, color, extraYOffset = 0) {
      if (targetX === null || targetY === null || targetX === undefined || targetY === undefined) return;
      if (!camera || typeof camera.isInView !== 'function' || camera.isInView(targetX, targetY, 40)) return;

      const vpW = camera.viewportWidth || (ctx.canvas ? ctx.canvas.width : window.innerWidth) || 1280;
      const vpH = camera.viewportHeight || (ctx.canvas ? ctx.canvas.height : window.innerHeight) || 720;
      const zoom = camera.zoom || 1;
      const screenTargetX = (targetX - camera.x) * zoom + vpW / 2;
      const screenTargetY = (targetY - camera.y) * zoom + vpH / 2;
      const screenCenterX = vpW / 2;
      const screenCenterY = vpH / 2;

      const dx = screenTargetX - screenCenterX;
      const dy = screenTargetY - screenCenterY;
      const angle = Math.atan2(dy, dx);
      const distanceWorld = player ? Math.hypot(targetX - player.x, targetY - player.y) : Math.hypot(dx / zoom, dy / zoom);

      // Clampear al borde interior de pantalla con margen seguro (respeta HUD superior/inferior)
      const marginX = 72;
      const marginY = 82;
      const boundW = Math.max(40, vpW / 2 - marginX);
      const boundH = Math.max(40, vpH / 2 - marginY);
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const scale = Math.min(
        boundW / Math.max(0.0001, Math.abs(cosA)),
        boundH / Math.max(0.0001, Math.abs(sinA))
      );
      const finalX = screenCenterX + cosA * scale;
      const finalY = Math.max(marginY, Math.min(vpH - marginY, screenCenterY + sinA * scale + extraYOffset));

      // Dibujar flecha indicadora retro-neón
      ctx.save();
      ctx.translate(finalX, finalY);

      const pulse = 1.0 + Math.sin(Date.now() * 0.009) * 0.10;
      ctx.scale(pulse, pulse);

      const pillW = label ? 118 : 88;
      const pillH = 36;
      ctx.fillStyle = 'rgba(10, 8, 20, 0.92)';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-pillW / 2, -pillH / 2, pillW, pillH, 18);
      ctx.fill();
      ctx.stroke();

      // Flecha anclada exactamente al contorno real del rectángulo redondeado (sin flotar en vertical)
      const halfW = pillW / 2;
      const halfH = pillH / 2;
      const edgeT = Math.min(
        halfW / Math.max(0.0001, Math.abs(cosA)),
        halfH / Math.max(0.0001, Math.abs(sinA))
      );
      const ax = cosA * (edgeT + 3);
      const ay = sinA * (edgeT + 3);
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(angle);
      ctx.fillStyle = color;
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-2, -6.5);
      ctx.lineTo(-2, 6.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Icono, texto y distancia en metros
      ctx.font = 'bold 12px "Orbitron", "Rajdhani", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const distMeters = Math.max(1, Math.round(distanceWorld / 32)) + 'm';
      ctx.fillText(`${icon} ${label} ${distMeters}`, 0, 0);

      ctx.restore();
    }

    drawEdgeIndicators(ctx, camera, player = null) {
      if (!camera) return;

      // 1. Brújula dorada directa alrededor del jugador apuntando EXACTAMENTE al Ladrón activo
      if (this.lootRunner && !this.lootRunner.isDead && !this.lootRunner.isEscaped) {
        if (player) {
          const thiefDist = Math.hypot(this.lootRunner.x - player.x, this.lootRunner.y - player.y);
          if (thiefDist > 75) {
            const vpW = camera.viewportWidth || (ctx.canvas ? ctx.canvas.width : window.innerWidth) || 1280;
            const vpH = camera.viewportHeight || (ctx.canvas ? ctx.canvas.height : window.innerHeight) || 720;
            const zoom = camera.zoom || 1;
            const pxScreen = (player.x - camera.x) * zoom + vpW / 2;
            const pyScreen = (player.y - camera.y) * zoom + vpH / 2;
            const thiefAngle = Math.atan2(this.lootRunner.y - player.y, this.lootRunner.x - player.x);
            const ringR = 58;
            const ax = pxScreen + Math.cos(thiefAngle) * ringR;
            const ay = pyScreen + Math.sin(thiefAngle) * ringR;
            ctx.save();
            ctx.translate(ax, ay);
            ctx.rotate(thiefAngle);
            ctx.fillStyle = '#ffd32a';
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(13, 0);
            ctx.lineTo(-6, -7);
            ctx.lineTo(-3, 0);
            ctx.lineTo(-6, 7);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        }
        // Indicador en borde de pantalla exclusivo para el Ladrón (nunca bloqueado por Portal u otro evento)
        this._drawSingleEdgeIndicator(ctx, camera, player, this.lootRunner.x, this.lootRunner.y, '💰', 'LADRÓN', '#ffd32a', 0);
      }

      // 2. Otros eventos activos en arena (cada uno independiente para no ocultarse entre sí)
      if (this.portalChallenge && !this.portalChallenge.isInsideMiniArena) {
        this._drawSingleEdgeIndicator(ctx, camera, player, this.portalChallenge.x, this.portalChallenge.y, '🌀', 'PORTAL', '#d63031', 0);
      }
      if (this.combatPuzzle && !this.combatPuzzle.isSolved) {
        const nextPlate = this.combatPuzzle.plates.find(p => p.num === this.combatPuzzle.currentStep);
        if (nextPlate) {
          this._drawSingleEdgeIndicator(ctx, camera, player, nextPlate.x, nextPlate.y, '🔢', 'NODO ' + nextPlate.num, '#00f3ff', 0);
        }
      } else if (this.enduranceTotem && !this.enduranceTotem.isCompleted) {
        this._drawSingleEdgeIndicator(ctx, camera, player, this.enduranceTotem.x, this.enduranceTotem.y, '🏛️', 'TÓTEM', '#f1c40f', 0);
      } else if (this.npcMission && !this.npcMission.isCompleted) {
        const mIcon = this.npcMission.missionKind === 'ESCORT_TECH' ? '🛡️' : '🎯';
        const mLabel = this.npcMission.missionKind === 'ESCORT_TECH' ? 'MISIÓN NPC' : 'SABOTEADOR';
        this._drawSingleEdgeIndicator(ctx, camera, player, this.npcMission.x, this.npcMission.y, mIcon, mLabel, '#00f3ff', 0);
      } else if (this.rubenBar && !this.rubenBar.isCompleted) {
        this._drawSingleEdgeIndicator(ctx, camera, player, this.rubenBar.x, this.rubenBar.y, '🍻', 'LA ZONA', '#e67e22', 0);
      } else if (this.signalAnomaly && !this.signalAnomaly.isCompleted) {
        const firstN = this.signalAnomaly.nodes && this.signalAnomaly.nodes.find(n => !n.consumed);
        if (firstN) {
          this._drawSingleEdgeIndicator(ctx, camera, player, firstN.x, firstN.y, '🔮', 'SEÑAL', '#a29bfe', 0);
        }
      }
    }

    drawBannerHUD(ctx) {
      if (this.bannerTimer <= 0) return;
      const g = (typeof window !== 'undefined' && window.pokkeGame) ? window.pokkeGame : null;
      if (g && g.bossCutIn && g.bossCutIn.active) return; // No tapar ni solaparse durante Cut-In anime
      const alpha = Math.min(1.0, this.bannerTimer * 2.0);
      const w = (ctx.canvas ? ctx.canvas.width : window.innerWidth) || 1280;
      const topY = (this.portalChallenge && this.portalChallenge.isInsideMiniArena) ? 106 : 62;
      const bannerW = Math.min(480, Math.max(280, w - 372));
      const leftX = Math.max(344, Math.min(w - bannerW - 14, w / 2 - bannerW / 2));
      const centerX = leftX + bannerW / 2;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';

      // Fondo translúcido de advertencia de evento sin invadir la tarjeta izquierda ni la cabeza del Jefe
      const grad = ctx.createLinearGradient(0, topY, 0, topY + 56);
      grad.addColorStop(0, 'rgba(10, 8, 24, 0.93)');
      grad.addColorStop(1, 'rgba(22, 12, 42, 0.88)');
      ctx.fillStyle = grad;
      ctx.strokeStyle = this.bannerColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(leftX, topY, bannerW, 56, 8);
      ctx.fill();
      ctx.stroke();

      // Título
      ctx.font = 'bold 15px "Orbitron", sans-serif';
      ctx.fillStyle = this.bannerColor;
      ctx.fillText(this.bannerText, centerX, topY + 22, bannerW - 22);

      // Subtítulo
      ctx.font = '600 12.5px "Rajdhani", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(this.bannerSub, centerX, topY + 44, bannerW - 22);

      ctx.restore();
    }
  }

  // =========================================================
  // 1. EVENTO: PORTAL_CHALLENGE / COMBATE DE GRIETA
  // =========================================================
  const RIFT_GUARDIAN_THEMES = {
    1: {
      roleName: 'Centinela del Eco',
      primary: '#ff2a85',
      accent: '#00f3ff',
      bodyDark: '#2d004d',
      bodyMid: '#4a0e4e',
      sides: 8,
      baseDmg: 24,
      baseSpeed: 152
    },
    2: {
      roleName: 'Titán Voltáico',
      primary: '#ffa502',
      accent: '#ffea00',
      bodyDark: '#3d2200',
      bodyMid: '#633b00',
      sides: 6,
      baseDmg: 28,
      baseSpeed: 162
    },
    3: {
      roleName: 'Espectro Abisal',
      primary: '#9b5de5',
      accent: '#00bbf9',
      bodyDark: '#1b0b38',
      bodyMid: '#311466',
      sides: 5,
      baseDmg: 32,
      baseSpeed: 170
    },
    4: {
      roleName: 'Juez Tectónico',
      primary: '#00cec9',
      accent: '#ffea00',
      bodyDark: '#003838',
      bodyMid: '#005e5e',
      sides: 7,
      baseDmg: 36,
      baseSpeed: 178
    },
    5: {
      roleName: 'Soberano del Eco',
      primary: '#ff007f',
      accent: '#ffd32a',
      bodyDark: '#3d0022',
      bodyMid: '#6b003b',
      sides: 9,
      baseDmg: 42,
      baseSpeed: 190
    },
    6: {
      roleName: 'Señor del Caos',
      primary: '#ff3838',
      accent: '#ffd32a',
      bodyDark: '#470000',
      bodyMid: '#780808',
      sides: 10,
      baseDmg: 48,
      baseSpeed: 202
    }
  };

  class RiftGuardianBoss {
    constructor(x, y, maxHp = 2800, riftTier = 1, totalRifts = 6, variantKey = null) {
      this.x = x;
      this.y = y;
      this.totalRifts = Math.max(4, totalRifts || 6);
      this.riftTier = Math.max(1, Math.min(this.totalRifts, riftTier || 1));
      const variantMap = {
        1: 'QUADRANT_SENTINEL',
        2: 'VOLTAIC_GRID',
        3: 'ABYSSAL_SPECTER',
        4: 'TECTONIC_JUGGERNAUT',
        5: 'QUADRANT_SENTINEL',
        6: 'TECTONIC_JUGGERNAUT'
      };
      this.variantKey = variantKey || variantMap[this.riftTier] || 'VOLTAIC_GRID';
      const variantTitles = {
        QUADRANT_SENTINEL: 'Centinela Láser',
        VOLTAIC_GRID: 'Titán Voltáico',
        ABYSSAL_SPECTER: 'Espectro Abisal',
        TECTONIC_JUGGERNAUT: 'Juez Tectónico'
      };
      const theme = RIFT_GUARDIAN_THEMES[this.riftTier] || RIFT_GUARDIAN_THEMES[1];
      this.theme = theme;
      this.radius = 44 + Math.min(4, this.riftTier - 1) * 3;
      this.maxHp = maxHp;
      this.hp = this.maxHp;
      this.speed = theme.baseSpeed;
      this.baseSpeed = theme.baseSpeed;
      this.damage = theme.baseDmg;
      this.isDead = false;
      this.isBoss = true;
      this.isMiniBoss = true;
      this.isRiftGuardian = true;
      this.name = `Guardián de la Grieta ${this.riftTier}/${this.totalRifts} · ${variantTitles[this.variantKey] || theme.roleName}`;
      this.rot = 0;
      this.animTime = 0;
      this.flashTimer = 0;
      this._immuneTextTimer = 0;
      this.contactCooldown = 0;
      this.recoverTimer = 0;
      this.comboLockTimer = 0;
      this.currentPhase = 1;
      this.totalPhases = 3;
      this.isEnraged = false;
      this.isHardcore = false;

      // Predicción de movimiento del jugador para ataques inteligentes (evita que rodear en círculo trivialice el duelo)
      this._prevPx = null;
      this._prevPy = null;
      this.pVx = 0;
      this.pVy = 0;
      this.strafeSign = 1;
      this.strafeTimer = 2.4;

      // Secuenciador táctico agresivo (presión continua predictiva desde Grieta 1)
      this.chargeCooldown = Math.max(1.05, 1.55 - (this.riftTier - 1) * 0.11);
      this.telegraphTimer = 0;
      this.chargeTimer = 0;
      this.comboDashesLeft = 0;
      this.chargeVx = 0;
      this.chargeVy = 0;
      this.targetX = 0;
      this.targetY = 0;

      this.radialCooldown = Math.max(1.00, 1.48 - (this.riftTier - 1) * 0.10);
      this.specialCooldown = 0.42;
      this.pendingFollowups = []; // [{ timer, fn }] para combos de 2 tiempos legibles

      // Sub-efectos de patrones únicos
      this.hazards = [];
      this.beams = [];
      this.shockwaves = [];
      this.boomerangs = [];
      this.blinkWarning = null;
      this.vortexState = null;
      this.chaosCross = { active: false, warnTimer: 0, activeTimer: 0, angle: 0, arms: 2, dmgCd: 0 };
    }

    _trackPlayer(player, dt) {
      if (!player || dt <= 0.0001) return;
      if (this._prevPx !== null && this._prevPy !== null) {
        const instVx = (player.x - this._prevPx) / dt;
        const instVy = (player.y - this._prevPy) / dt;
        const k = Math.min(1, dt * 8);
        this.pVx += (instVx - this.pVx) * k;
        this.pVy += (instVy - this.pVy) * k;
      }
      this._prevPx = player.x;
      this._prevPy = player.y;
    }

    _predictPos(player, leadSec, boundsRadius = 380) {
      if (!player) return { x: 0, y: 0 };
      const px = player.x + this.pVx * leadSec;
      const py = player.y + this.pVy * leadSec;
      const d = Math.hypot(px, py);
      const maxR = Math.max(60, boundsRadius - 36);
      if (d > maxR) {
        const a = Math.atan2(py, px);
        return { x: Math.cos(a) * maxR, y: Math.sin(a) * maxR };
      }
      return { x: px, y: py };
    }

    onPhaseChange(newPhase) {
      this.currentPhase = newPhase;
      this.isEnraged = newPhase >= 2;
      this.isHardcore = newPhase >= 3;
      this.strafeSign *= -1;
      this.pendingFollowups = [];
      // Transición dramática: el jefe se enfurece con pausa clara tras la inmunidad antes del combo
      this.recoverTimer = Math.max(this.recoverTimer || 0, 0.38);
      this.specialCooldown = 0.65;
      this.radialCooldown = 0.92;
      this.chargeCooldown = Math.max(this.chargeCooldown, 1.15);
      if (newPhase >= 2) this.damage = Math.round(this.damage * 1.18);
      if (newPhase >= 3) this.damage = Math.round(this.damage * 1.22);
    }

    _hitPlayer(player, dmgMult, category, state, knockX = 0, knockY = 0, knockForce = 0) {
      if (!player || typeof player.takeDamage !== 'function') return false;
      const mgrRef = (typeof window !== 'undefined' && window.ArenaEvents) ? window.ArenaEvents : null;
      const dmg = Math.round(this.damage * (dmgMult || 1));
      const killed = player.takeDamage(
        dmg,
        state ? state.audio : null,
        state ? state.camera : null,
        state ? state.particles : null,
        state ? state.combatTexts : null,
        { isFromBoss: true, attackCategory: category || 'NORMAL' }
      );
      if (!killed && knockForce > 0) {
        player.x += knockX * knockForce;
        player.y += knockY * knockForce;
      }
      if (killed && mgrRef && mgrRef.portalChallenge && mgrRef.portalChallenge.isInsideMiniArena) {
        mgrRef.portalChallenge.failRift(state, mgrRef);
        return true;
      }
      return killed;
    }

    _spawnOrb(state, x, y, vx, vy, dmgMult = 1.0, kind = 'mosh_shockwave', cat = 'NORMAL') {
      if (!state || !state.enemyProjectiles || typeof EnemyProjectile === 'undefined') return;
      const p = new EnemyProjectile(x, y, vx, vy, Math.round(this.damage * dmgMult), kind);
      p.isFromBoss = true;
      p.attackCategory = cat;
      state.enemyProjectiles.push(p);
    }

    takeDamage(amount, isCrit = false, color = '#ffffff', combatTexts = null) {
      if (this.isDead) return false;
      if (this.entryImmunity > 0 || this.phaseImmunity > 0 || this.isInvulnerable) {
        if (combatTexts && this._immuneTextTimer <= 0 && typeof DamageNumber !== 'undefined') {
          this._immuneTextTimer = 0.55;
          combatTexts.push(new DamageNumber(this.x, this.y - 35, '🛡️ INMUNE', false, '#f1c40f'));
        }
        return false;
      }

      if (this.antiOneShotProfile && typeof window !== 'undefined' && window.BalanceEngine) {
        const game = window.pokkeGame || window.gameInstance;
        const playerRef = game ? game.player : null;
        const res = window.BalanceEngine.applyBossDamageWithBarrier(
          this,
          amount,
          combatTexts,
          game ? game.particles : null,
          playerRef
        );
        if (res.applied > 0) {
          window.BalanceEngine.recordDamage(res.applied);
          this.flashTimer = 0.12;
          if (combatTexts && typeof DamageNumber !== 'undefined') {
            combatTexts.push(new DamageNumber(this.x, this.y - 25, Math.round(res.applied), isCrit, color));
          }
        }
      } else {
        const prevHp = Math.max(0, this.hp);
        this.hp -= amount;
        this.flashTimer = 0.12;
        if (typeof window !== 'undefined' && window.BalanceEngine) {
          window.BalanceEngine.recordDamage(Math.min(prevHp, amount));
        }
        if (combatTexts && typeof DamageNumber !== 'undefined') {
          combatTexts.push(new DamageNumber(this.x, this.y - 25, Math.round(amount), isCrit, color));
        }
      }

      if (this.hp <= 0) {
        this.hp = 0;
        this.isDead = true;
      }
      return this.isDead;
    }

    applyKnockback(kx, ky) {
      // Alta resistencia al empuje (92%)
      this.x += kx * 0.08;
      this.y += ky * 0.08;
    }

    stun(sec = 0.25) {
      // Guardián de Grieta solo sufre breve micro-ralentización sin congelarse completamente
      this.slowTimer = Math.max(this.slowTimer || 0, Math.min(0.6, sec || 0.25));
      this.slowFactor = 0.72;
    }

    _distToSeg(px, py, x1, y1, x2, y2) {
      const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
      if (l2 === 0) return Math.hypot(px - x1, py - y1);
      let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
      t = Math.max(0, Math.min(1, t));
      return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
    }

    _updateSubHazards(dt, player, state, boundsRadius) {
      // 1. Zonas retardadas (Relámpagos T2 / Meteoros T4)
      for (let i = this.hazards.length - 1; i >= 0; i--) {
        const h = this.hazards[i];
        h.timer -= dt;
        if (h.timer <= 0) {
          if (state && state.camera && state.camera.shake) state.camera.shake(10, 0.25);
          if (state && state.audio && state.audio.playHit) state.audio.playHit();
          if (state && state.particles && state.particles.burst) {
            state.particles.burst(h.x, h.y, 16, h.color || '#ffea00', 180);
          }
          if (player && Math.hypot(player.x - h.x, player.y - h.y) <= h.radius + (player.radius || 16)) {
            if (this._hitPlayer(player, h.dmgMult || 1.25, h.cat || 'AREA', state)) return true;
          }
          if (h.spawnShockwave) {
            this.shockwaves.push({
              x: h.x, y: h.y, radius: 18, maxRadius: 290, speed: 270,
              life: 1.1, dmgMult: 1.15, color: h.color || '#ffa502', hitPlayer: false
            });
          }
          this.hazards.splice(i, 1);
        }
      }

      // 2. Láseres en cruz (T1 F2+)
      for (let i = this.beams.length - 1; i >= 0; i--) {
        const b = this.beams[i];
        if (b.warnTimer > 0) {
          b.warnTimer -= dt;
        } else {
          b.activeTimer -= dt;
          b.hitCd -= dt;
          if (player && b.hitCd <= 0) {
            const d = this._distToSeg(player.x, player.y, b.x1, b.y1, b.x2, b.y2);
            if (d <= 22 + (player.radius || 16)) {
              b.hitCd = 0.45;
              if (this._hitPlayer(player, 1.35, 'AREA', state)) return true;
            }
          }
          if (b.activeTimer <= 0) this.beams.splice(i, 1);
        }
      }

      // 3. Ondas expansivas (T2 F2+ / T3 F3)
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.radius += sw.speed * dt;
        sw.life -= dt;
        if (player && !sw.hitPlayer) {
          const dp = Math.hypot(player.x - sw.x, player.y - sw.y);
          if (Math.abs(dp - sw.radius) < 28) {
            sw.hitPlayer = true;
            if (this._hitPlayer(player, sw.dmgMult || 1.2, 'AREA', state)) return true;
          }
        }
        if (sw.life <= 0 || sw.radius >= sw.maxRadius) this.shockwaves.splice(i, 1);
      }

      // 4. Bumeranes abisales (T3 F2+)
      for (let i = this.boomerangs.length - 1; i >= 0; i--) {
        const bm = this.boomerangs[i];
        bm.life -= dt;
        bm.rot += dt * 12;
        if (bm.life < bm.maxLife * 0.5 && !bm.returning) {
          bm.returning = true;
        }
        if (bm.returning) {
          const aRet = Math.atan2(this.y - bm.y, this.x - bm.x);
          bm.vx += Math.cos(aRet) * 760 * dt;
          bm.vy += Math.sin(aRet) * 760 * dt;
        }
        bm.x += bm.vx * dt;
        bm.y += bm.vy * dt;
        if (player && Math.hypot(player.x - bm.x, player.y - bm.y) <= 22 + (player.radius || 16) && bm.hitCd <= 0) {
          bm.hitCd = 0.55;
          if (this._hitPlayer(player, 1.2, 'NORMAL', state)) return true;
        }
        if (bm.hitCd > 0) bm.hitCd -= dt;
        if (bm.life <= 0 || (bm.returning && Math.hypot(bm.x - this.x, bm.y - this.y) < 35)) {
          this.boomerangs.splice(i, 1);
        }
      }

      // 5. Cruz láser giratoria (T4 Caos)
      if (this.chaosCross.active) {
        const cc = this.chaosCross;
        if (cc.warnTimer > 0) {
          cc.warnTimer -= dt;
        } else {
          cc.activeTimer -= dt;
          cc.angle += dt * (this.isHardcore ? 0.52 : 0.34);
          cc.dmgCd -= dt;
          if (player && cc.dmgCd <= 0) {
            for (let k = 0; k < cc.arms; k++) {
              const ang = cc.angle + (Math.PI * 2 * k) / cc.arms;
              const x2 = this.x + Math.cos(ang) * boundsRadius;
              const y2 = this.y + Math.sin(ang) * boundsRadius;
              if (this._distToSeg(player.x, player.y, this.x, this.y, x2, y2) <= 20 + (player.radius || 16)) {
                cc.dmgCd = 0.48;
                if (this._hitPlayer(player, this.isHardcore ? 1.45 : 1.25, (this.isHardcore && this.riftTier >= 3) ? 'ULTIMATE' : 'AREA', state)) return true;
                break;
              }
            }
          }
          if (cc.activeTimer <= 0) cc.active = false;
        }
      }

      // 6. Vórtice Abisal Hardcore (T3 F3)
      if (this.vortexState) {
        const v = this.vortexState;
        v.timer -= dt;
        if (player) {
          const dx = this.x - player.x;
          const dy = this.y - player.y;
          const dist = Math.hypot(dx, dy) || 1;
          player.x += (dx / dist) * 125 * dt;
          player.y += (dy / dist) * 125 * dt;
        }
        if (v.timer <= 0) {
          if (state && state.camera && state.camera.shake) state.camera.shake(20, 0.5);
          if (state && state.particles && state.particles.burst) state.particles.burst(this.x, this.y, 28, '#9b5de5', 240);
          if (player && Math.hypot(player.x - this.x, player.y - this.y) <= v.radius) {
            if (this._hitPlayer(player, 1.55, (this.riftTier >= 3) ? 'ULTIMATE' : 'AREA', state)) return true;
          }
          this.vortexState = null;
        }
      }
      return false;
    }

    update(dt, player, state, boundsRadius = 380) {
      if (this.isDead || Array.isArray(state)) return; // Evita doble update si Game.enemies llama enemy.update(dt, player, enemiesArray, ...)
      if (!Number.isFinite(this.baseSpeed) || this.baseSpeed <= 0) {
        this.baseSpeed = (this.theme && this.theme.baseSpeed) ? this.theme.baseSpeed : 155;
      }
      if (!Number.isFinite(this.speed) || this.speed <= 0) {
        this.speed = this.baseSpeed;
      }
      if (!Number.isFinite(this.x) || !Number.isFinite(this.y)) {
        this.x = 0;
        this.y = -110;
      }
      this.animTime += dt;
      this.rot += dt * (this.isHardcore ? 4.0 : (this.isEnraged ? 2.9 : 2.0));
      if (this.flashTimer > 0) this.flashTimer -= dt;
      if (this._immuneTextTimer > 0) this._immuneTextTimer -= dt;
      if (this.contactCooldown > 0) this.contactCooldown -= dt;
      if (this.recoverTimer > 0) this.recoverTimer -= dt;
      if (this.comboLockTimer > 0) this.comboLockTimer -= dt;
      if (this.antiOneShotProfile && typeof window !== 'undefined' && window.BalanceEngine) {
        window.BalanceEngine.tickBossAntiOneShot(this, dt);
      }
      if (this.entryImmunity > 0 || this.phaseImmunity > 0) {
        return;
      }

      this._trackPlayer(player, dt);
      if (this._updateSubHazards(dt, player, state, boundsRadius)) return;

      // Ejecutar follow-ups coreografiados de 2 tiempos
      for (let fi = this.pendingFollowups.length - 1; fi >= 0; fi--) {
        const fu = this.pendingFollowups[fi];
        fu.timer -= dt;
        if (fu.timer <= 0) {
          this.pendingFollowups.splice(fi, 1);
          if (typeof fu.fn === 'function') fu.fn();
        }
      }

      const phase = this.currentPhase || 1;
      const tier = this.riftTier || 1;
      const variant = this.variantKey || 'VOLTAIC_GRID';

      // 1. Movilidad coreografiada según variante (con ventana justa de apertura para melé)
      if (this.blinkWarning) {
        this.blinkWarning.timer -= dt;
        if (this.blinkWarning.timer <= 0) {
          this.x = this.blinkWarning.x;
          this.y = this.blinkWarning.y;
          this.blinkWarning = null;
          if (state && state.particles && state.particles.burst) state.particles.burst(this.x, this.y, 18, '#9b5de5', 200);
          const count = phase >= 3 ? 12 : 10;
          const safeAng = player ? Math.atan2(player.y - this.y, player.x - this.x) : 0;
          const orbSpd = 310 + (phase - 1) * 28;
          for (let i = 0; i < count; i++) {
            const a = (Math.PI * 2 * i) / count + this.rot;
            const diff = Math.abs(Math.atan2(Math.sin(a - safeAng), Math.cos(a - safeAng)));
            if (diff < 0.42) continue;
            const sx = this.x + Math.cos(a) * (this.radius + 14);
            const sy = this.y + Math.sin(a) * (this.radius + 14);
            this._spawnOrb(state, sx, sy, Math.cos(a) * orbSpd, Math.sin(a) * orbSpd, 1.0, 'mosh_shockwave', 'NORMAL');
          }
          const pred = this._predictPos(player, 0.35, boundsRadius);
          const baseA = Math.atan2(pred.y - this.y, pred.x - this.x);
          const spread = phase >= 2 ? 0.38 : 0.50;
          [-spread, 0, spread].forEach((off) => {
            this.boomerangs.push({
              x: this.x, y: this.y,
              vx: Math.cos(baseA + off) * 440,
              vy: Math.sin(baseA + off) * 440,
              life: 2.3, maxLife: 2.3, rot: 0, returning: false, hitCd: 0
            });
          });
          this.recoverTimer = 0.72;
        }
      } else if (this.telegraphTimer > 0) {
        this.telegraphTimer -= dt;
        if (this.telegraphTimer <= 0) {
          this.chargeTimer = 0.44;
          const a = Math.atan2(this.targetY - this.y, this.targetX - this.x);
          const dashSpd = 610 + tier * 16 + (phase >= 3 ? 80 : (phase >= 2 ? 45 : 0));
          this.chargeVx = Math.cos(a) * dashSpd;
          this.chargeVy = Math.sin(a) * dashSpd;
          if (state && state.audio && state.audio.playLaserSound) state.audio.playLaserSound();
          if (state && state.camera && state.camera.shake) state.camera.shake(12, 0.35);
          if (phase >= 2) {
            const perp = a + Math.PI * 0.5;
            this._spawnOrb(state, this.x, this.y, Math.cos(perp) * 265, Math.sin(perp) * 265, 1.0, 'mosh_shockwave', 'NORMAL');
            this._spawnOrb(state, this.x, this.y, -Math.cos(perp) * 265, -Math.sin(perp) * 265, 1.0, 'mosh_shockwave', 'NORMAL');
          }
        }
      } else if (this.chargeTimer > 0) {
        this.chargeTimer -= dt;
        this.x += this.chargeVx * dt;
        this.y += this.chargeVy * dt;
        const d = Math.hypot(player.x - this.x, player.y - this.y);
        if (d < this.radius + player.radius && this.contactCooldown <= 0) {
          this.contactCooldown = 0.85;
          if (this._hitPlayer(player, 1.35, 'AREA', state)) return;
        }
        if (this.chargeTimer <= 0) {
          if (this.comboDashesLeft > 0 && player) {
            this.comboDashesLeft--;
            this.telegraphTimer = 0.30;
            const nextPred = this._predictPos(player, 0.25, boundsRadius);
            this.targetX = nextPred.x;
            this.targetY = nextPred.y;
          } else {
            this.recoverTimer = 1.15;
          }
        }
      } else {
        this.strafeTimer -= dt;
        if (this.strafeTimer <= 0) {
          this.strafeTimer = 1.8 + Math.random() * 0.9;
          this.strafeSign *= -1;
        }
        const isRecovering = this.recoverTimer > 0;
        const moveMult = isRecovering ? 0.38 : (phase >= 3 ? 1.12 : (phase === 2 ? 1.02 : 0.92));
        const distP = Math.hypot(player.x - this.x, player.y - this.y);
        const baseAng = Math.atan2(player.y - this.y, player.x - this.x);
        const flankOffset = isRecovering ? 0 : ((distP < 120) ? (this.strafeSign * 0.85) : (this.strafeSign * 0.36));
        const moveAng = baseAng + flankOffset;
        this.x += Math.cos(moveAng) * this.speed * moveMult * dt;
        this.y += Math.sin(moveAng) * this.speed * moveMult * dt;

        if (!isRecovering && distP < this.radius + player.radius && this.contactCooldown <= 0) {
          this.contactCooldown = 0.90;
          if (this._hitPlayer(player, 1.08, 'NORMAL', state)) return;
        }

        const hasActiveMajor = !!(this.blinkWarning || this.telegraphTimer > 0 || this.chargeTimer > 0 || this.vortexState || this.hazards.length > 0 || this.beams.length > 0 || (this.chaosCross && this.chaosCross.active));
        this.chargeCooldown -= dt;
        if (!isRecovering && !hasActiveMajor && this.comboLockTimer <= 0 && this.chargeCooldown <= 0 && player) {
          this.comboLockTimer = 0.82;
          if (variant === 'ABYSSAL_SPECTER') {
            this.chargeCooldown = phase >= 3 ? 2.4 : (phase >= 2 ? 2.8 : 3.2);
            const pred = this._predictPos(player, 0.32, boundsRadius);
            const destX = Math.max(-boundsRadius + 85, Math.min(boundsRadius - 85, -pred.x * 0.55));
            const destY = Math.max(-boundsRadius + 85, Math.min(boundsRadius - 85, -pred.y * 0.55));
            this.blinkWarning = { x: destX, y: destY, timer: 0.70 };
          } else {
            this.chargeCooldown = Math.max(1.9, 2.85 - (phase - 1) * 0.35 - (tier - 1) * 0.08);
            this.telegraphTimer = phase >= 3 ? 0.56 : 0.66;
            this.comboDashesLeft = (variant === 'TECTONIC_JUGGERNAUT' || variant === 'VOLTAIC_GRID') ? (phase >= 2 ? 2 : 1) : (phase >= 2 ? 1 : 0);
            const pred = this._predictPos(player, 0.28, boundsRadius);
            this.targetX = pred.x;
            this.targetY = pred.y;
          }
        }
      }

      // 2. Combos Coreografiados por Variante & Fase (presionantes desde Grieta 1)
      const busyPattern = !!(this.blinkWarning || this.telegraphTimer > 0 || this.chargeTimer > 0 || this.vortexState || this.comboLockTimer > 0);
      this.specialCooldown -= dt;
      if (this.specialCooldown <= 0 && this.recoverTimer <= 0 && !busyPattern && player) {
        this.comboLockTimer = 0.84;
        if (variant === 'QUADRANT_SENTINEL') {
          this.specialCooldown = phase >= 3 ? 2.35 : 2.85;
          const diag = (phase >= 2) ? (Math.PI * 0.25) : 0;
          if (this.beams.length === 0) {
            const beamCount = phase >= 2 ? 3 : 2;
            for (let b = 0; b < beamCount; b++) {
              const ba = diag + b * (Math.PI / beamCount);
              this.beams.push({
                x1: this.x - Math.cos(ba) * boundsRadius, y1: this.y - Math.sin(ba) * boundsRadius,
                x2: this.x + Math.cos(ba) * boundsRadius, y2: this.y + Math.sin(ba) * boundsRadius,
                warnTimer: 0.92, activeTimer: 0.50, hitCd: 0
              });
            }
          }
          const fireQuadrantVolley = (count, spd) => {
            if (this.isDead || !player) return;
            const pred = this._predictPos(player, 0.28, boundsRadius);
            const aimA = Math.atan2(pred.y - this.y, pred.x - this.x);
            for (let i = 0; i < count; i++) {
              const off = (i - (count - 1) / 2) * 0.22;
              const sx = this.x + Math.cos(aimA + off) * (this.radius + 14);
              const sy = this.y + Math.sin(aimA + off) * (this.radius + 14);
              this._spawnOrb(state, sx, sy, Math.cos(aimA + off) * spd, Math.sin(aimA + off) * spd, 1.05, 'mosh_shockwave', 'NORMAL');
            }
          };
          this.pendingFollowups.push({
            timer: 0.55,
            fn: () => {
              fireQuadrantVolley(phase >= 3 ? 6 : 4, 295 + (phase - 1) * 24);
              this.pendingFollowups.push({
                timer: 0.65,
                fn: () => {
                  fireQuadrantVolley(phase >= 3 ? 5 : 4, 315 + (phase - 1) * 20);
                  this.recoverTimer = 0.85;
                }
              });
            }
          });
        } else if (variant === 'VOLTAIC_GRID') {
          this.specialCooldown = phase >= 3 ? 2.45 : 2.95;
          const centerTrap = this._predictPos(player, 0.32, boundsRadius - 75);
          const escapeAngle = Math.atan2(centerTrap.y - this.y, centerTrap.x - this.x);
          const ringNodes = phase >= 3 ? 5 : 4;
          const trapRadius = 128;
          const clampLim = Math.max(90, boundsRadius - 85);
          for (let i = 0; i < ringNodes; i++) {
            const frac = (i + 1) / (ringNodes + 1);
            const ang = escapeAngle + 0.65 + frac * (Math.PI * 2 - 1.30);
            const tx = Math.max(-clampLim, Math.min(clampLim, centerTrap.x + Math.cos(ang) * trapRadius));
            const ty = Math.max(-clampLim, Math.min(clampLim, centerTrap.y + Math.sin(ang) * trapRadius));
            this.hazards.push({
              x: tx, y: ty, radius: phase >= 3 ? 78 : 68,
              timer: 0.92, maxTimer: 0.92,
              color: '#ffea00', dmgMult: 1.30, cat: 'AREA',
              spawnShockwave: (i === 0)
            });
          }
          this.pendingFollowups.push({
            timer: 0.82,
            fn: () => {
              if (this.isDead || !player) return;
              const gapA = Math.atan2(player.y - this.y, player.x - this.x);
              const shots = phase >= 3 ? 5 : 4;
              for (let s = 0; s < shots; s++) {
                const off = (s - (shots - 1) / 2) * 0.22;
                const sx = this.x + Math.cos(gapA + off) * (this.radius + 14);
                const sy = this.y + Math.sin(gapA + off) * (this.radius + 14);
                this._spawnOrb(state, sx, sy, Math.cos(gapA + off) * 310, Math.sin(gapA + off) * 310, 1.05, 'mosh_shockwave', 'NORMAL');
              }
              this.recoverTimer = 0.85;
            }
          });
        } else if (variant === 'ABYSSAL_SPECTER') {
          this.specialCooldown = phase >= 3 ? 2.55 : 2.95;
          if (!this.vortexState) {
            this.vortexState = { timer: phase >= 3 ? 1.15 : 1.0, radius: phase >= 3 ? 188 : 165 };
            this.pendingFollowups.push({
              timer: 1.05,
              fn: () => {
                if (!this.isDead && player) {
                  const pred = this._predictPos(player, 0.25, boundsRadius);
                  const baseA = Math.atan2(pred.y - this.y, pred.x - this.x);
                  for (let k = -1; k <= 1; k++) {
                    const a = baseA + k * 0.26;
                    this._spawnOrb(state, this.x, this.y, Math.cos(a) * 310, Math.sin(a) * 310, 1.05, 'mosh_shockwave', 'NORMAL');
                  }
                }
                this.recoverTimer = 0.82;
              }
            });
          }
        } else {
          this.specialCooldown = phase >= 3 ? 2.55 : 3.0;
          if (!this.chaosCross.active) {
            this.chaosCross = {
              active: true, warnTimer: 0.92, activeTimer: 2.2,
              angle: Math.atan2(player.y - this.y, player.x - this.x) + 0.55,
              arms: phase >= 3 ? 4 : 3, dmgCd: 0
            };
          }
          const meteorCount = phase >= 3 ? 4 : 3;
          const clampLim = Math.max(90, boundsRadius - 85);
          for (let m = 0; m < meteorCount; m++) {
            const predM = this._predictPos(player, 0.30 + m * 0.24, clampLim);
            this.hazards.push({
              x: predM.x, y: predM.y,
              radius: 76, timer: 0.95 + m * 0.18, maxTimer: 0.95 + m * 0.18,
              color: '#00cec9', dmgMult: 1.35, cat: (phase >= 3 && tier >= 3) ? 'ULTIMATE' : 'AREA',
              spawnShockwave: (m === meteorCount - 1)
            });
          }
          this.pendingFollowups.push({ timer: 1.15, fn: () => { this.recoverTimer = 0.88; } });
        }
      }

      // 3. Pulso Radial Táctico (fluido y esquivable entre ráfagas)
      this.radialCooldown -= dt;
      if (this.radialCooldown <= 0 && this.recoverTimer <= 0 && !busyPattern && this.hazards.length === 0) {
        this.comboLockTimer = 0.85;
        this.radialCooldown = Math.max(2.45, 3.2 - (tier - 1) * 0.08 - (phase - 1) * 0.22);
        const orbCount = 7 + Math.min(3, tier - 1) + (phase >= 2 ? 2 : 0);
        const orbSpd = 240 + tier * 10 + (phase - 1) * 20;
        const laneAngle = player ? Math.atan2(player.y - this.y, player.x - this.x) + this.strafeSign * 0.42 : this.rot;
        for (let i = 0; i < orbCount; i++) {
          const a = (Math.PI * 2 * i) / orbCount + this.rot;
          const gapDiff = Math.abs(Math.atan2(Math.sin(a - laneAngle), Math.cos(a - laneAngle)));
          if (gapDiff < 0.44) continue;
          const sx = this.x + Math.cos(a) * (this.radius + 14);
          const sy = this.y + Math.sin(a) * (this.radius + 14);
          this._spawnOrb(state, sx, sy, Math.cos(a) * orbSpd, Math.sin(a) * orbSpd, 1.0, 'mosh_shockwave', 'NORMAL');
        }
        if (state && state.audio && state.audio.playHit) state.audio.playHit();
      }

      // Contener al Guardián dentro de los límites de la arena
      const distCenter = Math.hypot(this.x, this.y);
      if (distCenter > boundsRadius - this.radius) {
        const a = Math.atan2(this.y, this.x);
        this.x = Math.cos(a) * (boundsRadius - this.radius);
        this.y = Math.sin(a) * (boundsRadius - this.radius);
      }
    }

    draw(ctx) {
      if (this.isDead) return;
      const th = this.theme || RIFT_GUARDIAN_THEMES[1];
      const phase = this.currentPhase || 1;
      const bodyColor = phase >= 3 ? '#ff3838' : (phase === 2 ? '#ffa502' : th.primary);

      // 0. Zonas telegrafiadas rojas estilo Albion Online (Rayos, Meteoros, Láseres, Ondas, Vórtice, Bumeranes)
      for (const h of this.hazards) {
        const prog = Math.max(0, Math.min(1, 1 - Math.max(0, h.timer / Math.max(0.01, h.maxTimer || 0.9))));
        if (typeof window !== 'undefined' && window.pokkeDrawAlbionCircle) {
          window.pokkeDrawAlbionCircle(ctx, h.x, h.y, Math.max(4, h.radius), prog, { rgb: '255, 34, 58', ringRgb: '255, 200, 200', lineWidth: 2.8 });
        } else {
          ctx.save();
          ctx.strokeStyle = h.color || '#ffea00';
          ctx.fillStyle = 'rgba(255, 34, 58, 0.18)';
          ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.arc(h.x, h.y, Math.max(0.5, h.radius), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.restore();
        }
      }
      for (const b of this.beams) {
        if (b.warnTimer > 0 && typeof window !== 'undefined' && window.pokkeDrawAlbionLine) {
          const bProg = 1 - Math.max(0, Math.min(1, b.warnTimer / (b.maxWarn || 0.85)));
          window.pokkeDrawAlbionLine(ctx, b.x1, b.y1, b.x2, b.y2, 16, bProg, { rgb: '255, 34, 58', ringRgb: '255, 200, 200', lineWidth: 2.8 });
        } else {
          ctx.save();
          ctx.strokeStyle = b.warnTimer > 0 ? 'rgba(255, 234, 0, 0.7)' : '#ff2a85';
          ctx.lineWidth = b.warnTimer > 0 ? 4 : 26;
          ctx.beginPath();
          ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2);
          ctx.stroke();
          ctx.restore();
        }
      }
      for (const sw of this.shockwaves) {
        ctx.save();
        ctx.strokeStyle = sw.color || '#ffa502';
        ctx.lineWidth = 5;
        ctx.globalAlpha = Math.max(0, sw.life);
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, Math.max(0.5, sw.radius), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (const bm of this.boomerangs) {
        ctx.save();
        ctx.translate(bm.x, bm.y);
        ctx.rotate(bm.rot);
        ctx.fillStyle = '#00bbf9';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -16); ctx.lineTo(14, 0); ctx.lineTo(0, 16); ctx.lineTo(-14, 0);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      if (this.blinkWarning) {
        if (typeof window !== 'undefined' && window.pokkeDrawAlbionCircle) {
          const bProg = 1 - Math.max(0, Math.min(1, (this.blinkWarning.timer || 0) / (this.blinkWarning.maxTimer || 0.65)));
          window.pokkeDrawAlbionCircle(ctx, this.blinkWarning.x, this.blinkWarning.y, 44, bProg, { rgb: '255, 34, 58', ringRgb: '255, 200, 200', lineWidth: 2.8 });
        } else {
          ctx.save();
          ctx.strokeStyle = '#9b5de5'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(this.blinkWarning.x, this.blinkWarning.y, 44, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
      }
      if (this.vortexState) {
        ctx.save();
        ctx.strokeStyle = '#9b5de5';
        ctx.fillStyle = 'rgba(155, 93, 229, 0.22)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(this.x, this.y, Math.max(0.5, this.vortexState.radius), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      if (this.chaosCross && this.chaosCross.active) {
        const cc = this.chaosCross;
        if (cc.warnTimer > 0 && typeof window !== 'undefined' && window.pokkeDrawAlbionLine) {
          const ccProg = 1 - Math.max(0, Math.min(1, cc.warnTimer / (cc.maxWarn || 0.75)));
          for (let k = 0; k < cc.arms; k++) {
            const ang = cc.angle + (Math.PI * 2 * k) / cc.arms;
            window.pokkeDrawAlbionLine(ctx, this.x, this.y, this.x + Math.cos(ang) * 390, this.y + Math.sin(ang) * 390, 14, ccProg, { rgb: '255, 34, 58', ringRgb: '255, 200, 200', lineWidth: 2.8 });
          }
        } else {
          ctx.save();
          ctx.strokeStyle = '#ff3838';
          ctx.lineWidth = 22;
          for (let k = 0; k < cc.arms; k++) {
            const ang = cc.angle + (Math.PI * 2 * k) / cc.arms;
            ctx.beginPath();
            ctx.moveTo(this.x, this.y);
            ctx.lineTo(this.x + Math.cos(ang) * 390, this.y + Math.sin(ang) * 390);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      ctx.save();
      ctx.translate(this.x, this.y);

      // Corredor rojo estilo Albion de embestida del Guardián
      if (this.telegraphTimer > 0) {
        const ang = Math.atan2(this.targetY - this.y, this.targetX - this.x);
        const tProg = 1 - Math.max(0, Math.min(1, this.telegraphTimer / (phase >= 3 ? 0.56 : 0.66)));
        if (typeof window !== 'undefined' && window.pokkeDrawAlbionLine) {
          window.pokkeDrawAlbionLine(ctx, 0, 0, Math.cos(ang) * 460, Math.sin(ang) * 460, 20, tProg, { rgb: '255, 34, 58', ringRgb: '255, 200, 200', lineWidth: 2.8 });
        }
      }

      // Sombra proyectada
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 32, 38, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Aura de Carga / Enfurecimiento de Fase (con temblor visual en cambio de barra)
      if (this.entryImmunity > 0 || this.phaseImmunity > 0) {
        ctx.save();
        const isChargingPhase = this.phaseImmunity > 0;
        const pulse = isChargingPhase ? (Math.sin(Date.now() * 0.025) * 6) : 0;
        if (isChargingPhase) {
          ctx.translate(Math.sin(Date.now() * 0.09) * 3.5, Math.cos(Date.now() * 0.11) * 2.5);
        }
        ctx.strokeStyle = isChargingPhase ? (phase >= 3 ? '#ff2a85' : '#ffa502') : '#00f3ff';
        ctx.lineWidth = isChargingPhase ? 5.0 : 3.5;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(4, this.radius + 18 + pulse), 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        if (isChargingPhase) {
          ctx.font = 'bold 13px "Orbitron", sans-serif';
          ctx.fillStyle = '#ffea00';
          ctx.textAlign = 'center';
          ctx.fillText(phase >= 3 ? '💀 ¡ENFURECIENDO AL MÁXIMO!' : '🔥 ¡CARGANDO FURIA!', 0, -this.radius - 32);
        }
        ctx.restore();
      }

      const nowSec = Date.now() * 0.001;
      const spd = Math.hypot(this.vx || 0, this.vy || 0);
      const isCharging = this.chargeTimer > 0 || this.phaseImmunity > 0;
      const isAttackLunge = !!this.isDashing || (this.dashCooldown !== undefined && this.dashCooldown > 3.6);

      // Aura de Despertar / Transformación por Fase (1 -> 2 -> 3)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const auraRad = phase >= 3 ? 98 : (phase === 2 ? 78 : 58);
      const auraGrad = ctx.createRadialGradient(0, -10, 10, 0, -10, auraRad);
      auraGrad.addColorStop(0, isCharging ? '#ffea00' : bodyColor);
      auraGrad.addColorStop(0.55, phase >= 3 ? 'rgba(255, 42, 133, 0.55)' : (phase === 2 ? 'rgba(255, 165, 2, 0.45)' : 'rgba(155, 93, 229, 0.38)'));
      auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, -10, auraRad, 0, Math.PI * 2);
      ctx.fill();

      // Anillos de Transformación Visual Avanzada en Fase 2 y Fase 3
      if (phase >= 2) {
        const ringCount = phase >= 3 ? 2 : 1;
        for (let rIdx = 0; rIdx < ringCount; rIdx++) {
          const dir = rIdx === 0 ? 1 : -1;
          const ringR = (this.radius + 26 + rIdx * 16) + Math.sin(nowSec * 5 + rIdx) * 3;
          const rotA = nowSec * (phase >= 3 ? 3.2 : 1.9) * dir;
          ctx.strokeStyle = rIdx === 0 ? (th.accent || '#ffea00') : '#ff2a85';
          ctx.lineWidth = phase >= 3 ? 2.8 : 2.2;
          ctx.setLineDash(rIdx === 0 ? [10, 6] : [6, 8]);
          ctx.beginPath();
          ctx.ellipse(0, 10, ringR, ringR * 0.40, rotA * 0.25, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          const segs = phase >= 3 ? 6 : 4;
          // Dibujar fragmentos orbitales alrededor del Guardián Evolucionado
          for (let s = 0; s < segs; s++) {
            const sa = rotA + (Math.PI * 2 * s) / segs;
            const ox = Math.cos(sa) * ringR;
            const oy = -18 + Math.sin(sa) * (ringR * 0.36);
            ctx.fillStyle = s % 2 === 0 ? '#ffea00' : (th.accent || '#ff2a85');
            ctx.save();
            ctx.translate(ox, oy);
            ctx.rotate(sa + nowSec * 4);
            ctx.fillRect(-4, -4, 8, 8);
            ctx.restore();
          }
        }
      }
      ctx.restore();

      // Sprite Pixel-Art del Guardián de Grieta: base en Fase 1 -> Despertar Overdrive en Fase 2 y 3
      const cache = (typeof window !== 'undefined' && window.GAME_SPRITE_CACHE) ? window.GAME_SPRITE_CACHE : null;
      const baseRiftImg = cache ? cache.rift_guardians : null;
      const awakRiftImg = cache ? cache.rift_guardians_awakened : null;
      const useAwakened = phase >= 2 && awakRiftImg && awakRiftImg.complete && awakRiftImg.naturalWidth > 0;
      const riftImg = useAwakened ? awakRiftImg : baseRiftImg;
      if (riftImg && riftImg.complete && riftImg.naturalWidth > 0) {
        const frameMap = {
          QUADRANT_SENTINEL: 0,
          VOLTAIC_GRID: 1,
          ABYSSAL_SPECTER: 2,
          TECTONIC_JUGGERNAUT: 3
        };
        const fIdx = frameMap[this.variantKey] !== undefined ? frameMap[this.variantKey] : ((this.riftTier - 1) % 4);
        const cw = riftImg.naturalWidth / 4;
        const ch = riftImg.naturalHeight;

        // Cinemática de movimiento, carga y ataque (facing + inclinación + squash/stretch)
        const gObj = (typeof window !== 'undefined' && window.pokkeGame) ? window.pokkeGame : null;
        const pRef = gObj ? gObj.player : null;
        const dirSign = (Math.abs(this.vx || 0) > 8) ? (this.vx >= 0 ? 1 : -1) : (pRef && pRef.x < this.x ? -1 : 1);
        const strideWave = spd > 18 ? Math.sin(nowSec * (8.5 + phase * 1.4)) : Math.sin(nowSec * 3.4);
        const hoverBob = Math.sin(nowSec * (4.2 + phase)) * 6 - Math.abs(strideWave) * (spd > 18 ? 6 : 2);
        const leanAng = Math.max(-0.16, Math.min(0.16, (this.vx || 0) * 0.00055)) + (isCharging ? Math.sin(nowSec * 36) * 0.05 : 0);

        let sx = 1.0 + strideWave * (spd > 20 ? 0.045 : 0.02);
        let sy = 1.0 - strideWave * (spd > 20 ? 0.045 : 0.02);
        if (isCharging) {
          sx = 1.12 + Math.sin(nowSec * 28) * 0.04;
          sy = 0.87 - Math.sin(nowSec * 28) * 0.04;
        } else if (isAttackLunge) {
          sx = 0.88;
          sy = 1.18;
        }

        const baseDraw = 136 + Math.min(20, (this.riftTier - 1) * 4);
        const phaseMult = phase === 1 ? 1.0 : (phase === 2 ? 1.13 : 1.25);
        const drawSz = Math.round(baseDraw * phaseMult);

        ctx.save();
        if (isCharging || phase >= 3) {
          ctx.translate(Math.sin(nowSec * 42) * (isCharging ? 3.2 : 1.4), 0);
        }
        ctx.translate(0, hoverBob);
        ctx.rotate(leanAng);
        ctx.scale(dirSign * sx, sy);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(riftImg, fIdx * cw, 0, cw, ch, -drawSz / 2, -drawSz * 0.64, drawSz, drawSz);
        if (this.flashTimer > 0 || isCharging) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = this.flashTimer > 0 ? 0.55 : (0.22 + Math.abs(Math.sin(nowSec * 14)) * 0.25);
          ctx.drawImage(riftImg, fIdx * cw, 0, cw, ch, -drawSz / 2, -drawSz * 0.64, drawSz, drawSz);
        }
        ctx.restore();
      } else {
        // Fallback: capas extruidas pseudo-3D del Guardián
        const layers = 8;
        const sides = th.sides || 8;
        for (let i = 0; i < layers; i++) {
          const h = i * 3.5;
          const r = this.radius * (1.0 - i * 0.06);
          const isTop = (i === layers - 1);

          ctx.save();
          ctx.translate(0, -h);

          ctx.fillStyle = this.flashTimer > 0 ? '#ffffff' : (isTop ? bodyColor : (i % 2 === 0 ? th.bodyDark : th.bodyMid));
          ctx.strokeStyle = phase >= 3 ? '#ffea00' : th.accent;
          ctx.lineWidth = phase >= 2 ? 2.6 : 2.0;

          ctx.beginPath();
          for (let v = 0; v < sides; v++) {
            const a = (Math.PI * 2 * v) / sides + this.rot * 0.35;
            const vr = r * (v % 2 === 0 ? 1.15 : 0.88);
            const vx = Math.cos(a) * vr;
            const vy = Math.sin(a) * vr * 0.82;
            if (v === 0) ctx.moveTo(vx, vy);
            else ctx.lineTo(vx, vy);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Visor / Ojo central llameante + corona de fase
        ctx.fillStyle = phase >= 3 ? '#ff3838' : '#ffea00';
        ctx.beginPath();
        ctx.arc(0, -18, phase >= 3 ? 12 : 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, -18, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  class PortalChallengeEvent {
    constructor(x, y, riftTier = 1, totalRifts = 6, variantKey = null) {
      this.x = x;
      this.y = y;
      this.totalRifts = Math.max(4, totalRifts || 6);
      this.riftTier = Math.max(1, Math.min(this.totalRifts, riftTier || 1));
      this.variantKey = variantKey;
      this.radius = 40;
      this.rot = 0;
      this.portalOpenTimer = 65.0; // 65s para acercarse y entrar al portal

      this.isInsideMiniArena = false;
      this.savedPlayerPos = null;
      this.savedPlayerBounds = null;
      this.savedEnemies = [];
      this.savedDrops = [];
      this.savedActiveBoss = null;
      this.miniArenaTimer = 60.0; // Margen amplio para duelos con barrera Anti-One-Shot
      this.miniArenaCenter = { x: 0, y: 0 };
      this.miniArenaRadius = 400;

      this.guardian = null;
      this.isCompleted = false;
    }

    update(dt, player, state, manager) {
      if (this.isCompleted) return true;
      this.rot += dt * 2.2;

      if (!this.isInsideMiniArena) {
        this.portalOpenTimer -= dt;
        if (this.portalOpenTimer <= 0) return true; // Expiró sin entrar

        // Efecto de partículas succionadas al portal
        if (Math.random() < 0.45) {
          const a = Math.random() * Math.PI * 2;
          const r = 55 + Math.random() * 35;
          const mgr = (manager && typeof manager.emitParticle === 'function') ? manager : window.ArenaEvents;
          if (mgr && typeof mgr.emitParticle === 'function') {
            mgr.emitParticle(this.x + Math.cos(a) * r, this.y + Math.sin(a) * r, '#d63031', 1, 55, 2.5);
          }
        }

        // Colisión del jugador con el portal para entrar
        const dist = Math.hypot(player.x - this.x, player.y - this.y);
        if (dist < this.radius + player.radius) {
          this.enterMiniArena(player, state, manager);
        }
        return false;
      }

      // DENTRO DE LA GRIETA DIMENSIONAL
      this.miniArenaTimer -= dt;

      // Contener al jugador dentro de la barrera circular
      const pDist = Math.hypot(player.x - this.miniArenaCenter.x, player.y - this.miniArenaCenter.y);
      if (pDist > this.miniArenaRadius - player.radius) {
        const ang = Math.atan2(player.y - this.miniArenaCenter.y, player.x - this.miniArenaCenter.x);
        player.x = this.miniArenaCenter.x + Math.cos(ang) * (this.miniArenaRadius - player.radius);
        player.y = this.miniArenaCenter.y + Math.sin(ang) * (this.miniArenaRadius - player.radius);
      }

      // Actualizar al Jefe Guardián
      if (this.guardian) {
        this.guardian.update(dt, player, state, this.miniArenaRadius);
        if (!this.guardian || this.isCompleted || !this.isInsideMiniArena) {
          return true;
        }

        // CONDICIÓN DE VICTORIA: Guardián derrotado
        if (this.guardian.isDead || this.guardian.hp <= 0) {
          this.exitMiniArena(state, true, manager);
          return true;
        }
      }

      // CONDICIÓN DE TIEMPO AGOTADO: Salida segura sin perder la run
      if (this.miniArenaTimer <= 0) {
        this.failRift(state, manager);
        return true;
      }

      return false;
    }

    enterMiniArena(player, state, manager) {
      if (this.isCompleted) return;
      this.isInsideMiniArena = true;
      this.savedPlayerPos = { x: player.x, y: player.y };
      this.savedPlayerBounds = player.stageBounds || (state.currentStageConfig && state.currentStageConfig.bounds);

      // Congelar en memoria enemigos Y gemas/drops de la arena principal (nunca perder EXP del piso)
      this.savedEnemies = state.enemies ? state.enemies.slice() : [];
      this.savedDrops = state.drops ? state.drops.slice() : [];
      this.savedActiveBoss = state.spawner ? state.spawner.activeBoss : null;
      state.drops = [];

      // Asignar límites temporales de la grieta
      const miniArenaBounds = { minX: -460, maxX: 460, minY: -380, maxY: 380, width: 920, height: 760, walkableMargin: 40 };
      player.stageBounds = miniArenaBounds;
      this.miniArenaCenter = { x: 0, y: 0 };
      this.miniArenaTimer = 80.0;

      // Pausar reloj principal y spawner externo
      if (state.spawner) state.spawner.isPausedForEvent = true;

      // Teletransportar jugador a la zona inferior de la grieta
      player.x = 0;
      player.y = 180;
      if (state.camera) {
        state.camera.x = 0;
        state.camera.y = 0;
        if (state.camera.shake) state.camera.shake(22, 0.8);
      }

      // Duelo 1v1 puro con HP Anti-One-Shot (RIFT_1..6) y barra única de 3 fases visible
      const totalRifts = (manager && manager.riftSchedule) ? manager.riftSchedule.length : (this.totalRifts || 6);
      const safeTier = Math.min(totalRifts, Math.max(1, this.riftTier || 1));
      const profileKey = `RIFT_${Math.min(6, safeTier)}`;
      const bossHp = (typeof window !== 'undefined' && window.BalanceEngine)
        ? window.BalanceEngine.computeBossHp(profileKey, state.gameTimer || 0)
        : (2800 * safeTier);
      this.guardian = new RiftGuardianBoss(0, -140, bossHp, safeTier, totalRifts, this.variantKey);
      if (typeof window !== 'undefined' && window.BalanceEngine) {
        window.BalanceEngine.initBossAntiOneShot(this.guardian, profileKey, state.gameTimer || 0, bossHp);
      }
      if (state.spawner) state.spawner.activeBoss = this.guardian;

      // Duelo 1v1 limpio: el Guardián es el único enemigo y toda la EXP/oro viene de él
      state.enemies = [this.guardian];
      state.enemyProjectiles = [];

      manager.triggerBanner(`⚔️ ¡GRIETA ${safeTier}/${totalRifts}: DUELO DE JEFE! ⚔️`, '🏆 PREMIO: ¡Recluta Banda / Poder Mítico + Cofre de Grieta!', '#ff2a85', 4.8);
      if (state.audio && state.audio.playBossAlert) state.audio.playBossAlert();
    }

    failRift(state, manager) {
      if (!this.isInsideMiniArena) return;
      this.exitMiniArena(state, false, manager);
    }

    exitMiniArena(state, isVictory, manager) {
      if (!state || Array.isArray(state)) {
        state = (typeof window !== 'undefined' ? (window.pokkeGame || window.gameInstance) : state);
      }
      if (!state || !this.savedPlayerPos) return;

      // Restaurar límites y posición original del jugador
      if (state.player) {
        if (this.savedPlayerBounds) {
          state.player.stageBounds = this.savedPlayerBounds;
        } else if (state.currentStageConfig && state.currentStageConfig.bounds) {
          state.player.stageBounds = state.currentStageConfig.bounds;
        }
        state.player.x = this.savedPlayerPos.x;
        state.player.y = this.savedPlayerPos.y;
      }

      if (state.camera && this.savedPlayerPos) {
        state.camera.x = this.savedPlayerPos.x;
        state.camera.y = this.savedPlayerPos.y;
      }

      // Restaurar enemigos y despejar un perímetro seguro inmediato para no caer dentro de patovicas esperando afuera
      if (state.enemies && this.savedEnemies) {
        state.enemies = this.savedEnemies.filter(e => !e.isDead);
        if (this.savedPlayerPos) {
          for (const e of state.enemies) {
            const dx = e.x - this.savedPlayerPos.x;
            const dy = e.y - this.savedPlayerPos.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 185) {
              const a = dist > 1 ? Math.atan2(dy, dx) : Math.random() * Math.PI * 2;
              e.x = this.savedPlayerPos.x + Math.cos(a) * 195;
              e.y = this.savedPlayerPos.y + Math.sin(a) * 195;
            }
          }
        }
      }
      if (state.player && isVictory) {
        state.player.invulnerableTimer = Math.max(state.player.invulnerableTimer || 0, 1.8);
      }
      if (Array.isArray(this.savedDrops)) {
        const riftDrops = Array.isArray(state.drops) ? state.drops : [];
        state.drops = this.savedDrops.concat(riftDrops);
      }
      if (state.spawner) {
        state.spawner.activeBoss = (this.savedActiveBoss && !this.savedActiveBoss.isDead && this.savedActiveBoss.hp > 0)
          ? this.savedActiveBoss
          : null;
        state.spawner.isPausedForEvent = false;
      }
      state.enemyProjectiles = [];

      if (isVictory) {
        // Recompensa justa de EXP y Curación del Guardián derrotado al volver a la arena
        const xpReward = 90 + 38 * (this.riftTier || 1);
        if (state.drops && typeof Drop !== 'undefined' && this.savedPlayerPos) {
          state.drops.push(new Drop(this.savedPlayerPos.x + 25, this.savedPlayerPos.y + 15, 'XP', xpReward));
          state.drops.push(new Drop(this.savedPlayerPos.x - 25, this.savedPlayerPos.y + 15, 'HEALTH', 0));
        }
        if (state.camera) state.camera.shake(22, 1.2);
        if (state.audio && state.audio.playPowerUp) state.audio.playPowerUp();

        if (state.ui && typeof state.ui.showRiftRewardModal === 'function') {
          state.ui.showRiftRewardModal(state.player, state, manager, this.riftTier || 1);
        } else {
          if (state.spawnEquipmentCrate) {
            state.spawnEquipmentCrate(this.savedPlayerPos.x + 40, this.savedPlayerPos.y);
          }
          if (manager && manager.triggerBanner) {
            manager.triggerBanner('🌟 ¡GRIETA PURIFICADA! 🌟', '¡Guardián eliminado! Botín y EXP otorgados.', '#ffea00', 4.5);
          }
        }
      } else {
        // DERROTA SIN PERDER LA RUN: Expulsión con 35% HP y 2.5s invulnerabilidad real
        if (state.player && state.player.stats) {
          state.player.stats.hp = Math.max(1, Math.floor(state.player.stats.maxHp * 0.35));
          state.player.flashTimer = 2.5; // 2.5s feedback visual
          state.player.invulnerableTimer = Math.max(state.player.invulnerableTimer || 0, 2.5); // 2.5s invulnerabilidad real
        }
        if (state.camera) state.camera.shake(14, 0.6);
        if (state.audio && state.audio.playCrash) state.audio.playCrash();
        if (manager && manager.triggerBanner) {
          manager.triggerBanner('⚠️ ¡GRIETA FALLIDA! ⚠️', 'Expulsado a salvo a la arena (35% HP restaurado + 2.5s invulnerabilidad).', '#e74c3c', 4.0);
        }
      }

      this.guardian = null;
      this.isInsideMiniArena = false;
      this.isCompleted = true;
      const mgr = manager || (typeof window !== 'undefined' ? window.ArenaEvents : null);
      if (mgr && mgr.portalChallenge === this) {
        mgr.portalChallenge = null;
      }
    }

    draw(ctx, camera) {
      if (!this.isInsideMiniArena) {
        // Dibujar portal giratorio en la arena principal
        ctx.save();
        ctx.translate(this.x, this.y);

        // Sombra proyectada
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.ellipse(0, 30, 42, 14, 0, 0, Math.PI * 2);
        ctx.fill();

        // Halo aditivo
        ctx.globalCompositeOperation = 'lighter';

        // Anillo 1 exterior
        ctx.strokeStyle = '#d63031';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, this.radius, this.radius * 0.65, this.rot, 0, Math.PI * 2);
        ctx.stroke();

        // Anillo 2 interior
        ctx.strokeStyle = '#fdcb6e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, this.radius * 0.6, this.radius * 0.4, -this.rot * 1.5, 0, Math.PI * 2);
        ctx.stroke();

        // Núcleo del portal
        const coreR = Math.max(4.5, this.radius * 0.7);
        const radGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, coreR);
        radGrad.addColorStop(0, '#ffffff');
        radGrad.addColorStop(0.4, '#d63031');
        radGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = radGrad;
        ctx.beginPath();
        ctx.arc(0, 0, coreR, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      } else {
        // Dibujar Barrera Dimensional y Jefe Guardián (el suelo negro del Mapa Negro se dibuja en Pass 1 dentro de GridBackground.draw para no tapar al jugador)
        ctx.save();

        // 1. Barrera energética circular exterior
        ctx.save();
        ctx.strokeStyle = 'rgba(214, 48, 49, 0.85)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(this.miniArenaCenter.x, this.miniArenaCenter.y, Math.max(0.5, this.miniArenaRadius), 0, Math.PI * 2);
        ctx.stroke();

        // Patrón de marcas rotatorias en la barrera
        ctx.strokeStyle = 'rgba(255, 42, 133, 0.45)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 16; i++) {
          const a = (Math.PI * 2 * i) / 16 + this.rot * 0.2;
          const x1 = this.miniArenaCenter.x + Math.cos(a) * (this.miniArenaRadius - 10);
          const y1 = this.miniArenaCenter.y + Math.sin(a) * (this.miniArenaRadius - 10);
          const x2 = this.miniArenaCenter.x + Math.cos(a) * (this.miniArenaRadius + 10);
          const y2 = this.miniArenaCenter.y + Math.sin(a) * (this.miniArenaRadius + 10);
          ctx.beginPath();
          ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
          ctx.stroke();
        }
        ctx.restore();

        // 2. Dibujar al Guardián (la barra triple y el reloj ahora se dibujan siempre fijos arriba en HUD de pantalla)
        if (this.guardian) {
          this.guardian.draw(ctx);
        }

        ctx.restore();
      }
    }
  }

  // =========================================================
  // 2. EVENTO: COMBAT_PUZZLE (PARTITURA EN VIVO 1-2-3-4: MUSICAL, AMPLIA Y CON TRAMPAS/OLEADAS)
  // =========================================================
  class CombatPuzzleEvent {
    constructor(playerX, playerY, clampRect = null) {
      this.x = playerX;
      this.y = playerY;
      this.clampRect = clampRect || null;
      this.timer = 52.0;
      this.animTime = 0;
      this.currentStep = 1; // Debe recoger las notas 1 -> 2 -> 3 -> 4
      this.isSolved = false;
      this.beamAngle = Math.random() * Math.PI * 2;
      this.beamRadius = 290;
      this.beamHitCd = 0;
      this.wave1Spawned = false;
      this.wave2Spawned = false;

      // Generar 4 notas musicales bien separadas por toda la pista (320-500px) dentro de límites caminables
      this.plates = [];
      const glyphs = ['♩', '♪', '♫', '♬'];
      const noteNames = ['DO', 'RE', 'MI', 'SOL'];
      const notePitches = [1.0, 1.25, 1.5, 2.0];
      const noteColors = ['#00f3ff', '#a29bfe', '#ff2a85', '#ffea00'];
      const baseTheta = Math.random() * Math.PI * 2;
      const angles = [0.2, 1.75, 3.35, 4.95].map(a => baseTheta + a + (Math.random() - 0.5) * 0.25);

      for (let i = 0; i < 4; i++) {
        const dist = 330 + Math.random() * 170;
        let px = playerX + Math.cos(angles[i]) * dist;
        let py = playerY + Math.sin(angles[i]) * dist;
        if (clampRect) {
          px = Math.max(clampRect.minX, Math.min(clampRect.maxX, px));
          py = Math.max(clampRect.minY, Math.min(clampRect.maxY, py));
        }
        // Asegurar separación mínima respecto a nodos anteriores si el borde acercó alguno
        for (let prev = 0; prev < this.plates.length; prev++) {
          const other = this.plates[prev];
          const dPrev = Math.hypot(px - other.x, py - other.y);
          if (dPrev < 210) {
            const pushAng = Math.atan2(py - other.y, px - other.x) || angles[i];
            px = other.x + Math.cos(pushAng) * 230;
            py = other.y + Math.sin(pushAng) * 230;
            if (clampRect) {
              px = Math.max(clampRect.minX, Math.min(clampRect.maxX, px));
              py = Math.max(clampRect.minY, Math.min(clampRect.maxY, py));
            }
          }
        }
        this.plates.push({
          id: i,
          num: i + 1,
          noteGlyph: glyphs[i],
          noteName: noteNames[i],
          notePitch: notePitches[i],
          noteColor: noteColors[i],
          x: px,
          y: py,
          radius: 36,
          isActivated: false,
          errorTimer: 0
        });
      }

      // 3 Trampas sónicas pulsantes en las rutas entre notas (esquive táctico)
      this.traps = [];
      for (let tIdx = 0; tIdx < 3; tIdx++) {
        const pA = this.plates[tIdx];
        const pB = this.plates[tIdx + 1];
        let tx = (pA.x + pB.x) * 0.5 + (Math.random() - 0.5) * 60;
        let ty = (pA.y + pB.y) * 0.5 + (Math.random() - 0.5) * 60;
        if (clampRect) {
          tx = Math.max(clampRect.minX, Math.min(clampRect.maxX, tx));
          ty = Math.max(clampRect.minY, Math.min(clampRect.maxY, ty));
        }
        this.traps.push({
          x: tx,
          y: ty,
          radius: 66,
          cycle: tIdx * 1.15,
          period: 3.4,
          hitCooldown: 0
        });
      }
    }

    _spawnPuzzleWave(player, state, count = 5, includeGuard = false) {
      if (!state || !state.enemies || !player) return;
      const tMin = Math.max(1, (state.gameTimer || 60) / 60);
      const b = this.clampRect || (state.player && state.player.stageBounds) || (state.currentStageConfig && state.currentStageConfig.bounds);
      const pool = ['DISCOUNT_RUNNER', 'RUSH_CITIZEN', 'CELL_ZOMBIE', 'SILENCE_DRONE'];
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.35;
        const r = 240 + Math.random() * 140;
        let ex = player.x + Math.cos(ang) * r;
        let ey = player.y + Math.sin(ang) * r;
        if (b) {
          ex = Math.max(b.minX, Math.min(b.maxX, ex));
          ey = Math.max(b.minY, Math.min(b.maxY, ey));
        }
        const typeKey = (includeGuard && i === 0) ? 'BOUNCER_GUARD' : pool[i % pool.length];
        let mob = null;
        if (state.spawner && typeof state.spawner.createWaveEnemy === 'function') {
          mob = state.spawner.createWaveEnemy(ex, ey, typeKey, tMin, false);
        } else if (typeof Enemy !== 'undefined') {
          mob = new Enemy(ex, ey, typeKey, Math.max(1.0, tMin * 0.25));
        }
        if (mob) state.enemies.push(mob);
      }
    }

    update(dt, player, state, manager) {
      if (this.isSolved) return true;
      this.animTime += dt;

      if (!this.wave1Spawned) {
        this.wave1Spawned = true;
        this._spawnPuzzleWave(player, state, 5, false);
      }

      this.timer -= dt;
      if (this.timer <= 0) {
        manager.triggerBanner('⏳ PARTITURA EXPIRADA', 'No se completaron las 4 notas a tiempo', '#e74c3c', 2.5);
        return true;
      }

      // Barrido de láser giratorio desde el centro del escenario musical
      this.beamAngle += dt * 1.1;
      if (this.beamHitCd > 0) this.beamHitCd -= dt;
      if (player && this.beamHitCd <= 0) {
        const bx = this.x + Math.cos(this.beamAngle) * this.beamRadius;
        const by = this.y + Math.sin(this.beamAngle) * this.beamRadius;
        const l2 = (bx - this.x) ** 2 + (by - this.y) ** 2;
        if (l2 > 0) {
          const t = Math.max(0, Math.min(1, ((player.x - this.x) * (bx - this.x) + (player.y - this.y) * (by - this.y)) / l2));
          const pxProj = this.x + t * (bx - this.x);
          const pyProj = this.y + t * (by - this.y);
          const dBeam = Math.hypot(player.x - pxProj, player.y - pyProj);
          if (dBeam < 16 + (player.radius || 16) && typeof player.takeDamage === 'function') {
            this.beamHitCd = 0.85;
            player.takeDamage(12, state ? state.audio : null, state ? state.camera : null, state ? state.particles : null, state ? state.combatTexts : null);
          }
        }
      }

      // Trampas sónicas pulsantes entre nodos
      if (this.traps && player) {
        for (const tr of this.traps) {
          tr.cycle = (tr.cycle + dt) % tr.period;
          if (tr.hitCooldown > 0) tr.hitCooldown -= dt;
          const activePhase = tr.cycle >= tr.period - 0.55;
          if (activePhase && tr.hitCooldown <= 0) {
            const dTrap = Math.hypot(player.x - tr.x, player.y - tr.y);
            if (dTrap <= tr.radius + (player.radius || 14)) {
              tr.hitCooldown = 0.9;
              if (typeof player.takeDamage === 'function') {
                player.takeDamage(14, state ? state.audio : null, state ? state.camera : null, state ? state.particles : null, state ? state.combatTexts : null);
              }
            }
          }
        }
      }

      for (const plate of this.plates) {
        if (plate.errorTimer > 0) plate.errorTimer -= dt;

        // Comprobar si el jugador agarra la nota musical
        const dist = Math.hypot(player.x - plate.x, player.y - plate.y);
        if (dist < plate.radius + (player.radius || 16)) {
          if (!plate.isActivated) {
            if (plate.num === this.currentStep) {
              // NOTA CORRECTA (DO -> RE -> MI -> SOL)
              plate.isActivated = true;
              this.currentStep++;
              const mgr = (manager && typeof manager.emitParticle === 'function') ? manager : window.ArenaEvents;
              if (mgr && typeof mgr.emitParticle === 'function') mgr.emitParticle(plate.x, plate.y, plate.noteColor || '#2ed573', 14, 130, 3.5);
              if (state && state.particles && state.particles.burstMusicalNote) {
                state.particles.burstMusicalNote(plate.x, plate.y, 6, plate.noteColor || '#ffea00');
              }
              if (state && state.combatTexts && typeof DamageNumber !== 'undefined') {
                state.combatTexts.push(new DamageNumber(plate.x, plate.y - 36, `${plate.noteGlyph} ¡${plate.noteName}!`, true, plate.noteColor || '#00f3ff', true));
              }
              if (state && state.audio) {
                if (typeof state.audio.playPuzzleNote === 'function') state.audio.playPuzzleNote(plate.num);
                else if (state.audio.playGemPickup) state.audio.playGemPickup(plate.notePitch || (1.0 + this.currentStep * 0.2));
              }

              // Al recoger la 2da o 3ra nota cae una oleada de presión para que el trayecto tenga ritmo
              if (this.currentStep === 3 && !this.wave2Spawned) {
                this.wave2Spawned = true;
                this._spawnPuzzleWave(player, state, 6, true);
              }

              if (this.currentStep > 4) {
                // PARTITURA COMPLETADA CON ÉXITO
                this.completePuzzle(player, state, manager);
                return true;
              }
            } else {
              // NOTA FUERA DE COMPÁS: Reset de secuencia
              plate.errorTimer = 0.45;
              this.currentStep = 1;
              for (const p of this.plates) p.isActivated = false;
              const mgr = (manager && typeof manager.emitParticle === 'function') ? manager : window.ArenaEvents;
              if (mgr && typeof mgr.emitParticle === 'function') mgr.emitParticle(plate.x, plate.y, '#e74c3c', 8, 90, 3);
              if (state && state.combatTexts && typeof DamageNumber !== 'undefined') {
                state.combatTexts.push(new DamageNumber(plate.x, plate.y - 34, '❌ ¡FUERA DE COMPÁS!', true, '#ff4757', true));
              }
              if (state && state.camera && state.camera.shake) state.camera.shake(8, 0.25);
            }
          }
        }
      }

      return false;
    }

    completePuzzle(player, state, manager) {
      this.isSolved = true;
      if (!state) return;

      // 1. Onda expansiva limpia-pantalla (Screen Shake masivo)
      if (state.camera && state.camera.shake) state.camera.shake(22, 1.2);

      // Eliminar o dañar a todos los enemigos cercanos (radio 650px)
      if (state.enemies) {
        const px = (player && player.x != null) ? player.x : this.x;
        const py = (player && player.y != null) ? player.y : this.y;
        for (const enemy of state.enemies) {
          const d = Math.hypot(enemy.x - px, enemy.y - py);
          if (d < 650) {
            enemy.takeDamage(enemy.isBoss ? 450 : enemy.hp + 10, true, '#ffea00', state.combatTexts);
          }
        }
      }

      // 2. EXP Masiva de recompensa (sin monedas permanentes)
      if (state.drops && typeof Drop !== 'undefined') {
        for (let i = 0; i < 8; i++) {
          const ang = (Math.PI * 2 * i) / 8;
          state.drops.push(new Drop(
            player.x + Math.cos(ang) * 55,
            player.y + Math.sin(ang) * 55,
            'XP', 260
          ));
        }
      }

      if (state.audio && state.audio.playPowerUp) state.audio.playPowerUp();
      if (manager && manager.triggerBanner) {
        manager.triggerBanner('⚡ ¡SECUENCIA RÍTMICA PERFECTA!', '¡Onda expansiva desatada + EXP Masiva otorgada!', '#2ed573', 4.0);
      }
    }

    draw(ctx, camera) {
      if (this.isSolved) return;

      ctx.save();
      const tNow = this.animTime || (Date.now() * 0.001);

      // Láser central giratorio
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 56, 56, 0.78)';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(this.x + Math.cos(this.beamAngle) * this.beamRadius, this.y + Math.sin(this.beamAngle) * this.beamRadius);
      ctx.stroke();
      ctx.fillStyle = '#00f3ff';
      ctx.beginPath();
      ctx.arc(this.x, this.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Trampas sónicas pulsantes en el recorrido entre notas
      if (this.traps) {
        for (const tr of this.traps) {
          const warnStart = tr.period - 1.35;
          const activeStart = tr.period - 0.55;
          const isWarn = tr.cycle >= warnStart && tr.cycle < activeStart;
          const isBurst = tr.cycle >= activeStart;
          ctx.save();
          ctx.translate(tr.x, tr.y);
          if (isWarn && typeof window !== 'undefined' && window.pokkeDrawAlbionCircle) {
            const pRatio = (tr.cycle - warnStart) / Math.max(0.01, activeStart - warnStart);
            window.pokkeDrawAlbionCircle(ctx, 0, 0, tr.radius, pRatio, { rgb: '255, 34, 58', ringRgb: '255, 200, 200', lineWidth: 2.8 });
          } else {
            ctx.fillStyle = isBurst ? 'rgba(255, 56, 56, 0.42)' : 'rgba(255, 56, 56, 0.08)';
            ctx.beginPath();
            ctx.arc(0, 0, tr.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = isBurst ? '#ff3838' : 'rgba(255, 71, 87, 0.45)';
            ctx.lineWidth = isBurst ? 3.5 : 2;
            ctx.stroke();
          }
          // Aura visual pura de peligro sin etiquetas de texto (anillo central + destello rojo)
          ctx.fillStyle = isBurst ? 'rgba(255, 56, 56, 0.88)' : (isWarn ? 'rgba(255, 71, 87, 0.65)' : 'rgba(255, 56, 56, 0.32)');
          ctx.beginPath();
          ctx.arc(0, 0, isBurst ? tr.radius * 0.48 : (isWarn ? 11 : 7), 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = isBurst ? '#ffffff' : 'rgba(255, 107, 129, 0.85)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, 0, tr.radius * 0.65, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Pentagrama musical luminoso conectando 1 -> 2 -> 3 -> 4 con notas viajeras
      for (let i = 0; i < this.plates.length - 1; i++) {
        const p1 = this.plates[i];
        const p2 = this.plates[i + 1];
        const isCurrentLink = (p1.isActivated && !p2.isActivated);
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;

        ctx.strokeStyle = p1.isActivated ? '#2ed573' : (isCurrentLink ? '#00f3ff' : 'rgba(255, 255, 255, 0.20)');
        ctx.lineWidth = isCurrentLink ? 2.2 : 1.5;
        ctx.setLineDash([10, 7]);
        for (const offset of [-6, 0, 6]) {
          ctx.beginPath();
          ctx.moveTo(p1.x + nx * offset, p1.y + ny * offset);
          ctx.lineTo(p2.x + nx * offset, p2.y + ny * offset);
          ctx.stroke();
        }
        ctx.setLineDash([]);

        if (isCurrentLink || (!p1.isActivated && p1.num === this.currentStep)) {
          const travel = (tNow * 0.75 + i * 0.3) % 1;
          ctx.font = 'bold 16px sans-serif';
          ctx.fillStyle = p2.noteColor || '#ffea00';
          ctx.textAlign = 'center';
          ctx.fillText('♪', p1.x + dx * travel, p1.y + dy * travel - 6);
        }
      }

      // Dibujar cada nodo como Nota Musical gigante
      for (const plate of this.plates) {
        const isTarget = (!plate.isActivated && plate.num === this.currentStep);
        const bob = isTarget ? Math.sin(tNow * 6) * 4 : 0;
        ctx.save();
        ctx.translate(plate.x, plate.y);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
        ctx.beginPath();
        ctx.arc(0, 5, Math.max(0.5, plate.radius), 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#0e0a20';
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(0.5, plate.radius), 0, Math.PI * 2);
        ctx.fill();

        let strokeCol = plate.noteColor || '#00f3ff';
        if (plate.isActivated) strokeCol = '#2ed573';
        else if (plate.errorTimer > 0) strokeCol = '#e74c3c';

        if (isTarget) {
          const ringR = plate.radius + 7 + Math.sin(tNow * 7) * 4;
          ctx.strokeStyle = 'rgba(255, 234, 0, 0.55)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, ringR, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = isTarget ? 4 : 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(0.5, plate.radius), 0, Math.PI * 2);
        ctx.stroke();

        // Símbolo musical principal y número de nota
        ctx.font = 'bold 26px sans-serif';
        ctx.fillStyle = plate.isActivated ? '#2ed573' : strokeCol;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(plate.isActivated ? '✓' : (plate.noteGlyph || '♪'), 0, -2 + bob);

        ctx.font = 'bold 11px "Orbitron", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(`${plate.num}·${plate.noteName || 'DO'}`, 0, plate.radius + 14);

        ctx.restore();
      }

      // Brújula de orientación hacia la siguiente nota si quedó lejos
      const activePlate = this.plates.find(p => !p.isActivated && p.num === this.currentStep);
      const gPlayer = (typeof window !== 'undefined' && window.pokkeGame && window.pokkeGame.player) ? window.pokkeGame.player : null;
      if (activePlate && gPlayer) {
        const pdx = activePlate.x - gPlayer.x;
        const pdy = activePlate.y - gPlayer.y;
        const pDist = Math.hypot(pdx, pdy);
        if (pDist > 150) {
          const pAng = Math.atan2(pdy, pdx);
          const indX = gPlayer.x + Math.cos(pAng) * 68;
          const indY = gPlayer.y + Math.sin(pAng) * 68;
          ctx.save();
          ctx.translate(indX, indY);
          ctx.rotate(pAng);
          ctx.fillStyle = activePlate.noteColor || '#ffea00';
          ctx.strokeStyle = '#090b10';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(12, 0);
          ctx.lineTo(-7, -7);
          ctx.lineTo(-4, 0);
          ctx.lineTo(-7, 7);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.rotate(-pAng);
          ctx.font = 'bold 11px "Orbitron", sans-serif';
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.fillText(`${activePlate.noteGlyph}${activePlate.num}`, 0, -14);
          ctx.restore();
        }
      }

      ctx.restore();
    }
  }

  // =========================================================
  // 3. EVENTO: ENDURANCE_TOTEM (BALANCEADO: TENSO PERO 100% VENCIBLE)
  // =========================================================
  class EnduranceTotemEvent {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.totemRadius = 32;
      this.zoneRadius = 250; // Zona circular amplia para esquivar sin encierro injusto
      this.duration = 42.0;
      this.progress = 0; // 0% a 100%

      this.isTriggered = false;
      this.isCompleted = false;
      this.localSpawnCooldown = 1.6;
      this.rot = 0;
    }

    _spawnAltarMob(state, radiusMin, radiusMax) {
      if (!state || !state.enemies) return;
      const a = Math.random() * Math.PI * 2;
      const r = radiusMin + Math.random() * (radiusMax - radiusMin);
      let ex = this.x + Math.cos(a) * r;
      let ey = this.y + Math.sin(a) * r;
      const b = (state.player && state.player.stageBounds) || (state.currentStageConfig && state.currentStageConfig.bounds);
      if (b) {
        const m = Math.max(40, b.walkableMargin || 70);
        ex = Math.max(b.minX + m, Math.min(b.maxX - m, ex));
        ey = Math.max(b.minY + m, Math.min(b.maxY - m, ey));
      }
      const roster = ['RUSH_CITIZEN', 'DISCOUNT_RUNNER', 'CELL_ZOMBIE', 'BOUNCER_GUARD'];
      const chosen = roster[Math.floor(Math.random() * roster.length)];
      const tMin = Math.max(1, (state.gameTimer || 60) / 60);
      let mob = null;
      if (state.spawner && typeof state.spawner.createWaveEnemy === 'function') {
        mob = state.spawner.createWaveEnemy(ex, ey, chosen, tMin, false);
        mob.speed = Math.round(mob.speed * 1.04);
      } else if (typeof Enemy !== 'undefined') {
        mob = new Enemy(ex, ey, chosen, Math.max(1.15, 1 + tMin * 0.14));
        mob.speed *= 1.04;
      }
      if (mob) {
        mob.color = '#fdcb6e';
        state.enemies.push(mob);
      }
    }

    update(dt, player, state, manager) {
      if (this.isCompleted) return true;

      this.rot += dt * 1.8;
      const dist = Math.hypot(player.x - this.x, player.y - this.y);

      // Activación por proximidad (90px)
      if (!this.isTriggered) {
        if (dist < 90) {
          this.isTriggered = true;
          this.localSpawnCooldown = 1.6;
          // Emboscada táctica en anillo exterior (8 mobs, sin apilamiento mortal instantáneo)
          if (state && state.enemies) {
            for (let k = 0; k < 8; k++) {
              this._spawnAltarMob(state, this.zoneRadius + 85, this.zoneRadius + 155);
            }
          }
          if (state.camera && state.camera.shake) state.camera.shake(14, 0.5);
          if (state.audio && state.audio.playPowerUp) state.audio.playPowerUp();
          manager.triggerBanner('⚡ ¡TÓTEM DE RESISTENCIA ACTIVADO!', '¡Asedio entrante! Aguanta dentro del círculo (~12s) para detonar el altar', '#f1c40f', 4.0);
        }
        return false;
      }

      // ACTIVADO: Control del progreso y spawn local
      this.duration -= dt;
      if (this.duration <= 0 && this.progress < 100) {
        manager.triggerBanner('⏳ TÓTEM AGOTADO', 'No se completó la carga a tiempo', '#e74c3c', 2.5);
        return true;
      }

      // Progreso al mantenerse dentro (~12.5s bajo asedio)
      const isInside = dist <= this.zoneRadius;
      if (isInside) {
        this.progress += dt * 8.0;
        if (Math.random() < 0.25) {
          const mgr = (manager && typeof manager.emitParticle === 'function') ? manager : window.ArenaEvents;
          if (mgr && typeof mgr.emitParticle === 'function') mgr.emitParticle(this.x, this.y, '#f1c40f', 1, 60, 2.5);
        }
      } else {
        // Penalización suave si necesitas kiting breve afuera
        this.progress = Math.max(0, this.progress - dt * 2.5);
      }

      // Oleadas locales equilibradas mientras esté activo
      this.localSpawnCooldown -= dt;
      if (this.localSpawnCooldown <= 0 && state.enemies) {
        this.localSpawnCooldown = 1.8;
        let localCount = 0;
        for (let i = 0; i < state.enemies.length; i++) {
          const e = state.enemies[i];
          if (e && !e.isDead && Math.hypot(e.x - this.x, e.y - this.y) < this.zoneRadius + 220) localCount++;
        }
        if (localCount < 22 && state.enemies.length < 195) {
          for (let k = 0; k < 3; k++) {
            this._spawnAltarMob(state, this.zoneRadius + 75, this.zoneRadius + 150);
          }
        }
      }

      // 100% COMPLETADO
      if (this.progress >= 100) {
        this.completeTotem(player, state, manager);
        return true;
      }

      return false;
    }

    completeTotem(player, state, manager) {
      this.isCompleted = true;
      if (!state) return;

      // 1. Pulso electromagnético que aniquila la horda local y sana al jugador (+25% HP)
      if (player && typeof player.heal === 'function' && player.stats) {
        player.heal(Math.round((player.stats.maxHp || 100) * 0.25));
      }
      if (state.camera && state.camera.shake) state.camera.shake(24, 1.4);
      if (state.enemies) {
        for (const enemy of state.enemies) {
          const d = Math.hypot(enemy.x - this.x, enemy.y - this.y);
          if (d < this.zoneRadius + 140) {
            enemy.takeDamage(enemy.isBoss ? 550 : enemy.hp + 20, true, '#ffea00', state.combatTexts);
          }
        }
      }

      // 2. Recompensa estelar: Cofre de equipo + Gemas
      if (state.spawnEquipmentCrate) {
        state.spawnEquipmentCrate(this.x + 35, this.y);
      }
      if (state.drops && typeof Drop !== 'undefined') {
        for (let i = 0; i < 6; i++) {
          const ang = (Math.PI * 2 * i) / 6;
          state.drops.push(new Drop(
            this.x + Math.cos(ang) * 50,
            this.y + Math.sin(ang) * 50,
            'XP', 200
          ));
        }
      }

      if (state.audio && state.audio.playPowerUp) state.audio.playPowerUp();
      if (manager && manager.triggerBanner) {
        manager.triggerBanner('🏆 ¡TÓTEM DE RESISTENCIA DOMINADO!', '¡Recompensa de cofre y horda destruida!', '#2ed573', 4.0);
      }
    }

    draw(ctx, camera) {
      ctx.save();

      // 1. Zona circular de fuerza si está activado
      if (this.isTriggered && !this.isCompleted) {
        ctx.save();
        const pRatio = Math.min(1.0, this.progress / 100);
        ctx.strokeStyle = pRatio >= 0.8 ? '#2ed573' : '#f1c40f';
        ctx.lineWidth = 3;

        // Anillo de perímetro
        ctx.beginPath();
        ctx.arc(this.x, this.y, Math.max(0.5, this.zoneRadius), 0, Math.PI * 2);
        ctx.stroke();

        // Relleno suave con opacidad
        ctx.fillStyle = pRatio >= 0.8 ? 'rgba(46, 213, 115, 0.08)' : 'rgba(241, 196, 15, 0.08)';
        ctx.fill();

        // Marcas rítmicas rotatorias
        ctx.lineWidth = 2;
        for (let i = 0; i < 12; i++) {
          const a = (Math.PI * 2 * i) / 12 + this.rot * 0.3;
          const x1 = this.x + Math.cos(a) * (this.zoneRadius - 8);
          const y1 = this.y + Math.sin(a) * (this.zoneRadius - 8);
          const x2 = this.x + Math.cos(a) * (this.zoneRadius + 8);
          const y2 = this.y + Math.sin(a) * (this.zoneRadius + 8);
          ctx.beginPath();
          ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2. Pilar / Tótem Pseudo-3D Extruido
      ctx.save();
      ctx.translate(this.x, this.y);

      // Sombra
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.beginPath();
      ctx.ellipse(0, 18, 38, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Capas extruidas verticales del pilar
      const slices = 8;
      for (let s = 0; s < slices; s++) {
        const offY = -s * 4.5;
        const w = (this.totemRadius * 2) * (1.0 - s * 0.04);
        const h = 18;

        ctx.fillStyle = (s === slices - 1) ? '#f1c40f' : (s % 2 === 0 ? '#2c3e50' : '#1e272e');
        ctx.strokeStyle = '#f39c12';
        ctx.lineWidth = 1.5;

        ctx.beginPath();
        ctx.roundRect(-w / 2, offY - h / 2, w, h, 4);
        ctx.fill();
        ctx.stroke();
      }

      // Piedra rúnica superior flotante (Cristal piramidal)
      const floatY = -slices * 4.5 - 18 + Math.sin(this.rot * 2) * 5;
      ctx.save();
      ctx.translate(0, floatY);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = '#f1c40f';
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(12, 8);
      ctx.lineTo(-12, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Barra de progreso circular superior
      if (this.isTriggered && !this.isCompleted) {
        const barY = floatY - 22;
        const pct = Math.round(this.progress);
        ctx.font = 'bold 13px "Orbitron", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.fillText(`⚡ ${pct}%`, 0, barY);
      }

      ctx.restore();
      ctx.restore();
    }
  }

  // =========================================================
  // 4. EVENTO: GOLDEN_HOUR (HORA DORADA - EXP ×2)
  // =========================================================
  class GoldenHourEvent {
    constructor(player, manager) {
      this.duration = 30.0;
      this.maxDuration = 30.0;
      this.isCompleted = false;

      if (player) {
        player.goldenHourActive = true;
      }
      window.pokkeGoldenHourActive = true;
    }

    update(dt, player, state, manager) {
      if (this.isCompleted) return true;

      if (player) {
        player.goldenHourActive = true;
      }
      window.pokkeGoldenHourActive = true;

      this.duration -= dt;

      // Destellos dorados sutiles alrededor del jugador
      if (Math.random() < 0.35 && player) {
        const mgr = (manager && typeof manager.emitParticle === 'function') ? manager : window.ArenaEvents;
        if (mgr && typeof mgr.emitParticle === 'function') {
          mgr.emitParticle(
            player.x + (Math.random() - 0.5) * 160,
            player.y + (Math.random() - 0.5) * 160,
            '#ffd32a', 1, 35, 2.5
          );
        }
      }

      if (this.duration <= 0) {
        this.cleanup(player);
        this.isCompleted = true;
        manager.triggerBanner('✨ HORA DORADA TERMINADA', 'La bonificación de EXP ×2 ha finalizado', '#f1c40f', 2.0);
        return true;
      }

      return false;
    }

    cleanup(player) {
      if (player) player.goldenHourActive = false;
      window.pokkeGoldenHourActive = false;
    }

    draw(ctx, camera, player) {
      if (this.isCompleted || !player) return;

      // Halo sutil dorado pulsante alrededor del jugador
      const pulse = 0.8 + 0.2 * Math.sin(Date.now() / 150);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(255, 211, 42, ${0.4 * pulse})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(player.x, player.y, 34 + pulse * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // =========================================================
  // 5. EVENTO: LOOT_RUNNER (LADRÓN DE BOTÍN)
  // =========================================================
  class LootRunnerEvent {
    constructor(x, y, player, state, manager) {
      this.x = x;
      this.y = y;
      this.radius = 24;
      this.speed = 165; // Alcanzable para recompensar persecución
      this.baseSpeed = 165;
      this.fleeDelay = 1.6; // Breve burla inicial mientras el jugador ubica la flecha
      this.duration = 36.0; // Evento de arena 30-40s
      this.maxDuration = 36.0;
      this.hp = 320;
      this.maxHp = 320;
      this.flashTimer = 0;
      this.isDead = false;
      this.isEscaped = false;
      this.isEnemy = true;
      this.isLootRunner = true;
      this.name = 'Ladrón de Botín';
      this.knockbackResist = 0.85;
      this.animTime = 0;

      // Registrarse en state.enemies si existe para ser objetivo autónomo de armas
      this._inEnemiesArray = false;
      if (state && state.enemies) {
        state.enemies.push(this);
        this._inEnemiesArray = true;
      }
    }

    startConversion() {
      this.isDead = true;
      this.isConverting = false;
      this.convertTimer = 0;
    }

    spawnDrops() {
      return [];
    }

    takeDamage(amount, isCrit = false, color = '#ffd32a', combatTexts = null) {
      if (this.isDead || this.isEscaped) return false;
      this.hp -= amount;
      this.flashTimer = 0.12;

      if (combatTexts && typeof DamageNumber !== 'undefined') {
        combatTexts.push(new DamageNumber(this.x, this.y - 12, Math.round(amount), isCrit, color || '#ffd32a'));
      }

      if (this.hp <= 0 && !this.isDead) {
        this.die(window.pokkeGame || {}, window.ArenaEvents);
      }
      return true;
    }

    applyKnockback(kx, ky) {
      if (this.isDead || this.isEscaped) return;
      const factor = 1 - this.knockbackResist;
      this.x += kx * factor;
      this.y += ky * factor;
    }

    stun(sec = 0.25) {
      if (this.isDead || this.isEscaped) return;
      this._stunSlowTimer = Math.max(this._stunSlowTimer || 0, Math.min(0.6, sec || 0.25));
    }

    update(dt, player, state, manager) {
      if (Array.isArray(state)) return false; // Evita doble update si es invocado desde Game.enemies
      if (this.isDead || this.isEscaped) return true;

      // Resolución segura del manager y partículas
      const mgr = (manager && typeof manager.emitParticle === 'function')
        ? manager
        : (window.ArenaEvents && typeof window.ArenaEvents.emitParticle === 'function')
          ? window.ArenaEvents
          : null;

      const emitP = (px, py, col, count, spd, sz) => {
        if (mgr) {
          mgr.emitParticle(px, py, col, count, spd, sz);
        } else if (state && state.particles && typeof state.particles.burst === 'function') {
          state.particles.burst(px, py, count, col, spd);
        } else if (typeof window !== 'undefined' && window.pokkeGame && window.pokkeGame.particles && typeof window.pokkeGame.particles.burst === 'function') {
          window.pokkeGame.particles.burst(px, py, count, col, spd);
        }
      };

      this.animTime += dt;
      this.duration -= dt;
      if (this.fleeDelay > 0) this.fleeDelay -= dt;
      if (this.flashTimer > 0) this.flashTimer -= dt;

      // Huye del jugador tras la burla inicial
      if (player && this.fleeDelay <= 0) {
        const dx = this.x - player.x;
        const dy = this.y - player.y;
        const dist = Math.hypot(dx, dy) || 1;
        this.x += (dx / dist) * this.speed * dt;
        this.y += (dy / dist) * this.speed * dt;

        // Limitar dentro de los límites de la arena
        if (player.stageBounds) {
          const b = player.stageBounds;
          const m = b.walkableMargin || 40;
          this.x = Math.max(b.minX + m, Math.min(b.maxX - m, this.x));
          this.y = Math.max(b.minY + m, Math.min(b.maxY - m, this.y));
        }
      }

      // Estelas doradas al correr
      if (Math.random() < 0.4) {
        emitP(this.x, this.y + 10, '#ffd32a', 1, 45, 2.5);
      }

      // Se agota el tiempo: escape en nube de humo
      if (this.duration <= 0) {
        this.isEscaped = true;
        this.isDead = true;
        emitP(this.x, this.y, '#dfe6e9', 24, 150, 4);
        if (mgr && typeof mgr.triggerBanner === 'function') {
          mgr.triggerBanner('💨 ¡EL LADRÓN ESCAPÓ!', 'Desapareció entre las sombras con todo el botín...', '#747d8c', 2.5);
        }
        this.cleanup(state);
        return true;
      }

      return false;
    }

    die(state, manager) {
      if (this.isDead) return;
      this.isDead = true;

      // Efectos de cámara y audio
      if (state && state.camera && state.camera.shake) state.camera.shake(18, 0.6);
      if (state && state.audio && state.audio.playPowerUp) state.audio.playPowerUp();

      // Botín balanceado del Ladrón (Salud + Gemas de EXP, sin monedas)
      if (state && state.drops && typeof Drop !== 'undefined') {
        state.drops.push(new Drop(this.x, this.y, 'HEALTH', 40));

        for (let i = 0; i < 8; i++) {
          const ang = (Math.PI * 2 * i) / 8;
          state.drops.push(new Drop(this.x + Math.cos(ang) * 50, this.y + Math.sin(ang) * 50, 'XP', 45));
        }
      }

      if (manager && manager.triggerBanner) {
        manager.triggerBanner('💎 ¡LADRÓN DE BOTÍN DERROTADO!', '¡Botín recuperado! +Salud y EXP Masiva', '#2ed573', 3.4);
      }

      this.cleanup(state);
    }

    cleanup(state) {
      if (state && state.enemies) {
        const idx = state.enemies.indexOf(this);
        if (idx !== -1) state.enemies.splice(idx, 1);
      }
    }

    draw(ctx, camera) {
      if (this.isDead || this.isEscaped) return;
      if (camera && typeof camera.isInView === 'function' && !camera.isInView(this.x, this.y, 45)) return;

      ctx.save();
      ctx.translate(this.x, this.y);

      // Baliza dorada en el suelo para destacarlo entre la horda
      ctx.save();
      const ringPulse = 1 + 0.16 * Math.sin(this.animTime * 8);
      ctx.strokeStyle = 'rgba(255, 211, 42, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 4, Math.max(0.5, 34 * ringPulse), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Sombra proyectada
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 16, 20, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Animación con Spritesheet oficial LOOT_RUNNER (o fallback procedural si aún no cargó)
      const isFlash = this.flashTimer > 0;
      const lootSheet = (typeof window !== 'undefined' && window.GAME_SPRITE_CACHE && window.GAME_SPRITE_CACHE.enemy_loot_runner)
        ? window.GAME_SPRITE_CACHE.enemy_loot_runner
        : null;
      if (lootSheet && lootSheet.complete && lootSheet.naturalWidth > 0) {
        const cellW = lootSheet.naturalWidth / 4;
        const cellH = lootSheet.naturalHeight;
        const col = Math.floor((this.animTime * 9.5) % 4);
        const sz = 92;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        const pRef = (typeof window !== 'undefined' && window.pokkeGame && window.pokkeGame.player) ? window.pokkeGame.player : null;
        if (pRef && this.x < pRef.x) ctx.scale(-1, 1);
        ctx.drawImage(lootSheet, col * cellW, 0, cellW, cellH, -sz / 2, 22 - sz, sz, sz);
        if (isFlash) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.65;
          ctx.drawImage(lootSheet, col * cellW, 0, cellW, cellH, -sz / 2, 22 - sz, sz, sz);
        }
        ctx.restore();
      } else {
        const bounce = Math.abs(Math.sin(this.animTime * 14)) * 5;
        const walkFrame = Math.sin(this.animTime * 14) > 0 ? 1 : 0;
        const cached = (window.PixelArtCache && typeof window.PixelArtCache.getEnemySprite === 'function')
          ? window.PixelArtCache.getEnemySprite('loot_runner', walkFrame, '#f39c12', isFlash)
          : null;

        ctx.translate(0, -bounce);

        if (cached && cached.canvas) {
          ctx.drawImage(cached.canvas, -cached.offsetX, -cached.offsetY);
        } else {
          ctx.fillStyle = isFlash ? '#ffffff' : '#f39c12';
          ctx.strokeStyle = '#ffd32a';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = isFlash ? '#ffffff' : '#ffd32a';
          ctx.beginPath(); ctx.arc(10, -4, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#1e272e';
          ctx.font = 'bold 10px sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('$', 10, -4);
          ctx.fillStyle = '#00f3ff';
          ctx.beginPath(); ctx.arc(-5, -3, 2, 0, Math.PI * 2); ctx.arc(1, -3, 2, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Barra de salud superior
      const hpW = 36;
      const hpH = 4;
      const hpRatio = Math.max(0, this.hp / this.maxHp);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(-hpW / 2, -26, hpW, hpH);
      ctx.fillStyle = '#2ed573';
      ctx.fillRect(-hpW / 2, -26, hpW * hpRatio, hpH);

      // Temporizador de escape
      const secLeft = Math.ceil(this.duration);
      ctx.font = 'bold 11px "Orbitron", sans-serif';
      ctx.fillStyle = '#ffd32a';
      ctx.fillText(`💰 ${secLeft}s`, 0, -32);

      ctx.restore();
    }
  }

  // =========================================================
  // 6. MISIONES ÚNICAS DE NPC EN LA ARENA (ESCOLTA TÉCNICO / CAZA DE SABOTEADOR)
  // =========================================================
  class NpcMissionEvent {
    constructor(x, y, player, state, manager, kindOverride = null) {
      this.x = x;
      this.y = y;
      this.missionKind = kindOverride || (Math.random() < 0.55 ? 'ESCORT_TECH' : 'HUNTER_SABOTEUR');
      this.isCompleted = false;
      this.rot = 0;

      // Estado Escolta (Técnico de Piso reparando baliza)
      this.npcName = 'Técnico de Piso';
      this.npcHp = 260;
      this.npcMaxHp = 260;
      this.repairProgress = 0; // 0 a 100 en ~16s si está vivo
      this.spawnWaveTimer = 1.4;
      this.activeEscortAttackers = [];

      // Estado Caza Saboteador
      this.saboteur = null;
      this.huntTimer = 34.0;
      if (this.missionKind === 'HUNTER_SABOTEUR') {
        const sab = {
          x: x,
          y: y,
          radius: 24,
          hp: 620,
          maxHp: 620,
          speed: 145,
          baseSpeed: 145,
          isDead: false,
          isConverting: false,
          flashTimer: 0,
          name: 'Saboteador Blindado',
          takeDamage: (amount, isCrit = false, col = '#ff4757', texts = null) => {
            if (sab.isDead) return false;
            sab.hp -= amount;
            sab.flashTimer = 0.12;
            if (texts && typeof DamageNumber !== 'undefined') {
              texts.push(new DamageNumber(sab.x, sab.y - 16, Math.round(amount), isCrit, col || '#ff4757'));
            }
            if (sab.hp <= 0) {
              sab.hp = 0;
              sab.isDead = true;
            }
            return sab.isDead;
          },
          applyKnockback: (kx, ky) => {
            sab.x += kx * 0.12;
            sab.y += ky * 0.12;
          },
          stun: (sec = 0.3) => {
            sab.slowTimer = Math.max(sab.slowTimer || 0, Math.min(0.6, sec || 0.3));
          },
          startConversion: () => { sab.isDead = true; },
          update: () => false,
          draw: (ctx, camera) => this._drawSaboteur(ctx, camera)
        };
        this.saboteur = sab;
        if (state && state.enemies) {
          state.enemies.push(sab);
        }
      }
    }

    _drawSaboteur(ctx, camera) {
      const s = this.saboteur;
      if (!s || s.isDead) return;
      if (camera && typeof camera.isInView === 'function' && !camera.isInView(s.x, s.y, 45)) return;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.strokeStyle = '#ff3838';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 2, Math.max(0.5, 32 + Math.sin(this.rot * 6) * 4), 0, Math.PI * 2);
      ctx.stroke();
      const sabImg = (window.GAME_SPRITE_CACHE && window.GAME_SPRITE_CACHE.saboteur) ? window.GAME_SPRITE_CACHE.saboteur : null;
      if (sabImg && sabImg.complete && sabImg.naturalWidth > 0) {
        const isThrow = (s.flashTimer > 0) || (Math.sin(this.rot * 2.4) > 0.78);
        const isMoving = Math.hypot(s.vx || 0, s.vy || 0) > 12;
        const frameIdx = isThrow ? 3 : (isMoving ? (1 + (Math.floor(this.rot * 5) % 2)) : 0);
        const cw = sabImg.naturalWidth / 4;
        const ch = sabImg.naturalHeight;
        const facing = (s.vx || 0) < -4 ? -1 : 1;
        ctx.save();
        ctx.scale(facing, 1);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(sabImg, frameIdx * cw, 0, cw, ch, -39, -64, 78, 78);
        if (s.flashTimer > 0) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.5;
          ctx.drawImage(sabImg, frameIdx * cw, 0, cw, ch, -39, -64, 78, 78);
        }
        ctx.restore();
      } else {
        const sprite = (window.PixelArtCache && window.PixelArtCache.getEnemySprite)
          ? window.PixelArtCache.getEnemySprite('person_agent', Math.floor(this.rot * 4) % 2, '#ff3838', s.flashTimer > 0)
          : null;
        if (sprite && sprite.canvas) {
          ctx.drawImage(sprite.canvas, -sprite.offsetX, -sprite.offsetY);
        } else {
          ctx.fillStyle = s.flashTimer > 0 ? '#ffffff' : '#ff3838';
          ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
        }
      }
      const w = 44;
      ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(-w / 2, -46, w, 5);
      ctx.fillStyle = '#ff3838'; ctx.fillRect(-w / 2, -46, w * Math.max(0, s.hp / s.maxHp), 5);
      ctx.font = 'bold 10px "Orbitron", sans-serif'; ctx.fillStyle = '#ffea00'; ctx.textAlign = 'center';
      ctx.fillText(`🎯 ${Math.ceil(this.huntTimer)}s`, 0, -52);
      ctx.restore();
    }

    update(dt, player, state, manager) {
      if (this.isCompleted) return true;
      this.rot += dt * 2.0;

      if (this.missionKind === 'ESCORT_TECH') {
        const distPlayer = player ? Math.hypot(player.x - this.x, player.y - this.y) : 999;
        // Progresa más rápido si el jugador apoya cerca de Don Rubén
        const boost = distPlayer <= 240 ? 1.35 : 0.70;
        this.repairProgress += dt * 6.2 * boost;

        // Spawnear atacantes que marchan hacia Don Rubén
        this.spawnWaveTimer -= dt;
        if (this.spawnWaveTimer <= 0 && state && state.enemies && state.enemies.length < 180) {
          this.spawnWaveTimer = 2.6;
          for (let k = 0; k < 3; k++) {
            const a = Math.random() * Math.PI * 2;
            const r = 240 + Math.random() * 80;
            const tMin = Math.max(1, (state.gameTimer || 60) / 60);
            const mob = (state.spawner && state.spawner.createWaveEnemy)
              ? state.spawner.createWaveEnemy(this.x + Math.cos(a) * r, this.y + Math.sin(a) * r, k === 0 ? 'RUSH_CITIZEN' : 'CELL_ZOMBIE', tMin, false)
              : null;
            if (mob) {
              state.enemies.push(mob);
              this.activeEscortAttackers.push(mob);
            }
          }
        }

        // Daño de enemigos cercanos a Don Rubén
        if (state && state.enemies) {
          for (let i = 0; i < state.enemies.length; i++) {
            const e = state.enemies[i];
            if (!e || e.isDead || e.isConverting || e.isBoss) continue;
            if (Math.hypot(e.x - this.x, e.y - this.y) <= (e.radius || 16) + 28) {
              this.npcHp -= (e.damage || 8) * dt * 0.85;
            }
          }
        }

        if (this.npcHp <= 0) {
          this.isCompleted = true;
          manager.triggerBanner('💔 ¡TÉCNICO HERIDO!', 'El Técnico de Piso debió retirarse de la baliza', '#e74c3c', 2.8);
          return true;
        }

        if (this.repairProgress >= 100) {
          this.completeMission(player, state, manager);
          return true;
        }
        return false;
      } else {
        // HUNTER_SABOTEUR
        const sab = this.saboteur;
        if (!sab) return true;
        this.huntTimer -= dt;
        if (sab.flashTimer > 0) sab.flashTimer -= dt;
        if (sab.slowTimer > 0) sab.slowTimer -= dt;

        if (sab.isDead || sab.hp <= 0) {
          this.x = sab.x;
          this.y = sab.y;
          this.completeMission(player, state, manager);
          return true;
        }

        if (player) {
          const dx = sab.x - player.x;
          const dy = sab.y - player.y;
          const d = Math.hypot(dx, dy) || 1;
          const spd = sab.slowTimer > 0 ? sab.speed * 0.55 : sab.speed;
          sab.x += (dx / d) * spd * dt;
          sab.y += (dy / d) * spd * dt;
          if (player.stageBounds) {
            const b = player.stageBounds;
            const m = b.walkableMargin || 50;
            sab.x = Math.max(b.minX + m, Math.min(b.maxX - m, sab.x));
            sab.y = Math.max(b.minY + m, Math.min(b.maxY - m, sab.y));
          }
          this.x = sab.x;
          this.y = sab.y;
        }

        if (this.huntTimer <= 0) {
          sab.isDead = true;
          this.cleanup(state);
          this.isCompleted = true;
          manager.triggerBanner('💨 ¡EL SABOTEADOR ESCAPÓ!', 'Cortó una línea auxiliar y desapareció', '#e74c3c', 2.5);
          return true;
        }
        return false;
      }
    }

    completeMission(player, state, manager) {
      this.isCompleted = true;
      this.cleanup(state);
      if (!state) return;

      if (state.camera && state.camera.shake) state.camera.shake(18, 0.9);
      if (state.audio && state.audio.playPowerUp) state.audio.playPowerUp();
      if (player && typeof player.heal === 'function' && player.stats) {
        player.heal(Math.round((player.stats.maxHp || 100) * 0.30));
      }
      if (state.spawnEquipmentCrate) {
        state.spawnEquipmentCrate(this.x + 28, this.y);
      }
      if (state.drops && typeof Drop !== 'undefined') {
        for (let i = 0; i < 4; i++) {
          const a = (Math.PI * 2 * i) / 4;
          state.drops.push(new Drop(this.x + Math.cos(a) * 45, this.y + Math.sin(a) * 45, 'XP', 75));
        }
      }
      if (manager && manager.triggerBanner) {
        const msg = this.missionKind === 'ESCORT_TECH'
          ? '🎉 ¡BALIZA SINTONIZADA POR DON RUBÉN!'
          : '🏆 ¡SABOTEADOR ELIMINADO!';
        manager.triggerBanner(msg, '¡Cofre de Equipo + EXP & Curación otorgados!', '#2ed573', 4.5);
      }
    }

    cleanup(state) {
      if (this.saboteur && state && state.enemies) {
        const idx = state.enemies.indexOf(this.saboteur);
        if (idx !== -1) state.enemies.splice(idx, 1);
      }
    }

    draw(ctx, camera) {
      if (this.isCompleted || this.missionKind !== 'ESCORT_TECH') return;
      if (camera && typeof camera.isInView === 'function' && !camera.isInView(this.x, this.y, 180)) return;
      ctx.save();
      ctx.translate(this.x, this.y);
      // Zona de defensa de Don Rubén
      ctx.strokeStyle = '#00f3ff';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.arc(0, 0, 165, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(0, 243, 255, 0.08)';
      ctx.fill();

      // Sprite NPC Don Rubén
      const npcSprite = (window.PixelArtCache && window.PixelArtCache.getEnemySprite)
        ? window.PixelArtCache.getEnemySprite('npc_tech', Math.floor(this.rot * 2) % 2, '#00d2d3', false)
        : null;
      if (npcSprite && npcSprite.canvas) {
        ctx.drawImage(npcSprite.canvas, -npcSprite.offsetX, -npcSprite.offsetY);
      } else {
        ctx.fillStyle = '#00d2d3';
        ctx.beginPath(); ctx.arc(0, -10, 16, 0, Math.PI * 2); ctx.fill();
      }
      // Barra HP del NPC & Progreso de reparación
      ctx.fillStyle = 'rgba(0,0,0,0.8)'; ctx.fillRect(-34, -52, 68, 6);
      ctx.fillStyle = '#2ed573'; ctx.fillRect(-34, -52, 68 * Math.max(0, this.npcHp / this.npcMaxHp), 6);
      ctx.font = 'bold 11px "Orbitron", sans-serif'; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
      ctx.fillText(`🛠️ TÉCNICO ${Math.round(this.repairProgress)}%`, 0, -60);
      ctx.restore();
    }
  }

  /**
   * 7. RUBÉN DE LA ZONA (Aparición Rara de Bar con 3 acompañantes femeninas)
   * Ofrece elegir entre Pizzas o Cervezas con ventajas y riesgos según el personaje activo.
   */
  class RubenLaZonaEvent {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.triggerRadius = 104;
      this.timer = 42.0; // Desaparece si el jugador lo ignora durante 42s
      this.animTime = 0;
      this.isCompleted = false;
      this.isModalOpen = false;
      this.chosenOption = null;
      // 2 acompañantes femeninas pixel-art festejando junto a Don Rubén
      this.companions = [
        { dx: -68, dy: 4, spriteKey: 'ruben_chica1_spr', flipX: false, hair: '#8b4513', dress: '#e84393', phase: 0.0 },
        { dx:  68, dy: 4, spriteKey: 'ruben_chica2_spr', flipX: true,  hair: '#ffeaa7', dress: '#00cec9', phase: 1.8 }
      ];
    }

    update(dt, player, state, manager) {
      if (this.isCompleted) return true;
      this.animTime += dt;
      if (!this.isModalOpen) {
        this.timer -= dt;
        if (this.timer <= 0) {
          this.isCompleted = true;
          if (manager) manager.triggerBanner('🍻 Rubén siguió de gira por La Zona', 'La mesa quedó vacía por esta ronda.', '#95a5a6', 2.8);
          return true;
        }
      }
      if (!player || this.isModalOpen) return false;
      const dist = Math.hypot(player.x - this.x, player.y - this.y);
      if (dist <= this.triggerRadius) {
        this.interact(player, state, manager);
      }
      return this.isCompleted;
    }

    interact(player, state, manager) {
      if (this.isCompleted || this.isModalOpen) return;
      this.isModalOpen = true;
      const done = (opt) => {
        this.chosenOption = opt || null;
        this.isModalOpen = false;
        this.isCompleted = true;
        if (manager) {
          manager.emitParticle(this.x, this.y, '#ffd32a', 18, 150, 4);
          if (manager.rubenBar === this) manager.rubenBar = null;
        }
      };
      if (state && state.ui && typeof state.ui.showRubenBarModal === 'function') {
        state.ui.showRubenBarModal(player, state, manager, done);
      } else {
        done({ id: 'PIZZA' });
      }
    }

    _drawCompanion(ctx, c, t) {
      const spImg = (typeof GAME_SPRITE_CACHE !== 'undefined' && c.spriteKey) ? GAME_SPRITE_CACHE[c.spriteKey] : null;
      ctx.save();
      ctx.translate(c.dx, c.dy);
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath(); ctx.ellipse(0, 20, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
      if (spImg && spImg.complete && spImg.naturalWidth > 0) {
        const frameIdx = Math.floor(t * 7.5 + (c.phase || 0)) % 4;
        const fw = spImg.naturalWidth / 4;
        const fh = spImg.naturalHeight;
        const sz = 84;
        if (c.flipX) ctx.scale(-1, 1);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(spImg, frameIdx * fw, 0, fw, fh, -sz / 2, -sz + 22, sz, sz);
      } else {
        const bob = Math.abs(Math.sin(t * 5.5 + c.phase)) * 3;
        ctx.translate(0, -bob);
        ctx.fillStyle = c.dress;
        ctx.fillRect(-7, -3, 14, 15);
        ctx.strokeStyle = '#14141e'; ctx.lineWidth = 1.5; ctx.strokeRect(-7, -3, 14, 15);
        ctx.fillStyle = '#f8c291';
        ctx.fillRect(6, -12, 4, 10);
        ctx.fillStyle = '#ffd32a';
        ctx.fillRect(6, -16, 4, 4);
        ctx.fillStyle = c.hair;
        ctx.fillRect(-8, -19, 16, 15);
        ctx.fillStyle = '#f8c291';
        ctx.fillRect(-5, -15, 10, 10);
      }
      ctx.restore();
    }

    _drawRubenHost(ctx, t) {
      const rubImg = (typeof GAME_SPRITE_CACHE !== 'undefined') ? GAME_SPRITE_CACHE.don_ruben_spr : null;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath(); ctx.ellipse(0, 22, 19, 7, 0, 0, Math.PI * 2); ctx.fill();
      if (rubImg && rubImg.complete && rubImg.naturalWidth > 0) {
        const frameIdx = Math.floor(t * 6.8) % 4;
        const fw = rubImg.naturalWidth / 4;
        const fh = rubImg.naturalHeight;
        const sz = 96;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(rubImg, frameIdx * fw, 0, fw, fh, -sz / 2, -sz + 24, sz, sz);
      } else {
        const bob = Math.abs(Math.sin(t * 4.5)) * 2.5;
        ctx.translate(0, -bob);
        ctx.fillStyle = '#1e272e';
        ctx.fillRect(-7, 6, 6, 10);
        ctx.fillRect(1, 6, 6, 10);
        ctx.fillStyle = '#95a5a6';
        ctx.fillRect(-10, -8, 20, 15);
        ctx.fillStyle = '#11141a';
        ctx.fillRect(-4, -7, 8, 13);
        ctx.strokeStyle = '#0c0c14'; ctx.lineWidth = 1.5; ctx.strokeRect(-10, -8, 20, 15);
        ctx.fillStyle = '#f5cba7';
        ctx.fillRect(-7, -22, 14, 14);
        ctx.fillStyle = '#ff6b81';
        ctx.fillRect(-2, -13, 4, 3);
      }
      ctx.restore();
    }

    draw(ctx, camera) {
      if (this.isCompleted) return;
      if (camera && typeof camera.isInView === 'function' && !camera.isInView(this.x, this.y, 175)) return;
      ctx.save();
      ctx.translate(this.x, this.y);

      // Círculo neón de encuentro del bar La Zona
      const pulse = 1 + Math.sin(this.animTime * 4) * 0.04;
      ctx.strokeStyle = '#e67e22';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0.5, this.triggerRadius * pulse), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(230, 126, 34, 0.11)';
      ctx.fill();

      // 2 mujeres acompañantes + Don Rubén al centro
      for (const c of this.companions) {
        this._drawCompanion(ctx, c, this.animTime);
      }
      this._drawRubenHost(ctx, this.animTime);

      // Barra / mesita alta pixel-art frontal con pizza y birras
      ctx.fillStyle = '#090b10';
      ctx.fillRect(-34, 22, 68, 20);
      ctx.fillStyle = '#4b3621';
      ctx.fillRect(-32, 24, 64, 16);
      ctx.fillStyle = '#ff9f43';
      ctx.fillRect(-32, 23, 64, 3);
      ctx.fillStyle = '#ffeaa7';
      ctx.fillRect(-24, 27, 16, 10);
      ctx.fillStyle = '#ff4757';
      ctx.fillRect(-20, 29, 4, 4); ctx.fillRect(-14, 31, 4, 4);
      ctx.fillStyle = '#ffd32a';
      ctx.fillRect(10, 26, 8, 10); ctx.fillRect(20, 26, 8, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(10, 24, 8, 3); ctx.fillRect(20, 24, 8, 3);

      ctx.font = 'bold 12px "Orbitron", sans-serif';
      ctx.fillStyle = '#ffd32a';
      ctx.textAlign = 'center';
      ctx.fillText(`🍻 RUBÉN · LA ZONA (${Math.ceil(Math.max(0, this.timer))}s)`, 0, -76);
      ctx.font = 'bold 10px "Rajdhani", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('❓ LA MESA ESPERA', 0, 56);
      ctx.restore();
    }
  }

  class SignalAnomalyEvent {
    constructor(cx, cy, clampRect = null) {
      this.x = cx;
      this.y = cy;
      this.clampRect = clampRect || null;
      this.timer = 32.0;
      this.animTime = 0;
      this.isCompleted = false;
      this.nodes = [];
      const outcomes = ['HARMONY_SURGE', 'AMBUSH_SURGE', 'STATIC_SHOCK'];
      for (let k = outcomes.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1));
        const tmp = outcomes[k]; outcomes[k] = outcomes[j]; outcomes[j] = tmp;
      }
      const colors = ['#a29bfe', '#00f3ff', '#ffd32a']; // Colores místicos neutros (sin verde=bueno / rojo=malo)
      const glyphs = ['◈', '❖', '✦'];
      const baseTheta = Math.random() * Math.PI * 2;
      for (let i = 0; i < 3; i++) {
        const ang = baseTheta + (i * Math.PI * 2) / 3;
        const r = 185 + Math.random() * 55;
        let nx = cx + Math.cos(ang) * r;
        let ny = cy + Math.sin(ang) * r;
        if (clampRect) {
          nx = Math.max(clampRect.minX, Math.min(clampRect.maxX, nx));
          ny = Math.max(clampRect.minY, Math.min(clampRect.maxY, ny));
        }
        this.nodes.push({
          x: nx, y: ny,
          radius: 34,
          outcome: outcomes[i],
          color: colors[i],
          glyph: glyphs[i],
          pulseHz: outcomes[i] === 'HARMONY_SURGE' ? 2.4 : (outcomes[i] === 'AMBUSH_SURGE' ? 4.8 : 7.5),
          consumed: false
        });
      }
    }

    update(dt, player, state, manager) {
      if (this.isCompleted) return true;
      this.animTime += dt;
      this.timer -= dt;
      if (this.timer <= 0) {
        this.isCompleted = true;
        return true;
      }
      if (!player) return false;
      for (const n of this.nodes) {
        if (n.consumed) continue;
        if (Math.hypot(player.x - n.x, player.y - n.y) <= n.radius + (player.radius || 16)) {
          n.consumed = true;
          this.isCompleted = true;
          if (n.outcome === 'HARMONY_SURGE') {
            if (player.heal && player.stats) player.heal(Math.round((player.stats.maxHp || 120) * 0.35));
            if (player.ultimate && player.ultimate.addCharge) player.ultimate.addCharge(35);
            if (state && state.drops) {
              for (const d of state.drops) { d.isAttracted = true; d.speed = Math.max(d.speed || 0, 520); }
              if (typeof Drop !== 'undefined') {
                for (let k = 0; k < 3; k++) {
                  const a = (Math.PI * 2 * k) / 3;
                  state.drops.push(new Drop(n.x + Math.cos(a) * 32, n.y + Math.sin(a) * 32, 'XP', 55));
                }
              }
            }
            if (state && state.audio && state.audio.playPowerUp) state.audio.playPowerUp();
            if (manager && manager.triggerBanner) manager.triggerBanner('✦ ¡RESONANCIA ARMONIOSA DESCUBIERTA!', '+35% Vida, +35% Ult y succión total', '#a29bfe', 3.4);
          } else if (n.outcome === 'AMBUSH_SURGE') {
            const tMin = Math.max(1, ((state && state.gameTimer) || 60) / 60);
            if (state && state.enemies && state.spawner && typeof state.spawner.createWaveEnemy === 'function') {
              const ambRoster = tMin < 2.2
                ? ['RUSH_CITIZEN', 'DISCOUNT_RUNNER', 'CELL_ZOMBIE', 'ALGORITHM_HATER']
                : ['BOUNCER_GUARD', 'MOSH_PIT_PUNKER', 'ALGORITHM_HATER', 'OVERLOAD_FAN', 'CORP_PRODUCER'];
              const ambCount = tMin < 2.2 ? 4 : 5;
              for (let eIdx = 0; eIdx < ambCount; eIdx++) {
                const a = (Math.PI * 2 * eIdx) / ambCount;
                const ex = player.x + Math.cos(a) * 260;
                const ey = player.y + Math.sin(a) * 260;
                const mob = state.spawner.createWaveEnemy(ex, ey, ambRoster[eIdx % ambRoster.length], tMin, tMin >= 2.2 && eIdx === 0);
                mob.dropsCrate = (eIdx === 0);
                state.enemies.push(mob);
              }
            }
            if (state && state.camera && state.camera.shake) state.camera.shake(16, 0.5);
            if (state && state.audio && state.audio.playBossAlert) state.audio.playBossAlert();
            if (manager && manager.triggerBanner) manager.triggerBanner('⚠ ¡TRAMPA DE FRECUENCIA: EMBOSCADA!', 'Sobrevive al escuadrón élite para cobrar su cofre', '#ffd32a', 3.6);
          } else {
            // STATIC_SHOCK: explosión súbita con recompensa de EXP si resistes (sin monedas)
            if (player.takeDamage && player.stats) {
              player.takeDamage(Math.max(14, Math.round((player.stats.maxHp || 120) * 0.14)), state ? state.audio : null, state ? state.camera : null, null, state ? state.combatTexts : null);
            }
            if (state && state.drops && typeof Drop !== 'undefined') {
              for (let c = 0; c < 4; c++) {
                const a = (Math.PI * 2 * c) / 4;
                state.drops.push(new Drop(n.x + Math.cos(a) * 26, n.y + Math.sin(a) * 26, 'XP', 35));
              }
            }
            if (state && state.camera && state.camera.shake) state.camera.shake(20, 0.6);
            if (manager && manager.triggerBanner) manager.triggerBanner('⚡ ¡DESCARGA ESTÁTICA!', 'La frecuencia era inestable (+EXP liberada)', '#00f3ff', 3.2);
          }
          if (manager && manager.emitParticle) manager.emitParticle(n.x, n.y, n.color, 20, 170, 4);
          return true;
        }
      }
      return false;
    }

    draw(ctx, camera) {
      if (this.isCompleted) return;
      for (const n of this.nodes) {
        if (n.consumed) continue;
        if (camera && typeof camera.isInView === 'function' && !camera.isInView(n.x, n.y, 90)) continue;
        const pulse = 0.85 + Math.sin(this.animTime * n.pulseHz) * 0.22;
        ctx.save();
        ctx.translate(n.x, n.y);
        ctx.strokeStyle = n.color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(0, 8, n.radius * pulse, n.radius * 0.48 * pulse, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = n.color + '28';
        ctx.beginPath();
        ctx.arc(0, -10, 20 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        ctx.font = 'bold 26px "Orbitron", sans-serif';
        ctx.fillStyle = n.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(n.glyph, 0, -12 + Math.sin(this.animTime * n.pulseHz) * 4);
        ctx.restore();
      }
    }
  }

  /**
   * Evento Ultra Raro y 100% Oculto (sin cartel ni radar): Pasadizo Secreto por Muro Glitch (~1-2 de cada 50 runs).
   * Al caminar contra la grieta visual en el muro perimetral Este, atraviesas la pared como un glitch,
   * recorres un corredor oscuro fuera de límites ("caminas, caminas...") hasta una salita oculta donde
   * el Creador salta la cuerda y otorga 2 Power-Ups directos sin gastar nivel de XP.
   */
  class SecretPassageJumpRopeEvent {
    constructor(wallX, wallY) {
      this.wallX = wallX;
      this.wallY = wallY;
      this.corridorLen = 680;
      this.corridorHalfH = 54;
      this.roomCenterX = wallX + this.corridorLen + 120;
      this.roomCenterY = wallY;
      this.roomHalfW = 135;
      this.roomHalfH = 115;
      // Posición de encuentro del Dev Saltando la Cuerda dentro de la salita secreta
      this.x = this.roomCenterX + 26;
      this.y = this.roomCenterY;
      this.triggerRadius = 78;
      this.timer = 140.0;
      this.animTime = 0;
      this.isCompleted = false;
      this.isModalOpen = false;
    }

    isPlayerInsideCorridorOrRoom(player) {
      if (!player || this.isCompleted) return false;
      return player.x >= (this.wallX - 24) && Math.abs(player.y - this.wallY) <= (this.roomHalfH + 14);
    }

    handlePlayerWallClip(player, minX, maxX, minY, maxY) {
      if (!player || this.isCompleted) return false;
      const inSeamHeight = Math.abs(player.y - this.wallY) <= this.corridorHalfH;
      const inRoomHeight = Math.abs(player.y - this.wallY) <= this.roomHalfH;
      const enteringSeam = player.x >= (this.wallX - 26) && inSeamHeight;
      const alreadyOut = player.x > (this.wallX + 2) && inRoomHeight;
      if (!enteringSeam && !alreadyOut) return false;

      // Permitir atravesar el muro Este hacia el pasadizo glitch y moverse dentro del corredor o la salita
      const maxCorridorX = this.roomCenterX + this.roomHalfW - 22;
      player.x = Math.max(minX, Math.min(maxCorridorX, player.x));
      if (player.x >= this.wallX + this.corridorLen) {
        player.y = Math.max(this.wallY - this.roomHalfH + 18, Math.min(this.wallY + this.roomHalfH - 18, player.y));
      } else if (player.x > this.wallX) {
        player.y = Math.max(this.wallY - this.corridorHalfH + 16, Math.min(this.wallY + this.corridorHalfH - 16, player.y));
      } else {
        player.y = Math.max(minY, Math.min(maxY, player.y));
      }
      return true;
    }

    update(dt, player, state, manager) {
      if (this.isCompleted) return true;
      this.animTime += dt;
      const playerInside = this.isPlayerInsideCorridorOrRoom(player);
      if (!this.isModalOpen && !playerInside) {
        this.timer -= dt;
        if (this.timer <= 0) {
          this.isCompleted = true;
          return true;
        }
      }
      if (!player || this.isModalOpen) return false;
      const distToDev = Math.hypot(player.x - this.x, player.y - this.y);
      if (distToDev <= this.triggerRadius) {
        this.interact(player, state, manager);
      }
      return this.isCompleted;
    }

    interact(player, state, manager) {
      if (this.isCompleted || this.isModalOpen) return;
      this.isModalOpen = true;
      const done = () => {
        this.isModalOpen = false;
        this.isCompleted = true;
        if (player) {
          // Regresar al jugador a salvo dentro del borde Este tras cobrar los Power-Ups de la salita
          player.x = Math.min(player.x, this.wallX - 115);
          player.y = this.wallY;
          player.invulnerableTimer = Math.max(player.invulnerableTimer || 0, 2.2);
          if (state && state.camera) {
            state.camera.x = player.x;
            state.camera.y = player.y;
          }
        }
        if (manager) {
          manager.emitParticle(this.wallX - 90, this.wallY, '#ffea00', 24, 180, 4);
          if (manager.secretPassage === this) manager.secretPassage = null;
        }
      };
      if (state && typeof state.triggerSecretJumpRopePowerUp === 'function') {
        state.triggerSecretJumpRopePowerUp(manager, done);
      } else {
        if (player && player.heal) player.heal(999);
        done();
      }
    }

    _drawJumpRopeDevPlaceholder(ctx, t) {
      const customSpr = (window.GAME_SPRITE_CACHE && window.GAME_SPRITE_CACHE.secret_dev_jumprope)
        ? window.GAME_SPRITE_CACHE.secret_dev_jumprope : null;
      const cycle = (t * 2.2) % 1.0;
      const ropeAngle = cycle * Math.PI * 2;
      const ropeY = Math.sin(ropeAngle);
      const hopHeight = Math.max(0, Math.sin(Math.min(Math.PI, cycle * Math.PI * 1.15))) * 15;

      ctx.save();
      ctx.translate(this.x, this.y);

      const shScale = Math.max(0.55, 1 - hopHeight * 0.025);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 13 * shScale, 5 * shScale, 0, 0, Math.PI * 2);
      ctx.fill();

      const drawRope = (behind) => {
        if ((ropeY < 0) !== behind) return;
        const arcPeakY = ropeY * 26 - 8;
        ctx.strokeStyle = '#ffea00';
        ctx.lineWidth = 2.6;
        ctx.shadowBlur = 8;
        ctx.shadowColor = '#00f3ff';
        ctx.beginPath();
        ctx.moveTo(-14, -hopHeight - 2);
        ctx.quadraticCurveTo(0, arcPeakY, 14, -hopHeight - 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
      };
      const hasCustomSpr = !!(customSpr && customSpr.complete && customSpr.naturalWidth > 0);
      if (!hasCustomSpr) drawRope(true);

      if (hasCustomSpr) {
        const frame = Math.floor(cycle * 4) % 4;
        const cw = customSpr.naturalWidth / 4;
        const ch = customSpr.naturalHeight;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(customSpr, frame * cw, 0, cw, ch, -38, -64, 76, 76);
      } else {
        ctx.save();
        ctx.translate(0, -hopHeight);
        ctx.fillStyle = '#2f3542';
        ctx.fillRect(-7, 2, 5, hopHeight > 6 ? 7 : 10);
        ctx.fillRect(2, 2, 5, hopHeight > 6 ? 7 : 10);
        ctx.fillStyle = '#00f3ff';
        ctx.fillRect(-8, hopHeight > 6 ? 8 : 11, 6, 3);
        ctx.fillRect(2, hopHeight > 6 ? 8 : 11, 6, 3);
        ctx.fillStyle = '#6c5ce7';
        ctx.fillRect(-9, -12, 18, 15);
        ctx.strokeStyle = '#0f0c20';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(-9, -12, 18, 15);
        const handDy = Math.sin(ropeAngle) * 3;
        ctx.fillStyle = '#f8c291';
        ctx.fillRect(-15, -5 + handDy, 6, 4);
        ctx.fillRect(9, -5 + handDy, 6, 4);
        ctx.fillStyle = '#f8c291';
        ctx.fillRect(-6, -24, 12, 12);
        ctx.fillStyle = '#ffea00';
        ctx.fillRect(-7, -27, 14, 5);
        ctx.fillRect(-10, -24, 6, 2);
        ctx.fillStyle = '#14141e';
        ctx.fillRect(-5, -20, 4, 3);
        ctx.fillRect(1, -20, 4, 3);
        ctx.restore();
      }

      if (!hasCustomSpr) drawRope(false);
      ctx.font = 'bold 10px "Orbitron", sans-serif';
      ctx.fillStyle = '#ffea00';
      ctx.textAlign = 'center';
      ctx.fillText('🪢 ???', 0, 28);
      ctx.restore();
    }

    drawFloor(ctx, camera) {
      if (this.isCompleted) return;
      const t = this.animTime;

      // 1. Sutil anomalía glitch en el muro (SIN letrero ni flecha; solo rayas que titilan en la pared)
      if (!camera || typeof camera.isInView !== 'function' || camera.isInView(this.wallX, this.wallY, 180)) {
        ctx.save();
        for (let s = 0; s < 5; s++) {
          const jitter = Math.sin(t * 17 + s * 2.1) * 4;
          const sy = this.wallY - 36 + s * 16;
          ctx.fillStyle = (s % 2 === 0) ? 'rgba(0, 243, 255, 0.42)' : 'rgba(255, 42, 133, 0.42)';
          ctx.fillRect(this.wallX - 6 + jitter, sy, 22, 3);
        }
        ctx.restore();
      }

      // 2. Corredor oscuro fuera de límites y Salita Secreta pequeña al final
      const roomMinX = this.roomCenterX - this.roomHalfW;
      if (!camera || typeof camera.isInView !== 'function' || camera.isInView(this.wallX + this.corridorLen * 0.5, this.wallY, 960)) {
        ctx.save();
        // Corredor largo oscuro con efecto glitch pixelado
        ctx.fillStyle = '#07040f';
        ctx.fillRect(this.wallX, this.wallY - this.corridorHalfH, this.corridorLen, this.corridorHalfH * 2);
        ctx.strokeStyle = '#3c1e70';
        ctx.lineWidth = 3;
        ctx.strokeRect(this.wallX, this.wallY - this.corridorHalfH, this.corridorLen, this.corridorHalfH * 2);
        for (let gx = 40; gx < this.corridorLen - 20; gx += 72) {
          const flick = Math.sin(t * 9 + gx) * 6;
          ctx.fillStyle = 'rgba(0, 243, 255, 0.14)';
          ctx.fillRect(this.wallX + gx + flick, this.wallY - this.corridorHalfH + 10, 18, 4);
          ctx.fillStyle = 'rgba(255, 42, 133, 0.14)';
          ctx.fillRect(this.wallX + gx - flick, this.wallY + this.corridorHalfH - 14, 18, 4);
        }

        // Salita secreta acogedora al final del corredor
        const rx = roomMinX;
        const ry = this.roomCenterY - this.roomHalfH;
        const rw = this.roomHalfW * 2;
        const rh = this.roomHalfH * 2;
        ctx.fillStyle = '#150d2b';
        ctx.fillRect(rx, ry, rw, rh);
        ctx.strokeStyle = '#ffea00';
        ctx.lineWidth = 3;
        ctx.strokeRect(rx, ry, rw, rh);

        // Baldosas sutiles dentro de la salita
        ctx.strokeStyle = 'rgba(255, 234, 0, 0.08)';
        ctx.lineWidth = 1;
        for (let tx = rx + 32; tx < rx + rw; tx += 32) {
          ctx.beginPath(); ctx.moveTo(tx, ry); ctx.lineTo(tx, ry + rh); ctx.stroke();
        }
        for (let ty = ry + 32; ty < ry + rh; ty += 32) {
          ctx.beginPath(); ctx.moveTo(rx, ty); ctx.lineTo(rx + rw, ty); ctx.stroke();
        }
        ctx.restore();
      }
    }

    draw(ctx, camera, drawFloorAlso = true) {
      if (this.isCompleted) return;
      if (drawFloorAlso) this.drawFloor(ctx, camera);

      // 3. Personaje saltando la cuerda dentro de la salita (encima del piso)
      this._drawJumpRopeDevPlaceholder(ctx, this.animTime);
    }
  }

  // Instancia global única
  const instance = new ArenaEventsManager();
  instance.CombatPuzzleEvent = CombatPuzzleEvent;
  instance.EnduranceTotemEvent = EnduranceTotemEvent;
  instance.NpcMissionEvent = NpcMissionEvent;
  instance.RubenLaZonaEvent = RubenLaZonaEvent;
  instance.SignalAnomalyEvent = SignalAnomalyEvent;
  instance.SecretPassageJumpRopeEvent = SecretPassageJumpRopeEvent;
  window.ArenaEvents = instance;

})(window);
