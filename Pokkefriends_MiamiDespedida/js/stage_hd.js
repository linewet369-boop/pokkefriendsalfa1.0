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
        left: 12px;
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

    const btn = document.createElement('button');
    btn.id = 'btn-stage-theme';
    btn.title = 'Cambiar Estadio / Cancha [F8]';
    btn.textContent = THEME_LABELS[window.PADEL_STAGE_THEME];
    btn.addEventListener('click', () => cycleTheme(btn));
    document.body.appendChild(btn);

    window.addEventListener('keydown', (e) => {
      if (e.key === 'F8') {
        e.preventDefault();
        cycleTheme(btn);
      }
    });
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
      // TEMA 2: CANCHA CALLEJERA NOCTURNA (GRAFFITI + LADRILLO + FAROLES)
      // =====================================================================
      if (theme === 'street') {
        const skyG = ctx.createLinearGradient(0, 0, 0, rimY + 26);
        skyG.addColorStop(0, '#070912'); skyG.addColorStop(0.6, '#141a2e'); skyG.addColorStop(1, '#261c36');
        ctx.fillStyle = skyG; ctx.fillRect(0, 0, W, rimY + 26);
        for (const st of stars) {
          ctx.fillStyle = 'rgba(226,232,240,0.45)';
          ctx.fillRect(st.x * W, st.y * rimY * 0.75, st.r, st.r);
        }
        // Paredón urbano de ladrillo detrás de la cancha
        const wallH = Math.max(54, horizonY - rimY + H * 0.08);
        ctx.fillStyle = '#1c1917'; ctx.fillRect(0, rimY, W, H - rimY);
        ctx.fillStyle = '#292524'; ctx.fillRect(0, rimY, W, wallH);
        ctx.strokeStyle = 'rgba(9,11,16,0.55)'; ctx.lineWidth = 1.5;
        for (let y = rimY + 12; y < rimY + wallH; y += 14) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
        }
        // Grafiti neón cómic sobre la pared
        ctx.save();
        ctx.font = `italic 900 ${Math.max(18, Math.round(wallH * 0.42))}px "Orbitron", sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 5; ctx.strokeStyle = '#090b10';
        ctx._miamiAllowText = true;
        ctx.strokeText('POKKE STREET PADEL', W * 0.5 + pxShift, rimY + wallH * 0.62);
        const gg = ctx.createLinearGradient(W * 0.3, 0, W * 0.7, 0);
        gg.addColorStop(0, '#2ed573'); gg.addColorStop(0.5, '#ffea00'); gg.addColorStop(1, '#ff2a85');
        ctx.fillStyle = gg;
        ctx.fillText('POKKE STREET PADEL', W * 0.5 + pxShift, rimY + wallH * 0.62);
        ctx._miamiAllowText = false;
        ctx.restore();
        // Faroles cálidos callejeros con leve parpadeo nocturno + haz al piso
        for (const [li, fx] of [[0, W * 0.22 + pxShift], [1, W * 0.78 + pxShift]]) {
          const flick = 0.88 + 0.12 * Math.sin(time * (li === 0 ? 7.3 : 11.1));
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          const lg = ctx.createRadialGradient(fx, rimY * 0.55, 4, fx, rimY * 0.55, H * 0.24);
          lg.addColorStop(0, `rgba(253,224,71,${(0.58 * flick).toFixed(2)})`);
          lg.addColorStop(0.55, `rgba(251,146,60,${(0.18 * flick).toFixed(2)})`);
          lg.addColorStop(1, 'rgba(253,224,71,0)');
          ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(fx, rimY * 0.55, H * 0.24, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        return;
      }

      // =====================================================================
      // TEMA 3: ESTADIO CÓSMICO (NEBULOSA + PLANETA CON ANILLOS + ESTRELLAS)
      // =====================================================================
      if (theme === 'cosmic') {
        const skyG = ctx.createLinearGradient(0, 0, 0, H);
        skyG.addColorStop(0, '#04010f'); skyG.addColorStop(0.35, '#190838'); skyG.addColorStop(1, '#09051a');
        ctx.fillStyle = skyG; ctx.fillRect(0, 0, W, H);
        // Nebulosa cósmica
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const ng = ctx.createRadialGradient(W * 0.5 + pxShift, rimY * 0.65, 10, W * 0.5 + pxShift, rimY * 0.65, W * 0.45);
        ng.addColorStop(0, 'rgba(192,132,252,0.34)'); ng.addColorStop(0.5, 'rgba(0,243,255,0.16)'); ng.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = ng; ctx.fillRect(0, 0, W, rimY + 60);
        ctx.restore();
        // Estrellas + estrella fugaz periódica
        for (const st of stars) {
          const a = 0.4 + 0.6 * Math.abs(Math.sin(time * 2.5 + st.ph));
          ctx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
          ctx.fillRect(st.x * W, st.y * (rimY + 40), st.r, st.r);
        }
        const shootP = (time * 0.35) % 1;
        if (shootP < 0.22) {
          const tS = shootP / 0.22;
          const sx = W * (0.15 + tS * 0.65), sy = rimY * (0.15 + tS * 0.42);
          ctx.save(); ctx.strokeStyle = 'rgba(224,242,254,0.85)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 36, sy - 14); ctx.stroke();
          ctx.restore();
        }
        // Planeta con anillo orbital en el horizonte
        const px = W * 0.5 + pxShift * 0.5, py = rimY * 0.72, pr = H * 0.085;
        ctx.save();
        ctx.fillStyle = '#4c1d95'; ctx.strokeStyle = '#090b10'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#00f3ff'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.ellipse(px, py, pr * 1.9, pr * 0.36, -0.18, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        // Cinta LED cósmica
        ctx.fillStyle = '#090b10'; ctx.fillRect(0, rimY - 1, W, 10);
        ctx.fillStyle = '#c084fc'; ctx.fillRect(0, rimY, W, 8);
        return;
      }

      // =====================================================================
      // TEMA 1: MIAMI ARENA (CLIMA DINÁMICO 3 FASES + TRIBUNAS + OLA)
      // =====================================================================
      const skyG = ctx.createLinearGradient(0, 0, 0, rimY + 26);
      if (isStorm) {
        skyG.addColorStop(0, '#070312'); skyG.addColorStop(0.45, '#2b0b3d');
        skyG.addColorStop(0.80, '#7f1d4a'); skyG.addColorStop(1, '#ea580c');
      } else if (isNight) {
        skyG.addColorStop(0, '#04081a'); skyG.addColorStop(0.48, '#0f1742');
        skyG.addColorStop(0.82, '#3b1566'); skyG.addColorStop(1, '#be185d');
      } else {
        skyG.addColorStop(0, '#161b54'); skyG.addColorStop(0.38, '#582587');
        skyG.addColorStop(0.72, '#e85d92'); skyG.addColorStop(1, '#fcd34d');
      }
      ctx.fillStyle = skyG; ctx.fillRect(0, 0, W, rimY + 26);

      if (isNight) {
        for (const st of stars) {
          const a = 0.35 + 0.65 * Math.abs(Math.sin(time * 2.2 + st.ph));
          ctx.fillStyle = `rgba(224,242,254,${a.toFixed(2)})`;
          ctx.fillRect(st.x * W, st.y * rimY * 0.85, st.r, st.r);
        }
      } else if (!isStorm) {
        const sunX = W * 0.5 + pxShift * 0.35, sunY = rimY * 0.84, sunR = H * 0.095;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const sg = ctx.createRadialGradient(sunX, sunY, sunR * 0.1, sunX, sunY, sunR * 2.6);
        sg.addColorStop(0, 'rgba(255,255,240,0.96)'); sg.addColorStop(0.35, 'rgba(253,224,71,0.75)');
        sg.addColorStop(0.70, 'rgba(244,63,94,0.28)'); sg.addColorStop(1, 'rgba(244,63,94,0)');
        ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sunX, sunY, sunR * 2.6, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (Math.sin(time * 9.5) > 0.84) {
        const bx = W * (0.20 + ((Math.floor(time * 6) * 43) % 60) / 100);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx - 16, rimY * 0.34); ctx.lineTo(bx + 12, rimY * 0.66); ctx.lineTo(bx - 8, rimY); ctx.stroke();
        ctx.fillStyle = 'rgba(224,242,254,0.14)'; ctx.fillRect(0, 0, W, rimY + 20);
        ctx.restore();
      }

      for (const tw of skyline) {
        const tx = W * 0.5 + tw.u * W * 0.54 + pxShift * 0.65, twW = tw.w * W, twH = tw.h * H * 0.62, ty = rimY - twH + 6;
        ctx.fillStyle = isNight ? '#0e1330' : '#1b163b'; ctx.strokeStyle = '#090b10'; ctx.lineWidth = 1.6;
        ctx.fillRect(tx - twW * 0.5, ty, twW, twH); ctx.strokeRect(tx - twW * 0.5, ty, twW, twH);
        ctx.fillStyle = tw.neon; ctx.globalAlpha = isNight ? 0.92 : 0.72;
        ctx.fillRect(tx - twW * 0.5 + 2, ty + 2, 2.5, twH - 4); ctx.fillRect(tx - twW * 0.5, ty, twW, 2.5);
        ctx.fillStyle = '#fde68a'; ctx.globalAlpha = isNight ? 0.62 : 0.44;
        for (let wy = ty + 8; wy < rimY - 6; wy += 9) {
          for (let wx = tx - twW * 0.34; wx < tx + twW * 0.34; wx += 7) {
            if (((Math.floor(wx + wy) * 17) % 4) !== 0) ctx.fillRect(wx, wy, 3.5, 4.5);
          }
        }
        ctx.globalAlpha = 1;
      }

      const pSc = Math.max(0.65, H / 720);
      drawPalmTree(ctx, W * 0.16 + pxShift * 0.8, rimY + 6, pSc * 1.15, false);
      drawPalmTree(ctx, W * 0.38 + pxShift * 0.7, rimY + 6, pSc * 0.85, true);
      drawPalmTree(ctx, W * 0.62 + pxShift * 0.7, rimY + 6, pSc * 0.85, false);
      drawPalmTree(ctx, W * 0.84 + pxShift * 0.8, rimY + 6, pSc * 1.15, true);

      const beamBoost = isNight ? 1.45 : 1.0;
      for (const [ti, tx] of [[0, W * 0.25 + pxShift], [1, W * 0.75 + pxShift]]) {
        const topY = rimY * 0.26, pw = Math.max(42, W * 0.064), ph = Math.max(18, H * 0.036);
        ctx.strokeStyle = '#090b10'; ctx.lineWidth = Math.max(5, W * 0.007);
        ctx.beginPath(); ctx.moveTo(tx, rimY + 8); ctx.lineTo(tx, topY); ctx.stroke();
        ctx.strokeStyle = '#334155'; ctx.lineWidth = Math.max(2.5, W * 0.0035); ctx.stroke();
        ctx.fillStyle = '#090b10'; ctx.fillRect(tx - pw * 0.5 - 2, topY - ph * 0.5 - 2, pw + 4, ph + 4);
        ctx.fillStyle = ti === 0 ? '#e0f2fe' : '#fef9c3'; ctx.fillRect(tx - pw * 0.45, topY - ph * 0.36, pw * 0.90, ph * 0.72);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const beamG = ctx.createLinearGradient(tx, topY, W * 0.5, horizonY + H * 0.20);
        beamG.addColorStop(0, ti === 0 ? `rgba(125,211,252,${(0.24 * beamBoost).toFixed(2)})` : `rgba(253,224,71,${(0.22 * beamBoost).toFixed(2)})`);
        beamG.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = beamG;
        ctx.beginPath(); ctx.moveTo(tx - pw * 0.45, topY + ph * 0.45); ctx.lineTo(tx + pw * 0.45, topY + ph * 0.45);
        ctx.lineTo(W * (ti === 0 ? 0.62 : 0.92), horizonY + H * 0.24); ctx.lineTo(W * (ti === 0 ? 0.08 : 0.38), horizonY + H * 0.24);
        ctx.closePath(); ctx.fill(); ctx.restore();
      }

      const bowlG = ctx.createLinearGradient(0, rimY, 0, H);
      bowlG.addColorStop(0, '#1c183b'); bowlG.addColorStop(0.32, '#111b3b'); bowlG.addColorStop(1, '#081226');
      ctx.fillStyle = bowlG; ctx.fillRect(0, rimY, W, H - rimY);

      const standH = Math.max(54, horizonY - rimY + H * 0.08);
      for (let t = 0; t < 4; t++) {
        const ty = rimY + (t / 4) * standH;
        ctx.fillStyle = ['#2a204a', '#211b40', '#181636', '#10122b'][t];
        ctx.fillRect(0, ty, W, standH / 4 + 2);
      }

      const g = window.game;
      const waveT = (g && g._crowdWaveT > 0) ? g._crowdWaveT : 0;
      if (g && g._crowdWaveT > 0) g._crowdWaveT = Math.max(0, g._crowdWaveT - 0.016);

      const ledGrad = ctx.createLinearGradient(0, 0, W, 0);
      ledGrad.addColorStop(0, '#ff2a85'); ledGrad.addColorStop(0.25, '#00f3ff');
      ledGrad.addColorStop(0.5, waveT > 0 ? '#ffea00' : '#f472b6'); ledGrad.addColorStop(0.75, '#00f3ff'); ledGrad.addColorStop(1, '#ff2a85');
      const ledH = Math.max(7, H * 0.015);
      ctx.fillStyle = '#090b10'; ctx.fillRect(0, rimY - 1.5, W, ledH + 3);
      ctx.fillStyle = ledGrad; ctx.fillRect(0, rimY, W, ledH);
      ctx.fillStyle = '#ffffff'; ctx.font = `900 ${Math.max(8, Math.round(ledH * 0.78))}px "Orbitron", sans-serif`;
      ctx.textAlign = 'center';
      ctx._miamiAllowText = true;
      ctx.fillText(waveT > 0 ? '★  ¡PUNTO ESPECTACULAR!  ★' : '★  MIAMI PADEL ARENA  ★', W * 0.5 + pxShift, rimY + ledH * 0.78);
      ctx._miamiAllowText = false;

      const ledY2 = rimY + standH * 0.55;
      ctx.fillStyle = '#090b10'; ctx.fillRect(0, ledY2 - 1, W, Math.max(4, ledH * 0.55) + 2);
      ctx.fillStyle = (isStorm || waveT > 0) ? '#facc15' : '#00f3ff'; ctx.fillRect(0, ledY2, W, Math.max(4, ledH * 0.55));

      const bounceSpd = (isStorm ? 10.5 : 5.6) + (crowdExcite || 0) * 6.5;
      const bounceAmp = Math.min(7, standH * 0.085) * (1 + (crowdExcite || 0) * 1.1);
      const fanW = Math.max(4.5, W * 0.0072), fanH = Math.max(6, standH * 0.16);
      const waveCenter = waveT > 0 ? (-1.2 + (1 - waveT / 1.8) * 2.4) : -99;

      for (const fan of crowd) {
        const fx = W * 0.5 + fan.u * W * 0.54 + pxShift * 1.05;
        if (fx < -12 || fx > W + 12) continue;
        const waveLift = waveT > 0 ? Math.max(0, 1 - Math.abs(fan.u - waveCenter) * 3.5) * 11 : 0;
        const fy = rimY + ledH + 3 + standH * (0.10 + fan.tier * 0.21) - Math.abs(Math.sin(time * bounceSpd + fan.ph)) * bounceAmp - waveLift;
        const fh = fanH * fan.hMult;
        ctx.fillStyle = '#090b10'; ctx.fillRect(fx - fanW * 0.5 - 1, fy - 1, fanW + 2, fh + 2);
        ctx.fillStyle = fan.col; ctx.globalAlpha = waveLift > 2 ? 0.96 : 0.76;
        ctx.fillRect(fx - fanW * 0.5, fy + fh * 0.32, fanW, fh * 0.68);
        ctx.beginPath(); ctx.arc(fx, fy + fh * 0.22, fanW * 0.36, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }

      const flashCount = 6 + Math.floor((crowdExcite || 0) * 14) + (waveT > 0 ? 14 : 0);
      for (let i = 0; i < flashCount; i++) {
        const seed = Math.sin(Math.floor(time * 8) * 12.9898 + i * 78.233) * 43758.5453;
        const frac = seed - Math.floor(seed);
        if (frac > 0.58) {
          const fx = ((i * 197 + Math.floor(time * 13) * 53) % 100) / 100 * W;
          const fy = rimY + ledH + (frac - 0.58) * standH * 2.1;
          ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.fillRect(Math.round(fx), Math.round(fy), 4, 4);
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
        if (this.player) { this.player._emote = (winner === 'PLAYER') ? 'celebrate' : 'frustrated'; this.player._emoteT = 1.35; }
        if (this.tongas) { this.tongas._emote = (winner === 'BOSS') ? 'celebrate' : 'frustrated'; this.tongas._emoteT = 1.35; }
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
