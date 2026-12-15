// ============================================================================
// js/rig3d_core.js v15.0 — FULL 8-DIR ATHLETIC PADEL LOCOMOTION + ALL STROKES
// - Máquina de acciones con timer propio (las animaciones de Drive, Revés,
//   Corta, Globito, Remate, Bola Baja, Contrapared, Shift, Poder y Saque
//   completan SIEMPRE su arco completo aunque game.js baje ent.swing en 0.27s)
// - Locomoción real de pádel en 8 direcciones (W/A/S/D y diagonales):
//     * Giro natural de caderas hacia la dirección de carrera (45°-55° en
//       laterales) con zancada amplia visible, elevación de talón y rodillas
//       alineadas (chau estatua tiesa y chau rodillas de rana)
// - Brazos y paleta siempre legibles por fuera de la silueta desde cámara de juego
// ============================================================================
(function (window) {
  'use strict';

  const SW = 76;
  const SH = 80;
  const FOOT_Y = 73;
  const PX_PER_M = 28.4;

  const THIGH_L = 13.2;
  const SHIN_L  = 12.6;
  const UARM_L  = 9.4;
  const FARM_L  = 8.8;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp  = (a, b, t) => a + (b - a) * t;
  const smoothstep = (t) => {
    const x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  };

  function lerpAngle(a, b, t) {
    const diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return a + diff * t;
  }

  function lerpV3(out, target, t) {
    out[0] += (target[0] - out[0]) * t;
    out[1] += (target[1] - out[1]) * t;
    out[2] += (target[2] - out[2]) * t;
  }

  function rotY3(v, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
  }
  function rotX3(v, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c];
  }
  function rotZ3(v, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]];
  }

  function solveIK3D(a, b, L1, L2, pole) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const d = Math.hypot(dx, dy, dz);
    if (d < 0.001) return [a[0], a[1] - L1, a[2]];
    const cd = clamp(d, Math.abs(L1 - L2) + 0.14, L1 + L2 - 0.14);
    const ux = dx / d, uy = dy / d, uz = dz / d;
    const along = (L1 * L1 - L2 * L2 + cd * cd) / (2 * cd);
    const perp = Math.sqrt(Math.max(0, L1 * L1 - along * along));
    const dot = pole[0] * ux + pole[1] * uy + pole[2] * uz;
    let px = pole[0] - dot * ux, py = pole[1] - dot * uy, pz = pole[2] - dot * uz;
    const plen = Math.hypot(px, py, pz) || 1;
    px /= plen; py /= plen; pz /= plen;
    return [a[0] + ux * along + px * perp, a[1] + uy * along + py * perp, a[2] + uz * along + pz * perp];
  }

  function projPx(v, camPitch = 0.28) {
    return {
      x: SW * 0.5 + v[0],
      y: FOOT_Y - v[1] - v[2] * camPitch,
      z: v[2]
    };
  }

  function buildShoeEndpoints(ankV, yaw, side, heelPitch) {
    const soleY = Math.max(0.7, ankV[1] - 1.7);
    const heelLift = Math.max(0, heelPitch) * 1.45;
    const toeLift  = Math.max(0, -heelPitch) * 0.85;
    const heelOff  = rotY3([0, heelLift, -1.7], yaw);
    const toeOff   = rotY3([side * 0.35, toeLift, 4.5], yaw);
    return {
      heel: [ankV[0] + heelOff[0], soleY + heelOff[1], ankV[2] + heelOff[2]],
      toe:  [ankV[0] + toeOff[0],  soleY + toeOff[1],  ankV[2] + toeOff[2]]
    };
  }

  const ACTION_DUR = {
    drive:       0.42,
    reves:       0.42,
    slice:       0.44,
    lob:         0.48,
    low:         0.40,
    serve:       0.42,
    smash:       0.54,
    power:       0.56,
    contrapared: 0.54
  };

  // =========================================================================
  // 1) CÁLCULO DE POSE OBJETIVO (8 DIRECCIONES + TODOS LOS GOLPES DE PÁDEL)
  // =========================================================================
  function computeTargetPose(rig, input, isBack, bld, stance) {
    const baseYaw = isBack ? 0 : Math.PI;
    const vSign = isBack ? 1 : -1;
    const sh = bld ? bld.sh : 1.0;

    const vx = rig.smoothVx;
    const vz = rig.smoothVz;
    const spd = Math.hypot(vx, vz);
    const spdNorm = clamp(spd / 9.2, 0, 1);
    const moveAmt = rig.moveAmt;

    const time = input.time || 0;
    const charge = input.charge || 0;
    const chargeType = input.chargeType || 'topspin';
    const jumpY = input.jumpY || 0;
    const side = input.strokeSide || 1;
    const poseTag = input.pose || 'IDLE';

    const fwdSpd   = isBack ? -vz : vz;
    const rightSpd = isBack ?  vx : -vx;

    const breath = Math.sin(time * 4.2 + (input.isHero ? 0 : 1.6));
    const dip = breath * 0.5 + 0.5;
    const sway = Math.sin(time * 2.1 + (input.isHero ? 0 : 1.1));

    // --- BASE: GUARDIA ATLÉTICA VIVA (SPLIT-STEP LISTO, BRAZOS Y PALA CLAROS) ---
    const tgt = {
      hipYaw: baseYaw + 0.06 * vSign,
      chestYaw: baseYaw + 0.04 * vSign,
      lean: 0.22,
      roll: sway * 0.025,
      pelvisY: 23.6 - dip * 0.95,
      hipShiftX: sway * 0.55,
      lAnkLocal: [-6.0 * sh, 2.6,  1.6],
      rAnkLocal: [ 6.0 * sh, 2.6, -1.4],
      lFootPitch: 0,
      rFootPitch: 0,
      lFootYawOff: -0.10,
      rFootYawOff:  0.12,
      lHand: [-10.6 * sh, 29.4 - dip * 0.6, 5.8],
      rHand: [ 11.8 * sh, 29.0 - dip * 0.6, 5.2],
      lElbPole: [-0.90, -0.34, -0.40],
      rElbPole: [ 0.90, -0.34, -0.40],
      padelYaw: 0.44 * vSign,
      padelPitch: -0.22,
      padelRoll: 0.26 * vSign,
      blendSpd: 18,
      armSnap: false
    };

    // Personalidades de guardia quieta
    if (moveAmt < 0.22) {
      if (stance === 'crouch') {
        tgt.pelvisY = 21.8 - dip * 0.85; tgt.lean = 0.30;
        tgt.lAnkLocal = [-6.8 * sh, 2.6,  2.0]; tgt.rAnkLocal = [6.8 * sh, 2.6, -1.6];
        tgt.lHand = [-10.4 * sh, 27.6 - dip * 0.5, 6.2];
        tgt.rHand = [ 11.6 * sh, 27.4 - dip * 0.5, 5.6];
      } else if (stance === 'heavy') {
        tgt.pelvisY = 22.8 - dip * 0.55; tgt.lean = 0.24;
        tgt.lAnkLocal = [-6.8 * sh, 2.6,  1.6]; tgt.rAnkLocal = [6.8 * sh, 2.6, -1.4];
        tgt.lHand = [-11.2 * sh, 29.0 - dip * 0.4, 5.4];
        tgt.rHand = [ 12.4 * sh, 28.6 - dip * 0.4, 4.8];
      } else if (stance === 'boxer') {
        tgt.pelvisY = 23.0 - dip * 0.70;
        tgt.hipYaw = baseYaw + 0.18 * vSign; tgt.chestYaw = baseYaw + 0.14 * vSign;
        tgt.hipShiftX = Math.sin(time * 3.4) * 1.1; tgt.lean = 0.24;
        tgt.lAnkLocal = [-6.2 * sh, 2.6,  2.8]; tgt.rAnkLocal = [6.2 * sh, 2.6, -2.4];
      } else if (stance === 'boss') {
        tgt.pelvisY = 25.2 - dip * 0.45;
        tgt.hipYaw = baseYaw + 0.18 * vSign; tgt.chestYaw = baseYaw + 0.10 * vSign; tgt.lean = 0.10;
        tgt.lAnkLocal = [-5.4 * sh, 2.6,  1.8]; tgt.rAnkLocal = [5.4 * sh, 2.6, -1.6];
        tgt.lHand = [-10.8 * sh, 27.2 - dip * 0.3, 3.8];
        tgt.rHand = [ 11.8 * sh, 26.6 - dip * 0.3, 3.4];
        tgt.padelYaw = 0.72 * vSign; tgt.padelPitch = 0.20; tgt.padelRoll = 0.76 * vSign;
      } else if (stance === 'psychic' && (rig.franHoverAmt > 0.40 || input.isLevitating)) {
        tgt.pelvisY = 25.8 + Math.sin(time * 3.4) * 0.9; tgt.lean = 0.08;
        tgt.lAnkLocal = [-4.4 * sh, 5.4 + Math.sin(time * 2.8) * 0.9, -1.6];
        tgt.rAnkLocal = [ 4.8 * sh, 6.6 + Math.cos(time * 2.8) * 0.9,  2.2];
        tgt.lFootPitch = 0.80; tgt.rFootPitch = 0.80;
      }
    }

    // -----------------------------------------------------------------------
    // A) LOCOMOCIÓN ATLÉTICA REAL EN 8 DIRECCIONES (VISIBLE, FLUIDA Y NATURAL)
    // -----------------------------------------------------------------------
    if (rig.brakeT > 0.01 && jumpY < 0.06 && rig.actionKind === 'none') {
      const bLocalDir = rig.brakeDir * vSign;
      tgt.hipYaw   = baseYaw + 0.42 * bLocalDir;
      tgt.chestYaw = baseYaw + 0.20 * bLocalDir;
      tgt.lean     = 0.30;
      tgt.roll     = -0.20 * bLocalDir;
      tgt.pelvisY  = 21.2;
      tgt.lAnkLocal = [-7.6 * sh, 2.6, -2.6 * bLocalDir];
      tgt.rAnkLocal = [ 7.6 * sh, 2.6,  3.4 * bLocalDir];
      tgt.lHand = [-11.2 * sh, 28.4, 5.6];
      tgt.rHand = [ 12.2 * sh, 28.0, 5.0];
      tgt.blendSpd = 24;
    } else if (moveAmt > 0.02 && jumpY < 0.12) {
      const safeSpd = Math.max(0.001, spd);
      const nx = rightSpd / safeSpd; // -1 izq .. +1 der
      const nz = fwdSpd   / safeSpd; // +1 red .. -1 fondo

      const phase = rig.stepPhase * Math.PI * 2;
      const s = Math.sin(phase);
      const c = Math.cos(phase);

      const latAmt  = Math.abs(nx);
      const fwdAmt  = Math.max(0, nz);
      const backAmt = Math.max(0, -nz);
      const isBackpedal = (backAmt > 0.58 && latAmt < 0.72);
      const strideScale = (0.58 + spdNorm * 0.42) * moveAmt;

      // Giro natural de caderas hacia la dirección de carrera:
      // - Al ir IZQ o DER, gira ~48°-56° para correr con zancada real (nunca patinando de costado!)
      // - Al retroceder (S), abre medio perfil ~38° mirando la pelota
      let targetHipYawOff = 0;
      let targetChestYawOff = 0;
      let runSign = 1; // +1 avanza sobre el eje local Z de la cadera, -1 retrocede

      if (isBackpedal) {
        const retSide = Math.abs(nx) > 0.18 ? Math.sign(nx) : 1;
        targetHipYawOff   = retSide * 0.64 + nx * 0.22;
        targetChestYawOff = retSide * 0.34 + nx * 0.16;
        runSign = -1;
      } else {
        const moveHeading = Math.atan2(nx, Math.max(0.18, nz + 0.25));
        targetHipYawOff   = clamp(moveHeading * 0.78, -0.96, 0.96);
        targetChestYawOff = clamp(moveHeading * 0.46, -0.56, 0.56);
        runSign = 1;
      }

      // Zancada deportiva amplia y claramente legible desde cámara de partido:
      // - Al estar las caderas rotadas en laterales, zStep proyecta en X y en Z a la vez!
      const zAmp   = (isBackpedal ? 7.6 : (fwdAmt * 9.8 + latAmt * 8.6 + backAmt * 7.2)) * strideScale;
      const xAmp   = (latAmt * 2.2) * strideScale;
      const liftH  = (isBackpedal ? 4.2 : (fwdAmt * 6.0 + latAmt * 4.8 + backAmt * 4.0)) * strideScale;

      // Curva asimétrica real: pie en el aire sube rápido atrás (recogida de talón) y planta firme adelante
      const airL = c > 0 ? Math.pow(c, 0.72) : 0;
      const airR = c < 0 ? Math.pow(-c, 0.72) : 0;

      const stanceW = (4.8 + latAmt * 0.4) * sh;
      const zL =  s * zAmp * runSign;
      const zR = -s * zAmp * runSign;
      const xL = -stanceW + s * nx * xAmp * 0.5;
      const xR =  stanceW - s * nx * xAmp * 0.5;

      tgt.lAnkLocal = [xL, 2.6 + airL * liftH, zL];
      tgt.rAnkLocal = [xR, 2.6 + airR * liftH, zR];

      // Talón despega atrás al impulsar (se ve la suela blanca al correr hacia la red!)
      const pushL = (s * runSign < -0.15) ? clamp(-s * runSign, 0, 1) * 0.85 : 0;
      const pushR = (s * runSign >  0.15) ? clamp( s * runSign, 0, 1) * 0.85 : 0;
      tgt.lFootPitch = Math.max(airL * 0.85, pushL) * moveAmt;
      tgt.rFootPitch = Math.max(airR * 0.85, pushR) * moveAmt;

      tgt.lFootYawOff = 0.05 * moveAmt;
      tgt.rFootYawOff = -0.05 * moveAmt;

      // Contrabalanceo atlético cadera <-> pecho + rebote elástico natural de carrera
      const twist = s * (0.20 + spdNorm * 0.12) * moveAmt * runSign;
      tgt.hipYaw    = baseYaw + targetHipYawOff * moveAmt - twist * 0.85;
      tgt.chestYaw  = baseYaw + targetChestYawOff * moveAmt + twist * 1.15;
      tgt.lean      = lerp(0.22, isBackpedal ? 0.10 : (0.26 + spdNorm * 0.16), moveAmt);
      tgt.roll      = clamp(nx * (0.10 + spdNorm * 0.09), -0.19, 0.19) * moveAmt;
      tgt.hipShiftX = -s * (1.25 * (0.6 + 0.4 * fwdAmt)) * moveAmt;

      // Rebote atlético: baja en el apoyo (c≈0, |s|≈1) y sube al impulsarse (|c|≈1)
      const strideBob = (Math.abs(c) * 1.8 - Math.abs(s) * 1.1) * (0.65 + spdNorm * 0.35) * moveAmt;
      tgt.pelvisY = 23.6 - latAmt * 0.9 * moveAmt + strideBob;

      // Braceo atlético rítmico con AMBOS brazos y paleta siempre fuera de la espalda!
      const armPump = s * (4.0 + spdNorm * 3.2) * moveAmt * runSign;
      if (nx < -0.35) {
        // Corriendo a la IZQUIERDA: brazo izq bombea libre afuera-izq, brazo der lleva la paleta lista a derecha-frente (cero muñón!)
        tgt.lHand = [-11.8 * sh, 29.8 + armPump * 0.45, 3.6 + armPump * 0.95];
        tgt.rHand = [ 11.4 * sh, 29.2 - armPump * 0.38, 4.4 - armPump * 0.72];
        tgt.lElbPole = [-0.92, -0.32, -0.45];
        tgt.rElbPole = [ 0.94, -0.30, -0.38];
        tgt.padelYaw   = (0.36 - s * 0.16 * moveAmt) * vSign;
        tgt.padelPitch = -0.22;
        tgt.padelRoll  = (0.22 - s * 0.14 * moveAmt) * vSign;
      } else {
        // Corriendo ADELANTE, DERECHA, ATRÁS o DIAGONAL: braceo amplio y limpio
        tgt.lHand = [-11.4 * sh, 29.4 + armPump * 0.45, 4.2 + armPump * 0.95];
        tgt.rHand = [ 12.2 * sh, 29.0 - armPump * 0.36, 4.4 - armPump * 0.80];
        tgt.lElbPole = [-0.92, -0.34, -0.45];
        tgt.rElbPole = [ 0.92, -0.34, -0.45];
        tgt.padelYaw   = (0.48 - s * 0.18 * moveAmt) * vSign;
        tgt.padelPitch = -0.22;
        tgt.padelRoll  = (0.34 - s * 0.14 * moveAmt) * vSign;
      }
      tgt.blendSpd = 22;
    }

    // -----------------------------------------------------------------------
    // B) PRE-SAQUE, SAQUE, SHIFT, PODERES Y TODOS LOS GOLPES
    // -----------------------------------------------------------------------
    const movingNow = moveAmt > 0.35;

    if (poseTag === 'CHEST_BLAST') {
      tgt.hipYaw = baseYaw; tgt.chestYaw = baseYaw;
      tgt.lean = -0.58; tgt.pelvisY = 25.0;
      tgt.lAnkLocal = [-6.5 * sh, 6.0, 5.0]; tgt.rAnkLocal = [6.5 * sh, 5.0, 4.0];
      tgt.lHand = [-14.0 * sh, 38.0, 6.0]; tgt.rHand = [14.0 * sh, 38.0, 6.0];
      tgt.blendSpd = 22;

    } else if (poseTag === 'CP_TURN' || poseTag === 'CONTRAPARED' || rig.actionKind === 'contrapared') {
      // CONTRAPARED HACIA EL VIDRIO TRASERO (AMBOS BRAZOS SIEMPRE VISIBLES!)
      const p = rig.actionKind === 'contrapared' ? clamp(rig.actionT / rig.actionDur, 0, 1) : (poseTag === 'CONTRAPARED' ? 0.65 : 0.15);
      const cpSide = rig.actionSide >= 0 ? 1 : -1;
      const hitPhase = smoothstep((p - 0.18) / 0.48);
      const unwind   = smoothstep((p - 0.72) / 0.28);

      const turnYaw = lerp(cpSide * Math.PI * 0.68, 0, unwind);
      tgt.hipYaw   = baseYaw + turnYaw * 0.92;
      tgt.chestYaw = baseYaw + turnYaw;
      tgt.lean     = lerp(0.24, -0.10, hitPhase) * (1 - unwind) + 0.20 * unwind;
      tgt.pelvisY  = lerp(21.2, 25.6, hitPhase);
      tgt.lAnkLocal = [-6.2 * sh, 2.6,  3.2 * cpSide];
      tgt.rAnkLocal = [ 6.2 * sh, 2.6, -2.8 * cpSide];

      if (cpSide >= 0) {
        tgt.rHand = [lerp(14.2, 9.6, hitPhase) * sh, lerp(25.0, 45.0, hitPhase), lerp(0.5, 7.6, hitPhase)];
        tgt.lHand = [-13.4 * sh, lerp(33.0, 29.5, hitPhase), lerp(3.8, 1.2, hitPhase)];
        tgt.rElbPole = [ 0.82, -0.28, -0.40];
        tgt.lElbPole = [-0.88, -0.26, -0.32];
        tgt.padelYaw   = lerp(0.54, 0.24, hitPhase) * vSign;
        tgt.padelPitch = lerp(0.20, -0.45, hitPhase);
        tgt.padelRoll  = lerp(-0.82, -0.24, hitPhase) * vSign;
      } else {
        tgt.rHand = [lerp(3.2, -1.8, hitPhase) * sh, lerp(25.5, 44.5, hitPhase), lerp(12.6, 11.4, hitPhase)];
        tgt.lHand = [-13.6 * sh, lerp(32.0, 30.0, hitPhase), -4.0];
        tgt.rElbPole = [ 0.56, -0.30,  0.76];
        tgt.lElbPole = [-0.86, -0.26, -0.42];
        tgt.padelYaw   = lerp(-0.56, -0.30, hitPhase) * vSign;
        tgt.padelPitch = lerp(0.16, -0.44, hitPhase);
        tgt.padelRoll  = lerp(-0.82, -0.34, hitPhase) * vSign;
      }
      tgt.blendSpd = 26; tgt.armSnap = true;

    } else if ((input.wallBlockT || 0) > 0) {
      // SHIFT DE BROCK: BLOQUEO MURALLA
      tgt.hipYaw = baseYaw; tgt.chestYaw = baseYaw;
      tgt.pelvisY = 20.2; tgt.lean = 0.28;
      tgt.lAnkLocal = [-8.2 * sh, 2.6,  2.2];
      tgt.rAnkLocal = [ 8.2 * sh, 2.6, -2.2];
      tgt.rHand = [ 4.8 * sh, 33.4, 10.2];
      tgt.lHand = [-4.8 * sh, 33.2, 10.0];
      tgt.rElbPole = [ 0.86, -0.40, -0.30];
      tgt.lElbPole = [-0.86, -0.40, -0.30];
      tgt.padelYaw = 0.08 * vSign; tgt.padelPitch = -0.10; tgt.padelRoll = -0.15 * vSign;
      tgt.blendSpd = 26;

    } else if ((input.diveT || 0) > 0 || poseTag === 'DIVE') {
      // SHIFT: ESTOCADA / PLANCHA / BARRIDA / IMPULSO HOJA
      const dir = (input.diveDir || 1) < 0 ? -1 : 1;
      const localDir = dir * vSign;
      const style = input.diveStyle || 'agileDive';

      if (style === 'kneeSlide') {
        // César: Barrida Lucha baja
        tgt.pelvisY = 16.2; tgt.lean = -0.12;
        tgt.hipYaw = baseYaw + localDir * 0.55; tgt.chestYaw = baseYaw + localDir * 0.72;
        tgt.roll = localDir * 0.18;
        tgt.lAnkLocal = [-6.0 * sh, 3.8, -6.5]; tgt.rAnkLocal = [6.0 * sh, 3.2, -5.5];
        tgt.lFootPitch = 0.9; tgt.rFootPitch = 0.9;
        tgt.rHand = [localDir > 0 ? 14.0 * sh : 1.5 * sh, 25.0, localDir > 0 ? 8.5 : 14.5];
        tgt.lHand = [-11.5 * sh, 29.0, -5.0];
        tgt.padelYaw = localDir * 0.45 * vSign; tgt.padelPitch = -0.16; tgt.padelRoll = localDir * 0.92 * vSign;
      } else if (style === 'leafDash') {
        // Randy: Impulso Hoja súper veloz inclinado hacia adelante
        tgt.pelvisY = 20.6; tgt.lean = 0.50;
        tgt.hipYaw = baseYaw + localDir * 0.75; tgt.chestYaw = baseYaw + localDir * 0.65;
        tgt.roll = localDir * 0.24;
        tgt.lAnkLocal = [-6.2 * sh, 5.4, -7.8]; tgt.rAnkLocal = [6.2 * sh, 2.6, 6.2];
        tgt.lFootPitch = 0.9;
        tgt.rHand = [ 13.4 * sh, 27.0, -3.0];
        tgt.lHand = [-12.6 * sh, 28.0,  6.0];
        tgt.padelYaw = 0.65 * vSign; tgt.padelPitch = 0.10; tgt.padelRoll = 0.75 * vSign;
      } else if (localDir > 0) {
        // Estocada / Plancha DERECHA
        tgt.pelvisY = 17.6; tgt.lean = 0.36;
        tgt.hipYaw   = baseYaw + 0.68; tgt.chestYaw = baseYaw + 0.88;
        tgt.roll     = 0.28;
        tgt.rAnkLocal = [ 10.6 * sh, 2.6,  4.8];
        tgt.lAnkLocal = [ -9.4 * sh, 3.2, -5.2];
        tgt.lFootPitch = 0.85; tgt.rFootYawOff = 0.42;
        tgt.rHand = [ 14.6 * sh, 24.4,  9.2];
        tgt.lHand = [-11.8 * sh, 29.8, -5.6];
        tgt.rElbPole = [ 0.82, -0.25,  0.42];
        tgt.lElbPole = [-0.84, -0.34, -0.52];
        tgt.padelYaw = 0.48 * vSign; tgt.padelPitch = -0.18; tgt.padelRoll = 1.05 * vSign;
      } else {
        // Estocada / Plancha IZQUIERDA (espejada limpia!)
        tgt.pelvisY = 17.6; tgt.lean = 0.36;
        tgt.hipYaw   = baseYaw - 0.86; tgt.chestYaw = baseYaw - 1.18;
        tgt.roll     = -0.26;
        tgt.lAnkLocal = [-10.6 * sh, 2.6,  4.2];
        tgt.rAnkLocal = [  8.4 * sh, 3.2, -5.6];
        tgt.rFootPitch = 0.85; tgt.lFootYawOff = -0.42;
        tgt.rHand = [  2.0 * sh, 24.4,  15.2];
        tgt.lHand = [ -6.6 * sh, 30.2, -13.0];
        tgt.rElbPole = [ 0.64, -0.28,  0.74];
        tgt.lElbPole = [-0.80, -0.34, -0.60];
        tgt.padelYaw = -0.50 * vSign; tgt.padelPitch = -0.18; tgt.padelRoll = -1.05 * vSign;
      }
      tgt.blendSpd = 28; tgt.armSnap = true;

    } else if ((input.recoverT || 0) > 0) {
      // Incorporándose tras plancha/barrida
      tgt.pelvisY = 20.6; tgt.lean = 0.38;
      tgt.lAnkLocal = [-6.8 * sh, 2.6, 2.2]; tgt.rAnkLocal = [6.8 * sh, 2.6, -2.0];
      tgt.lHand = [-10.8 * sh, 25.5, 6.2]; tgt.rHand = [11.6 * sh, 25.5, 5.6];
      tgt.blendSpd = 16;

    } else if (rig.actionKind === 'smash' || rig.smashActive || poseTag === 'AERIAL_SMASH' || jumpY > 0.14) {
      // SALTO / REMATE AÉREO (TROPHY POSE -> MARTILLAZO -> ATERRIZAJE)
      const p = rig.actionKind === 'smash'
        ? clamp(rig.actionT / rig.actionDur, 0, 1)
        : clamp(rig.smashProgress, 0, 1);

      if (p < 0.28) {
        const k = smoothstep(p / 0.28);
        tgt.hipYaw = baseYaw + lerp(0.20, 0.56, k);
        tgt.chestYaw = baseYaw + lerp(0.28, 0.84, k);
        tgt.lean = lerp(0.10, -0.26, k); tgt.pelvisY = 27.6;
        tgt.lAnkLocal = [-4.6 * sh, lerp(4.0, 10.2, k), lerp(2.0, -4.6, k)];
        tgt.rAnkLocal = [ 5.2 * sh, lerp(3.4,  8.0, k), lerp(-2.0, -6.2, k)];
        tgt.lFootPitch = 0.95; tgt.rFootPitch = 0.95;
        tgt.lHand = [-4.6 * sh, 45.6, 7.6];
        tgt.rHand = [ 9.4 * sh, 45.4, -4.6];
        tgt.rElbPole = [0.90, 0.35, -0.25];
        tgt.padelYaw = 0.42 * vSign; tgt.padelPitch = 0.58; tgt.padelRoll = 0.38 * vSign;
      } else if (p < 0.66) {
        const k = smoothstep((p - 0.28) / 0.38);
        tgt.hipYaw   = baseYaw + lerp(0.56, -0.32, k);
        tgt.chestYaw = baseYaw + lerp(0.84, -0.58, k);
        tgt.lean     = lerp(-0.26, 0.32, k); tgt.pelvisY = 27.2;
        tgt.lAnkLocal = [-5.0 * sh, 6.4, lerp(-4.6, -6.0, k)];
        tgt.rAnkLocal = [ 5.2 * sh, 7.0, lerp(-6.0,  6.4, k)];
        tgt.lFootPitch = 0.75; tgt.rFootPitch = 0.55;
        tgt.lHand = [-11.4 * sh, lerp(44.0, 27.0, k), lerp(7.2, 2.2, k)];
        tgt.rHand = [lerp(8.8, -4.6, k) * sh, lerp(47.2, 33.4, k), lerp(-3.0, 11.4, k)];
        tgt.rElbPole = [lerp(0.82, 0.36, k), lerp(0.32, -0.05, k), lerp(0.05, 0.85, k)];
        tgt.padelYaw   = lerp(0.38, -0.44, k) * vSign;
        tgt.padelPitch = lerp(0.46, -0.88, k);
        tgt.padelRoll  = lerp(0.34, -0.78, k) * vSign;
      } else {
        const k = smoothstep((p - 0.66) / 0.34);
        tgt.hipYaw   = baseYaw + lerp(-0.32, -0.05, k);
        tgt.chestYaw = baseYaw + lerp(-0.58, -0.08, k);
        tgt.lean     = lerp(0.32, 0.24, k);
        tgt.pelvisY  = lerp(26.4, 23.0, k);
        tgt.lAnkLocal = [-6.0 * sh, lerp(5.4, 2.6, k), lerp(-4.2, -1.2, k)];
        tgt.rAnkLocal = [ 6.0 * sh, lerp(5.6, 2.6, k), lerp( 4.8,  2.2, k)];
        tgt.lFootPitch = lerp(0.5, 0.0, k); tgt.rFootPitch = lerp(0.4, 0.0, k);
        tgt.lHand = [lerp(-11.4, -10.6, k) * sh, lerp(27.0, 29.2, k), lerp(2.2, 5.6, k)];
        tgt.rHand = [lerp(-4.6, 11.2, k) * sh, lerp(33.4, 28.8, k), lerp(11.4, 5.4, k)];
        tgt.rElbPole = [lerp(0.38, 0.90, k), -0.34, lerp(0.75, -0.35, k)];
        tgt.padelYaw   = lerp(-0.44, 0.40, k) * vSign;
        tgt.padelPitch = lerp(-0.88, -0.22, k);
        tgt.padelRoll  = lerp(-0.78, 0.24, k) * vSign;
      }
      tgt.blendSpd = 28; tgt.armSnap = true;

    } else if (rig.actionKind === 'power') {
      // PODER / OVERDRIVE / ASCENSIÓN (CARGA HEROICA + LÁTIGO EXPLOSIVO + HOLD FINAL)
      const p = clamp(rig.actionT / rig.actionDur, 0, 1);
      const isFH = rig.actionSide >= 0;

      if (p < 0.26) {
        const k = smoothstep(p / 0.26);
        tgt.pelvisY  = lerp(23.4, 20.4, k);
        tgt.lean     = lerp(0.22, 0.14, k);
        tgt.hipYaw   = baseYaw + (isFH ? 0.78 : -0.78) * k;
        tgt.chestYaw = baseYaw + (isFH ? 1.12 : -1.12) * k;
        if (!movingNow) {
          tgt.lAnkLocal = [-7.0 * sh, 2.6, isFH ? 5.0 : -4.4];
          tgt.rAnkLocal = [ 7.0 * sh, 2.6, isFH ? -4.6 : 5.0];
        }
        if (isFH) {
          tgt.rHand = [15.4 * sh, 33.0 + k * 4.5, -4.8];
          tgt.lHand = [-7.8 * sh, 34.0, 10.6];
          tgt.rElbPole = [0.92, -0.20, -0.45];
          tgt.padelYaw = 0.95 * vSign; tgt.padelPitch = 0.22; tgt.padelRoll = 0.95 * vSign;
        } else {
          tgt.rHand = [-1.5 * sh, 32.5, 13.6];
          tgt.lHand = [-9.6 * sh, 33.5,  8.5];
          tgt.rElbPole = [0.46, -0.22, 0.88];
          tgt.padelYaw = -0.82 * vSign; tgt.padelPitch = 0.16; tgt.padelRoll = -0.88 * vSign;
        }
      } else if (p < 0.66) {
        const whip = smoothstep((p - 0.26) / 0.40);
        tgt.pelvisY = lerp(20.4, 26.2, whip);
        tgt.lean    = lerp(0.14, 0.28, whip);
        if (isFH) {
          tgt.hipYaw   = baseYaw + lerp(0.78, -0.48, whip);
          tgt.chestYaw = baseYaw + lerp(1.12, -0.82, whip);
          tgt.rHand = [lerp(15.4, -7.8, whip) * sh, 28.0 + Math.sin(whip * Math.PI * 0.72) * 7.5 + whip * 12.2, -3.5 + Math.sin(whip * Math.PI) * 14.5 + whip * 8.5];
          tgt.lHand = [lerp(-7.8, -13.6, whip) * sh, lerp(34.0, 29.0, whip), lerp(10.6, -2.0, whip)];
          tgt.rElbPole = [lerp(0.90, 0.24, whip), -0.32, lerp(-0.40, 0.90, whip)];
          tgt.padelYaw   = lerp(0.95, -0.78, whip) * vSign;
          tgt.padelPitch = lerp(0.22, -0.45, whip);
          tgt.padelRoll  = lerp(0.95, -1.02, whip) * vSign;
        } else {
          tgt.hipYaw   = baseYaw + lerp(-0.78, 0.42, whip);
          tgt.chestYaw = baseYaw + lerp(-1.12, 0.68, whip);
          tgt.rHand = [lerp(-1.5, 14.8, whip) * sh, 29.5 + Math.sin(whip * Math.PI * 0.68) * 6.5 + whip * 11.0, 13.0 - whip * 6.5];
          tgt.lHand = [lerp(-9.6, -13.4, whip) * sh, lerp(33.5, 29.5, whip), lerp(8.5, -3.8, whip)];
          tgt.rElbPole = [lerp(0.46, 0.92, whip), -0.28, lerp(0.88, -0.35, whip)];
          tgt.padelYaw   = lerp(-0.82, 0.78, whip) * vSign;
          tgt.padelPitch = lerp(0.16, -0.38, whip);
          tgt.padelRoll  = lerp(-0.88, 0.88, whip) * vSign;
        }
      } else {
        const rec = smoothstep((p - 0.66) / 0.34);
        tgt.pelvisY  = lerp(26.0, tgt.pelvisY, rec);
        tgt.chestYaw = lerp(baseYaw + (isFH ? -0.75 : 0.62), tgt.chestYaw, rec);
        tgt.hipYaw   = lerp(baseYaw + (isFH ? -0.42 : 0.36), tgt.hipYaw, rec);
        tgt.rHand = [lerp((isFH ? -6.5 : 14.2) * sh, tgt.rHand[0], rec), lerp(40.0, tgt.rHand[1], rec), lerp(6.0, tgt.rHand[2], rec)];
        tgt.lHand = [lerp(-13.2 * sh, tgt.lHand[0], rec), lerp(29.2, tgt.lHand[1], rec), lerp(-1.5, tgt.lHand[2], rec)];
        tgt.padelYaw   = lerp((isFH ? -0.70 : 0.72) * vSign, tgt.padelYaw, rec);
        tgt.padelPitch = lerp(-0.40, tgt.padelPitch, rec);
        tgt.padelRoll  = lerp((isFH ? -0.90 : 0.82) * vSign, tgt.padelRoll, rec);
      }
      tgt.blendSpd = 34; tgt.armSnap = true;

    } else if (rig.actionKind === 'slice') {
      // CORTA / SLICE / VÍBORA: TAJO DIAGONAL DE ARRIBA HACIA ABAJO CON CARA ABIERTA!
      const p = clamp(rig.actionT / rig.actionDur, 0, 1);
      const isFH = rig.actionSide >= 0;
      const chop = smoothstep((p - 0.16) / 0.46);
      const rec  = smoothstep((p - 0.68) / 0.32);

      if (!movingNow) {
        tgt.lAnkLocal = [-6.6 * sh, 2.6, isFH ?  4.6 : -4.0];
        tgt.rAnkLocal = [ 6.6 * sh, 2.6, isFH ? -4.0 :  4.6];
      }

      if (isFH) {
        const yw = lerp(0.84, -0.34, chop);
        tgt.hipYaw   = lerp(baseYaw + lerp(0.56, -0.18, chop), tgt.hipYaw, rec);
        tgt.chestYaw = lerp(baseYaw + yw, tgt.chestYaw, rec);
        tgt.pelvisY  = lerp(lerp(24.8, 21.0, chop), tgt.pelvisY, rec);
        tgt.lean     = lerp(lerp(0.14, 0.32, chop), tgt.lean, rec);
        // Mano arranca ALTA cerca del hombro (y=43) y corta en diagonal hacia ABAJO-ADELANTE (y=22.5)!
        const rx = lerp(13.8, 2.2, chop) * sh;
        const ry = lerp(43.2, 22.5, chop);
        const rz = lerp(-2.2, 12.2, chop);
        tgt.rHand = [lerp(rx, tgt.rHand[0], rec), lerp(ry, tgt.rHand[1], rec), lerp(rz, tgt.rHand[2], rec)];
        tgt.lHand = [lerp(lerp(-7.2, -12.4, chop) * sh, tgt.lHand[0], rec), lerp(lerp(33.5, 29.0, chop), tgt.lHand[1], rec), lerp(lerp(8.8, -1.5, chop), tgt.lHand[2], rec)];
        tgt.rElbPole = [lerp(0.88, 0.56, chop), lerp(0.15, -0.45, chop), lerp(-0.35, 0.55, chop)];
        tgt.padelYaw   = lerp(lerp(0.72, -0.18, chop) * vSign, tgt.padelYaw, rec);
        tgt.padelPitch = lerp(lerp(0.58, 0.42, chop), tgt.padelPitch, rec); // Cara abierta!
        tgt.padelRoll  = lerp(lerp(0.68, -0.35, chop) * vSign, tgt.padelRoll, rec);
      } else {
        const yw = lerp(-0.88, 0.24, chop);
        tgt.hipYaw   = lerp(baseYaw + lerp(-0.62, 0.14, chop), tgt.hipYaw, rec);
        tgt.chestYaw = lerp(baseYaw + yw, tgt.chestYaw, rec);
        tgt.pelvisY  = lerp(lerp(24.6, 21.0, chop), tgt.pelvisY, rec);
        tgt.lean     = lerp(lerp(0.14, 0.32, chop), tgt.lean, rec);
        // Revés cortado: arranca alto a la izquierda y baja abriendo el brazo derecho!
        const rx = lerp(-2.4, 13.6, chop) * sh;
        const ry = lerp(42.2, 22.8, chop);
        const rz = lerp(11.6,  5.6, chop);
        tgt.rHand = [lerp(rx, tgt.rHand[0], rec), lerp(ry, tgt.rHand[1], rec), lerp(rz, tgt.rHand[2], rec)];
        tgt.lHand = [lerp(lerp(-9.6, -13.0, chop) * sh, tgt.lHand[0], rec), lerp(lerp(33.0, 30.0, chop), tgt.lHand[1], rec), lerp(lerp(7.0, -3.5, chop), tgt.lHand[2], rec)];
        tgt.rElbPole = [lerp(0.42, 0.88, chop), lerp(0.12, -0.42, chop), lerp(0.84, -0.25, chop)];
        tgt.padelYaw   = lerp(lerp(-0.64, 0.54, chop) * vSign, tgt.padelYaw, rec);
        tgt.padelPitch = lerp(lerp(0.56, 0.40, chop), tgt.padelPitch, rec);
        tgt.padelRoll  = lerp(lerp(-0.64, 0.52, chop) * vSign, tgt.padelRoll, rec);
      }
      tgt.blendSpd = 34; tgt.armSnap = true;

    } else if (rig.actionKind === 'lob') {
      // GLOBITO / LOB: CUCHARA BAJA CON RODILLAS FLEXIONADAS -> ELEVACIÓN AL CIELO!
      const p = clamp(rig.actionT / rig.actionDur, 0, 1);
      const isFH = rig.actionSide >= 0;
      const lift = smoothstep((p - 0.16) / 0.50);
      const rec  = smoothstep((p - 0.72) / 0.28);

      if (!movingNow) {
        tgt.lAnkLocal = [-6.6 * sh, 2.6, isFH ?  4.4 : -3.8];
        tgt.rAnkLocal = [ 6.6 * sh, 2.6, isFH ? -3.8 :  4.4];
      }

      tgt.pelvisY = lerp(lerp(19.2, 26.8, lift), tgt.pelvisY, rec);
      tgt.lean    = lerp(lerp(0.36, -0.08, lift), tgt.lean, rec);

      if (isFH) {
        tgt.hipYaw   = lerp(baseYaw + lerp(0.54, -0.18, lift), tgt.hipYaw, rec);
        tgt.chestYaw = lerp(baseYaw + lerp(0.76, -0.32, lift), tgt.chestYaw, rec);
        const rx = lerp(12.2, 5.2, lift) * sh;
        const ry = lerp(17.5, 46.8, lift);
        const rz = lerp(3.4, 9.8, lift);
        tgt.rHand = [lerp(rx, tgt.rHand[0], rec), lerp(ry, tgt.rHand[1], rec), lerp(rz, tgt.rHand[2], rec)];
        tgt.lHand = [lerp(lerp(-9.0, -11.4, lift) * sh, tgt.lHand[0], rec), lerp(lerp(24.5, 31.0, lift), tgt.lHand[1], rec), lerp(lerp(6.8, 2.0, lift), tgt.lHand[2], rec)];
        tgt.rElbPole = [lerp(0.84, 0.56, lift), lerp(-0.55, 0.20, lift), lerp(-0.20, 0.50, lift)];
        tgt.padelYaw   = lerp(lerp(0.58, 0.12, lift) * vSign, tgt.padelYaw, rec);
        tgt.padelPitch = lerp(lerp(0.74, -0.45, lift), tgt.padelPitch, rec);
        tgt.padelRoll  = lerp(lerp(0.52, -0.18, lift) * vSign, tgt.padelRoll, rec);
      } else {
        tgt.hipYaw   = lerp(baseYaw + lerp(-0.58, 0.16, lift), tgt.hipYaw, rec);
        tgt.chestYaw = lerp(baseYaw + lerp(-0.82, 0.28, lift), tgt.chestYaw, rec);
        const rx = lerp(-2.2, 11.4, lift) * sh;
        const ry = lerp(18.0, 46.4, lift);
        const rz = lerp(11.6, 8.2, lift);
        tgt.rHand = [lerp(rx, tgt.rHand[0], rec), lerp(ry, tgt.rHand[1], rec), lerp(rz, tgt.rHand[2], rec)];
        tgt.lHand = [lerp(lerp(-9.6, -12.2, lift) * sh, tgt.lHand[0], rec), lerp(lerp(25.0, 30.8, lift), tgt.lHand[1], rec), lerp(lerp(6.4, -2.0, lift), tgt.lHand[2], rec)];
        tgt.rElbPole = [lerp(0.45, 0.84, lift), lerp(-0.52, 0.22, lift), lerp(0.82, 0.22, lift)];
        tgt.padelYaw   = lerp(lerp(-0.52, 0.36, lift) * vSign, tgt.padelYaw, rec);
        tgt.padelPitch = lerp(lerp(0.72, -0.42, lift), tgt.padelPitch, rec);
        tgt.padelRoll  = lerp(lerp(-0.50, 0.26, lift) * vSign, tgt.padelRoll, rec);
      }
      tgt.blendSpd = 32; tgt.armSnap = true;

    } else if (rig.actionKind === 'low' || rig.actionKind === 'serve') {
      // BOLA BAJA / SAQUE DE PÁDEL (BARRIDO LIMPIO POR DEBAJO DE LA CINTURA)
      const p = clamp(rig.actionT / rig.actionDur, 0, 1);
      const isServe = (rig.actionKind === 'serve');
      const isFH = isServe ? true : (rig.actionSide >= 0);
      const sweep = smoothstep((p - 0.12) / 0.48);
      const rec   = smoothstep((p - 0.66) / 0.34);

      if (!movingNow) {
        tgt.lAnkLocal = [-6.6 * sh, 2.6, isFH ?  4.8 : -4.2];
        tgt.rAnkLocal = [ 6.6 * sh, 2.6, isFH ? -4.2 :  4.8];
      }
      tgt.pelvisY = lerp(lerp(isServe ? 22.0 : 18.6, 25.0, sweep), tgt.pelvisY, rec);
      tgt.lean    = lerp(lerp(isServe ? 0.26 : 0.40, 0.16, sweep), tgt.lean, rec);

      if (isFH) {
        tgt.hipYaw   = lerp(baseYaw + lerp(0.62, -0.32, sweep), tgt.hipYaw, rec);
        tgt.chestYaw = lerp(baseYaw + lerp(0.88, -0.48, sweep), tgt.chestYaw, rec);
        const rx = lerp(13.4, -3.2, sweep) * sh;
        const ry = lerp(isServe ? 22.5 : 16.8, 35.8, sweep);
        const rz = lerp(-1.5, 11.4, sweep);
        tgt.rHand = [lerp(rx, tgt.rHand[0], rec), lerp(ry, tgt.rHand[1], rec), lerp(rz, tgt.rHand[2], rec)];
        tgt.lHand = [lerp(lerp(-7.8, -11.6, sweep) * sh, tgt.lHand[0], rec), lerp(lerp(28.0, 29.8, sweep), tgt.lHand[1], rec), lerp(lerp(9.6, 1.8, sweep), tgt.lHand[2], rec)];
        tgt.rElbPole = [lerp(0.86, 0.34, sweep), -0.42, lerp(-0.30, 0.78, sweep)];
        tgt.padelYaw   = lerp(lerp(0.76, -0.46, sweep) * vSign, tgt.padelYaw, rec);
        tgt.padelPitch = lerp(lerp(0.32, -0.28, sweep), tgt.padelPitch, rec);
        tgt.padelRoll  = lerp(lerp(0.74, -0.66, sweep) * vSign, tgt.padelRoll, rec);
      } else {
        tgt.hipYaw   = lerp(baseYaw + lerp(-0.62, 0.22, sweep), tgt.hipYaw, rec);
        tgt.chestYaw = lerp(baseYaw + lerp(-0.88, 0.34, sweep), tgt.chestYaw, rec);
        const rx = lerp(-2.6, 12.6, sweep) * sh;
        const ry = lerp(17.2, 34.8, sweep);
        const rz = lerp(11.8, 6.2, sweep);
        tgt.rHand = [lerp(rx, tgt.rHand[0], rec), lerp(ry, tgt.rHand[1], rec), lerp(rz, tgt.rHand[2], rec)];
        tgt.lHand = [lerp(lerp(-9.4, -12.4, sweep) * sh, tgt.lHand[0], rec), lerp(lerp(25.0, 29.6, sweep), tgt.lHand[1], rec), lerp(lerp(6.8, -2.5, sweep), tgt.lHand[2], rec)];
        tgt.rElbPole = [lerp(0.42, 0.86, sweep), -0.42, lerp(0.84, -0.15, sweep)];
        tgt.padelYaw   = lerp(lerp(-0.62, 0.56, sweep) * vSign, tgt.padelYaw, rec);
        tgt.padelPitch = lerp(lerp(0.32, -0.24, sweep), tgt.padelPitch, rec);
        tgt.padelRoll  = lerp(lerp(-0.62, 0.58, sweep) * vSign, tgt.padelRoll, rec);
      }
      tgt.blendSpd = 32; tgt.armSnap = true;

    } else if (rig.actionKind === 'drive' || rig.actionKind === 'reves') {
      // DRIVE Y REVÉS TOPSPIN COMPLETOS (COIL -> LÁTIGO RÁPIDO -> FOLLOW-THROUGH ALTO -> VUELTA)
      const p = clamp(rig.actionT / rig.actionDur, 0, 1);
      const isFH = (rig.actionKind === 'drive');
      const whip = smoothstep((p - 0.14) / 0.44);
      const rec  = smoothstep((p - 0.64) / 0.36);

      if (!movingNow) {
        tgt.lAnkLocal = [-6.6 * sh, 2.6, isFH ?  4.8 : -4.2];
        tgt.rAnkLocal = [ 6.6 * sh, 2.6, isFH ? -4.2 :  4.8];
      }

      if (isFH) {
        tgt.hipYaw   = lerp(baseYaw + lerp(0.68, -0.42, whip), tgt.hipYaw, rec);
        tgt.chestYaw = lerp(baseYaw + lerp(0.96, -0.68, whip), tgt.chestYaw, rec);
        tgt.lean     = lerp(lerp(0.24, 0.14, whip), tgt.lean, rec);
        tgt.pelvisY  = lerp(lerp(22.2, 25.4, whip), tgt.pelvisY, rec);
        const rx = lerp(14.6, -6.2, whip) * sh;
        const ry = 26.8 + Math.sin(whip * Math.PI * 0.72) * 5.8 + whip * 11.4;
        const rz = -2.2 + Math.sin(whip * Math.PI) * 13.8 + whip * 7.8;
        tgt.rHand = [lerp(rx, tgt.rHand[0], rec), lerp(ry, tgt.rHand[1], rec), lerp(rz, tgt.rHand[2], rec)];
        tgt.lHand = [lerp(lerp(-7.0, -12.6, whip) * sh, tgt.lHand[0], rec), lerp(lerp(31.8, 28.6, whip), tgt.lHand[1], rec), lerp(lerp(9.0, 0.5, whip), tgt.lHand[2], rec)];
        tgt.rElbPole = [lerp(0.88, 0.24, whip), -0.36, lerp(-0.38, 0.88, whip)];
        tgt.lElbPole = [-0.84, -0.38, lerp(0.26, -0.48, whip)];
        tgt.padelYaw   = lerp(lerp(0.90, -0.66, whip) * vSign, tgt.padelYaw, rec);
        tgt.padelPitch = lerp(lerp(0.14, -0.36, whip), tgt.padelPitch, rec);
        tgt.padelRoll  = lerp(lerp(0.90, -0.88, whip) * vSign, tgt.padelRoll, rec);
      } else {
        tgt.hipYaw   = lerp(baseYaw + lerp(-0.68, 0.30, whip), tgt.hipYaw, rec);
        tgt.chestYaw = lerp(baseYaw + lerp(-0.96, 0.46, whip), tgt.chestYaw, rec);
        tgt.lean     = lerp(lerp(0.24, 0.14, whip), tgt.lean, rec);
        tgt.pelvisY  = lerp(lerp(22.2, 25.4, whip), tgt.pelvisY, rec);
        const rx = lerp(-2.6, 14.0, whip) * sh;
        const ry = 27.6 + Math.sin(whip * Math.PI * 0.68) * 4.5 + whip * 10.6;
        const rz = 12.6 + Math.sin(whip * Math.PI) * 3.0 - whip * 6.4;
        tgt.rHand = [lerp(rx, tgt.rHand[0], rec), lerp(ry, tgt.rHand[1], rec), lerp(rz, tgt.rHand[2], rec)];
        tgt.lHand = [lerp(lerp(-9.6, -12.8, whip) * sh, tgt.lHand[0], rec), lerp(lerp(31.0, 29.2, whip), tgt.lHand[1], rec), lerp(lerp(8.2, -3.2, whip), tgt.lHand[2], rec)];
        tgt.rElbPole = [lerp(0.42, 0.90, whip), -0.32, lerp(0.86, -0.24, whip)];
        tgt.lElbPole = [-0.86, -0.36, lerp(0.26, -0.48, whip)];
        tgt.padelYaw   = lerp(lerp(-0.66, 0.64, whip) * vSign, tgt.padelYaw, rec);
        tgt.padelPitch = lerp(lerp(-0.08, -0.30, whip), tgt.padelPitch, rec);
        tgt.padelRoll  = lerp(lerp(-0.66, 0.68, whip) * vSign, tgt.padelRoll, rec);
      }
      tgt.blendSpd = 34; tgt.armSnap = true;

    } else if (rig.landT > 0.01) {
      const k = smoothstep(rig.landT / 0.20);
      tgt.pelvisY  = lerp(tgt.pelvisY, 20.8, k);
      tgt.lean     = lerp(tgt.lean, 0.28, k);
      tgt.blendSpd = 18;

    } else if (poseTag === 'PRE_SERVE') {
      // PRE-SAQUE (picando / haciendo jueguito / tambor / levitando la pelota)
      const ps = input.preServeNorm || 0;
      const anim = input.preServeAnim || 'bounce';
      tgt.hipYaw = baseYaw + 0.26 * vSign; tgt.chestYaw = baseYaw + 0.22 * vSign;
      tgt.lean = anim === 'bounce' ? 0.26 : 0.16;
      tgt.lAnkLocal = [-6.0 * sh, 2.6,  2.6];
      tgt.rAnkLocal = [ 6.0 * sh, 2.6, -2.4];
      if (anim === 'juggle' || anim === 'drum') {
        const tap = Math.max(0, 1 - ps * 2.8) * 3.4;
        tgt.rHand = [11.0 * sh, 27.0 - tap, 8.6];
        tgt.lHand = [-10.0 * sh, 28.5 + (anim === 'drum' ? tap : 0), 6.2];
        tgt.padelYaw = 0.25 * vSign; tgt.padelPitch = 0.85; tgt.padelRoll = 0.20 * vSign;
      } else {
        tgt.lHand = [-10.4 * sh, 25.0 + ps * 7.0, 8.6];
        tgt.rHand = [ 11.4 * sh, 28.6, 5.8];
      }
      tgt.blendSpd = 18;

    } else if (input.serveTossActive) {
      // ARMADO DE SAQUE (mano izquierda suelta la pelota, mano derecha carga atrás)
      tgt.hipYaw   = baseYaw + 0.56 * vSign;
      tgt.chestYaw = baseYaw + 0.78 * vSign;
      tgt.pelvisY  = 22.0; tgt.lean = 0.22;
      tgt.lAnkLocal = [-6.2 * sh, 2.6,  3.8];
      tgt.rAnkLocal = [ 6.2 * sh, 2.6, -3.4];
      tgt.lHand = [-9.2 * sh, 32.8, 9.6];
      tgt.rHand = [13.2 * sh, 26.8, -2.8];
      tgt.rElbPole = [0.88, -0.36, -0.40];
      tgt.padelYaw = 0.72 * vSign; tgt.padelPitch = 0.16; tgt.padelRoll = 0.68 * vSign;
      tgt.blendSpd = 20;

    } else if (charge > 0.03) {
      // ARMADO / CARGA (distingue Drive, Revés, Cortada y Globito desde el momento que mantenés!)
      const cAmt = clamp(charge, 0, 1);
      const isFH = (side >= 0);

      if (!movingNow) {
        tgt.hipYaw  = baseYaw + (isFH ? 1 : -1) * (0.48 + cAmt * 0.22);
        tgt.pelvisY = (chargeType === 'lob' ? 20.6 : 22.8) - cAmt * 1.4;
        tgt.lAnkLocal = [-6.4 * sh, 2.6, isFH ?  4.0 : -3.4];
        tgt.rAnkLocal = [ 6.4 * sh, 2.6, isFH ? -3.4 :  4.0];
      } else {
        tgt.pelvisY -= 0.8;
      }

      tgt.chestYaw = baseYaw + (isFH ? 1 : -1) * (0.76 + cAmt * 0.24);
      tgt.lean     = (chargeType === 'lob' ? 0.30 : 0.22) + cAmt * 0.06;

      if (chargeType === 'slice') {
        // Carga de Cortada: paleta ALTA preparada para tajar hacia abajo!
        if (isFH) {
          tgt.rHand = [(13.0 + cAmt * 1.4) * sh, 38.5 + cAmt * 4.0, -2.0 - cAmt * 1.2];
          tgt.lHand = [-7.8 * sh, 33.0, 9.0];
          tgt.rElbPole = [0.88, 0.08, -0.35];
          tgt.padelYaw = (0.64 + cAmt * 0.20) * vSign; tgt.padelPitch = 0.54; tgt.padelRoll = (0.58 + cAmt * 0.18) * vSign;
        } else {
          tgt.rHand = [(-1.8 - cAmt * 1.2) * sh, 38.0 + cAmt * 3.8, 11.4];
          tgt.lHand = [-9.2 * sh, 33.0, 7.6];
          tgt.rElbPole = [0.46, 0.06, 0.86];
          tgt.padelYaw = (-0.58 - cAmt * 0.16) * vSign; tgt.padelPitch = 0.52; tgt.padelRoll = (-0.58 - cAmt * 0.16) * vSign;
        }
      } else if (chargeType === 'lob') {
        // Carga de Globito: rodillas bajas y paleta abierta cerca de la rodilla!
        if (isFH) {
          tgt.rHand = [(11.8 + cAmt * 1.0) * sh, 20.5 - cAmt * 2.2, 2.8];
          tgt.lHand = [-8.6 * sh, 26.8, 7.8];
          tgt.rElbPole = [0.84, -0.52, -0.25];
          tgt.padelYaw = 0.54 * vSign; tgt.padelPitch = 0.72; tgt.padelRoll = 0.50 * vSign;
        } else {
          tgt.rHand = [(-2.0 - cAmt * 0.8) * sh, 20.8 - cAmt * 2.0, 11.4];
          tgt.lHand = [-9.2 * sh, 26.8, 7.2];
          tgt.rElbPole = [0.44, -0.50, 0.84];
          tgt.padelYaw = -0.52 * vSign; tgt.padelPitch = 0.70; tgt.padelRoll = -0.50 * vSign;
        }
      } else if (isFH) {
        // Carga de Drive Topspin
        tgt.rHand = [(13.0 + cAmt * 1.8) * sh, 29.8 + cAmt * 1.8, 1.2 - cAmt * 2.4];
        tgt.lHand = [-7.4 * sh, 31.6, 9.2];
        tgt.rElbPole = [0.88, -0.38, -0.36];
        tgt.lElbPole = [-0.78, -0.34, 0.48];
        tgt.padelYaw   = (0.64 + cAmt * 0.26) * vSign;
        tgt.padelPitch = -0.06 + cAmt * 0.18;
        tgt.padelRoll  = (0.56 + cAmt * 0.30) * vSign;
      } else {
        // Carga de Revés Topspin (brazo y pala claramente por afuera-izquierda!)
        tgt.rHand = [(-1.8 - cAmt * 1.4) * sh, 29.4 + cAmt * 1.6, 12.2];
        tgt.lHand = [(-8.8 - cAmt * 0.8) * sh, 31.2 + cAmt * 1.2,  8.2];
        tgt.rElbPole = [0.46, -0.30, 0.86];
        tgt.lElbPole = [-0.84, -0.36, 0.30];
        tgt.padelYaw   = (-0.50 - cAmt * 0.20) * vSign;
        tgt.padelPitch = -0.10 + cAmt * 0.10;
        tgt.padelRoll  = (-0.52 - cAmt * 0.22) * vSign;
      }
      tgt.blendSpd = 20;
    }

    return tgt;
  }

  // =========================================================================
  // 2) RIG BIOMECÁNICO 60 FPS CON TIMER INDEPENDIENTE DE ACCIONES
  // =========================================================================
  class BiomechanicalRig {
    constructor(isBack = true) {
      const baseYaw = isBack ? 0 : Math.PI;
      this.isBack = isBack;
      this.hipYaw = baseYaw;
      this.chestYaw = baseYaw;
      this.lean = 0.22;
      this.roll = 0;
      this.pelvisY = 23.6;
      this.hipShiftX = 0;

      this.smoothVx = 0;
      this.smoothVz = 0;
      this.moveAmt = 0;
      this.stepPhase = 0;
      this.worldX = 0;
      this.worldZ = 0;

      this.lAnkView  = [-6.0, 2.6,  1.6];
      this.rAnkView  = [ 6.0, 2.6, -1.4];
      this.lFootYaw  = baseYaw;
      this.rFootYaw  = baseYaw;
      const shL = buildShoeEndpoints(this.lAnkView, baseYaw, -1, 0);
      const shR = buildShoeEndpoints(this.rAnkView, baseYaw,  1, 0);
      this.lHeelView = shL.heel; this.lToeView = shL.toe;
      this.rHeelView = shR.heel; this.rToeView = shR.toe;
      this.lLift = 0; this.rLift = 0;

      this.lHand = [-10.6, 29.4, 5.8];
      this.rHand = [ 11.8, 29.0, 5.2];
      this.lElbPole = [-0.90, -0.34, -0.40];
      this.rElbPole = [ 0.90, -0.34, -0.40];

      this.padelYaw = 0.44;
      this.padelPitch = -0.22;
      this.padelRoll = 0.26;

      // Máquina de acciones propia (evita que un ent.swing corto de 0.27s corte el golpe!)
      this.actionKind = 'none';
      this.actionT = 0;
      this.actionDur = 0.42;
      this.actionSide = 1;
      this.prevSwing = 0;

      this.prevVx = 0; this.prevSpd = 0;
      this.brakeT = 0; this.brakeDir = 1;
      this.prevJumpY = 0; this.jumpVy = 0;
      this.landT = 0; this.squash = 0;
      this.smashActive = false; this.smashProgress = 0;
      this.activeStrokeSide = 1;
      this.franHoverAmt = 0;

      this.hemSway = 0; this.hemVel = 0;
      this.headLookYaw = 0;
    }

    triggerAction(kind, side) {
      this.actionKind = kind;
      this.actionT = 0;
      this.actionDur = ACTION_DUR[kind] || 0.42;
      this.actionSide = side >= 0 ? 1 : -1;
      this.activeStrokeSide = this.actionSide;
    }

    update(dt, input, isBack, bld, pal) {
      this.isBack = isBack;
      const cdt = clamp(dt || 0.016, 0.001, 0.06);
      const rawVx = clamp(input.vx || 0, -16, 16);
      const rawVz = clamp(input.vz || 0, -16, 16);

      this.worldX = input.x || 0;
      this.worldZ = input.z || 0;

      const vAlpha = 1 - Math.exp(-20 * cdt);
      this.smoothVx += (rawVx - this.smoothVx) * vAlpha;
      this.smoothVz += (rawVz - this.smoothVz) * vAlpha;
      const spd = Math.hypot(this.smoothVx, this.smoothVz);

      const wantMove = smoothstep((spd - 0.25) / 1.4);
      this.moveAmt += (wantMove - this.moveAmt) * (1 - Math.exp(-16 * cdt));

      // Cadencia ligada a distancia real recorrida (pasos rápidos y claros en pista dura!)
      const rawJump = input.jumpY || 0;
      if (spd > 0.25 && rawJump < 0.08) {
        const cadence = clamp(spd * 0.40, 1.35, 4.1);
        this.stepPhase = (this.stepPhase + cadence * cdt) % 1;
      }

      // Frenada al invertir dirección
      const reversedX = (rawVx * this.prevVx < -9.0 && Math.abs(rawVx - this.prevVx) > 6.0);
      const hardStop  = (this.prevSpd > 6.5 && spd < this.prevSpd * 0.36);
      if ((reversedX || hardStop) && rawJump < 0.06 && this.actionKind === 'none') {
        this.brakeT = 0.14; this.brakeDir = this.prevVx >= 0 ? 1 : -1;
      }
      this.brakeT = Math.max(0, this.brakeT - cdt);
      this.prevVx = rawVx; this.prevSpd = spd;

      // Salto / Remate aéreo
      this.jumpVy = (rawJump - this.prevJumpY) / cdt;
      const inAirNow = (input.pose === 'AERIAL_SMASH' || rawJump > 0.14);
      if (inAirNow && !this.smashActive) {
        this.smashActive = true;
        this.smashProgress = 0;
      }
      if (this.smashActive) {
        this.smashProgress = Math.min(1.0, this.smashProgress + cdt * 1.55);
        if (rawJump <= 0.02 && this.prevJumpY > 0.06) {
          this.smashActive = false;
          this.squash = 1.0;
          this.landT = 0.20;
          if (this.actionKind === 'smash') this.actionKind = 'none';
        }
      } else if (this.prevJumpY > 0.14 && rawJump <= 0.02) {
        this.squash = 1.0; this.landT = 0.18;
      }
      this.prevJumpY = rawJump;
      this.landT = Math.max(0, this.landT - cdt);
      this.squash = Math.max(0, this.squash - cdt * 5.2);

      // Detección instantánea de CUALQUIER golpe nuevo (detecta flanco de subida de ent.swing!)
      const swing = input.swing || 0;
      const swingJustFired = (swing > 0.65 && this.prevSwing < 0.55) || (swing > 0.08 && this.prevSwing <= 0.04);
      this.prevSwing = swing;

      if (swingJustFired) {
        const sSide = (input.strokeSide || 1) >= 0 ? 1 : -1;
        const kind = input.shotKind || (sSide >= 0 ? 'drive' : 'reves');
        this.triggerAction(kind, sSide);
      } else if (input.pose === 'CONTRAPARED' && this.actionKind !== 'contrapared') {
        this.triggerAction('contrapared', (input.strokeSide || 1) >= 0 ? 1 : -1);
      }

      if (this.actionKind !== 'none') {
        this.actionT += cdt;
        if (this.actionT >= this.actionDur) {
          this.actionKind = 'none';
          this.actionT = 0;
        }
      }

      // Fran levitación
      let wantHover = 0;
      if (pal && pal.hover === 'momentary') {
        const pulse = (spd < 0.6 && Math.sin((input.time || 0) * 0.92) > 0.52);
        if (input.isLevitating || (input.charge || 0) > 0.20 || input.finisherReady || rawJump > 0.08 || (input.diveT || 0) > 0 || pulse) {
          wantHover = 1.0;
        }
      }
      this.franHoverAmt += (wantHover - this.franHoverAmt) * Math.min(1, cdt * 5.5);

      // Mezcla de pose (snappy en golpes para no comerse el látigo!)
      const tgt = computeTargetPose(this, input, isBack, bld, (pal && pal.stance) || 'athletic');
      const alpha = 1 - Math.exp(-tgt.blendSpd * cdt);
      const armAlpha = tgt.armSnap ? (1 - Math.exp(-48 * cdt)) : alpha;

      this.hipYaw    = lerpAngle(this.hipYaw,   tgt.hipYaw,   alpha);
      this.chestYaw  = lerpAngle(this.chestYaw, tgt.chestYaw, armAlpha);
      this.lean      = lerp(this.lean,     tgt.lean,     alpha);
      this.roll      = lerp(this.roll,     tgt.roll,     alpha);
      this.pelvisY   = lerp(this.pelvisY,  tgt.pelvisY,  alpha);
      this.hipShiftX = lerp(this.hipShiftX, tgt.hipShiftX, alpha);

      const lYaw = this.hipYaw + (tgt.lFootYawOff || 0);
      const rYaw = this.hipYaw + (tgt.rFootYawOff || 0);
      this.lFootYaw = lerpAngle(this.lFootYaw, lYaw, alpha);
      this.rFootYaw = lerpAngle(this.rFootYaw, rYaw, alpha);

      const aL = rotY3(tgt.lAnkLocal, this.hipYaw);
      const aR = rotY3(tgt.rAnkLocal, this.hipYaw);
      const ankL = [aL[0] + this.hipShiftX, aL[1], aL[2]];
      const ankR = [aR[0] + this.hipShiftX, aR[1], aR[2]];

      const footAlpha = 1 - Math.exp(-26 * cdt);
      lerpV3(this.lAnkView, ankL, footAlpha);
      lerpV3(this.rAnkView, ankR, footAlpha);

      const eL = buildShoeEndpoints(this.lAnkView, this.lFootYaw, -1, tgt.lFootPitch || 0);
      const eR = buildShoeEndpoints(this.rAnkView, this.rFootYaw,  1, tgt.rFootPitch || 0);
      this.lHeelView = eL.heel; this.lToeView = eL.toe;
      this.rHeelView = eR.heel; this.rToeView = eR.toe;
      this.lLift = Math.max(0, this.lAnkView[1] - 2.6);
      this.rLift = Math.max(0, this.rAnkView[1] - 2.6);

      lerpV3(this.lHand, tgt.lHand, armAlpha);
      lerpV3(this.rHand, tgt.rHand, armAlpha);
      lerpV3(this.lElbPole, tgt.lElbPole, armAlpha);
      lerpV3(this.rElbPole, tgt.rElbPole, armAlpha);

      const rkAlpha = tgt.armSnap ? (1 - Math.exp(-52 * cdt)) : (1 - Math.exp(-(tgt.blendSpd * 1.3) * cdt));
      const tremor = ((input.charge || 0) > 0.76 || this.actionKind === 'power') ? Math.sin((input.time || 0) * 46) * 0.05 : 0;
      this.padelYaw   = lerp(this.padelYaw,   tgt.padelYaw,   rkAlpha);
      this.padelPitch = lerp(this.padelPitch, tgt.padelPitch, rkAlpha);
      this.padelRoll  = lerp(this.padelRoll,  tgt.padelRoll + tremor, rkAlpha);

      const hemTarget = clamp(-this.smoothVx * 0.35 + (this.chestYaw - this.hipYaw) * 2.5, -4.2, 4.2);
      this.hemVel  += ((hemTarget - this.hemSway) * 58 - this.hemVel * 9.5) * cdt;
      this.hemSway += this.hemVel * cdt;

      const wantLook = clamp((input.ballRelX || 0) * 0.09, -0.42, 0.42);
      this.headLookYaw = lerp(this.headLookYaw, wantLook, 1 - Math.exp(-10 * cdt));

      return this.solveSkeleton(bld, input.camOrbitYaw || 0, input.camPitch);
    }

    solveSkeleton(bld, camOrbitYaw = 0, camPitch = 0.28) {
      const sh = bld ? bld.sh : 1.0;
      const orbit = (v) => (camOrbitYaw !== 0 ? rotY3(v, camOrbitYaw) : v);

      const lHipBase = rotY3([-4.1 * sh, 0, 0], this.hipYaw);
      const rHipBase = rotY3([ 4.1 * sh, 0, 0], this.hipYaw);

      const dL = Math.hypot(this.lAnkView[0] - (lHipBase[0] + this.hipShiftX), this.lAnkView[2] - lHipBase[2]);
      const dR = Math.hypot(this.rAnkView[0] - (rHipBase[0] + this.hipShiftX), this.rAnkView[2] - rHipBase[2]);
      const maxReach = THIGH_L + SHIN_L - 1.0;
      const maxD = Math.min(maxReach - 1.8, Math.max(dL, dR));
      const safePelvisY = Math.min(this.pelvisY, Math.sqrt(Math.max(90, maxReach * maxReach - maxD * maxD)) + 2.6);

      const lHipV = [lHipBase[0] + this.hipShiftX, safePelvisY, lHipBase[2]];
      const rHipV = [rHipBase[0] + this.hipShiftX, safePelvisY, rHipBase[2]];

      const upperToView = (v) => {
        const p3 = rotY3(rotZ3(rotX3([v[0], v[1] - safePelvisY, v[2]], this.lean), this.roll), this.chestYaw);
        return [p3[0] + this.hipShiftX, p3[1] + safePelvisY, p3[2]];
      };

      const pelvis3 = orbit([this.hipShiftX, safePelvisY, 0]);
      const midYaw  = lerpAngle(this.hipYaw, this.chestYaw, 0.45);
      const wLoc    = rotY3(rotZ3(rotX3([0, 7.2, 0], this.lean * 0.55), this.roll * 0.55), midYaw);
      const waist3  = orbit([wLoc[0] + this.hipShiftX, wLoc[1] + safePelvisY, wLoc[2]]);

      const shY    = safePelvisY + 15.8;
      const shHalf = 8.4 * sh;
      const chest3 = orbit(upperToView([0, shY - 0.6, 0]));
      const lSh3   = orbit(upperToView([-shHalf, shY, 0]));
      const rSh3   = orbit(upperToView([ shHalf, shY, 0]));
      const neck3  = orbit(upperToView([0, shY + 2.3, 0]));
      const head3  = orbit(upperToView([0, shY + 8.8, 0.5]));
      const lHand3 = orbit(upperToView(this.lHand));
      const rHand3 = orbit(upperToView(this.rHand));

      const lHip3  = orbit(lHipV);
      const rHip3  = orbit(rHipV);
      const lAnk3  = orbit(this.lAnkView);
      const rAnk3  = orbit(this.rAnkView);
      const lHeel3 = orbit(this.lHeelView);
      const rHeel3 = orbit(this.rHeelView);
      const lToe3  = orbit(this.lToeView);
      const rToe3  = orbit(this.rToeView);

      const kneeYawL = lerpAngle(this.hipYaw, this.lFootYaw, 0.78) + camOrbitYaw;
      const kneeYawR = lerpAngle(this.hipYaw, this.rFootYaw, 0.78) + camOrbitYaw;
      const lKnee3 = solveIK3D(lHip3, lAnk3, THIGH_L, SHIN_L, rotY3([-0.08, 0.06, 1.0], kneeYawL));
      const rKnee3 = solveIK3D(rHip3, rAnk3, THIGH_L, SHIN_L, rotY3([ 0.08, 0.06, 1.0], kneeYawR));

      const effChestYaw = this.chestYaw + camOrbitYaw;
      const lElb3 = solveIK3D(lSh3, lHand3, UARM_L, FARM_L, rotY3(this.lElbPole, effChestYaw));
      const rElb3 = solveIK3D(rSh3, rHand3, UARM_L, FARM_L, rotY3(this.rElbPole, effChestYaw));

      const torsoCenterZ = (lSh3[2] + rSh3[2] + lHip3[2] + rHip3[2]) * 0.25;
      const padelBehind  = (rHand3[2] > torsoCenterZ + 3.6) && (Math.abs(rHand3[0]) < shHalf * 0.85);

      return {
        hipYaw: this.hipYaw + camOrbitYaw,
        chestYaw: effChestYaw,
        headYaw: effChestYaw + this.headLookYaw,
        shHalf,
        hemSway: this.hemSway,
        torsoCenterZ,
        padelBehind,
        actionKind: this.actionKind,
        actionProg: this.actionKind !== 'none' ? clamp(this.actionT / this.actionDur, 0, 1) : 0,
        padel3D: {
          yaw: this.padelYaw + camOrbitYaw,
          pitch: this.padelPitch,
          roll: this.padelRoll
        },
        pelvis: projPx(pelvis3, camPitch),
        waist:  projPx(waist3, camPitch),
        chest:  projPx(chest3, camPitch),
        lHip: projPx(lHip3, camPitch),   rHip: projPx(rHip3, camPitch),
        lKnee: projPx(lKnee3, camPitch), rKnee: projPx(rKnee3, camPitch),
        lAnk: projPx(lAnk3, camPitch),   rAnk: projPx(rAnk3, camPitch),
        lHeel: projPx(lHeel3, camPitch), rHeel: projPx(rHeel3, camPitch),
        lToe: projPx(lToe3, camPitch),   rToe: projPx(rToe3, camPitch),
        lSh: projPx(lSh3, camPitch),     rSh: projPx(rSh3, camPitch),
        lElb: projPx(lElb3, camPitch),   rElb: projPx(rElb3, camPitch),
        lHand: projPx(lHand3, camPitch), rHand: projPx(rHand3, camPitch),
        neck: projPx(neck3, camPitch),   head: projPx(head3, camPitch),
        lFootLift: this.lLift,           rFootLift: this.rLift,
        lPlanted: this.lLift < 0.5,      rPlanted: this.rLift < 0.5,
        lFootWorld: { x: this.worldX + this.lAnkView[0] / PX_PER_M, z: this.worldZ - this.lAnkView[2] / PX_PER_M },
        rFootWorld: { x: this.worldX + this.rAnkView[0] / PX_PER_M, z: this.worldZ - this.rAnkView[2] / PX_PER_M },
        franHoverAmt: this.franHoverAmt,
        squash: this.squash
      };
    }
  }

  window.Rig3DCore = {
    SW, SH, FOOT_Y, PX_PER_M,
    BiomechanicalRig,
    rotY3, rotX3, rotZ3, solveIK3D, projPx
  };
})(window);
