// ============================================================================
// js/rostremkran_hub.js — Identidad Visual Espacial, Puente de Mando 3D y
// Cinemáticas del Cómic / Nave Rostremkran (Escenas 0 -> 1 -> 2 -> 3)
// ============================================================================
(function (window) {
  'use strict';

  const ASSETS = {
    crystal: 'assets/sprites/title_crystal.jpg',
    comic: 'assets/sprites/Comic_parteatras.jpeg',
    bridge: 'assets/bg/rostremkram_bridge.jpeg',
    shipArt: 'assets/portraits/portrait_nave_rostremkran.png',
    shipSprite: 'assets/sprites/nave_rostremkran_clean.png',
    pokeSpr: 'assets/sprites/characters/poke_base_clean.png',
    cesarSpr: 'assets/sprites/characters/cesar_base_clean.png',
    franSpr: 'assets/sprites/characters/fran_base_clean.png',
    randySpr: 'assets/sprites/characters/randy_base_clean.png',
    brockSpr: 'assets/sprites/characters/brock_base_clean.png',
    tongasSpr: 'assets/sprites/characters/tongas_new_clean.png',
    pokePort: 'assets/portraits/portrait_poke_clean.png',
    tongasPort: 'assets/portraits/portrait_tongas.png'
  };

  const IMG = {};
  for (const [k, src] of Object.entries(ASSETS)) {
    const im = new Image();
    im.src = src + '?v=9.2';
    IMG[k] = im;
  }

  function readyImg(key) {
    const im = IMG[key];
    return im && im.complete && im.naturalWidth > 0 ? im : null;
  }

  function isAudioMuted() {
    if (window.pokkeGame && window.pokkeGame.audio && window.pokkeGame.audio.muted) return true;
    return false;
  }

  // SFX sutiles procedurales de nave / puerta / salto hiperespacial
  const HubSfx = {
    ctx: null,
    _ensure() {
      if (isAudioMuted()) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    },
    tone(f1, f2, dur, type = 'sine', vol = 0.08, delay = 0) {
      const c = this._ensure();
      if (!c) return;
      try {
        const t0 = c.currentTime + delay;
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(Math.max(40, f1), t0);
        if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(40, f2), t0 + dur);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(g); g.connect(c.destination);
        osc.start(t0); osc.stop(t0 + dur + 0.02);
      } catch (_) {}
    },
    doorOpen() {
      this.tone(110, 260, 0.42, 'sawtooth', 0.055, 0);
      this.tone(540, 880, 0.28, 'sine', 0.06, 0.16);
    },
    revealBoom() {
      this.tone(95, 42, 0.45, 'triangle', 0.11, 0);
      this.tone(330, 660, 0.34, 'sine', 0.07, 0.04);
      this.tone(523.25, 1046.5, 0.42, 'sine', 0.06, 0.12);
    },
    warpJump() {
      this.tone(140, 720, 0.55, 'sawtooth', 0.05, 0);
      this.tone(280, 980, 0.50, 'triangle', 0.055, 0.08);
    },
    step() {
      this.tone(120, 70, 0.06, 'triangle', 0.05, 0);
    },
    land() {
      this.tone(130, 48, 0.32, 'sine', 0.10, 0);
      this.tone(440, 587, 0.22, 'triangle', 0.05, 0.18);
    }
  };

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function easeOutCubic(u) { const c = clamp01(u); return 1 - Math.pow(1 - c, 3); }
  function easeInOut(u) { const c = clamp01(u); return c * c * (3 - 2 * c); }

  function drawCoverImg(ctx, im, W, H, zoom = 1, offX = 0, offY = 0, alpha = 1) {
    if (!im) return;
    const ir = im.naturalWidth / Math.max(1, im.naturalHeight);
    const cr = W / Math.max(1, H);
    let dw, dh;
    if (ir > cr) { dh = H * zoom; dw = dh * ir; }
    else { dw = W * zoom; dh = dw / ir; }
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(im, (W - dw) * 0.5 + offX, (H - dh) * 0.5 + offY, dw, dh);
    ctx.restore();
  }

  function drawStarfield(ctx, stars, W, H, dtFactor, warpStrength = 0) {
    const cx = W * 0.5, cy = H * 0.5;
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const prevZ = s.z;
      s.z -= s.spd * dtFactor * (1 + warpStrength * 7.5);
      if (s.z <= 0.05) {
        s.z = 1.0;
        s.x = (Math.random() - 0.5) * 2.2;
        s.y = (Math.random() - 0.5) * 2.2;
        continue;
      }
      const px = cx + (s.x / s.z) * W * 0.55;
      const py = cy + (s.y / s.z) * H * 0.55;
      if (px < -40 || px > W + 40 || py < -40 || py > H + 40) continue;
      const alpha = Math.min(1, (1 - s.z) * 1.25);
      ctx.strokeStyle = s.col;
      ctx.fillStyle = s.col;
      if (warpStrength > 0.08) {
        const ox = cx + (s.x / Math.min(1.05, prevZ + 0.06 * warpStrength)) * W * 0.55;
        const oy = cy + (s.y / Math.min(1.05, prevZ + 0.06 * warpStrength)) * H * 0.55;
        ctx.globalAlpha = alpha * 0.85;
        ctx.lineWidth = Math.max(1, (1 - s.z) * 2.6);
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(px, py);
        ctx.stroke();
      } else {
        ctx.globalAlpha = alpha;
        const r = Math.max(0.8, (1 - s.z) * 2.5);
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function createStars(count) {
    const palette = ['#ffffff', '#00f3ff', '#ff77cc', '#ffea00', '#c084fc'];
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: (Math.random() - 0.5) * 2.2,
        y: (Math.random() - 0.5) * 2.2,
        z: Math.random() * 0.95 + 0.05,
        spd: 0.004 + Math.random() * 0.011,
        col: palette[i % palette.length]
      });
    }
    return arr;
  }

  // ============================================================================
  // DIRECTOR DE CINEMÁTICAS EN CANVAS HD + DIÁLOGOS DE DESEMBARCO
  // ============================================================================
  class RostremkranCineDirector {
    constructor() {
      this.active = false;
      this.mode = null; // 'SPLASH_TO_TITLE' | 'WALK_TO_PLANETS' | 'WORLD1_ARRIVAL' | 'WORLD2_WARP'
      this.t = 0;
      this.onDone = null;
      this.raf = 0;
      this.lastMs = 0;
      this.stars = createStars(160);
      this.soundsPlayed = new Set();
      this.dlgIndex = 0;
      this.dlgLines = [];
      this.inDialogue = false;
      this._buildDOM();
    }

    _buildDOM() {
      this.overlay = document.getElementById('rostremkran-cine-overlay');
      this.canvas = document.getElementById('rostremkran-cine-canvas');
      this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
      this.skipBtn = document.getElementById('btn-cine-skip');
      this.dlgBox = document.getElementById('rostremkran-cine-dialogue');
      this.dlgPort = document.getElementById('cine-dlg-portrait');
      this.dlgSpeaker = document.getElementById('cine-dlg-speaker');
      this.dlgText = document.getElementById('cine-dlg-text');
      this.dlgNextBtn = document.getElementById('cine-dlg-next');

      if (this.skipBtn && !this.skipBtn._bound) {
        this.skipBtn._bound = true;
        this.skipBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.finish(true);
        });
      }
      if (this.dlgBox && !this.dlgBox._bound) {
        this.dlgBox._bound = true;
        this.dlgBox.addEventListener('click', (e) => {
          e.stopPropagation();
          this.advanceDialogue();
        });
      }
      if (!window._rostremkranKeyBound) {
        window._rostremkranKeyBound = true;
        window.addEventListener('keydown', (e) => {
          if (!this.active) return;
          if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            if (e.code === 'Escape') {
              this.finish(true);
            } else if (this.inDialogue) {
              this.advanceDialogue();
            } else if (this.t >= 0.28) {
              this.finish(true);
            }
          }
        }, true);
      }
    }

    _resize() {
      if (!this.canvas) return;
      const w = window.innerWidth || 1280;
      const h = window.innerHeight || 720;
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
    }

    start(mode, onDone, dlgLines = []) {
      if (!this.overlay || !this.canvas || !this.ctx) {
        this._buildDOM();
        if (!this.overlay || !this.canvas || !this.ctx) {
          if (typeof onDone === 'function') onDone();
          return;
        }
      }
      this.active = true;
      this.mode = mode;
      this.t = 0;
      this.inDialogue = false;
      this.dlgIndex = 0;
      this.dlgLines = dlgLines;
      this.onDone = onDone;
      this.soundsPlayed.clear();
      this.lastMs = performance.now();
      if (this.dlgBox) this.dlgBox.classList.add('hidden');
      this.overlay.classList.remove('hidden');
      this._resize();
      cancelAnimationFrame(this.raf);
      this.raf = requestAnimationFrame((now) => this._tick(now));
    }

    finish(skipped = false) {
      if (!this.active) return;
      this.active = false;
      this.inDialogue = false;
      cancelAnimationFrame(this.raf);
      if (this.dlgBox) this.dlgBox.classList.add('hidden');
      if (this.overlay) this.overlay.classList.add('hidden');
      const cb = this.onDone;
      this.onDone = null;
      if (typeof cb === 'function') cb(skipped);
    }

    advanceDialogue() {
      if (!this.inDialogue) return;
      HubSfx.step();
      this.dlgIndex++;
      if (this.dlgIndex >= this.dlgLines.length) {
        this.finish(false);
        return;
      }
      this._renderDialogueCard();
    }

    _renderDialogueCard() {
      const line = this.dlgLines[this.dlgIndex];
      if (!line || !this.dlgBox) return;
      this.dlgBox.classList.remove('hidden');
      if (this.dlgSpeaker) {
        this.dlgSpeaker.textContent = line.speaker;
        this.dlgSpeaker.style.color = line.color || '#00f3ff';
      }
      if (this.dlgText) this.dlgText.textContent = line.text;
      if (this.dlgPort) {
        const im = readyImg(line.portKey);
        if (im) this.dlgPort.src = im.src;
      }
      if (this.dlgNextBtn) {
        this.dlgNextBtn.textContent = (this.dlgIndex >= this.dlgLines.length - 1)
          ? '🎾 ¡ENTRAR A LA CANCHA! [ESPACIO]'
          : 'CONTINUAR ▶ [ESPACIO / CLIC]';
      }
    }

    _tick(now) {
      if (!this.active) return;
      this._resize();
      const dt = Math.min(0.25, Math.max(0.004, (now - this.lastMs) / 1000));
      this.lastMs = now;
      if (!this.inDialogue) this.t += dt;

      const W = this.canvas.width, H = this.canvas.height;
      const ctx = this.ctx;
      ctx.clearRect(0, 0, W, H);

      if (this.mode === 'SPLASH_TO_TITLE') {
        this._drawSplashToTitle(ctx, W, H, dt);
        if (this.t >= 2.72) { this.finish(false); return; }
      } else if (this.mode === 'WALK_TO_PLANETS') {
        this._drawWalkToPlanets(ctx, W, H, dt);
        if (this.t >= 1.45) { this.finish(false); return; }
      } else if (this.mode === 'WORLD1_ARRIVAL') {
        this._drawWorld1Arrival(ctx, W, H, dt);
        if (this.t >= 2.95 && !this.inDialogue) {
          this.inDialogue = true;
          this._renderDialogueCard();
        }
      } else if (this.mode === 'WORLD2_WARP') {
        this._drawWorld2Warp(ctx, W, H, dt);
        if (this.t >= 1.15) { this.finish(false); return; }
      }

      this.raf = requestAnimationFrame((n) => this._tick(n));
    }

    _once(key, fn) {
      if (!this.soundsPlayed.has(key)) {
        this.soundsPlayed.add(key);
        fn();
      }
    }

    // ==========================================================================
    // SECUENCIA 1: Entrar al Cómic -> Nave 1ra Persona -> Compuerta -> ROSTREMKRAN
    // ==========================================================================
    _drawSplashToTitle(ctx, W, H, dt) {
      const t = this.t;
      ctx.fillStyle = '#03040c';
      ctx.fillRect(0, 0, W, H);

      // Sub-fase A (0.0 -> 0.85s): Zoom adentro de la portada/cómic + Cristal prismático
      if (t < 0.90) {
        const u = easeInOut(t / 0.88);
        const comic = readyImg('comic');
        const crys = readyImg('crystal');
        drawStarfield(ctx, this.stars, W, H, dt * 60, u * 0.85);
        if (comic) {
          drawCoverImg(ctx, comic, W, H, 1.0 + u * 1.45, 0, 0, (1 - u) * 0.55);
        }
        if (crys) {
          const sz = Math.min(W, H) * (0.58 + u * 2.1);
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = Math.max(0, 1 - u * 1.12);
          ctx.drawImage(crys, (W - sz) * 0.5, (H - sz) * 0.5, sz, sz);
          ctx.restore();
        }
        // Flash cian-rosa abriendo las páginas del cómic
        const g = ctx.createRadialGradient(W * 0.5, H * 0.5, 10, W * 0.5, H * 0.5, Math.max(W, H) * (0.12 + u * 0.72));
        g.addColorStop(0, `rgba(255,255,255,${(u * 0.9).toFixed(2)})`);
        g.addColorStop(0.45, `rgba(0,243,255,${(u * 0.45).toFixed(2)})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }

      // Sub-fase B (0.75 -> 1.95s): Primera Persona caminando al portón y abriendo compuerta de la Nave
      if (t >= 0.72 && t < 2.25) {
        const u = clamp01((t - 0.72) / 1.18);
        const doorOpen = easeInOut(clamp01((t - 1.12) / 0.72));
        if (u > 0.08 && u < 0.35) this._once('step1', () => HubSfx.step());
        if (u > 0.25 && u < 0.55) this._once('step2', () => HubSfx.step());
        if (doorOpen > 0.04) this._once('door', () => HubSfx.doorOpen());

        const bobY = Math.sin(u * Math.PI * 4) * (1 - doorOpen * 0.7) * 8;
        const zoomF = 1 + u * 0.36;

        // Detrás de la compuerta abierta: ya se asoma el puente de mando de la Rostremkran
        const bridge = readyImg('bridge');
        if (bridge) {
          drawCoverImg(ctx, bridge, W, H, 1.02 + doorOpen * 0.16, 0, bobY * 0.35, Math.min(1, 0.25 + doorOpen * 0.85));
        }
        drawStarfield(ctx, this.stars, W, H, dt * 60, 0.15 + doorOpen * 0.4);

        // Pasillo primera persona (piso, techo, costados metálicos convergiendo al centro)
        ctx.save();
        ctx.translate(W * 0.5, H * 0.5 + bobY);
        ctx.scale(zoomF, zoomF);
        ctx.translate(-W * 0.5, -H * 0.5);

        const dw = W * 0.56, dh = H * 0.78;
        const dx = (W - dw) * 0.5, dy = (H - dh) * 0.5;

        // Paredes laterales oscuras (izquierda / derecha / piso / techo)
        ctx.fillStyle = '#090d1e';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(dx, dy); ctx.lineTo(dx, dy + dh); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(dx + dw, dy); ctx.lineTo(dx + dw, dy + dh); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#060914';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(dx + dw, dy); ctx.lineTo(dx, dy); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#0c1229';
        ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(W, H); ctx.lineTo(dx + dw, dy + dh); ctx.lineTo(dx, dy + dh); ctx.closePath(); ctx.fill();

        // Tiras LED neón de cabina en perspectiva 1ra persona
        ctx.strokeStyle = 'rgba(0, 243, 255, 0.72)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(W * 0.10, H); ctx.lineTo(dx + 14, dy + dh);
        ctx.moveTo(W * 0.90, H); ctx.lineTo(dx + dw - 14, dy + dh);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 42, 133, 0.58)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, H * 0.14); ctx.lineTo(dx, dy + 22);
        ctx.moveTo(W, H * 0.14); ctx.lineTo(dx + dw, dy + 22);
        ctx.stroke();

        // Dos hojas de compuerta blindada deslizándose hacia afuera
        const slide = doorOpen * (dw * 0.54);
        ctx.save();
        ctx.beginPath();
        ctx.rect(dx, dy, dw, dh);
        ctx.clip();

        // Hoja izquierda y derecha
        for (const side of [-1, 1]) {
          const px = side < 0 ? (dx - slide) : (dx + dw * 0.5 + slide);
          const gLeaf = ctx.createLinearGradient(px, dy, px + dw * 0.5, dy + dh);
          gLeaf.addColorStop(0, '#18223e');
          gLeaf.addColorStop(0.5, '#243154');
          gLeaf.addColorStop(1, '#10172c');
          ctx.fillStyle = gLeaf;
          ctx.fillRect(px, dy, dw * 0.5 + 2, dh);

          ctx.strokeStyle = '#00f3ff';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(px + 8, dy + 14, dw * 0.5 - 16, dh - 28);

          // Símbolo de corazón cristalizado partido en el centro de la puerta
          const seamX = side < 0 ? px + dw * 0.5 : px;
          ctx.fillStyle = '#ff2a85';
          ctx.beginPath();
          ctx.arc(seamX + side * -18, dy + dh * 0.46, 12, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Marco metálico de la compuerta
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.strokeRect(dx, dy, dw, dh);

        // Haz de luz prismático al abrirse la puerta
        if (doorOpen > 0.05) {
          const gapW = Math.max(12, slide * 2);
          const beam = ctx.createRadialGradient(W * 0.5, H * 0.5, 4, W * 0.5, H * 0.5, Math.max(W, H) * 0.55);
          beam.addColorStop(0, `rgba(255,255,255,${(doorOpen * 0.65).toFixed(2)})`);
          beam.addColorStop(0.32, `rgba(0,243,255,${(doorOpen * 0.28).toFixed(2)})`);
          beam.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = beam;
          ctx.fillRect(W * 0.5 - gapW, 0, gapW * 2, H);
        }
        ctx.restore();
      }

      // Sub-fase C (1.82 -> 2.72s): ¡PUM! Transición de imagen -> POKKEFRIENDS · ROSTREMKRAN
      if (t >= 1.82) {
        this._once('boom', () => HubSfx.revealBoom());
        const u = clamp01((t - 1.82) / 0.90);
        const bridge = readyImg('bridge');
        if (bridge) drawCoverImg(ctx, bridge, W, H, 1.06, 0, 0, 0.85);
        drawStarfield(ctx, this.stars, W, H, dt * 60, 0.08);

        // Flash inicial limpio
        if (u < 0.35) {
          ctx.fillStyle = `rgba(255,255,255,${((1 - u / 0.35) * 0.82).toFixed(2)})`;
          ctx.fillRect(0, 0, W, H);
        }

        // Nave + Emblema central haciendo punch-in
        const pop = easeOutCubic(Math.min(1, u * 1.45));
        const fadeOut = u > 0.72 ? (1 - (u - 0.72) / 0.28) : 1;
        ctx.save();
        ctx.globalAlpha = fadeOut;
        ctx.translate(W * 0.5, H * 0.5);
        ctx.scale(0.84 + pop * 0.16, 0.84 + pop * 0.16);

        const ship = readyImg('shipArt');
        if (ship) {
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = 0.78 * fadeOut;
          const sw = Math.min(340, W * 0.38), sh = sw * (ship.naturalHeight / ship.naturalWidth);
          ctx.drawImage(ship, -sw * 0.5, -sh * 0.82, sw, sh);
          ctx.restore();
        }

        ctx.textAlign = 'center';
        ctx.font = `900 ${Math.round(Math.min(72, W * 0.068))}px "Orbitron", sans-serif`;
        ctx.fillStyle = '#070514';
        ctx.fillText('POKKEFRIENDS', 3, 28);
        const grad = ctx.createLinearGradient(-220, 0, 220, 0);
        grad.addColorStop(0, '#00f3ff');
        grad.addColorStop(0.5, '#ffffff');
        grad.addColorStop(1, '#ff2a85');
        ctx.fillStyle = grad;
        ctx.fillText('POKKEFRIENDS', 0, 25);

        ctx.font = `900 ${Math.round(Math.min(38, W * 0.036))}px "Orbitron", sans-serif`;
        ctx.fillStyle = '#ffea00';
        ctx.fillText('✦ R O S T R E M K R A N ✦', 0, 74);
        ctx.restore();
      }
    }

    // ==========================================================================
    // SECUENCIA 2: Tocar JUGAR -> Caminar atravesando la puerta hacia los 9 planetas 3D
    // ==========================================================================
    _drawWalkToPlanets(ctx, W, H, dt) {
      const u = easeInOut(this.t / 1.45);
      if (u > 0.05) this._once('w1', () => HubSfx.step());
      if (u > 0.35) this._once('w2', () => HubSfx.step());
      if (u > 0.65) this._once('warp', () => HubSfx.warpJump());

      ctx.fillStyle = '#040614';
      ctx.fillRect(0, 0, W, H);
      const bridge = readyImg('bridge');
      const bob = Math.sin(u * Math.PI * 5) * 6 * (1 - u * 0.5);
      if (bridge) {
        drawCoverImg(ctx, bridge, W, H, 1.04 + u * 0.32, 0, bob, 0.92);
      }
      drawStarfield(ctx, this.stars, W, H, dt * 60, u * 0.9);

      // Marco de puerta que pasa hacia atrás al cruzarlo en primera persona / espalda
      const frameScale = 1.0 + u * 2.4;
      if (u < 0.78) {
        ctx.save();
        ctx.globalAlpha = 1 - u / 0.78;
        ctx.translate(W * 0.5, H * 0.5 + bob);
        ctx.scale(frameScale, frameScale);
        ctx.strokeStyle = '#00f3ff';
        ctx.lineWidth = 6;
        ctx.strokeRect(-W * 0.24, -H * 0.36, W * 0.48, H * 0.72);
        ctx.restore();
      }

      // Silueta de Poke caminando hacia la mesa holográfica de los planetas (fila 1 = espalda!)
      const poke = readyImg('pokeSpr');
      if (poke && u < 0.92) {
        const step = Math.floor((this.t * 7.5) % 2);
        const col = step === 0 ? 2 : 3;
        const cw = poke.naturalWidth / 5, ch = poke.naturalHeight / 4;
        const sz = (170 - u * 65);
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, u - 0.65) / 0.27);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
          poke, col * cw, 1 * ch, cw, ch,
          W * 0.5 - sz * 0.5, H * 0.66 - sz * 0.5 - u * 65 + Math.abs(bob) * 0.6, sz, sz
        );
        ctx.restore();
      }

      // Órbitas holográficas de los 9 Planetas Corazón emergiendo desde la mesa central
      if (u > 0.35) {
        const p = easeOutCubic((u - 0.35) / 0.65);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(0, 243, 255, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(W * 0.5, H * 0.56, W * 0.32 * p, H * 0.14 * p, 0, 0, Math.PI * 2);
        ctx.stroke();
        const cols = ['#00f3ff','#ff2a85','#ffea00','#c084fc','#ff3838','#38bdf8','#2ed573','#fb923c','#f43f5e'];
        for (let i = 0; i < 9; i++) {
          const ang = (Math.PI * 2 * i) / 9 + u * 1.4;
          const ox = W * 0.5 + Math.cos(ang) * W * 0.30 * p;
          const oy = H * 0.56 + Math.sin(ang) * H * 0.13 * p;
          ctx.fillStyle = cols[i];
          ctx.beginPath();
          ctx.arc(ox, oy, 5 + p * 6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = '900 18px "Orbitron", sans-serif';
      ctx.fillStyle = '#00f3ff';
      ctx.fillText('INGRESANDO AL PUENTE DE MANDO · MAPA DE LOS 9 PLANETAS CORAZÓN', W * 0.5, H - 34);
      ctx.restore();
    }

    // ==========================================================================
    // SECUENCIA 3: Viaje de la Nave -> Llegada en Pixel Art -> Diálogo pre-Pádel
    // ==========================================================================
    _drawWorld1Arrival(ctx, W, H, dt) {
      const t = this.t;
      this._once('warp1', () => HubSfx.warpJump());

      // Fase A (0.0 -> 1.25s): Salto hiperespacial hacia el Planeta Miami
      if (t < 1.28) {
        const u = clamp01(t / 1.25);
        ctx.fillStyle = '#040514';
        ctx.fillRect(0, 0, W, H);
        drawStarfield(ctx, this.stars, W, H, dt * 60, 1.4 - u * 0.4);

        // Planeta Miami creciendo en el centro
        const pr = 18 + easeOutCubic(u) * Math.min(W, H) * 0.24;
        const pg = ctx.createRadialGradient(W * 0.5 - pr * 0.25, H * 0.44 - pr * 0.25, pr * 0.1, W * 0.5, H * 0.44, pr);
        pg.addColorStop(0, '#00f3ff');
        pg.addColorStop(0.55, '#a855f7');
        pg.addColorStop(1, '#ff2a85');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(W * 0.5, H * 0.44, pr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 234, 0, 0.75)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(W * 0.5, H * 0.44, pr * 1.55, pr * 0.34, -0.22, 0, Math.PI * 2);
        ctx.stroke();

        // Nave cristal rumbo al planeta
        const shipArt = readyImg('shipArt');
        if (shipArt) {
          const sc = 1.15 - u * 0.72;
          const sw = 280 * sc, sh = sw * (shipArt.naturalHeight / shipArt.naturalWidth);
          const sx = W * (0.20 + u * 0.30) - sw * 0.5;
          const sy = H * (0.76 - u * 0.32) - sh * 0.5;
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.drawImage(shipArt, sx, sy, sw, sh);
          ctx.restore();
        }

        ctx.textAlign = 'center';
        ctx.font = '900 22px "Orbitron", sans-serif';
        ctx.fillStyle = '#ffea00';
        ctx.fillText('DESTINO: PLANETA CORAZÓN #1 · MIAMI DESPEDIDA', W * 0.5, H - 54);
        return;
      }

      // Fase B (1.25s en adelante): Escena dibujada en estilo Pixel Art del juego (Cancha + Aterrizaje + Banda vs Tongas)
      if (t >= 1.25) {
        const u = clamp01((t - 1.25) / 1.65);
        if (u > 0.36) this._once('land1', () => HubSfx.land());

        // Cielo atardecer cósmico Miami + palmeras/estadio estilizado
        const sky = ctx.createLinearGradient(0, 0, 0, H * 0.56);
        sky.addColorStop(0, '#090724');
        sky.addColorStop(0.55, '#2b124c');
        sky.addColorStop(1, '#ff2a85');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H * 0.56);
        drawStarfield(ctx, this.stars, W, H * 0.56, dt * 15, 0);

        // Horizonte pista pádel cósmica en perspectiva
        ctx.fillStyle = '#07142b';
        ctx.fillRect(0, H * 0.54, W, H * 0.46);
        ctx.fillStyle = '#0a5ec2';
        ctx.beginPath();
        ctx.moveTo(W * 0.24, H * 0.56);
        ctx.lineTo(W * 0.76, H * 0.56);
        ctx.lineTo(W * 0.94, H * 0.92);
        ctx.lineTo(W * 0.06, H * 0.92);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#e2f1ff';
        ctx.lineWidth = 3;
        ctx.stroke();
        // Red central en perspectiva
        ctx.strokeStyle = 'rgba(0, 243, 255, 0.8)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(W * 0.16, H * 0.72);
        ctx.lineTo(W * 0.84, H * 0.72);
        ctx.stroke();

        // Tongas esperando del lado derecho de la cancha (fila 3 = mirando a izquierda)
        const tongas = readyImg('tongasSpr');
        if (tongas) {
          const tw = tongas.naturalWidth / 5, th = tongas.naturalHeight / 4;
          const sz = Math.min(148, H * 0.22);
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.fillStyle = 'rgba(0,0,0,0.42)';
          ctx.beginPath(); ctx.ellipse(W * 0.75, H * 0.70, sz * 0.34, sz * 0.11, 0, 0, Math.PI * 2); ctx.fill();
          ctx.drawImage(tongas, 0, 3 * th, tw, th, W * 0.75 - sz * 0.5, H * 0.70 - sz * 0.85, sz, sz);
          ctx.restore();
        }

        // Nave Rostremkran pixel-art descendiendo e iluminando el lado izquierdo
        const shipSpr = readyImg('shipSprite');
        const landX = W * 0.24, landY = H * 0.64;
        const shipDescent = easeOutCubic(Math.min(1, u / 0.48));
        const sx = landX - 240 * (1 - shipDescent);
        const sy = landY - 360 * (1 - shipDescent);
        let shipFrame = 0;
        if (u >= 0.42 && u < 0.54) shipFrame = 1;
        else if (u >= 0.54 && u < 0.66) shipFrame = 2;
        else if (u >= 0.66) shipFrame = 3;

        if (shipSpr) {
          const fw = shipSpr.naturalWidth / 4, fh = shipSpr.naturalHeight;
          const drawW = Math.min(280, W * 0.25), drawH = drawW;
          ctx.save();
          ctx.fillStyle = `rgba(0,0,0,${(shipDescent * 0.45).toFixed(2)})`;
          ctx.beginPath();
          ctx.ellipse(landX, landY + drawH * 0.26, drawW * 0.36 * shipDescent, drawH * 0.1 * shipDescent, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(shipSpr, shipFrame * fw, 0, fw, fh, sx - drawW * 0.5, sy - drawH * 0.5, drawW, drawH);
          ctx.restore();
        }

        // Bajan los Pokkefriends desde la compuerta abierta (u >= 0.62)
        if (u >= 0.60) {
          const walkP = easeOutCubic((u - 0.60) / 0.40);
          const squadKeys = [
            { k: 'pokeSpr', ox: 88, oy: 42 },
            { k: 'cesarSpr', ox: 46, oy: 12 },
            { k: 'franSpr', ox: 34, oy: 66 },
            { k: 'randySpr', ox: -14, oy: 28 },
            { k: 'brockSpr', ox: -22, oy: 74 }
          ];
          const step = Math.floor((t * 8) % 2);
          const col = walkP < 0.96 ? (step === 0 ? 2 : 3) : 0;
          squadKeys.forEach((m, idx) => {
            const im = readyImg(m.k);
            if (!im) return;
            const cw = im.naturalWidth / 5, ch = im.naturalHeight / 4;
            const sz = Math.min(118, H * 0.175);
            const px = landX - 18 + (m.ox + 56) * walkP;
            const py = landY + 20 + m.oy * walkP;
            ctx.save();
            ctx.globalAlpha = Math.min(1, (walkP - idx * 0.05) * 3.5);
            ctx.imageSmoothingEnabled = false;
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            ctx.beginPath(); ctx.ellipse(px, py + sz * 0.38, sz * 0.28, sz * 0.09, 0, 0, Math.PI * 2); ctx.fill();
            // Fila 3 = mirando a derecha hacia Tongas
            ctx.drawImage(im, col * cw, 3 * ch, cw, ch, px - sz * 0.5, py - sz * 0.55, sz, sz);
            ctx.restore();
          });
        }
      }
    }

    _drawWorld2Warp(ctx, W, H, dt) {
      const u = clamp01(this.t / 1.15);
      this._once('warp2', () => HubSfx.warpJump());
      ctx.fillStyle = '#040614';
      ctx.fillRect(0, 0, W, H);
      drawStarfield(ctx, this.stars, W, H, dt * 60, 1.5);
      const pr = 22 + easeOutCubic(u) * Math.min(W, H) * 0.22;
      const g = ctx.createRadialGradient(W * 0.5, H * 0.45, 8, W * 0.5, H * 0.45, pr);
      g.addColorStop(0, '#00f3ff');
      g.addColorStop(0.6, '#2ed573');
      g.addColorStop(1, '#091a2e');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(W * 0.5, H * 0.45, pr, 0, Math.PI * 2); ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = '900 22px "Orbitron", sans-serif';
      ctx.fillStyle = '#00f3ff';
      ctx.fillText('SALTANDO AL CORAZÓN #2 · RUTA CONCRETADA', W * 0.5, H - 56);
    }
  }

  // ============================================================================
  // EFECTO ESPACIAL DE CABINA EN #title-screen Y #worlds-screen (3D / ÓRBITA)
  // ============================================================================
  let spaceRaf = 0;
  let spaceMouseX = 0, spaceMouseY = 0;
  const worldStars = createStars(110);

  function initBridgeSpaceDecor() {
    window.addEventListener('mousemove', (e) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      spaceMouseX = nx;
      spaceMouseY = ny;

      const bg = document.getElementById('worlds-bridge-bg');
      if (bg) {
        bg.style.transform = `scale(1.07) translate(${(-nx * 14).toFixed(1)}px, ${(-ny * 9).toFixed(1)}px)`;
      }
      const titleBg = document.querySelector('.title-hero-backdrop');
      if (titleBg) {
        titleBg.style.transform = `scale(1.06) translate(${(-nx * 10).toFixed(1)}px, ${(-ny * 7).toFixed(1)}px)`;
      }
      const grid = document.getElementById('hearts-grid');
      if (grid && !document.getElementById('worlds-screen')?.classList.contains('hidden')) {
        grid.style.transform = `rotateX(${(-ny * 4.5).toFixed(2)}deg) rotateY(${(nx * 6.0).toFixed(2)}deg)`;
      }
    });

    const cv = document.getElementById('worlds-space-canvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const step = () => {
      const ws = document.getElementById('worlds-screen');
      if (ws && !ws.classList.contains('hidden')) {
        const w = window.innerWidth || 1280, h = window.innerHeight || 720;
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        ctx.clearRect(0, 0, w, h);
        drawStarfield(ctx, worldStars, w, h, 0.35, 0);

        // Anillos holográficos orbitales del corazón detrás de los 9 planetas
        const t = performance.now() * 0.001;
        ctx.save();
        ctx.translate(w * 0.5 + spaceMouseX * 8, h * 0.52 + spaceMouseY * 5);
        ctx.strokeStyle = 'rgba(0, 243, 255, 0.16)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([7, 9]);
        ctx.beginPath();
        ctx.ellipse(0, 0, w * 0.38, h * 0.25, Math.sin(t * 0.18) * 0.06, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 42, 133, 0.14)';
        ctx.beginPath();
        ctx.ellipse(0, 0, w * 0.26, h * 0.17, -Math.cos(t * 0.22) * 0.08, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      spaceRaf = requestAnimationFrame(step);
    };
    cancelAnimationFrame(spaceRaf);
    spaceRaf = requestAnimationFrame(step);
  }

  // ============================================================================
  // CONEXIÓN CON FLUJOS EXISTENTES DE index.html Y bundle.js
  // ============================================================================
  const director = new RostremkranCineDirector();
  window.RostremkranDirector = director;

  window.pokkeSkipCine = function () {
    director.finish(true);
  };

  window.pokkeReplayFullIntro = function () {
    const worlds = document.getElementById('worlds-screen');
    if (worlds) worlds.classList.add('hidden');
    const title = document.getElementById('title-screen');
    if (title) title.classList.remove('hidden');
    if (window.pokkeGame && window.pokkeGame.audio) {
      window.pokkeGame.audio.playMenuMusic();
    }
    director.start('SPLASH_TO_TITLE', () => {
      const splash = document.getElementById('title-splash-layer');
      const card = document.getElementById('title-content-card');
      if (splash) splash.classList.add('dismissed');
      if (card) {
        card.classList.remove('hidden-splash');
        card.classList.add('title-content-card-visible');
      }
    });
  };

  // Sobrescribe de forma limpia la transición Splash -> Puerta -> Título al hacer clic en el Cristal
  window.pokkeDismissSplash = function (instant) {
    const splash = document.getElementById('title-splash-layer');
    const card = document.getElementById('title-content-card');
    if (!splash || splash.classList.contains('dismissed')) return;
    splash.classList.add('dismissed');
    if (window.pokkeGame && window.pokkeGame.audio) {
      window.pokkeGame.audio.playMenuMusic();
    } else if (typeof audio !== 'undefined' && audio.playMenuMusic) {
      audio.playMenuMusic();
    }
    const showCard = () => {
      if (card) {
        card.classList.remove('hidden-splash');
        card.classList.add('title-content-card-visible');
      }
    };
    if (instant) {
      showCard();
      return;
    }
    director.start('SPLASH_TO_TITLE', showCard);
  };

  function installHubOverrides() {
    if (window._rostremkranOverridesInstalled) return;
    window._rostremkranOverridesInstalled = true;

    const origPlayClicked = window.pokkePlayClicked;
    window.pokkePlayClicked = function () {
      if (window.pokkeGame && window.pokkeGame.audio && window.pokkeGame.audio.playFanConvertedChime) {
        window.pokkeGame.audio.playFanConvertedChime();
      }
      director.start('WALK_TO_PLANETS', () => {
        if (typeof window.pokkeGoToWorlds === 'function') window.pokkeGoToWorlds(false);
        else if (typeof origPlayClicked === 'function') origPlayClicked();
      });
    };

    const origStartL1 = window.pokkeStartLevel1;
    window.pokkeStartLevel1 = function () {
      const launchPadel = () => {
        if (typeof origStartL1 === 'function') origStartL1();
      };
      if (window.__pokkeTestMode || window.__pokkeSkipL1CutsceneOnce) {
        window.__pokkeSkipL1CutsceneOnce = false;
        launchPadel();
        return;
      }
      const dialogue = [
        { speaker: 'POKE', color: '#ff2a85', portKey: 'pokePort', text: '¡Aterrizamos en el Sector 01: Miami! Acá vibra el primer fragmento del Corazón.' },
        { speaker: 'TONGAS', color: '#ffea00', portKey: 'tongasPort', text: '¿Recién estacionan la Rostremkran y ya me desafían? Si quieren el fragmento, ¡ganenmelo en la cancha!' }
      ];
      director.start('WORLD1_ARRIVAL', launchPadel, dialogue);
    };

    const origStartW2 = window.pokkeStartWorld2;
    window.pokkeStartWorld2 = function () {
      if (typeof window._pokkeSyncAlbumClearedFlag === 'function') window._pokkeSyncAlbumClearedFlag();
      let cleared1 = false;
      try { cleared1 = localStorage.getItem('pokke_world1_cleared') === '1'; } catch (_) {}
      const isDevUnlocked = !!(window.__pokkeTestMode || (window.pokkeGame && window.pokkeGame.isTestMode));
      if (!cleared1 && !isDevUnlocked) {
        if (typeof window.pokkeRefreshWorldsLockState === 'function') window.pokkeRefreshWorldsLockState();
        return;
      }
      if (isDevUnlocked) {
        if (typeof origStartW2 === 'function') origStartW2();
        return;
      }
      director.start('WORLD2_WARP', () => {
        if (typeof origStartW2 === 'function') origStartW2();
      });
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      director._buildDOM();
      initBridgeSpaceDecor();
      installHubOverrides();
    });
  } else {
    director._buildDOM();
    initBridgeSpaceDecor();
    installHubOverrides();
  }
  window.addEventListener('load', installHubOverrides);
})(window);
