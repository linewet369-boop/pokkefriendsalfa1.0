// ============================================================================
// js/puppet_25d.js — OPCIÓN B: PUPPET / CUTOUT RIGGING 2.5D POR HUESOS REALES
// Toma las piezas PNG ilustradas limpias de assets/puppet_cesar/ y las acopla
// en tiempo real a los puntos 3D/IK de Rig3DCore (misma fluidez a 60 FPS).
// ============================================================================
(function (window) {
  'use strict';

  const PARTS_SPEC = {
    head_back: { file: 'cesar_head_back.png', pivX: 48, pivY: 82 },
    head_turn: { file: 'cesar_head_turn.png', pivX: 48, pivY: 82 },
    torso:     { file: 'cesar_torso.png',     pivX: 58, pivY: 144 },
    pad_l:     { file: 'cesar_pad_l.png',     pivX: 28, pivY: 28 },
    pad_r:     { file: 'cesar_pad_r.png',     pivX: 28, pivY: 28 },
    uarm_l:    { file: 'cesar_uarm_l.png',    pivX: 28, pivY: 14 },
    uarm_r:    { file: 'cesar_uarm_r.png',    pivX: 28, pivY: 14 },
    farm_l:    { file: 'cesar_farm_l.png',    pivX: 26, pivY: 14 },
    farm_r:    { file: 'cesar_farm_r.png',    pivX: 28, pivY: 14 },
    thigh_l:   { file: 'cesar_thigh_l.png',   pivX: 34, pivY: 16 },
    thigh_r:   { file: 'cesar_thigh_r.png',   pivX: 34, pivY: 16 },
    shin_l:    { file: 'cesar_shin_l.png',    pivX: 29, pivY: 14 },
    shin_r:    { file: 'cesar_shin_r.png',    pivX: 29, pivY: 14 },
    shoe_back: { file: 'cesar_shoe_back.png', pivX: 26, pivY: 14 },
    shoe_side: { file: 'cesar_shoe_side.png', pivX: 18, pivY: 16 },
    racket:    { file: 'cesar_racket.png',    pivX: 45, pivY: 112 }
  };

  const IMGS = {};
  let readyCount = 0;
  const totalCount = Object.keys(PARTS_SPEC).length;

  function preload() {
    for (const key in PARTS_SPEC) {
      const im = new Image();
      im.onload = () => { im._ready = true; readyCount++; };
      im.src = 'assets/puppet_cesar/' + PARTS_SPEC[key].file;
      IMGS[key] = { img: im, spec: PARTS_SPEC[key] };
    }
  }
  preload();

  function drawPivotPart(ctx, key, x, y, angRad, sx, sy) {
    const entry = IMGS[key];
    if (!entry || !entry.img._ready) return false;
    const { img, spec } = entry;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.translate(x, y);
    ctx.rotate(angRad);
    ctx.scale(sx, sy);
    ctx.drawImage(img, -spec.pivX, -spec.pivY);
    ctx.restore();
    return true;
  }

  function enqueueCesar(ctx, P, d, v, ent, time, addPart, proj, drawTaperedRibbon, drawStar4) {
    if (readyCount < totalCount || !P.head || !P.lSh || !P.rSh || !P.lHip || !P.rHip) return false;

    const rig = ent._rig || {};
    const { wS, lW, chYawW, padFaceUp } = d;

    // 1. Zapatillas en contacto real con el piso (Ankle -> Toe)
    const addShoe = (ankP, toeP) => {
      if (!ankP || !toeP) return;
      addPart((ankP.depth + toeP.depth) * 0.5, () => {
        const dx = toeP.x - ankP.x, dy = toeP.y - ankP.y;
        const sc = ankP.scale * lW * 0.0092;
        if (Math.abs(dx) < Math.max(4.5, ankP.scale * 0.085)) {
          drawPivotPart(ctx, 'shoe_back', ankP.x, ankP.y, 0, sc * 1.04, sc * 1.04);
        } else {
          const flipX = dx < 0 ? -1 : 1;
          const ang = Math.atan2(dy, Math.abs(dx)) * 0.35 * flipX;
          drawPivotPart(ctx, 'shoe_side', ankP.x, ankP.y, ang, sc * flipX, sc);
        }
      });
    };
    addShoe(P.lAnkle, P.lToe);
    addShoe(P.rAnkle, P.rToe);

    // 2. Piernas (Muslos con placas + Canilleras con rodillera menta)
    const addBone = (key, pA, pB, restLen, baseThick, extraDepth = 0) => {
      if (!pA || !pB) return;
      const depth = (pA.depth + pB.depth) * 0.5 + extraDepth;
      addPart(depth, () => {
        const dx = pB.x - pA.x, dy = pB.y - pA.y;
        const dist = Math.max(2, Math.hypot(dx, dy));
        const ang = Math.atan2(dy, dx) - Math.PI * 0.5;
        const sy = (dist + pA.scale * 0.03) / restLen;
        const sx = ((pA.scale + pB.scale) * 0.5) * lW * baseThick;
        drawPivotPart(ctx, key, pA.x, pA.y, ang, sx, sy);
      });
    };

    addBone('thigh_l', P.lHip, P.lKnee, 52, 0.0092, 0.01);
    addBone('thigh_r', P.rHip, P.rKnee, 52, 0.0092, 0.01);
    addBone('shin_l', P.lKnee, P.lAnkle, 65, 0.0092, -0.01);
    addBone('shin_r', P.rKnee, P.rAnkle, 65, 0.0092, -0.01);

    // 3. Torso + Mochila Núcleo Cian + Cinturón (Anclado de Hips a Hombros)
    const torsoDepth = (P.lSh.depth + P.rSh.depth + P.lHip.depth + P.rHip.depth) * 0.25;
    addPart(torsoDepth, () => {
      const shMidX = (P.lSh.x + P.rSh.x) * 0.5, shMidY = (P.lSh.y + P.rSh.y) * 0.5;
      const hipMidX = (P.lHip.x + P.rHip.x) * 0.5, hipMidY = (P.lHip.y + P.rHip.y) * 0.5;
      const dx = shMidX - hipMidX, dy = shMidY - hipMidY;
      const torsoLen = Math.max(10, Math.hypot(dx, dy));
      const shSpan = Math.hypot(P.rSh.x - P.lSh.x, P.rSh.y - P.lSh.y);
      const sc = (P.lSh.scale + P.rSh.scale) * 0.5;
      const minW = sc * 0.22 * wS;
      const sx = Math.max(minW, shSpan * 1.02) / 92;
      const sy = (torsoLen + sc * 0.06) / 96;
      const ang = Math.atan2(dy, dx) + Math.PI * 0.5;
      drawPivotPart(ctx, 'torso', hipMidX, hipMidY + sc * 0.02, ang, sx, sy);
    });

    // 4. Brazos Articulados (Upper Arm + Forearm Gauntlet)
    addBone('uarm_l', P.lSh, P.lElbow, 42, 0.0090, 0);
    addBone('uarm_r', P.rSh, P.rElbow, 42, 0.0090, 0);
    addBone('farm_l', P.lElbow, P.lHand, 41, 0.0090, -0.02);
    addBone('farm_r', P.rElbow, P.rHand, 41, 0.0090, -0.02);

    // 5. Hombreras Blindadas sobre articulación del hombro
    if (P.lSh) {
      addPart(P.lSh.depth - 0.015, () => {
        const sc = P.lSh.scale * 0.0094 * wS;
        const shAng = Math.atan2(P.rSh.y - P.lSh.y, P.rSh.x - P.lSh.x);
        const inX = (P.rSh.x - P.lSh.x) * 0.05;
        drawPivotPart(ctx, 'pad_l', P.lSh.x + inX, P.lSh.y, shAng * 0.6, sc, sc);
      });
    }
    if (P.rSh) {
      addPart(P.rSh.depth - 0.015, () => {
        const sc = P.rSh.scale * 0.0094 * wS;
        const shAng = Math.atan2(P.rSh.y - P.lSh.y, P.rSh.x - P.lSh.x);
        const inX = (P.lSh.x - P.rSh.x) * 0.05;
        drawPivotPart(ctx, 'pad_r', P.rSh.x + inX, P.rSh.y, shAng * 0.6, sc, sc);
      });
    }

    // 6. Cabeza (espalda o giro 3/4 según dirección de mirada/hombros)
    addPart(P.head.depth - 0.01, () => {
      const neckX = P.neck ? P.neck.x : P.head.x;
      const neckY = P.neck ? P.neck.y : P.head.y + P.head.scale * 0.16;
      const ang = Math.atan2(P.head.y - neckY, P.head.x - neckX) + Math.PI * 0.5;
      const sc = P.head.scale * 0.0085;
      const lookYaw = P.noseP ? (P.noseP.x - P.head.x) / Math.max(1, P.head.scale * 0.14) : 0;
      const useTurn = Math.abs(lookYaw) > 0.25;
      const flipX = useTurn && lookYaw < 0 ? -1 : 1;
      drawPivotPart(ctx, useTurn ? 'head_turn' : 'head_back', neckX, neckY + P.head.scale * 0.015, ang * 0.55, sc * flipX, sc);
    });

    // 7. Paleta de Pádel 2.5D + Estela de golpe + Flash de impacto
    if (P.rHand && P.padCenter && P.padTip) {
      addPart(P.padCenter.depth - 0.04, () => {
        if (rig.trail && rig.trail.length > 2) {
          const projTrail = [];
          for (let i = 0; i < rig.trail.length; i++) {
            const tp = proj(rig.trail[i]);
            if (tp) projTrail.push({ x: tp.x, y: tp.y, wMult: Math.min(1.2, rig.trail[i].life * 7) });
          }
          if (projTrail.length > 2) {
            const sk = d.shotKind || 'drive';
            const trCol = sk === 'slice' ? '#38bdf8' : (sk === 'lob' ? '#2ed573' : ((sk === 'smash' || sk === 'power') ? '#ffea00' : (ent.color || '#00f3ff')));
            drawTaperedRibbon(ctx, projTrail, trCol, Math.max(4, P.padCenter.scale * 0.18), 0.95);
          }
        }
        const ax = P.padTip.x - P.rHand.x, ay = P.padTip.y - P.rHand.y;
        const dist = Math.max(6, Math.hypot(ax, ay));
        const ang = Math.atan2(ay, ax) + Math.PI * 0.5;
        const scY = Math.max(0.45, dist / 86);
        const scX = (P.padCenter.scale * 0.0096) * (padFaceUp ? 1.05 : 0.78);
        drawPivotPart(ctx, 'racket', P.rHand.x, P.rHand.y, ang, scX, scY);

        if (ent.contactFlash > 0) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = Math.min(1, ent.contactFlash * 7);
          drawStar4(ctx, P.padCenter.x, P.padCenter.y, P.padCenter.scale * 0.42, '#00f3ff');
          ctx.restore();
        }
      });
    }

    return true;
  }

  window.Puppet25D = {
    isReady: () => readyCount >= totalCount,
    enqueueCesar
  };
})(window);
