/**
 * js/pixel_art_cache.js
 * MÓDULO AISLADO: PixelArtCache (Procedural Cached Pixel Art para Pokkefriends)
 * 
 * Cumple con AI_RULES.md:
 * - 100% modular y aislado.
 * - Image smoothing disabled (imageSmoothingEnabled = false) para nitidez retro pixel-perfect.
 * - Cacheo en offscreen canvases para mantener 60 FPS estrictos sin re-dibujar primitivas complejas cada frame.
 * - Visuales 2.5D (bafles con rejilla frontal de conos, perillas, manija y sombra proyectada;
 *   charcos irregulares pixelados con borde oscuro y destellos; sprites de los 7 arquetipos de enemigos).
 */

(function(window) {
  'use strict';

  class PixelArtCacheSingleton {
    constructor() {
      this._obstacleCache = new Map();
      this._puddleCache = new Map();
      this._enemyCache = new Map();
      this._dropCache = new Map();
      this._alienCache = new Map();
      this._fanSpectatorCache = new Map();
      this._auraCache = new Map();
      this._isReady = true;
    }

    /**
     * 0C. AURA SUPER SAIYA COLOR HADA (4 FRAMES SUAVES SIN CORTES NI RAYAS HORIZONTALES)
     */
    getFairyAuraFrame(frameIdx = 0) {
      const f = Math.abs(Math.floor(frameIdx)) % 4;
      if (this._auraCache.has(f)) return this._auraCache.get(f);

      const size = 148;
      const { canvas, ctx } = this._createOffscreenCanvas(size, size);
      const cx = size / 2;
      const legStartY = 122;
      const phase = f * (Math.PI * 0.5);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Resplandor base envolvente vertical suave (cero cortes rectos ni escalones horizontales)
      const baseGlow = ctx.createRadialGradient(cx, legStartY - 46, 6, cx, legStartY - 46, 56);
      baseGlow.addColorStop(0, 'rgba(255, 234, 167, 0.44)');
      baseGlow.addColorStop(0.45, 'rgba(255, 105, 180, 0.34)');
      baseGlow.addColorStop(0.78, 'rgba(255, 42, 133, 0.14)');
      baseGlow.addColorStop(1, 'rgba(255, 42, 133, 0)');
      ctx.fillStyle = baseGlow;
      ctx.beginPath();
      ctx.ellipse(cx, legStartY - 44, 42, 56, 0, 0, Math.PI * 2);
      ctx.fill();

      // Llamas orgánicas ascendentes tipo Super Saiya color Hada
      const tongues = [
        { ox: 0,   w: 22, h: 98,  sway: 3.5, col: 'rgba(255, 121, 198, 0.34)' },
        { ox: -16, w: 15, h: 78,  sway: -5,  col: 'rgba(255, 42, 133, 0.32)' },
        { ox: 16,  w: 15, h: 76,  sway: 5,   col: 'rgba(255, 42, 133, 0.32)' },
        { ox: -25, w: 11, h: 56,  sway: -4,  col: 'rgba(255, 165, 218, 0.28)' },
        { ox: 25,  w: 11, h: 58,  sway: 4,   col: 'rgba(255, 165, 218, 0.28)' },
        { ox: 0,   w: 12, h: 66,  sway: 2,   col: 'rgba(255, 234, 167, 0.36)' }
      ];
      tongues.forEach((tg, idx) => {
        const wobble = Math.sin(phase + idx * 1.4) * tg.sway;
        const tipY = legStartY - tg.h - Math.cos(phase + idx) * 6;
        const baseX = cx + tg.ox;
        ctx.fillStyle = tg.col;
        ctx.beginPath();
        ctx.moveTo(baseX - tg.w, legStartY - 8);
        ctx.quadraticCurveTo(baseX - tg.w * 0.7 + wobble * 0.4, legStartY - tg.h * 0.55, baseX + wobble, tipY);
        ctx.quadraticCurveTo(baseX + tg.w * 0.7 + wobble * 0.4, legStartY - tg.h * 0.55, baseX + tg.w, legStartY - 8);
        ctx.quadraticCurveTo(baseX, legStartY + 2, baseX - tg.w, legStartY - 8);
        ctx.fill();
      });

      // Anillo energético de piso bajo los pies + chispas hada
      ctx.strokeStyle = 'rgba(255, 214, 240, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, legStartY - 6, 30 + Math.sin(phase) * 2.5, 9, 0, 0, Math.PI * 2);
      ctx.stroke();

      for (let sp = 0; sp < 8; sp++) {
        const sx = cx + Math.sin(sp * 2.1 + phase) * 34;
        const sy = legStartY - 14 - ((sp * 15 + f * 18) % 88);
        ctx.fillStyle = (sp % 2 === 0) ? '#ffffff' : '#ffea00';
        ctx.fillRect(Math.round(sx), Math.round(sy), 2, 3);
      }
      ctx.restore();

      const cached = { canvas, width: size, height: size, offsetX: cx, offsetY: legStartY };
      this._auraCache.set(f, cached);
      return cached;
    }

    /**
     * 0D. AURA DE KI ENVOLVENTE ALREDEDOR DEL CUERPO (4 FRAMES x COLOR x NIVEL)
     * Llamaradas pixel-art ajustadas a la silueta que nacen desde piernas/torso hacia arriba.
     */
    getKiAuraFrame(colorHex = '#ff2a85', frameIdx = 0, tier = 0) {
      const f = Math.abs(Math.floor(frameIdx)) % 4;
      const t = Math.max(0, Math.min(3, Math.floor(tier || 0)));
      const key = `ki_${colorHex}_${f}_${t}`;
      if (this._auraCache.has(key)) return this._auraCache.get(key);

      const w = 112;
      const h = 118;
      const { canvas, ctx } = this._createOffscreenCanvas(w, h);
      const cx = w / 2;
      const baseFootY = 104;
      const bodyH = 68 + t * 6;
      const baseHalfW = 19 + t * 2.5;
      const p = 2;

      const hex = (colorHex || '#ff2a85').replace('#', '');
      const fullHex = hex.length === 3 ? hex.split('').map(c => c + c).join('') : hex;
      const r = parseInt(fullHex.slice(0, 2), 16) || 255;
      const g = parseInt(fullHex.slice(2, 4), 16) || 42;
      const b = parseInt(fullHex.slice(4, 6), 16) || 133;

      const drawPix = (px, py, col) => {
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(px / p) * p, Math.round(py / p) * p, p, p);
      };

      const rows = 22 + t * 2;
      const swayX = [0, 2, 0, -2][f];
      for (let i = 0; i < rows; i++) {
        const u = i / (rows - 1); // 0 = pies/piernas, 1 = coronilla
        const y = baseFootY - u * bodyH;
        // Perfil ceñido al cuerpo: piernas -> hombros anchos -> coronilla afilada
        let contour;
        if (u < 0.35) contour = baseHalfW * (0.78 + u * 0.65);
        else if (u < 0.72) contour = baseHalfW * (1.02 - (u - 0.35) * 0.25);
        else contour = baseHalfW * 0.92 * (1 - ((u - 0.72) / 0.28) * 0.72);

        const tongue = Math.sin(u * 10 + f * 1.57) * 3.5 + (i % 3 === f % 3 ? 3 : 0);
        const halfOut = Math.max(4, contour + tongue);
        const halfIn = Math.max(2, halfOut * 0.74);
        const shift = swayX * u;

        const alphaOut = (0.14 + Math.sin(u * Math.PI) * (0.14 + t * 0.05)).toFixed(2);
        const alphaIn = (0.12 + Math.sin(u * Math.PI) * (0.18 + t * 0.06)).toFixed(2);

        // Llama exterior de color
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alphaOut})`;
        ctx.fillRect(Math.round((cx - halfOut + shift) / p) * p, Math.round(y / p) * p, Math.max(p, Math.round((halfOut * 2) / p) * p), 4);

        // Halo luminoso cercano a la silueta
        ctx.fillStyle = `rgba(${Math.min(255, r + 65)}, ${Math.min(255, g + 65)}, ${Math.min(255, b + 65)}, ${alphaIn})`;
        ctx.fillRect(Math.round((cx - halfIn + shift) / p) * p, Math.round(y / p) * p, Math.max(p, Math.round((halfIn * 2) / p) * p), 4);

        // Lenguas laterales de ki subiendo pegadas al cuerpo
        if (i % 2 === (f % 2)) {
          const flameY = y - ((f * 2 + i) % 4);
          drawPix(cx - halfOut - 2 + shift, flameY, `rgba(${r}, ${g}, ${b}, 0.72)`);
          drawPix(cx + halfOut + shift, flameY, `rgba(${r}, ${g}, ${b}, 0.72)`);
          if (t >= 1) {
            drawPix(cx - halfIn + shift, flameY - 2, 'rgba(255, 255, 255, 0.65)');
            drawPix(cx + halfIn - 2 + shift, flameY - 2, 'rgba(255, 255, 255, 0.65)');
          }
        }
      }

      // Chispas ascendentes de ki alrededor de hombros y cabeza
      const sparkPts = [
        [[-18, 84], [18, 80], [-23, 56], [23, 52], [-19, 32], [20, 30], [-9, 18], [10, 16]],
        [[-20, 78], [19, 86], [-24, 50], [22, 58], [-17, 28], [21, 34], [-11, 14], [8, 18]],
        [[-17, 82], [20, 76], [-22, 54], [24, 48], [-20, 30], [18, 26], [-8, 16], [11, 12]],
        [[-19, 86], [17, 82], [-25, 58], [21, 54], [-18, 34], [22, 28], [-10, 12], [9, 16]]
      ];
      sparkPts[f].forEach(([sx, sy], idx) => {
        const yAdj = sy - t * 4;
        drawPix(cx + sx, yAdj, idx % 2 === 0 ? '#ffffff' : `rgb(${Math.min(255, r + 90)}, ${Math.min(255, g + 90)}, ${Math.min(255, b + 90)})`);
        drawPix(cx + sx, yAdj + p, `rgba(${r}, ${g}, ${b}, 0.85)`);
      });

      const cached = { canvas, width: w, height: h, offsetX: cx, offsetY: baseFootY };
      this._auraCache.set(key, cached);
      return cached;
    }

    /**
     * 0D-BIS. MEDITAR ELEMENTAL PIXEL-ART AMPLIO Y PODEROSO (8 FRAMES x HERO x STAGE 2/3)
     * Estética 16-bit Boss-Tier: grilla ampliada 228x228 (p=2), contorno oscuro #120b20, 3 tonos,
     * fidelidad total al tipo real (César Lucha/Roca sin fuego, Poke Hada, Fran Psíquico, Brock Agua, Randy Planta).
     */
    getElementalMeditarFrame(heroId = 'poke', stage = 2, frameIdx = 0) {
      if (!this._meditarCache) this._meditarCache = new Map();
      const raw = String(heroId || 'poke').toLowerCase().replace('_v2', '');
      const id = (raw === 'pokke') ? 'poke' : raw;
      const st = (stage >= 3) ? 3 : 2;
      const f = ((Math.floor(frameIdx) % 8) + 8) % 8;
      const cacheKey = `med_${id}_${st}_${f}_v2`;
      if (this._meditarCache.has(cacheKey)) return this._meditarCache.get(cacheKey);

      const p = 2;
      const gw = 114; // 228px de ancho total (gran amplitud épica)
      const gh = 114; // 228px de alto total (libre hasta ~186px sobre pies)
      const w = gw * p;
      const h = gh * p;
      const gcx = 57;
      const footGY = 96; // y = 192px (anclado firme al suelo del héroe)
      const phase = (f / 8) * Math.PI * 2;
      const isFinal = (st >= 3);

      const back = this._createOffscreenCanvas(w, h);
      const front = this._createOffscreenCanvas(w, h);
      const bCtx = back.ctx;
      const fCtx = front.ctx;
      bCtx.imageSmoothingEnabled = false;
      fCtx.imageSmoothingEnabled = false;

      const dot = (c, gx, gy, col, pw = 1, ph = 1) => {
        const ix = Math.round(gx);
        const iy = Math.round(gy);
        if (ix + pw <= 0 || ix >= gw || iy + ph <= 0 || iy >= gh) return;
        c.fillStyle = col;
        c.fillRect(ix * p, iy * p, pw * p, ph * p);
      };

      const plotEllipse = (c, ecx, ecy, rx, ry, colA, colB, steps = 64, dashMod = 1) => {
        for (let i = 0; i < steps; i++) {
          if (dashMod > 1 && (i % dashMod !== (f % dashMod))) continue;
          const a = (i / steps) * Math.PI * 2;
          const x = Math.round(ecx + Math.cos(a) * rx);
          const y = Math.round(ecy + Math.sin(a) * ry);
          dot(c, x, y, (i % 4 === 0 && colB) ? colB : colA);
        }
      };

      // Cristal facetado grande estilo Centinela de la Grieta (#120b20 contorno + 3 tonos)
      const plotCrystal = (c, gx, gy, big, ink, dark, mid, hi) => {
        if (big) {
          dot(c, gx, gy - 4, ink, 1, 1);
          dot(c, gx - 1, gy - 3, ink); dot(c, gx, gy - 3, hi); dot(c, gx + 1, gy - 3, ink);
          dot(c, gx - 2, gy - 2, ink); dot(c, gx - 1, gy - 2, hi); dot(c, gx, gy - 2, mid); dot(c, gx + 1, gy - 2, dark); dot(c, gx + 2, gy - 2, ink);
          dot(c, gx - 3, gy - 1, ink, 1, 2); dot(c, gx - 2, gy - 1, hi, 1, 2); dot(c, gx - 1, gy - 1, mid, 2, 2); dot(c, gx + 1, gy - 1, dark, 2, 2); dot(c, gx + 3, gy - 1, ink, 1, 2);
          dot(c, gx - 2, gy + 1, ink); dot(c, gx - 1, gy + 1, mid); dot(c, gx, gy + 1, dark); dot(c, gx + 1, gy + 1, dark); dot(c, gx + 2, gy + 1, ink);
          dot(c, gx - 1, gy + 2, ink); dot(c, gx, gy + 2, dark); dot(c, gx + 1, gy + 2, ink);
          dot(c, gx, gy + 3, ink);
        } else {
          dot(c, gx, gy - 3, ink);
          dot(c, gx - 1, gy - 2, ink); dot(c, gx, gy - 2, hi); dot(c, gx + 1, gy - 2, ink);
          dot(c, gx - 2, gy - 1, ink, 1, 2); dot(c, gx - 1, gy - 1, hi, 1, 1); dot(c, gx, gy - 1, mid, 1, 2); dot(c, gx + 1, gy - 1, dark, 1, 2); dot(c, gx + 2, gy - 1, ink, 1, 2);
          dot(c, gx - 1, gy, mid);
          dot(c, gx - 1, gy + 1, ink); dot(c, gx, gy + 1, dark); dot(c, gx + 1, gy + 1, ink);
          dot(c, gx, gy + 2, ink);
        }
      };

      // Roca tectónica flotante pixel-art con grieta de ki (Lucha/Tectónico de César)
      const plotBoulder = (c, gx, gy, variant, ink, rockDark, rockMid, rockHi, kiCol) => {
        const wOff = (variant % 2 === 0) ? 1 : 0;
        dot(c, gx - 2, gy - 3, ink, 4 + wOff, 1);
        dot(c, gx - 3, gy - 2, ink); dot(c, gx - 2, gy - 2, rockHi, 2, 1); dot(c, gx, gy - 2, rockMid, 2 + wOff, 1); dot(c, gx + 2 + wOff, gy - 2, ink);
        dot(c, gx - 3, gy - 1, ink); dot(c, gx - 2, gy - 1, rockMid, 2, 2); dot(c, gx, gy - 1, kiCol, 1, 1); dot(c, gx + 1, gy - 1, rockDark, 1 + wOff, 2); dot(c, gx + 2 + wOff, gy - 1, ink);
        dot(c, gx - 3, gy, ink); dot(c, gx - 1, gy, rockHi); dot(c, gx, gy, rockDark); dot(c, gx + 1, gy, kiCol); dot(c, gx + 2 + wOff, gy, ink);
        dot(c, gx - 2, gy + 1, ink); dot(c, gx - 1, gy + 1, rockDark, 3 + wOff, 1); dot(c, gx + 2 + wOff, gy + 1, ink);
        dot(c, gx - 1, gy + 2, ink, 3, 1);
      };

      // Estrella hada de 4 puntas con contorno nítido pixel-art
      const plotStar4 = (c, gx, gy, big, ink, mid, hi) => {
        if (big) {
          dot(c, gx, gy - 4, ink); dot(c, gx, gy + 4, ink); dot(c, gx - 4, gy, ink); dot(c, gx + 4, gy, ink);
          dot(c, gx, gy - 3, mid, 1, 7); dot(c, gx - 3, gy, mid, 7, 1);
          dot(c, gx - 1, gy - 1, mid, 3, 3);
          dot(c, gx, gy - 2, hi, 1, 5); dot(c, gx - 2, gy, hi, 5, 1);
          dot(c, gx, gy, '#ffffff');
        } else {
          dot(c, gx, gy - 2, mid, 1, 5); dot(c, gx - 2, gy, mid, 5, 1);
          dot(c, gx, gy, '#ffffff');
        }
      };

      // Hoja y flor botánica pixel-art con contorno
      const plotLeaf = (c, gx, gy, flip, ink, dark, mid, hi) => {
        const s = flip ? -1 : 1;
        dot(c, gx - s, gy - 1, ink, 3, 1);
        dot(c, gx - 2 * s, gy, ink); dot(c, gx - s, gy, mid); dot(c, gx, gy, hi); dot(c, gx + s, gy, ink);
        dot(c, gx - s, gy + 1, ink); dot(c, gx, gy + 1, dark); dot(c, gx + s, gy + 1, mid); dot(c, gx + 2 * s, gy + 1, ink);
        dot(c, gx, gy + 2, ink, 2, 1);
      };

      const plotBlossom = (c, gx, gy, ink, mid, hi) => {
        dot(c, gx - 1, gy - 2, ink, 3, 1); dot(c, gx - 1, gy + 2, ink, 3, 1);
        dot(c, gx - 2, gy - 1, ink, 1, 3); dot(c, gx + 2, gy - 1, ink, 1, 3);
        dot(c, gx, gy - 1, mid); dot(c, gx, gy + 1, mid); dot(c, gx - 1, gy, mid); dot(c, gx + 1, gy, mid);
        dot(c, gx, gy, hi);
      };

      // Gota / cresta marina pixel-art con contorno
      const plotDrop = (c, gx, gy, big, ink, dark, mid, hi) => {
        if (big) {
          dot(c, gx, gy - 3, ink);
          dot(c, gx - 1, gy - 2, ink); dot(c, gx, gy - 2, hi); dot(c, gx + 1, gy - 2, ink);
          dot(c, gx - 2, gy - 1, ink); dot(c, gx - 1, gy - 1, hi); dot(c, gx, gy - 1, mid); dot(c, gx + 1, gy - 1, dark); dot(c, gx + 2, gy - 1, ink);
          dot(c, gx - 2, gy, ink); dot(c, gx - 1, gy, mid, 2, 1); dot(c, gx + 1, gy, dark); dot(c, gx + 2, gy, ink);
          dot(c, gx - 1, gy + 1, ink, 3, 1);
        } else {
          dot(c, gx, gy - 2, ink);
          dot(c, gx - 1, gy - 1, ink); dot(c, gx, gy - 1, hi); dot(c, gx + 1, gy - 1, ink);
          dot(c, gx - 2, gy, ink); dot(c, gx - 1, gy, mid, 2, 1); dot(c, gx + 1, gy, dark); dot(c, gx + 2, gy, ink);
          dot(c, gx - 1, gy + 1, ink, 3, 1);
        }
      };

      const palettes = {
        cesar: { ink: '#1d0d0e', dark: '#a6261b', mid: '#ff5238', hi: '#ffd24c', ring: 'rgba(255,145,55,0.68)', mist: 'rgba(235,90,45,0.20)' },
        brock: { ink: '#061a29', dark: '#007ea7', mid: '#00d2d3', hi: '#c9ffff', ring: 'rgba(0,210,211,0.68)', mist: 'rgba(0,195,220,0.20)' },
        fran:  { ink: '#180b2b', dark: '#6c2bd9', mid: '#b76bff', hi: '#7df9ff', ring: 'rgba(175,95,255,0.68)', mist: 'rgba(160,80,255,0.22)' },
        randy: { ink: '#062114', dark: '#138a46', mid: '#2ed573', hi: '#d4ff78', ring: 'rgba(46,213,115,0.68)', mist: 'rgba(46,213,115,0.20)' },
        poke:  { ink: '#29071d', dark: '#c2186e', mid: '#ff47a3', hi: '#fff2a6', ring: 'rgba(255,65,155,0.70)', mist: 'rgba(255,75,165,0.22)' }
      };
      const pal = palettes[id] || palettes.poke;

      // 1. HALO BASE ÚNICO Y LIMPIO (menos es más: un solo anillo suave en el piso, cero círculos concéntricos ruidosos)
      const sealRx = isFinal ? 36 : 29;
      const sealRy = isFinal ? 10 : 8;
      plotEllipse(bCtx, gcx, footGY - 1, sealRx, sealRy, pal.ring, pal.hi, 56, 1);
      // 4 micro-destellos discretos rotando suavemente en el borde
      for (let g = 0; g < 4; g++) {
        const ga = phase * 0.5 + (g * Math.PI * 0.5);
        const gx = Math.round(gcx + Math.cos(ga) * sealRx);
        const gy = Math.round((footGY - 1) + Math.sin(ga) * sealRy);
        const tgt = (Math.sin(ga) > 0.25) ? fCtx : bCtx;
        dot(tgt, gx, gy, pal.hi, 2, 2);
      }

      // 2. CORRIENTE DE AURA ASCENDENTE LIMPIA (flujo vertical continuo que claramente emana energía hacia arriba)
      const streamCount = isFinal ? 6 : 4;
      const maxRise = isFinal ? 66 : 52;
      for (let s = 0; s < streamCount; s++) {
        const prog = ((f / 8) + (s / streamCount)) % 1;
        const side = (s % 2 === 0) ? -1 : 1;
        const laneOff = ((s % 4) < 2) ? 20 : 28;
        const baseY = Math.round(footGY - 4 - prog * maxRise);
        const waveX = Math.round(side * (laneOff + Math.sin(prog * Math.PI * 2 + phase) * 3));
        const streakLen = isFinal ? 12 : 9;
        const alphaS = Math.sin(prog * Math.PI) * (isFinal ? 0.72 : 0.58);
        const tgtS = (s % 3 === 0 && prog > 0.25 && prog < 0.78) ? fCtx : bCtx;
        tgtS.globalAlpha = alphaS;
        for (let dy = 0; dy < streakLen; dy += 2) {
          const sy = baseY - dy;
          if (sy < 12) continue;
          const fadeCol = (dy < 3) ? '#ffffff' : (dy < 6 ? pal.hi : pal.mid);
          dot(tgtS, gcx + waveX, sy, fadeCol, 2, 2);
        }
      }
      bCtx.globalAlpha = 1;
      fCtx.globalAlpha = 1;

      const pickLayer = (gx, sinVal, threshold = 0.2) => (sinVal > threshold && Math.abs(gx - gcx) >= 18) ? fCtx : bCtx;

      // 3. IDENTIDAD DE PODER MINIMALISTA Y ÚNICA POR PERSONAJE (emana aura sin tapar sprites)
      if (id === 'cesar') {
        // CÉSAR: Llamaradas de ki marcial carmesí-dorado subiendo por los costados + destellos secos
        for (let k = 0; k < 4; k++) {
          const prog = ((f / 8) + k * 0.25) % 1;
          const side = (k % 2 === 0) ? -1 : 1;
          const kx = Math.round(gcx + side * (22 + Math.sin(prog * Math.PI) * 7));
          const ky = Math.round(footGY - 6 - prog * maxRise);
          bCtx.globalAlpha = Math.sin(prog * Math.PI) * 0.80;
          dot(bCtx, kx - 1, ky - 2, pal.ink, 4, 6);
          dot(bCtx, kx, ky - 1, pal.mid, 2, 4);
          dot(bCtx, kx, ky, '#fff29c', 2, 2);
        }
        bCtx.globalAlpha = 1;
      } else if (id === 'poke') {
        // POKE: Brisa Hada ascendente en doble hélice rosa/oro + 3 estrellitas 4-puntas elevándose limpio
        const starN = isFinal ? 4 : 3;
        for (let s = 0; s < starN; s++) {
          const prog = ((f / 8) + s / starN) % 1;
          const sa = prog * Math.PI * 1.8 + s * 2.1;
          const sx = Math.round(gcx + Math.cos(sa) * (25 + (s % 2) * 6));
          const sy = Math.round(footGY - 8 - prog * maxRise);
          const tgt = pickLayer(sx, Math.sin(sa), 0.15);
          tgt.globalAlpha = Math.sin(prog * Math.PI) * 0.90;
          plotStar4(tgt, sx, sy, s === 0 && isFinal, pal.ink, pal.mid, pal.hi);
        }
        bCtx.globalAlpha = 1; fCtx.globalAlpha = 1;
      } else if (id === 'fran') {
        // FRAN: Dos filamentos psíquicos violeta-cian elevándose suavemente + 2 pequeños cristales orbitales
        for (let cIdx = 0; cIdx < (isFinal ? 3 : 2); cIdx++) {
          const ca = phase + cIdx * Math.PI;
          const cxO = Math.round(gcx + Math.cos(ca) * (isFinal ? 31 : 26));
          const cyO = Math.round(footGY - 26 + Math.sin(phase * 2 + cIdx * 1.8) * 10);
          const tgt = pickLayer(cxO, Math.sin(ca), 0.15);
          plotCrystal(tgt, cxO, cyO, false, pal.ink, pal.dark, pal.mid, pal.hi);
        }
      } else if (id === 'brock') {
        // BROCK: Espiral fluida de agua turquesa ascendiendo suavemente + gotitas luminosas
        for (let d = 0; d < (isFinal ? 4 : 3); d++) {
          const prog = ((f / 8) + d / (isFinal ? 4 : 3)) % 1;
          const ang = prog * Math.PI * 2.2 + d * 1.6;
          const dx = Math.round(gcx + Math.cos(ang) * 26);
          const dy = Math.round(footGY - 8 - prog * maxRise);
          const tgt = pickLayer(dx, Math.sin(ang), 0.15);
          tgt.globalAlpha = Math.sin(prog * Math.PI) * 0.88;
          plotDrop(tgt, dx, dy, false, pal.ink, pal.dark, pal.mid, pal.hi);
        }
        bCtx.globalAlpha = 1; fCtx.globalAlpha = 1;
      } else {
        // RANDY: Espiral suave de viento botánico + hojas esmeralda flotando hacia arriba
        for (let l = 0; l < (isFinal ? 4 : 3); l++) {
          const prog = ((f / 8) + l / (isFinal ? 4 : 3)) % 1;
          const la = prog * Math.PI * 2.0 + l * 1.7;
          const lx = Math.round(gcx + Math.cos(la) * 26);
          const ly = Math.round(footGY - 8 - prog * maxRise);
          const tgt = pickLayer(lx, Math.sin(la), 0.15);
          tgt.globalAlpha = Math.sin(prog * Math.PI) * 0.88;
          plotLeaf(tgt, lx, ly, (l + f) % 2 === 0, pal.ink, pal.dark, pal.mid, pal.hi);
        }
        bCtx.globalAlpha = 1; fCtx.globalAlpha = 1;
      }

      // 4. CORONA SUTIL DE FASE 3 (un solo aro limpio ascendente, sin obstáculos ruidosos)
      if (isFinal) {
        const crownY = 16 + Math.round(Math.sin(phase) * 1.5);
        plotEllipse(bCtx, gcx, crownY, 17, 4, 'rgba(255, 234, 112, 0.72)', '#ffffff', 32, 1);
      }

      const cached = {
        backCanvas: back.canvas,
        frontCanvas: front.canvas,
        width: w,
        height: h,
        offsetX: gcx * p,
        offsetY: footGY * p
      };
      this._meditarCache.set(cacheKey, cached);
      return cached;
    }

    /**
     * 0D-TER. SPRITES PIXEL-ART PARA LAS 28 ARMAS DEL JUEGO (25 HÉROES + 3 BANDA COMPLETA 5/5)
     * Cada sprite usa grilla estricta 2x2 con contorno oscuro #120b20 y sombreado 3 tonos (4 frames animados).
     */
    getWeaponPixelSprite(weaponKey = 'poke_eco', frameIdx = 0) {
      if (!this._weaponCache) this._weaponCache = new Map();
      const keyNorm = String(weaponKey || 'poke_eco').toLowerCase();
      const f = ((Math.floor(frameIdx) % 4) + 4) % 4;
      const cacheKey = `wep_${keyNorm}_${f}`;
      if (this._weaponCache.has(cacheKey)) return this._weaponCache.get(cacheKey);

      const p = 2;
      const isLarge = (
        keyNorm === 'poke_pokkemirada' || keyNorm === 'cesar_tetris' || keyNorm === 'cesar_solo' ||
        keyNorm === 'fran_creator' || keyNorm === 'fran_chamanico' || keyNorm === 'randy_botanica' ||
        keyNorm === 'brock_magic_solo' || keyNorm === 'band_meteoro_recital' || keyNorm === 'band_pentagrama' ||
        keyNorm === 'band_caravana_cosmica'
      );
      const gw = isLarge ? 22 : 16; // 44x44 o 32x32 px nítidos
      const gh = isLarge ? 22 : 16;
      const w = gw * p;
      const h = gh * p;
      const gcx = Math.floor(gw / 2);
      const gcy = Math.floor(gh / 2);
      const { canvas, ctx } = this._createOffscreenCanvas(w, h);
      ctx.imageSmoothingEnabled = false;

      const ink = '#120b20';
      const dot = (gx, gy, col, pw = 1, ph = 1) => {
        const ix = Math.round(gx);
        const iy = Math.round(gy);
        if (ix + pw <= 0 || ix >= gw || iy + ph <= 0 || iy >= gh) return;
        ctx.fillStyle = col;
        ctx.fillRect(ix * p, iy * p, pw * p, ph * p);
      };
      const ring = (rx, ry, edgeCol, fillCol) => {
        for (let y = -ry; y <= ry; y++) {
          for (let x = -rx; x <= rx; x++) {
            const d = (x * x) / (rx * rx + 0.01) + (y * y) / (ry * ry + 0.01);
            if (d <= 1.05 && d >= 0.72) dot(gcx + x, gcy + y, edgeCol);
            else if (fillCol && d < 0.72) dot(gcx + x, gcy + y, fillCol);
          }
        }
      };
      const star = (gx, gy, colMid, colHi) => {
        dot(gx, gy - 2, ink); dot(gx, gy + 2, ink); dot(gx - 2, gy, ink); dot(gx + 2, gy, ink);
        dot(gx, gy - 1, colMid, 1, 3); dot(gx - 1, gy, colMid, 3, 1); dot(gx, gy, colHi || '#ffffff');
      };
      const noteGlyph = (gx, gy, dark, mid, hi) => {
        dot(gx, gy - 4, ink, 3, 1); dot(gx - 1, gy - 3, ink); dot(gx, gy - 3, mid, 2, 1); dot(gx + 2, gy - 3, ink);
        dot(gx, gy - 2, ink); dot(gx + 1, gy - 2, hi); dot(gx + 2, gy - 2, ink);
        dot(gx, gy - 1, ink); dot(gx + 1, gy - 1, mid); dot(gx + 2, gy - 1, ink);
        dot(gx - 2, gy, ink, 3, 1); dot(gx + 1, gy, mid); dot(gx + 2, gy, ink);
        dot(gx - 3, gy + 1, ink); dot(gx - 2, gy + 1, hi); dot(gx - 1, gy + 1, mid); dot(gx, gy + 1, dark); dot(gx + 1, gy + 1, ink);
        dot(gx - 2, gy + 2, ink, 3, 1);
      };

      // Paletas y recetas concretas para las 28 armas
      if (keyNorm === 'poke_eco') {
        // 1. Eco de Voz: Micrófono estrella rosa/dorado pixelado + arco vocal
        dot(gcx - 2, gcy - 5, ink, 5, 1);
        dot(gcx - 3, gcy - 4, ink); dot(gcx - 2, gcy - 4, '#ffd1e8', 3, 2); dot(gcx + 1, gcy - 4, '#ff2a85', 2, 2); dot(gcx + 3, gcy - 4, ink);
        dot(gcx - 3, gcy - 2, ink); dot(gcx - 2, gcy - 2, '#ff79c6', 4, 2); dot(gcx + 2, gcy - 2, '#b01862'); dot(gcx + 3, gcy - 2, ink);
        dot(gcx - 2, gcy, ink, 5, 1);
        dot(gcx - 1, gcy + 1, ink); dot(gcx, gcy + 1, '#dfe6e9', 1, 5); dot(gcx + 1, gcy + 1, ink);
        dot(gcx - 1, gcy + 6, '#ffea00', 3, 1);
        if (f % 2 === 0) star(gcx + 4, gcy - 4, '#00f3ff', '#ffffff');
        else star(gcx - 5, gcy - 2, '#ffea00', '#ffffff');
      } else if (keyNorm === 'poke_acoples') {
        // 2. Acoples: Arco doble de distorsión magenta + relámpago sónico
        for (let y = -5; y <= 5; y++) {
          const x = Math.round(3 - (y * y) * 0.16);
          dot(gcx + x - 1, gcy + y, ink);
          dot(gcx + x, gcy + y, (Math.abs(y) <= 2) ? '#ffffff' : '#ff2a85', 2, 1);
          dot(gcx + x + 2, gcy + y, ink);
          dot(gcx + x - 3, gcy + y, '#00f3ff');
        }
        noteGlyph(gcx - 2, gcy, '#b01862', '#ff79c6', '#ffeaa7');
      } else if (keyNorm === 'poke_pokkemirada') {
        // 3. Pokkemirada: Ojo Yaringan cósmico prismático disparando rayo
        ring(7, 5, ink, '#ffffff');
        ring(4, 4, '#b01862', '#ff2a85');
        dot(gcx - 1, gcy - 1, '#120b20', 3, 3);
        dot(gcx - 1, gcy - 1, '#fff2a6');
        // Tomoes alrededor del iris
        const ta = f * Math.PI * 0.5;
        dot(gcx + Math.cos(ta) * 3, gcy + Math.sin(ta) * 3, '#120b20');
        dot(gcx - Math.cos(ta) * 3, gcy - Math.sin(ta) * 3, '#120b20');
        dot(gcx + 6, gcy - 1, '#00f3ff', 4, 3);
        dot(gcx + 6, gcy, '#ffffff', 4, 1);
      } else if (keyNorm === 'poke_ansiedad') {
        // 4. Golpe de Ansiedad: Campana/Corazón vibratorio de tsunami cian-fucsia
        ring(6, 6, f % 2 === 0 ? '#00f3ff' : '#ff007f', null);
        dot(gcx - 3, gcy - 4, ink, 7, 1);
        dot(gcx - 4, gcy - 3, ink); dot(gcx - 3, gcy - 3, '#ff79c6', 2, 2); dot(gcx - 1, gcy - 3, '#ffffff', 3, 2); dot(gcx + 2, gcy - 3, '#ff007f', 2, 2); dot(gcx + 4, gcy - 3, ink);
        dot(gcx - 3, gcy - 1, ink); dot(gcx - 2, gcy - 1, '#00f3ff', 5, 3); dot(gcx + 3, gcy - 1, ink);
        dot(gcx - 2, gcy + 2, ink); dot(gcx - 1, gcy + 2, '#ffea00', 3, 2); dot(gcx + 2, gcy + 2, ink);
        dot(gcx - 1, gcy + 4, ink, 3, 1);
      } else if (keyNorm === 'poke_supersaia') {
        // 5. Modo Super Saia: Esfera solar hada 3 tonos con corona dorada
        ring(6, 6, ink, '#ff2a85');
        ring(4, 4, '#ff79c6', '#fff2a6');
        dot(gcx - 1, gcy - 1, '#ffffff', 3, 3);
        star(gcx + (f % 2 === 0 ? 5 : -5), gcy - 5, '#ffea00', '#ffffff');
        star(gcx - (f % 2 === 0 ? 5 : -5), gcy + 5, '#00f3ff', '#ffffff');
      } else if (keyNorm === 'cesar_realidad') {
        // 6. Golpe de Realidad: Púa de guitarra pesada dentada carmesí/dorada
        dot(gcx - 3, gcy - 4, ink, 7, 1);
        dot(gcx - 4, gcy - 3, ink); dot(gcx - 3, gcy - 3, '#ffd32a', 4, 2); dot(gcx + 1, gcy - 3, '#ff4757', 2, 2); dot(gcx + 3, gcy - 3, ink);
        dot(gcx - 3, gcy - 1, ink); dot(gcx - 2, gcy - 1, '#ff6b2b', 4, 2); dot(gcx + 2, gcy - 1, '#a6261b'); dot(gcx + 3, gcy - 1, ink);
        dot(gcx - 2, gcy + 1, ink); dot(gcx - 1, gcy + 1, '#ff4757', 3, 2); dot(gcx + 2, gcy + 1, ink);
        dot(gcx - 1, gcy + 3, ink); dot(gcx, gcy + 3, '#ffd32a'); dot(gcx + 1, gcy + 3, ink);
        dot(gcx, gcy + 4, ink);
      } else if (keyNorm === 'cesar_cachetazo') {
        // 7. Doble Cachetazo: Puño/impacto marcial pixel-art dorado-rojo
        dot(gcx - 4, gcy - 3, ink, 7, 1);
        dot(gcx - 5, gcy - 2, ink); dot(gcx - 4, gcy - 2, '#fff2a6', 2, 2); dot(gcx - 2, gcy - 2, '#ffd32a', 4, 3); dot(gcx + 2, gcy - 2, '#ff4757', 2, 3); dot(gcx + 4, gcy - 2, ink);
        dot(gcx - 4, gcy, ink); dot(gcx - 3, gcy, '#ff6b2b', 5, 2); dot(gcx + 2, gcy, ink);
        dot(gcx - 3, gcy + 2, ink, 6, 1);
        dot(gcx + 5, gcy - 2 + (f % 3), '#ffea00', 2, 1);
      } else if (keyNorm === 'cesar_solo') {
        // 8. Solo Desgarrador: Medialuna de slash ígneo + nota rock dorada
        for (let y = -7; y <= 7; y++) {
          const x = Math.round(5 - (y * y) * 0.14);
          dot(gcx + x - 1, gcy + y, ink);
          dot(gcx + x, gcy + y, Math.abs(y) < 3 ? '#ffffff' : '#ffd32a', 2, 1);
          dot(gcx + x + 2, gcy + y, '#ff4757');
          dot(gcx + x + 3, gcy + y, ink);
        }
        noteGlyph(gcx - 3, gcy, '#a6261b', '#ff6b2b', '#ffd32a');
      } else if (keyNorm === 'cesar_tetris') {
        // 9. Golpe Tetris: Gabinete Amplificador Rock 16-bit con parrilla y LEDs
        dot(gcx - 6, gcy - 6, ink, 13, 13);
        dot(gcx - 5, gcy - 5, '#4b5563', 11, 11);
        dot(gcx - 4, gcy - 4, '#ffd32a', 9, 2); // Franja cabezal dorado
        dot(gcx - 3, gcy - 4, f % 2 === 0 ? '#00ff88' : '#ff3838', 1, 1); // LED encendido
        dot(gcx - 4, gcy - 1, '#1e2430', 9, 6); // Malla del bafle
        dot(gcx - 2, gcy, '#374151', 5, 4);
        dot(gcx - 1, gcy + 1, '#120b20', 3, 2);
      } else if (keyNorm === 'cesar_conexion') {
        // 10. Conexión Divina: Rayo estéreo dual oro-carmesí
        dot(gcx - 6, gcy - 3, ink, 13, 7);
        dot(gcx - 5, gcy - 2, '#ffd32a', 11, 5);
        dot(gcx - 4, gcy - 1, '#ffffff', 9, 3);
        dot(gcx - 1, gcy - 5, '#ff4757', 3, 11);
        dot(gcx, gcy - 4, '#ffffff', 1, 9);
      } else if (keyNorm === 'brock_manija') {
        // 11. Manija: Baquetas cruzadas + onda de bombo turquesa
        ring(6, 6, '#00d2d3', null);
        for (let d = -4; d <= 4; d++) {
          dot(gcx + d, gcy + d, ink, 2, 2);
          dot(gcx + d, gcy + d, d < -2 ? '#e8ffff' : '#d68910', 1, 1);
          dot(gcx + d, gcy - d, ink, 2, 2);
          dot(gcx + d, gcy - d, d > 2 ? '#e8ffff' : '#f39c12', 1, 1);
        }
      } else if (keyNorm === 'brock_redoble') {
        // 12. Redoble Acuático: Torpedo líquido con espuma blanca
        dot(gcx - 5, gcy - 2, ink, 9, 5);
        dot(gcx - 4, gcy - 1, '#007ea7', 2, 3);
        dot(gcx - 2, gcy - 1, '#00d2d3', 5, 3);
        dot(gcx + 2, gcy - 1, '#e8ffff', 2, 3);
        dot(gcx + 4, gcy, '#ffffff', 2, 1);
        dot(gcx - 6, gcy - 3 + (f % 3) * 2, '#b8ffff');
      } else if (keyNorm === 'brock_magic_solo') {
        // 13. Super Magic Solo Drum: Platillo tormenta dorado rodeado de chorros de géiser
        ring(7, 7, '#061a29', '#007ea7');
        ring(5, 5, '#00d2d3', '#ffd32a');
        dot(gcx - 1, gcy - 1, '#ffffff', 3, 3);
        star(gcx + (f % 2 === 0 ? 6 : -6), gcy - 6, '#70e2ff', '#ffffff');
      } else if (keyNorm === 'brock_fortnite') {
        // 14. Tiro Fortnite: Lanza glacial hidrodinámica perforante
        dot(gcx - 6, gcy - 1, ink, 11, 3);
        dot(gcx - 5, gcy - 2, '#007ea7', 4, 1); dot(gcx - 5, gcy + 2, '#007ea7', 4, 1);
        dot(gcx - 4, gcy - 1, '#00f3ff', 6, 3);
        dot(gcx + 2, gcy - 1, '#ffffff', 4, 3);
        dot(gcx + 6, gcy, '#e8ffff', 2, 1);
      } else if (keyNorm === 'brock_ira') {
        // 15. Ira Interna: Bombo berserker carmesí-turquesa
        ring(6, 6, '#ff3838', '#480018');
        ring(4, 4, '#00f3ff', '#ff4757');
        dot(gcx - 2, gcy - 2, '#ffffff', 2, 2); dot(gcx + 1, gcy - 2, '#ffffff', 2, 2);
        dot(gcx - 2, gcy + 2, '#ffd32a', 5, 1);
      } else if (keyNorm === 'fran_vueltita') {
        // 16. Vueltita Dax: Orbe musical violeta-cian con alas de teclado
        ring(4, 4, ink, '#6c5ce7');
        dot(gcx - 1, gcy - 1, '#00f3ff', 3, 3); dot(gcx, gcy, '#ffffff');
        dot(gcx - 6, gcy - 2, '#a29bfe', 2, 2); dot(gcx - 6, gcy + 1, '#00f3ff', 2, 2);
      } else if (keyNorm === 'fran_chau_arcor') {
        // 17. Chau Arcor: Barras EQ cristalinas voladoras
        const cols = ['#00f3ff', '#a29bfe', '#e056fd', '#ffea00'];
        for (let b = 0; b < 4; b++) {
          const bh = 4 + ((b + f) % 3) * 2;
          dot(gcx - 5 + b * 3, gcy - Math.floor(bh / 2) - 1, ink, 3, bh + 2);
          dot(gcx - 4 + b * 3, gcy - Math.floor(bh / 2), cols[b], 2, bh);
        }
      } else if (keyNorm === 'fran_motorizado') {
        // 18. Siempre Motorizado: Keytar / Estela Cuántica veloz
        dot(gcx - 6, gcy - 3, ink, 12, 6);
        dot(gcx - 5, gcy - 2, '#180b2b', 10, 4);
        dot(gcx - 4, gcy - 1, '#00f3ff', 4, 2);
        dot(gcx, gcy - 1, '#ffffff', 5, 2);
        dot(gcx + 5, gcy - 2, '#e056fd', 2, 4);
      } else if (keyNorm === 'fran_creator') {
        // 19. Fran The Creator: Reloj astral cósmico de 12 horas pixelado
        ring(8, 8, ink, '#180b2b');
        ring(7, 7, '#a29bfe', null);
        ring(5, 5, '#00f3ff', null);
        dot(gcx, gcy - 4, '#ffea00', 1, 5);
        dot(gcx, gcy, '#ffffff', 4, 1);
        dot(gcx, gcy - 7, '#ffea00'); dot(gcx + 7, gcy, '#00f3ff'); dot(gcx, gcy + 7, '#e056fd'); dot(gcx - 7, gcy, '#00f3ff');
      } else if (keyNorm === 'fran_chamanico') {
        // 20. Viaje Chamánico: Gran Bumerán Ojo-Prisma Astral rotatorio
        ring(7, 7, ink, '#6c2bd9');
        dot(gcx - 5, gcy - 1, '#e056fd', 11, 3);
        dot(gcx - 3, gcy - 3, '#ffffff', 7, 7);
        dot(gcx - 1, gcy - 1, '#120b20', 3, 3);
        dot(gcx, gcy, '#ffea00');
        dot(gcx - 8, gcy, '#00f3ff', 2, 2); dot(gcx + 7, gcy, '#00f3ff', 2, 2);
      } else if (keyNorm === 'randy_chispa') {
        // 21. Chispa Verde: Hoja-cuchilla esmeralda afilada 16-bit
        dot(gcx - 5, gcy - 1, ink, 11, 3);
        dot(gcx - 3, gcy - 2, ink, 7, 1); dot(gcx - 3, gcy + 2, ink, 7, 1);
        dot(gcx - 4, gcy - 1, '#138a46', 4, 3);
        dot(gcx, gcy - 1, '#2ed573', 4, 3);
        dot(gcx + 2, gcy, '#d4ff80', 4, 1);
      } else if (keyNorm === 'randy_pifiada') {
        // 22. Pifiada Supersónica: Shuriken botánico de guitarra verde-lima
        dot(gcx, gcy - 6, ink, 2, 13); dot(gcx - 6, gcy, ink, 13, 2);
        dot(gcx, gcy - 5, '#2ed573', 1, 11); dot(gcx - 5, gcy, '#2ed573', 11, 1);
        dot(gcx - 2, gcy - 2, '#138a46', 5, 5);
        dot(gcx, gcy - 4, '#d4ff80'); dot(gcx + 4, gcy, '#d4ff80'); dot(gcx, gcy + 4, '#d4ff80'); dot(gcx - 4, gcy, '#d4ff80');
        dot(gcx, gcy, '#ffffff');
      } else if (keyNorm === 'randy_cables') {
        // 23. Cruzada de Cables: Conector Plug Jack dorado-esmeralda + chispas eléctricas
        dot(gcx - 5, gcy - 2, ink, 7, 5);
        dot(gcx - 4, gcy - 1, '#138a46', 5, 3);
        dot(gcx + 2, gcy - 1, ink, 5, 3);
        dot(gcx + 2, gcy, '#ffd32a', 5, 1);
        star(gcx + 5, gcy - 3 + (f % 2) * 5, '#d4ff80', '#ffffff');
      } else if (keyNorm === 'randy_acustico') {
        // 24. Solo Acústico: Flecha-espina acústica penetrante en espiral
        dot(gcx - 6, gcy - 1, ink, 13, 3);
        dot(gcx - 5, gcy, '#26de81', 7, 1);
        dot(gcx + 1, gcy - 2, ink); dot(gcx + 2, gcy - 1, '#d4ff80', 3, 3); dot(gcx + 5, gcy, '#ffffff', 2, 1);
      } else if (keyNorm === 'randy_botanica') {
        // 25. Distorsión Botánica: Bomba Floral Carnívora 16-bit
        ring(7, 7, ink, '#138a46');
        ring(5, 5, '#2ed573', '#ff79c6');
        dot(gcx, gcy - 6, '#d4ff80'); dot(gcx + 6, gcy, '#d4ff80'); dot(gcx, gcy + 6, '#d4ff80'); dot(gcx - 6, gcy, '#d4ff80');
        dot(gcx - 1, gcy - 1, '#ffea00', 3, 3);
        dot(gcx, gcy, '#ffffff');
      } else if (keyNorm === 'band_pentagrama') {
        // 26. Sinfonía del Pentagrama 5/5: Estrella 5 puntas dorada de banda con contorno
        ring(8, 8, '#ffea00', '#2a1c06');
        ring(6, 6, '#ffd32a', null);
        star(gcx, gcy, '#ff2a85', '#ffffff');
        dot(gcx - 5, gcy + 4, '#00f3ff', 2, 2); dot(gcx + 4, gcy + 4, '#2ed573', 2, 2);
        dot(gcx - 5, gcy - 4, '#ff79c6', 2, 2); dot(gcx + 4, gcy - 4, '#ffea00', 2, 2);
      } else if (keyNorm === 'band_meteoro_recital') {
        // 27. Pogo Meteorito 5/5: Meteoro/Guitarra Cometa ígneo pixelado multi-color
        dot(gcx - 4, gcy - 4, ink, 11, 11);
        ring(5, 5, '#ff2a85', '#ffea00');
        dot(gcx - 8, gcy - 8, '#ff79c6', 4, 4);
        dot(gcx - 6, gcy - 6, '#00f3ff', 4, 4);
        dot(gcx - 1, gcy - 1, '#ffffff', 4, 4);
        star(gcx + 5, gcy + 4, '#ffea00', '#ffffff');
      } else {
        // 28. Caravana Cósmica 5/5: Nota-Relicario Cósmica multicolor nítida
        ring(8, 8, '#00f3ff', '#1b1138');
        noteGlyph(gcx, gcy, '#ff2a85', '#ffffff', '#ffea00');
        star(gcx + 6, gcy - 6, '#ffea00', '#ffffff');
      }

      const cached = { canvas, width: w, height: h, offsetX: gcx * p, offsetY: gcy * p };
      this._weaponCache.set(cacheKey, cached);
      return cached;
    }

    drawWeaponPixelSprite(ctx, weaponKey, x, y, rot = 0, scale = 1.0, alpha = 1.0, frameIdx = null) {
      if (!ctx) return;
      const f = (frameIdx === null || frameIdx === undefined) ? Math.floor(Date.now() / 120) % 4 : frameIdx;
      const spr = this.getWeaponPixelSprite(weaponKey, f);
      if (!spr || !spr.canvas) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      if (rot) ctx.rotate(rot);
      if (scale !== 1.0) ctx.scale(scale, scale);
      ctx.drawImage(spr.canvas, -spr.offsetX, -spr.offsetY);
      ctx.restore();
    }

    /**
     * 0D-CUATER. SPRITE INTERIOR DE RAYOS HADA PARA POKKEMIRADA + 15 SPRITES PIXEL-ART ÚNICOS DE HABILIDADES
     * (Incluye Renault Clio Rojo literal, Bafles Hada, Púas Sísmicas, Nube Chill, Loto Cristal, Zarza Jack, etc.)
     */
    getPokkemiradaInnerRaySprite(frameIdx = 0, isSuprema = false) {
      if (!this._skillCache) this._skillCache = new Map();
      const f = ((Math.floor(frameIdx) % 4) + 4) % 4;
      const cacheKey = `pokkeray_${f}_${isSuprema ? 1 : 0}`;
      if (this._skillCache.has(cacheKey)) return this._skillCache.get(cacheKey);

      const p = 2;
      const gw = 48;
      const gh = 22; // 96x44 tileable pixel-art lightning & fairy prism stream
      const w = gw * p;
      const h = gh * p;
      const { canvas, ctx } = this._createOffscreenCanvas(w, h);
      ctx.imageSmoothingEnabled = false;

      const dot = (gx, gy, col, pw = 1, ph = 1) => {
        const ix = Math.round(gx), iy = Math.round(gy);
        if (ix + pw <= 0 || ix >= gw || iy + ph <= 0 || iy >= gh) return;
        ctx.fillStyle = col;
        ctx.fillRect(ix * p, iy * p, pw * p, ph * p);
      };

      const gcy = Math.floor(gh / 2);
      const shift = f * 12;
      // 1) Corriente cristalina central segmentada (nunca una línea plana)
      for (let x = 0; x < gw; x++) {
        const phase = ((x + shift) % gw) / gw;
        const wave = Math.round(Math.sin(phase * Math.PI * 4) * 2);
        dot(x, gcy + wave - 1, 'rgba(255, 105, 180, 0.55)', 1, 3);
        dot(x, gcy + wave, isSuprema ? '#ffd6ec' : '#ffaad4', 1, 1);
      }

      // 2) Rayos Hada pixelados entrelazados viajando por dentro del haz
      const drawBolt = (startX, amp, colEdge, colCore) => {
        let curY = gcy;
        for (let bx = 0; bx < gw; bx += 2) {
          const idx = (bx + startX) % gw;
          const jag = Math.round(Math.sin((bx + startX) * 0.48) * amp + Math.cos(bx * 0.9 + f) * 2);
          const nextY = Math.max(2, Math.min(gh - 3, gcy + jag));
          const minY = Math.min(curY, nextY), maxY = Math.max(curY, nextY);
          dot(idx, minY, colEdge, 2, maxY - minY + 2);
          dot(idx, nextY, colCore, 2, 1);
          curY = nextY;
        }
      };
      drawBolt(shift, isSuprema ? 7 : 5, '#ff2a85', '#ffd6ec');
      if (isSuprema) {
        drawBolt(shift + 24, -6, '#e056fd', '#ffeaa7');
      }

      // 3) Estrellitas Hada de 4 puntas + micro-prismas hexagonales dentro del rayo
      for (let s = 0; s < (isSuprema ? 4 : 2); s++) {
        const sx = (s * 12 + shift + 4) % (gw - 4) + 2;
        const sy = gcy + ((s % 2 === 0) ? -5 : 5) + ((f + s) % 3 - 1);
        dot(sx, sy - 2, '#ff2a85', 1, 5); dot(sx - 2, sy, '#ff2a85', 5, 1);
        dot(sx, sy - 1, '#ffd6ec', 1, 3); dot(sx - 1, sy, '#ffd6ec', 3, 1);
        dot(sx, sy, isSuprema ? '#ffeaa7' : '#ffffff');
      }

      const cached = { canvas, width: w, height: h, offsetX: w / 2, offsetY: h / 2 };
      this._skillCache.set(cacheKey, cached);
      return cached;
    }

    getSkillPixelSprite(skillKey = 'cesar_clio_rojo', frameIdx = 0) {
      if (!this._skillCache) this._skillCache = new Map();
      const keyNorm = String(skillKey || 'cesar_clio_rojo').toLowerCase();
      const f = ((Math.floor(frameIdx) % 4) + 4) % 4;
      const cacheKey = `sk_${keyNorm}_${f}`;
      if (this._skillCache.has(cacheKey)) return this._skillCache.get(cacheKey);

      const p = 2;
      const sizeMap = {
        cesar_clio_rojo: [38, 22],
        cesar_clio_supremo: [38, 22],
        poke_amp_bafle: [24, 28],
        poke_yaringan_eye: [24, 18],
        cesar_pua_magma: [22, 24],
        cesar_estereo_unit: [20, 20],
        brock_nube_chill: [30, 22],
        brock_platillo_onda: [26, 26],
        brock_baqueta_cruzada: [22, 22],
        fran_reloj_cosmico: [26, 26],
        fran_loto_cristal: [22, 26],
        fran_tecla_astral: [24, 16],
        tongas_rodillo_panadero: [26, 26],
        randy_zarza_jack: [28, 28],
        randy_hoja_trebol: [22, 22],
        randy_espora_bio: [20, 22]
      };
      const dims = sizeMap[keyNorm] || [24, 24];
      const gw = dims[0], gh = dims[1];
      const w = gw * p, h = gh * p;
      const gcx = Math.floor(gw / 2), gcy = Math.floor(gh / 2);
      const { canvas, ctx } = this._createOffscreenCanvas(w, h);
      ctx.imageSmoothingEnabled = false;

      const ink = '#120b20';
      const dot = (gx, gy, col, pw = 1, ph = 1) => {
        const ix = Math.round(gx), iy = Math.round(gy);
        if (ix + pw <= 0 || ix >= gw || iy + ph <= 0 || iy >= gh) return;
        ctx.fillStyle = col;
        ctx.fillRect(ix * p, iy * p, pw * p, ph * p);
      };
      const ring = (rx, ry, edgeCol, fillCol) => {
        for (let y = -ry; y <= ry; y++) {
          for (let x = -rx; x <= rx; x++) {
            const d = (x * x) / (rx * rx + 0.01) + (y * y) / (ry * ry + 0.01);
            if (d <= 1.05 && d >= 0.72) dot(gcx + x, gcy + y, edgeCol);
            else if (fillCol && d < 0.72) dot(gcx + x, gcy + y, fillCol);
          }
        }
      };

      if (keyNorm === 'cesar_clio_rojo' || keyNorm === 'cesar_clio_supremo') {
        // RENAULT CLIO ROJO LITERAL 16-BIT (apuntando hacia +X para girar suave en derrape!)
        const sup = (keyNorm === 'cesar_clio_supremo');
        const bodyDark = sup ? '#a61c1c' : '#9b111e';
        const bodyMid = '#ff3838';
        const bodyHi = '#ff7b7b';
        const trimCol = sup ? '#ffea00' : '#ff9f43';

        // Llamaradas traseras del caño de escape animado (4 frames)
        const exLen = 4 + (f % 3) * 2;
        dot(gcx - 14 - exLen, gcy - 4, '#00f3ff', exLen, 2);
        dot(gcx - 13 - exLen, gcy - 3, '#ffffff', Math.max(2, exLen - 2), 1);
        dot(gcx - 14 - exLen, gcy + 3, sup ? '#ffea00' : '#ff9f1a', exLen, 2);

        // Neumáticos de caucho ancho con llantas deportivas
        dot(gcx - 10, gcy - 9, ink, 7, 3); dot(gcx - 9, gcy - 8, '#374151', 5, 1);
        dot(gcx + 4, gcy - 9, ink, 7, 3);  dot(gcx + 5, gcy - 8, '#374151', 5, 1);
        dot(gcx - 10, gcy + 6, ink, 7, 3);  dot(gcx - 9, gcy + 7, '#374151', 5, 1);
        dot(gcx + 4, gcy + 6, ink, 7, 3);   dot(gcx + 5, gcy + 7, '#374151', 5, 1);

        // Chasis completo del Clio hatchback (contorno negro exterior)
        dot(gcx - 13, gcy - 7, ink, 27, 14);
        dot(gcx + 14, gcy - 5, ink, 2, 10); // trompa aerodinámica
        // Carrocería rojo vivo 3 tonos
        dot(gcx - 12, gcy - 6, bodyDark, 25, 12);
        dot(gcx - 11, gcy - 5, bodyMid, 24, 10);
        dot(gcx + 12, gcy - 4, bodyMid, 3, 8);
        // Franjas rally laterales / capó
        dot(gcx - 10, gcy - 2, trimCol, 22, 1);
        dot(gcx - 10, gcy + 1, trimCol, 22, 1);
        // Alerón trasero hatchback
        dot(gcx - 13, gcy - 6, ink, 3, 12);
        dot(gcx - 12, gcy - 5, bodyDark, 2, 10);
        // Techo con brillo rojo especular
        dot(gcx - 7, gcy - 4, bodyDark, 10, 8);
        dot(gcx - 6, gcy - 3, bodyHi, 8, 5);
        // Luneta trasera + parabrisas cian inclinado típico de Clio
        dot(gcx - 10, gcy - 4, '#243b55', 2, 8);
        dot(gcx - 9, gcy - 3, '#70e2ff', 1, 6);
        dot(gcx + 3, gcy - 4, ink, 5, 8);
        dot(gcx + 4, gcy - 3, '#00a8ff', 4, 6);
        dot(gcx + 5, gcy - 2, '#dff9fb', 2, 4);
        // Ventanillas laterales
        dot(gcx - 5, gcy - 6, '#70e2ff', 7, 1);
        dot(gcx - 5, gcy + 5, '#70e2ff', 7, 1);
        // Faros delanteros encendidos + luces traseras
        dot(gcx + 14, gcy - 4, '#ffea00', 2, 2);
        dot(gcx + 14, gcy + 2, '#ffea00', 2, 2);
        dot(gcx - 13, gcy - 5, '#ff2a55', 1, 2);
        dot(gcx - 13, gcy + 3, '#ff2a55', 1, 2);
      } else if (keyNorm === 'poke_amp_bafle') {
        // Amplificador Hada 16-bit con bafle dual pulsante
        dot(gcx - 8, gcy - 11, ink, 16, 22);
        dot(gcx - 7, gcy - 10, '#2a123d', 14, 20);
        dot(gcx - 7, gcy - 10, '#ff69b4', 14, 2); // Cabezal rosa
        dot(gcx - 5, gcy - 9, '#ffea00', 2, 1); dot(gcx - 2, gcy - 9, '#ffd6ec', 4, 1);
        // Subwoofer grande inferior pulsante
        const sr = (f % 2 === 0) ? 5 : 4;
        ring(sr, sr, '#120b20', '#4a1259');
        ring(Math.max(2, sr - 2), Math.max(2, sr - 2), '#ff2a85', '#ffaad4');
        dot(gcx, gcy + 2, '#ffffff');
        // Tweeter superior
        dot(gcx - 3, gcy - 6, '#120b20', 6, 4);
        dot(gcx - 2, gcy - 5, '#ff79c6', 4, 2);
      } else if (keyNorm === 'poke_yaringan_eye') {
        // Ojo Yaringan Místico Hada Rosa
        ring(9, 6, ink, '#fff0f7');
        ring(5, 5, '#b01862', '#ff2a85');
        dot(gcx - 1, gcy - 1, ink, 3, 3);
        dot(gcx, gcy, '#ffeaa7');
        const ang = f * Math.PI * 0.5;
        dot(gcx + Math.round(Math.cos(ang) * 3), gcy + Math.round(Math.sin(ang) * 3), ink, 1, 1);
        dot(gcx - Math.round(Math.cos(ang) * 3), gcy - Math.round(Math.sin(ang) * 3), ink, 1, 1);
      } else if (keyNorm === 'cesar_pua_magma') {
        // Púa Sísmica Magma dentada en llamas
        dot(gcx - 5, gcy - 7, ink, 11, 10);
        dot(gcx - 4, gcy - 6, '#ff3838', 9, 8);
        dot(gcx - 3, gcy - 4, '#ff9f1a', 7, 5);
        dot(gcx - 2, gcy + 2, ink, 5, 4);
        dot(gcx - 1, gcy + 2, '#ff6b35', 3, 3);
        dot(gcx, gcy + 5, ink, 2, 3);
        dot(gcx, gcy - 3, '#ffea00', 2, 4);
        if (f % 2 === 0) { dot(gcx - 6, gcy - 3, '#ffea00'); dot(gcx + 6, gcy + 1, '#ffea00'); }
      } else if (keyNorm === 'cesar_estereo_unit') {
        // Drone Estéreo Blindado Carmesí-Dorado
        dot(gcx - 7, gcy - 7, ink, 14, 14);
        dot(gcx - 6, gcy - 6, '#3b151a', 12, 12);
        dot(gcx - 6, gcy - 6, '#ffd32a', 12, 2);
        ring(4, 4, ink, '#ff3838');
        dot(gcx - 1, gcy - 1, '#ffbe55', 2, 2);
      } else if (keyNorm === 'brock_nube_chill') {
        // Nube Acuática 16-bit con gotas cayendo
        dot(gcx - 9, gcy - 4, ink, 18, 9);
        dot(gcx - 5, gcy - 7, ink, 10, 4);
        dot(gcx - 8, gcy - 3, '#00a8ff', 16, 7);
        dot(gcx - 4, gcy - 6, '#70e2ff', 8, 5);
        dot(gcx - 2, gcy - 5, '#dff9fb', 5, 3);
        // Gotas animadas
        const dropOff = f % 3;
        dot(gcx - 5, gcy + 5 + dropOff, '#9ef6ff', 2, 3);
        dot(gcx, gcy + 4 + ((f + 1) % 3), '#00e5ff', 2, 3);
        dot(gcx + 5, gcy + 5 + ((f + 2) % 3), '#dff9fb', 2, 3);
      } else if (keyNorm === 'brock_platillo_onda') {
        // Platillo Dorado Tormenta Acuática
        ring(10, 10, ink, '#b8760b');
        ring(8, 8, '#ffd32a', '#fff2a6');
        ring(3, 3, ink, '#00e5ff');
        dot(gcx, gcy, '#ffffff');
      } else if (keyNorm === 'brock_baqueta_cruzada') {
        // Escudo de Bombo Aqua con baquetas cruzadas
        ring(8, 8, ink, '#06263d');
        ring(6, 6, '#00e5ff', null);
        for (let d = -5; d <= 5; d++) {
          dot(gcx + d, gcy + d, '#ffd32a', 2, 2);
          dot(gcx + d, gcy - d, '#9ef6ff', 2, 2);
        }
      } else if (keyNorm === 'fran_reloj_cosmico') {
        // Engranaje Reloj Cósmico Violeta-Dorado
        ring(10, 10, ink, '#1b0d36');
        ring(8, 8, '#8c44e0', null);
        ring(6, 6, '#00f3ff', null);
        dot(gcx, gcy - 5, '#ffea00', 1, 6);
        dot(gcx, gcy, '#ffffff', 5, 1);
        dot(gcx, gcy - 9, '#ffea00'); dot(gcx + 9, gcy, '#ffea00'); dot(gcx, gcy + 9, '#ffea00'); dot(gcx - 9, gcy, '#ffea00');
      } else if (keyNorm === 'fran_loto_cristal') {
        // Pétalo Loto de Cristal PSÍQUICO-CIAN
        for (let y = -10; y <= 10; y++) {
          const halfW = Math.max(1, Math.round(7 - Math.abs(y) * 0.65));
          dot(gcx - halfW - 1, gcy + y, ink, halfW * 2 + 2, 1);
          dot(gcx - halfW, gcy + y, '#c56cf0', halfW * 2, 1);
          dot(gcx - Math.max(0, halfW - 2), gcy + y, '#e9c8ff', Math.max(1, halfW * 2 - 4), 1);
        }
        dot(gcx, gcy - 6, '#00f3ff', 1, 13);
      } else if (keyNorm === 'fran_tecla_astral') {
        // Dardo Sintetizador Tecla Astral
        dot(gcx - 8, gcy - 4, ink, 17, 8);
        dot(gcx - 7, gcy - 3, '#8c44e0', 14, 6);
        dot(gcx - 5, gcy - 2, '#e9c8ff', 6, 4);
        dot(gcx + 1, gcy - 2, '#00f3ff', 7, 4);
        dot(gcx + 8, gcy - 1, '#ffffff', 2, 2);
      } else if (keyNorm === 'tongas_rodillo_panadero') {
        // Rodillo & Medialuna Dorada de Panadero
        ring(9, 9, ink, '#d68910');
        ring(7, 7, '#ff9f1a', '#ffdd59');
        dot(gcx - 8, gcy - 2, ink, 16, 4);
        dot(gcx - 7, gcy - 1, '#fff3b0', 14, 2);
        dot(gcx - 10, gcy - 1, '#c0392b', 2, 2);
        dot(gcx + 8, gcy - 1, '#c0392b', 2, 2);
      } else if (keyNorm === 'randy_zarza_jack') {
        // Cable Espiral Verde Botánico + Conector Jack 1/4" Dorado + Espinas
        ring(10, 10, ink, null);
        ring(9, 9, '#138a46', null);
        ring(6, 6, '#2ed573', null);
        dot(gcx - 9, gcy - 1, ink, 7, 3);
        dot(gcx + 2, gcy - 2, ink, 9, 5);
        dot(gcx + 3, gcy - 1, '#ffd32a', 7, 3);
        dot(gcx - 1, gcy - 10, '#a8ff9e', 3, 3); dot(gcx - 1, gcy + 8, '#a8ff9e', 3, 3);
      } else if (keyNorm === 'randy_hoja_trebol') {
        // Trébol luminoso esmeralda de Fotosíntesis
        dot(gcx - 5, gcy - 5, ink, 4, 4); dot(gcx + 1, gcy - 5, ink, 4, 4);
        dot(gcx - 5, gcy + 1, ink, 4, 4); dot(gcx + 1, gcy + 1, ink, 4, 4);
        dot(gcx - 4, gcy - 4, '#2ed573', 3, 3); dot(gcx + 2, gcy - 4, '#2ed573', 3, 3);
        dot(gcx - 4, gcy + 2, '#a8ff9e', 3, 3); dot(gcx + 2, gcy + 2, '#20bf6b', 3, 3);
        dot(gcx - 1, gcy - 1, '#ffea00', 2, 2);
      } else {
        // Espora Bioluminiscente Botánica
        dot(gcx - 6, gcy - 6, ink, 12, 8);
        dot(gcx - 5, gcy - 5, '#138a46', 10, 6);
        dot(gcx - 4, gcy - 4, '#2ed573', 8, 4);
        dot(gcx - 3, gcy - 3, '#ffea00', 2, 2); dot(gcx + 2, gcy - 3, '#a8ff9e', 2, 2);
        dot(gcx - 2, gcy + 2, ink, 4, 5); dot(gcx - 1, gcy + 2, '#dff9fb', 2, 4);
      }

      const cached = { canvas, width: w, height: h, offsetX: gcx * p, offsetY: gcy * p };
      this._skillCache.set(cacheKey, cached);
      return cached;
    }

    drawSkillPixelSprite(ctx, skillKey, x, y, rot = 0, scale = 1.0, alpha = 0.88, frameIdx = null) {
      if (!ctx) return;
      const f = (frameIdx === null || frameIdx === undefined) ? Math.floor(Date.now() / 110) % 4 : frameIdx;
      const spr = this.getSkillPixelSprite(skillKey, f);
      if (!spr || !spr.canvas) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      if (rot) ctx.rotate(rot);
      if (scale !== 1.0) ctx.scale(scale, scale);
      ctx.drawImage(spr.canvas, -spr.offsetX, -spr.offsetY);
      ctx.restore();
    }

    /**
     * 0D-QUINQUIES. ATAQUES ENEMIGOS & TRAMPAS PIXEL-ART PUROS (Sin bordes JPG ni cortes cuadrados)
     */
    getEnemyAttackPixelSprite(atkKey = 'electric_patch', frameIdx = 0) {
      if (!this._skillCache) this._skillCache = new Map();
      const f = ((Math.floor(frameIdx) % 4) + 4) % 4;
      const key = `eatk_${atkKey}_${f}`;
      if (this._skillCache.has(key)) return this._skillCache.get(key);

      const p = 2;
      const gw = 32, gh = 32;
      const gcx = 16, gcy = 16;
      const { canvas, ctx } = this._createOffscreenCanvas(gw * p, gh * p);
      ctx.imageSmoothingEnabled = false;
      const ink = '#0d0618';
      const dot = (gx, gy, col, pw = 1, ph = 1) => {
        const ix = Math.round(gx), iy = Math.round(gy);
        if (ix + pw <= 0 || ix >= gw || iy + ph <= 0 || iy >= gh) return;
        ctx.fillStyle = col;
        ctx.fillRect(ix * p, iy * p, pw * p, ph * p);
      };
      const ring = (rx, ry, col, fill = null) => {
        for (let y = -ry; y <= ry; y++) {
          for (let x = -rx; x <= rx; x++) {
            const d = (x * x) / (rx * rx + 0.01) + (y * y) / (ry * ry + 0.01);
            if (d <= 1.06 && d >= 0.70) dot(gcx + x, gcy + y, col);
            else if (fill && d < 0.70) dot(gcx + x, gcy + y, fill);
          }
        }
      };

      if (atkKey === 'electric_patch') {
        // Bobina de cables oscuros 16-bit + chispas eléctricas cian/ámbar sin agujeros blancos
        ring(12, 8, ink, null);
        ring(11, 7, '#1d2638', null);
        ring(8, 5, ink, null);
        ring(7, 4, '#29354d', null);
        // Fichas jack metálicas sobresaliendo
        dot(gcx - 13, gcy + 2, '#95a5a6', 3, 2);
        dot(gcx + 11, gcy + 2, '#ffea00', 3, 2);
        // Rayos pixel-art animados saltando sobre la bobina
        for (let b = 0; b < 5; b++) {
          const ang = f * 1.4 + b * 1.25;
          const bx = gcx + Math.round(Math.cos(ang) * 9);
          const by = gcy + Math.round(Math.sin(ang) * 6);
          dot(bx, by, (b % 2 === 0) ? '#00f3ff' : '#ffea00', 2, 2);
          dot(bx + 1, by - 2, '#ffffff', 1, 1);
        }
      } else if (atkKey === 'silencer_seal') {
        // Sello sónico de Censura (Círculo carmesí-violeta con barra diagonal + contorno oscuro)
        ring(12, 12, ink, '#160726');
        ring(10, 10, '#9b5de5', null);
        ring(8, 8, '#ff2a85', '#10041c');
        for (let d = -6; d <= 6; d++) {
          dot(gcx + d, gcy + d, '#ff3838', 2, 2);
        }
        const sa = f * 0.785;
        for (let s = 0; s < 4; s++) {
          const a = sa + s * 1.57;
          dot(gcx + Math.cos(a) * 13, gcy + Math.sin(a) * 13, '#d6a2e8', 2, 2);
        }
      } else {
        // Pulso Glitch Magenta/Cian
        ring(12, 12, ink, null);
        ring(10, 10, (f % 2 === 0) ? '#ff2a85' : '#00f3ff', null);
        ring(6, 6, ink, '#2b0638');
        dot(gcx - 2, gcy - 2, '#ffea00', 4, 4);
      }

      const res = { canvas, width: gw * p, height: gh * p, offsetX: gcx * p, offsetY: gcy * p };
      this._skillCache.set(key, res);
      return res;
    }

    /**
     * 0E. CONTORNO LUMINOSO NÍTIDO PEGADO A LA SILUETA DEL SPRITE (Cacheados por frame sin getImageData)
     * Genera un borde continuo del color del personaje usando composición source-in (100% compatible file://).
     */
    getSpriteContour(spriteKey, img, row, col, sx, sy, sw, sh, drawW, drawH, auraColor = '#ff2a85', stage = 0) {
      if (!img) return null;
      const isReady = (img.naturalWidth !== undefined) ? (img.complete && img.naturalWidth > 0) : (img.width > 0 && img.height > 0);
      if (!isReady) return null;
      const st = Math.max(0, Math.min(3, stage || 0));
      const cacheKey = `cnt_${spriteKey}_${row}_${col}_${drawW}_${drawH}_${auraColor}_${st}`;
      if (this._auraCache.has(cacheKey)) return this._auraCache.get(cacheKey);

      const pad = 8;
      const cw = drawW + pad * 2;
      const ch = drawH + pad * 2;
      const { canvas, ctx } = this._createOffscreenCanvas(cw, ch);
      ctx.imageSmoothingEnabled = false;

      // Dibuja la silueta en 8 direcciones para crear un contorno sutil alrededor del sprite al caminar
      const r = st >= 3 ? 1.5 : 1.1;
      const dirs = 8;
      for (let i = 0; i < dirs; i++) {
        const a = (Math.PI * 2 * i) / dirs;
        const ox = Math.round(Math.cos(a) * r);
        const oy = Math.round(Math.sin(a) * r);
        ctx.drawImage(img, sx, sy, sw, sh, pad + ox, pad + oy, drawW, drawH);
      }
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = st >= 3 ? '#ffea00' : (auraColor || '#ff2a85');
      ctx.fillRect(0, 0, cw, ch);

      // En Fase 1+ añadir halo exterior muy tenue del color representativo
      if (st >= 1) {
        const outCanvas = this._createOffscreenCanvas(cw, ch);
        const oCtx = outCanvas.ctx;
        oCtx.imageSmoothingEnabled = false;
        oCtx.globalAlpha = st >= 3 ? 0.34 : 0.24;
        for (let i = 0; i < 4; i++) {
          const a = (Math.PI * 2 * i) / 4;
          oCtx.drawImage(canvas, Math.round(Math.cos(a) * 1.2), Math.round(Math.sin(a) * 1.2));
        }
        oCtx.globalCompositeOperation = 'source-in';
        oCtx.fillStyle = auraColor || '#ff2a85';
        oCtx.fillRect(0, 0, cw, ch);
        oCtx.globalCompositeOperation = 'source-over';
        oCtx.globalAlpha = 0.78;
        oCtx.drawImage(canvas, 0, 0);
        const res = { canvas: outCanvas.canvas, pad, width: cw, height: ch };
        if (this._auraCache.size > 480) this._auraCache.clear();
        this._auraCache.set(cacheKey, res);
        return res;
      }

      const res = { canvas, pad, width: cw, height: ch };
      if (this._auraCache.size > 480) this._auraCache.clear();
      this._auraCache.set(cacheKey, res);
      return res;
    }

    /**
     * 0B. ESPECTADORES ALIENÍGENAS NO COMUNES (6 ARQUETIPOS PIXEL ART)
     * Se dibujan mirando hacia la arena alrededor de todo el perímetro.
     */
    getAlienSpectator(variant = 0) {
      const v = Math.abs(Math.floor(variant)) % 6;
      if (this._alienCache.has(v)) return this._alienCache.get(v);

      const w = 36, h = 44;
      const { canvas, ctx } = this._createOffscreenCanvas(w, h);
      const p = 2; // Escala de píxel 2x2 uniforme

      // Pies & sombra base
      ctx.fillStyle = '#090b10';
      ctx.fillRect(10, 38, 6, 4);
      ctx.fillRect(20, 38, 6, 4);

      if (v === 0) {
        // 0: Cíclope Synth-Verde con antenas altas y lightstick cian
        ctx.fillStyle = '#090b10';
        ctx.fillRect(10, 12, 16, 26); // Contorno cuerpo/cabeza
        ctx.fillRect(8, 16, 20, 14);
        ctx.fillStyle = '#1dd1a1';
        ctx.fillRect(12, 14, 12, 22);
        ctx.fillRect(10, 18, 16, 10);
        // Antenas
        ctx.fillStyle = '#090b10'; ctx.fillRect(12, 4, 4, 8); ctx.fillRect(20, 4, 4, 8);
        ctx.fillStyle = '#ffea00'; ctx.fillRect(12, 2, 4, 4); ctx.fillRect(20, 2, 4, 4);
        // Gran ojo único cíclope
        ctx.fillStyle = '#090b10'; ctx.fillRect(13, 15, 10, 8);
        ctx.fillStyle = '#ffea00'; ctx.fillRect(15, 17, 6, 4);
        ctx.fillStyle = '#090b10'; ctx.fillRect(17, 18, 2, 2);
        // Campera oscura + Lightstick cian
        ctx.fillStyle = '#222f3e'; ctx.fillRect(12, 27, 12, 11);
        ctx.fillStyle = '#00f3ff'; ctx.fillRect(28, 10, 4, 12);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(29, 12, 2, 8);
      } else if (v === 1) {
        // 1: Cristalino Violeta (cabeza de gema flotante + visor magenta)
        ctx.fillStyle = '#090b10';
        ctx.fillRect(11, 24, 14, 14);
        ctx.fillStyle = '#5f27cd'; ctx.fillRect(13, 26, 10, 10);
        // Cabeza rombo de cristal
        ctx.fillStyle = '#090b10';
        ctx.fillRect(12, 6, 12, 18);
        ctx.fillRect(8, 10, 20, 10);
        ctx.fillStyle = '#e056fd';
        ctx.fillRect(14, 8, 8, 14);
        ctx.fillRect(10, 12, 16, 6);
        // Visor luminoso
        ctx.fillStyle = '#090b10'; ctx.fillRect(11, 13, 14, 4);
        ctx.fillStyle = '#00f3ff'; ctx.fillRect(13, 14, 10, 2);
        // Lightstick fucsia
        ctx.fillStyle = '#ff007f'; ctx.fillRect(4, 12, 4, 12);
      } else if (v === 2) {
        // 2: Reptil Tricorne Rocker (3 ojos rojos + cresta dorsal)
        ctx.fillStyle = '#090b10'; ctx.fillRect(10, 14, 16, 24);
        // Cresta rockera naranja
        ctx.fillStyle = '#ff6b6b';
        ctx.fillRect(16, 4, 4, 10);
        ctx.fillRect(12, 8, 4, 6);
        ctx.fillRect(20, 8, 4, 6);
        // Piel escamosa turquesa
        ctx.fillStyle = '#00a8a8'; ctx.fillRect(12, 15, 12, 12);
        ctx.fillStyle = '#222f3e'; ctx.fillRect(12, 27, 12, 11);
        // 3 ojos brillantes
        ctx.fillStyle = '#ffea00';
        ctx.fillRect(13, 19, 2, 3);
        ctx.fillRect(17, 16, 2, 3);
        ctx.fillRect(21, 19, 2, 3);
        // Mano cuernos
        ctx.fillStyle = '#00d2d3'; ctx.fillRect(5, 16, 4, 8);
      } else if (v === 3) {
        // 3: Medusa Astral Bi-Cola (campana translúcida neón y gafas oscuras)
        ctx.fillStyle = '#090b10';
        ctx.fillRect(8, 8, 20, 14);
        ctx.fillRect(10, 5, 16, 4);
        ctx.fillStyle = '#ff79c6';
        ctx.fillRect(10, 7, 16, 13);
        ctx.fillStyle = '#ffb8e6';
        ctx.fillRect(12, 9, 6, 4);
        // Gafas de sol pixeladas
        ctx.fillStyle = '#090b10';
        ctx.fillRect(11, 15, 6, 4);
        ctx.fillRect(19, 15, 6, 4);
        ctx.fillRect(17, 16, 2, 2);
        // Tentáculos luminosos abajo
        ctx.fillStyle = '#9b5de5';
        ctx.fillRect(10, 22, 4, 16);
        ctx.fillRect(16, 22, 4, 17);
        ctx.fillRect(22, 22, 4, 16);
      } else if (v === 4) {
        // 4: Gato Cósmico Estelar (orejas espaciales + cascabel dorado)
        ctx.fillStyle = '#090b10';
        ctx.fillRect(9, 12, 18, 26);
        ctx.fillRect(9, 6, 5, 7);
        ctx.fillRect(22, 6, 5, 7);
        ctx.fillStyle = '#4834d4';
        ctx.fillRect(11, 14, 14, 22);
        ctx.fillRect(10, 8, 3, 5);
        ctx.fillRect(23, 8, 3, 5);
        // Visor estrella
        ctx.fillStyle = '#00f3ff';
        ctx.fillRect(13, 17, 3, 3);
        ctx.fillRect(20, 17, 3, 3);
        // Cascabel dorado
        ctx.fillStyle = '#ffea00';
        ctx.fillRect(16, 26, 4, 4);
      } else {
        // 5: Slime Metálico Daft (casco cromado con ecualizador)
        ctx.fillStyle = '#090b10';
        ctx.fillRect(9, 9, 18, 29);
        ctx.fillStyle = '#808e9b';
        ctx.fillRect(11, 11, 14, 14);
        ctx.fillStyle = '#d2dae2';
        ctx.fillRect(12, 12, 12, 4);
        // Visor negro con barras neón
        ctx.fillStyle = '#090b10'; ctx.fillRect(11, 17, 14, 6);
        ctx.fillStyle = '#00f3ff'; ctx.fillRect(13, 19, 3, 2);
        ctx.fillStyle = '#ffea00'; ctx.fillRect(17, 18, 2, 3);
        ctx.fillStyle = '#ff2a85'; ctx.fillRect(20, 19, 3, 2);
        // Cuerpo cian
        ctx.fillStyle = '#00d2d3';
        ctx.fillRect(11, 25, 14, 12);
      }

      const obj = { canvas, width: w, height: h };
      this._alienCache.set(v, obj);
      return obj;
    }

    /**
     * 0B-EXT. PÚBLICO DE FANES CONQUISTADOS (+ RETOQUES DE VARIACIÓN Y GRISES MEDIO OCULTOS)
     * Usa los spritesheets *_festejo de los enemigos vencidos, retocados y cacheados en canvas 64x64
     * sin getImageData (100% seguro en file:// y 60 FPS constantes).
     */
    getCrowdSpectator(slotSeed = 0, isBackRow = false, animStep = 0) {
      const spriteCache = (typeof window !== 'undefined' && window.GAME_SPRITE_CACHE) ? window.GAME_SPRITE_CACHE : null;
      if (!spriteCache) return null;

      const fanKeys = [
        'enemy_apatico_festejo',
        'enemy_rush_citizen_festejo',
        'enemy_discount_runner_festejo',
        'enemy_algorithm_hater_festejo',
        'enemy_silence_drone_festejo',
        'enemy_overload_fan_festejo',
        'enemy_corp_producer_festejo',
        'enemy_audio_creeper_festejo',
        'enemy_sound_sniper_festejo',
        'enemy_mosh_punker_festejo',
        'enemy_loot_runner_festejo',
        'enemy_bouncer_guard_festejo',
        'enemy_mini_inspector_festejo',
        'enemy_mini_hipster_critic_festejo'
      ];
      const lurkerKeys = [
        'enemy_apatico',
        'enemy_rush_citizen',
        'enemy_discount_runner',
        'enemy_algorithm_hater',
        'enemy_audio_creeper',
        'enemy_sound_sniper',
        'enemy_overload_fan',
        'enemy_bouncer_guard'
      ];

      const bucket = Math.abs(Math.floor(slotSeed)) % 36;
      const isLurker = (bucket % 7 === 2) || (isBackRow && bucket % 6 === 4);
      const step = animStep ? 1 : 0;
      const cacheKey = `${bucket}_${isBackRow ? 1 : 0}_${step}`;
      if (this._fanSpectatorCache.has(cacheKey)) {
        return this._fanSpectatorCache.get(cacheKey);
      }

      const pool = isLurker ? lurkerKeys : fanKeys;
      const startIdx = Math.abs(bucket * 5 + (isBackRow ? 3 : 0)) % pool.length;
      let chosenKey = null;
      let srcImg = null;
      for (let t = 0; t < pool.length; t++) {
        const k = pool[(startIdx + t) % pool.length];
        const candidate = spriteCache[k];
        if (candidate && candidate.complete && candidate.naturalWidth > 0) {
          chosenKey = k;
          srcImg = candidate;
          break;
        }
      }
      if (!srcImg) return null;

      const size = 80;
      const { canvas, ctx } = this._createOffscreenCanvas(size, size);
      ctx.imageSmoothingEnabled = false;

      const cellW = srcImg.naturalWidth / 4;
      const cellH = srcImg.naturalHeight;
      const col = isLurker ? (step === 0 ? 0 : 1) : (step === 0 ? 0 : (bucket % 2 === 0 ? 2 : 3));
      const drawW = 66;
      const drawH = 66;
      const dx = Math.round((size - drawW) / 2);
      const dy = size - drawH - 2;

      ctx.drawImage(srcImg, col * cellW, 0, cellW, cellH, dx, dy, drawW, drawH);

      if (isLurker) {
        // Gris auténtico: sprite real del enemigo sin convertir escondido observando entre los fanes (sin dibujar capuchas encima)
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(18, 24, 34, 0.22)';
        ctx.fillRect(0, 0, size, size);
        ctx.restore();
      } else {
        // Re-tinte de vestimenta nítido para diferenciar personas del público
        const paletteWashes = [
          null,
          'rgba(0, 243, 255, 0.26)',
          'rgba(255, 42, 133, 0.26)',
          'rgba(46, 213, 115, 0.26)',
          'rgba(255, 211, 42, 0.26)',
          'rgba(162, 155, 254, 0.26)'
        ];
        const wash = paletteWashes[bucket % paletteWashes.length];
        if (wash) {
          ctx.save();
          ctx.globalCompositeOperation = 'source-atop';
          ctx.fillStyle = wash;
          ctx.fillRect(0, 30, size, size - 30); // Solo torso/ropa, deja rostro natural
          ctx.restore();
        }

        // Retoques pixel-art animados por frame para variedad real de recital
        const acc = (bucket + (isBackRow ? 2 : 0)) % 6;
        const armLift = step ? -5 : 0;
        if (acc === 1) {
          // Gafas oscuras / visor neón brillante
          ctx.fillStyle = '#090b10';
          ctx.fillRect(29, 26, 10, 5);
          ctx.fillRect(41, 26, 10, 5);
          ctx.fillRect(39, 27, 2, 2);
          ctx.fillStyle = step ? '#ffea00' : '#00f3ff';
          ctx.fillRect(31, 27, 5, 2);
          ctx.fillRect(43, 27, 5, 2);
        } else if (acc === 2) {
          // Gorra colorida hacia atrás o frente
          const capCol = (bucket % 2 === 0) ? '#ff4757' : '#00d2d3';
          ctx.fillStyle = '#090b10';
          ctx.fillRect(26, 11, 28, 9);
          ctx.fillStyle = capCol;
          ctx.fillRect(28, 12, 24, 6);
          ctx.fillRect(22, 16, 10, 4);
        } else if (acc === 3) {
          // Doble lightstick neón animándose al ritmo del recital
          ctx.fillStyle = '#ff007f';
          ctx.fillRect(10, 16 + armLift, 5, 17);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(11, 18 + armLift, 3, 13);
          ctx.fillStyle = '#00f3ff';
          ctx.fillRect(65, 16 + armLift, 5, 17);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(66, 18 + armLift, 3, 13);
          if (step) {
            ctx.fillStyle = 'rgba(255, 234, 0, 0.75)';
            ctx.fillRect(10, 12 + armLift, 5, 3);
            ctx.fillRect(65, 12 + armLift, 5, 3);
          }
        } else if (acc === 4) {
          // Celular grabando el recital con flash/pantalla viva
          ctx.fillStyle = '#090b10';
          ctx.fillRect(57, 19 + armLift, 10, 15);
          ctx.fillStyle = step ? '#00f3ff' : '#74b9ff';
          ctx.fillRect(58, 20 + armLift, 8, 12);
          ctx.fillStyle = step ? '#ffffff' : '#ffea00';
          ctx.fillRect(60, 21 + armLift, 4, 3);
        } else if (acc === 5) {
          // Vincha rockera neón con caída
          ctx.fillStyle = '#ff2a85';
          ctx.fillRect(27, 17, 26, 5);
          ctx.fillRect(53, 19, 5, 7);
        }
      }

      const isBig = chosenKey.includes('bouncer') || chosenKey.includes('inspector') || chosenKey.includes('hipster') || chosenKey.includes('corp');
      const obj = {
        canvas,
        width: size,
        height: size,
        drawSize: isBig ? 66 : (isBackRow ? 52 : 58),
        isLurker,
        mirror: (bucket % 2 === 1)
      };
      if (this._fanSpectatorCache.size >= 140) this._fanSpectatorCache.clear();
      this._fanSpectatorCache.set(cacheKey, obj);
      return obj;
    }

    /**
     * Dibuja una cabeza pixel-art escalonada en bloques nítidos (sin arcos vectoriales suaves)
     */
    _drawPixelHead(ctx, cx, cy, halfW, fillColor, outlineColor = '#090b10') {
      const r = halfW;
      ctx.fillStyle = outlineColor;
      ctx.fillRect(cx - r + 1, cy - r, r * 2 - 2, r * 2);
      ctx.fillRect(cx - r, cy - r + 1, r * 2, r * 2 - 2);
      ctx.fillStyle = fillColor;
      ctx.fillRect(cx - r + 2, cy - r + 1, r * 2 - 4, r * 2 - 2);
      ctx.fillRect(cx - r + 1, cy - r + 2, r * 2 - 2, r * 2 - 4);
      // Sombra inferior de mentón pixelada
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(cx - r + 2, cy + r - 3, r * 2 - 4, 2);
    }

    /**
     * 0. SPRITES PIXEL ART DE DROPS Y BOTÍN (ESTILO 16-BIT GBA/SNES, CACHÉ EN OFFSCREEN)
     */
    getDropSprite(type = 'XP', variant = 'default') {
      const key = `${type}_${variant}`;
      if (this._dropCache.has(key)) return this._dropCache.get(key);

      let canvasObj = null;
      const p = 2; // Escala de píxel lógico 2x2 para nitidez retro uniforme

      if (type === 'XP') {
        const w = 22, h = 24;
        const { canvas, ctx } = this._createOffscreenCanvas(w, h);
        const palettes = {
          cyan:     { dark: '#00628a', mid: '#00d2ff', light: '#99f6ff', glow: '#ffffff' },
          emerald:  { dark: '#0c7c45', mid: '#2ed573', light: '#8effbf', glow: '#ffffff' },
          gold:     { dark: '#b36b00', mid: '#ffea00', light: '#fff699', glow: '#ffffff' },
          amethyst: { dark: '#6c1b9e', mid: '#e056fd', light: '#f5b0ff', glow: '#ffffff' },
          crimson:  { dark: '#8c001a', mid: '#ff3838', light: '#ff99a8', glow: '#ffffff' }
        };
        const pal = palettes[variant] || palettes.cyan;
        // Silueta rombo pixelada
        const rows = [
          [5, 1], [4, 3], [3, 5], [2, 7], [1, 9], [1, 9], [2, 7], [3, 5], [4, 3], [5, 1]
        ];
        rows.forEach(([x0, len], r) => {
          ctx.fillStyle = '#090b10';
          ctx.fillRect(x0 * p, (r + 1) * p, len * p, p);
        });
        // Relleno de facetas
        ctx.fillStyle = pal.mid;
        ctx.fillRect(4 * p, 2 * p, 3 * p, 2 * p);
        ctx.fillRect(3 * p, 4 * p, 5 * p, 4 * p);
        ctx.fillRect(4 * p, 8 * p, 3 * p, 2 * p);
        // Sombra derecha/inferior
        ctx.fillStyle = pal.dark;
        ctx.fillRect(6 * p, 4 * p, 2 * p, 4 * p);
        ctx.fillRect(5 * p, 8 * p, 2 * p, 2 * p);
        // Faceta superior iluminada + brillo blanco
        ctx.fillStyle = pal.light;
        ctx.fillRect(3 * p, 4 * p, 2 * p, 3 * p);
        ctx.fillStyle = pal.glow;
        ctx.fillRect(4 * p, 3 * p, p, 2 * p);
        canvasObj = { canvas, width: w, height: h };
      } else if (type === 'HEALTH') {
        const w = 32, h = 30;
        const { canvas, ctx } = this._createOffscreenCanvas(w, h);
        const grid = [
          '..OOOO....OOOO..',
          '.ORRRRO..ORLLRO.',
          'ORRWLRROORRRRRRO',
          'ORWLLRRRRRRRRRRO',
          'ORRRRRRRRRRRRDRRO'.slice(0, 16),
          'ORRRRRRRRRRRRDRRO'.slice(0, 16),
          '.ORRRRRRRRRRDRO.',
          '..ORRRRRRRRDRO..',
          '...ORRRRRRDRO...',
          '....ORRRRDRO....',
          '.....ORRDRO.....',
          '......ORRO......',
          '.......OO.......'
        ];
        const colMap = { O: '#090b10', R: '#ff3838', L: '#ff7675', W: '#ffffff', D: '#b31217' };
        for (let y = 0; y < grid.length; y++) {
          for (let x = 0; x < grid[y].length; x++) {
            const ch = grid[y][x];
            if (colMap[ch]) {
              ctx.fillStyle = colMap[ch];
              ctx.fillRect(x * p, (y + 1) * p, p, p);
            }
          }
        }
        canvasObj = { canvas, width: w, height: h };
      } else if (type === 'MAGNET') {
        const w = 32, h = 32;
        const { canvas, ctx } = this._createOffscreenCanvas(w, h);
        const grid = [
          '....OOOOOOOO....',
          '..OORRRRRRRROO..',
          '.ORRRRRLLRRRROO.',
          '.ORROOOOOOOORRO.',
          '.ORRO......ORRO.',
          '.ORRO......ORRO.',
          '.ORRO......ORRO.',
          '.OSSO......OSSO.',
          '.OSSO......OSSO.',
          '.OCCO......OCCO.',
          '.OCCO......OCCO.',
          '..OO........OO..'
        ];
        const colMap = { O: '#090b10', R: '#ff4757', L: '#ff9ff3', S: '#dfe6e9', C: '#00d2d3' };
        for (let y = 0; y < grid.length; y++) {
          for (let x = 0; x < grid[y].length; x++) {
            const ch = grid[y][x];
            if (colMap[ch]) {
              ctx.fillStyle = colMap[ch];
              ctx.fillRect(x * p, (y + 2) * p, p, p);
            }
          }
        }
        canvasObj = { canvas, width: w, height: h };
      } else if (type === 'COIN') {
        const w = 22, h = 22;
        const { canvas, ctx } = this._createOffscreenCanvas(w, h);
        const narrow = (variant === 'spin' || variant === 1);
        const grid = narrow ? [
          '...OOOOO...',
          '..OGGGYGO..',
          '..OGGWYGO..',
          '..OGGYGGO..',
          '..OGGYGGO..',
          '..OGGYDGO..',
          '..OGGGDGO..',
          '...OOOOO...'
        ] : [
          '...OOOOO...',
          '..OGGGGGGO.',
          '.OGWGGYGGGO',
          '.OGGGYYGGOO',
          '.OGGGYYGGOO',
          '.OGGDGGGGOO',
          '..OGGGGGDO.',
          '...OOOOO...'
        ];
        const colMap = { O: '#090b10', G: '#ffd32a', Y: '#fff200', W: '#ffffff', D: '#d35400' };
        for (let y = 0; y < grid.length; y++) {
          for (let x = 0; x < grid[y].length; x++) {
            const ch = grid[y][x];
            if (colMap[ch]) {
              ctx.fillStyle = colMap[ch];
              ctx.fillRect(x * p, (y + 1) * p, p, p);
            }
          }
        }
        canvasObj = { canvas, width: w, height: h };
      } else if (type === 'CHEST') {
        const w = 56, h = 48;
        const { canvas, ctx } = this._createOffscreenCanvas(w, h);
        // Contorno exterior cofre pixel art GBA
        ctx.fillStyle = '#090b10';
        ctx.fillRect(4, 6, 48, 36);
        // Tapa superior curva escalonada
        ctx.fillStyle = '#b35c1e';
        ctx.fillRect(6, 8, 44, 14);
        ctx.fillStyle = '#d97a2b';
        ctx.fillRect(8, 10, 40, 6);
        // Cuerpo madera inferior con vetas pixeladas
        ctx.fillStyle = '#7b3910';
        ctx.fillRect(6, 24, 44, 16);
        ctx.fillStyle = '#5c2808';
        ctx.fillRect(6, 30, 44, 2);
        ctx.fillRect(6, 36, 44, 2);
        // Bandas metálicas doradas + remaches
        ctx.fillStyle = '#ffd32a';
        ctx.fillRect(6, 20, 44, 4);
        ctx.fillRect(10, 8, 4, 32);
        ctx.fillRect(42, 8, 4, 32);
        ctx.fillStyle = '#fff699';
        ctx.fillRect(10, 10, 2, 4);
        ctx.fillRect(42, 10, 2, 4);
        // Cerradura esmeralda central
        ctx.fillStyle = '#090b10';
        ctx.fillRect(23, 18, 10, 11);
        ctx.fillStyle = '#ffd32a';
        ctx.fillRect(24, 19, 8, 9);
        ctx.fillStyle = '#2ed573';
        ctx.fillRect(26, 22, 4, 4);
        canvasObj = { canvas, width: w, height: h };
      }

      if (canvasObj) this._dropCache.set(key, canvasObj);
      return canvasObj;
    }

    /**
     * Crea un canvas offscreen optimizado con imageSmoothing = false
     */
    _createOffscreenCanvas(width, height) {
      const c = document.createElement('canvas');
      c.width = Math.ceil(width);
      c.height = Math.ceil(height);
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.webkitImageSmoothingEnabled = false;
        ctx.mozImageSmoothingEnabled = false;
        ctx.msImageSmoothingEnabled = false;
      }
      return { canvas: c, ctx: ctx };
    }

    // ========================================================
    // 1. BAFLES / OBSTÁCULOS 2.5D PIXEL ART
    // ========================================================
    getObstacleCanvas(obs) {
      const obsType = obs.type || 'speaker_large_1';
      const atlasImg = (typeof window !== 'undefined' && window.GAME_SPRITE_CACHE) ? window.GAME_SPRITE_CACHE.arena_tiles : null;
      const atlasReady = !!(atlasImg && atlasImg.complete && atlasImg.naturalWidth > 0);
      const key = `${obs.id || obs.label}_${obsType}_${obs.color}_${obs.accent}_${atlasReady ? 'atl' : 'fb'}`;
      if (this._obstacleCache.has(key)) {
        return this._obstacleCache.get(key);
      }

      const r = obs.radius || 40;
      const h = obs.height || 70;
      const pad = 18;
      const w = r * 2 + pad * 2;
      const totalH = h + r * 1.5 + pad * 2;

      const { canvas, ctx } = this._createOffscreenCanvas(w, totalH);
      ctx.imageSmoothingEnabled = false;
      const cx = Math.round(w / 2);
      const baseCy = Math.round(totalH - pad - r * 0.45);
      const topY = Math.round(baseCy - h);
      const boxW = Math.round(r * 1.84);
      const boxLeft = Math.round(cx - boxW / 2);
      const accent = obs.accent || '#00f3ff';

      // Sombra de contacto sólida (anclada al piso, nunca flotando)
      ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
      ctx.fillRect(boxLeft - 4, baseCy - 2, boxW + 8, 8);
      ctx.fillRect(boxLeft, baseCy + 5, boxW, 4);

      const atlasObsRegions = {
        speaker_large_1:      { sx: 50,   sy: 602,  sw: 212, sh: 344 },
        speaker_large_2:      { sx: 294,  sy: 602,  sw: 196, sh: 344 },
        speaker_single_3:     { sx: 534,  sy: 602,  sw: 188, sh: 338 },
        amp_combo_1:          { sx: 758,  sy: 602,  sw: 206, sh: 344 },
        amp_combo_2:          { sx: 978,  sy: 602,  sw: 206, sh: 344 },
        mixing_console_large: { sx: 1218, sy: 632,  sw: 316, sh: 314 },
        rack_cabinet_1:       { sx: 2206, sy: 636,  sw: 204, sh: 308 },
        rack_cabinet_2:       { sx: 2434, sy: 602,  sw: 248, sh: 344 },
        generator_core_box:   { sx: 1382, sy: 1262, sw: 216, sh: 226 },
        transformer_boxes:    { sx: 1632, sy: 1262, sw: 266, sh: 226 }
      };
      const reg = atlasReady ? atlasObsRegions[obsType] : null;
      if (reg) {
        const sc = Math.min((w - 8) / reg.sw, (h + r * 0.65) / reg.sh);
        const dw = Math.round(reg.sw * sc);
        const dh = Math.round(reg.sh * sc);
        ctx.drawImage(atlasImg, reg.sx, reg.sy, reg.sw, reg.sh, Math.round(cx - dw / 2), Math.round(baseCy - dh + 6), dw, dh);
      } else if (obsType === 'amp_combo_1' || obsType === 'amp_combo_2') {
        ctx.fillStyle = '#090b10'; ctx.fillRect(boxLeft - 2, topY + 4, boxW + 4, h + 2);
        ctx.fillStyle = '#1b2232'; ctx.fillRect(boxLeft, topY + 6, boxW, h - 2);
        ctx.fillStyle = '#2d3748'; ctx.fillRect(boxLeft + 2, topY + 6, boxW - 4, 8);
        ctx.fillStyle = '#0f131c'; ctx.fillRect(boxLeft + 6, topY + 16, boxW - 12, h - 18);
        this._drawPixelHead(ctx, cx, Math.round(topY + 16 + (h - 18) / 2), Math.min(12, Math.floor(boxW * 0.24)), '#1f2937', '#090b10');
        ctx.fillStyle = accent; ctx.fillRect(boxLeft + 6, topY + 8, boxW - 12, 3);
      } else if (obsType === 'mixing_console_large') {
        ctx.fillStyle = '#090b10'; ctx.fillRect(boxLeft - 6, topY + 8, boxW + 12, h);
        ctx.fillStyle = '#485460';
        ctx.fillRect(boxLeft, baseCy - 20, 8, 22);
        ctx.fillRect(boxLeft + boxW - 8, baseCy - 20, 8, 22);
        ctx.fillStyle = '#1e272e'; ctx.fillRect(boxLeft - 4, topY + 10, boxW + 8, h - 24);
        ctx.fillStyle = '#2c3a47'; ctx.fillRect(boxLeft - 2, topY + 12, boxW + 4, h - 30);
        for (let f = 0; f < 7; f++) {
          const fx = boxLeft + 6 + f * Math.floor((boxW - 12) / 7);
          ctx.fillStyle = '#090b10'; ctx.fillRect(fx, topY + 24, 3, h - 46);
          ctx.fillStyle = (f % 2 === 0) ? '#00f3ff' : '#ff2a85';
          ctx.fillRect(fx - 1, topY + 28 + (f % 3) * 6, 5, 4);
        }
        ctx.fillStyle = '#ffea00'; ctx.fillRect(boxLeft + 4, topY + 15, Math.floor(boxW * 0.4), 4);
        ctx.fillStyle = '#2ed573'; ctx.fillRect(boxLeft + Math.floor(boxW * 0.5), topY + 15, Math.floor(boxW * 0.4), 4);
      } else if (obsType === 'rack_cabinet_1' || obsType === 'rack_cabinet_2') {
        ctx.fillStyle = '#090b10'; ctx.fillRect(boxLeft - 2, topY + 2, boxW + 4, h + 4);
        ctx.fillStyle = '#161b28'; ctx.fillRect(boxLeft, topY + 4, boxW, h);
        ctx.fillStyle = '#2a334a'; ctx.fillRect(boxLeft + 2, topY + 4, boxW - 4, 8);
        for (let row = 0; row < 5; row++) {
          const ry = topY + 16 + row * Math.floor((h - 20) / 5);
          ctx.fillStyle = '#090b10'; ctx.fillRect(boxLeft + 5, ry, boxW - 10, 10);
          ctx.fillStyle = (row % 2 === 0) ? accent : '#ffea00';
          ctx.fillRect(boxLeft + 8, ry + 3, Math.floor((boxW - 20) * (0.4 + (row % 3) * 0.25)), 4);
          ctx.fillStyle = '#dfe6e9'; ctx.fillRect(boxLeft + boxW - 12, ry + 3, 4, 4);
        }
      } else if (obsType === 'generator_core_box' || obsType === 'transformer_boxes') {
        ctx.fillStyle = '#090b10'; ctx.fillRect(boxLeft - 2, topY + 4, boxW + 4, h + 2);
        ctx.fillStyle = '#1b2230'; ctx.fillRect(boxLeft, topY + 6, boxW, h - 2);
        ctx.fillStyle = '#576574'; ctx.fillRect(boxLeft + 2, topY + 6, boxW - 4, 8);
        ctx.fillStyle = '#e67e22';
        ctx.fillRect(boxLeft + 4, topY + 18, 8, h - 22);
        ctx.fillRect(boxLeft + boxW - 12, topY + 18, 8, h - 22);
        const coreY = Math.round(topY + 12 + h * 0.45);
        this._drawPixelHead(ctx, cx, coreY, Math.min(16, Math.floor(boxW * 0.25)), accent, '#090b10');
        ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 4, coreY - 4, 6, 4);
      } else {
        // Bafle Dual-Woofer 16-bit Pixel Art sin artefactos
        ctx.fillStyle = '#090b10'; ctx.fillRect(boxLeft - 2, topY + 6, boxW + 4, h + 2);
        ctx.fillStyle = '#141824'; ctx.fillRect(boxLeft, topY + 8, boxW, h - 2);
        ctx.fillStyle = '#252e42'; ctx.fillRect(boxLeft + 4, topY, boxW - 8, 8);
        ctx.fillStyle = '#090b10'; ctx.fillRect(boxLeft + 4, topY, boxW - 8, 2);
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        for (let gy = topY + 12; gy < baseCy - 4; gy += 4) ctx.fillRect(boxLeft + 4, gy, boxW - 8, 2);
        const coneR = Math.min(18, Math.floor(boxW * 0.30));
        [Math.round(topY + 8 + h * 0.30), Math.round(topY + 8 + h * 0.72)].forEach((coneY) => {
          this._drawPixelHead(ctx, cx, coneY, coneR, '#0d111a', '#2d3436');
          this._drawPixelHead(ctx, cx, coneY, Math.max(6, Math.floor(coneR * 0.68)), '#1b2232', accent);
          this._drawPixelHead(ctx, cx, coneY, Math.max(3, Math.floor(coneR * 0.28)), '#dfe6e9', '#090b10');
          ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 2, coneY - 2, 2, 2);
        });
        ctx.fillStyle = accent; ctx.fillRect(boxLeft + 6, Math.round(topY + 8 + h * 0.50), boxW - 12, 3);
        ctx.fillStyle = '#808e9b';
        ctx.fillRect(boxLeft, topY + 8, 5, 5); ctx.fillRect(boxLeft + boxW - 5, topY + 8, 5, 5);
        ctx.fillRect(boxLeft, baseCy - 5, 5, 5); ctx.fillRect(boxLeft + boxW - 5, baseCy - 5, 5, 5);
      }

      const cachedObj = {
        canvas: canvas,
        width: w,
        height: totalH,
        offsetX: cx,
        offsetY: baseCy,
        anchorX: cx,
        anchorY: baseCy
      };

      this._obstacleCache.set(key, cachedObj);
      return cachedObj;
    }

    // ========================================================
    // 2. CHARCOS IRREGULARES PIXEL ART
    // ========================================================
    getPuddleCanvas(puddle) {
      const key = `${puddle.id}_${puddle.radius}_${puddle.border}`;
      if (this._puddleCache.has(key)) {
        return this._puddleCache.get(key);
      }

      const r = puddle.radius || 90;
      const pad = 12;
      const w = r * 2 + pad * 2;
      const h = r * 1.3 + pad * 2;

      const { canvas, ctx } = this._createOffscreenCanvas(w, h);
      const cx = w / 2;
      const cy = h / 2;

      // Forma orgánica pixelada con escalones (no elipse pura)
      // Generamos puntos perimetrales con perturbaciones discretas
      ctx.save();
      const points = [];
      const numSteps = 24;
      for (let i = 0; i < numSteps; i++) {
        const a = (i / numSteps) * Math.PI * 2;
        // Pseudo-random determinista según id
        const wobble = Math.sin(a * 3 + r) * 7 + Math.cos(a * 5) * 5;
        const radX = (r + wobble);
        const radY = (r * 0.58 + wobble * 0.45);
        // Cuantizar a cuadrícula pixel art de 3px
        const px = Math.round((cx + Math.cos(a) * radX) / 3) * 3;
        const py = Math.round((cy + Math.sin(a) * radY) / 3) * 3;
        points.push({ x: px, y: py });
      }

      // Relleno corporal translúcido coloreado
      ctx.fillStyle = puddle.color || 'rgba(0, 243, 255, 0.22)';
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
      }
      ctx.closePath();
      ctx.fill();

      // Borde pixelado oscuro con acento neón
      ctx.strokeStyle = '#0a0d14';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.strokeStyle = puddle.border || '#00f3ff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Ondulaciones / anillos de agua interiores
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 4, r * 0.55, r * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();

      // Destellos pixelados de luz estáticos
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - r * 0.35, cy - r * 0.15, 3, 3);
      ctx.fillRect(cx - r * 0.35 + 3, cy - r * 0.15 + 1, 2, 2);
      ctx.fillRect(cx + r * 0.25, cy + r * 0.10, 3, 3);

      ctx.restore();

      const cachedObj = {
        canvas: canvas,
        width: w,
        height: h,
        offsetX: cx,
        offsetY: cy,
        radius: r
      };

      this._puddleCache.set(key, cachedObj);
      return cachedObj;
    }

    // ========================================================
    // 3. SPRITES PIXEL ART DE ARQUETIPOS DE ENEMIGOS Y NPCS (16-BIT 2px CRISP SHADING)
    // ========================================================
    _p(ctx, x, y, w, h, col) {
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, Math.max(2, Math.round(w / 2) * 2), Math.max(2, Math.round(h / 2) * 2));
    }

    _drawCrispHumanBase(ctx, cx, baseY, legOff, bob, opts = {}) {
      const p = 2;
      const pantsDark = opts.pantsDark || '#131820';
      const pantsMid = opts.pantsMid || '#273042';
      const shoeCol = opts.shoeCol || '#090b10';
      const legSpread = opts.legSpread || 1;
      // Sombra de contorno & piernas articuladas 2x2
      ctx.fillStyle = '#090b10';
      ctx.fillRect(cx - 8, baseY - 16 + legOff * legSpread, 6, 14);
      ctx.fillRect(cx + 2, baseY - 16 - legOff * legSpread, 6, 14);
      ctx.fillStyle = pantsMid;
      ctx.fillRect(cx - 6, baseY - 15 + legOff * legSpread, 4, 10);
      ctx.fillRect(cx + 2, baseY - 15 - legOff * legSpread, 4, 10);
      ctx.fillStyle = pantsDark;
      ctx.fillRect(cx - 6, baseY - 10 + legOff * legSpread, 2, 5);
      ctx.fillRect(cx + 4, baseY - 10 - legOff * legSpread, 2, 5);
      // Zapatillas con punta iluminada
      ctx.fillStyle = shoeCol;
      ctx.fillRect(cx - 9, baseY - 4 + legOff * legSpread, 7, 4);
      ctx.fillRect(cx + 2, baseY - 4 - legOff * legSpread, 7, 4);
      ctx.fillStyle = opts.shoeAccent || '#636e72';
      ctx.fillRect(cx - 8, baseY - 3 + legOff * legSpread, 3, 2);
      ctx.fillRect(cx + 5, baseY - 3 - legOff * legSpread, 3, 2);

      // Torso con contorno #090b10 + triple tono sombreado
      const tw = opts.torsoW || 16;
      const th = opts.torsoH || 16;
      const ty = baseY - 14 - th + bob;
      ctx.fillStyle = '#090b10';
      ctx.fillRect(cx - tw / 2 - p, ty - p, tw + p * 2, th + p * 2);
      ctx.fillStyle = opts.torsoColor || '#2f3542';
      ctx.fillRect(cx - tw / 2, ty, tw, th);
      ctx.fillStyle = opts.torsoHi || 'rgba(255,255,255,0.18)';
      ctx.fillRect(cx - tw / 2 + 2, ty + 2, Math.max(4, tw - 6), 4);
      ctx.fillStyle = opts.torsoSh || 'rgba(0,0,0,0.28)';
      ctx.fillRect(cx - tw / 2, ty + th - 4, tw, 4);

      // Cabeza pixelada nítida
      const hr = opts.headR || 7;
      const hy = ty - hr - 1 + (opts.headOffY || 0);
      const hx = cx + (opts.headOffX || 0);
      this._drawPixelHead(ctx, hx, hy, hr, opts.skinColor || '#a4b0be', '#090b10');
      return { hx, hy, ty, tw, th };
    }

    getEnemySprite(shape, walkFrame = 0, color = '#74b9ff', isFlashing = false) {
      const frameKey = `${shape}_${walkFrame ? 1 : 0}_${color}_${isFlashing ? 1 : 0}`;
      if (this._enemyCache.has(frameKey)) {
        return this._enemyCache.get(frameKey);
      }

      const isBouncer = (shape === 'person_bouncer');
      const w = isBouncer ? 72 : 52;
      const h = isBouncer ? 76 : 58;
      const { canvas, ctx } = this._createOffscreenCanvas(w, h);
      ctx.imageSmoothingEnabled = false;
      const cx = w / 2;
      const baseY = isBouncer ? 60 : 46;
      const legOff = walkFrame ? 2 : -2;
      const bob = walkFrame ? -2 : 0;

      ctx.save();

      // 1. CELL_ZOMBIE (Zombi del celular: capucha oscura + luz cian pixelada reflejada en el rostro)
      if (shape === 'person_phone') {
        const g = this._drawCrispHumanBase(ctx, cx, baseY, legOff, bob, {
          torsoColor: isFlashing ? '#ffffff' : '#2f3542',
          skinColor: isFlashing ? '#ffffff' : '#8395a7',
          headOffX: 2, headOffY: 1, shoeAccent: '#74b9ff'
        });
        // Capucha despeinada & ojo zombi
        ctx.fillStyle = isFlashing ? '#ffffff' : '#1e272e';
        ctx.fillRect(g.hx - 8, g.hy - 8, 14, 5);
        ctx.fillRect(g.hx - 8, g.hy - 4, 4, 6);
        // Brillo azul de pantalla en mejilla y ojos
        ctx.fillStyle = '#00f3ff';
        ctx.fillRect(g.hx + 1, g.hy - 1, 3, 2);
        ctx.fillStyle = '#74b9ff';
        ctx.fillRect(g.hx + 2, g.hy + 2, 4, 2);
        // Brazos adelantados sosteniendo teléfono
        ctx.fillStyle = isFlashing ? '#ffffff' : '#57606f';
        ctx.fillRect(cx + 4, g.ty + 4, 6, 4);
        // Smartphone crisp pixel-art
        ctx.fillStyle = '#090b10'; ctx.fillRect(cx + 7, g.ty - 1, 8, 12);
        ctx.fillStyle = '#00a8ff'; ctx.fillRect(cx + 9, g.ty + 1, 4, 8);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(cx + 9, g.ty + 2, 2, 2);
      }
      // 2. RUSH_CITIZEN (Ejecutivo apurado con traje, corbata roja y portafolio)
      else if (shape === 'person_briefcase') {
        const g = this._drawCrispHumanBase(ctx, cx, baseY, legOff, bob, {
          torsoW: 16, torsoH: 16, legSpread: 2,
          torsoColor: isFlashing ? '#ffffff' : '#57606f',
          skinColor: isFlashing ? '#ffffff' : '#d2dae2',
          shoeCol: '#090b10', headOffX: 2
        });
        // Camisa blanca & Corbata roja ondeando
        ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 2, g.ty + 1, 5, 7);
        ctx.fillStyle = '#ff4757'; ctx.fillRect(cx, g.ty + 2, 3, 10);
        // Peinado ejecutivo & ojos apurados
        ctx.fillStyle = '#1e272e';
        ctx.fillRect(g.hx - 7, g.hy - 8, 14, 4);
        ctx.fillRect(g.hx + 3, g.hy - 6, 4, 3);
        ctx.fillStyle = '#ff3838'; ctx.fillRect(g.hx + 2, g.hy - 1, 3, 2);
        // Portafolio pixelado
        const bx = cx + 9, by = g.ty + 6 + (walkFrame ? 2 : -1);
        ctx.fillStyle = '#090b10'; ctx.fillRect(bx, by, 13, 11);
        ctx.fillStyle = '#8e3b46'; ctx.fillRect(bx + 2, by + 2, 9, 7);
        ctx.fillStyle = '#ffea00'; ctx.fillRect(bx + 5, by - 1, 4, 2);
      }
      // 3. DISCOUNT_RUNNER (Enjambre veloz deportivo)
      else if (shape === 'person_runner') {
        const g = this._drawCrispHumanBase(ctx, cx, baseY, legOff, bob, {
          torsoW: 14, torsoH: 14, legSpread: 2,
          torsoColor: isFlashing ? '#ffffff' : '#ffa502',
          skinColor: isFlashing ? '#ffffff' : '#f5cd79',
          headR: 6, shoeAccent: '#ff4757'
        });
        // Número dorsal / franja deportiva blanca
        ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 2, g.ty + 4, 4, 6);
        // Gorra roja con visera adelantada
        ctx.fillStyle = '#090b10'; ctx.fillRect(g.hx - 7, g.hy - 8, 15, 5);
        ctx.fillStyle = '#ff3838'; ctx.fillRect(g.hx - 6, g.hy - 7, 11, 3);
        ctx.fillRect(g.hx + 3, g.hy - 5, 5, 2);
        // Volante de descuento en mano
        ctx.fillStyle = '#090b10'; ctx.fillRect(cx + 6, g.ty + 3, 9, 9);
        ctx.fillStyle = '#ff4757'; ctx.fillRect(cx + 7, g.ty + 4, 7, 7);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(cx + 9, g.ty + 6, 3, 2);
      }
      // 4. BOUNCER_GUARD (Patovica Colosal con Armadura de Titanio y Lentes)
      else if (shape === 'person_bouncer') {
        ctx.fillStyle = '#090b10';
        ctx.fillRect(cx - 17, baseY - 22 + legOff, 13, 22 - legOff);
        ctx.fillRect(cx + 4, baseY - 22 - legOff, 13, 22 + legOff);
        ctx.fillStyle = isFlashing ? '#ffffff' : '#57606f';
        ctx.fillRect(cx - 15, baseY - 18 + legOff, 9, 14);
        ctx.fillRect(cx + 6, baseY - 18 - legOff, 9, 14);
        // Torso pesado blindado
        ctx.fillStyle = '#090b10'; ctx.fillRect(cx - 28, baseY - 52 + bob, 56, 34);
        ctx.fillStyle = isFlashing ? '#ffffff' : '#2f3542'; ctx.fillRect(cx - 25, baseY - 49 + bob, 50, 28);
        // Placas metálicas pectorales + brillo acero
        ctx.fillStyle = isFlashing ? '#ffffff' : '#718093';
        ctx.fillRect(cx - 21, baseY - 45 + bob, 19, 16);
        ctx.fillRect(cx + 2, baseY - 45 + bob, 19, 16);
        ctx.fillStyle = '#dfe6e9';
        ctx.fillRect(cx - 19, baseY - 43 + bob, 15, 3);
        ctx.fillRect(cx + 4, baseY - 43 + bob, 15, 3);
        // Hombreras
        ctx.fillStyle = '#090b10';
        ctx.fillRect(cx - 31, baseY - 53 + bob, 12, 16);
        ctx.fillRect(cx + 19, baseY - 53 + bob, 12, 16);
        ctx.fillStyle = isFlashing ? '#ffffff' : '#636e72';
        ctx.fillRect(cx - 29, baseY - 51 + bob, 8, 12);
        ctx.fillRect(cx + 21, baseY - 51 + bob, 8, 12);
        // Cabeza + gafas + pinganillo
        this._drawPixelHead(ctx, cx, baseY - 59 + bob, 11, isFlashing ? '#ffffff' : '#a4b0be');
        ctx.fillStyle = '#000000'; ctx.fillRect(cx - 9, baseY - 62 + bob, 18, 5);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 7, baseY - 61 + bob, 4, 2); ctx.fillRect(cx + 3, baseY - 61 + bob, 4, 2);
        ctx.fillStyle = '#00f3ff'; ctx.fillRect(cx + 10, baseY - 59 + bob, 3, 3);
      }
      // 5. ALGORITHM_HATER (Cultista del Hater con Capucha Carmesí y Dislike)
      else if (shape === 'person_hater') {
        const g = this._drawCrispHumanBase(ctx, cx, baseY, legOff, bob, {
          torsoW: 16, torsoH: 18,
          torsoColor: isFlashing ? '#ffffff' : '#2d3436',
          skinColor: isFlashing ? '#ffffff' : '#353b48'
        });
        // Borde neón rojo de túnica
        ctx.fillStyle = '#ff3838'; ctx.fillRect(cx - 8, g.ty + 14, 16, 2);
        ctx.fillStyle = '#090b10'; ctx.fillRect(g.hx - 8, g.hy - 8, 16, 12);
        ctx.fillStyle = '#1b1124'; ctx.fillRect(g.hx - 6, g.hy - 6, 12, 9);
        // Ojos carmesí encendidos
        ctx.fillStyle = '#ff3838'; ctx.fillRect(g.hx - 4, g.hy - 2, 3, 3); ctx.fillRect(g.hx + 1, g.hy - 2, 3, 3);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(g.hx - 3, g.hy - 1, 1, 1); ctx.fillRect(g.hx + 2, g.hy - 1, 1, 1);
        // Holograma pixelado Dislike
        ctx.fillStyle = '#090b10'; ctx.fillRect(cx + 9, g.ty - 2, 12, 12);
        ctx.fillStyle = '#ff3838'; ctx.fillRect(cx + 10, g.ty - 1, 10, 10);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(cx + 13, g.ty + 2, 4, 5);
      }
      // 6. SILENCE_DRONE (Dron Supresor Cyber con Megáfono Octogonal)
      else if (shape === 'person_silence') {
        const hbob = bob - 2;
        ctx.fillStyle = '#090b10';
        ctx.fillRect(cx - 9, baseY - 12, 5, 10);
        ctx.fillRect(cx + 4, baseY - 12, 5, 10);
        this._drawPixelHead(ctx, cx, baseY - 26 + hbob, 12, isFlashing ? '#ffffff' : '#353b48', '#090b10');
        ctx.fillStyle = '#1e272e'; ctx.fillRect(cx - 8, baseY - 32 + hbob, 16, 12);
        ctx.fillStyle = '#dfe6e9'; ctx.fillRect(cx - 4, baseY - 28 + hbob, 7, 5);
        ctx.fillStyle = '#718093'; ctx.fillRect(cx + 3, baseY - 30 + hbob, 4, 9);
        ctx.fillStyle = '#b2bec3'; ctx.fillRect(cx + 7, baseY - 32 + hbob, 4, 13);
        // Antena + LED
        ctx.fillStyle = '#090b10'; ctx.fillRect(cx - 2, baseY - 45 + hbob, 4, 9);
        ctx.fillStyle = '#ff3838'; ctx.fillRect(cx - 2, baseY - 47 + hbob, 4, 4);
      }
      // 7. OVERLOAD_FAN (Fanático Explosivo con Batería de Sobrecarga y Mecha)
      else if (shape === 'person_overload_fan') {
        const g = this._drawCrispHumanBase(ctx, cx, baseY, legOff, bob, {
          torsoW: 16, torsoH: 15, legSpread: 2,
          torsoColor: isFlashing ? '#ffffff' : '#d63031',
          skinColor: isFlashing ? '#ffffff' : '#f8c291',
          shoeAccent: '#ffea00'
        });
        ctx.fillStyle = '#ffea00'; ctx.fillRect(cx - 2, g.ty + 4, 4, 7);
        // Mochila explosiva de neón en espalda
        ctx.fillStyle = '#090b10'; ctx.fillRect(cx - 13, g.ty + 1, 6, 14);
        ctx.fillStyle = '#ffea00'; ctx.fillRect(cx - 12, g.ty + 2, 4, 11);
        ctx.fillStyle = '#ff3838'; ctx.fillRect(cx - 11, g.ty - 2, 3, 4);
        // Vincha roja y mirada furiosa
        ctx.fillStyle = '#ff3838'; ctx.fillRect(g.hx - 7, g.hy - 6, 14, 3);
        ctx.fillStyle = '#090b10'; ctx.fillRect(g.hx - 4, g.hy - 1, 3, 2); ctx.fillRect(g.hx + 1, g.hy - 1, 3, 2);
      }
      // 8. CORP_PRODUCER (Productor Discográfico Invocador)
      else if (shape === 'person_corp_producer') {
        const g = this._drawCrispHumanBase(ctx, cx, baseY, legOff, bob, {
          torsoW: 22, torsoH: 18,
          torsoColor: isFlashing ? '#ffffff' : '#6c5ce7',
          skinColor: isFlashing ? '#ffffff' : '#f8c291',
          headR: 8
        });
        ctx.fillStyle = '#1e272e'; ctx.fillRect(cx - 4, g.ty + 1, 8, 15);
        ctx.fillStyle = '#ffea00'; ctx.fillRect(cx - 1, g.ty + 2, 2, 11);
        // Pelo engominado & gafas doradas
        ctx.fillStyle = '#2d3436'; ctx.fillRect(g.hx - 8, g.hy - 9, 16, 5);
        ctx.fillStyle = '#ffea00'; ctx.fillRect(g.hx - 6, g.hy - 3, 5, 3); ctx.fillRect(g.hx + 1, g.hy - 3, 5, 3);
        // Pergamino de contrato
        ctx.fillStyle = '#090b10'; ctx.fillRect(cx + 11, g.ty + 3, 10, 12);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(cx + 12, g.ty + 4, 8, 10);
        ctx.fillStyle = '#9b5de5'; ctx.fillRect(cx + 14, g.ty + 6, 4, 2); ctx.fillRect(cx + 14, g.ty + 9, 4, 2);
      }
      // 9. AUDIO_CABLE_CREEPER (Enredadera Viva de Cables Eléctricos)
      else if (shape === 'person_cable_creeper') {
        ctx.fillStyle = '#090b10';
        ctx.fillRect(cx - 9, baseY - 10 + legOff, 5, 10 - legOff);
        ctx.fillRect(cx + 4, baseY - 10 - legOff, 5, 10 + legOff);
        ctx.fillStyle = '#090b10'; ctx.fillRect(cx - 12, baseY - 30 + bob, 24, 22);
        ctx.fillStyle = isFlashing ? '#ffffff' : '#2d3436'; ctx.fillRect(cx - 10, baseY - 28 + bob, 20, 18);
        // Bobinas eléctricas naranja + chispas
        ctx.fillStyle = '#f39c12';
        ctx.fillRect(cx - 9, baseY - 24 + bob, 18, 3);
        ctx.fillRect(cx - 7, baseY - 18 + bob, 14, 3);
        ctx.fillStyle = '#00f3ff';
        ctx.fillRect(cx - 9, baseY - 20 + bob, 3, 3);
        ctx.fillRect(cx + 7, baseY - 14 + bob, 3, 3);
        // Ojos ámbar brillantes
        ctx.fillStyle = '#ffea00';
        ctx.fillRect(cx - 6, baseY - 26 + bob, 4, 3);
        ctx.fillRect(cx + 2, baseY - 26 + bob, 4, 3);
      }
      // 10. SOUND_ENGINEER_SNIPER (Sonidista Francotirador Láser)
      else if (shape === 'person_sniper') {
        const g = this._drawCrispHumanBase(ctx, cx, baseY, legOff, bob, {
          torsoW: 16, torsoH: 18,
          torsoColor: isFlashing ? '#ffffff' : '#00b894',
          skinColor: isFlashing ? '#ffffff' : '#f8c291',
          shoeAccent: '#00f3ff'
        });
        // Auriculares de estudio pixelados
        ctx.fillStyle = '#090b10'; ctx.fillRect(g.hx - 10, g.hy - 4, 4, 8); ctx.fillRect(g.hx + 6, g.hy - 4, 4, 8);
        ctx.fillStyle = '#dfe6e9'; ctx.fillRect(g.hx - 8, g.hy - 9, 16, 3);
        // Visor táctico cian + Boom Mic Laser
        ctx.fillStyle = '#ff3838'; ctx.fillRect(g.hx + 1, g.hy - 2, 4, 3);
        ctx.fillStyle = '#090b10'; ctx.fillRect(cx + 7, g.ty + 2, 16, 5);
        ctx.fillStyle = '#7f8c8d'; ctx.fillRect(cx + 8, g.ty + 3, 12, 3);
        ctx.fillStyle = '#ff3838'; ctx.fillRect(cx + 20, g.ty + 2, 4, 5);
      }
      // 11. MOSH_PIT_PUNKER (Punker del Pogo con Cresta Neón)
      else if (shape === 'person_mosh_punker') {
        const g = this._drawCrispHumanBase(ctx, cx, baseY, legOff, bob, {
          torsoW: 18, torsoH: 16,
          torsoColor: isFlashing ? '#ffffff' : '#1e272e',
          skinColor: isFlashing ? '#ffffff' : '#f8c291',
          shoeAccent: '#e84393'
        });
        // Tachas metálicas
        ctx.fillStyle = '#dfe6e9';
        ctx.fillRect(cx - 8, g.ty + 1, 3, 3);
        ctx.fillRect(cx + 5, g.ty + 1, 3, 3);
        // Cresta Mohawk escalonada fucsia
        ctx.fillStyle = '#090b10'; ctx.fillRect(g.hx - 4, g.hy - 18, 8, 12);
        ctx.fillStyle = '#ff007f'; ctx.fillRect(g.hx - 2, g.hy - 17, 4, 11);
        ctx.fillStyle = '#ff79c6'; ctx.fillRect(g.hx - 2, g.hy - 17, 2, 5);
      }
      // 12. MINI_INSPECTOR_GARAGE (Inspector Fedora)
      else if (shape === 'person_inspector') {
        const g = this._drawCrispHumanBase(ctx, cx, baseY, legOff, bob, {
          torsoW: 22, torsoH: 20,
          torsoColor: isFlashing ? '#ffffff' : '#d35400',
          skinColor: isFlashing ? '#ffffff' : '#f8c291',
          headR: 8
        });
        // Fedora pixelado + bigote
        ctx.fillStyle = '#090b10'; ctx.fillRect(g.hx - 13, g.hy - 9, 26, 4); ctx.fillRect(g.hx - 8, g.hy - 15, 16, 7);
        ctx.fillStyle = '#2c3e50'; ctx.fillRect(g.hx - 11, g.hy - 8, 22, 2); ctx.fillRect(g.hx - 6, g.hy - 14, 12, 5);
        ctx.fillStyle = '#f39c12'; ctx.fillRect(g.hx - 6, g.hy - 10, 12, 2);
        ctx.fillStyle = '#2d3436'; ctx.fillRect(g.hx - 4, g.hy + 1, 8, 3);
        // Megáfono
        ctx.fillStyle = '#090b10'; ctx.fillRect(cx + 10, g.ty + 4, 14, 9);
        ctx.fillStyle = '#dfe6e9'; ctx.fillRect(cx + 11, g.ty + 5, 8, 7);
        ctx.fillStyle = '#ff3838'; ctx.fillRect(cx + 19, g.ty + 3, 4, 11);
      }
      // 13. MINI_HIPSTER_CRITIC (Crítico con boina y libreta)
      else if (shape === 'person_critic') {
        const g = this._drawCrispHumanBase(ctx, cx, baseY, legOff, bob, {
          torsoW: 18, torsoH: 17,
          torsoColor: isFlashing ? '#ffffff' : '#574b90',
          skinColor: isFlashing ? '#ffffff' : '#f7d794',
          headR: 8
        });
        // Boina & lentes de pasta
        ctx.fillStyle = '#c44569'; ctx.fillRect(g.hx - 9, g.hy - 11, 18, 5);
        ctx.fillStyle = '#090b10'; ctx.fillRect(g.hx - 6, g.hy - 3, 5, 4); ctx.fillRect(g.hx + 1, g.hy - 3, 5, 4);
        ctx.fillStyle = '#00f3ff'; ctx.fillRect(g.hx - 5, g.hy - 2, 3, 2); ctx.fillRect(g.hx + 2, g.hy - 2, 3, 2);
        // Libreta roja de malas reseñas
        ctx.fillStyle = '#090b10'; ctx.fillRect(cx + 8, g.ty + 3, 10, 12);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(cx + 9, g.ty + 4, 8, 10);
        ctx.fillStyle = '#ff3838'; ctx.fillRect(cx + 11, g.ty + 6, 4, 2);
      }
      // 14. MINI_CORP_AGENT (Ejecutivo de Discográfica Blindado)
      else if (shape === 'person_agent') {
        const g = this._drawCrispHumanBase(ctx, cx, baseY, legOff, bob, {
          torsoW: 20, torsoH: 18,
          torsoColor: isFlashing ? '#ffffff' : '#0984e3',
          skinColor: isFlashing ? '#ffffff' : '#f5cd79',
          headR: 8
        });
        ctx.fillStyle = '#090b10'; ctx.fillRect(cx - 3, g.ty + 2, 6, 13);
        ctx.fillStyle = '#ffea00'; ctx.fillRect(cx - 1, g.ty + 3, 2, 10);
        ctx.fillStyle = '#090b10'; ctx.fillRect(g.hx - 7, g.hy - 3, 14, 4);
        ctx.fillStyle = '#00f3ff'; ctx.fillRect(g.hx - 5, g.hy - 2, 4, 2); ctx.fillRect(g.hx + 1, g.hy - 2, 4, 2);
      }
      // 15. LOOT_RUNNER (Ladrón de Botín Dorado)
      else if (shape === 'loot_runner') {
        const g = this._drawCrispHumanBase(ctx, cx, baseY, legOff, bob, {
          torsoW: 16, torsoH: 15, legSpread: 2,
          torsoColor: isFlashing ? '#ffffff' : '#f39c12',
          skinColor: isFlashing ? '#ffffff' : '#ffeaa7',
          shoeAccent: '#ffd32a'
        });
        ctx.fillStyle = '#090b10'; ctx.fillRect(cx - 15, g.ty - 2, 10, 14);
        ctx.fillStyle = '#ffd32a'; ctx.fillRect(cx - 14, g.ty, 8, 10);
        ctx.fillStyle = '#ffea00'; ctx.fillRect(g.hx - 6, g.hy - 7, 12, 4);
        ctx.fillStyle = '#00f3ff'; ctx.fillRect(g.hx - 4, g.hy - 2, 3, 2); ctx.fillRect(g.hx + 1, g.hy - 2, 3, 2);
      }
      // 16. NPC_TECH (Don Rubén Técnico Aliado)
      else if (shape === 'npc_tech') {
        const g = this._drawCrispHumanBase(ctx, cx, baseY, legOff, bob, {
          torsoW: 18, torsoH: 16,
          torsoColor: isFlashing ? '#ffffff' : '#00d2d3',
          skinColor: isFlashing ? '#ffffff' : '#f8c291',
          shoeAccent: '#2ed573'
        });
        // Chaleco fluorescente + casco amarillo de técnico
        ctx.fillStyle = '#ffea00'; ctx.fillRect(cx - 7, g.ty + 3, 3, 10); ctx.fillRect(cx + 4, g.ty + 3, 3, 10);
        ctx.fillStyle = '#090b10'; ctx.fillRect(g.hx - 9, g.hy - 10, 18, 5);
        ctx.fillStyle = '#ffd32a'; ctx.fillRect(g.hx - 7, g.hy - 9, 14, 4);
        ctx.fillStyle = '#090b10'; ctx.fillRect(cx + 8, g.ty + 2, 8, 4); // Llave inglesa
        ctx.fillStyle = '#dfe6e9'; ctx.fillRect(cx + 9, g.ty + 3, 6, 2);
      }
      // Fallback
      else {
        this._drawCrispHumanBase(ctx, cx, baseY, legOff, bob, {
          torsoColor: isFlashing ? '#ffffff' : color
        });
      }

      ctx.restore();

      const cachedSprite = {
        canvas: canvas,
        width: w,
        height: h,
        offsetX: cx,
        offsetY: baseY
      };

      this._enemyCache.set(frameKey, cachedSprite);
      return cachedSprite;
    }
  }

  // Instancia global única
  window.PixelArtCache = new PixelArtCacheSingleton();

})(typeof window !== 'undefined' ? window : this);
