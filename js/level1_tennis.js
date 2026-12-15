/**
 * NIVEL 1 (PROTOTIPO): TENIS CÓSMICO — 5 POKKEFRIENDS VS EL AS DEL SILENCIO
 * Cancha estratosférica en el Planeta Corazón #1 con entrada portal de Nave Rostremkran,
 * control táctico con cambio instantáneo de los 5 protagonistas, habilidades únicas de tiro,
 * definitiva grupal e IA rival difícil multifase.
 */
(function () {
  const HERO_ROSTER = [
    {
      id: 'poke',
      label: 'POKE',
      slotKey: '1',
      color: '#ff2a85',
      speed: 365,
      reach: 62,
      zoneX: 0,
      zoneY: 96,
      powerName: 'Pokkemirada Curva',
      powerDesc: 'Efecto curva + desorienta al rival',
      guardDmg: 24,
      shotSpeedMult: 1.08,
      curveBias: 1.25
    },
    {
      id: 'cesar',
      label: 'CÉSAR',
      slotKey: '2',
      color: '#ff7f50',
      speed: 350,
      reach: 60,
      zoneX: -195,
      zoneY: 138,
      powerName: 'Riff Hipersónico',
      powerDesc: 'Recta veloz · 2x daño a Guardia',
      guardDmg: 42,
      shotSpeedMult: 1.32,
      curveBias: 0.15
    },
    {
      id: 'fran',
      label: 'FRAN',
      slotKey: '3',
      color: '#9b5de5',
      speed: 382,
      reach: 60,
      zoneX: 195,
      zoneY: 138,
      powerName: 'Crono-Globo',
      powerDesc: 'Teledirigido · Ralentiza al rival',
      guardDmg: 22,
      shotSpeedMult: 0.96,
      curveBias: 0.55
    },
    {
      id: 'randy',
      label: 'RANDY',
      slotKey: '4',
      color: '#2ed573',
      speed: 368,
      reach: 60,
      zoneX: -275,
      zoneY: 225,
      powerName: 'Acorde Rebote',
      powerDesc: 'Ángulo extremo con doble pared',
      guardDmg: 26,
      shotSpeedMult: 1.15,
      curveBias: 0.35
    },
    {
      id: 'brock',
      label: 'BROOK',
      slotKey: '5',
      color: '#00d2d3',
      speed: 335,
      reach: 86,
      zoneX: 0,
      zoneY: 248,
      powerName: 'Tsunami Líbero',
      powerDesc: 'Radio gigante + empuje de ola',
      guardDmg: 30,
      shotSpeedMult: 1.04,
      curveBias: 0.20
    }
  ];

  // Coordenadas virtuales de la cancha (centradas en 0,0 dentro de vista 1080x660)
  const COURT = {
    halfW: 360,
    halfH: 278,
    netY: 0,
    playerMinY: 28,
    playerMaxY: 268,
    bossMinY: -265,
    bossMaxY: -32
  };

  class Level1CosmicTennis {
    constructor(game) {
      this.game = game;
      this.active = false;
      this.phase = 'INTRO_PORTAL'; // INTRO_PORTAL | SERVE_WAIT | RALLY | POINT_FREEZE | MATCH_END
      this.elapsed = 0;
      this.introTimer = 0;
      this.introDuration = 2.65;
      this.serveTimer = 0;
      this.freezeTimer = 0;
      this.slowMoTimer = 0;

      this.playerPts = 0;
      this.bossPts = 0;
      this.targetPts = 5;
      this.hardCapPts = 7;
      this.rallyCount = 0;
      this.maxRally = 0;
      this.teamUltCharge = 0; // 0..100
      this.furyAudioTriggered = false;
      this.prevKeys = {};
      this.serverSide = 'PLAYER';
      this.lastPointBanner = null;

      this.heroes = [];
      this.activeIdx = 0;
      this.boss = null;
      this.ball = null;
      this.decoys = [];
      this.hazards = [];
      this.vfxBursts = [];
      this.banners = [];
      this.stars = [];
      this.clouds = [];
      this._initBackdrop();
    }

    _initBackdrop() {
      this.stars = [];
      for (let i = 0; i < 65; i++) {
        this.stars.push({
          x: (Math.sin(i * 91.7) * 0.5 + 0.5),
          y: (Math.cos(i * 47.3) * 0.5 + 0.5),
          size: (i % 3 === 0) ? 2.4 : 1.3,
          speed: 0.015 + (i % 5) * 0.008,
          phase: i * 0.7
        });
      }
      this.clouds = [];
      for (let i = 0; i < 14; i++) {
        this.clouds.push({
          x: ((i * 193) % 1400) - 700,
          y: -340 + ((i * 97) % 680),
          w: 140 + (i % 4) * 55,
          h: 34 + (i % 3) * 14,
          speed: 22 + (i % 4) * 10,
          alpha: 0.06 + (i % 3) * 0.03
        });
      }
    }

    start() {
      this.active = true;
      this.elapsed = 0;
      this.phase = 'INTRO_PORTAL';
      this.introTimer = 0;
      this.serveTimer = 0.85;
      this.freezeTimer = 0;
      this.slowMoTimer = 0;

      this.playerPts = 0;
      this.bossPts = 0;
      this.rallyCount = 0;
      this.maxRally = 0;
      this.teamUltCharge = 25;
      this.furyAudioTriggered = false;
      this.serverSide = 'PLAYER';
      if (this.game && this.game.input && this.game.input.keys) {
        this.game.input.keys = {};
      }
      this.prevKeys = {};
      this.decoys = [];
      this.hazards = [];
      this.vfxBursts = [];
      this.banners = [];

      // Posicionar los 5 Pokkefriends en formación estelar (todos Fase 3)
      this.heroes = HERO_ROSTER.map((cfg, i) => ({
        idx: i,
        id: cfg.id,
        label: cfg.label,
        slotKey: cfg.slotKey,
        color: cfg.color,
        baseSpeed: cfg.speed,
        reach: cfg.reach,
        zoneX: cfg.zoneX,
        zoneY: cfg.zoneY,
        powerName: cfg.powerName,
        guardDmg: cfg.guardDmg,
        shotSpeedMult: cfg.shotSpeedMult,
        curveBias: cfg.curveBias,
        x: cfg.zoneX,
        y: cfg.zoneY,
        vx: 0,
        vy: 0,
        facingDirection: 'up',
        facingRight: true,
        walkCycle: 0,
        isMoving: false,
        attackTimer: 0,
        hurtTimer: 0,
        swingCooldown: 0,
        chargeHold: 0,
        dashTimer: 0,
        dashCooldown: 0,
        dashVx: 0,
        dashVy: 0,
        stunTimer: 0
      }));
      this.activeIdx = 0; // Poke arranca como líder

      this.boss = {
        name: 'AS DEL SILENCIO ESTELAR',
        x: 0,
        y: -195,
        vx: 0,
        vy: 0,
        baseSpeed: 415,
        guard: 100,
        maxGuard: 100,
        guardBreakTimer: 0,
        dashTimer: 0,
        dashCooldown: 1.6,
        dashVx: 0,
        attackTimer: 0,
        stunTimer: 0,
        hazardTimer: 3.4,
        hitAnim: 0,
        dir: 'down'
      };

      this._resetBallForServe('PLAYER');

      if (typeof window !== 'undefined') window._pokkeShipCutsceneActive = false;
      if (this.game && this.game.ui && this.game.ui.hudElement) {
        this.game.ui.hudElement.classList.add('hidden');
      }
      if (this.game && this.game.audio) {
        try {
          this.game.audio.stopMusic();
          this.game.audio.playAlbumTrack('02_miami_gba');
        } catch (e) {}
      }
    }

    stop() {
      this.active = false;
      this.decoys = [];
      this.hazards = [];
      this.vfxBursts = [];
      this.prevKeys = {};
      if (this._vocalAudio) {
        try { this._vocalAudio.pause(); this._vocalAudio.currentTime = 0; } catch (e) {}
        this._vocalAudio = null;
      }
    }

    _resetBallForServe(side) {
      this.serverSide = side;
      this.rallyCount = 0;
      this.decoys = [];
      const h = this.heroes[this.activeIdx] || this.heroes[0];
      if (side === 'PLAYER' && h) {
        this.ball = {
          x: h.x,
          y: h.y - 26,
          z: 34,
          vx: 0,
          vy: 0,
          vz: 0,
          spinX: 0,
          speed: 440,
          isHeldForServe: true,
          lastHitter: 'PLAYER',
          powerTag: null,
          color: '#00f3ff',
          trail: []
        };
      } else {
        this.ball = {
          x: this.boss.x,
          y: this.boss.y + 32,
          z: 38,
          vx: 0,
          vy: 0,
          vz: 0,
          spinX: 0,
          speed: 480,
          isHeldForServe: true,
          lastHitter: 'BOSS',
          powerTag: null,
          color: '#ff3838',
          trail: []
        };
      }
    }

    _justPressed(keys, code) {
      return !!(keys[code] && !this.prevKeys[code]);
    }

    _syncPrevKeys(keys) {
      const next = {};
      if (keys) {
        for (const k in keys) {
          if (keys[k]) next[k] = true;
        }
      }
      this.prevKeys = next;
    }

    _addBanner(text, color = '#ffea00', dur = 1.65) {
      this.banners.push({ text, color, timer: dur, maxTimer: dur });
      if (this.banners.length > 3) this.banners.shift();
    }

    _spawnBurst(x, y, color, count = 12, speed = 170) {
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + Math.random() * 0.35;
        const s = speed * (0.45 + Math.random() * 0.75);
        this.vfxBursts.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          life: 0.42 + Math.random() * 0.25,
          maxLife: 0.65,
          r: 2.5 + Math.random() * 2.5,
          color
        });
      }
    }

    _playSfx(fnName, arg) {
      if (!this.game || !this.game.audio) return;
      const fn = this.game.audio[fnName];
      if (typeof fn === 'function') {
        try { fn.call(this.game.audio, arg); } catch (e) {}
      }
    }

    switchLeader(nextIdx, fxText = null) {
      if (nextIdx < 0 || nextIdx >= this.heroes.length || nextIdx === this.activeIdx) return false;
      const h = this.heroes[nextIdx];
      if (!h) return false;
      this.activeIdx = nextIdx;
      this._spawnBurst(h.x, h.y, h.color, 10, 120);
      this._playSfx('playGemPickup', 1.1 + nextIdx * 0.12);
      if (fxText) this._addBanner(fxText, h.color, 0.9);
      return true;
    }

    switchToNearestToBall() {
      if (!this.ball || !this.heroes.length) return false;
      const tx = this.ball.x + (this.ball.vy > 0 ? this.ball.vx * 0.22 : 0);
      const ty = Math.max(COURT.playerMinY, Math.min(COURT.playerMaxY, this.ball.y + (this.ball.vy > 0 ? this.ball.vy * 0.22 : 0)));
      let bestIdx = -1;
      let bestDist = Infinity;
      for (let i = 0; i < this.heroes.length; i++) {
        if (i === this.activeIdx) continue;
        const h = this.heroes[i];
        const penalty = (h.stunTimer > 0) ? 240 : 0;
        const d = Math.hypot(h.x - tx, h.y - ty) + penalty;
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      if (bestIdx >= 0) {
        return this.switchLeader(bestIdx, `⚡ RELEVO: ${this.heroes[bestIdx].label}`);
      }
      return false;
    }

    update(dt) {
      if (!this.active) return;
      const keys = (this.game && this.game.input && this.game.input.keys) ? this.game.input.keys : {};
      // Consumir banderas de InputManager para no acumular disparos
      if (this.game && this.game.input) {
        this.game.input.ultimateTriggered = false;
        this.game.input.dashTriggered = false;
      }

      const effDt = (this.slowMoTimer > 0) ? dt * 0.62 : dt;
      if (this.slowMoTimer > 0) this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
      this.elapsed += dt;

      // Actualizar nubes de fondo y partículas visuales
      for (const cl of this.clouds) {
        cl.x += cl.speed * dt;
        if (cl.x > 760) cl.x = -760 - cl.w;
      }
      for (let i = this.vfxBursts.length - 1; i >= 0; i--) {
        const p = this.vfxBursts[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) this.vfxBursts.splice(i, 1);
      }
      for (let i = this.banners.length - 1; i >= 0; i--) {
        this.banners[i].timer -= dt;
        if (this.banners[i].timer <= 0) this.banners.splice(i, 1);
      }

      // 1. Entrada Épica Portal Estratosférico con la Nave Rostremkran
      if (this.phase === 'INTRO_PORTAL') {
        this.introTimer += dt;
        if (this.introTimer >= 0.45 && (this._justPressed(keys, 'Space') || this._justPressed(keys, 'Enter'))) {
          this.introTimer = this.introDuration;
        }
        if (this.introTimer >= this.introDuration) {
          this.phase = 'SERVE_WAIT';
          this.serveTimer = 0.70;
          this._addBanner('⚡ 5 POKKEFRIENDS VS EL AS DEL SILENCIO · [ESPACIO] SACAR', '#00f3ff', 2.2);
          this._playSfx('playAnimeCutInSound');
        }
        this._syncPrevKeys(keys);
        return;
      }

      // 2. Pausa breve tras punto
      if (this.phase === 'POINT_FREEZE') {
        this.freezeTimer -= dt;
        if (this.freezeTimer <= 0) {
          if (this._checkMatchEnd()) {
            this._syncPrevKeys(keys);
            return;
          }
          this.phase = 'SERVE_WAIT';
          this.serveTimer = (this.serverSide === 'BOSS') ? 0.90 : 0.45;
          this._resetBallForServe(this.serverSide);
        }
        this._syncPrevKeys(keys);
        return;
      }

      if (this.phase === 'MATCH_END') {
        this._syncPrevKeys(keys);
        return;
      }

      // 3. Procesar cambios entre los 5 Pokkefriends [1..5] o [Q / Tab]
      for (let i = 0; i < 5; i++) {
        if (this._justPressed(keys, 'Digit' + (i + 1)) || this._justPressed(keys, 'Numpad' + (i + 1))) {
          this.switchLeader(i);
        }
      }
      if (this._justPressed(keys, 'KeyQ') || this._justPressed(keys, 'Tab')) {
        this.switchToNearestToBall();
      }

      // 4. Actualizar Héroes (Líder Activo + 4 IA de Formación)
      this._updateHeroes(effDt, keys);

      // 5. Esperando Saque
      if (this.phase === 'SERVE_WAIT') {
        this.serveTimer -= dt;
        const leader = this.heroes[this.activeIdx];
        if (this.serverSide === 'PLAYER' && leader) {
          this.ball.x = leader.x;
          this.ball.y = leader.y - 24;
          if (this.serveTimer <= 0 && (this._justPressed(keys, 'Space') || this._justPressed(keys, 'KeyJ') || this._justPressed(keys, 'Enter'))) {
            this._launchPlayerServe(leader, keys);
          }
        } else {
          this.ball.x = this.boss.x;
          this.ball.y = this.boss.y + 30;
          if (this.serveTimer <= 0) {
            this._launchBossServe();
          }
        }
        this._updateBoss(effDt);
        this._syncPrevKeys(keys);
        return;
      }

      // 6. RALLY EN VIVO: Física de bola, colisiones, señuelos, trampas y Boss AI
      this._updateBoss(effDt);
      this._updateHazards(effDt);
      this._updateDecoys(effDt);
      this._updateBallAndCollisions(effDt, keys);

      this._syncPrevKeys(keys);
    }

    _updateHeroes(dt, keys) {
      const leader = this.heroes[this.activeIdx];
      const aimX = ((keys['KeyD'] || keys['ArrowRight']) ? 1 : 0) - ((keys['KeyA'] || keys['ArrowLeft']) ? 1 : 0);
      const aimY = ((keys['KeyS'] || keys['ArrowDown']) ? 1 : 0) - ((keys['KeyW'] || keys['ArrowUp']) ? 1 : 0);

      for (let i = 0; i < this.heroes.length; i++) {
        const h = this.heroes[i];
        if (h.attackTimer > 0) h.attackTimer = Math.max(0, h.attackTimer - dt);
        if (h.hurtTimer > 0) h.hurtTimer = Math.max(0, h.hurtTimer - dt);
        if (h.swingCooldown > 0) h.swingCooldown = Math.max(0, h.swingCooldown - dt);
        if (h.dashCooldown > 0) h.dashCooldown = Math.max(0, h.dashCooldown - dt);
        if (h.stunTimer > 0) {
          h.stunTimer = Math.max(0, h.stunTimer - dt);
          h.isMoving = false;
          continue;
        }

        if (i === this.activeIdx) {
          // Dash del líder [Shift]
          if ((this._justPressed(keys, 'ShiftLeft') || this._justPressed(keys, 'ShiftRight')) && h.dashCooldown <= 0) {
            let dx = aimX, dy = aimY;
            const len = Math.hypot(dx, dy);
            if (len < 0.1) {
              // Dash automático hacia el centro de la bola
              dx = this.ball ? Math.sign(this.ball.x - h.x) : 0;
              dy = 0;
            } else {
              dx /= len; dy /= len;
            }
            h.dashTimer = 0.16;
            h.dashCooldown = 1.15;
            h.dashVx = dx * 860;
            h.dashVy = dy * 860;
            this._spawnBurst(h.x, h.y, '#00f3ff', 10, 140);
            this._playSfx('playDash');
          }

          if (h.dashTimer > 0) {
            h.dashTimer -= dt;
            h.vx = h.dashVx;
            h.vy = h.dashVy;
          } else {
            const mLen = Math.hypot(aimX, aimY) || 1;
            const mx = (aimX !== 0 || aimY !== 0) ? aimX / mLen : 0;
            const my = (aimX !== 0 || aimY !== 0) ? aimY / mLen : 0;
            h.vx = mx * h.baseSpeed;
            h.vy = my * h.baseSpeed;
          }

          // Carga manual o activación de Definitiva Grupal
          if (keys['Space'] || keys['KeyJ']) {
            h.chargeHold = Math.min(0.65, h.chargeHold + dt);
          } else if (h.chargeHold > 0) {
            h.chargeHold = 0;
          }
          if ((this._justPressed(keys, 'KeyF') || this._justPressed(keys, 'KeyX')) && this.teamUltCharge >= 100 && this.phase === 'RALLY') {
            this._activateTeamUltimate(h);
          }
        } else {
          // IA Cooperativa de los otros 4 Pokkefriends: cubren zonas tácticas y asisten sin robar todo
          let targetX = h.zoneX;
          let targetY = h.zoneY;
          if (this.ball && this.phase === 'RALLY') {
            // Reacción suave hacia el sector donde viene la pelota, sin invadir al líder
            const bBiasX = Math.max(-95, Math.min(95, (this.ball.x - h.zoneX) * 0.34));
            targetX = h.zoneX + bBiasX;
            if (h.id === 'brock') {
              targetX = this.ball.x * 0.42; // Brook líbero patrulla fondo
              targetY = 248;
            }
          }
          // Evitar chocar con zonas rojas activas
          for (const hz of this.hazards) {
            const dh = Math.hypot(h.x - hz.x, h.y - hz.y);
            if (dh < hz.radius + 36) {
              targetX += (h.x >= hz.x ? 1 : -1) * 78;
            }
          }
          const dx = targetX - h.x;
          const dy = targetY - h.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 8) {
            const sp = h.baseSpeed * 0.62;
            h.vx = (dx / dist) * sp;
            h.vy = (dy / dist) * sp;
          } else {
            h.vx = 0; h.vy = 0;
          }
        }

        h.x = Math.max(-COURT.halfW + 18, Math.min(COURT.halfW - 18, h.x + h.vx * dt));
        h.y = Math.max(COURT.playerMinY, Math.min(COURT.playerMaxY, h.y + h.vy * dt));
        h.isMoving = Math.hypot(h.vx, h.vy) > 18;
        if (h.isMoving) h.walkCycle += dt * 11;
        h.facingDirection = (Math.abs(h.vx) > Math.abs(h.vy) * 1.4) ? (h.vx > 0 ? 'right' : 'left') : 'up';
        h.facingRight = h.vx >= -5;
      }
    }

    _launchPlayerServe(leader, keys) {
      const aimX = ((keys['KeyD'] || keys['ArrowRight']) ? 1 : 0) - ((keys['KeyA'] || keys['ArrowLeft']) ? 1 : 0);
      this.phase = 'RALLY';
      leader.attackTimer = 0.24;
      leader.swingCooldown = 0.24;
      this.ball.isHeldForServe = false;
      this.ball.x = leader.x;
      this.ball.y = leader.y - 20;
      this.ball.z = 24;
      this.ball.vz = 155;
      const vxTarget = (aimX !== 0) ? aimX * 220 : (-Math.sign(this.boss.x || 1) * 145);
      const sp = 530 * leader.shotSpeedMult;
      const len = Math.hypot(vxTarget, -520);
      this.ball.vx = (vxTarget / len) * sp;
      this.ball.vy = (-520 / len) * sp;
      this.ball.spinX = aimX * 95;
      this.ball.lastHitter = 'PLAYER';
      this.ball.color = leader.color;
      this.ball.powerTag = leader.powerName;
      this.rallyCount = 1;
      this._spawnBurst(this.ball.x, this.ball.y, leader.color, 12, 160);
      this._playSfx('playDash');
    }

    _launchBossServe() {
      this.phase = 'RALLY';
      const furious = (this.bossPts >= 3 || this.playerPts >= 3);
      const sp = furious ? 620 : 540;
      const targetX = (Math.random() < 0.5 ? -1 : 1) * (150 + Math.random() * 145);
      const dx = targetX - this.boss.x;
      const dy = 215 - this.boss.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      this.ball.isHeldForServe = false;
      this.ball.x = this.boss.x;
      this.ball.y = this.boss.y + 24;
      this.ball.z = 36;
      this.ball.vz = 110;
      this.ball.vx = (dx / len) * sp;
      this.ball.vy = (dy / len) * sp;
      this.ball.spinX = (targetX > 0 ? -1 : 1) * (furious ? 150 : 80);
      this.ball.lastHitter = 'BOSS';
      this.ball.color = '#ff3838';
      this.rallyCount = 1;
      this.boss.attackTimer = 0.28;
      this._spawnBurst(this.boss.x, this.boss.y + 24, '#ff3838', 14, 180);
      this._playSfx('playAnimeCutInSound');
    }

    _activateTeamUltimate(leader) {
      this.teamUltCharge = 0;
      this.slowMoTimer = 0.35;
      this._addBanner('★ ¡FORMACIÓN ESTRELLA ROSTREMKRAN! ★', '#ffd32a', 2.0);
      for (const h of this.heroes) {
        h.attackTimer = 0.45;
        this._spawnBurst(h.x, h.y, h.color, 12, 165);
      }
      if (this.ball) {
        this.ball.x = leader.x;
        this.ball.y = Math.min(leader.y - 18, 220);
        const cornerX = (this.boss.x >= 0) ? -COURT.halfW + 34 : COURT.halfW - 34;
        const dx = cornerX - this.ball.x;
        const dy = -295 - this.ball.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        const sp = 860;
        this.ball.vx = (dx / len) * sp;
        this.ball.vy = (dy / len) * sp;
        this.ball.z = 28;
        this.ball.vz = 95;
        this.ball.spinX = -Math.sign(dx) * 190;
        this.ball.lastHitter = 'PLAYER';
        this.ball.color = '#ffea00';
        this.ball.powerTag = 'ESTRELLA ROSTREMKRAN';
        this.boss.guard = Math.max(0, this.boss.guard - 65);
        if (this.boss.guard <= 0 && this.boss.guardBreakTimer <= 0) {
          this.boss.guardBreakTimer = 2.6;
          this._addBanner('💥 ¡GUARDIA DEL RIVAL DESTROZADA!', '#ff9f43', 1.6);
        }
      }
      if (this.game && this.game.camera && this.game.camera.shake) {
        this.game.camera.shake(12, 0.38);
      }
      this._playSfx('playAnimeCutInSound');
    }

    _updateBoss(dt) {
      const b = this.boss;
      if (b.attackTimer > 0) b.attackTimer = Math.max(0, b.attackTimer - dt);
      if (b.hitAnim > 0) b.hitAnim = Math.max(0, b.hitAnim - dt);
      if (b.stunTimer > 0) b.stunTimer = Math.max(0, b.stunTimer - dt);
      if (b.dashCooldown > 0) b.dashCooldown = Math.max(0, b.dashCooldown - dt);
      if (b.guardBreakTimer > 0) {
        b.guardBreakTimer = Math.max(0, b.guardBreakTimer - dt);
        if (b.guardBreakTimer <= 0) b.guard = b.maxGuard;
      }

      const furious = (this.bossPts >= 3 || this.playerPts >= 3);
      if (furious && !this.furyAudioTriggered) {
        this.furyAudioTriggered = true;
        this._addBanner('🔥 FASE II · ¡AS DEL SILENCIO DESATADO!', '#ff3838', 2.2);
        this._switchToFuryVocalMusic();
      }

      // Telemetría de zonas eléctricas en la cancha de los 5 Pokkefriends durante rally
      if (this.phase === 'RALLY') {
        b.hazardTimer -= dt;
        if (b.hazardTimer <= 0) {
          b.hazardTimer = furious ? 3.1 : 4.2;
          const targetH = this.heroes[Math.floor(Math.random() * this.heroes.length)] || this.heroes[0];
          const count = furious ? 2 : 1;
          for (let k = 0; k < count; k++) {
            const hx = k === 0 ? targetH.x : (Math.random() * 2 - 1) * (COURT.halfW - 60);
            const hy = k === 0 ? targetH.y : (75 + Math.random() * 170);
            this.hazards.push({
              x: Math.max(-COURT.halfW + 48, Math.min(COURT.halfW - 48, hx)),
              y: Math.max(COURT.playerMinY + 25, Math.min(COURT.playerMaxY - 15, hy)),
              radius: 56,
              fuse: 1.15,
              maxFuse: 1.15,
              detonated: false
            });
          }
        }
      }

      if (b.stunTimer > 0) {
        b.vx = 0; b.vy = 0;
        return;
      }

      // Predicción de trayectoria de pelota hacia mitad superior
      let targetX = 0;
      let targetY = -175;
      if (this.phase === 'RALLY' && this.ball) {
        if (this.ball.vy < 0) {
          const timeToBoss = Math.max(0.05, Math.min(0.85, (b.y - this.ball.y) / this.ball.vy));
          targetX = this.ball.x + this.ball.vx * timeToBoss * 0.92;
          targetX = Math.max(-COURT.halfW + 30, Math.min(COURT.halfW - 30, targetX));
          targetY = Math.max(COURT.bossMinY, Math.min(COURT.bossMaxY, -168 - (this.ball.speed > 700 ? 45 : 0)));
          // Dash relámpago del Boss si la bola está lejos y tiene guardia activa
          if (Math.abs(targetX - b.x) > 135 && b.dashCooldown <= 0 && b.guardBreakTimer <= 0 && Math.abs(this.ball.y - b.y) < 170) {
            b.dashTimer = 0.14;
            b.dashCooldown = furious ? 1.8 : 2.5;
            b.dashVx = Math.sign(targetX - b.x) * (furious ? 920 : 780);
            this._spawnBurst(b.x, b.y, '#ff3838', 10, 140);
          }
        } else {
          // Recentrarse levemente mientras baja la bola
          targetX = this.ball.x * 0.25;
          targetY = -182;
        }
      }

      if (b.dashTimer > 0) {
        b.dashTimer -= dt;
        b.x += b.dashVx * dt;
      } else {
        const maxSp = (furious ? b.baseSpeed * 1.16 : b.baseSpeed) * (b.guardBreakTimer > 0 ? 0.52 : 1.0);
        const dx = targetX - b.x;
        const dy = targetY - b.y;
        const d = Math.hypot(dx, dy);
        if (d > 6) {
          b.vx = (dx / d) * Math.min(maxSp, d / Math.max(0.016, dt));
          b.vy = (dy / d) * Math.min(maxSp * 0.75, d / Math.max(0.016, dt));
          b.x += b.vx * dt;
          b.y += b.vy * dt;
        } else {
          b.vx = 0; b.vy = 0;
        }
      }
      b.x = Math.max(-COURT.halfW + 24, Math.min(COURT.halfW - 24, b.x));
      b.y = Math.max(COURT.bossMinY, Math.min(COURT.bossMaxY, b.y));
    }

    _updateHazards(dt) {
      for (let i = this.hazards.length - 1; i >= 0; i--) {
        const hz = this.hazards[i];
        hz.fuse -= dt;
        if (hz.fuse <= 0 && !hz.detonated) {
          hz.detonated = true;
          this._spawnBurst(hz.x, hz.y, '#ff3838', 14, 185);
          this._playSfx('playPlayerDamage');
          for (const h of this.heroes) {
            if (h.dashTimer <= 0 && Math.hypot(h.x - hz.x, h.y - hz.y) <= hz.radius + 10) {
              h.stunTimer = 0.85;
              h.hurtTimer = 0.5;
              this._addBanner(`⚡ ¡${h.label} ATURDIDO! CAMBIÁ CON [Q]`, '#ff4757', 1.2);
            }
          }
          this.hazards.splice(i, 1);
        }
      }
    }

    _updateDecoys(dt) {
      for (let i = this.decoys.length - 1; i >= 0; i--) {
        const dc = this.decoys[i];
        dc.x += dc.vx * dt;
        dc.y += dc.vy * dt;
        dc.life -= dt;
        if (dc.x < -COURT.halfW + 10 || dc.x > COURT.halfW - 10) dc.vx *= -1;
        if (dc.life <= 0 || dc.y > COURT.halfH + 20) {
          this.decoys.splice(i, 1);
        }
      }
    }

    _updateBallAndCollisions(dt, keys) {
      const b = this.ball;
      if (!b || b.isHeldForServe) return;

      b.trail.push({ x: b.x, y: b.y, z: b.z });
      if (b.trail.length > 10) b.trail.shift();

      // Física vertical + curva Magnus lateral
      b.vx += (b.spinX || 0) * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vz -= 520 * dt;
      b.z += b.vz * dt;
      if (b.z <= 0) {
        b.z = 0;
        b.vz = Math.max(135, Math.abs(b.vz) * 0.68);
        this._spawnBurst(b.x, b.y, b.color, 5, 85);
      }

      // Rebotes laterales dentro de la cancha cósmica
      if (b.x <= -COURT.halfW + 12) {
        b.x = -COURT.halfW + 12;
        b.vx = Math.abs(b.vx) * (b.powerTag === 'Acorde Rebote' ? 1.08 : 0.96);
        b.spinX *= -0.6;
        this._spawnBurst(b.x, b.y, '#00f3ff', 6, 110);
      } else if (b.x >= COURT.halfW - 12) {
        b.x = COURT.halfW - 12;
        b.vx = -Math.abs(b.vx) * (b.powerTag === 'Acorde Rebote' ? 1.08 : 0.96);
        b.spinX *= -0.6;
        this._spawnBurst(b.x, b.y, '#00f3ff', 6, 110);
      }

      // Chequear gol / punto si cruza líneas de fondo
      if (b.y < -COURT.halfH - 18) {
        this._scorePoint('PLAYER');
        return;
      }
      if (b.y > COURT.halfH + 18) {
        this._scorePoint('BOSS');
        return;
      }

      // Colisión lado JUGADOR (cuando la pelota baja vy > 0)
      if (b.vy > 0 && b.y >= COURT.netY + 8) {
        const leader = this.heroes[this.activeIdx];
        const manualSwing = !!(this._justPressed(keys, 'Space') || this._justPressed(keys, 'KeyJ') || this._justPressed(keys, 'KeyE'));
        const passMode = !!this._justPressed(keys, 'KeyE');
        const aimX = ((keys['KeyD'] || keys['ArrowRight']) ? 1 : 0) - ((keys['KeyA'] || keys['ArrowLeft']) ? 1 : 0);

        // 1) Chequear Líder Activo primero (ventana generosa si presiona golpe, o auto-bloqueo cuerpo a cuerpo)
        if (leader && leader.stunTimer <= 0 && leader.swingCooldown <= 0) {
          const distL = Math.hypot(b.x - leader.x, b.y - leader.y);
          const swingReach = manualSwing ? (leader.reach + 36) : (leader.reach * 0.62);
          if (distL <= swingReach) {
            if (passMode) {
              this._executeTeamPass(leader);
            } else {
              const perfectTiming = manualSwing || (distL <= leader.reach * 0.65);
              this._executePlayerHit(leader, aimX, perfectTiming);
            }
            return;
          }
        }

        // 2) Compañeros IA cubriendo espalda si el balón toca su radio corto
        for (let i = 0; i < this.heroes.length; i++) {
          if (i === this.activeIdx) continue;
          const mate = this.heroes[i];
          if (mate.stunTimer > 0 || mate.swingCooldown > 0) continue;
          const distM = Math.hypot(b.x - mate.x, b.y - mate.y);
          if (distM <= mate.reach * 0.72) {
            // Devolución básica defensiva de compañero (más lenta, el Boss puede castigar si no rotás!)
            this._executeMateAssistHit(mate);
            return;
          }
        }
      }

      // Colisión lado BOSS (cuando la pelota sube vy < 0)
      if (b.vy < 0 && b.y <= COURT.netY - 8) {
        const dBoss = Math.hypot(b.x - this.boss.x, b.y - this.boss.y);
        const bossReach = (this.boss.guardBreakTimer > 0) ? 34 : 58;
        if (dBoss <= bossReach) {
          this._executeBossHit();
        }
      }
    }

    _executePlayerHit(hero, aimX, isSmash) {
      hero.attackTimer = 0.25;
      hero.swingCooldown = 0.22;
      this.rallyCount++;
      this.maxRally = Math.max(this.maxRally, this.rallyCount);
      this.teamUltCharge = Math.min(100, this.teamUltCharge + (isSmash ? 18 : 10));

      const rallyBoost = Math.min(1.42, 1.0 + this.rallyCount * 0.042);
      const sp = (isSmash ? 640 : 515) * hero.shotSpeedMult * rallyBoost;

      // Apuntar al lado contrario del Boss si no apunta manualmente
      let dirX = aimX;
      if (dirX === 0) {
        dirX = (this.boss.x > 30) ? -0.78 : (this.boss.x < -30 ? 0.78 : (Math.random() < 0.5 ? -0.65 : 0.65));
      }
      if (hero.id === 'randy' && isSmash) dirX = (dirX >= 0 ? 1 : -1) * 1.15;

      const targetX = dirX * (COURT.halfW - 38);
      const dx = targetX - this.ball.x;
      const dy = -290 - this.ball.y;
      const len = Math.max(1, Math.hypot(dx, dy));

      this.ball.vx = (dx / len) * sp;
      this.ball.vy = (dy / len) * sp;
      this.ball.z = 22;
      this.ball.vz = isSmash ? 140 : 230;
      this.ball.speed = sp;
      this.ball.spinX = isSmash ? (dirX * 110 * hero.curveBias) : 0;
      this.ball.lastHitter = 'PLAYER';
      this.ball.color = hero.color;
      this.ball.powerTag = isSmash ? hero.powerName : null;

      if (isSmash) {
        this.boss.guard = Math.max(0, this.boss.guard - hero.guardDmg);
        if (this.boss.guard <= 0 && this.boss.guardBreakTimer <= 0) {
          this.boss.guardBreakTimer = 2.4;
          this._addBanner('💥 ¡GUARDIA ROTA! ¡REMATA AL RIVAL!', '#ffd32a', 1.6);
          if (this.game && this.game.camera && this.game.camera.shake) this.game.camera.shake(10, 0.30);
        }
        if (hero.id === 'fran') {
          this.slowMoTimer = 0.75;
        }
        if (hero.id === 'poke' && this.boss.guardBreakTimer > 0) {
          this.boss.stunTimer = Math.max(this.boss.stunTimer, 0.45);
        }
        if (hero.id === 'brock') {
          this.boss.y = Math.max(COURT.bossMinY, this.boss.y - 36);
        }
      }

      this._spawnBurst(this.ball.x, this.ball.y, hero.color, isSmash ? 16 : 9, isSmash ? 210 : 130);
      this._playSfx('playGemPickup', isSmash ? 1.55 : 1.1);
    }

    _executeTeamPass(hero) {
      // Pase hacia otro compañero adelantado en la red + bono de carga
      let bestMate = null;
      let bestScore = Infinity;
      for (let i = 0; i < this.heroes.length; i++) {
        if (i === hero.idx || this.heroes[i].stunTimer > 0) continue;
        const m = this.heroes[i];
        const score = m.y + Math.abs(m.x) * 0.2;
        if (score < bestScore) { bestScore = score; bestMate = m; }
      }
      if (!bestMate) {
        this._executePlayerHit(hero, 0, true);
        return;
      }
      hero.attackTimer = 0.22;
      hero.swingCooldown = 0.25;
      const dx = bestMate.x - this.ball.x;
      const dy = (bestMate.y - 12) - this.ball.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      const sp = 420;
      this.ball.vx = (dx / d) * sp;
      this.ball.vy = (dy / d) * sp;
      this.ball.z = 18;
      this.ball.vz = 150;
      this.ball.spinX = 0;
      this.ball.color = '#00f3ff';
      this.teamUltCharge = Math.min(100, this.teamUltCharge + 20);
      this.switchLeader(bestMate.idx, `✨ PASE SÓNICO -> ${bestMate.label}`);
    }

    _executeMateAssistHit(mate) {
      mate.attackTimer = 0.20;
      mate.swingCooldown = 0.45;
      this.rallyCount++;
      this.teamUltCharge = Math.min(100, this.teamUltCharge + 6);
      const dx = (0 - this.ball.x) * 0.5;
      const dy = -260 - this.ball.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const sp = 450; // Devolución más mansa para que convenga controlar al líder manualmente
      this.ball.vx = (dx / len) * sp;
      this.ball.vy = (dy / len) * sp;
      this.ball.z = 26;
      this.ball.vz = 260;
      this.ball.spinX = 0;
      this.ball.lastHitter = 'PLAYER';
      this.ball.color = mate.color;
      this.ball.powerTag = null;
      this._spawnBurst(this.ball.x, this.ball.y, mate.color, 7, 110);
      this._playSfx('playGemPickup', 0.9);
    }

    _executeBossHit() {
      const boss = this.boss;
      boss.attackTimer = 0.28;
      boss.hitAnim = 0.22;
      this.rallyCount++;
      this.maxRally = Math.max(this.maxRally, this.rallyCount);

      // Si Poke conectó Smash, el Boss puede quedar brevemente aturdido al devolver lento
      const furious = (this.bossPts >= 3 || this.playerPts >= 3);
      const wasWeakPlayerShot = !this.ball.powerTag;
      const sp = (furious ? 645 : 565) * Math.min(1.38, 1.0 + this.rallyCount * 0.036) * (wasWeakPlayerShot ? 1.12 : 1.0);

      // Apunta lejos del Líder Activo actual (obliga a usar los 5 Pokkefriends o [Q]!)
      const leader = this.heroes[this.activeIdx] || this.heroes[0];
      const aimAway = (leader && leader.x > 0) ? -1 : 1;
      const targetX = aimAway * (155 + Math.random() * 175);
      const dx = targetX - this.ball.x;
      const dy = 240 - this.ball.y;
      const len = Math.max(1, Math.hypot(dx, dy));

      this.ball.vx = (dx / len) * sp;
      this.ball.vy = (dy / len) * sp;
      this.ball.z = 28;
      this.ball.vz = 155;
      this.ball.speed = sp;
      this.ball.spinX = aimAway * (furious ? -155 : -95);
      this.ball.lastHitter = 'BOSS';
      this.ball.color = '#ff3838';
      this.ball.powerTag = null;

      // Habilidad Espejismo: lanza 1–2 pelotas señuelo cuando va en racha o furia
      if (this.rallyCount >= 3 || furious) {
        const numDecoys = furious ? 2 : 1;
        for (let k = 0; k < numDecoys; k++) {
          const offset = (k === 0 ? 1 : -1) * (0.28 + Math.random() * 0.22);
          this.decoys.push({
            x: this.ball.x,
            y: this.ball.y,
            vx: this.ball.vx + offset * sp,
            vy: this.ball.vy * 0.94,
            life: 0.95
          });
        }
      }

      this._spawnBurst(this.ball.x, this.ball.y, '#ff3838', 14, 190);
      this._playSfx('playAnimeCutInSound');
    }

    _scorePoint(winner) {
      this.decoys = [];
      this.hazards = [];
      if (winner === 'PLAYER') {
        this.playerPts++;
        this.serverSide = 'PLAYER';
        this.boss.guard = Math.min(this.boss.maxGuard, this.boss.guard + 45);
        this.teamUltCharge = Math.min(100, this.teamUltCharge + 20);
        this._addBanner(`🎾 ¡PUNTO POKKEFRIENDS! (${this.playerPts} - ${this.bossPts})`, '#2ed573', 1.5);
        this._playSfx('playLevelUp');
      } else {
        this.bossPts++;
        this.serverSide = 'BOSS';
        this._addBanner(`💀 PUNTO DEL AS DEL SILENCIO (${this.playerPts} - ${this.bossPts})`, '#ff4757', 1.5);
        this._playSfx('playPlayerDamage');
      }
      if (this.game && this.game.camera && this.game.camera.shake) this.game.camera.shake(11, 0.35);
      this.phase = 'POINT_FREEZE';
      this.freezeTimer = 1.25;
    }

    _checkMatchEnd() {
      const pWon = (this.playerPts >= this.targetPts && (this.playerPts - this.bossPts) >= 2) || (this.playerPts >= this.hardCapPts);
      const bWon = (this.bossPts >= this.targetPts && (this.bossPts - this.playerPts) >= 2) || (this.bossPts >= this.hardCapPts);
      if (!pWon && !bWon) return false;

      this.phase = 'MATCH_END';
      this.active = false;
      if (this._vocalAudio) {
        try { this._vocalAudio.pause(); this._vocalAudio.currentTime = 0; } catch (e) {}
        this._vocalAudio = null;
      }
      if (this.game && this.game.audio && typeof this.game.audio.stopMusic === 'function') {
        this.game.audio.stopMusic();
      }
      if (this.game) {
        this.game.lastPlayedMode = 'level1_tennis';
      }

      if (pWon) {
        try { localStorage.setItem('pokke_world1_cleared', '1'); } catch (e) {}
        this._playSfx('playLevelUp');
        if (this.game) {
          this.game.state = GAME_STATES.VICTORY;
          this._showLevel1VictoryModal();
        }
      } else {
        this._playSfx('playPlayerDamage');
        if (this.game) {
          this.game.state = GAME_STATES.GAME_OVER;
          this._showLevel1GameOverModal();
        }
      }
      return true;
    }

    _showLevel1VictoryModal() {
      const m = document.getElementById('victory-modal');
      if (!m) return;
      const tEl = m.querySelector('.victory-title');
      const sEl = m.querySelector('.modal-subtitle');
      if (tEl) tEl.innerText = '🏆 ¡VICTORIA EN TENIS CÓSMICO!';
      if (sEl) sEl.innerText = `¡Los 5 Pokkefriends derrotaron al As del Silencio (${this.playerPts} - ${this.bossPts}) y desbloquearon el Planeta #2!`;
      const tm = document.getElementById('victory-survival-time');
      const kl = document.getElementById('victory-kills-count');
      const lv = document.getElementById('victory-level-reached');
      const mins = String(Math.floor(this.elapsed / 60)).padStart(2, '0');
      const secs = String(Math.floor(this.elapsed % 60)).padStart(2, '0');
      if (tm) tm.innerText = `${mins}:${secs}`;
      if (kl) kl.innerText = `Rally Máx: ${this.maxRally}`;
      if (lv) lv.innerText = `${this.playerPts} - ${this.bossPts}`;
      const nextBtn = document.getElementById('btn-next-stage');
      if (nextBtn) {
        nextBtn.classList.remove('hidden');
        nextBtn.innerText = '🔥 IR AL NIVEL 2: RUTA CONCRETADA ⏩';
      }
      m.classList.remove('hidden');
    }

    _showLevel1GameOverModal() {
      const m = document.getElementById('game-over-modal');
      if (!m) return;
      const tEl = m.querySelector('.death-title');
      const sEl = m.querySelector('.modal-subtitle');
      if (tEl) tEl.innerText = 'EL SILENCIO GANÓ EL SET';
      if (sEl) sEl.innerText = `Marcador final ${this.playerPts} - ${this.bossPts}. ¡Rotá más rápido con [Q / 1-5] y rompé su guardia con [ESPACIO]!`;
      const tm = document.getElementById('dead-survival-time');
      const kl = document.getElementById('dead-kills-count');
      const lv = document.getElementById('dead-level-reached');
      const mins = String(Math.floor(this.elapsed / 60)).padStart(2, '0');
      const secs = String(Math.floor(this.elapsed % 60)).padStart(2, '0');
      if (tm) tm.innerText = `${mins}:${secs}`;
      if (kl) kl.innerText = `Rally Máx: ${this.maxRally}`;
      if (lv) lv.innerText = `${this.playerPts} - ${this.bossPts}`;
      m.classList.remove('hidden');
    }

    _switchToFuryVocalMusic() {
      if (!this.game || !this.game.audio || this.game.audio.isMuted) return;
      try {
        if (this.game.audio.stopMusic) this.game.audio.stopMusic();
        const a = new Audio('assets/audio/02.Pokkefriends-Miami despedida mst v1.mp3');
        a.loop = true;
        a.volume = Math.min(0.85, (this.game.audio.musicVolume || 0.25) * 1.45);
        this._vocalAudio = a;
        if (this.game.audio.activeAudios) this.game.audio.activeAudios.add(a);
        this.game.audio.customAudioElement = a;
        this.game.audio.isPlaying = true;
        a.play().catch(() => {});
      } catch (e) {}
    }

    render(ctx, canvas) {
      if (!ctx || !canvas) return;
      const W = canvas.width;
      const H = canvas.height;

      // 1. Fondo estratosférico espacial de Planeta Corazón #1
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0.0, '#040512');
      bgGrad.addColorStop(0.45, '#120a2c');
      bgGrad.addColorStop(1.0, '#081b38');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Estrellas + Horizonte curvado del Planeta Corazón
      for (const st of this.stars) {
        const pulse = 0.45 + 0.55 * Math.sin(this.elapsed * 2.5 + st.phase);
        ctx.fillStyle = `rgba(220, 240, 255, ${pulse * 0.78})`;
        ctx.fillRect(Math.round(st.x * W), Math.round(((st.y + this.elapsed * st.speed) % 1) * H), st.size, st.size);
      }

      // Escala limpia que mantiene toda la cancha + HUD visibles sin solapamientos
      const baseScale = Math.min(W / 1140, H / 740);
      let zoomMult = 1.0;
      if (this.phase === 'INTRO_PORTAL') {
        const p = Math.min(1, this.introTimer / 1.35);
        zoomMult = 0.52 + 0.48 * (1 - Math.pow(1 - p, 3));
      }

      ctx.save();
      ctx.translate(W * 0.5, H * 0.52);
      ctx.scale(baseScale * zoomMult, baseScale * zoomMult);

      // Nubes estratosféricas bajo la cancha de cristal
      for (const cl of this.clouds) {
        ctx.fillStyle = `rgba(120, 210, 255, ${cl.alpha})`;
        ctx.beginPath();
        ctx.ellipse(cl.x, cl.y, cl.w * 0.5, cl.h * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Superficie de la Cancha Intergaláctica
      this._drawCourt(ctx);

      // 3. Zonas telemetradas de silencio del Boss
      this._drawHazards(ctx);

      // 4. Entidades ordenadas por Y: Boss (arriba), Red Sónica (y=0), 5 Pokkefriends (abajo)
      const entities = [];
      entities.push({ y: this.boss.y, draw: () => this._drawBoss(ctx) });
      entities.push({ y: 0, draw: () => this._drawNet(ctx) });
      for (const h of this.heroes) {
        entities.push({ y: h.y, draw: () => this._drawHero(ctx, h) });
      }
      entities.sort((a, b) => a.y - b.y);
      for (const ent of entities) ent.draw();

      // 5. Pelotas Señuelo y Pelota Cósmica Real
      this._drawDecoysAndBall(ctx);

      // 6. Partículas de impacto
      for (const p of this.vfxBursts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 7. Secuencia Portal Warp + Nave Rostremkran en Intro
      if (this.phase === 'INTRO_PORTAL') {
        this._drawPortalShipIntro(ctx);
      }

      ctx.restore();

      // 8. HUD en pantalla (Marcador, Barra Guardia Boss, 5 Cartas de Equipo, Definitiva y Ayuda rápida)
      this._drawHUD(ctx, W, H);
    }

    _drawCourt(ctx) {
      const cw = COURT.halfW;
      const ch = COURT.halfH;
      // Plataforma cristalina flotante
      ctx.fillStyle = 'rgba(10, 14, 34, 0.88)';
      ctx.fillRect(-cw - 24, -ch - 22, (cw + 24) * 2, (ch + 22) * 2);

      // Pista superior (Rival) vs inferior (Pokkefriends)
      ctx.fillStyle = 'rgba(255, 42, 95, 0.08)';
      ctx.fillRect(-cw, -ch, cw * 2, ch);
      ctx.fillStyle = 'rgba(0, 243, 255, 0.08)';
      ctx.fillRect(-cw, 0, cw * 2, ch);

      // Grilla retro 32px
      ctx.strokeStyle = 'rgba(110, 145, 255, 0.14)';
      ctx.lineWidth = 1;
      for (let gx = -cw; gx <= cw; gx += 45) {
        ctx.beginPath(); ctx.moveTo(gx, -ch); ctx.lineTo(gx, ch); ctx.stroke();
      }
      for (let gy = -ch; gy <= ch; gy += 46) {
        ctx.beginPath(); ctx.moveTo(-cw, gy); ctx.lineTo(cw, gy); ctx.stroke();
      }

      // Líneas reglamentarias de tenis luminosas
      ctx.strokeStyle = '#00f3ff';
      ctx.lineWidth = 3;
      ctx.strokeRect(-cw, -ch, cw * 2, ch * 2);

      // Líneas interiores de singles y cuadro de saque
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-cw + 54, -ch, (cw - 54) * 2, ch * 2);
      ctx.beginPath();
      ctx.moveTo(-cw + 54, -138); ctx.lineTo(cw - 54, -138);
      ctx.moveTo(-cw + 54, 138); ctx.lineTo(cw - 54, 138);
      ctx.moveTo(0, -138); ctx.lineTo(0, 138);
      ctx.stroke();

      // Líneas de gol iluminadas arriba y abajo
      ctx.fillStyle = 'rgba(255, 56, 56, 0.45)';
      ctx.fillRect(-cw, -ch - 6, cw * 2, 6);
      ctx.fillStyle = 'rgba(0, 243, 255, 0.45)';
      ctx.fillRect(-cw, ch, cw * 2, 6);
    }

    _drawNet(ctx) {
      const cw = COURT.halfW + 12;
      const pulse = 0.65 + 0.35 * Math.sin(this.elapsed * 8);
      ctx.save();
      ctx.fillStyle = 'rgba(0, 243, 255, 0.18)';
      ctx.fillRect(-cw, -12, cw * 2, 14);
      ctx.strokeStyle = `rgba(0, 243, 255, ${pulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-cw, 0); ctx.lineTo(cw, 0);
      ctx.moveTo(-cw, -12); ctx.lineTo(cw, -12);
      ctx.stroke();
      for (let nx = -cw + 24; nx < cw; nx += 36) {
        ctx.beginPath(); ctx.moveTo(nx, -12); ctx.lineTo(nx, 2); ctx.stroke();
      }
      ctx.restore();
    }

    _drawHazards(ctx) {
      for (const hz of this.hazards) {
        const prog = 1 - Math.max(0, hz.fuse / hz.maxFuse);
        ctx.save();
        ctx.fillStyle = 'rgba(255, 42, 85, 0.16)';
        ctx.beginPath(); ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ff3838';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 42, 85, 0.38)';
        ctx.beginPath(); ctx.arc(hz.x, hz.y, hz.radius * prog, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    _drawHero(ctx, h) {
      const isLeader = (h.idx === this.activeIdx);
      ctx.save();

      // Anillo táctico de Líder Activo vs marcador sutil de compañero
      ctx.strokeStyle = isLeader ? '#ffea00' : h.color;
      ctx.lineWidth = isLeader ? 3 : 1.5;
      ctx.globalAlpha = isLeader ? 0.95 : 0.45;
      ctx.beginPath();
      ctx.ellipse(h.x, h.y + 8, isLeader ? 32 : 22, isLeader ? 12 : 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1.0;

      // Halo de carga cuando mantiene golpe
      if (isLeader && h.chargeHold > 0.08) {
        const cp = Math.min(1, h.chargeHold / 0.5);
        ctx.strokeStyle = '#ffea00';
        ctx.lineWidth = 2 + cp * 2;
        ctx.beginPath();
        ctx.arc(h.x, h.y - 26, 36 + cp * 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cp);
        ctx.stroke();
      }

      // Dibujar sprite pixel-art Fase 3 canónico del personaje
      if (typeof drawProceduralAvatarMaster === 'function') {
        drawProceduralAvatarMaster(ctx, h.x, h.y, {
          characterId: h.id,
          color: h.color,
          facingDirection: h.facingDirection,
          facingRight: h.facingRight,
          isMoving: h.isMoving,
          walkCycle: h.walkCycle,
          evolutionStage: 3,
          attackTimer: h.attackTimer,
          hurtTimer: h.hurtTimer,
          isPlayer: false
        });
      } else {
        ctx.fillStyle = h.color;
        ctx.beginPath(); ctx.arc(h.x, h.y - 16, 18, 0, Math.PI * 2); ctx.fill();
      }

      // Arco de raquetazo / onda cuando golpea
      if (h.attackTimer > 0) {
        const ap = h.attackTimer / 0.25;
        ctx.strokeStyle = h.color;
        ctx.lineWidth = 4;
        ctx.globalAlpha = ap;
        ctx.beginPath();
        ctx.arc(h.x, h.y - 24, h.reach * 0.85, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Etiqueta compacta [1..5] y estado aturdido
      ctx.textAlign = 'center';
      ctx.font = isLeader ? 'bold 12px "Orbitron", monospace' : 'bold 10px monospace';
      if (h.stunTimer > 0) {
        ctx.fillStyle = '#ff4757';
        ctx.fillText('⚡ ATURDIDO', h.x, h.y - 72);
      } else if (isLeader) {
        ctx.fillStyle = '#ffea00';
        ctx.fillText(`▼ [${h.slotKey}] ${h.label}`, h.x, h.y - 74);
      } else {
        ctx.fillStyle = 'rgba(235, 242, 255, 0.78)';
        ctx.fillText(`[${h.slotKey}]`, h.x, h.y - 68);
      }
      ctx.restore();
    }

    _drawBoss(ctx) {
      const b = this.boss;
      const furious = (this.bossPts >= 3 || this.playerPts >= 3);
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.58)';
      ctx.beginPath(); ctx.ellipse(b.x, b.y + 12, 42, 14, 0, 0, Math.PI * 2); ctx.fill();

      // Aura de guardia / furia
      if (b.guardBreakTimer <= 0) {
        ctx.strokeStyle = furious ? '#ff3838' : '#ffd32a';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(b.x, b.y + 8, 44, 13, 0, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.strokeStyle = '#00f3ff';
        ctx.setLineDash([5, 5]);
        ctx.beginPath(); ctx.ellipse(b.x, b.y + 8, 44, 13, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }

      const spr = (typeof GAME_SPRITE_CACHE !== 'undefined')
        ? (GAME_SPRITE_CACHE.boss_grand_silencer || GAME_SPRITE_CACHE.boss_comisario_orden)
        : null;
      if (spr && spr.complete && spr.naturalWidth > 0) {
        const cols = 4;
        const cw = spr.naturalWidth / cols;
        const ch = spr.naturalHeight;
        const frame = (b.attackTimer > 0) ? 2 : (Math.floor(this.elapsed * 4.5) % 2);
        ctx.save();
        ctx.translate(Math.round(b.x), Math.round(b.y + 8));
        if (b.vx < -8) ctx.scale(-1, 1);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(spr, frame * cw, 0, cw, ch, -66, -124, 132, 132);
        ctx.restore();
      } else {
        ctx.fillStyle = '#ff3838';
        ctx.beginPath(); ctx.arc(b.x, b.y - 24, 30, 0, Math.PI * 2); ctx.fill();
      }

      if (b.attackTimer > 0) {
        ctx.strokeStyle = '#ff3838';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(b.x, b.y - 16, 54, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }

      ctx.textAlign = 'center';
      ctx.font = 'bold 11px "Orbitron", monospace';
      ctx.fillStyle = b.guardBreakTimer > 0 ? '#00f3ff' : (furious ? '#ff3838' : '#ffd32a');
      ctx.fillText(b.guardBreakTimer > 0 ? '💥 GUARDIA ROTA' : (furious ? '🔥 FASE II FURIA' : '👑 AS DEL SILENCIO'), b.x, b.y - 126);
      ctx.restore();
    }

    _drawDecoysAndBall(ctx) {
      // Señuelos púrpuras semitransparentes del Boss
      for (const dc of this.decoys) {
        ctx.save();
        ctx.globalAlpha = 0.45 * Math.min(1, dc.life * 2);
        ctx.fillStyle = '#a55eea';
        ctx.beginPath(); ctx.arc(dc.x, dc.y - 14, 9, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      const b = this.ball;
      if (!b) return;
      ctx.save();
      // Estela
      for (let i = 0; i < b.trail.length; i++) {
        const tr = b.trail[i];
        const a = (i + 1) / (b.trail.length + 1);
        ctx.globalAlpha = a * 0.45;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(tr.x, tr.y - tr.z * 0.55, 4 + a * 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // Sombra en pista
      const shScale = Math.max(0.4, 1 - b.z / 260);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.beginPath(); ctx.ellipse(b.x, b.y, 12 * shScale, 5 * shScale, 0, 0, Math.PI * 2); ctx.fill();
      // Pelota cósmica real
      const by = b.y - b.z * 0.55;
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.arc(b.x, by, 10.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(b.x - 2.5, by - 2.5, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffea00';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(b.x, by, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    _drawPortalShipIntro(ctx) {
      const t = this.introTimer;
      const p = Math.min(1, t / this.introDuration);
      ctx.save();
      // Anillo de portal interdimensional detrás de la nave entrando en la estratosfera
      const portalAlpha = t < 1.5 ? Math.sin(Math.min(1, t / 0.75) * Math.PI * 0.5) : Math.max(0, 1 - (t - 1.5) / 0.85);
      if (portalAlpha > 0.02) {
        const pr = 90 + Math.sin(t * 9) * 10;
        ctx.globalAlpha = portalAlpha * 0.92;
        ctx.strokeStyle = '#00f3ff';
        ctx.lineWidth = 8;
        ctx.beginPath(); ctx.ellipse(-180, -210, pr * 1.4, pr * 0.58, -0.35, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#ff2a85';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(-180, -210, pr * 1.15, pr * 0.42, -0.35, 0, Math.PI * 2); ctx.stroke();
      }

      // Nave Rostremkran cruzando diagonalmente desde el portal sobre la cancha
      const sx = -260 + p * 740;
      const sy = -240 + Math.sin(p * Math.PI) * 110;
      const shipSpr = (typeof GAME_SPRITE_CACHE !== 'undefined') ? GAME_SPRITE_CACHE.nave_rostremkran : null;
      if (shipSpr && shipSpr.complete && shipSpr.naturalWidth > 0) {
        const cw = shipSpr.naturalWidth / 4;
        const ch = shipSpr.naturalHeight;
        const fr = (t > 1.2 && t < 1.9) ? 2 : 0;
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, (p - 0.80) / 0.20));
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(shipSpr, fr * cw, 0, cw, ch, Math.round(sx - 150), Math.round(sy - 150), 300, 300);
      }

      // Flash estratofera al atravesar el portal
      if (t > 0.75 && t < 1.15) {
        ctx.globalAlpha = (1 - (t - 0.75) / 0.40) * 0.52;
        ctx.fillStyle = '#00f3ff';
        ctx.fillRect(-900, -600, 1800, 1200);
      }
      ctx.restore();
    }

    _drawHUD(ctx, W, H) {
      ctx.save();
      // Barra Superior de Marcador + Guardia Boss
      const boxW = Math.min(620, W - 40);
      const bx = (W - boxW) * 0.5;
      ctx.fillStyle = 'rgba(6, 9, 24, 0.88)';
      ctx.fillRect(bx, 10, boxW, 56);
      ctx.strokeStyle = '#00f3ff';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, 10, boxW, 56);

      ctx.textAlign = 'left';
      ctx.font = 'bold 13px "Orbitron", monospace';
      ctx.fillStyle = '#00f3ff';
      ctx.fillText(`POKKEFRIENDS: ${this.playerPts}`, bx + 16, 33);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffea00';
      ctx.font = 'bold 15px "Orbitron", monospace';
      ctx.fillText(`RALLY x${this.rallyCount}  ·  META ${this.targetPts} PTS`, W * 0.5, 33);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#ff3838';
      ctx.font = 'bold 13px "Orbitron", monospace';
      ctx.fillText(`${this.bossPts} :AS DEL SILENCIO`, bx + boxW - 16, 33);

      // Barra de Guardia del Jefe
      const gw = boxW - 40;
      const gPct = Math.max(0, Math.min(1, this.boss.guard / this.boss.maxGuard));
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(bx + 20, 44, gw, 11);
      ctx.fillStyle = (this.boss.guardBreakTimer > 0) ? '#00f3ff' : '#ffd32a';
      ctx.fillRect(bx + 20, 44, gw * gPct, 11);
      ctx.textAlign = 'center';
      ctx.font = 'bold 9px monospace';
      ctx.fillStyle = '#050814';
      ctx.fillText(this.boss.guardBreakTimer > 0 ? '⚡ GUARDIA ROTA ⚡' : `GUARDIA RIVAL ${Math.round(this.boss.guard)}%`, W * 0.5, 53);

      // Banners centrales animados (sobre la zona media para nunca tapar al Rival)
      if (this.banners.length > 0) {
        const bn = this.banners[this.banners.length - 1];
        ctx.textAlign = 'center';
        ctx.font = 'bold 14px "Orbitron", monospace';
        const tw = Math.min(W - 40, Math.max(380, ctx.measureText(bn.text).width + 36));
        const by = Math.round(H * 0.43);
        ctx.fillStyle = 'rgba(4, 6, 18, 0.86)';
        ctx.fillRect((W - tw) * 0.5, by, tw, 28);
        ctx.strokeStyle = bn.color;
        ctx.lineWidth = 1.5;
        ctx.strokeRect((W - tw) * 0.5, by, tw, 28);
        ctx.fillStyle = bn.color;
        ctx.fillText(bn.text, W * 0.5, by + 19);
      }

      // Barra Inferior: 5 Pokkefriends + Definitiva Grupal + Controles
      const cardW = 134;
      const gap = 8;
      const totalTeamW = cardW * 5 + gap * 4;
      const startX = (W - totalTeamW) * 0.5;
      const cardY = H - 72;
      for (let i = 0; i < this.heroes.length; i++) {
        const h = this.heroes[i];
        const cx = startX + i * (cardW + gap);
        const isL = (i === this.activeIdx);
        ctx.fillStyle = isL ? 'rgba(20, 28, 56, 0.94)' : 'rgba(8, 12, 28, 0.86)';
        ctx.fillRect(cx, cardY, cardW, 44);
        ctx.strokeStyle = isL ? '#ffea00' : h.color;
        ctx.lineWidth = isL ? 2.5 : 1.2;
        ctx.strokeRect(cx, cardY, cardW, 44);
        ctx.textAlign = 'left';
        ctx.font = 'bold 11px "Orbitron", monospace';
        ctx.fillStyle = isL ? '#ffea00' : h.color;
        ctx.fillText(`[${h.slotKey}] ${h.label}`, cx + 7, cardY + 17);
        ctx.font = '10px monospace';
        ctx.fillStyle = h.stunTimer > 0 ? '#ff4757' : '#dfe6e9';
        ctx.fillText(h.stunTimer > 0 ? '⚡ ATURDIDO' : h.powerName.slice(0, 18), cx + 7, cardY + 34);
      }

      // Definitiva Grupal & Controles rápidos
      ctx.textAlign = 'center';
      ctx.font = 'bold 11px monospace';
      const uReady = this.teamUltCharge >= 100;
      ctx.fillStyle = uReady ? '#ffd32a' : 'rgba(210, 225, 255, 0.82)';
      ctx.fillText(
        `[WASD/Flechas] Mover  ·  [Q/1-5] Cambiar Heroe  ·  [ESPACIO] Smash  ·  [E] Pase  ·  [SHIFT] Dash  ·  [F] Definitiva (${Math.round(this.teamUltCharge)}%)  ·  [ESC] Pausa`,
        W * 0.5,
        H - 10
      );
      ctx.restore();
    }
  }

  window.Level1CosmicTennis = Level1CosmicTennis;
})();
