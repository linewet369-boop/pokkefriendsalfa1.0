// ============================================================================
// js/stage_hd.js v5.0 — MEGA ACTUALIZACIÓN v31
// - 3 Estadios seleccionables ([F8] o botón HUD): Miami Arena / Callejera / Cósmico
// - HUD 2.5D Cómic Cel-Shaded (contornos negros, barras neón inclinadas)
// - Hit-Stop táctil (45ms) + Slow-Mo localizado en poderes y remates para apreciar el golpe
// - Cinemática "¡POR TRES!" con banner cómic y zoom de seguimiento
// ============================================================================
(function (window) {
  'use strict';

  const THEMES = ['miami', 'street', 'cosmic'];
  const THEME_LABELS = {
    miami:  '🌴 MIAMI ARENA',
    street: '🧱 CALLEJERA NOCHE',
    cosmic: '🌌 ESTADIO CÓSMICO'
  };
  window.PADEL_STAGE_THEME = window.PADEL_STAGE_THEME || 'miami';

  function injectComicHUD() {
    if (document.getElementById('comic-hud-v31-style')) return;
    const st = document.createElement('style');
    st.id = 'comic-hud-v31-style';
    st.textContent = `
      #btn-stage-theme {
        position: fixed;
        top: 12px;
        left: 168px;
        z-index: 40;
        background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
        color: #f8fafc;
        border: 2.5px solid #090b10;
        box-shadow: 3px 3px 0 #090b10, inset 0 0 0 1.5px #00f3ff;
        padding: 6px 12px;
        font-family: "Orbitron", sans-serif;
        font-size: 11px;
        font-weight: 900;
        letter-spacing: 0.6px;
        cursor: pointer;
        transform: skewX(-10deg);
        transition: transform 0.12s ease, box-shadow 0.12s ease;
      }
      #btn-stage-theme:hover {
        transform: skewX(-10deg) translateY(-1px);
        box-shadow: 4px 4px 0 #090b10, inset 0 0 0 2px #ffea00;
        color: #ffea00;
      }
      .cta-btn, .sec-btn {
        border: 2.5px solid #090b10 !important;
        box-shadow: 4px 4px 0 #090b10 !important;
        transform: skewX(-6deg);
      }
      .dialogue-box, .tut-card, .end-card {
        border: 3px solid #090b10 !important;
        box-shadow: 6px 6px 0 rgba(9, 11, 16, 0.92), 0 0 24px rgba(0, 243, 255, 0.25) !important;
      }
    `;
    document.head.appendChild(st);

    const oldBtn = document.getElementById('btn-stage-theme');
    if (oldBtn) oldBtn.remove();
    window.PADEL_STAGE_THEME = 'miami';
    window.cyclePadelStage = function () {
      const idx = THEMES.indexOf(window.PADEL_STAGE_THEME);
      window.PADEL_STAGE_THEME = THEMES[(idx + 1) % THEMES.length];
      if (window.game && window.game._toast) {
        window.game._toast(THEME_LABELS[window.PADEL_STAGE_THEME] || '🏟️ ESTADIO CAMBIADO', '#00f3ff');
      }
      const stBtn = document.getElementById('pause-stage');
      if (stBtn) stBtn.textContent = THEME_LABELS[window.PADEL_STAGE_THEME] || '🌴 CAMBIAR ESTADIO';
    };
  }

  function cycleTheme(btn) {
    const idx = THEMES.indexOf(window.PADEL_STAGE_THEME);
    window.PADEL_STAGE_THEME = THEMES[(idx + 1) % THEMES.length];
    if (btn) btn.textContent = THEME_LABELS[window.PADEL_STAGE_THEME];
  }

  function drawPalmTree(ctx, x, baseY, scale, flip) {
    ctx.save();
    ctx.translate(x, baseY);
    ctx.scale(flip ? -scale : scale, scale);
    ctx.strokeStyle = '#090b10'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(8, -28, 16, -54); ctx.stroke();
    ctx.strokeStyle = '#2d1b3d'; ctx.lineWidth = 4.2; ctx.stroke();
    ctx.translate(16, -54);
    for (const a of [-2.5, -1.9, -1.1, -0.35, 0.25, 0.85]) {
      ctx.save(); ctx.rotate(a);
      ctx.fillStyle = '#180d29'; ctx.strokeStyle = '#090b10'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(14, -7, 28, 2); ctx.quadraticCurveTo(14, 1, 0, 3); ctx.closePath();
      ctx.fill(); ctx.stroke(); ctx.restore();
    }
    ctx.restore();
  }

  function installStageHD() {
    if (!window.Renderer3D || !window.Renderer3D.prototype || window.Renderer3D.prototype._stageHDv5) return false;
    const proto = window.Renderer3D.prototype;
    proto._stageHDv5 = true;

    const crowd = Array.from({ length: 180 }, (_, i) => ({
      u: (i / 179) * 2 - 1, tier: i % 4,
      col: ['#f8fafc', '#38bdf8', '#f43f5e', '#facc15', '#c084fc', '#fb923c', '#2dd4bf', '#f472b6'][i % 8],
      ph: i * 0.67, hMult: 0.85 + (i % 3) * 0.14
    }));

    const stars = Array.from({ length: 90 }, (_, i) => ({
      x: ((i * 197 + 31) % 100) / 100, y: ((i * 131 + 17) % 100) / 100,
      r: (i % 3 === 0) ? 2.2 : 1.2, ph: i * 1.13
    }));

    const skyline = [
      { u: -0.90, w: 0.058, h: 0.18, neon: '#00f3ff' }, { u: -0.80, w: 0.044, h: 0.26, neon: '#ff2a85' },
      { u: -0.68, w: 0.064, h: 0.15, neon: '#facc15' }, { u: -0.45, w: 0.052, h: 0.22, neon: '#38bdf8' },
      { u: -0.31, w: 0.040, h: 0.29, neon: '#ff2a85' }, { u:  0.29, w: 0.048, h: 0.27, neon: '#00f3ff' },
      { u:  0.44, w: 0.056, h: 0.20, neon: '#facc15' }, { u:  0.65, w: 0.062, h: 0.16, neon: '#ff2a85' },
      { u:  0.79, w: 0.046, h: 0.25, neon: '#38bdf8' }, { u:  0.90, w: 0.054, h: 0.18, neon: '#00f3ff' }
    ];

    // Silueta humana articulada estilo anime (cabeza + cuello + hombros + torso + brazos levantándose al festejar!)
    function drawSpectatorSilhouette(ctx, x, y, sc, col, rimCol, cheer, ph, time) {
      const h = 16 * sc, w = 10.5 * sc;
      const headR = 2.7 * sc;
      const raise = cheer > 0.18 ? Math.min(1, cheer) : 0;
      const armWave = Math.sin(time * 9.5 + ph) * 0.35 * raise;

      ctx.save();
      ctx.translate(x, y);

      // Brazos animados (cuando hay punto, rally largo u ola, levantan uno o ambos brazos!)
      if (raise > 0.12) {
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(1.3, 2.2 * sc);
        ctx.lineCap = 'round';
        // Brazo izquierdo
        ctx.beginPath();
        ctx.moveTo(-w * 0.42, -h * 0.48);
        ctx.quadraticCurveTo(-w * 0.72, -h * (0.68 + raise * 0.25), -w * (0.58 + armWave * 0.35), -h * (0.82 + raise * 0.42));
        ctx.stroke();
        // Brazo derecho
        if ((Math.floor(ph * 10) % 3) !== 0) {
          ctx.beginPath();
          ctx.moveTo(w * 0.42, -h * 0.48);
          ctx.quadraticCurveTo(w * 0.72, -h * (0.66 + raise * 0.25), w * (0.58 - armWave * 0.35), -h * (0.80 + raise * 0.40));
          ctx.stroke();
        }
      }

      // Torso con hombros redondeados (CERO rectángulos duros!)
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(-w * 0.48, 0);
      ctx.lineTo(-w * 0.52, -h * 0.44);
      ctx.quadraticCurveTo(-w * 0.48, -h * 0.64, -w * 0.18, -h * 0.66);
      ctx.lineTo( w * 0.18, -h * 0.66);
      ctx.quadraticCurveTo( w * 0.48, -h * 0.64,  w * 0.52, -h * 0.44);
      ctx.lineTo( w * 0.48, 0);
      ctx.closePath();
      ctx.fill();

      // Cabeza proporcionada + leve contorno de pelo
      ctx.beginPath();
      ctx.ellipse(0, -h * 0.79, headR * 0.92, headR * 1.05, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rim-light superior de los reflectores del estadio (da volumen real de estadio nocturno!)
      ctx.strokeStyle = rimCol;
      ctx.lineWidth = Math.max(0.75, 1.15 * sc);
      ctx.globalAlpha *= 0.62;
      ctx.beginPath();
      ctx.arc(0, -h * 0.80, headR * 0.94, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-w * 0.44, -h * 0.56);
      ctx.quadraticCurveTo(0, -h * 0.68, w * 0.44, -h * 0.56);
      ctx.stroke();

      ctx.restore();
    }

    // Estructura metálica superior de techo de estadio profesional (cerchas / trusses)
    function drawStadiumTrussRoof(ctx, W, H, rimY, pxShift, isNight) {
      ctx.save();
      const trussH = Math.max(22, H * 0.048);
      const yTop = Math.max(0, rimY * 0.08);
      const yBot = yTop + trussH;
      ctx.strokeStyle = isNight ? 'rgba(30, 41, 59, 0.85)' : 'rgba(22, 28, 52, 0.72)';
      ctx.lineWidth = Math.max(2.2, H * 0.0042);
      // Vigas horizontales principales
      ctx.beginPath();
      ctx.moveTo(0, yTop); ctx.lineTo(W, yTop);
      ctx.moveTo(0, yBot); ctx.lineTo(W, yBot);
      ctx.stroke();
      // Reticulado diagonal en perspectiva
      ctx.lineWidth = Math.max(1.3, H * 0.0022);
      ctx.strokeStyle = isNight ? 'rgba(51, 65, 85, 0.68)' : 'rgba(42, 48, 78, 0.58)';
      const step = Math.max(36, W * 0.045);
      const off = (pxShift * 0.4) % step;
      ctx.beginPath();
      for (let x = -step + off; x < W + step; x += step) {
        ctx.moveTo(x, yTop); ctx.lineTo(x + step * 0.5, yBot);
        ctx.lineTo(x + step, yTop);
      }
      ctx.stroke();
      // Tirantes laterales inclinados hacia las esquinas superiores
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.lineWidth = Math.max(4, W * 0.0055);
      ctx.beginPath();
      ctx.moveTo(0, rimY * 0.45); ctx.lineTo(W * 0.18 + pxShift * 0.5, yBot);
      ctx.moveTo(W, rimY * 0.45); ctx.lineTo(W * 0.82 + pxShift * 0.5, yBot);
      ctx.stroke();
      ctx.restore();
    }

    proto.drawBackdrop = function (ctx, W, H, time, phase = 1, crowdExcite = 0, climaxDuel = false) {
      const theme = window.PADEL_STAGE_THEME || 'miami';
      const pNum = typeof phase === 'number' ? phase : (phase ? 2 : 1);
      const isNight = (pNum === 2 && !climaxDuel);
      const isStorm = (pNum >= 3 || climaxDuel);

      const C = window.COURT_3D || { WALL_Z: 18.6, WALL_H: 4.4 };
      const backBase = this.cam.project(0, 0, -C.WALL_Z, W, H);
      const backTop  = this.cam.project(0, C.WALL_H, -C.WALL_Z, W, H);
      const horizonY = backBase ? Math.max(H * 0.22, Math.min(H * 0.48, backBase.y)) : H * 0.34;
      const rimY     = backTop  ? Math.max(H * 0.09, Math.min(horizonY - 40, backTop.y - H * 0.014)) : H * 0.17;
      const effCam   = this.cam._effectiveCam ? this.cam._effectiveCam() : this.cam;
      const pxShift  = -(effCam.x || 0) * (W * 0.008);

      // =====================================================================
      // TEMA 2: CANCHA CALLEJERA NOCTURNA (MURO LADRILLO + GRAFFITI + PÚBLICO URBANO)
      // =====================================================================
      if (theme === 'street') {
        const skyG = ctx.createLinearGradient(0, 0, 0, rimY + 26);
        skyG.addColorStop(0, '#070912'); skyG.addColorStop(0.6, '#141a2e'); skyG.addColorStop(1, '#261c36');
        ctx.fillStyle = skyG; ctx.fillRect(0, 0, W, rimY + 26);
        for (const st of stars) {
          ctx.fillStyle = 'rgba(226,232,240,0.45)';
          ctx.fillRect(st.x * W, st.y * rimY * 0.75, st.r, st.r);
        }
        const wallH = Math.max(58, horizonY - rimY + H * 0.08);
        ctx.fillStyle = '#181513'; ctx.fillRect(0, rimY, W, H - rimY);
        const wGrad = ctx.createLinearGradient(0, rimY, 0, rimY + wallH);
        wGrad.addColorStop(0, '#2e2624'); wGrad.addColorStop(1, '#1c1917');
        ctx.fillStyle = wGrad; ctx.fillRect(0, rimY, W, wallH);
        ctx.strokeStyle = 'rgba(9,11,16,0.45)'; ctx.lineWidth = 1.2;
        for (let y = rimY + 11; y < rimY + wallH; y += 13) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
        }
        // Siluetas de gente mirando apoyada arriba del paredón callejero!
        for (let i = 0; i < 24; i++) {
          const sx = W * (0.06 + (i / 23) * 0.88) + pxShift * 0.9;
          drawSpectatorSilhouette(ctx, sx, rimY + 6, Math.max(0.55, H / 900), '#111827', '#fbbf24', crowdExcite, i * 0.9, time);
        }
        ctx.save();
        ctx.font = `italic 900 ${Math.max(18, Math.round(wallH * 0.42))}px "Orbitron", sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 5; ctx.strokeStyle = '#090b10';
        ctx._miamiAllowText = true;
        ctx.strokeText('POKKE STREET PADEL', W * 0.5 + pxShift, rimY + wallH * 0.64);
        const gg = ctx.createLinearGradient(W * 0.3, 0, W * 0.7, 0);
        gg.addColorStop(0, '#2ed573'); gg.addColorStop(0.5, '#ffea00'); gg.addColorStop(1, '#ff2a85');
        ctx.fillStyle = gg;
        ctx.fillText('POKKE STREET PADEL', W * 0.5 + pxShift, rimY + wallH * 0.64);
        ctx._miamiAllowText = false;
        ctx.restore();
        for (const [li, fx] of [[0, W * 0.22 + pxShift], [1, W * 0.78 + pxShift]]) {
          const flick = 0.90 + 0.10 * Math.sin(time * (li === 0 ? 7.3 : 11.1));
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          const lg = ctx.createRadialGradient(fx, rimY * 0.52, 4, fx, rimY * 0.52, H * 0.26);
          lg.addColorStop(0, `rgba(253,224,71,${(0.56 * flick).toFixed(2)})`);
          lg.addColorStop(0.50, `rgba(251,146,60,${(0.18 * flick).toFixed(2)})`);
          lg.addColorStop(1, 'rgba(253,224,71,0)');
          ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(fx, rimY * 0.52, H * 0.26, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        return;
      }

      // =====================================================================
      // TEMA 3: ESTADIO CÓSMICO ROSTREMKRAM (NEBULOSA + CRISTALES PRISMÁTICOS + PLANETA)
      // =====================================================================
      if (theme === 'cosmic') {
        const skyG = ctx.createLinearGradient(0, 0, 0, H);
        skyG.addColorStop(0, '#04010f'); skyG.addColorStop(0.38, '#170738'); skyG.addColorStop(1, '#09051a');
        ctx.fillStyle = skyG; ctx.fillRect(0, 0, W, H);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const ng = ctx.createRadialGradient(W * 0.5 + pxShift, rimY * 0.65, 10, W * 0.5 + pxShift, rimY * 0.65, W * 0.48);
        ng.addColorStop(0, 'rgba(244,114,182,0.28)'); ng.addColorStop(0.45, 'rgba(139,92,246,0.22)'); ng.addColorStop(0.75, 'rgba(0,243,255,0.14)'); ng.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = ng; ctx.fillRect(0, 0, W, rimY + 80);
        ctx.restore();
        for (const st of stars) {
          const a = 0.4 + 0.6 * Math.abs(Math.sin(time * 2.5 + st.ph));
          ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
          ctx.fillRect(st.x * W, st.y * (rimY + 40), st.r, st.r);
        }
        // Planeta con doble anillo prismático
        const px = W * 0.5 + pxShift * 0.5, py = rimY * 0.72, pr = H * 0.088;
        ctx.save();
        const plG = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.3, pr * 0.1, px, py, pr);
        plG.addColorStop(0, '#38bdf8'); plG.addColorStop(0.55, '#6d28d9'); plG.addColorStop(1, '#1e1b4b');
        ctx.fillStyle = plG; ctx.strokeStyle = '#090b10'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#00f3ff'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.ellipse(px, py, pr * 2.0, pr * 0.36, -0.18, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(244,114,182,0.75)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(px, py, pr * 1.65, pr * 0.28, -0.18, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        // Cristales prismáticos Rostremkram flotando en el cielo cósmico!
        const shards = [
          { u: 0.18, y: 0.42, s: 1.0, c1: '#00f3ff', c2: '#ff77cc' },
          { u: 0.30, y: 0.62, s: 0.75, c1: '#facc15', c2: '#c084fc' },
          { u: 0.72, y: 0.58, s: 0.80, c1: '#2ed573', c2: '#38bdf8' },
          { u: 0.84, y: 0.38, s: 1.05, c1: '#ff77cc', c2: '#00f3ff' }
        ];
        for (let si = 0; si < shards.length; si++) {
          const sh = shards[si];
          const sx = W * sh.u + pxShift * 0.7, sy = rimY * sh.y + Math.sin(time * 2.4 + si * 1.7) * 6;
          const sr = Math.max(8, H * 0.022 * sh.s);
          ctx.save(); ctx.translate(sx, sy); ctx.rotate(Math.sin(time * 1.2 + si) * 0.16);
          const cg = ctx.createLinearGradient(-sr, -sr, sr, sr);
          cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.35, sh.c1); cg.addColorStop(0.75, sh.c2); cg.addColorStop(1, '#1e1b4b');
          ctx.fillStyle = cg; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(0, -sr * 1.45); ctx.lineTo(sr * 0.78, 0); ctx.lineTo(0, sr * 1.45); ctx.lineTo(-sr * 0.78, 0); ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = '#090b10'; ctx.fillRect(0, rimY - 1, W, 10);
        const ledC = ctx.createLinearGradient(0, 0, W, 0);
        ledC.addColorStop(0, '#00f3ff'); ledC.addColorStop(0.5, '#f472b6'); ledC.addColorStop(1, '#00f3ff');
        ctx.fillStyle = ledC; ctx.fillRect(0, rimY, W, 8);
        return;
      }

      // =====================================================================
      // TEMA 1: MIAMI ARENA PRO (TECHO DE ESTADIO + 4 TORRES VOLUMÉTRICAS + PÚBLICO ANIME ARTICULADO!)
      // =====================================================================
      const skyG = ctx.createLinearGradient(0, 0, 0, rimY + 26);
      if (isStorm) {
        skyG.addColorStop(0, '#060312'); skyG.addColorStop(0.45, '#26093b');
        skyG.addColorStop(0.80, '#7c1a48'); skyG.addColorStop(1, '#ea580c');
      } else if (isNight) {
        skyG.addColorStop(0, '#040818'); skyG.addColorStop(0.48, '#0c183d');
        skyG.addColorStop(0.82, '#2d165a'); skyG.addColorStop(1, '#9d174d');
      } else {
        skyG.addColorStop(0, '#0e173d'); skyG.addColorStop(0.42, '#31236c');
        skyG.addColorStop(0.76, '#b8407c'); skyG.addColorStop(1, '#f59e0b');
      }
      ctx.fillStyle = skyG; ctx.fillRect(0, 0, W, rimY + 26);

      for (const st of stars) {
        const a = (isNight ? 0.50 : 0.22) + 0.45 * Math.abs(Math.sin(time * 2.2 + st.ph));
        ctx.fillStyle = `rgba(224,242,254,${a.toFixed(2)})`;
        ctx.fillRect(st.x * W, st.y * rimY * 0.78, st.r, st.r);
      }

      if (!isNight && !isStorm) {
        const sunX = W * 0.5 + pxShift * 0.35, sunY = rimY * 0.86, sunR = H * 0.088;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const sg = ctx.createRadialGradient(sunX, sunY, sunR * 0.1, sunX, sunY, sunR * 2.5);
        sg.addColorStop(0, 'rgba(255,255,240,0.88)'); sg.addColorStop(0.35, 'rgba(253,224,71,0.58)');
        sg.addColorStop(0.70, 'rgba(244,63,94,0.22)'); sg.addColorStop(1, 'rgba(244,63,94,0)');
        ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sunX, sunY, sunR * 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (isStorm && Math.sin(time * 9.5) > 0.84) {
        const bx = W * (0.20 + ((Math.floor(time * 6) * 43) % 60) / 100);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx - 16, rimY * 0.34); ctx.lineTo(bx + 12, rimY * 0.66); ctx.lineTo(bx - 8, rimY); ctx.stroke();
        ctx.fillStyle = 'rgba(224,242,254,0.14)'; ctx.fillRect(0, 0, W, rimY + 20);
        ctx.restore();
      }

      // Skyline lejano en atmósfera nocturna suave
      for (const tw of skyline) {
        const tx = W * 0.5 + tw.u * W * 0.54 + pxShift * 0.55, twW = tw.w * W, twH = tw.h * H * 0.55, ty = rimY - twH + 6;
        ctx.fillStyle = isNight ? '#0a1026' : '#141736';
        ctx.fillRect(tx - twW * 0.5, ty, twW, twH);
        ctx.fillStyle = tw.neon; ctx.globalAlpha = 0.45;
        ctx.fillRect(tx - twW * 0.5, ty, twW, 2.0);
        ctx.fillStyle = '#fde68a'; ctx.globalAlpha = 0.30;
        for (let wy = ty + 8; wy < rimY - 6; wy += 9) {
          for (let wx = tx - twW * 0.34; wx < tx + twW * 0.34; wx += 7) {
            if (((Math.floor(wx + wy) * 17) % 4) !== 0) ctx.fillRect(wx, wy, 3.0, 4.0);
          }
        }
        ctx.globalAlpha = 1;
      }

      // Cerchas metálicas del techo del estadio (identidad arquitectónica real!)
      drawStadiumTrussRoof(ctx, W, H, rimY, pxShift, isNight || isStorm);

      // 4 Bancos de reflectores LED con haces volumétricos cruzados!
      const beamBoost = isNight ? 1.35 : 1.05;
      const towers = [
        { x: W * 0.11 + pxShift * 1.1, y: rimY * 0.22, aimX: W * 0.44, col: '125,211,252', sc: 1.05 },
        { x: W * 0.31 + pxShift * 0.9, y: rimY * 0.36, aimX: W * 0.48, col: '224,242,254', sc: 0.82 },
        { x: W * 0.69 + pxShift * 0.9, y: rimY * 0.36, aimX: W * 0.52, col: '254,240,138', sc: 0.82 },
        { x: W * 0.89 + pxShift * 1.1, y: rimY * 0.22, aimX: W * 0.56, col: '253,224,71',  sc: 1.05 }
      ];
      for (const tw of towers) {
        const pw = Math.max(32, W * 0.048 * tw.sc), ph = Math.max(14, H * 0.026 * tw.sc);
        ctx.strokeStyle = '#0d1424'; ctx.lineWidth = Math.max(4, W * 0.0055 * tw.sc);
        ctx.beginPath(); ctx.moveTo(tw.x, rimY + 10); ctx.lineTo(tw.x, tw.y); ctx.stroke();
        ctx.strokeStyle = '#334155'; ctx.lineWidth = Math.max(2, W * 0.0028 * tw.sc); ctx.stroke();
        // Carcasa + matriz de focos LED brillantes
        ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.2;
        ctx.fillRect(tw.x - pw * 0.5, tw.y - ph * 0.5, pw, ph);
        ctx.strokeRect(tw.x - pw * 0.5, tw.y - ph * 0.5, pw, ph);
        ctx.fillStyle = '#ffffff';
        const cols = 4, rows = 2;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          ctx.fillRect(tw.x - pw * 0.42 + c * (pw * 0.22), tw.y - ph * 0.32 + r * (ph * 0.36), pw * 0.16, ph * 0.26);
        }
        // Haz volumétrico suave atravesando la noche
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const glow = ctx.createRadialGradient(tw.x, tw.y, 2, tw.x, tw.y, pw * 1.45);
        glow.addColorStop(0, `rgba(${tw.col}, ${(0.62 * beamBoost).toFixed(2)})`);
        glow.addColorStop(1, `rgba(${tw.col}, 0)`);
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(tw.x, tw.y, pw * 1.45, 0, Math.PI * 2); ctx.fill();

        const beamG = ctx.createLinearGradient(tw.x, tw.y, tw.aimX, horizonY + H * 0.24);
        beamG.addColorStop(0, `rgba(${tw.col}, ${(0.18 * beamBoost).toFixed(2)})`);
        beamG.addColorStop(0.55, `rgba(${tw.col}, ${(0.06 * beamBoost).toFixed(2)})`);
        beamG.addColorStop(1, `rgba(${tw.col}, 0)`);
        ctx.fillStyle = beamG;
        ctx.beginPath();
        ctx.moveTo(tw.x - pw * 0.42, tw.y + ph * 0.45);
        ctx.lineTo(tw.x + pw * 0.42, tw.y + ph * 0.45);
        ctx.lineTo(tw.aimX + W * 0.22, horizonY + H * 0.26);
        ctx.lineTo(tw.aimX - W * 0.22, horizonY + H * 0.26);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }

      // Cuenca del estadio + Gradas traseras escalonadas con pasillos de cemento!
      const bowlG = ctx.createLinearGradient(0, rimY, 0, H);
      bowlG.addColorStop(0, '#161734'); bowlG.addColorStop(0.32, '#0f1936'); bowlG.addColorStop(1, '#081226');
      ctx.fillStyle = bowlG; ctx.fillRect(0, rimY, W, H - rimY);

      const standH = Math.max(60, horizonY - rimY + H * 0.085);
      for (let t = 0; t < 5; t++) {
        const ty = rimY + (t / 5) * standH;
        ctx.fillStyle = ['#232248', '#1d1e42', '#17193a', '#121532', '#0d1229'][t];
        ctx.fillRect(0, ty, W, standH / 5 + 2);
        // Borde iluminado del escalón de tribuna
        ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.fillRect(0, ty, W, 1.5);
      }
      // Escaleras/pasillos verticales de concreto dividiendo los sectores de la tribuna trasera
      ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
      for (const au of [-0.36, 0.0, 0.36]) {
        const ax = W * 0.5 + au * W * 0.54 + pxShift;
        ctx.fillRect(ax - 7, rimY + 6, 14, standH);
      }

      const g = window.game;
      const waveT = (g && g._crowdWaveT > 0) ? g._crowdWaveT : 0;
      if (g && g._crowdWaveT > 0) g._crowdWaveT = Math.max(0, g._crowdWaveT - 0.016);

      // Cartelería LED superior con gráficos diagonales estilo anime arena!
      const ledH = Math.max(8, H * 0.016);
      const ledGrad = ctx.createLinearGradient(0, 0, W, 0);
      ledGrad.addColorStop(0, '#0ea5e9'); ledGrad.addColorStop(0.28, '#a855f7');
      ledGrad.addColorStop(0.50, waveT > 0 ? '#facc15' : '#ec4899'); ledGrad.addColorStop(0.72, '#a855f7'); ledGrad.addColorStop(1, '#0ea5e9');
      ctx.fillStyle = '#090b10'; ctx.fillRect(0, rimY - 1.5, W, ledH + 3);
      ctx.fillStyle = ledGrad; ctx.fillRect(0, rimY, W, ledH);
      // Rayas diagonales de energía animadas sobre el panel LED
      ctx.save(); ctx.globalAlpha = 0.28; ctx.fillStyle = '#ffffff';
      const stripeOff = (time * 55) % 42;
      for (let sx = -42 + stripeOff; sx < W + 42; sx += 42) {
        ctx.beginPath(); ctx.moveTo(sx, rimY); ctx.lineTo(sx + 14, rimY); ctx.lineTo(sx + 6, rimY + ledH); ctx.lineTo(sx - 8, rimY + ledH); ctx.closePath(); ctx.fill();
      }
      ctx.restore();

      ctx.fillStyle = '#ffffff'; ctx.font = `900 ${Math.max(8, Math.round(ledH * 0.78))}px "Orbitron", sans-serif`;
      ctx.textAlign = 'center';
      ctx._miamiAllowText = true;
      ctx.fillText(waveT > 0 ? '★  ¡PUNTO ESPECTACULAR!  ★' : '★  ECLIPSE ARENA · SECTOR 01  ★', W * 0.5 + pxShift, rimY + ledH * 0.78);
      ctx._miamiAllowText = false;

      // PÚBLICO REAL EN SILUETAS HUMANAS ARTICULADAS (CHAU CIRCULITOS CON PUNTITOS!)
      const bounceSpd = (isStorm ? 9.5 : 5.2) + (crowdExcite || 0) * 5.5;
      const bounceAmp = Math.min(6, standH * 0.065) * (1 + (crowdExcite || 0) * 1.15);
      const waveCenter = waveT > 0 ? (-1.2 + (1 - waveT / 1.8) * 2.4) : -99;
      const fanBaseSc = Math.max(0.46, Math.min(0.95, standH / 98));
      const crowdCols = ['#334155', '#1e3a5f', '#3b2459', '#4c1d3d', '#1e293b', '#2b3a55', '#472836', '#243b53'];
      const rimCols   = ['#7dd3fc', '#f472b6', '#fde047', '#c084fc', '#93c5fd', '#fda4af'];

      // Ordenados de arriba (más lejos) hacia abajo (más cerca) para profundidad real!
      for (let tier = 0; tier < 4; tier++) {
        const tierY = rimY + ledH + 14 + standH * (0.12 + tier * 0.21);
        const tierSc = fanBaseSc * (0.76 + tier * 0.11);
        const count = 46;
        for (let i = 0; i < count; i++) {
          const u = (i / (count - 1)) * 2 - 1 + ((tier % 2) * 0.022);
          // Dejar libres los pasillos verticales de cemento
          if (Math.abs(u) < 0.035 || Math.abs(Math.abs(u) - 0.36) < 0.032) continue;
          const fx = W * 0.5 + u * W * 0.54 + pxShift * (0.95 + tier * 0.06);
          if (fx < -16 || fx > W + 16) continue;
          const ph = i * 0.83 + tier * 2.1;
          const waveLift = waveT > 0 ? Math.max(0, 1 - Math.abs(u - waveCenter) * 3.2) * 9.5 : 0;
          const hop = Math.abs(Math.sin(time * bounceSpd + ph)) * bounceAmp * (0.45 + (crowdExcite || 0) * 0.65);
          const cheer = Math.max(crowdExcite || 0, waveLift > 1.5 ? 1.0 : 0);
          ctx.globalAlpha = 0.78 + tier * 0.06;
          drawSpectatorSilhouette(
            ctx, fx, tierY - hop - waveLift,
            tierSc * (0.92 + ((i + tier) % 3) * 0.06),
            crowdCols[(i * 3 + tier * 5) % crowdCols.length],
            rimCols[(i + tier) % rimCols.length],
            cheer, ph, time
          );
        }
      }
      ctx.globalAlpha = 1;

      // Flashes sutiles de cámaras fotográficas en las tribunas
      const flashCount = 4 + Math.floor((crowdExcite || 0) * 10) + (waveT > 0 ? 12 : 0);
      for (let i = 0; i < flashCount; i++) {
        const seed = Math.sin(Math.floor(time * 7) * 12.9898 + i * 78.233) * 43758.5453;
        const frac = seed - Math.floor(seed);
        if (frac > 0.68) {
          const fx = ((i * 197 + Math.floor(time * 13) * 53) % 100) / 100 * W;
          const fy = rimY + ledH + (frac - 0.68) * standH * 2.4;
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          const fg = ctx.createRadialGradient(fx, fy, 0.5, fx, fy, 9);
          fg.addColorStop(0, 'rgba(255,255,255,0.95)'); fg.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(fx, fy, 9, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }

      if (isStorm) {
        ctx.save(); ctx.strokeStyle = 'rgba(186,230,253,0.22)'; ctx.lineWidth = 1.1;
        for (let r = 0; r < 38; r++) {
          const rx = ((r * 89 + time * 420) % (W + 80)) - 40;
          const ry = ((r * 67 + time * 760) % (rimY + standH));
          ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 8, ry + 18); ctx.stroke();
        }
        ctx.restore();
      }

      // Haces volumétricos cálidos/fríos desde las torres y motas flotantes bajo reflectores
      const beamAlpha = isStorm ? 0.055 : (theme === 'street' ? 0.068 : 0.082);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const side of [-1, 1]) {
        const bx = W * 0.5 + side * W * 0.36 + pxShift * 0.45;
        const beamG = ctx.createLinearGradient(bx, 0, W * 0.5 + side * W * 0.08, horizonY + 18);
        const tint = (g && g.spinetianoTintT > 0) ? '192,132,252'
                   : (g && g.panaderoTintT > 0) ? '245,158,11'
                   : (g && g.blackoutT > 0.2)   ? '168,85,247'
                   : (theme === 'street' ? '251,191,36' : '125,211,252');
        beamG.addColorStop(0, `rgba(${tint},${(beamAlpha * 1.45).toFixed(3)})`);
        beamG.addColorStop(0.55, `rgba(${tint},${beamAlpha.toFixed(3)})`);
        beamG.addColorStop(1, `rgba(${tint},0)`);
        ctx.fillStyle = beamG;
        ctx.beginPath();
        ctx.moveTo(bx - W * 0.04, 0);
        ctx.lineTo(bx + W * 0.04, 0);
        ctx.lineTo(W * 0.5 + side * W * 0.28 + pxShift * 0.85, horizonY + 26);
        ctx.lineTo(W * 0.5 - side * W * 0.04 + pxShift * 0.85, horizonY + 26);
        ctx.closePath();
        ctx.fill();
      }
      // Motas de polvo/luz suaves suspendidas bajo las luces del estadio
      for (let m = 0; m < 16; m++) {
        const mx = (((m * 137 + time * (12 + (m % 3) * 4)) % 100) / 100) * W;
        const my = (rimY * 0.32) + (((m * 73 + Math.sin(time * 0.9 + m) * 28) % Math.max(40, Math.round(horizonY))));
        const ma = 0.16 + 0.14 * Math.sin(time * 2.2 + m * 1.7);
        ctx.fillStyle = `rgba(255,255,255,${ma.toFixed(2)})`;
        ctx.beginPath(); ctx.arc(mx, my, 1.1 + (m % 2) * 0.7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    };
    return true;
  }

  // ============================================================================
  // HIT-STOP (45ms) + APRECIACIÓN DE PODERES + CINEMÁTICA "¡POR TRES!"
  // ============================================================================
  function installMatchHooks() {
    if (!window.VirtuaPadelGame || !window.VirtuaPadelGame.prototype || window.VirtuaPadelGame.prototype._v31Hooks) return false;
    const gProto = window.VirtuaPadelGame.prototype;
    gProto._v31Hooks = true;

    // 1. Hit-stop real en el loop update() + apreciación extendida de poderes
    const origUpdate = gProto.update;
    if (typeof origUpdate === 'function') {
      gProto.update = function (dt) {
        if ((this._hitStopT || 0) > 0) {
          this._hitStopT = Math.max(0, this._hitStopT - dt);
          return; // Congelamiento táctil de 45ms estilo arcade!
        }
        // Detectar disparo de poder o remate máximo para dar respiro visual (slow-mo + hit-stop)
        if (this.ball && !this.ball.held) {
          const b = this.ball;
          const spd = Math.hypot(b.vx || 0, b.vy || 0, b.vz || 0);
          if ((b.power || b.isOverdrive || b.isFinisher) && !b._v31PowerFelt) {
            b._v31PowerFelt = true;
            this._hitStopT = 0.048;
            this.slowMo = Math.max(this.slowMo || 0, 0.55); // Tiempo extra para apreciar el poder (ej. Brock)!
            if (this.renderer && this.renderer.cam && this.renderer.cam.pulseZoom) {
              this.renderer.cam.pulseZoom(0.11, 0.45);
            }
          }
          // Detectar remate "¡POR TRES!" (pelota alta saliendo con violencia sobre el blindex lateral)
          if (b.lastHitter === 'PLAYER' && b.y > 3.35 && spd > 22 && Math.abs(b.x) > 8.2 && !b._porTresTriggered) {
            b._porTresTriggered = true;
            this._porTresT = 1.65;
            this._hitStopT = 0.045;
            this.slowMo = Math.max(this.slowMo || 0, 0.85);
            if (this.renderer && this.renderer.cam && this.renderer.cam.pulseZoom) {
              this.renderer.cam.pulseZoom(0.14, 0.90);
            }
          }
        }
        return origUpdate.call(this, dt);
      };
    }

    const origScore = gProto._scorePoint;
    if (typeof origScore === 'function') {
      gProto._scorePoint = function (winner) {
        const res = origScore.apply(this, arguments);
        this._crowdWaveT = 1.80;
        if (Array.isArray(this.wallRipples)) this.wallRipples.length = 0;
        if (Array.isArray(this.impactRings)) this.impactRings.length = 0;
        // CONCIENCIA DE PÁDEL REAL: NO festejan ni se frustran en cada punto común; solo en puntos grandes (rally >= 6, Ultis, 4-X, 11-X o final)!
        const bWasBig = !!(this.ball && (this.ball.power || this.ball.bossPower || this.ball.isGlassBreaker || this.ball.isOverdrive || this.ball.isFinisher));
        const isKeyScore = (this.pScore === 4 && this.bScore < 4) || this.pScore >= 11 || this.bScore >= 11 || (this.pScore === this.bScore && this.pScore >= 8);
        const bigMoment = (this.rally >= 6) || bWasBig || isKeyScore || (this._porTresT > 0);
        if (this.player) {
          this.player._emote = bigMoment ? ((winner === 'PLAYER') ? 'celebrate' : 'frustrated') : null;
          this.player._emoteT = bigMoment ? 1.15 : 0;
        }
        if (this.tongas) {
          this.tongas._emote = bigMoment ? ((winner === 'BOSS') ? 'celebrate' : 'frustrated') : null;
          this.tongas._emoteT = bigMoment ? 1.15 : 0;
        }
        if (window.PadelAudio && window.PadelAudio.crowdCheer) window.PadelAudio.crowdCheer(1.0);
        const isMatchOver = (this.state === 'WIN' || this.state === 'LOSE' || this.state === 'END' || this.slowMo >= 0.6);
        if (isMatchOver) {
          this.slowMo = Math.max(this.slowMo || 0, 1.50);
          this._victoryReplayT = 1.50;
          if (this.renderer && this.renderer.cam && this.renderer.cam.pulseZoom) this.renderer.cam.pulseZoom(0.14, 1.45);
        }
        return res;
      };
    }

    const rProto = window.Renderer3D && window.Renderer3D.prototype;
    if (rProto && !rProto._v31OverlayHooked) {
      rProto._v31OverlayHooked = true;
      const origEnd = rProto.drawCinematicOverlay;
      if (typeof origEnd === 'function') {
        rProto.drawCinematicOverlay = function (ctx, W, H, cine) {
          origEnd.call(this, ctx, W, H, cine);
          const g = window.game;
          if (!g) return;
          // Banner cómic "¡POR TRES!"
          if ((g._porTresT || 0) > 0) {
            g._porTresT = Math.max(0, g._porTresT - 0.016);
            const p = Math.min(1, g._porTresT / 0.35);
            ctx.save();
            ctx.translate(W * 0.5, H * 0.26);
            ctx.rotate(-0.04);
            ctx.scale(0.85 + p * 0.15, 0.85 + p * 0.15);
            ctx.fillStyle = '#090b10';
            ctx.fillRect(-195, -34, 390, 68);
            ctx.fillStyle = '#ffea00';
            ctx.fillRect(-190, -29, 380, 58);
            ctx.font = 'italic 900 34px "Orbitron", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#090b10';
            ctx._miamiAllowText = true;
            ctx.fillText('⚡ ¡POR TRES! ⚡', 0, 12);
            ctx._miamiAllowText = false;
            ctx.restore();
          }
          if ((g._victoryReplayT || 0) > 0) {
            g._victoryReplayT = Math.max(0, g._victoryReplayT - 0.016);
            const a = Math.min(1, g._victoryReplayT / 1.5);
            ctx.save(); ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = '#ffea00'; ctx.globalAlpha = a * 0.34; ctx.lineWidth = 2.4;
            const cx = W * 0.5, cy = H * 0.5;
            for (let i = 0; i < 20; i++) {
              const ang = (Math.PI * 2 * i) / 20 + g._victoryReplayT * 0.6;
              ctx.beginPath();
              ctx.moveTo(cx + Math.cos(ang) * Math.min(W, H) * 0.36, cy + Math.sin(ang) * Math.min(W, H) * 0.36);
              ctx.lineTo(cx + Math.cos(ang) * Math.max(W, H) * 0.78, cy + Math.sin(ang) * Math.max(W, H) * 0.78);
              ctx.stroke();
            }
            ctx.restore();
          }
        };
      }
    }
    return true;
  }

  function boot() {
    injectComicHUD();
    installStageHD();
    installMatchHooks();
  }
  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('load', boot);
})(window);
