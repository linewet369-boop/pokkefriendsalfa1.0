// ============================================================================
// js/rostremkran_hub.js — Identidad Visual Espacial, Puente de Mando 3D y
// Cinemáticas del Cómic / Nave Rostremkran (Escenas 0 -> 1 -> 2 -> 3)
// ============================================================================
(function (window) {
  'use strict';

  const ASSETS = {
    crystal: 'assets/sprites/title_crystal.jpg',
    comic: 'assets/sprites/Comic_parteatras.jpeg',
    cockpit: 'assets/bg/cockpit_clean.jpg',
    bridge: 'assets/bg/rostremkram_bridge.jpeg',
    doorClosed: 'assets/intro/corridor_door_closed.jpg',
    doorOpen: 'assets/intro/corridor_door_open.jpg',
    heroShip: 'assets/sprites/rostremkram_ship_clean.png',
    albumLogo: 'assets/sprites/rostremkram_logo_clean.png',
    shipArt: 'assets/portraits/portrait_nave_rostremkran.png',
    shipSprite: 'assets/sprites/nave_rostremkran_clean.png',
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
  function easeInCubic(u) { const c = clamp01(u); return c * c * c; }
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

  function drawRainbowJetTrail(ctx, x, y, len, angleRad, alpha = 1) {
    const t = performance.now() * 0.006;
    const pulse = 0.88 + Math.sin(t) * 0.12;
    const ribbons = [
      { dy: -11, w: 12, c0: 'rgba(255, 42, 133, 0.88)', c1: 'rgba(139, 92, 246, 0)' },
      { dy: -4, w: 11, c0: 'rgba(255, 196, 0, 0.94)', c1: 'rgba(255, 92, 0, 0)' },
      { dy: 3, w: 10, c0: 'rgba(0, 243, 255, 0.95)', c1: 'rgba(56, 189, 248, 0)' },
      { dy: 9, w: 9, c0: 'rgba(168, 85, 247, 0.82)', c1: 'rgba(236, 72, 153, 0)' }
    ];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angleRad);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = clamp01(alpha);
    ribbons.forEach((r, idx) => {
      const rl = len * (0.86 + idx * 0.06) * pulse;
      const g = ctx.createLinearGradient(0, r.dy, rl, r.dy);
      g.addColorStop(0, r.c0);
      g.addColorStop(0.55, r.c0.replace(/0\.[0-9]+\)/, '0.36)'));
      g.addColorStop(1, r.c1);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, r.dy - r.w * 0.35);
      ctx.lineTo(rl, r.dy - r.w * 1.15);
      ctx.lineTo(rl, r.dy + r.w * 1.15);
      ctx.lineTo(0, r.dy + r.w * 0.35);
      ctx.closePath();
      ctx.fill();
    });
    const core = ctx.createRadialGradient(0, 0, 1, 0, 0, 32 * pulse);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.45, 'rgba(0, 243, 255, 0.72)');
    core.addColorStop(1, 'rgba(255, 42, 133, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, 32 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPrismShard(ctx, cx, cy, sz, rot, phase = 0, alpha = 0.92) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;

    const top = { x: 0, y: -sz * 1.35 };
    const right = { x: sz * 0.72, y: -sz * 0.1 };
    const bottom = { x: 0, y: sz * 1.35 };
    const left = { x: -sz * 0.72, y: sz * 0.1 };
    const ridge = { x: Math.sin(phase) * sz * 0.22, y: -sz * 0.08 };

    const facets = [
      { pts: [top, left, ridge], col: 'rgba(186, 230, 253, 0.85)' },
      { pts: [top, ridge, right], col: 'rgba(255, 255, 255, 0.92)' },
      { pts: [left, bottom, ridge], col: 'rgba(0, 243, 255, 0.72)' },
      { pts: [ridge, bottom, right], col: 'rgba(255, 42, 133, 0.78)' }
    ];
    facets.forEach((f) => {
      ctx.fillStyle = f.col;
      ctx.beginPath();
      ctx.moveTo(f.pts[0].x, f.pts[0].y);
      ctx.lineTo(f.pts[1].x, f.pts[1].y);
      ctx.lineTo(f.pts[2].x, f.pts[2].y);
      ctx.closePath();
      ctx.fill();
    });

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.lineWidth = Math.max(1, sz * 0.07);
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(right.x, right.y);
    ctx.lineTo(bottom.x, bottom.y);
    ctx.lineTo(left.x, left.y);
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 234, 0, 0.65)';
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(ridge.x, ridge.y);
    ctx.lineTo(bottom.x, bottom.y);
    ctx.moveTo(left.x, left.y);
    ctx.lineTo(ridge.x, ridge.y);
    ctx.lineTo(right.x, right.y);
    ctx.stroke();
    ctx.restore();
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
        if (this.t >= 3.05) { this.finish(false); return; }
      } else if (this.mode === 'WALK_TO_PLANETS') {
        this._drawWalkToPlanets(ctx, W, H, dt);
        if (this.t >= 1.65) { this.finish(false); return; }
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

      // Sub-fase B (0.72 -> 2.18s): Pasillo 1ra Persona y compuerta blindada ilustrativa abriéndose hacia el espacio
      if (t >= 0.72 && t < 2.24) {
        const u = clamp01((t - 0.72) / 1.46);
        const doorOpen = easeInOut(clamp01((t - 1.02) / 0.86));
        const pushThrough = easeInCubic(clamp01((t - 1.68) / 0.56));
        if (u > 0.06 && u < 0.32) this._once('step1', () => HubSfx.step());
        if (u > 0.22 && u < 0.52) this._once('step2', () => HubSfx.step());
        if (doorOpen > 0.04) this._once('door', () => HubSfx.doorOpen());

        const bobY = Math.sin(u * Math.PI * 3.5) * (1 - doorOpen * 0.75) * 6;
        const zoomF = 1.0 + u * 0.24 + pushThrough * 1.15;
        const alphaOut = t > 2.02 ? clamp01(1 - (t - 2.02) / 0.22) : 1;

        ctx.save();
        ctx.globalAlpha = alphaOut;
        ctx.translate(W * 0.5, H * 0.5 + bobY);
        ctx.scale(zoomF, zoomF);
        ctx.translate(-W * 0.5, -H * 0.5);

        const doorOpenImg = readyImg('doorOpen');
        const doorClosedImg = readyImg('doorClosed');

        // Fondo: pasillo con compuerta abierta hacia nebulosa cian-magenta
        if (doorOpenImg) {
          drawCoverImg(ctx, doorOpenImg, W, H, 1.0, 0, 0, 1);
        }
        drawStarfield(ctx, this.stars, W, H, dt * 60, 0.25 + doorOpen * 0.55);

        //Capa exterior de paredes cerradas y hojas dentro del octágono exacto del mamparo
        if (doorClosedImg && doorOpen < 0.995) {
          const traceOctagon = () => {
            ctx.beginPath();
            ctx.moveTo(W * 0.408, H * 0.280);
            ctx.lineTo(W * 0.592, H * 0.280);
            ctx.lineTo(W * 0.630, H * 0.355);
            ctx.lineTo(W * 0.630, H * 0.656);
            ctx.lineTo(W * 0.594, H * 0.732);
            ctx.lineTo(W * 0.406, H * 0.732);
            ctx.lineTo(W * 0.370, H * 0.656);
            ctx.lineTo(W * 0.370, H * 0.355);
            ctx.closePath();
          };

          // Todo el pasillo fuera del octágono se crossfada suave hacia la iluminación abierta
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, W, H);
          ctx.moveTo(W * 0.408, H * 0.280);
          ctx.lineTo(W * 0.592, H * 0.280);
          ctx.lineTo(W * 0.630, H * 0.355);
          ctx.lineTo(W * 0.630, H * 0.656);
          ctx.lineTo(W * 0.594, H * 0.732);
          ctx.lineTo(W * 0.406, H * 0.732);
          ctx.lineTo(W * 0.370, H * 0.656);
          ctx.lineTo(W * 0.370, H * 0.355);
          ctx.closePath();
          ctx.clip('evenodd');
          drawCoverImg(ctx, doorClosedImg, W, H, 1.0, 0, 0, 1 - doorOpen * 0.94);
          ctx.restore();

          // Hojas reales izquierda y derecha deslizándose estrictamente dentro del marco octagonal
          const slide = doorOpen * (W * 0.142);
          ctx.save();
          traceOctagon();
          ctx.clip();

          // Hoja izquierda
          ctx.save();
          ctx.translate(-slide, 0);
          ctx.beginPath();
          ctx.rect(0, 0, W * 0.5 + 1, H);
          ctx.clip();
          drawCoverImg(ctx, doorClosedImg, W, H, 1.0, 0, 0, 1);
          ctx.restore();

          // Hoja derecha
          ctx.save();
          ctx.translate(slide, 0);
          ctx.beginPath();
          ctx.rect(W * 0.5 - 1, 0, W * 0.5 + 2, H);
          ctx.clip();
          drawCoverImg(ctx, doorClosedImg, W, H, 1.0, 0, 0, 1);
          ctx.restore();

          // Borde metálico brillante en los cantos interiores de separación
          if (doorOpen > 0.02) {
            ctx.strokeStyle = 'rgba(0, 243, 255, 0.78)';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(W * 0.5 - slide, H * 0.27);
            ctx.lineTo(W * 0.5 - slide, H * 0.74);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(255, 42, 133, 0.78)';
            ctx.beginPath();
            ctx.moveTo(W * 0.5 + slide, H * 0.27);
            ctx.lineTo(W * 0.5 + slide, H * 0.74);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Haz prismático saliendo por la rendija central al separarse el sello
        if (doorOpen > 0.03) {
          const seamHalfW = Math.max(8, doorOpen * W * 0.24);
          const beam = ctx.createRadialGradient(W * 0.5, H * 0.46, 4, W * 0.5, H * 0.46, Math.max(W, H) * (0.28 + pushThrough * 0.45));
          beam.addColorStop(0, `rgba(255, 255, 255, ${(0.45 + doorOpen * 0.45).toFixed(2)})`);
          beam.addColorStop(0.28, `rgba(0, 243, 255, ${(doorOpen * 0.36).toFixed(2)})`);
          beam.addColorStop(0.62, `rgba(255, 42, 133, ${(doorOpen * 0.18).toFixed(2)})`);
          beam.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = beam;
          ctx.fillRect(W * 0.5 - seamHalfW * 1.8, 0, seamHalfW * 3.6, H);
          ctx.restore();
        }
        ctx.restore();
      }

      // Sub-fase C (2.02 -> 3.05s): Ingreso a cabina limpia ROSTREMKRAM + Nave heroica entrando en vuelo
      if (t >= 2.02) {
        this._once('boom', () => HubSfx.revealBoom());
        const u = clamp01((t - 2.02) / 1.03);
        const cockpitImg = readyImg('cockpit');
        const camZoom = 1.12 - easeOutCubic(u) * 0.06;
        if (cockpitImg) {
          drawCoverImg(ctx, cockpitImg, W, H, camZoom, 0, 0, easeOutCubic(Math.min(1, u * 1.4)));
        }
        drawStarfield(ctx, this.stars, W, H, dt * 60, 0.18);

        // Destello inicial cian-blanco al cruzar el umbral espacial
        if (u < 0.34) {
          const fAlpha = (1 - u / 0.34) * 0.85;
          ctx.fillStyle = `rgba(224, 247, 255, ${fAlpha.toFixed(2)})`;
          ctx.fillRect(0, 0, W, H);
        }

      // Vuelo de entrada de la Nave Rostremkram transparente hacia su posición en cabina
        const heroShip = readyImg('heroShip');
        const fly = easeOutCubic(u);
        const shipX = W * (0.94 - fly * 0.17);
        const shipY = H * (0.36 + fly * 0.21);
        const shipW = Math.min(340, W * 0.26) * (0.74 + fly * 0.26);
        if (heroShip) {
          const shipH = shipW * (heroShip.naturalHeight / Math.max(1, heroShip.naturalWidth));
          const rot = -0.07 + fly * 0.04;
          drawRainbowJetTrail(ctx, shipX + shipW * 0.19, shipY - shipH * 0.30, shipW * 0.92, -0.52 + rot, fly);
          drawRainbowJetTrail(ctx, shipX + shipW * 0.34, shipY - shipH * 0.21, shipW * 0.86, -0.50 + rot, fly);
          ctx.save();
          ctx.translate(shipX, shipY);
          ctx.rotate(rot);
          ctx.globalAlpha = Math.min(1, u * 2.2);
          ctx.drawImage(heroShip, -shipW * 0.5, -shipH * 0.5, shipW, shipH);
          ctx.restore();
        }
      }
    }

    // ==========================================================================
    // SECUENCIA 2: Tocar JUGAR -> Atravesar la compuerta hacia el Puente 3D
    // ==========================================================================
    _drawWalkToPlanets(ctx, W, H, dt) {
      const u = easeInOut(this.t / 1.65);
      if (u > 0.05) this._once('w1', () => HubSfx.step());
      if (u > 0.35) this._once('w2', () => HubSfx.step());
      if (u > 0.65) this._once('warp', () => HubSfx.warpJump());

      ctx.fillStyle = '#040614';
      ctx.fillRect(0, 0, W, H);

      const doorOpenImg = readyImg('doorOpen');
      const bridgeImg = readyImg('bridge');
      const bob = Math.sin(u * Math.PI * 4) * 5 * (1 - u * 0.6);

      if (u < 0.56 && doorOpenImg) {
        const pDoor = u / 0.56;
        drawCoverImg(ctx, doorOpenImg, W, H, 1.15 + easeInCubic(pDoor) * 1.45, 0, bob, 1 - pDoor * 0.55);
      }
      if (bridgeImg && u > 0.28) {
        const pBr = easeOutCubic(clamp01((u - 0.28) / 0.72));
        drawCoverImg(ctx, bridgeImg, W, H, 1.18 - pBr * 0.12, 0, bob * 0.3, pBr);
      }
      drawStarfield(ctx, this.stars, W, H, dt * 60, u * 0.95);

      // Proyección prismática y órbita 3D encendiéndose sobre la mesa holográfica
      if (u > 0.34) {
        const p = easeOutCubic((u - 0.34) / 0.66);
        const cx = W * 0.5, cy = H * 0.45;
        const beamG = ctx.createRadialGradient(cx, H * 0.72, 10, cx, cy, W * 0.38);
        beamG.addColorStop(0, `rgba(0, 243, 255, ${(p * 0.42).toFixed(2)})`);
        beamG.addColorStop(0.55, `rgba(255, 42, 133, ${(p * 0.20).toFixed(2)})`);
        beamG.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = beamG;
        ctx.fillRect(0, 0, W, H);

        ctx.strokeStyle = `rgba(0, 243, 255, ${(0.58 * p).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, W * 0.32 * p, H * 0.14 * p, 0, 0, Math.PI * 2);
        ctx.stroke();

        const cols = ['#00f3ff','#ff2a85','#ffea00','#c084fc','#ff3838','#38bdf8','#2ed573','#fb923c','#f43f5e'];
        for (let i = 0; i < 9; i++) {
          const ang = (Math.PI * 2 * i) / 9 + u * 2.1;
          const ox = cx + Math.cos(ang) * W * 0.32 * p;
          const oy = cy + Math.sin(ang) * H * 0.14 * p;
          const depth = (Math.sin(ang) + 1) * 0.5;
          ctx.fillStyle = cols[i];
          ctx.beginPath();
          ctx.arc(ox, oy, (4 + depth * 7) * p, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = '900 16px "Orbitron", sans-serif';
      ctx.fillStyle = '#bae6fd';
      ctx.fillText('INICIALIZANDO PROYECTOR HOLOGRÁFICO 3D · 9 PLANETAS CORAZÓN', W * 0.5, H - 28);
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

        // Helper limpio Rostremkram Astro-Crew para escena de aterrizaje (sin sprites del Juego 2)
        const drawRostremAstro = (px, py, sc, opts) => {
          ctx.save();
          ctx.translate(px, py);
          ctx.scale(sc, sc);
          ctx.fillStyle = 'rgba(0,0,0,0.42)';
          ctx.beginPath(); ctx.ellipse(0, 2, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#090b10'; ctx.lineWidth = 8.5; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(-6, -24); ctx.lineTo(-8, -2); ctx.moveTo(6, -24); ctx.lineTo(8, -2); ctx.stroke();
          ctx.strokeStyle = opts.legCol || opts.suit; ctx.lineWidth = 5.5;
          ctx.beginPath(); ctx.moveTo(-6, -24); ctx.lineTo(-8, -2); ctx.moveTo(6, -24); ctx.lineTo(8, -2); ctx.stroke();
          ctx.fillStyle = '#090b10'; ctx.beginPath(); ctx.roundRect(-14, -52, 28, 30, 8); ctx.fill();
          ctx.fillStyle = opts.suit; ctx.beginPath(); ctx.roundRect(-12, -50, 24, 26, 6); ctx.fill();
          if (opts.trim) { ctx.fillStyle = opts.trim; ctx.fillRect(-10, -48, 20, 5); }
          if (opts.strap) {
            ctx.fillStyle = opts.strap;
            ctx.fillRect(-9, -50, 4, 26); ctx.fillRect(5, -50, 4, 26);
          }
          ctx.fillStyle = '#090b10'; ctx.beginPath(); ctx.arc(0, -63, 12.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = opts.skin; ctx.beginPath(); ctx.arc(0, -63, 10.5, 0, Math.PI * 2); ctx.fill();
          if (opts.hair) {
            ctx.fillStyle = opts.hair;
            ctx.beginPath(); ctx.arc(0, -66, 11.2, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
          }
          if (opts.headband) {
            ctx.fillStyle = opts.headband; ctx.fillRect(-11, -69, 22, 4);
            ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(0, -67, 2.6, 0, Math.PI * 2); ctx.fill();
          }
          if (opts.cap) {
            ctx.fillStyle = opts.cap; ctx.beginPath(); ctx.arc(0, -66, 11.5, Math.PI, 0); ctx.fill();
            ctx.fillStyle = '#d97706'; ctx.fillRect(-6, -68, 12, 3);
          }
          if (opts.beard) {
            ctx.fillStyle = opts.hair; ctx.beginPath(); ctx.arc(0, -59, 9.2, 0, Math.PI); ctx.fill();
          }
          ctx.restore();
        };

        // Tongas esperando del lado derecho de la cancha
        drawRostremAstro(W * 0.75, H * 0.69, Math.min(1.45, H / 520), {
          skin: '#e2a57c', suit: '#151b2b', legCol: '#e2a57c', strap: '#f8fafc', hair: '#291a12'
        });

        // Nave Rostremkran descendiendo e iluminando el lado izquierdo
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

        // Desembarco de los 5 astronautas Rostremkram hacia el partido de Pádel 3D (u >= 0.60)
        if (u >= 0.60) {
          const walkP = easeOutCubic((u - 0.60) / 0.40);
          const crew = [
            { ox: 92, oy: 42, skin: '#ebb18a', suit: '#dc2626', legCol: '#172554', trim: '#facc15', hair: null },
            { ox: 50, oy: 14, skin: '#e6ae88', suit: '#0d9488', legCol: '#0f294a', trim: '#00f3ff', hair: '#3b2316' },
            { ox: 36, oy: 66, skin: '#22d3ee', suit: '#f1f5f9', legCol: '#2563eb', trim: '#2563eb', hair: '#0f172a', headband: '#f8fafc' },
            { ox: -10, oy: 28, skin: '#dfa47d', suit: '#4d5e3a', legCol: '#4d5e3a', trim: '#f97316', hair: '#291c16', cap: '#1e293b' },
            { ox: -18, oy: 74, skin: '#dfa17b', suit: '#78552b', legCol: '#4d6342', trim: '#f97316', hair: '#3e2414', beard: true }
          ];
          const scCrew = Math.min(1.22, H / 590);
          crew.forEach((m, idx) => {
            const hop = walkP < 0.96 ? Math.abs(Math.sin(t * 11 + idx * 1.4)) * 4 : 0;
            const px = landX - 16 + (m.ox + 58) * walkP;
            const py = landY + 24 + m.oy * walkP - hop;
            ctx.save();
            ctx.globalAlpha = Math.min(1, (walkP - idx * 0.05) * 3.5);
            drawRostremAstro(px, py, scCrew, m);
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
  // EFECTO ESPACIAL DE CABINA (#title-space-canvas) Y CARRUSEL 3D DE LOS 9 PLANETAS
  // ============================================================================
  let spaceRaf = 0;
  let spaceMouseX = 0, spaceMouseY = 0;
  const titleStars = createStars(95);
  const worldStars = createStars(120);

  const TITLE_SHARDS = [
    { rx: 0.17, ry: 0.24, sz: 24, spd: 0.95, ph: 0.2 },
    { rx: 0.10, ry: 0.47, sz: 17, spd: 1.25, ph: 1.7 },
    { rx: 0.27, ry: 0.77, sz: 16, spd: 1.1, ph: 2.9 },
    { rx: 0.71, ry: 0.84, sz: 17, spd: 1.05, ph: 4.1 },
    { rx: 0.67, ry: 0.44, sz: 19, spd: 1.3, ph: 5.0 },
    { rx: 0.87, ry: 0.76, sz: 15, spd: 1.15, ph: 3.4 }
  ];

  const WORLDS_3D_CATALOG = [
    { world: 1, title: 'MIAMI DESPEDIDA', sub: 'Pádel 3D · 5 Héroes vs Tongas', lore: 'Sector 01 · Miami Despedida — Duelo 3D de Pádel Cósmico contra Tongas para desbloquear Ruta Concretada.', cA: '#38bdf8', cB: '#0284c7', cC: '#ff2a85', crys: '#00f3ff', ring: true, ringCol: 'rgba(165,243,252,0.68)' },
    { world: 2, title: 'RUTA CONCRETADA', sub: 'Survivor GBA · Track 03', lore: 'Sector 02 · Ruta Concretada — Supervivencia GBA frente al Coloso del Silencio.', cA: '#fb7185', cB: '#be123c', cC: '#2ed573', crys: '#ff2a85', ring: true, ringCol: 'rgba(251,113,133,0.65)' },
    { world: 3, title: 'DANCING IN LIGHTS', sub: 'Nebulosa Luminosa · Próximamente', lore: 'Sector 03 · Dancing in the Lights — Próximo juego en desarrollo.', cA: '#fde047', cB: '#ea580c', cC: '#22c55e', crys: '#4ade80', ring: false },
    { world: 4, title: 'DESPERTAR SIN MÍ', sub: 'Núcleo Sombras · Próximamente', lore: 'Sector 04 · Despertar sin mí — Próximo juego en desarrollo.', cA: '#c084fc', cB: '#581c87', cC: '#94a3b8', crys: '#fbbf24', ring: false },
    { world: 5, title: 'EL FIN SERÁ', sub: 'Duelo Serafín · Próximamente', lore: 'Sector 05 · El Fin Será — Próximo juego en desarrollo.', cA: '#f472b6', cB: '#701a75', cC: '#fbbf24', crys: '#c084fc', ring: true, ringCol: 'rgba(232,121,249,0.5)' },
    { world: 6, title: 'CONSTELACIÓN TEATRAL', sub: 'Teatro Flotante · Próximamente', lore: 'Sector 06 · Constelación Teatral — Próximo juego en desarrollo.', cA: '#60a5fa', cB: '#1d4ed8', cC: '#f43f5e', crys: '#f43f5e', ring: false },
    { world: 7, title: 'CAMALEÓN SIN COLOR', sub: 'Mundo Monocromo · Próximamente', lore: 'Sector 07 · Camaleón sin Color — Próximo juego en desarrollo.', cA: '#5eead4', cB: '#0f766e', cC: '#64748b', crys: '#38bdf8', ring: false },
    { world: 8, title: 'RITUAL EN LLAMAS', sub: 'Volcán Sagrado · Próximamente', lore: 'Sector 08 · Ritual en Llamas — Próximo juego en desarrollo.', cA: '#fb923c', cB: '#991b1b', cC: '#fde047', crys: '#fb923c', ring: true, ringCol: 'rgba(251,146,60,0.52)' },
    { world: 9, title: 'HELP ME', sub: 'Corazón Final · Próximamente', lore: 'Sector 09 · Help Me — Desenlace Final de Rostremkram.', cA: '#f43f5e', cB: '#312e81', cC: '#e879f9', crys: '#e2e8f0', ring: true, ringCol: 'rgba(196,181,253,0.55)' }
  ];

  function isWorldUnlocked(worldNum) {
    if (worldNum === 1) return true;
    if (worldNum === 2) {
      let cleared1 = false;
      try { cleared1 = localStorage.getItem('pokke_world1_cleared') === '1'; } catch (_) {}
      const isDev = !!(window.__pokkeTestMode || (window.pokkeGame && window.pokkeGame.isTestMode));
      return cleared1 || isDev;
    }
    return false;
  }

  function createAlbumStars(count) {
    const palette = ['#ffffff', '#e2e8f0', '#bae6fd', '#fde68a', '#fbcfe8'];
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.55 + Math.random() * 1.15,
        phase: Math.random() * Math.PI * 2,
        spd: 1.1 + Math.random() * 2.2,
        col: palette[i % palette.length],
        cross: i % 14 === 0
      });
    }
    return arr;
  }

  const albumVoidStars = createAlbumStars(165);

  function drawLensFlareStar(ctx, x, y, size, rot, colorA = '#ffffff', colorB = '#ff9a3c', alpha = 0.9) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;

    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.72);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.28, colorB);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.72, 0, Math.PI * 2);
    ctx.fill();

    // Agujas finas horizontal y vertical
    ctx.fillStyle = colorA;
    for (const ang of [0, Math.PI * 0.5]) {
      ctx.save();
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(-size, 0);
      ctx.quadraticCurveTo(0, -size * 0.08, size, 0);
      ctx.quadraticCurveTo(0, size * 0.08, -size, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawAlbumRainbowBeam(ctx, cx, cy, w, h, t) {
    const pulse = 0.92 + Math.sin(t * 1.7) * 0.08;
    const angle = -0.73; // diagonal exacto de tapa del disco (arriba-derecha a abajo-izquierda)
    const span = Math.hypot(w, h) * 1.25;
    const bw = 54 * pulse;

    ctx.save();
    ctx.translate(cx, cy + h * 0.03);
    ctx.rotate(angle);
    ctx.globalCompositeOperation = 'lighter';

    // Halo espectral transversal idéntico al rayo arcoíris de la portada ROSTREMKRAM
    const grad = ctx.createLinearGradient(0, -bw * 1.6, 0, bw * 1.6);
    grad.addColorStop(0.00, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(0.22, 'rgba(56, 189, 248, 0.20)');
    grad.addColorStop(0.35, 'rgba(59, 130, 246, 0.52)');
    grad.addColorStop(0.45, 'rgba(45, 212, 191, 0.48)');
    grad.addColorStop(0.53, 'rgba(255, 224, 120, 0.88)');
    grad.addColorStop(0.60, 'rgba(255, 115, 36, 0.82)');
    grad.addColorStop(0.72, 'rgba(225, 29, 72, 0.36)');
    grad.addColorStop(0.86, 'rgba(126, 34, 206, 0.14)');
    grad.addColorStop(1.00, 'rgba(0, 0, 0, 0)');

    // Desvanecimiento longitudinal en los extremos
    ctx.fillStyle = grad;
    ctx.fillRect(-span * 0.5, -bw * 1.6, span, bw * 3.2);

    // Filamento paralelo cian superior izquierdo (como en los cañones de la tapa)
    const cianRay = ctx.createLinearGradient(0, -bw * 1.2, 0, -bw * 0.65);
    cianRay.addColorStop(0, 'rgba(0, 0, 0, 0)');
    cianRay.addColorStop(0.5, 'rgba(0, 210, 255, 0.42)');
    cianRay.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = cianRay;
    ctx.fillRect(-span * 0.5, -bw * 1.2, span, bw * 0.65);
    ctx.restore();
  }

  function renderTitleSpaceFrame(cv, t) {
    const ts = document.getElementById('title-screen');
    const splash = document.getElementById('title-splash-layer');
    if (!ts || ts.classList.contains('hidden')) return;
    if (splash && !splash.classList.contains('dismissed')) return;

    const w = window.innerWidth || 1280, h = window.innerHeight || 720;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    // Fondo cósmico oscuro + sutil polvo de galaxia como la tapa oficial
    ctx.fillStyle = '#020206';
    ctx.fillRect(0, 0, w, h);

    const nebA = ctx.createRadialGradient(w * 0.80, h * 0.16, 10, w * 0.80, h * 0.16, w * 0.34);
    nebA.addColorStop(0, 'rgba(139, 92, 246, 0.13)');
    nebA.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = nebA;
    ctx.fillRect(0, 0, w, h);

    const nebB = ctx.createRadialGradient(w * 0.16, h * 0.84, 10, w * 0.16, h * 0.84, w * 0.30);
    nebB.addColorStop(0, 'rgba(56, 189, 248, 0.11)');
    nebB.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = nebB;
    ctx.fillRect(0, 0, w, h);

    // Estrellas finas estáticas con parpadeo sutil + destellos de cruz 4 puntas
    albumVoidStars.forEach((s) => {
      const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.spd + s.phase));
      const sx = s.x * w - spaceMouseX * (s.r * 2.5);
      const sy = s.y * h - spaceMouseY * (s.r * 1.8);
      if (s.cross) {
        drawLensFlareStar(ctx, sx, sy, 8 + tw * 5, 0, s.col, '#38bdf8', tw * 0.65);
      } else {
        ctx.fillStyle = s.col;
        ctx.globalAlpha = tw * 0.88;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.globalAlpha = 1;

    const ship = readyImg('heroShip');
    const bx = w * 0.50 - spaceMouseX * 8;
    const by = h * 0.515 + Math.sin(t * 1.15) * 4.5 - spaceMouseY * 5;

    // Rayo arcoíris prismático diagonal pasando exactamente DETRÁS de la Nave Rostremkram
    drawAlbumRainbowBeam(ctx, bx, by, w, h, t);

    // Nave cristalina fiel a la tapa del disco y al video
    if (ship) {
      const maxH = Math.min(h * 0.47, 360);
      const maxW = Math.min(w * 0.58, 560);
      const ar = ship.naturalWidth / Math.max(1, ship.naturalHeight);
      let sw = maxH * ar, sh = maxH;
      if (sw > maxW) { sw = maxW; sh = sw / ar; }
      const tilt = Math.sin(t * 0.8) * 0.014 - spaceMouseX * 0.015;

      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(tilt);
      ctx.shadowColor = 'rgba(56, 189, 248, 0.28)';
      ctx.shadowBlur = 18;
      ctx.drawImage(ship, -sw * 0.5, -sh * 0.5, sw, sh);
      ctx.restore();

      // Destellos solares idénticos a los puntos prismáticos del ala y aleta dorsal en la tapa
      const p1 = 0.72 + 0.28 * Math.sin(t * 2.6);
      drawLensFlareStar(ctx, bx + sw * 0.415, by + sh * 0.245, 22 * p1, t * 0.15, '#ffffff', '#ff7b29', 0.92 * p1);
      const p2 = 0.68 + 0.32 * Math.cos(t * 2.2);
      drawLensFlareStar(ctx, bx + sw * 0.075, by - sh * 0.315, 16 * p2, -t * 0.12, '#ffffff', '#ffd166', 0.86 * p2);
    }
  }

  // ============================================================================
  // CARRRUSEL ORBITAL 3D INTERACTIVO DE LOS 9 PLANETAS CORAZÓN
  // ============================================================================
  const worlds3DState = {
    angle: 0,         // índice continuo (0 = Mundo 1 centrado al frente)
    targetAngle: 0,
    activeIndex: 0,
    dragging: false,
    dragStartX: 0,
    dragStartAngle: 0,
    dragMoved: false,
    hitSpheres: []
  };

  function wrapOrbitIndex(raw) {
    const n = WORLDS_3D_CATALOG.length;
    return ((Math.round(raw) % n) + n) % n;
  }

  function syncWorldsHudToIndex(idx) {
    worlds3DState.activeIndex = idx;
    const item = WORLDS_3D_CATALOG[idx];
    if (!item) return;
    const unlocked = isWorldUnlocked(item.world);

    const secEl = document.getElementById('worlds-active-sector');
    const ttlEl = document.getElementById('worlds-active-title');
    const loreEl = document.getElementById('worlds-mission-readout');
    const launchBtn = document.getElementById('btn-worlds-launch');

    if (secEl) secEl.textContent = `SECTOR 0${item.world}`;
    if (ttlEl) ttlEl.textContent = item.title;
    if (loreEl) loreEl.innerHTML = `<span>🛸 ${item.lore}</span>`;
    if (launchBtn) {
      launchBtn.classList.toggle('is-locked', !unlocked);
      if (item.world === 1) launchBtn.textContent = '▶ DESPEGAR A MIAMI';
      else if (item.world === 2 && unlocked) launchBtn.textContent = '▶ INICIAR SURVIVOR';
      else if (item.world === 2) launchBtn.textContent = '🔒 VENCE EL SECTOR 01';
      else launchBtn.textContent = '🔒 PRÓXIMAMENTE';
    }

    document.querySelectorAll('#hearts-grid .heart-world-card').forEach((card) => {
      const w = parseInt(card.getAttribute('data-world'), 10);
      card.classList.toggle('is-selected', w === item.world);
    });
  }

  function launchWorldByNumber(worldNum) {
    if (worldNum === 1 && typeof window.pokkeStartLevel1 === 'function') {
      window.pokkeStartLevel1();
      return true;
    }
    if (worldNum === 2 && isWorldUnlocked(2) && typeof window.pokkeStartWorld2 === 'function') {
      window.pokkeStartWorld2();
      return true;
    }
    return false;
  }

  function drawHoloGalaxyCore(ctx, cx, cy, rx, ry, t) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalCompositeOperation = 'lighter';

    const nebG = ctx.createRadialGradient(0, 0, 4, 0, 0, rx * 0.56);
    nebG.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    nebG.addColorStop(0.24, 'rgba(0, 243, 255, 0.55)');
    nebG.addColorStop(0.55, 'rgba(192, 132, 252, 0.24)');
    nebG.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = nebG;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.56, ry * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    // Brazos espirales de la galaxia holográfica proyectada
    ctx.scale(1, ry / Math.max(1, rx));
    for (let arm = 0; arm < 3; arm++) {
      const baseA = (arm * Math.PI * 2) / 3 + t * 0.42;
      ctx.beginPath();
      for (let s = 0; s <= 26; s++) {
        const f = s / 26;
        const ang = baseA + f * 3.1;
        const rad = 10 + f * rx * 0.48;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = arm % 2 === 0 ? 'rgba(0, 243, 255, 0.34)' : 'rgba(255, 42, 133, 0.26)';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHoloPlanet3D(ctx, p, emitterX, emitterY, t) {
    const { item, px, py, r, isFrontFocus, unlocked, idx } = p;
    const crysY = py - r * 1.48 + Math.sin(t * 2.4 + idx) * 4;
    const crysR = Math.max(8, r * 0.34);

    // Rayo vertical desde la mesa holográfica hasta el planeta
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const rayG = ctx.createLinearGradient(px, py, emitterX, emitterY);
    rayG.addColorStop(0, isFrontFocus ? 'rgba(0, 243, 255, 0.30)' : 'rgba(56, 189, 248, 0.08)');
    rayG.addColorStop(1, 'rgba(0, 243, 255, 0)');
    ctx.fillStyle = rayG;
    ctx.beginPath();
    ctx.moveTo(px - r * 0.55, py + r * 0.4);
    ctx.lineTo(px + r * 0.55, py + r * 0.4);
    ctx.lineTo(emitterX + 18, emitterY);
    ctx.lineTo(emitterX - 18, emitterY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Mitad trasera del anillo orbital planetario
    if (item.ring) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-0.24);
      ctx.strokeStyle = unlocked ? item.ringCol : 'rgba(203, 213, 225, 0.34)';
      ctx.lineWidth = Math.max(2, r * 0.14);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.56, r * 0.42, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Esfera 3D luminosa con textura cromática y relieve esférico real
    ctx.save();
    const orbAlpha = unlocked ? (0.82 + p.depth * 0.18) : (0.58 + p.depth * 0.26);
    ctx.globalAlpha = orbAlpha;

    // Halo atmosférico externo
    const halo = ctx.createRadialGradient(px, py, r * 0.82, px, py, r * 1.48);
    halo.addColorStop(0, item.cA);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(px, py, r * 1.48, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.clip();

    // Base esférica iluminada ampliamente desde arriba-izquierda
    const sph = ctx.createRadialGradient(px - r * 0.32, py - r * 0.34, r * 0.16, px, py, r * 1.05);
    sph.addColorStop(0, '#ffffff');
    sph.addColorStop(0.24, item.cA);
    sph.addColorStop(0.76, item.cB);
    sph.addColorStop(1, '#111833');
    ctx.fillStyle = sph;
    ctx.fillRect(px - r, py - r, r * 2, r * 2);

    // Bandas rotatorias y manchas atmosféricas para rotación 3D palpable
    const spin = (t * 0.42 + idx * 0.85) % (Math.PI * 2);
    for (let b = -2; b <= 2; b++) {
      const by = py + b * r * 0.29;
      const sx = px + Math.sin(spin + b * 0.95) * r * 0.50;
      ctx.fillStyle = b % 2 === 0 ? item.cC : 'rgba(255,255,255,0.42)';
      ctx.globalAlpha = orbAlpha * (b % 2 === 0 ? 0.48 : 0.26);
      ctx.beginPath();
      ctx.ellipse(sx, by, r * 0.82, Math.max(2.2, r * 0.15), 0.12, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sombra terminadora diagonal suave solo en el cuarto inferior derecho
    ctx.globalAlpha = orbAlpha;
    const term = ctx.createLinearGradient(px - r * 0.75, py - r * 0.75, px + r * 0.95, py + r * 0.95);
    term.addColorStop(0, 'rgba(255,255,255,0.16)');
    term.addColorStop(0.55, 'rgba(0,0,0,0)');
    term.addColorStop(1, 'rgba(4,7,24,0.62)');
    ctx.fillStyle = term;
    ctx.fillRect(px - r, py - r, r * 2, r * 2);

    // Malla holográfica sutil si está sellado (sin oscurecer el color del planeta)
    if (!unlocked) {
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.24)';
      ctx.lineWidth = 1;
      for (let g = -1; g <= 1; g++) {
        ctx.beginPath();
        ctx.ellipse(px, py, Math.max(4, Math.abs(Math.cos(g * 0.55)) * r * 0.85), r, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Mitad delantera del anillo orbital (cruza DELANTE del planeta = 3D real)
    if (item.ring) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-0.24);
      ctx.strokeStyle = unlocked ? item.ringCol : 'rgba(226, 232, 240, 0.42)';
      ctx.lineWidth = Math.max(2.2, r * 0.14);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.56, r * 0.42, 0, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
    }

    // Diamante de cristal prismático 3D flotando sobre cada planeta
    drawPrismShard(ctx, px, crysY, crysR, Math.sin(t * 1.5 + idx) * 0.16, t * 1.9 + idx, unlocked ? 0.96 : 0.65);

    // Retícula holográfica y etiqueta legible si es el planeta enfocado al frente
    if (isFrontFocus) {
      ctx.save();
      ctx.strokeStyle = unlocked ? '#00f3ff' : '#cbd5e1';
      ctx.lineWidth = 2;
      const br = r * 1.24;
      const len = Math.max(9, r * 0.28);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.moveTo(px + sx * (br - len), py + sy * br);
        ctx.lineTo(px + sx * br, py + sy * br);
        ctx.lineTo(px + sx * br, py + sy * (br - len));
        ctx.stroke();
      });
      const lbl = `0${item.world} · ${item.title}`;
      ctx.font = '900 11px "Orbitron", sans-serif';
      const tw = ctx.measureText(lbl).width + 20;
      const ly = py + r + 16;
      ctx.fillStyle = 'rgba(4, 8, 24, 0.84)';
      ctx.strokeStyle = unlocked ? 'rgba(0, 243, 255, 0.65)' : 'rgba(148, 163, 184, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(px - tw * 0.5, ly - 11, tw, 18, 9);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = unlocked ? '#ffea00' : '#f1f5f9';
      ctx.fillText(lbl, px, ly + 2);
      ctx.restore();
    } else if (!unlocked && p.depth > 0.45) {
      ctx.save();
      ctx.fillStyle = 'rgba(4, 8, 22, 0.78)';
      ctx.beginPath();
      ctx.arc(px + r * 0.65, py + r * 0.65, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText('🔒', px + r * 0.65, py + r * 0.65 + 3.5);
      ctx.restore();
    }
  }

  function renderWorlds3DFrame(cv, t) {
    const ws = document.getElementById('worlds-screen');
    if (!ws || ws.classList.contains('hidden')) return;

    const w = window.innerWidth || 1280, h = window.innerHeight || 720;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    drawStarfield(ctx, worldStars, w, h, 0.28, 0);

    // Interpolación elástica hacia el planeta objetivo cuando no se arrastra
    if (!worlds3DState.dragging) {
      worlds3DState.angle += (worlds3DState.targetAngle - worlds3DState.angle) * 0.14;
      const nearest = wrapOrbitIndex(worlds3DState.targetAngle);
      if (nearest !== worlds3DState.activeIndex) syncWorldsHudToIndex(nearest);
    }

    const cx = w * 0.50 + spaceMouseX * 8;
    const cy = h * 0.405 + spaceMouseY * 5;
    const emitterX = w * 0.50 + spaceMouseX * 4;
    const emitterY = h * 0.72;
    const rx = Math.min(w * 0.35, 440);
    const ry = Math.min(h * 0.122, 96);

    // Anillos orbitales base del emisor holográfico
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(0, 243, 255, 0.24)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 9]);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 42, 133, 0.16)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.72, ry * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    const N = WORLDS_3D_CATALOG.length;
    const list = WORLDS_3D_CATALOG.map((item, idx) => {
      const stepAng = (Math.PI * 2) / N;
      const theta = Math.PI * 0.5 + (idx - worlds3DState.angle) * stepAng;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const depth = (sinT + 1) * 0.5;
      const px = cx + cosT * rx;
      const py = cy + sinT * ry;
      const r = (20 + depth * 28) * Math.min(1.12, Math.max(0.75, w / 1280));
      let diff = ((idx - worlds3DState.angle) % N + N) % N;
      if (diff > N * 0.5) diff -= N;
      const isFrontFocus = Math.abs(diff) < 0.36;
      return { item, idx, theta, z: sinT, depth, px, py, r, diff, isFrontFocus, unlocked: isWorldUnlocked(item.world) };
    });

    const sorted = list.slice().sort((a, b) => a.z - b.z);
    worlds3DState.hitSpheres = sorted.slice().reverse(); // frente-hacia-atrás para clic exacto

    sorted.filter((p) => p.z < 0).forEach((p) => drawHoloPlanet3D(ctx, p, emitterX, emitterY, t));
    drawHoloGalaxyCore(ctx, cx, cy, rx, ry, t);
    sorted.filter((p) => p.z >= 0).forEach((p) => drawHoloPlanet3D(ctx, p, emitterX, emitterY, t));
  }

  window.PokkeWorlds3D = {
    select(worldNum, instant = false) {
      const targetIdx = Math.max(0, Math.min(8, (worldNum | 0) - 1));
      const curMod = wrapOrbitIndex(worlds3DState.targetAngle);
      let delta = targetIdx - curMod;
      if (delta > 4) delta -= 9;
      if (delta < -4) delta += 9;
      worlds3DState.targetAngle += delta;
      if (instant) worlds3DState.angle = worlds3DState.targetAngle;
      syncWorldsHudToIndex(targetIdx);
      if (!instant) HubSfx.step();
    },
    step(delta) {
      worlds3DState.targetAngle += delta;
      const idx = wrapOrbitIndex(worlds3DState.targetAngle);
      syncWorldsHudToIndex(idx);
      HubSfx.step();
    },
    launchActive() {
      const item = WORLDS_3D_CATALOG[worlds3DState.activeIndex];
      if (!item) return;
      launchWorldByNumber(item.world);
    },
    refresh() {
      syncWorldsHudToIndex(worlds3DState.activeIndex);
    }
  };

  function initBridgeSpaceDecor() {
    window.addEventListener('mousemove', (e) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      spaceMouseX = nx;
      spaceMouseY = ny;

      const bg = document.getElementById('worlds-bridge-bg');
      if (bg) {
        bg.style.transform = `scale(1.06) translate(${(-nx * 12).toFixed(1)}px, ${(-ny * 8).toFixed(1)}px)`;
      }
      const titleBg = document.querySelector('.title-hero-backdrop');
      if (titleBg) {
        titleBg.style.transform = `scale(1.06) translate(${(-nx * 10).toFixed(1)}px, ${(-ny * 7).toFixed(1)}px)`;
      }
    });

    const titleCv = document.getElementById('title-space-canvas');
    const worldsCv = document.getElementById('worlds-3d-canvas');

    if (worldsCv) {
      worldsCv.addEventListener('pointerdown', (e) => {
        worlds3DState.dragging = true;
        worlds3DState.dragMoved = false;
        worlds3DState.dragStartX = e.clientX;
        worlds3DState.dragStartAngle = worlds3DState.angle;
      });
      window.addEventListener('pointermove', (e) => {
        if (!worlds3DState.dragging) return;
        const dx = e.clientX - worlds3DState.dragStartX;
        if (Math.abs(dx) > 6) worlds3DState.dragMoved = true;
        worlds3DState.angle = worlds3DState.dragStartAngle - dx / 135;
        worlds3DState.targetAngle = worlds3DState.angle;
        syncWorldsHudToIndex(wrapOrbitIndex(worlds3DState.angle));
      });
      const endDrag = () => {
        if (!worlds3DState.dragging) return;
        worlds3DState.dragging = false;
        worlds3DState.targetAngle = Math.round(worlds3DState.angle);
        syncWorldsHudToIndex(wrapOrbitIndex(worlds3DState.targetAngle));
      };
      window.addEventListener('pointerup', endDrag);
      window.addEventListener('pointercancel', endDrag);

      worldsCv.addEventListener('click', (e) => {
        if (worlds3DState.dragMoved) return;
        const rect = worldsCv.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        for (const p of worlds3DState.hitSpheres) {
          const hitR = Math.max(26, p.r * 1.45);
          if (Math.hypot(mx - p.px, my - p.py) <= hitR) {
            if (p.isFrontFocus && p.unlocked) {
              launchWorldByNumber(p.item.world);
            } else {
              window.PokkeWorlds3D.select(p.item.world);
            }
            return;
          }
        }
      });

      worldsCv.addEventListener('wheel', (e) => {
        const ws = document.getElementById('worlds-screen');
        if (!ws || ws.classList.contains('hidden')) return;
        e.preventDefault();
        const dir = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) > 0 ? 1 : -1;
        window.PokkeWorlds3D.step(dir);
      }, { passive: false });
    }

    window.addEventListener('keydown', (e) => {
      const ws = document.getElementById('worlds-screen');
      if (!ws || ws.classList.contains('hidden')) return;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') window.PokkeWorlds3D.step(1);
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') window.PokkeWorlds3D.step(-1);
      else if (e.key === 'Enter' || e.key === ' ') {
        if (document.activeElement && document.activeElement.tagName === 'BUTTON') return;
        window.PokkeWorlds3D.launchActive();
      }
    });

    const stepLoop = () => {
      const nowSec = performance.now() * 0.001;
      if (titleCv) renderTitleSpaceFrame(titleCv, nowSec);
      if (worldsCv) renderWorlds3DFrame(worldsCv, nowSec);
      spaceRaf = requestAnimationFrame(stepLoop);
    };
    cancelAnimationFrame(spaceRaf);
    spaceRaf = requestAnimationFrame(stepLoop);

    document.querySelectorAll('#hearts-grid .heart-world-card').forEach((card) => {
      const focusThisWorld = () => {
        const wNum = parseInt(card.getAttribute('data-world'), 10);
        if (wNum && window.PokkeWorlds3D) window.PokkeWorlds3D.select(wNum);
      };
      card.addEventListener('mouseenter', focusThisWorld);
      card.addEventListener('focus', focusThisWorld);
    });
    syncWorldsHudToIndex(0);
  }

  // ============================================================================
  // CONEXIÓN CON FLUJOS EXISTENTES DE index.html Y bundle.js
  // ============================================================================
  const director = new RostremkranCineDirector();
  window.RostremkranDirector = director;

  window.pokkeSkipCine = function () {
    director.finish(true);
    if (window.pokkeSkipIntroVideo) window.pokkeSkipIntroVideo();
  };

  let introVideoActive = false;
  let introVideoStartMs = 0;
  let introVideoGuardTimer = 0;
  let introVideoOnDone = null;

  function revealTitleCardAndMusic() {
    const card = document.getElementById('title-content-card');
    if (card) {
      card.classList.remove('hidden-splash');
      card.classList.add('title-content-card-visible');
    }
    if (window.pokkeGame && window.pokkeGame.audio) {
      window.pokkeGame.audio.playMenuMusic();
    } else if (typeof audio !== 'undefined' && audio.playMenuMusic) {
      audio.playMenuMusic();
    }
  }

  function finishIntroVideo(withFlash = true) {
    if (!introVideoActive) return;
    introVideoActive = false;
    clearTimeout(introVideoGuardTimer);

    const ov = document.getElementById('intro-video-overlay');
    const vid = document.getElementById('intro-ship-video');
    const flash = document.getElementById('intro-video-flash');
    const cb = introVideoOnDone;
    introVideoOnDone = null;

    if (vid) {
      vid.onended = null;
      vid.onerror = null;
      try { vid.pause(); } catch (_) {}
    }

    if (ov) {
      if (flash && withFlash) flash.classList.add('active');
      revealTitleCardAndMusic();
      ov.classList.add('fading-out');
      setTimeout(() => {
        ov.classList.add('hidden');
        ov.classList.remove('fading-out');
        if (flash) flash.classList.remove('active');
      }, 430);
    } else {
      revealTitleCardAndMusic();
    }
    if (typeof cb === 'function') cb();
  }

  window.pokkeSkipIntroVideo = function () {
    if (!introVideoActive) return;
    finishIntroVideo(false);
  };

  window.addEventListener('keydown', (e) => {
    if (!introVideoActive) return;
    if (performance.now() - introVideoStartMs < 420) return;
    if (e.key === ' ' || e.key === 'Escape' || e.key === 'Enter') {
      e.preventDefault();
      window.pokkeSkipIntroVideo();
    }
  });

  function playIntroVideoSequence(onDone) {
    const ov = document.getElementById('intro-video-overlay');
    const vid = document.getElementById('intro-ship-video');
    const flash = document.getElementById('intro-video-flash');

    if (!ov || !vid) {
      director.start('SPLASH_TO_TITLE', () => {
        revealTitleCardAndMusic();
        if (typeof onDone === 'function') onDone();
      });
      return;
    }

    introVideoActive = true;
    introVideoStartMs = performance.now();
    introVideoOnDone = onDone || null;
    if (flash) flash.classList.remove('active');
    ov.classList.remove('fading-out', 'hidden');

    vid.muted = isAudioMuted();
    try { vid.currentTime = 0; } catch (_) {}

    vid.onended = () => finishIntroVideo(true);
    vid.onerror = () => {
      finishIntroVideo(false);
      director.start('SPLASH_TO_TITLE', revealTitleCardAndMusic);
    };

    clearTimeout(introVideoGuardTimer);
    introVideoGuardTimer = setTimeout(() => finishIntroVideo(true), 8500);

    const p = vid.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        // Si el navegador exige silencio para autoplay, reintentar muteado antes de usar fallback
        vid.muted = true;
        const p2 = vid.play();
        if (p2 && typeof p2.catch === 'function') {
          p2.catch(() => {
            introVideoActive = false;
            clearTimeout(introVideoGuardTimer);
            ov.classList.add('hidden');
            director.start('SPLASH_TO_TITLE', () => {
              revealTitleCardAndMusic();
              if (typeof onDone === 'function') onDone();
            });
          });
        }
      });
    }
  }

  window.pokkeReplayFullIntro = function () {
    const worlds = document.getElementById('worlds-screen');
    if (worlds) worlds.classList.add('hidden');
    const title = document.getElementById('title-screen');
    if (title) title.classList.remove('hidden');
    const splash = document.getElementById('title-splash-layer');
    if (splash) { splash.style.display = 'none'; splash.classList.add('dismissed'); }
    const card = document.getElementById('title-content-card');
    if (card) { card.classList.add('hidden-splash'); card.classList.remove('title-content-card-visible'); }
    playIntroVideoSequence();
  };

  // Al tocar el Cristal o presionar cualquier tecla, lanza inmediatamente el video de la Nave -> Tapa del Disco JUGAR
  window.pokkeDismissSplash = function (instant) {
    const splash = document.getElementById('title-splash-layer');
    if (!splash || splash.classList.contains('dismissed')) return;
    splash.classList.add('dismissed');
    if (instant) {
      splash.style.display = 'none';
      revealTitleCardAndMusic();
      return;
    }
    setTimeout(() => { splash.style.display = 'none'; }, 350);
    playIntroVideoSequence();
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

    const origRefresh = window.pokkeRefreshWorldsLockState;
    if (typeof origRefresh === 'function') {
      window.pokkeRefreshWorldsLockState = function () {
        const res = origRefresh.apply(this, arguments);
        const w2Lbl = document.getElementById('world2-status-label');
        if (w2Lbl && w2Lbl.textContent && w2Lbl.textContent.includes('GANA NIVEL 1')) {
          w2Lbl.textContent = '🔒 GANA #1';
        }
        if (window.PokkeWorlds3D && typeof window.PokkeWorlds3D.refresh === 'function') {
          window.PokkeWorlds3D.refresh();
        }
        return res;
      };
      window.pokkeRefreshWorldsLockState();
    }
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
