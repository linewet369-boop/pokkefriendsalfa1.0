// Rework de Poderes v2.0 — Tsunami de Brock, Prisma Hada de Poke, Sismo de César, Ciclón de Randy y Portales 3D de Fran
(function (window) {
  'use strict';

  const C = window.COURT_3D;
  const FX = [];
  window._powerFX = FX;

  // --- AUDIO ÉPICO DE PODERES (se inyecta sobre window.sfx sin tocar música) ---
  function initPowerSFX() {
    const s = window.sfx;
    if (!s || s._powersV2Sfx) return;
    s._powersV2Sfx = true;

    const getAC = () => {
      if (!s._ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        s._ac = s.ctx || new AC();
      }
      if (s._ac.state === 'suspended') s._ac.resume().catch(() => {});
      if (!s._nb && s._ac) {
        const len = Math.floor(s._ac.sampleRate * 1.2);
        const buf = s._ac.createBuffer(1, len, s._ac.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        s._nb = buf;
      }
      return s._ac;
    };

    const tone = (f1, f2, dur, type, gv, delay = 0) => {
      if (s.muted) return;
      const c = getAC(); if (!c) return;
      const t0 = c.currentTime + delay;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f1, t0);
      if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(28, f2), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gv, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.02);
    };

    const noise = (dur, fType, f1, f2, q, gv, delay = 0) => {
      if (s.muted) return;
      const c = getAC(); if (!c || !s._nb) return;
      const t0 = c.currentTime + delay;
      const src = c.createBufferSource(), flt = c.createBiquadFilter(), g = c.createGain();
      src.buffer = s._nb; flt.type = fType;
      flt.frequency.setValueAtTime(f1, t0);
      if (f2 && f2 !== f1) flt.frequency.exponentialRampToValueAtTime(Math.max(40, f2), t0 + dur);
      flt.Q.value = q;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gv, t0 + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(flt); flt.connect(g); g.connect(c.destination);
      src.start(t0, Math.random() * 0.15, dur + 0.02);
    };

    // Ola oceánica gigante rompiendo
    s.tsunamiWave = () => {
      noise(0.85, 'bandpass', 1400, 320, 0.9, 0.34, 0);
      noise(0.55, 'highpass', 2200, 900, 0.7, 0.16, 0.08);
      tone(150, 52, 0.55, 'sine', 0.30, 0);
    };
    // Terremoto marcial de César
    s.seismicSlam = () => {
      tone(125, 32, 0.48, 'sine', 0.42, 0);
      tone(260, 58, 0.30, 'sawtooth', 0.22, 0);
      noise(0.42, 'lowpass', 950, 140, 1.3, 0.34, 0);
    };
    // Ciclón de hojas cortantes de Randy
    s.leafCyclone = () => {
      noise(0.65, 'bandpass', 3200, 950, 2.2, 0.26, 0);
      tone(520, 1180, 0.24, 'triangle', 0.16, 0);
      tone(980, 420, 0.32, 'sine', 0.14, 0.12);
    };
    // Prisma estelar rosa hada de Poke
    s.fairyPrism = () => {
      [784, 1046, 1318, 1568, 2093].forEach((f, i) => tone(f, f * 1.03, 0.26, 'sine', 0.13, i * 0.038));
      noise(0.28, 'highpass', 3600, 1800, 1.0, 0.10, 0.05);
    };
    // Portal dimensional de Fran
    s.portalWarp = () => {
      tone(220, 1320, 0.22, 'sine', 0.22, 0);
      tone(660, 180, 0.26, 'triangle', 0.16, 0.06);
    };
  }

  // --- ACTUALIZACIÓN DE EFECTOS 3D DE PODERES ---
  function updatePowerFX(game, dt) {
    if (!FX.length || !game) return;
    const t = game.tongas;

    for (let i = FX.length - 1; i >= 0; i--) {
      const fx = FX[i];
      fx.life -= dt;
      fx.age = (fx.age || 0) + dt;

      if (fx.type === 'tsunami') {
        fx.z -= fx.speed * dt;
        // Espuma y gotas volando desde la cresta de la ola
        if (Math.random() < dt * 42) {
          const sx = (Math.random() * 2 - 1) * (C.HW - 0.5);
          game._burst3D(sx, fx.height * 0.72, fx.z, Math.random() < 0.45 ? '#ffffff' : '#38bdf8', 2, 5.2);
        }

        // Impacto físico de la ola contra Tongas
        if (!fx.hitBoss && t && fx.z <= t.z + 1.4 && game.state === 'PLAY') {
          fx.hitBoss = true;
          game._shake(fx.overdrive ? 20 : 14, 0.34);
          game._burst3D(t.x, 1.1, t.z, '#00e5ff', 28, 8.2);
          game._burst3D(t.x, 1.4, t.z, '#ffffff', 16, 6.8);

          if (game.phase < 3) {
            const push = fx.overdrive ? 5.6 : 4.2;
            t.z = Math.max(-C.WALL_Z + 0.85, t.z - push);
            t.vz = -10.5;
            t.jumpY = 0.10; t.jumpVy = 3.2;
            t.stunT = Math.max(t.stunT, fx.overdrive ? 0.58 : 0.38);
            t.guard = Math.max(0, t.guard - (fx.overdrive ? 52 : 36));
            if (t.guard <= 0 && t.guardBrokenT <= 0) {
              t.guardBrokenT = 2.8;
              window.sfx.guardBreak();
              game._toast('💥 ¡OLA ROMPE-GUARDIA!', '#00e5ff', t.x, 3.2, t.z);
            } else {
              game._toast('🌊 ¡ARRASTRADO POR EL TSUNAMI!', '#00e5ff', t.x, 3.0, t.z);
            }
          } else {
            game._toast('🌊 ¡IMPACTO TSUNAMI!', '#00e5ff', t.x, 2.9, t.z);
          }
        }

        // Golpe contra el cristal trasero rival al terminar la ola
        if (!fx.hitBack && fx.z <= -C.WALL_Z + 0.6) {
          fx.hitBack = true;
          fx.z = -C.WALL_Z + 0.6;
          fx.speed = 0;
          window.sfx.wall(1.2, false);
          game._shake(14, 0.25);
          for (let k = -3; k <= 3; k++) {
            game._burst3D(k * 2.8, 1.8, -C.WALL_Z + 0.4, '#7dd3fc', 5, 6.5);
          }
        }
      } else if (fx.type === 'leafTornado') {
        if (Math.random() < dt * 24) {
          const ang = fx.age * 11 + Math.random() * 6.28;
          game._burst3D(fx.x + Math.cos(ang) * 1.4, 0.6 + Math.random() * 1.6, fx.z + Math.sin(ang) * 1.4, '#2ed573', 1, 4.5);
        }
        // El ciclón frena y desacomoda a Tongas si pasa cerca
        if (t && game.state === 'PLAY' && game.phase < 3) {
          const dist = Math.hypot(t.x - fx.x, t.z - fx.z);
          if (dist < fx.radius) {
            t.vx *= Math.max(0.45, 1 - dt * 5.2);
            t.vz *= Math.max(0.45, 1 - dt * 5.2);
          }
        }
      }

      if (fx.life <= 0) FX.splice(i, 1);
    }
  }

  // --- RENDERIZADO 3D DE EFECTOS DE PODERES (EN CANCHA Y EN AIRE) ---
  function drawStar4(ctx, cx, cy, r, col) {
    ctx.fillStyle = col; ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * i) / 4, rad = i % 2 === 0 ? r : r * 0.30;
      if (i === 0) ctx.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
      else ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    }
    ctx.closePath(); ctx.fill();
  }

  function drawPowerFXLayer(renderer, ctx, W, H, layer, time) {
    if (!FX.length) return;
    const P = (x, y, z) => renderer.cam.project(x, y, z, W, H);
    const lwS = Math.max(0.65, H / 700);

    for (const fx of FX) {
      if (fx.layer !== layer) continue;
      const alpha = Math.max(0, Math.min(1, fx.life / Math.max(0.01, fx.maxLife)));
      const prog = 1 - alpha;

      // === FLOOR LAYER ===
      if (fx.type === 'waterFlood') {
        const zFront = Math.min(-0.4, fx.zFront), zBack = -C.WALL_Z;
        const p1 = P(-C.HW, 0.03, zBack), p2 = P(C.HW, 0.03, zBack), p3 = P(C.HW, 0.03, zFront), p4 = P(-C.HW, 0.03, zFront);
        if (p1 && p2 && p3 && p4) {
          ctx.save();
          ctx.globalAlpha = Math.min(0.42, alpha * 0.52);
          const g = ctx.createLinearGradient(0, p1.y, 0, p3.y);
          g.addColorStop(0, '#0284c7'); g.addColorStop(0.5, '#00e5ff'); g.addColorStop(1, '#bae6fd');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
      } else if (fx.type === 'seismicCrater') {
        const cp = P(fx.x, 0.03, fx.z); if (!cp) continue;
        const r = Math.max(12, (cp.scale / 54) * (35 + prog * 145));
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha * 0.92;
        ctx.strokeStyle = '#ff3838'; ctx.lineWidth = 4.5 * lwS;
        ctx.beginPath(); ctx.ellipse(cp.x, cp.y, r, r * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.4 * lwS;
        ctx.beginPath(); ctx.ellipse(cp.x, cp.y, r * 0.68, r * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      } else if (fx.type === 'fairyRune') {
        const cp = P(fx.x, 0.03, fx.z); if (!cp) continue;
        const r = Math.max(12, (cp.scale / 54) * (28 + prog * 95));
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alpha * 0.9;
        ctx.strokeStyle = '#ff77cc'; ctx.lineWidth = 3.0 * lwS;
        ctx.beginPath(); ctx.ellipse(cp.x, cp.y, r, r * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
        for (let k = 0; k < 6; k++) {
          const a = time * 4 + (Math.PI * 2 * k) / 6;
          drawStar4(ctx, cp.x + Math.cos(a) * r, cp.y + Math.sin(a) * r * 0.42, Math.max(4, r * 0.16), k % 2 === 0 ? '#fff59d' : '#ff77cc');
        }
        ctx.restore();
      }

      // === AIR LAYER ===
      if (fx.type === 'tsunami') {
        const segs = 12, waveH = fx.height * Math.min(1, alpha * 2.6);
        const topPts = [], botPts = [], crestPts = [];
        for (let s = 0; s <= segs; s++) {
          const u = s / segs, wx = -C.HW + u * (C.HW * 2);
          const curl = Math.sin(u * Math.PI * 4 + time * 14) * 0.24;
          const arch = 0.72 + Math.sin(u * Math.PI) * 0.34;
          const pBot = P(wx, 0.04, fx.z + 0.9);
          const pTop = P(wx, waveH * arch + curl, fx.z - 0.15);
          const pCrest = P(wx, waveH * arch * 0.88 + curl, fx.z - 0.75);
          if (pBot && pTop && pCrest) { botPts.push(pBot); topPts.push(pTop); crestPts.push(pCrest); }
        }
        if (topPts.length > 2) {
          ctx.save();
          ctx.globalAlpha = Math.min(0.88, alpha * 1.4);
          const bodyG = ctx.createLinearGradient(0, topPts[Math.floor(topPts.length / 2)].y, 0, botPts[0].y);
          bodyG.addColorStop(0, 'rgba(186, 230, 253, 0.95)');
          bodyG.addColorStop(0.28, 'rgba(0, 229, 255, 0.84)');
          bodyG.addColorStop(1, 'rgba(3, 105, 161, 0.72)');
          ctx.fillStyle = bodyG;
          ctx.beginPath();
          ctx.moveTo(botPts[0].x, botPts[0].y);
          for (const pt of topPts) ctx.lineTo(pt.x, pt.y);
          for (let j = botPts.length - 1; j >= 0; j--) ctx.lineTo(botPts[j].x, botPts[j].y);
          ctx.closePath(); ctx.fill();

          // Cresta de espuma blanca brillante
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(3, 6 * lwS); ctx.lineCap = 'round';
          ctx.beginPath();
          crestPts.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
          ctx.stroke();
          ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = Math.max(2.2, 3.4 * lwS);
          ctx.beginPath();
          topPts.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
          ctx.stroke();
          // Cresta de espuma blanca y bruma oceánica realista sobre la ola
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2.8, 4.4 * lwS);
          ctx.globalAlpha = alpha * 0.92;
          ctx.beginPath();
          topPts.forEach((pt, idx) => {
            const curl = Math.sin(time * 18 + idx * 0.9) * 4 * lwS;
            if (idx === 0) ctx.moveTo(pt.x, pt.y - 2 * lwS + curl);
            else ctx.lineTo(pt.x, pt.y - 2 * lwS + curl);
          });
          ctx.stroke();
          ctx.globalCompositeOperation = 'lighter';
          for (let idx = 0; idx < topPts.length; idx += 2) {
            const pt = topPts[idx], fr = (4 + (idx % 3) * 2.5) * lwS;
            ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
            ctx.beginPath(); ctx.arc(pt.x, pt.y - fr * 0.4, fr, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }
      } else if (fx.type === 'seismicDome') {
        const cp = P(fx.x, 0.15, fx.z); if (!cp) continue;
        const r = Math.max(14, (cp.scale / 54) * (24 + prog * (fx.overdrive ? 175 : 132)));
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alpha * 0.88;
        const dg = ctx.createRadialGradient(cp.x, cp.y, r * 0.12, cp.x, cp.y, r);
        dg.addColorStop(0, 'rgba(255, 255, 255, 0.82)');
        dg.addColorStop(0.42, 'rgba(220, 38, 38, 0.62)');
        dg.addColorStop(0.80, 'rgba(251, 191, 36, 0.25)');
        dg.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = dg;
        ctx.beginPath(); ctx.arc(cp.x, cp.y, r, Math.PI, 0); ctx.closePath(); ctx.fill();
        // Triple anillo de presión Mach cinética (CERO fuego!)
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.8 * lwS;
        ctx.beginPath(); ctx.arc(cp.x, cp.y, r * 0.96, Math.PI, 0); ctx.stroke();
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.8 * lwS;
        ctx.beginPath(); ctx.arc(cp.x, cp.y, r * 0.72, Math.PI, 0); ctx.stroke();
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.0 * lwS;
        ctx.beginPath(); ctx.ellipse(cp.x, cp.y, r * 1.18, r * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
        // Cascotes oscuros saltando del césped por la onda expansiva
        ctx.globalCompositeOperation = 'source-over';
        for (let k = 0; k < 6; k++) {
          const ang = -Math.PI * (0.14 + k * 0.14);
          const distR = r * (0.55 + prog * 0.65);
          const sx = cp.x + Math.cos(ang) * distR, sy = cp.y + Math.sin(ang) * distR;
          ctx.fillStyle = k % 2 === 0 ? '#1e293b' : '#334155';
          ctx.fillRect(sx - 3 * lwS, sy - 3 * lwS, 6 * lwS, 5 * lwS);
        }
        ctx.restore();
      } else if (fx.type === 'leafTornado') {
        const base = P(fx.x, 0, fx.z); if (!base) continue;
        ctx.save();
        for (let ring = 0; ring < 9; ring++) {
          const h = 0.20 + ring * 0.46;
          const rp = P(fx.x + Math.sin(time * 12 + ring * 0.8) * 0.26, h, fx.z);
          if (!rp) continue;
          const rad = Math.max(7, (rp.scale / 54) * (16 + ring * 10.5));
          ctx.globalAlpha = alpha * (0.78 - ring * 0.06);
          ctx.strokeStyle = ring % 2 === 0 ? '#2ed573' : '#bef264';
          ctx.lineWidth = Math.max(1.8, (3.6 - ring * 0.25) * lwS);
          ctx.beginPath();
          const spin = time * 14 + ring * 1.05;
          ctx.ellipse(rp.x, rp.y, rad, rad * 0.35, 0, spin, spin + Math.PI * 1.52);
          ctx.stroke();
          // Hojas girando en el vórtice
          const lx = rp.x + Math.cos(spin + 0.6) * rad * 1.05, ly = rp.y + Math.sin(spin + 0.6) * rad * 0.35;
          ctx.fillStyle = ring % 2 === 0 ? '#2ed573' : '#dcfce7';
          ctx.beginPath(); ctx.ellipse(lx, ly, 4.5 * lwS, 2.0 * lwS, spin, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      } else if (fx.type === 'fairyPrism') {
        const cp = P(fx.x, fx.y, fx.z); if (!cp) continue;
        const r = Math.max(16, (cp.scale / 54) * (28 + prog * 105));
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alpha;
        const hg = ctx.createRadialGradient(cp.x, cp.y, r * 0.1, cp.x, cp.y, r * 1.55);
        hg.addColorStop(0, 'rgba(255,255,255,0.85)'); hg.addColorStop(0.45, 'rgba(255,119,204,0.45)'); hg.addColorStop(1, 'rgba(0,243,255,0)');
        ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(cp.x, cp.y, r * 1.55, 0, Math.PI * 2); ctx.fill();
        // Prisma diamante doble giratorio
        ctx.fillStyle = 'rgba(255, 119, 204, 0.42)';
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6 * lwS;
        ctx.beginPath();
        ctx.moveTo(cp.x, cp.y - r * 0.92); ctx.lineTo(cp.x + r * 0.62, cp.y);
        ctx.lineTo(cp.x, cp.y + r * 0.92); ctx.lineTo(cp.x - r * 0.62, cp.y);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#00f3ff'; ctx.lineWidth = 1.8 * lwS;
        ctx.beginPath(); ctx.ellipse(cp.x, cp.y, r * 1.15, r * 0.42, time * 5, 0, Math.PI * 2); ctx.stroke();
        // Rayos prismáticos multicolor
        for (let k = 0; k < 10; k++) {
          const a = time * 6.5 + (Math.PI * 2 * k) / 10;
          ctx.strokeStyle = k % 3 === 0 ? '#ffffff' : (k % 2 === 0 ? '#ff77cc' : '#fef08a');
          ctx.lineWidth = (k % 3 === 0 ? 2.6 : 1.8) * lwS;
          ctx.beginPath();
          ctx.moveTo(cp.x + Math.cos(a) * r * 0.35, cp.y + Math.sin(a) * r * 0.35);
          ctx.lineTo(cp.x + Math.cos(a) * r * 1.62, cp.y + Math.sin(a) * r * 1.62);
          ctx.stroke();
        }
        ctx.restore();
      } else if (fx.type === 'psychicPortal') {
        const p1 = P(fx.x1, fx.y1, fx.z1), p2 = P(fx.x2, fx.y2, fx.z2);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alpha;
        const drawGate = (pt, col) => {
          if (!pt) return;
          const r = Math.max(12, (pt.scale / 54) * (38 * Math.min(1, alpha * 2.2)));
          const eg = ctx.createRadialGradient(pt.x, pt.y, r * 0.1, pt.x, pt.y, r * 1.45);
          eg.addColorStop(0, '#ffffff'); eg.addColorStop(0.4, col); eg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = eg; ctx.beginPath(); ctx.ellipse(pt.x, pt.y, r * 0.85, r * 1.45, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = col; ctx.lineWidth = 3.6 * lwS;
          ctx.beginPath(); ctx.ellipse(pt.x, pt.y, r * 0.58, r * 1.22, Math.sin(time * 9) * 0.18, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8 * lwS;
          ctx.beginPath(); ctx.ellipse(pt.x, pt.y, r * 0.32, r * 0.78, -time * 5, 0, Math.PI * 2); ctx.stroke();
        };
        drawGate(p1, '#c084fc');
        drawGate(p2, '#00f3ff');
        if (p1 && p2) {
          ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 2.8 * lwS;
          const mx = (p1.x + p2.x) * 0.5, my = (p1.y + p2.y) * 0.5 - 16 * lwS;
          ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(mx, my); ctx.lineTo(p2.x, p2.y); ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4 * lwS;
          ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(mx + Math.sin(time * 32) * 8, my + 8); ctx.lineTo(p2.x, p2.y); ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  // --- PASS DE REALISMO ARQUITECTÓNICO DE CANCHA, BLINDEX Y REFLECTORES ---
  function drawCourtRealismPass(renderer, ctx, W, H, time) {
    if (!renderer || !renderer.cam) return;
    const P = (x, y, z) => renderer.cam.project(x, y, z, W, H);
    const lwS = Math.max(0.65, H / 700);
    const hw = C.HW || 10.6, wz = C.WALL_Z || 18.6, gh = C.GLASS_H || 3.2;

    // 1) Oclusión ambiental (AO) suave bajo la red y bordes de cristales/muros
    const drawAO = (x1, z1, x2, z2, x3, z3, x4, z4, col) => {
      const a = P(x1, 0, z1), b = P(x2, 0, z2), c = P(x3, 0, z3), d = P(x4, 0, z4);
      if (!a || !b || !c || !d) return;
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill();
    };
    ctx.save();
    drawAO(-hw, -0.42, hw, -0.42, hw, 0.42, -hw, 0.42, 'rgba(3, 8, 22, 0.24)');
    drawAO(-hw, -wz, hw, -wz, hw, -wz + 0.85, -hw, -wz + 0.85, 'rgba(3, 8, 22, 0.22)');
    drawAO(-hw, -wz, -hw + 0.65, -wz, -hw + 0.65, wz, -hw, wz, 'rgba(3, 8, 22, 0.16)');
    drawAO(hw - 0.65, -wz, hw, -wz, hw, wz, hw - 0.65, wz, 'rgba(3, 8, 22, 0.16)');

    // 2) Brillo especular de reflectores + tinte dinámico de poder sobre el césped
    const g = window.game;
    const cCenter = P(0, 0, -2.0);
    if (cCenter) {
      ctx.globalCompositeOperation = 'lighter';
      const rSheen = Math.max(90, (cCenter.scale / 54) * 380);
      const sg = ctx.createRadialGradient(cCenter.x, cCenter.y, rSheen * 0.08, cCenter.x, cCenter.y, rSheen);
      let tintRgb = '125,211,252', tintA = 0.075;
      if (g && g.ultiAtmo && g.ultiAtmo.t > 0) {
        const k = g.ultiAtmo.kind;
        tintRgb = k === 'poke' ? '255,119,204' : k === 'cesar' ? '239,68,68' : k === 'fran' ? '192,132,252' : k === 'randy' ? '46,213,115' : '0,229,255';
        tintA = Math.min(0.18, 0.09 + g.ultiAtmo.t * 0.06);
      } else if (g && g.spinetianoTintT > 0) { tintRgb = '192,132,252'; tintA = 0.14; }
      else if (g && g.panaderoTintT > 0) { tintRgb = '245,158,11'; tintA = 0.13; }
      else if (g && g.blackoutT > 0.2) { tintRgb = '168,85,247'; tintA = 0.11; }
      sg.addColorStop(0, `rgba(${tintRgb},${tintA.toFixed(3)})`);
      sg.addColorStop(0.65, `rgba(${tintRgb},${(tintA * 0.35).toFixed(3)})`);
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.ellipse(cCenter.x, cCenter.y, rSheen * 1.45, rSheen * 0.56, 0, 0, Math.PI * 2); ctx.fill();
    }

    // 3) Reflejos arquitectónicos diagonales sutiles en el blindex trasero y laterales
    ctx.globalCompositeOperation = 'lighter';
    for (const bx of [-6.8, -1.6, 4.4]) {
      const p1 = P(bx, 0.2, -wz), p2 = P(bx + 1.5, 0.2, -wz), p3 = P(bx + 2.6, gh - 0.15, -wz), p4 = P(bx + 1.1, gh - 0.15, -wz);
      if (p1 && p2 && p3 && p4) {
        ctx.fillStyle = 'rgba(224, 242, 254, 0.045)';
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y); ctx.closePath(); ctx.fill();
      }
    }
    const gTopL = P(-hw, gh, -wz), gTopR = P(hw, gh, -wz);
    if (gTopL && gTopR) {
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.28)'; ctx.lineWidth = 1.6 * lwS;
      ctx.beginPath(); ctx.moveTo(gTopL.x, gTopL.y); ctx.lineTo(gTopR.x, gTopR.y); ctx.stroke();
    }
    ctx.restore();
  }

  // --- REFUERZO ADITIVO ÉPICO PARA PODERES DE ARENA (drawEpicPowerVFX3D) ---
  const BG_TYPES_SET = new Set([
    'eclipseSun', 'rimSpark', 'panaderoVortex', 'motorBoost', 'motorTunnel',
    'spinetianoWaves', 'portal', 'cone', 'quakeDome', 'tornado', 'wave',
    'pokeHalo', 'darkPulseBeam'
  ]);
  function drawEpicPowerAddons(renderer, ctx, list, W, H, time, layer) {
    if (!renderer || !renderer.cam || !list || !list.length) return;
    const P = (x, y, z) => renderer.cam.project(x, y, z, W, H);
    const lwS = Math.max(0.7, H / 720);

    for (const fx of list) {
      if (layer) {
        const isBg = BG_TYPES_SET.has(fx.type);
        if (layer === 'bg' && !isBg) continue;
        if (layer === 'fg' && isBg) continue;
      }
      const a = Math.max(0, Math.min(1, fx.life / (fx.maxLife || 1)));
      const prog = 1 - a;

      if (fx.type === 'pokeHalo') {
        const cp = P(fx.x, fx.y || 2.1, fx.z); if (!cp) continue;
        const r = Math.max(24, (cp.scale / 54) * (76 + prog * 36));
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.85;
        ctx.strokeStyle = '#ff77cc'; ctx.lineWidth = 2.4 * lwS;
        ctx.beginPath(); ctx.arc(cp.x, cp.y, r * 1.18, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#00f3ff'; ctx.lineWidth = 1.6 * lwS;
        ctx.beginPath(); ctx.arc(cp.x, cp.y, r * 0.86, time * 3, time * 3 + Math.PI * 1.6); ctx.stroke();
        for (let k = 0; k < 12; k++) {
          const ang = time * 2.2 + (Math.PI * 2 * k) / 12;
          ctx.strokeStyle = k % 3 === 0 ? '#ffffff' : (k % 2 === 0 ? '#fef08a' : '#ff77cc');
          ctx.lineWidth = (k % 3 === 0 ? 2.4 : 1.5) * lwS;
          ctx.beginPath();
          ctx.moveTo(cp.x + Math.cos(ang) * r * 0.72, cp.y + Math.sin(ang) * r * 0.72);
          ctx.lineTo(cp.x + Math.cos(ang) * r * 1.55, cp.y + Math.sin(ang) * r * 1.55);
          ctx.stroke();
        }
        ctx.restore();
      } else if (fx.type === 'cesarPressure' || fx.type === 'cone') {
        const cp = P(fx.x, fx.y || 0.25, fx.z); if (!cp) continue;
        const r = Math.max(20, (cp.scale / 54) * (36 + prog * 110));
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.82;
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.0 * lwS;
        ctx.beginPath(); ctx.ellipse(cp.x, cp.y, r * 1.15, r * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2.2 * lwS;
        ctx.beginPath(); ctx.ellipse(cp.x, cp.y, r * 0.78, r * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      } else if (fx.type === 'brockBeatRing' || fx.type === 'wave') {
        const cp = P(fx.x, 0.22, fx.z); if (!cp) continue;
        const r = Math.max(18, (cp.scale / 54) * (32 + prog * 125));
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.80;
        ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 3.2 * lwS;
        ctx.beginPath(); ctx.ellipse(cp.x, cp.y, r, r * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 1.8 * lwS;
        ctx.beginPath(); ctx.ellipse(cp.x, cp.y, r * 0.65, r * 0.24, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      } else if (fx.type === 'randyVortex' || fx.type === 'tornado') {
        const cp = P(fx.x, 0.65, fx.z); if (!cp) continue;
        const r = Math.max(18, (cp.scale / 54) * (28 + prog * 85));
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.84;
        ctx.strokeStyle = '#2ed573'; ctx.lineWidth = 2.6 * lwS;
        ctx.beginPath(); ctx.ellipse(cp.x, cp.y, r * 1.05, r * 0.44, time * 8, 0, Math.PI * 1.65); ctx.stroke();
        ctx.strokeStyle = '#bef264'; ctx.lineWidth = 1.8 * lwS;
        ctx.beginPath(); ctx.ellipse(cp.x, cp.y - r * 0.45, r * 1.25, r * 0.48, -time * 10, 0, Math.PI * 1.45); ctx.stroke();
        ctx.restore();
      } else if (fx.type === 'eclipseSun' || fx.type === 'darkPulseBeam') {
        const cp = P(fx.x, fx.y || 3.2, fx.z); if (!cp) continue;
        const r = Math.max(26, (cp.scale / 54) * (fx.type === 'eclipseSun' ? 112 : 66) * (0.90 + Math.sin(time * 14) * 0.06));
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(0.95, a * 0.92);
        // Corona de fotones gravitacionales blanca/violeta/fucsia contrastando contra el apagón
        const corona = ctx.createRadialGradient(cp.x, cp.y, r * 0.82, cp.x, cp.y, r * 1.48);
        corona.addColorStop(0, 'rgba(255, 255, 255, 0.88)');
        corona.addColorStop(0.28, 'rgba(232, 121, 249, 0.65)');
        corona.addColorStop(0.65, 'rgba(255, 42, 0, 0.30)');
        corona.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = corona;
        ctx.beginPath(); ctx.arc(cp.x, cp.y, r * 1.48, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6 * lwS;
        ctx.beginPath(); ctx.arc(cp.x, cp.y, r * 0.96, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 3.4 * lwS;
        ctx.beginPath(); ctx.arc(cp.x, cp.y, r * 1.24, time * 4, time * 4 + Math.PI * 1.55); ctx.stroke();
        ctx.strokeStyle = '#ff2a00'; ctx.lineWidth = 2.2 * lwS;
        for (let k = 0; k < 8; k++) {
          const ang = time * 11 + k * (Math.PI / 4);
          ctx.beginPath();
          ctx.moveTo(cp.x + Math.cos(ang) * r * 0.92, cp.y + Math.sin(ang) * r * 0.92);
          ctx.lineTo(cp.x + Math.cos(ang + 0.16) * r * 1.62, cp.y + Math.sin(ang + 0.16) * r * 1.62);
          ctx.stroke();
        }
        ctx.restore();
      } else if (fx.type === 'spinetianoWaves') {
        const pL = P(-(C.HW || 10.6) * 0.88, fx.y || 3.2, fx.z || -4.4);
        const pR = P((C.HW || 10.6) * 0.88, fx.y || 3.2, fx.z || -4.4);
        if (!pL || !pR) continue;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(0.95, a * 0.92);
        for (let s = 0; s < 6; s++) {
          const offY = (s - 2.5) * 10 * lwS;
          ctx.strokeStyle = s % 3 === 0 ? '#ffffff' : (s % 2 === 0 ? '#e879f9' : '#00f3ff');
          ctx.lineWidth = (s % 3 === 0 ? 2.6 : 2.0) * lwS;
          ctx.beginPath();
          for (let i = 0; i <= 18; i++) {
            const u = i / 18, sx = pL.x + (pR.x - pL.x) * u;
            const vib = Math.sin(u * Math.PI * 3 + time * 26 + s) * Math.sin(u * Math.PI) * 19 * lwS;
            if (i === 0) ctx.moveTo(sx, pL.y + offY + vib); else ctx.lineTo(sx, pL.y + offY + vib);
          }
          ctx.stroke();
        }
        ctx.restore();
      } else if (fx.type === 'motorBoost' || fx.type === 'motorTunnel' || fx.type === 'panaderoVortex') {
        const cp = P(fx.x, fx.y || 2.0, fx.z); if (!cp) continue;
        const r = Math.max(20, (cp.scale / 54) * (46 + prog * 95));
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.82;
        ctx.strokeStyle = fx.type === 'panaderoVortex' ? '#fbbf24' : '#ff3838';
        ctx.lineWidth = 3.0 * lwS;
        ctx.beginPath(); ctx.ellipse(cp.x, cp.y, r, r * 0.56, Math.sin(time * 12) * 0.25, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#ffea00'; ctx.lineWidth = 1.8 * lwS;
        ctx.beginPath(); ctx.ellipse(cp.x, cp.y, r * 0.68, r * 0.36, -time * 9, 0, Math.PI * 1.45); ctx.stroke();
        ctx.restore();
      }
    }
  }

  // --- ENGANCHE EN Renderer3D (CAPA DE PISO + RED + AIRE + ÉPICA) ---
  if (window.Renderer3D && window.Renderer3D.prototype && !window.Renderer3D.prototype._powersV2Hooked) {
    const rProto = window.Renderer3D.prototype;
    rProto._powersV2Hooked = true;

    const origCourt = rProto.drawCourt3D;
    rProto.drawCourt3D = function (ctx, W, H, wallRipples, skidMarks, bounceMarks, floorCracks, glassCracks, time, bossPuddles) {
      origCourt.call(this, ctx, W, H, wallRipples, skidMarks, bounceMarks, floorCracks, glassCracks, time, bossPuddles);
      drawCourtRealismPass(this, ctx, W, H, time);
      drawPowerFXLayer(this, ctx, W, H, 'floor', time);
    };

    const origNet = rProto.drawNet3D;
    if (typeof origNet === 'function') {
      rProto.drawNet3D = function (ctx, W, H, netShake, netImpactX, netImpactY, netImpactDir) {
        origNet.apply(this, arguments);
        const g = window.game;
        const flash = g ? Math.max(netShake || 0, g.netTapeFlash || 0) : (netShake || 0);
        if (flash > 0.03) {
          const P = (x, y, z) => this.cam.project(x, y, z, W, H);
          const span = Math.min((C.HW || 10.6) - 0.2, 1.5 + (1 - flash) * 6.5);
          const xL = Math.max(-(C.HW || 10.6), (netImpactX || 0) - span);
          const xR = Math.min(C.HW || 10.6, (netImpactX || 0) + span);
          const pL = P(xL, C.NET_H || 1.06, 0), pR = P(xR, C.NET_H || 1.06, 0);
          if (pL && pR) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = Math.min(0.95, flash * 0.9);
            ctx.lineWidth = Math.max(2.2, (H / 700) * 4.5);
            ctx.beginPath(); ctx.moveTo(pL.x, pL.y); ctx.lineTo(pR.x, pR.y); ctx.stroke();
            const pHit = P(netImpactX || 0, C.NET_H || 1.06, 0);
            if (pHit) {
              const starR = Math.max(7, (pHit.scale / 54) * 18 * flash);
              ctx.fillStyle = '#fef08a';
              ctx.beginPath();
              for (let k = 0; k < 8; k++) {
                const a = (Math.PI * k) / 4, rr = (k % 2 === 0) ? starR : starR * 0.28;
                if (k === 0) ctx.moveTo(pHit.x + Math.cos(a) * rr, pHit.y + Math.sin(a) * rr);
                else ctx.lineTo(pHit.x + Math.cos(a) * rr, pHit.y + Math.sin(a) * rr);
              }
              ctx.closePath(); ctx.fill();
            }
            ctx.restore();
          }
        }
      };
    }

    const origEpic = rProto.drawEpicPowerVFX3D;
    if (typeof origEpic === 'function') {
      rProto.drawEpicPowerVFX3D = function (ctx, list, W, H, time, layer) {
        origEpic.call(this, ctx, list, W, H, time, layer);
        drawEpicPowerAddons(this, ctx, list, W, H, time, layer);
      };
    }

    const origRings = rProto.drawImpactRings3D;
    rProto.drawImpactRings3D = function (ctx, rings, W, H) {
      origRings.call(this, ctx, rings, W, H);
      drawPowerFXLayer(this, ctx, W, H, 'air', performance.now() * 0.001);
    };
  }

  // --- ENGANCHE EN VirtuaPadelGame (LÓGICA EVOLUCIONADA DE LOS 5 PODERES) ---
  if (!window.VirtuaPadelGame || !window.VirtuaPadelGame.prototype || window.VirtuaPadelGame.prototype._powersV2Hooked) return;
  const gProto = window.VirtuaPadelGame.prototype;
  gProto._powersV2Hooked = true;

  const origUpdate = gProto._update;
  gProto._update = function (rawDt) {
    initPowerSFX();
    if (this.cutIn.timer <= 0) {
      const fxDt = (this.state === 'DEV' && this.dev && this.dev.slow) ? rawDt * 0.35 : (this.slowMo > 0 ? rawDt * 0.45 : rawDt);
      updatePowerFX(this, fxDt);
    }
    return origUpdate.call(this, rawDt);
  };

  const origReset = gProto._resetBall;
  gProto._resetBall = function (side) { FX.length = 0; return origReset.call(this, side); };

  const origScore = gProto._scorePoint;
  gProto._scorePoint = function (winner) { FX.length = 0; return origScore.call(this, winner); };

  const origDevAct = gProto._triggerDevAction;
  gProto._triggerDevAction = function (act) { FX.length = 0; return origDevAct.call(this, act); };

  const origHitPlayer = gProto._hitBallPlayer;
  gProto._hitBallPlayer = function (mode, ix, iz, isUlt, distXZ) {
    if (this.ball) { this.ball._p2MidDone = false; this.ball._p2BounceDone = false; }
    return origHitPlayer.call(this, mode, ix, iz, isUlt, distXZ);
  };

  // EFECTOS AL CRUZAR LA RED (Tsunami de Brock, Prisma 3-bolas de Poke, Portales 3D de Fran)
  gProto._checkPowerMidFlight = function (prevZ, b) {
    if (!(prevZ >= 0 && b.z < 0)) return;
    initPowerSFX();

    if (b.power === 'fran' && !b._p2MidDone) {
      b._p2MidDone = true; b.blinkDone = true;
      const oldX = b.x, oldY = b.y, oldZ = b.z;
      const newX = Math.max(-C.HW + 1.4, Math.min(C.HW - 1.4, -b.x * 0.80));
      b.x = newX;
      FX.push({ type: 'psychicPortal', layer: 'air', x1: oldX, y1: oldY, z1: oldZ, x2: newX, y2: b.y, z2: b.z, life: 0.78, maxLife: 0.78 });
      this.impactRings.push({ x: oldX, y: oldY, z: oldZ, color: '#c084fc', life: 0.42, maxLife: 0.42 });
      this.impactRings.push({ x: newX, y: b.y, z: b.z, color: '#00f3ff', life: 0.42, maxLife: 0.42 });
      this._burst3D(oldX, oldY, oldZ, '#c084fc', 16, 5.5);
      this._burst3D(newX, b.y, b.z, '#00f3ff', 18, 5.8);
      window.sfx.portalWarp();
    } else if (b.serveFx === 'fran' && !b.serveBlinkDone) {
      b.serveBlinkDone = true;
      const oldX = b.x;
      b.x = Math.max(-C.HW + 1.3, Math.min(C.HW - 1.3, b.x + (b.x >= 0 ? -2.2 : 2.2)));
      FX.push({ type: 'psychicPortal', layer: 'air', x1: oldX, y1: b.y, z1: b.z, x2: b.x, y2: b.y, z2: b.z, life: 0.55, maxLife: 0.55 });
      this._burst3D(oldX, b.y, b.z, '#c084fc', 14, 5.2);
      this._burst3D(b.x, b.y, b.z, '#00f3ff', 14, 5.2);
      window.sfx.portalWarp();
    } else if (b.power === 'brock' && !b._p2MidDone) {
      b._p2MidDone = true;
      this.hazards = []; this.blackoutT = 0;
      const spd = b.isOverdrive ? 18.0 : 14.5;
      FX.push({ type: 'tsunami', layer: 'air', z: -0.3, speed: spd, height: b.isOverdrive ? 2.55 : 2.0, hitBoss: false, hitBack: false, overdrive: !!b.isOverdrive, life: 1.65, maxLife: 1.65 });
      FX.push({ type: 'waterFlood', layer: 'floor', zFront: -0.4, life: 5.5, maxLife: 5.5 });
      window.sfx.tsunamiWave();
      this._shake(b.isOverdrive ? 16 : 12, 0.34);
      this._toast(b.isOverdrive ? '🌊 ¡¡MEGA TSUNAMI MAGIC DRUM!!' : '🌊 ¡¡TSUNAMI EN PISTA!!', '#00e5ff', 0, 3.0, -3.0);
    } else if (b.power === 'poke' && !b._p2MidDone) {
      b._p2MidDone = true; b.fairySplitDone = true;
      window.sfx.fairyPrism();
      FX.push({ type: 'fairyPrism', layer: 'air', x: b.x, y: Math.max(1.3, b.y), z: -0.4, life: 0.72, maxLife: 0.72 });
      const fakeSide = b.x >= 0 ? -1 : 1;
      const fakeTargetX = fakeSide * (6.2 + Math.random() * 2.2);
      if (this.tongas) { this.tongas.decoyX = fakeTargetX; this.tongas.decoyT = b.isOverdrive ? 0.95 : 0.76; }
      if (this.player) this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + 20);
      this.decoys.push(
        { x: b.x, y: b.y, z: b.z, vx: (fakeTargetX - b.x) * 1.45, vy: b.vy + 0.7, vz: b.vz * 1.06, life: 1.05, maxLife: 1.05, color: '#ff77cc', kind: 'fairy' },
        { x: b.x, y: b.y, z: b.z, vx: (fakeTargetX * 0.35 - b.x) * 1.35, vy: b.vy + 1.15, vz: b.vz * 0.94, life: 1.00, maxLife: 1.00, color: '#fef08a', kind: 'fairy' }
      );
      b.vx = -fakeSide * (b.isOverdrive ? 7.4 : 6.4);
      b.vz *= 0.80;
      b.spinX = -fakeSide * 6.2;
      this._burst3D(b.x, b.y, b.z, '#ff77cc', 24, 6.8);
      this._toast('✨ ¡¡PRISMA ESPEJISMO HADA!!', '#ff77cc', b.x, 2.8, -1.5);
    }
  };

  // EFECTOS AL PICAR EN CAMPO RIVAL (Sismo de César, Ciclón 90° de Randy, Pique Muerto de Brock, Nova Hada de Poke)
  gProto._triggerPowerBounceEffects = function (b) {
    if (b.z >= 0 || b._p2BounceDone) return;
    initPowerSFX();

    if (b.power === 'cesar') {
      b._p2BounceDone = true; b.fightQuakeDone = true;
      window.sfx.seismicSlam();
      this._addFloorCrack(b.x, b.z, b.isOverdrive ? 3.1 : 2.4, '#ff3838');
      FX.push({ type: 'seismicCrater', layer: 'floor', x: b.x, z: b.z, life: 0.95, maxLife: 0.95 });
      FX.push({ type: 'seismicDome', layer: 'air', x: b.x, z: b.z, overdrive: !!b.isOverdrive, life: 0.62, maxLife: 0.62 });
      this.impactRings.push({ x: b.x, y: 0.25, z: b.z, color: '#dc2626', life: 0.55, maxLife: 0.55, big: true });
      this._burst3D(b.x, 0.4, b.z, '#fbbf24', 28, 8.2);
      this._burst3D(b.x, 0.3, b.z, '#dc2626', 20, 7.2);
      this._shake(b.isOverdrive ? 22 : 17, 0.38);
      this.hitstop = 0.055;
      b.vz *= 1.16; b.vy = Math.max(3.6, Math.abs(b.vy) * 0.62);

      if (this.state === 'PLAY' && this.phase < 3 && this.tongas) {
        this.tongas.z = Math.max(-C.WALL_Z + 0.85, this.tongas.z - (b.isOverdrive ? 4.4 : 3.4));
        this.tongas.jumpY = 0.12; this.tongas.jumpVy = 4.6;
        this.tongas.stunT = Math.max(this.tongas.stunT, b.isOverdrive ? 0.52 : 0.36);
        this.tongas.guard = Math.max(0, this.tongas.guard - (b.isOverdrive ? 75 : 52));
        if (this.tongas.guard <= 0 && this.tongas.guardBrokenT <= 0) {
          this.tongas.guardBrokenT = 2.8;
          window.sfx.guardBreak();
          this._toast('💥 ¡¡GUARDIA DESTROZADA!!', '#ffea00', this.tongas.x, 3.2, this.tongas.z);
        }
      }
      this._toast('🥊 ¡¡TERREMOTO MARCIAL!!', '#dc2626', b.x, 2.8, b.z);
    } else if (b.power === 'randy') {
      b._p2BounceDone = true; b.leafBreakDone = true;
      window.sfx.leafCyclone();
      const wallDir = b.x >= 0 ? 1 : -1;
      b.vx = wallDir * (b.isOverdrive ? 18.2 : 16.0);
      b.vz *= 0.48;
      b.vy = Math.max(4.8, Math.abs(b.vy) * 0.86);
      b.cableBoost = true; b.wallBoost = true;
      FX.push({ type: 'leafTornado', layer: 'air', x: b.x, z: b.z, radius: b.isOverdrive ? 4.2 : 3.4, life: 2.3, maxLife: 2.3 });
      this.impactRings.push({ x: b.x, y: 0.2, z: b.z, color: '#2ed573', life: 0.48, maxLife: 0.48, big: true });
      this._burst3D(b.x, 0.4, b.z, '#2ed573', 28, 7.5);
      this._shake(12, 0.24);
      this._toast('🍃 ¡¡CICLÓN DE HOJAS 90°!!', '#2ed573', b.x, 2.6, b.z);
    } else if (b.power === 'brock') {
      b._p2BounceDone = true; b.waterWaveDone = true;
      window.sfx.waterSplash();
      b.vy = 2.05; b.vx *= 0.64; b.vz *= 0.66;
      this.bossPuddles.push({ x: b.x, z: b.z, r: b.isOverdrive ? 5.0 : 4.2, life: 7.5 });
      if (this.bossPuddles.length > 2) this.bossPuddles.shift();
      this.impactRings.push({ x: b.x, y: 0.15, z: b.z, color: '#00e5ff', life: 0.50, maxLife: 0.50, big: true });
      this._burst3D(b.x, 0.3, b.z, '#7dd3fc', 28, 6.8);
      this._toast('💧 ¡PIQUE MUERTO ACUÁTICO!', '#00e5ff', b.x, 2.5, b.z);
    } else if (b.power === 'poke') {
      b._p2BounceDone = true;
      FX.push({ type: 'fairyRune', layer: 'floor', x: b.x, z: b.z, life: 1.15, maxLife: 1.15 });
      this._burst3D(b.x, 0.3, b.z, '#ff77cc', 20, 6.2);
      this._burst3D(b.x, 0.4, b.z, '#fef08a', 12, 5.2);
    }
  };
})(window);
// ============================================================================
// BLOQUE 4 — PEGAR AL FINAL DE powers_v2.js (SIN BORRAR EL CÓDIGO EXISTENTE)
// - Paquete FX Anime para Poderes, Impact Frames, Speedlines y Letterbox
// - Fisura Dimensional automática para Teleport (Shift) y Tongas Modo Eclipse
// ============================================================================
(function (window) {
  'use strict';

  if (window._powerVfxV2Loaded) return;
  window._powerVfxV2Loaded = true;

  let vfxEnabled = true;

  const ELEM_META = {
    fairy:    { col: '#ff77cc', col2: '#fff59d', shape: 'star' },
    fighting: { col: '#ff4500', col2: '#ffea00', shape: 'spark' },
    psychic:  { col: '#c084fc', col2: '#00f3ff', shape: 'ring' },
    grass:    { col: '#2ed573', col2: '#dcfce7', shape: 'leaf' },
    water:    { col: '#00e5ff', col2: '#ffffff', shape: 'drop' },
    eclipse:  { col: '#f43f5e', col2: '#a855f7', shape: 'shard' }
  };

  const CHAR_DEFAULT_ELEM = {
    poke: 'fairy',
    cesar: 'fighting',
    fran: 'psychic',
    randy: 'grass',
    brock: 'water',
    tongas: 'eclipse'
  };

  const FX = {
    particles: [],
    rifts: [],
    bursts: [],
    impactFrameT: 0,
    impactCol: '#ffea00',
    impactScreenX: 0.5,
    impactScreenY: 0.5,
    letterbox: 0,
    eclipseFade: 0,
    prevPlayer: null,
    prevBoss: null,
    prevBallElem: null,
    prevFlashP: 0,
    prevFlashB: 0,
    lastTs: performance.now()
  };

  function getRefs() {
    const g = window.game;
    if (!g) return {};
    return {
      g,
      player: g.player || g.hero || g.p1 || null,
      boss: g.boss || g.enemy || g.rival || g.p2 || null,
      ball: g.ball || null,
      renderer: g.renderer || g.r3d || null
    };
  }

  function isTongasEclipse(boss) {
    if (!boss) return false;
    const forced = window.PadelSprites2D && window.PadelSprites2D.isEclipseTongas ? window.PadelSprites2D.isEclipseTongas() : false;
    return !!(forced || boss.phase >= 3 || boss.isDark || boss.eclipse || boss.awakened);
  }

  function spawnParticles(wx, wy, wz, elemKey, count = 14, speed = 5.5) {
    const meta = ELEM_META[elemKey] || ELEM_META.fairy;
    for (let i = 0; i < count; i++) {
      if (FX.particles.length > 96) FX.particles.shift();
      const ang = Math.random() * Math.PI * 2;
      const elev = (Math.random() - 0.2) * speed * 0.7;
      const spd = speed * (0.45 + Math.random() * 0.85);
      FX.particles.push({
        x: wx, y: Math.max(0.15, wy), z: wz,
        vx: Math.cos(ang) * spd,
        vy: elev + 1.8,
        vz: Math.sin(ang) * spd,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
        size: 0.65 + Math.random() * 0.85,
        col: i % 2 === 0 ? meta.col : meta.col2,
        shape: meta.shape,
        life: 0.34 + Math.random() * 0.28,
        maxLife: 0.62
      });
    }
  }

  function spawnTeleportRift(x, y, z, col, dark = false) {
    FX.rifts.push({
      x, y: Math.max(0.9, y), z,
      col: col || (dark ? '#f43f5e' : '#00f3ff'),
      col2: dark ? '#7e22ce' : '#ffffff',
      dark,
      life: 0.42,
      maxLife: 0.42,
      seed: Math.random() * 10
    });
    spawnParticles(x, y, z, dark ? 'eclipse' : 'psychic', dark ? 14 : 9, 4.8);
  }

  function triggerImpactFrame(wx, wy, wz, col, renderer, W, H, dur = 0.065) {
    FX.impactFrameT = Math.max(FX.impactFrameT, dur);
    FX.impactCol = col || '#ffea00';
    if (renderer && renderer.cam && W && H) {
      const p = renderer.cam.project(wx, wy, wz, W, H);
      if (p) {
        FX.impactScreenX = Math.max(0.15, Math.min(0.85, p.x / W));
        FX.impactScreenY = Math.max(0.15, Math.min(0.85, p.y / H));
      }
    }
    FX.bursts.push({
      x: wx, y: wy, z: wz,
      col: col || '#ffea00',
      life: 0.34,
      maxLife: 0.34
    });
  }

  function drawStar(ctx, x, y, r, col) {
    ctx.fillStyle = col;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * i) / 4;
      const rad = i % 2 === 0 ? r : r * 0.30;
      if (i === 0) ctx.moveTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
      else ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
  }

  // =========================================================================
  // 1) ACTUALIZACIÓN POR FRAME (DETECCIÓN AUTOMÁTICA DE PODERES Y TELEPORTS)
  // =========================================================================
  function updatePowerVfx(renderer, W, H, dt) {
    const { g, player, boss, ball } = getRefs();
    if (!g) return;

    // 1. Detectar teletransporte instantáneo (Shift del jugador o Blink de Tongas)
    if (player) {
      if (FX.prevPlayer) {
        const dp = Math.hypot(player.x - FX.prevPlayer.x, player.z - FX.prevPlayer.z);
        if (dp > 2.35 && dp < 18) {
          const pCol = player.color || '#00f3ff';
          spawnTeleportRift(FX.prevPlayer.x, 1.0, FX.prevPlayer.z, pCol, false);
          spawnTeleportRift(player.x, 1.0, player.z, pCol, false);
        }
      }
      FX.prevPlayer = { x: player.x, z: player.z };

      // Detectar impacto de poder / finisher del jugador
      const pf = player.contactFlash || 0;
      if (pf > 0.12 && FX.prevFlashP <= 0.12 && ball) {
        const isBig = !!(ball.element || ball.isFinisher || ball.isGlassBreaker || player.finisherReady);
        if (isBig) {
          const ek = ball.element || CHAR_DEFAULT_ELEM[player.id] || 'fairy';
          const meta = ELEM_META[ek] || ELEM_META.fairy;
          spawnParticles(ball.x, ball.y, ball.z, ek, 20, 7.2);
          triggerImpactFrame(ball.x, ball.y, ball.z, meta.col, renderer, W, H, ball.isFinisher ? 0.085 : 0.055);
        }
      }
      FX.prevFlashP = pf;
    }

    if (boss) {
      const dark = isTongasEclipse(boss);
      if (FX.prevBoss) {
        const db = Math.hypot(boss.x - FX.prevBoss.x, boss.z - FX.prevBoss.z);
        if (db > 2.35 && db < 18) {
          spawnTeleportRift(FX.prevBoss.x, 1.05, FX.prevBoss.z, dark ? '#f43f5e' : '#a855f7', dark);
          spawnTeleportRift(boss.x, 1.05, boss.z, dark ? '#f43f5e' : '#a855f7', dark);
        }
      }
      FX.prevBoss = { x: boss.x, z: boss.z };

      const bf = boss.contactFlash || 0;
      if (bf > 0.12 && FX.prevFlashB <= 0.12 && ball) {
        const isBig = !!(ball.element || ball.isGlassBreaker || ball.isFinisher || dark);
        if (isBig) {
          const ek = dark ? 'eclipse' : (ball.element || 'fighting');
          const meta = ELEM_META[ek] || ELEM_META.eclipse;
          spawnParticles(ball.x, ball.y, ball.z, ek, dark ? 22 : 16, 7.5);
          triggerImpactFrame(ball.x, ball.y, ball.z, meta.col, renderer, W, H, dark ? 0.075 : 0.05);
        }
      }
      FX.prevFlashB = bf;

      // Viñeta ambiental de Modo Eclipse
      const targetEclipse = dark ? 1 : 0;
      FX.eclipseFade += (targetEclipse - FX.eclipseFade) * Math.min(1, dt * 4);
    }

    // 2. Estela continua de partículas cuando la pelota lleva poder activo
    if (ball && !ball.held) {
      const isPower = !!(ball.element || ball.isFinisher || ball.isGlassBreaker);
      if (isPower && Math.random() < 0.65) {
        const ek = ball.element || (ball.lastHitter === 'PLAYER' ? (CHAR_DEFAULT_ELEM[player && player.id] || 'fairy') : 'eclipse');
        spawnParticles(ball.x, ball.y, ball.z, ek, 2, 2.6);
      }
      // Disparo inmediato al activar un elemento nuevo en la bola
      if (ball.element && ball.element !== FX.prevBallElem) {
        const meta = ELEM_META[ball.element] || ELEM_META.fairy;
        spawnParticles(ball.x, ball.y, ball.z, ball.element, 16, 6.4);
        triggerImpactFrame(ball.x, ball.y, ball.z, meta.col, renderer, W, H, 0.05);
      }
      FX.prevBallElem = ball.element || null;
    } else {
      FX.prevBallElem = null;
    }

    // 3. Letterbox cinematográfico automático durante Cut-In o Choque de Poderes
    const wantCine = !!((g.cutIn && g.cutIn.timer > 0) || (g.clash && g.clash.active) || (ball && ball.isFinisher && !ball.held));
    FX.letterbox += ((wantCine ? 1 : 0) - FX.letterbox) * Math.min(1, dt * 9);

    if (FX.impactFrameT > 0) FX.impactFrameT = Math.max(0, FX.impactFrameT - dt);

    // 4. Avanzar partículas, fisuras y estallidos
    for (let i = FX.particles.length - 1; i >= 0; i--) {
      const p = FX.particles[i];
      p.life -= dt;
      if (p.life <= 0) { FX.particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y = Math.max(0.05, p.y + p.vy * dt);
      p.z += p.vz * dt;
      p.vy -= 9.5 * dt;
      p.rot += p.vrot * dt;
    }

    for (let i = FX.rifts.length - 1; i >= 0; i--) {
      FX.rifts[i].life -= dt;
      if (FX.rifts[i].life <= 0) FX.rifts.splice(i, 1);
    }

    for (let i = FX.bursts.length - 1; i >= 0; i--) {
      FX.bursts[i].life -= dt;
      if (FX.bursts[i].life <= 0) FX.bursts.splice(i, 1);
    }
  }

  // =========================================================================
  // 2) RENDERIZADO DE FX ANIME SOBRE LA ESCENA 3D
  // =========================================================================
  function drawPowerVfx(renderer, ctx, W, H) {
    if (!vfxEnabled || !renderer || !renderer.cam) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - FX.lastTs) / 1000));
    FX.lastTs = now;
    const time = now * 0.001;

    updatePowerVfx(renderer, W, H, dt);

    const { g, player, ball } = getRefs();
    const proj = (x, y, z) => renderer.cam.project(x, y, z, W, H);

    // A) Viñeta atmosférica oscura en Tongas Modo Eclipse
    if (FX.eclipseFade > 0.02) {
      ctx.save();
      const vg = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.28, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
      vg.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vg.addColorStop(0.75, `rgba(28, 4, 42, ${(FX.eclipseFade * 0.22).toFixed(2)})`);
      vg.addColorStop(1, `rgba(9, 2, 18, ${(FX.eclipseFade * 0.52).toFixed(2)})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // B) Fisuras dimensionales de teletransporte (Shift / Tongas Blink)
    for (const rf of FX.rifts) {
      const p = proj(rf.x, rf.y, rf.z);
      if (!p) continue;
      const a = Math.max(0, rf.life / rf.maxLife);
      const sc = p.scale / 54;
      const h = (76 + (1 - a) * 28) * sc;
      const w = (18 * a + 4) * sc;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.sin(rf.seed) * 0.22);

      // Resplandor exterior
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a * 0.85;
      const rg = ctx.createRadialGradient(0, 0, 2, 0, 0, h * 0.72);
      rg.addColorStop(0, rf.col2);
      rg.addColorStop(0.45, rf.col);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.ellipse(0, 0, w * 2.4, h * 0.65, 0, 0, Math.PI * 2); ctx.fill();

      // Grieta rasgada vertical (negra con borde carmesí en Eclipse, blanca/cyan en héroes)
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = rf.dark ? '#07020f' : '#ffffff';
      ctx.strokeStyle = rf.col;
      ctx.lineWidth = Math.max(1.5, 3.2 * a * sc);
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.55);
      ctx.lineTo(w * 0.7, -h * 0.16);
      ctx.lineTo(w * 0.35, h * 0.12);
      ctx.lineTo(0, h * 0.55);
      ctx.lineTo(-w * 0.55, h * 0.18);
      ctx.lineTo(-w * 0.8, -h * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // C) Partículas elementales 3D
    for (const pt of FX.particles) {
      const p = proj(pt.x, pt.y, pt.z);
      if (!p) continue;
      const a = Math.max(0, pt.life / pt.maxLife);
      const r = Math.max(2, (p.scale / 54) * 6.5 * pt.size * a);

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(pt.rot);
      ctx.globalAlpha = Math.min(1, a * 1.25);

      if (pt.shape === 'star') {
        ctx.globalCompositeOperation = 'lighter';
        drawStar(ctx, 0, 0, r * 1.6, pt.col);
      } else if (pt.shape === 'ring') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = pt.col;
        ctx.lineWidth = Math.max(1.2, r * 0.32);
        ctx.beginPath(); ctx.ellipse(0, 0, r * 1.6, r * 0.8, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (pt.shape === 'leaf') {
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.moveTo(-r * 1.4, 0); ctx.quadraticCurveTo(0, -r * 0.9, r * 1.4, 0);
        ctx.quadraticCurveTo(0, r * 0.9, -r * 1.4, 0); ctx.fill();
      } else if (pt.shape === 'shard') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.8); ctx.lineTo(r * 0.7, 0); ctx.lineTo(0, r * 1.5); ctx.lineTo(-r * 0.7, 0);
        ctx.closePath(); ctx.fill();
      } else {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = pt.col;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // D) Estallidos radiales 3D en el punto de contacto de un poder
    for (const b of FX.bursts) {
      const p = proj(b.x, b.y, b.z);
      if (!p) continue;
      const a = Math.max(0, b.life / b.maxLife);
      const prog = 1 - a;
      const sc = p.scale / 54;
      const rIn = (14 + prog * 36) * sc;
      const rOut = (38 + prog * 115) * sc;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a * 0.92;
      ctx.strokeStyle = b.col;
      ctx.lineWidth = Math.max(1.5, 4.2 * a * sc);
      for (let k = 0; k < 10; k++) {
        const ang = (Math.PI * 2 * k) / 10 + prog * 0.4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * rIn, Math.sin(ang) * rIn);
        ctx.lineTo(Math.cos(ang) * rOut, Math.sin(ang) * rOut);
        ctx.stroke();
      }
      ctx.restore();
    }

    // E) Líneas cinéticas anime en bordes de pantalla durante poder vivo o carga máxima
    const ballPowered = !!(ball && !ball.held && (ball.element || ball.isFinisher || ball.isGlassBreaker));
    const maxCharge = !!(player && (player.charge || 0) >= 0.78);
    if (ballPowered || maxCharge) {
      const focusP = ballPowered ? proj(ball.x, ball.y, ball.z) : (player ? proj(player.x, 1.2, player.z) : null);
      const fx = focusP ? focusP.x : W * 0.5;
      const fy = focusP ? focusP.y : H * 0.5;
      const speedCol = ballPowered ? ((ELEM_META[ball.element] && ELEM_META[ball.element].col) || ball.color || '#ffea00') : '#ffea00';
      const maxD = Math.hypot(W, H) * 0.85;
      const count = ballPowered ? 24 : 14;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.sin(time * 18 + i) * 0.03;
        const rStart = maxD * (0.44 + ((i * 19 + Math.floor(time * 28)) % 17) * 0.018);
        ctx.strokeStyle = i % 3 === 0 ? '#ffffff' : speedCol;
        ctx.globalAlpha = ballPowered ? 0.24 : 0.16;
        ctx.lineWidth = i % 3 === 0 ? 2.2 : 1.4;
        ctx.beginPath();
        ctx.moveTo(fx + Math.cos(ang) * rStart, fy + Math.sin(ang) * rStart);
        ctx.lineTo(fx + Math.cos(ang) * maxD, fy + Math.sin(ang) * maxD);
        ctx.stroke();
      }
      ctx.restore();
    }

    // F) IMPACT FRAME ANIME (golpe de alto contraste de ~50ms en remates/poderes!)
    if (FX.impactFrameT > 0) {
      const a = Math.min(1, FX.impactFrameT / 0.07);
      const cx = W * FX.impactScreenX, cy = H * FX.impactScreenY;
      ctx.save();
      // Flash tenue de color del poder + líneas radiales manga en blanco y negro
      ctx.fillStyle = FX.impactCol;
      ctx.globalAlpha = a * 0.16;
      ctx.fillRect(0, 0, W, H);

      const maxR = Math.hypot(W, H) * 0.8;
      for (let i = 0; i < 18; i++) {
        const ang = (Math.PI * 2 * i) / 18;
        ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : '#090b10';
        ctx.globalAlpha = a * 0.72;
        ctx.lineWidth = i % 2 === 0 ? 3.2 : 2.2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * 75, cy + Math.sin(ang) * 75);
        ctx.lineTo(cx + Math.cos(ang) * maxR, cy + Math.sin(ang) * maxR);
        ctx.stroke();
      }
      ctx.restore();
    }

    // G) Franjas cinematográficas Letterbox suaves en Cut-Ins y Finishers
    if (FX.letterbox > 0.02) {
      const barH = Math.round(H * 0.068 * FX.letterbox);
      ctx.save();
      ctx.fillStyle = 'rgba(5, 3, 14, 0.92)';
      ctx.fillRect(0, 0, W, barH);
      ctx.fillRect(0, H - barH, W, barH);
      const accentCol = (g && g.cutIn && g.cutIn.charData && g.cutIn.charData.color) || '#ffea00';
      ctx.fillStyle = accentCol;
      ctx.globalAlpha = FX.letterbox * 0.85;
      ctx.fillRect(0, barH - 2, W, 2);
      ctx.fillRect(0, H - barH, W, 2);
      ctx.restore();
    }
  }

  // =========================================================================
  // 3) ENGANCHE LIMPIO SOBRE Renderer3D (ENCADENA SIN PISAR gameplay_feel.js)
  // =========================================================================
  function hookVfx() {
    if (!window.Renderer3D || !window.Renderer3D.prototype || window.Renderer3D.prototype._powerVfxHooked) return false;
    const proto = window.Renderer3D.prototype;
    proto._powerVfxHooked = true;
    const origEnd = proto.endScene;

    proto.endScene = function (mainCtx, W, H) {
      const res = origEnd ? origEnd.call(this, mainCtx, W, H) : undefined;
      drawPowerVfx(this, mainCtx, W, H);
      return res;
    };
    return true;
  }

  if (!hookVfx()) {
    const iv = setInterval(() => { if (hookVfx()) clearInterval(iv); }, 120);
    setTimeout(() => clearInterval(iv), 6000);
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'F10') {
      e.preventDefault();
      vfxEnabled = !vfxEnabled;
      if (window.game && window.game._rawToast) {
        window.game._rawToast(
          vfxEnabled ? '✨ FX ANIME DE PODERES + FISURAS: ON' : '⚙️ FX ANIME DE PODERES: OFF',
          '#ffea00', 0, 3.2, 0
        );
      }
    }
  });

  window.PowerAnimeVFX = {
    spawnTeleportRift,
    spawnParticles,
    triggerImpactFrame: (x, y, z, col) => {
      const { renderer } = getRefs();
      const cv = document.querySelector('canvas');
      triggerImpactFrame(x, y, z, col, renderer, cv ? cv.width : 1280, cv ? cv.height : 720, 0.08);
    },
    setEnabled: (v) => { vfxEnabled = !!v; }
  };
})(window);