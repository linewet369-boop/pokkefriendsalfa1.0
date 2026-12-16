// ============================================================================
// BLOQUE 2 — renderer3d.js v54 (RED 3D FLEXIBLE CON FÍSICA + DIFERENCIACIÓN VIDRIO/REJA + CAPAS BG/FG PARA TONGAS VISIBLE + OLA LIMPIA DE BROCK — BASE ANTIGRAVITY)
// - Pivote real del pie trasero en punta (chau saltito)
// - Pose nativa de Contrapared hacia el vidrio trasero
// - Frenadas con peso + estiramiento equilibrado en pelotas exigidas
// - Estadio Miami anclado en 3D + blindex con golpe seco y barrido de luz
// ============================================================================
(function (window) {
  'use strict';

  const C = {
    HW: 10.6, HZ: 16.8, WALL_Z: 18.6, WALL_H: 4.4, NET_H: 1.06,
    GLASS_H: 3.2, STEP_GLASS_H: 2.1, FENCE_H: 3.2,
    STEP_Z1: 14.2, STEP_Z2: 9.8, DOOR_Z: 1.15
  };

  const COMIC_VISUALS = {
    poke: {
      skin: '#ebb18a', skinSh: '#c3845e',
      suit: '#dc2626', suitSh: '#941b1b', suitHi: '#ff6352',
      dark: '#172554', darkSh: '#0c1538',
      plate: '#f8fafc', plateSh: '#cbd5e1',
      accent: '#facc15', kneeCol: '#facc15',
      leftPad: '#facc15', leftPadSh: '#ca8a04',
      rightPad: '#dc2626', rightPadSh: '#991b1b',
      shoe: '#dc2626', shoeAcc: '#f8fafc', belt: '#64748b', glove: '#172554',
      hair: null, cap: null, headband: null, gem: null,
      beard: false, stubble: true, goatee: true, mustache: false,
      bareArms: false, chestPlates: true, eyeCol: '#2563eb'
    },
    cesar: {
      skin: '#e6ae88', skinSh: '#bd835d',
      suit: '#0d9488', suitSh: '#065f59', suitHi: '#2dd4bf',
      dark: '#0f294a', darkSh: '#07162b',
      plate: '#e0f2fe', plateSh: '#94a3b8',
      accent: '#00f3ff', kneeCol: '#e0f2fe',
      leftPad: '#0d9488', leftPadSh: '#065f59',
      rightPad: '#0d9488', rightPadSh: '#065f59',
      shoe: '#0d9488', shoeAcc: '#e0f2fe', belt: '#0f294a', glove: '#0f294a',
      hair: '#3b2316', hairStyle: 'bangs',
      cap: null, headband: null, gem: null, beard: false, stubble: true,
      bareArms: false, chestCore: '#00f3ff', eyeCol: '#0e7490'
    },
    fran: {
      skin: '#22d3ee', skinSh: '#0284c7',
      suit: '#f1f5f9', suitSh: '#94a3b8', suitHi: '#ffffff',
      dark: '#0f172a', darkSh: '#060a14',
      plate: '#2563eb', plateSh: '#1d4ed8',
      accent: '#00f3ff', kneeCol: '#2563eb', claspCol: '#2563eb',
      leftPad: '#f1f5f9', leftPadSh: '#94a3b8',
      rightPad: '#f1f5f9', rightPadSh: '#94a3b8',
      shoe: '#2563eb', shoeAcc: '#f8fafc', belt: '#0f172a', glove: '#0f172a',
      hair: '#0f172a', hairStyle: 'spiky', cap: null, headband: '#f8fafc', gem: '#ef4444', gemGold: '#facc15',
      beard: false, stubble: false, bareArms: false, blueSkin: true, eyeCol: '#0f172a'
    },
    randy: {
      skin: '#dfa47d', skinSh: '#b87c56',
      suit: '#4d5e3a', suitSh: '#2f3c22', suitHi: '#748c59',
      dark: '#1f2937', darkSh: '#111827',
      plate: '#f97316', plateSh: '#c2410c',
      accent: '#f97316', packCore: '#2ed573', hoodCol: '#556b3d', claspCol: '#f97316', kneeCol: '#1f2937',
      leftPad: '#4d5e3a', leftPadSh: '#2f3c22',
      rightPad: '#4d5e3a', rightPadSh: '#2f3c22',
      shoe: '#36412b', shoeAcc: '#f97316', belt: '#1f2937', glove: '#1f2937',
      hair: '#291c16', hairStyle: 'peeking', cap: '#1e293b', backCap: true, capStrap: '#d97706',
      headband: null, gem: null, beard: false, goatee: true, stubble: true, mustache: true,
      bareArms: false, eyeCol: '#15803d'
    },
    brock: {
      skin: '#dfa17b', skinSh: '#b47853',
      suit: '#78552b', suitSh: '#4a3216', suitHi: '#d6c8ad',
      dark: '#4d6342', darkSh: '#2f3d28',
      plate: '#d6c8ad', plateSh: '#a89a7e',
      accent: '#f97316', chestTri: '#f97316', pouchCol: '#78350f', kneeCol: '#5c3415',
      leftPad: '#4d6342', leftPadSh: '#2f3d28',
      rightPad: '#4d6342', rightPadSh: '#2f3d28',
      shoe: '#5c3415', shoeAcc: '#f97316', belt: '#5c3415', glove: '#292524',
      hair: '#3e2414', hairStyle: 'wavy', cap: null, headband: null, gem: null,
      beard: true, fullBeard: true, mustache: true, earring: '#e2e8f0', bareArms: false, eyeCol: '#78350f'
    },
    tongas: {
      skin: '#e2a57c', skinSh: '#b67a54',
      suit: '#151b2b', suitSh: '#090c14', suitHi: '#334155',
      dark: '#0b0f19', darkSh: '#05070e',
      plate: '#f8fafc', plateSh: '#94a3b8',
      accent: '#f8fafc', leftPad: null, leftPadSh: null, rightPad: null, rightPadSh: null,
      shoe: '#18181f', shoeAcc: '#f43f5e', belt: '#0b0f19', glove: '#18181f',
      hair: '#291a12', hairStyle: 'rival', cap: null, headband: null, gem: null,
      beard: false, stubble: false, bareArms: true, whiteHarness: true, eyeCol: '#dc2626'
    }
  };

  function resolveVisual(ent) {
    const cid = (ent && ent.id) ? ent.id : (ent && /tongas/i.test(ent.name || '') ? 'tongas' : null);
    const merged = { ...(ent && ent.visual ? ent.visual : {}), ...(cid && COMIC_VISUALS[cid] ? COMIC_VISUALS[cid] : {}) };
    if (!merged.skinSh) merged.skinSh = '#b88260';
    if (!merged.suitSh) merged.suitSh = merged.dark || '#0f172a';
    if (!merged.darkSh) merged.darkSh = '#090b10';
    if (!merged.shoe) merged.shoe = merged.suit || '#1e293b';
    if (!merged.shoeAcc) merged.shoeAcc = merged.accent || '#38bdf8';
    if (!merged.belt) merged.belt = merged.dark || '#0f172a';
    if (!merged.glove) merged.glove = merged.dark || '#1e293b';
    return merged;
  }

  const CHAR_STYLES = {
    poke: {
      bodyH: 1.00, bodyW: 1.00, limbW: 1.00, twoHandBH: true, swingStyle: 'agile',
      idleSquat: 0.74, idleLean: 0.24, stanceW: 0.27,
      idleBounceAmp: 0.044, idleBounceFreq: 6.0, idleSway: 0.018, idleFloat: 0,
      idleHipYaw: 0.0, idleChestYaw: 0.0,
      idleRHand: { x: 0.34, y: 0.24, z: -0.22 },
      idleLHand: { x: -0.24, y: 0.26, z: -0.30 },
      idlePadDir: { x: 0.28, y: 0.86, z: -0.42 },
      runLeanBonus: 0.08, runStrideScale: 1.08, runBobScale: 1.05
    },
    cesar: {
      bodyH: 1.03, bodyW: 1.12, limbW: 1.10, twoHandBH: true, swingStyle: 'fighter',
      idleSquat: 0.72, idleLean: 0.16, stanceW: 0.34,
      idleBounceAmp: 0.026, idleBounceFreq: 4.8, idleSway: 0.008, idleFloat: 0,
      idleHipYaw: -0.18, idleChestYaw: -0.22,
      idleRHand: { x: 0.34, y: 0.24, z: -0.26 },
      idleLHand: { x: -0.28, y: 0.34, z: -0.44 },
      idlePadDir: { x: 0.22, y: 0.78, z: -0.58 },
      runLeanBonus: 0.06, runStrideScale: 1.02, runBobScale: 0.72
    },
    fran: {
      bodyH: 1.13, bodyW: 0.94, limbW: 0.94, twoHandBH: false, swingStyle: 'psychic',
      idleSquat: 0.84, idleLean: 0.05, stanceW: 0.18,
      idleBounceAmp: 0.012, idleBounceFreq: 2.5, idleSway: 0.01, idleFloat: 0.09,
      idleHipYaw: 0.10, idleChestYaw: 0.14,
      idleRHand: { x: 0.20, y: 0.22, z: -0.32 },
      idleLHand: { x: -0.26, y: 0.44, z: -0.38 },
      idlePadDir: { x: -0.06, y: 0.96, z: -0.24 },
      runLeanBonus: -0.06, runStrideScale: 0.88, runBobScale: 0.28
    },
    randy: {
      bodyH: 0.89, bodyW: 0.95, limbW: 0.95, twoHandBH: false, swingStyle: 'whip',
      idleSquat: 0.77, idleLean: 0.20, stanceW: 0.25,
      idleBounceAmp: 0.036, idleBounceFreq: 5.2, idleSway: 0.06, idleFloat: 0,
      idleHipYaw: -0.08, idleChestYaw: -0.06,
      idleRHand: { x: 0.30, y: 0.12, z: -0.24 },
      idleLHand: { x: -0.22, y: 0.24, z: -0.34 },
      idlePadDir: { x: 0.36, y: 0.48, z: -0.80 },
      runLeanBonus: 0.07, runStrideScale: 1.14, runBobScale: 1.02
    },
    brock: {
      bodyH: 1.01, bodyW: 1.08, limbW: 1.06, twoHandBH: true, swingStyle: 'wall',
      idleSquat: 0.76, idleLean: 0.18, stanceW: 0.31,
      idleBounceAmp: 0.022, idleBounceFreq: 5.0, idleSway: 0.015, idleFloat: 0,
      idleHipYaw: 0.0, idleChestYaw: 0.0, idleDrum: false,
      idleRHand: { x: 0.22, y: 0.22, z: -0.36 },
      idleLHand: { x: -0.22, y: 0.22, z: -0.36 },
      idlePadDir: { x: -0.06, y: 0.80, z: -0.58 },
      runLeanBonus: 0.05, runStrideScale: 0.98, runBobScale: 0.82
    },
    tongas: {
      bodyH: 1.05, bodyW: 1.04, limbW: 1.04, twoHandBH: false, swingStyle: 'boss',
      idleSquat: 0.83, idleLean: 0.08, stanceW: 0.23,
      idleBounceAmp: 0.018, idleBounceFreq: 3.2, idleSway: 0.025, idleFloat: 0,
      idleHipYaw: 0.26, idleChestYaw: 0.22,
      idleRHand: { x: 0.28, y: 0.20, z: -0.30 },
      idleLHand: { x: -0.22, y: 0.05, z: -0.02 },
      idlePadDir: { x: 0.28, y: 0.72, z: -0.64 },
      runLeanBonus: 0.04, runStrideScale: 1.02, runBobScale: 0.85
    }
  };

  class Camera3D {
    constructor() {
      this.x = 0; this.y = 7.4; this.z = 27.2;
      this.pitch = 0.345; this.yaw = 0; this.roll = 0;
      this.fovScale = 1.05; this.shakeX = 0; this.shakeY = 0;
      this.stabilizeBroadcast = true;
      this.cinematicMode = false;
      this._impactZoom = 0;
      this._impactZoomTarget = 0;
      this._impactZoomT = 0;
      this._lastZoomMs = performance.now();
    }

    pulseZoom(amount = 0.085, dur = 0.28) {
      this._impactZoomTarget = Math.max(this._impactZoomTarget, amount);
      this._impactZoomT = Math.max(this._impactZoomT, dur);
    }

    _stepZoom() {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - this._lastZoomMs) / 1000));
      this._lastZoomMs = now;
      if (this._impactZoomT > 0) {
        this._impactZoomT = Math.max(0, this._impactZoomT - dt);
        this._impactZoom += (this._impactZoomTarget - this._impactZoom) * Math.min(1, dt * 22);
        if (this._impactZoomT <= 0) this._impactZoomTarget = 0;
      } else if (Math.abs(this._impactZoom) > 0.0005) {
        this._impactZoom += (0 - this._impactZoom) * Math.min(1, dt * 8.5);
      } else {
        this._impactZoom = 0;
      }
      return this.fovScale * (1 + this._impactZoom);
    }

    lookAt(camX, camY, camZ, targetX, targetY, targetZ, fov = 1.18, dt = 0.016, rate = 11) {
      this.cinematicMode = true;
      const a = Math.min(1, dt * rate);
      this.x += (camX - this.x) * a;
      this.y += (camY - this.y) * a;
      this.z += (camZ - this.z) * a;
      this.fovScale += (fov - this.fovScale) * a;
      // Apunta matemáticamente AL CENTRO EXACTO del personaje (NUNCA se pierde ni mira a la pared!)
      const dx = targetX - this.x;
      const dz = this.z - targetZ;
      const wantYaw = Math.atan2(-dx, dz);
      const horiz = Math.max(0.5, Math.hypot(dx, dz));
      const wantPitch = Math.atan2(this.y - targetY, horiz);
      this.yaw = lerpAngle(this.yaw, wantYaw, Math.min(1, dt * (rate + 5)));
      this.pitch += (wantPitch - this.pitch) * Math.min(1, dt * (rate + 5));
      this.roll += (0 - this.roll) * Math.min(1, dt * 12);
    }

    _effectiveCam() {
      if (!this.stabilizeBroadcast || this.cinematicMode) {
        return { x: this.x, y: this.y, z: this.z, pitch: this.pitch, yaw: this.yaw, roll: this.roll };
      }
      // Transición continua (NUNCA salta bruscamente al acercar la cámara en Ultis o cinemáticas!)
      const zFactor = Math.max(0, Math.min(1, (this.z - 18.0) / 5.5));
      const yFactor = Math.max(0, Math.min(1, 1 - (Math.abs(this.yaw) - 0.01) / 0.14));
      const b = zFactor * yFactor;
      const bx = Math.max(-2.2, Math.min(2.2, this.x * 0.26));
      const by = 7.45 + (this.y - 7.45) * 0.38;
      const bz = 27.2 + (this.z - 27.2) * 0.45;
      const bp = 0.345 + (this.pitch - 0.345) * 0.38;
      return {
        x: this.x + (bx - this.x) * b,
        y: this.y + (by - this.y) * b,
        z: this.z + (bz - this.z) * b,
        pitch: this.pitch + (bp - this.pitch) * b,
        yaw: this.yaw * (1 - b * 0.85),
        roll: this.roll * (1 - b * 0.70)
      };
    }

    project(wx, wy, wz, W, H) {
      const c = this._effectiveCam();
      let dx = wx - c.x, dy = wy - c.y, dz = c.z - wz;
      if (c.yaw !== 0) {
        const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw);
        const ndx = dx * cy + dz * sy, ndz = -dx * sy + dz * cy;
        dx = ndx; dz = ndz;
      }
      if (c.roll !== 0) {
        const cr = Math.cos(c.roll), sr = Math.sin(c.roll);
        const ndx = dx * cr - dy * sr, ndy = dx * sr + dy * cr;
        dx = ndx; dy = ndy;
      }
      const cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
      const ry = dy * cp + dz * sp, rz = -dy * sp + dz * cp;
      if (rz <= 0.8) return null;
      const focal = Math.min(W * 0.94, H * 1.38) * this._stepZoom();
      const shF = H / 720;
      return {
        x: W * 0.5 + (dx / rz) * focal + this.shakeX * shF,
        y: H * 0.5 - (ry / rz) * focal + this.shakeY * shF,
        scale: focal / rz, depth: rz
      };
    }
  }

  function solveIK3D(a, b, L1, L2, pole) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz);
    if (d < 0.0001) return { x: a.x, y: a.y - L1, z: a.z };
    const cd = Math.max(Math.abs(L1 - L2) + 0.006, Math.min(L1 + L2 - 0.006, d));
    const ux = dx / d, uy = dy / d, uz = dz / d;
    const along = (L1 * L1 - L2 * L2 + cd * cd) / (2 * cd);
    const perp = Math.sqrt(Math.max(0, L1 * L1 - along * along));
    const dot = pole.x * ux + pole.y * uy + pole.z * uz;
    let px = pole.x - dot * ux, py = pole.y - dot * uy, pz = pole.z - dot * uz;
    const plen = Math.hypot(px, py, pz) || 1;
    px /= plen; py /= plen; pz /= plen;
    return { x: a.x + ux * along + px * perp, y: a.y + uy * along + py * perp, z: a.z + uz * along + pz * perp };
  }

  function lerpAngle(cur, target, t) {
    return cur + (((target - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, t);
  }
  function lerpV3(a, b, t) {
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
  }
  function clamp(v, mn, mx) { return Math.max(mn, Math.min(mx, v)); }

  function traceMuscleSegment(ctx, p1, r1, p2, r2, bulgeRatio, peakU, pad) {
    const dx = p2.x - p1.x, dy = p2.y - p1.y, len = Math.hypot(dx, dy);
    if (len < 0.6) {
      const rr = Math.max(r1, r2) + pad;
      ctx.beginPath(); ctx.arc(p1.x, p1.y, rr, 0, Math.PI * 2);
      return;
    }
    const ang = Math.atan2(dy, dx);
    const midR = (r1 + r2) * 0.5 * (1 + bulgeRatio) + pad;
    const a1 = r1 + pad, a2 = r2 + pad;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const nx = -sa, ny = ca;

    const px = p1.x + dx * peakU, py = p1.y + dy * peakU;
    ctx.beginPath();
    ctx.arc(p1.x, p1.y, a1, ang + Math.PI * 0.5, ang + Math.PI * 1.5);
    ctx.quadraticCurveTo(px - nx * midR, py - ny * midR, p2.x - nx * a2, p2.y - ny * a2);
    ctx.arc(p2.x, p2.y, a2, ang - Math.PI * 0.5, ang + Math.PI * 0.5);
    ctx.quadraticCurveTo(px + nx * midR, py + ny * midR, p1.x + nx * a1, p1.y + ny * a1);
    ctx.closePath();
  }

  function fillShadedSegment(ctx, p1, r1, p2, r2, bulgeRatio, peakU, fill, shadow, hi, extra = {}) {
    const dx = p2.x - p1.x, dy = p2.y - p1.y, len = Math.hypot(dx, dy);
    traceMuscleSegment(ctx, p1, r1, p2, r2, bulgeRatio, peakU, 0);
    ctx.fillStyle = fill;
    ctx.fill();

    if (len < 1.2) return;
    const ang = Math.atan2(dy, dx);
    const midR = (r1 + r2) * 0.5 * (1 + bulgeRatio);

    ctx.save();
    traceMuscleSegment(ctx, p1, r1, p2, r2, bulgeRatio, peakU, 0);
    ctx.clip();
    ctx.translate(p1.x, p1.y);
    ctx.rotate(ang);

    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.beginPath();
      ctx.moveTo(-r1 * 1.1, midR * 0.14);
      ctx.quadraticCurveTo(len * peakU, midR * 0.24, len + r2 * 1.1, r2 * 0.08);
      ctx.lineTo(len + r2 * 1.1, midR * 1.6);
      ctx.lineTo(-r1 * 1.1, midR * 1.6);
      ctx.closePath();
      ctx.fill();
    }

    if (hi) {
      // Brillo Cel-Shaded limpio + luz de rebote del césped del estadio en la cara inferior!
      ctx.fillStyle = hi;
      ctx.globalAlpha = 0.56;
      ctx.beginPath();
      ctx.moveTo(-r1 * 0.45, -r1 * 0.94);
      ctx.quadraticCurveTo(len * peakU, -midR * 0.96, len + r2 * 0.35, -r2 * 0.90);
      ctx.lineTo(len + r2 * 0.35, -r2 * 0.38);
      ctx.quadraticCurveTo(len * peakU, -midR * 0.44, -r1 * 0.45, -r1 * 0.38);
      ctx.closePath();
      ctx.fill();
      // Rim-light celeste superior de los reflectores
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = Math.max(0.85, midR * 0.16);
      ctx.globalAlpha = 0.54;
      ctx.beginPath();
      ctx.moveTo(-r1 * 0.2, -r1 * 0.88);
      ctx.quadraticCurveTo(len * peakU, -midR * 0.90, len + r2 * 0.2, -r2 * 0.84);
      ctx.stroke();
      // Luz de rebote sutil del piso de la cancha (ancla visual real para los 6 personajes!)
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.36)';
      ctx.lineWidth = Math.max(0.8, midR * 0.14);
      ctx.globalAlpha = 0.70;
      ctx.beginPath();
      ctx.moveTo(0, r1 * 0.78);
      ctx.quadraticCurveTo(len * peakU, midR * 0.84, len, r2 * 0.74);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    if (extra.stripeCol) {
      ctx.fillStyle = extra.stripeCol;
      ctx.fillRect(len * 0.06, -midR * 0.24, len * 0.84, Math.max(1.3, midR * 0.32));
    }
    if (extra.bandCol) {
      const b0 = len * (extra.bandStart ?? 0.68), b1 = len * (extra.bandEnd ?? 0.96);
      ctx.fillStyle = extra.bandCol;
      ctx.fillRect(b0, -midR * 1.3, Math.max(2, b1 - b0), midR * 2.6);
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.fillRect(b0, midR * 0.16, Math.max(2, b1 - b0), midR * 1.2);
    }
    ctx.restore();
  }

  function drawContinuousLimb(ctx, pA, rA, pB, rB, pC, rC, cfgA, cfgB, olW, jointDetail = null) {
    const ink = '#0d1424';
    ctx.fillStyle = ink;
    traceMuscleSegment(ctx, pA, rA, pB, rB, cfgA.bulge ?? 0.18, cfgA.peakU ?? 0.44, olW); ctx.fill();
    traceMuscleSegment(ctx, pB, rB, pC, rC, cfgB.bulge ?? 0.18, cfgB.peakU ?? 0.38, olW); ctx.fill();
    ctx.beginPath(); ctx.arc(pB.x, pB.y, rB + olW, 0, Math.PI * 2); ctx.fill();

    const upperFurther = ((pA.depth + pB.depth) * 0.5) >= ((pB.depth + pC.depth) * 0.5);
    const drawUpper = () => fillShadedSegment(ctx, pA, rA, pB, rB, cfgA.bulge ?? 0.18, cfgA.peakU ?? 0.44, cfgA.fill, cfgA.shadow, cfgA.hi, cfgA);
    const drawLower = () => fillShadedSegment(ctx, pB, rB, pC, rC, cfgB.bulge ?? 0.18, cfgB.peakU ?? 0.38, cfgB.fill, cfgB.shadow, cfgB.hi, cfgB);

    if (upperFurther) {
      drawUpper();
      ctx.save(); ctx.fillStyle = 'rgba(9, 11, 16, 0.20)'; ctx.beginPath(); ctx.arc(pB.x, pB.y, rB * 0.92, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      drawLower();
    } else {
      drawLower();
      ctx.save(); ctx.fillStyle = 'rgba(9, 11, 16, 0.20)'; ctx.beginPath(); ctx.arc(pB.x, pB.y, rB * 0.92, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      drawUpper();
    }

    if (jointDetail) jointDetail(pB, rB);
  }

  function drawSneaker3D(ctx, ankleP, toeP, scale, v, olW = 1.4, pivoting = false) {
    const dx = toeP.x - ankleP.x, dy = toeP.y - ankleP.y;
    const len = Math.max(scale * 0.14, Math.hypot(dx, dy));
    const ang = Math.atan2(dy, dx);
    const heelR = Math.max(2.8, scale * 0.070);
    const toeR = Math.max(2.3, scale * 0.058);
    const soleH = Math.max(2.0, scale * 0.040);

    ctx.save();
    ctx.translate(ankleP.x, ankleP.y);
    ctx.rotate(ang);

    const shoePath = (pad) => {
      ctx.beginPath();
      ctx.arc(-heelR * 0.15, 0, heelR + pad, Math.PI * 0.52, Math.PI * 1.56);
      ctx.quadraticCurveTo(len * 0.42, -(heelR * 1.08 + pad), len + toeR * 0.25, -(toeR * 0.52 + pad));
      ctx.quadraticCurveTo(len + toeR * 1.0 + pad, 0, len + toeR * 0.25, toeR * 0.78 + pad);
      ctx.lineTo(-heelR * 0.22, heelR * 0.80 + pad);
      ctx.closePath();
    };

    shoePath(olW); ctx.fillStyle = '#090b10'; ctx.fill();
    shoePath(0); ctx.fillStyle = v.shoe; ctx.fill();

    ctx.save();
    shoePath(0); ctx.clip();
    ctx.fillStyle = v.dark;
    ctx.fillRect(-heelR * 1.4, -heelR * 1.3, len * 0.34 + heelR, heelR * 2.6);

    ctx.fillStyle = v.shoeAcc;
    ctx.beginPath();
    ctx.moveTo(len * 0.18, -heelR * 0.85);
    ctx.lineTo(len * 0.60, -toeR * 0.55);
    ctx.lineTo(len * 0.44, toeR * 0.36);
    ctx.lineTo(len * 0.05, heelR * 0.22);
    ctx.closePath();
    ctx.fill();

    // Suela blanca EVA (al pivotar en punta, destaca limpia contra el césped azul)
    ctx.fillStyle = pivoting ? '#ffffff' : '#f1f5f9';
    ctx.fillRect(-heelR * 1.4, heelR * 0.28, len + heelR * 2.8, soleH + heelR * 0.72);

    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(len * 0.72, -toeR * 0.25, len * 0.24, toeR * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  function drawTaperedRibbon(ctx, pts, col, maxW, alphaScale = 0.85) {
    if (!pts || pts.length < 2) return;
    const left = [], right = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      let tx = next.x - prev.x, ty = next.y - prev.y;
      const l = Math.hypot(tx, ty) || 1;
      tx /= l; ty /= l;
      const nx = -ty, ny = tx;
      const t = i / (pts.length - 1);
      const hw = Math.max(0.8, Math.pow(t, 1.25) * maxW * (p.wMult || 1));
      left.push({ x: p.x + nx * hw, y: p.y + ny * hw });
      right.push({ x: p.x - nx * hw, y: p.y - ny * hw });
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.beginPath();
    ctx.moveTo(left[0].x, left[0].y);
    for (let i = 1; i < left.length; i++) ctx.lineTo(left[i].x, left[i].y);
    for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
    ctx.closePath();

    // Capa 1: halo luminoso suave exterior
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.28 * alphaScale;
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(2.5, maxW * 0.55);
    ctx.globalAlpha = 0.24 * alphaScale;
    ctx.stroke();

    // Capa 2: núcleo energético saturado
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.64 * alphaScale;
    ctx.fill();

    const startIdx = Math.floor(pts.length * 0.20);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.2, maxW * 0.34);
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.88 * alphaScale;
    ctx.beginPath();
    ctx.moveTo(pts[startIdx].x, pts[startIdx].y);
    for (let i = startIdx + 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
    ctx.restore();
  }

  function drawStar4(ctx, cx, cy, r, col) {
    ctx.fillStyle = col; ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * i) / 4, rad = i % 2 === 0 ? r : r * 0.32;
      if (i === 0) ctx.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
      else ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    }
    ctx.closePath(); ctx.fill();
  }

  function drawLeaf(ctx, cx, cy, len, ang, fill, vein = '#bbf7d0') {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
    ctx.fillStyle = fill; ctx.strokeStyle = '#064e3b'; ctx.lineWidth = 1.0;
    ctx.beginPath(); ctx.moveTo(-len, 0); ctx.quadraticCurveTo(0, -len * 0.62, len, 0); ctx.quadraticCurveTo(0, len * 0.62, -len, 0);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = vein; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(-len * 0.7, 0); ctx.lineTo(len * 0.7, 0); ctx.stroke(); ctx.restore();
  }

  function drawPortraitInCtx(c, ox, oy, W, H, heroOrTongas, isCutIn = false, mood = 'normal') {
    const v = resolveVisual(heroOrTongas), isSaiyan = mood === 'saiyan', isDefeated = mood === 'defeated';
    const col = isSaiyan ? '#ffea00' : (isDefeated ? '#64748b' : (heroOrTongas.color || '#00f3ff'));

    c.save(); c.translate(ox, oy); c.beginPath(); c.rect(0, 0, W, H); c.clip();
    const bg = c.createRadialGradient(W * 0.5, H * 0.4, 8, W * 0.5, H * 0.5, W * 0.78);
    bg.addColorStop(0, col); bg.addColorStop(1, '#090418');
    c.fillStyle = bg; c.fillRect(0, 0, W, H);

    c.strokeStyle = isDefeated ? 'rgba(220,248,255,0.42)' : (isSaiyan ? 'rgba(255,245,160,0.42)' : 'rgba(255,255,255,0.22)');
    c.lineWidth = isCutIn ? 2.5 : 1.4;
    const rays = isDefeated ? 10 : 14;
    for (let i = 0; i < rays; i++) {
      const a = (Math.PI * 2 * i) / rays + (isDefeated ? 0.2 : 0);
      c.beginPath();
      c.moveTo(W * 0.5 + (isDefeated ? 0 : Math.cos(a) * 16), H * 0.45 + (isDefeated ? 0 : Math.sin(a) * 16));
      c.lineTo(W * 0.5 + Math.cos(a) * W, H * 0.45 + Math.sin(a) * H); c.stroke();
    }

    const sc = W / 112;
    c.translate(W * 0.5, H * (isCutIn ? 0.94 : 0.92)); c.scale(sc, sc);
    c.fillStyle = '#090b10'; c.beginPath(); c.roundRect(-42, -32, 84, 42, 16); c.fill();
    c.fillStyle = v.bareArms ? v.skin : v.suit; c.beginPath(); c.roundRect(-38, -28, 76, 36, 13); c.fill();
    if (v.bareArms) {
      c.fillStyle = v.suit; c.fillRect(-24, -28, 48, 36);
      c.fillStyle = '#f8fafc'; c.fillRect(-22, -28, 6, 36); c.fillRect(16, -28, 6, 36);
    } else if (v.chestPlates) {
      // Poké: cuello blanco anatómico + placas pectorales rojas/blancas + tirantes navales
      c.fillStyle = '#f8fafc'; c.beginPath(); c.roundRect(-24, -31, 48, 12, 6); c.fill();
      c.fillStyle = v.dark; c.fillRect(-15, -28, 30, 26);
      c.fillStyle = v.suit; c.fillRect(-25, -24, 22, 16); c.fillRect(3, -24, 22, 16);
      c.fillStyle = '#f8fafc'; c.fillRect(-26, -11, 52, 3.5);
    } else if (v.hoodCol) {
      // Randy: cuello alto verde oliva + broches naranja pectorales
      c.fillStyle = v.hoodCol; c.beginPath(); c.roundRect(-24, -33, 48, 16, 8); c.fill();
      c.fillStyle = v.dark; c.fillRect(-16, -24, 32, 24);
      c.fillStyle = v.claspCol || '#f97316'; c.fillRect(-22, -22, 7, 13); c.fillRect(15, -22, 7, 13);
    } else if (v.chestTri) {
      // Broock: chaleco crema/marrón + triángulo naranja invertido en el pecho
      c.fillStyle = v.suitHi; c.fillRect(-28, -28, 56, 26);
      c.fillStyle = v.suit; c.fillRect(-20, -28, 40, 30);
      c.fillStyle = v.chestTri;
      c.beginPath(); c.moveTo(-10, -21); c.lineTo(10, -21); c.lineTo(0, -6); c.closePath(); c.fill();
      c.strokeStyle = '#090b10'; c.lineWidth = 1.6; c.stroke();
    } else {
      c.fillStyle = v.dark; c.fillRect(-16, -28, 32, 24);
      c.fillStyle = v.claspCol || v.accent; c.fillRect(-24, -22, 7, 13); c.fillRect(17, -22, 7, 13);
    }
    if (v.chestCore) {
      // César: reactor cian hexagonal en el pecho
      c.fillStyle = '#090b10'; c.beginPath(); c.arc(0, -16, 8.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = v.chestCore; c.beginPath(); c.arc(0, -16, 6.2, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(-1.8, -17.8, 2.2, 0, Math.PI * 2); c.fill();
    }
    if (v.rightPad) {
      c.fillStyle = '#090b10'; c.beginPath(); c.ellipse(-34, -20, 14.5, 10.5, -0.32, 0, Math.PI * 2); c.fill();
      c.fillStyle = v.rightPad; c.beginPath(); c.ellipse(-34, -20, 11.8, 8.2, -0.32, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.34)'; c.beginPath(); c.ellipse(-36, -23, 5.5, 2.5, -0.32, 0, Math.PI * 2); c.fill();
    }
    if (v.leftPad) {
      c.fillStyle = '#090b10'; c.beginPath(); c.ellipse(34, -20, 14.5, 10.5, 0.32, 0, Math.PI * 2); c.fill();
      c.fillStyle = v.leftPad; c.beginPath(); c.ellipse(34, -20, 11.8, 8.2, 0.32, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.34)'; c.beginPath(); c.ellipse(32, -23, 5.5, 2.5, 0.32, 0, Math.PI * 2); c.fill();
    }

    c.fillStyle = v.skin; c.fillRect(-10, -40, 20, 16);
    c.fillStyle = 'rgba(0,0,0,0.20)'; c.fillRect(-10, -34, 20, 6);

    c.fillStyle = '#090b10';
    c.beginPath();
    c.arc(0, -68, 24, Math.PI, 0);
    c.lineTo(24.5, -52); c.quadraticCurveTo(21, -37, 0, -32);
    c.quadraticCurveTo(-21, -37, -24.5, -52);
    c.closePath(); c.fill();
    c.fillStyle = v.skin;
    c.beginPath();
    c.arc(0, -68, 21.5, Math.PI, 0);
    c.lineTo(22, -52); c.quadraticCurveTo(18.5, -39, 0, -35);
    c.quadraticCurveTo(-18.5, -39, -22, -52);
    c.closePath(); c.fill();
    c.fillStyle = v.skin; c.fillRect(-25, -62, 4.5, 11); c.fillRect(20.5, -62, 4.5, 11);
    if (v.earring) {
      c.strokeStyle = v.earring; c.lineWidth = 2.0;
      c.beginPath(); c.arc(24, -49, 4.2, 0, Math.PI * 2); c.stroke();
    }
    if (!v.hair && !v.cap) {
      // Poké: brillo limpio en cráneo rapado
      c.fillStyle = 'rgba(255,248,238,0.45)';
      c.beginPath(); c.ellipse(-7, -76, 8, 4.5, -0.35, 0, Math.PI * 2); c.fill();
    }

    if (v.hair) {
      c.fillStyle = isSaiyan ? '#ffe600' : v.hair; c.beginPath();
      if (isSaiyan) {
        c.moveTo(-29, -62); c.lineTo(-32, -88); c.lineTo(-16, -80); c.lineTo(-12, -102); c.lineTo(-2, -84); c.lineTo(6, -104); c.lineTo(15, -82); c.lineTo(31, -90); c.lineTo(28, -62); c.lineTo(18, -72); c.lineTo(0, -70); c.lineTo(-18, -72);
      } else if (v.hairStyle === 'bangs') {
        // César: mechones desordenados cayendo sobre la frente
        c.moveTo(-26, -60); c.lineTo(-24, -84); c.lineTo(-9, -90); c.lineTo(9, -89); c.lineTo(24, -83); c.lineTo(26, -60);
        c.lineTo(18, -69); c.lineTo(13, -57); c.lineTo(5, -67); c.lineTo(-2, -56); c.lineTo(-10, -68); c.lineTo(-17, -58);
      } else if (v.hairStyle === 'wavy') {
        // Broock: volumen ondulado tupido
        c.arc(-16, -75, 11, 0, Math.PI * 2); c.arc(-5, -83, 12, 0, Math.PI * 2); c.arc(7, -83, 12, 0, Math.PI * 2); c.arc(17, -75, 11, 0, Math.PI * 2);
      } else if (v.hairStyle === 'spiky') {
        // Fran: mechones puntiagudos oscuros sobre vincha
        c.moveTo(-26, -64); c.lineTo(-28, -86); c.lineTo(-14, -80); c.lineTo(-6, -98); c.lineTo(2, -82); c.lineTo(11, -97); c.lineTo(18, -81); c.lineTo(28, -85); c.lineTo(25, -64);
      } else {
        c.moveTo(-27, -64); c.lineTo(-23, -84); c.lineTo(-8, -89); c.lineTo(8, -88); c.lineTo(24, -83); c.lineTo(27, -62); c.lineTo(19, -70); c.lineTo(10, -64); c.lineTo(0, -72); c.lineTo(-10, -65); c.lineTo(-19, -70);
      }
      c.closePath(); c.fill();
    }
    if (v.cap) {
      // Randy: gorra hacia atrás con correa marrón y hebilla dorada al frente
      c.fillStyle = '#090b10'; c.beginPath(); c.arc(0, -74, 24, Math.PI, 0); c.fill();
      c.fillStyle = v.cap; c.beginPath(); c.arc(0, -74, 21, Math.PI, 0); c.fill();
      c.fillStyle = v.capStrap || '#d97706'; c.fillRect(-13, -78, 26, 5);
      c.fillStyle = '#facc15'; c.fillRect(-3, -78, 6, 5);
    }
    if (v.headband) {
      c.fillStyle = '#090b10'; c.fillRect(-24, -75, 48, 10);
      c.fillStyle = v.headband; c.fillRect(-23, -74, 46, 8);
      if (v.gemGold) { c.fillStyle = v.gemGold; c.beginPath(); c.ellipse(0, -70, 6.2, 7.6, 0, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = v.gem; c.beginPath(); c.ellipse(0, -70, 4.6, 6.0, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(-1.4, -72, 1.5, 0, Math.PI * 2); c.fill();
    }

    c.fillStyle = isSaiyan ? '#ffe600' : (v.hair || '#090b10');
    c.beginPath(); c.moveTo(-17, -62); c.lineTo(-4, -64); c.lineTo(-4, -61); c.lineTo(-17, -60); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(17, -62); c.lineTo(4, -64); c.lineTo(4, -61); c.lineTo(17, -60); c.closePath(); c.fill();

    if (isDefeated) {
      c.strokeStyle = '#090b10'; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(-15, -56); c.lineTo(-5, -56); c.moveTo(5, -56); c.lineTo(15, -56); c.stroke();
      c.fillStyle = '#fef3c7'; c.fillRect(7, -51, 9, 4);
      c.fillStyle = '#38bdf8'; c.beginPath(); c.arc(17, -64, 3.2, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#7f1d1d'; c.lineWidth = 2; c.beginPath(); c.moveTo(-6, -42); c.quadraticCurveTo(2, -41, 8, -45); c.stroke();
    } else {
      // Ojos estilo anime detallados (esclerótica, iris coloreado, pupila y brillo doble)
      const irisCol = isSaiyan ? '#00f3ff' : (v.eyeCol || '#1e293b');
      [-10, 10].forEach(ex => {
        c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(ex, -56, 5.2, 3.8, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = irisCol; c.beginPath(); c.arc(ex, -56, 2.9, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#090b10'; c.beginPath(); c.arc(ex, -56, 1.5, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(ex - 1.2, -57.2, 1.1, 0, Math.PI * 2); c.fill();
      });
      if (v.stubble || v.goatee) {
        c.fillStyle = 'rgba(42,26,18,0.34)';
        c.beginPath(); c.moveTo(-15, -48); c.lineTo(15, -48); c.lineTo(11, -35); c.lineTo(0, -33); c.lineTo(-11, -35); c.closePath(); c.fill();
        if (v.mustache) {
          c.fillStyle = v.hair || '#291c16';
          c.beginPath(); c.moveTo(-11, -45); c.quadraticCurveTo(0, -49, 11, -45); c.lineTo(9, -42); c.quadraticCurveTo(0, -45, -9, -42); c.closePath(); c.fill();
        }
        if (v.goatee) { c.fillStyle = v.hair || '#291c16'; c.fillRect(-5.5, -39, 11, 5.5); }
      }
      if (v.beard) {
        c.fillStyle = v.hair || '#3e2414';
        c.beginPath(); c.moveTo(-21, -50); c.lineTo(21, -50); c.lineTo(16, -32); c.lineTo(0, -26); c.lineTo(-16, -32); c.closePath(); c.fill();
      }
      c.fillStyle = isCutIn ? '#fff' : '#7f1d1d'; c.fillRect(-6, -42, 12, isCutIn ? 4.5 : 2.2);
    }
    c.restore();
  }

  function drawAnimePortrait(canvasEl, heroOrTongas, isCutIn = false, mood = 'normal') {
    const c = canvasEl.getContext('2d');
    c.clearRect(0, 0, canvasEl.width, canvasEl.height);
    drawPortraitInCtx(c, 0, 0, canvasEl.width, canvasEl.height, heroOrTongas, isCutIn, mood);
  }

  class Renderer3D {
    constructor() {
      this.cam = new Camera3D();
      this.pixelMode = false;
      this.pixelH = 420;
      this._pixCanvas = document.createElement('canvas');
      this._pixCtx = this._pixCanvas.getContext('2d', { alpha: false });

      this.crowd = Array.from({ length: 84 }, (_, i) => ({
        u: (i / 83) * 2 - 1, row: i % 3,
        col: ['#e2e8f0', '#38bdf8', '#f43f5e', '#facc15', '#a855f7', '#fb923c'][i % 6], ph: i * 0.67
      }));
      this.towers = [
        { u: -0.82, w: 0.055, h: 0.11 }, { u: -0.71, w: 0.042, h: 0.16 }, { u: -0.58, w: 0.06, h: 0.09 },
        { u: -0.34, w: 0.044, h: 0.13 }, { u: -0.21, w: 0.036, h: 0.18 }, { u: 0.21, w: 0.048, h: 0.17 },
        { u: 0.34, w: 0.04, h: 0.12 }, { u: 0.57, w: 0.062, h: 0.11 }, { u: 0.71, w: 0.045, h: 0.17 }, { u: 0.83, w: 0.052, h: 0.10 }
      ];
    }

    togglePixelMode() {
      this.pixelMode = !this.pixelMode;
      return this.pixelMode;
    }

    beginScene(mainCtx, W, H) {
      if (!this.pixelMode) return { ctx: mainCtx, W, H };
      const ph = this.pixelH;
      const pw = Math.max(320, Math.round(ph * (W / Math.max(1, H))));
      if (this._pixCanvas.width !== pw || this._pixCanvas.height !== ph) {
        this._pixCanvas.width = pw;
        this._pixCanvas.height = ph;
      }
      this._pixCtx.imageSmoothingEnabled = false;
      return { ctx: this._pixCtx, W: pw, H: ph };
    }

    endScene(mainCtx, W, H) {
      if (!this.pixelMode) return;
      mainCtx.save();
      mainCtx.imageSmoothingEnabled = false;
      mainCtx.drawImage(this._pixCanvas, 0, 0, W, H);
      mainCtx.restore();
    }

    drawBackdrop(ctx, W, H, time, phase = 1, crowdExcite = 0, climaxDuel = false) {
      const pNum = typeof phase === 'number' ? phase : (phase ? 2 : 1);
      const isSunset = (pNum >= 3 || climaxDuel);
      const isAfternoon = (pNum === 2 && !isSunset);

      const backBase = this.cam.project(0, 0, -C.WALL_Z, W, H);
      const backTop = this.cam.project(0, C.WALL_H, -C.WALL_Z, W, H);
      const horizonY = backBase ? clamp(backBase.y, H * 0.16, H * 0.44) : H * 0.25;
      const rimY = backTop ? clamp(backTop.y - H * 0.012, H * 0.05, horizonY - 16) : H * 0.14;

      const skyG = ctx.createLinearGradient(0, 0, 0, rimY + 24);
      if (isSunset) {
        skyG.addColorStop(0, '#12082e'); skyG.addColorStop(0.45, '#6d1b54');
        skyG.addColorStop(0.82, '#ea580c'); skyG.addColorStop(1, '#fcd34d');
      } else if (isAfternoon) {
        skyG.addColorStop(0, '#0c2357'); skyG.addColorStop(0.55, '#1d4ed8');
        skyG.addColorStop(0.88, '#7c3aed'); skyG.addColorStop(1, '#f472b6');
      } else {
        skyG.addColorStop(0, '#0369a1'); skyG.addColorStop(0.58, '#38bdf8'); skyG.addColorStop(1, '#e0f2fe');
      }
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, W, rimY + 24);

      const effCam = this.cam._effectiveCam();
      const sunX = W * 0.5 - effCam.x * (W * 0.006);
      const sunY = rimY * (isSunset ? 0.88 : 0.45);
      const sunR = H * (isSunset ? 0.070 : 0.038);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const sg = ctx.createRadialGradient(sunX, sunY, sunR * 0.1, sunX, sunY, sunR * 2.2);
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(0.35, isSunset ? 'rgba(253,224,71,0.85)' : 'rgba(255,252,225,0.65)');
      sg.addColorStop(1, 'rgba(255,140,0,0)');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sunX, sunY, sunR * 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      const towerCol = isSunset ? 'rgba(32, 14, 52, 0.82)' : (isAfternoon ? 'rgba(22, 34, 78, 0.72)' : 'rgba(18, 72, 114, 0.45)');
      for (const tw of this.towers) {
        const tx = W * 0.5 + tw.u * W * 0.55 - effCam.x * (W * 0.008);
        const twW = tw.w * W, twH = tw.h * H * 0.55;
        ctx.fillStyle = towerCol;
        ctx.fillRect(tx - twW * 0.5, rimY - twH + 4, twW, twH);
      }

      const bowlG = ctx.createLinearGradient(0, rimY, 0, H);
      bowlG.addColorStop(0, isSunset ? '#170c29' : '#0c1836');
      bowlG.addColorStop(0.28, '#0e2044');
      bowlG.addColorStop(1, '#09152e');
      ctx.fillStyle = bowlG;
      ctx.fillRect(0, rimY, W, H - rimY);

      const standH = Math.max(22, horizonY - rimY);
      const tierCols = isSunset ? ['#211038', '#1a0d2e', '#130922'] : ['#13244a', '#0f1d3d', '#0b1630'];
      for (let t = 0; t < 3; t++) {
        const ty = rimY + (t / 3) * standH;
        ctx.fillStyle = tierCols[t];
        ctx.fillRect(0, ty, W, standH / 3 + 1);
      }

      ctx.fillStyle = climaxDuel ? '#38bdf8' : (isSunset ? '#f59e0b' : '#00f3ff');
      ctx.globalAlpha = 0.78;
      ctx.fillRect(0, rimY, W, Math.max(2, H * 0.0038));
      ctx.globalAlpha = 1;

      const bounceSpd = (climaxDuel ? 8.5 : (pNum >= 3 ? 12 : 5.5)) + crowdExcite * 6;
      const bounceAmp = Math.min(6, standH * 0.08) * (1 + crowdExcite * 1.1);
      const fanW = Math.max(3, Math.round(W * 0.0062));
      const fanH = Math.max(4, Math.round(standH * 0.22));
      for (const fan of this.crowd) {
        const fx = W * 0.5 + fan.u * W * 0.56 - effCam.x * (W * 0.015);
        if (fx < -10 || fx > W + 10) continue;
        const fy = rimY + standH * (0.20 + fan.row * 0.26) - Math.abs(Math.sin(time * bounceSpd + fan.ph)) * bounceAmp;
        ctx.fillStyle = 'rgba(7, 10, 22, 0.75)';
        ctx.fillRect(fx - fanW * 0.5 - 1, fy - 1, fanW + 2, fanH + 2);
        ctx.fillStyle = fan.col;
        ctx.globalAlpha = 0.58;
        ctx.fillRect(fx - fanW * 0.5, fy, fanW, fanH);
        ctx.globalAlpha = 1;
      }

      if (pNum >= 3 && !climaxDuel && Math.sin(time * 13) > 0.84) {
        ctx.save(); ctx.strokeStyle = 'rgba(255, 234, 0, 0.55)'; ctx.lineWidth = Math.max(1.2, H * 0.0035);
        const lx = W * (0.22 + ((Math.floor(time * 9) * 37) % 56) / 100);
        ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx - 10, rimY * 0.45); ctx.lineTo(lx + 8, rimY * 0.78); ctx.lineTo(lx - 4, rimY); ctx.stroke(); ctx.restore();
      }
    }

    _quad(ctx, p1, p2, p3, p4, fill, stroke = null, lw = 1.4) {
      if (!p1 || !p2 || !p3 || !p4) return;
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y); ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    }

    _line3D(ctx, x1, y1, z1, x2, y2, z2, W, H, col, lw = 1.4) {
      const a = this.cam.project(x1, y1, z1, W, H), b = this.cam.project(x2, y2, z2, W, H);
      if (!a || !b) return;
      ctx.strokeStyle = col; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }

    _drawFencePanelSide(ctx, x, z1, z2, y1, y2, W, H, lwScale) {
      // REJA METÁLICA INDUSTRIAL (100% DISTINGUIBLE DEL VIDRIO TEMPLADO: MARCO ACERO OSCURO + MALLA DENSA ELECTRO-SOLDADA!)
      const P = (px, py, pz) => this.cam.project(px, py, pz, W, H);
      const zMin = Math.min(z1, z2), zMax = Math.max(z1, z2);
      this._quad(ctx, P(x, y2, z1), P(x, y2, z2), P(x, y1, z2), P(x, y1, z1), 'rgba(12, 18, 30, 0.36)', '#1e293b', 2.4 * lwScale);
      for (let z = zMin + 0.55; z < zMax - 0.12; z += 0.55) {
        this._line3D(ctx, x, y1, z, x, y2, z, W, H, 'rgba(148, 163, 184, 0.48)', 0.90 * lwScale);
      }
      for (let y = y1 + 0.42; y < y2 - 0.10; y += 0.42) {
        this._line3D(ctx, x, y, zMin, x, y, zMax, W, H, 'rgba(148, 163, 184, 0.44)', 0.90 * lwScale);
      }
      this._line3D(ctx, x, y2, zMin, x, y2, zMax, W, H, '#0f172a', 3.4 * lwScale);
      this._line3D(ctx, x, y2, zMin, x, y2, zMax, W, H, '#94a3b8', 1.3 * lwScale);
      this._line3D(ctx, x, y1, zMin, x, y1, zMax, W, H, '#0f172a', 3.4 * lwScale);
      this._line3D(ctx, x, y1, zMin, x, y1, zMax, W, H, '#64748b', 1.3 * lwScale);
    }

    drawCenterCrystal(ctx, W, H, time) {
      const p = this.cam.project(0, 2.7 + Math.sin(time * 3.2) * 0.25, 0, W, H);
      if (!p) return;
      const r = Math.max(7, p.scale * 0.42);
      ctx.save(); ctx.translate(p.x, p.y); ctx.globalCompositeOperation = 'lighter';
      const gr = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.4);
      gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.4, 'rgba(255,119,204,0.55)'); gr.addColorStop(1, 'rgba(0,243,255,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, r * 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f0abfc'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, r * 0.10);
      ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.72, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.72, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    drawCourt3D(ctx, W, H, wallRipples, skidMarks, bounceMarks, floorCracks, glassCracks, time, bossPuddles = []) {
      const P = (x, y, z) => this.cam.project(x, y, z, W, H);
      const lwS = Math.max(0.65, H / 700);

      // Piso completo del estadio sin huecos negros
      this._quad(ctx, P(-44, 0, -24), P(44, 0, -24), P(44, 0, 26), P(-44, 0, 26), '#0e1d3b');
      this._quad(ctx, P(-C.HW - 4.2, 0, -C.WALL_Z - 2.4), P(C.HW + 4.2, 0, -C.WALL_Z - 2.4), P(C.HW + 4.2, 0, C.WALL_Z + 3.2), P(-C.HW - 4.2, 0, C.WALL_Z + 3.2), '#132a54', 'rgba(56, 189, 248, 0.25)', 1.2 * lwS);

      // === TRIBUNAS LATERALES 3D A AMBOS COSTADOS DE LA CANCHA (CON VALLAS LED + PÚBLICO ARTICULADO!) ===
      const sideExcite = (window.game && (window.game.crowdExcite || (window.game._crowdWaveT > 0 ? 1 : 0))) || 0;
      const sideFanCols = ['#2b3b58', '#3c2559', '#1e3a5f', '#4a213d', '#24344d', '#334155'];
      const sideRimCols = ['#7dd3fc', '#f472b6', '#fde047', '#c084fc'];
      [-1, 1].forEach(side => {
        const xWall = side * (C.HW + 2.55);
        const ledCol = side < 0 ? '#f472b6' : '#38bdf8';
        // Valla LED perimetral lateral brillante (visible a través del blindex!)
        this._quad(ctx, P(xWall, 1.12, -18.5), P(xWall, 1.12, 17.8), P(xWall, 0, 17.8), P(xWall, 0, -18.5), '#0a1630', ledCol, 1.5 * lwS);
        this._quad(ctx, P(xWall, 0.96, -18.2), P(xWall, 0.96, 17.5), P(xWall, 0.34, 17.5), P(xWall, 0.34, -18.2),
          side < 0 ? 'rgba(236, 72, 153, 0.24)' : 'rgba(14, 165, 233, 0.24)',
          side < 0 ? 'rgba(244, 114, 182, 0.75)' : 'rgba(56, 189, 248, 0.75)', 1.1 * lwS);
        // Franjas luminosas diagonales en el cartel LED lateral
        for (let lz = -16; lz <= 15; lz += 4.6) {
          this._quad(ctx, P(xWall, 0.94, lz), P(xWall, 0.94, lz + 1.3), P(xWall, 0.36, lz + 0.6), P(xWall, 0.36, lz - 0.7),
            side < 0 ? 'rgba(253, 224, 71, 0.30)' : 'rgba(192, 132, 252, 0.32)');
        }
        // 4 Gradas escalonadas subiendo en perspectiva 3D a izquierda y derecha!
        for (let tier = 0; tier < 4; tier++) {
          const xIn  = side * (C.HW + 2.6 + tier * 1.45);
          const xOut = side * (C.HW + 2.6 + (tier + 1) * 1.45);
          const yBot = 1.12 + tier * 0.98;
          const yTop = yBot + 0.98;
          const stepCol = ['#181f3d', '#1c2447', '#202952', '#26305e'][tier];
          // Contrahuella + piso del escalón
          this._quad(ctx, P(xIn, yTop, -18.5), P(xIn, yTop, 17.5), P(xIn, yBot, 17.5), P(xIn, yBot, -18.5), stepCol, 'rgba(148,163,184,0.16)', 0.9 * lwS);
          this._quad(ctx, P(xOut, yTop, -18.5), P(xOut, yTop, 17.5), P(xIn, yTop, 17.5), P(xIn, yTop, -18.5), '#0f172f');

          // Público sentado/parado en siluetas humanas articuladas a lo largo de los costados!
          const zStep = 2.05;
          for (let zi = 0; zi < 16; zi++) {
            const fz = -16.8 + zi * zStep + (tier % 2) * 0.75;
            if (fz > 14.2) continue;
            const fp = P(xIn + side * 0.55, yTop, fz);
            if (!fp || fp.x < -30 || fp.x > W + 30) continue;
            const scF = Math.max(0.32, Math.min(1.45, fp.scale / 58));
            const ph = zi * 1.17 + tier * 2.3 + (side > 0 ? 4.1 : 0);
            const hop = Math.abs(Math.sin(time * (5.2 + sideExcite * 5.0) + ph)) * (2.5 + sideExcite * 5.5) * scF;
            const h = 18 * scF, w = 11 * scF, hr = 2.8 * scF;
            const colF = sideFanCols[(zi * 3 + tier * 2 + (side > 0 ? 1 : 0)) % sideFanCols.length];
            const rimF = sideRimCols[(zi + tier) % sideRimCols.length];
            ctx.save();
            ctx.translate(fp.x, fp.y - hop);
            ctx.globalAlpha = 0.86 - tier * 0.05;
            // Brazos levantados en puntos y rallies!
            if (sideExcite > 0.22 || ((zi + tier) % 5 === 0 && Math.sin(time * 2.5 + ph) > 0.3)) {
              const rLift = Math.max(0.45, sideExcite);
              ctx.strokeStyle = colF; ctx.lineWidth = Math.max(1.2, 2.3 * scF); ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(-w * 0.38, -h * 0.48); ctx.lineTo(-w * 0.62, -h * (0.86 + rLift * 0.32));
              ctx.moveTo( w * 0.38, -h * 0.48); ctx.lineTo( w * 0.62, -h * (0.84 + rLift * 0.30));
              ctx.stroke();
            }
            // Torso y hombros redondeados
            ctx.fillStyle = colF;
            ctx.beginPath();
            ctx.moveTo(-w * 0.48, 0); ctx.lineTo(-w * 0.50, -h * 0.44);
            ctx.quadraticCurveTo(-w * 0.44, -h * 0.64, -w * 0.16, -h * 0.66);
            ctx.lineTo(w * 0.16, -h * 0.66);
            ctx.quadraticCurveTo(w * 0.44, -h * 0.64, w * 0.50, -h * 0.44);
            ctx.lineTo(w * 0.48, 0); ctx.closePath(); ctx.fill();
            // Cabeza + rim-light de estadio
            ctx.beginPath(); ctx.ellipse(0, -h * 0.79, hr * 0.92, hr * 1.05, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = rimF; ctx.lineWidth = Math.max(0.7, 1.1 * scF); ctx.globalAlpha *= 0.60;
            ctx.beginPath(); ctx.arc(0, -h * 0.80, hr * 0.94, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
            ctx.restore();
          }
        }
        // Balcón LED superior de la tribuna lateral
        const xRoof = side * (C.HW + 8.4);
        this._quad(ctx, P(xRoof, 5.45, -18.5), P(xRoof, 5.45, 16.5), P(xRoof, 5.05, 16.5), P(xRoof, 5.05, -18.5),
          side < 0 ? 'rgba(244, 114, 182, 0.55)' : 'rgba(56, 189, 248, 0.55)', '#ffffff', 1.0 * lwS);
      });

      const fl1 = P(-C.HW, 0, -C.WALL_Z), fl2 = P(C.HW, 0, -C.WALL_Z), fl3 = P(C.HW, 0, C.WALL_Z), fl4 = P(-C.HW, 0, C.WALL_Z);
      const theme = window.PADEL_STAGE_THEME || 'miami';
      const courtGrad = ctx.createLinearGradient(0, fl1 ? fl1.y : H * 0.2, 0, fl3 ? fl3.y : H);
      if (theme === 'street') {
        // Cancha Callejera Nocturna: cemento verde-petróleo urbano
        courtGrad.addColorStop(0, '#13382e'); courtGrad.addColorStop(0.48, '#1f5c4a'); courtGrad.addColorStop(1, '#123d32');
      } else if (theme === 'cosmic') {
        // Estadio Cósmico: piso cristalizado índigo-violeta
        courtGrad.addColorStop(0, '#1e1045'); courtGrad.addColorStop(0.48, '#371b7a'); courtGrad.addColorStop(1, '#1a0d3d');
      } else {
        // Miami Arena: azul WPT vibrante
        courtGrad.addColorStop(0, '#0b3d85'); courtGrad.addColorStop(0.48, '#166fd6'); courtGrad.addColorStop(1, '#0c4fa8');
      }
      this._quad(ctx, fl1, fl2, fl3, fl4, courtGrad, '#090b10', 2.4 * lwS);
      // Bandas alternadas de césped sintético WPT + 4 reflejos especulares de reflectores del estadio!
      if (fl1 && fl2 && fl3 && fl4) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(fl1.x, fl1.y); ctx.lineTo(fl2.x, fl2.y); ctx.lineTo(fl3.x, fl3.y); ctx.lineTo(fl4.x, fl4.y);
        ctx.closePath(); ctx.clip();
        for (let bz = -C.WALL_Z; bz < C.WALL_Z; bz += 3.2) {
          if (Math.floor((bz + C.WALL_Z) / 3.2) % 2 === 0) {
            this._quad(ctx, P(-C.HW, 0, bz), P(C.HW, 0, bz), P(C.HW, 0, Math.min(C.WALL_Z, bz + 3.2)), P(-C.HW, 0, Math.min(C.WALL_Z, bz + 3.2)), 'rgba(255, 255, 255, 0.032)');
          }
        }
        ctx.globalCompositeOperation = 'lighter';
        const lightPools = [{ x: -5.4, z: -9.5, r: 0.16 }, { x: 5.4, z: -9.5, r: 0.16 }];
        for (const lp of lightPools) {
          const pp = P(lp.x, 0, lp.z); if (!pp) continue;
          const rg = ctx.createRadialGradient(pp.x, pp.y, 4, pp.x, pp.y, W * lp.r);
          rg.addColorStop(0, theme === 'cosmic' ? 'rgba(192, 132, 252, 0.08)' : 'rgba(125, 211, 252, 0.075)');
          rg.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = rg;
          ctx.fillRect(0, fl1.y, W, H - fl1.y);
        }
        ctx.restore();
      }

      for (let z = -17.5; z < 17.5; z += 2.5) if ((Math.floor(z / 2.5) % 2) === 0) this._quad(ctx, P(-C.HW, 0, z), P(C.HW, 0, z), P(C.HW, 0, z + 2.5), P(-C.HW, 0, z + 2.5), 'rgba(255,255,255,0.038)');
      this._quad(ctx, P(-C.HW, 0, -0.15), P(C.HW, 0, -0.15), P(C.HW, 0, 1.15), P(-C.HW, 0, 1.15), 'rgba(0, 8, 28, 0.30)');

      const lc = 'rgba(248, 252, 255, 0.96)';
      this._line3D(ctx, -C.HW, 0, -C.WALL_Z, -C.HW, 0, C.WALL_Z, W, H, lc, 2.2 * lwS);
      this._line3D(ctx,  C.HW, 0, -C.WALL_Z,  C.HW, 0, C.WALL_Z, W, H, lc, 2.2 * lwS);
      this._line3D(ctx, -C.HW, 0, -C.WALL_Z,  C.HW, 0, -C.WALL_Z, W, H, lc, 1.8 * lwS);
      this._line3D(ctx, -C.HW, 0,  C.WALL_Z,  C.HW, 0,  C.WALL_Z, W, H, lc, 2.4 * lwS);
      this._line3D(ctx, -C.HW, 0, -10.8, C.HW, 0, -10.8, W, H, lc, 1.8 * lwS);
      this._line3D(ctx, -C.HW, 0,  10.8, C.HW, 0,  10.8, W, H, lc, 2.4 * lwS);
      this._line3D(ctx, 0, 0, -10.8, 0, 0, 10.8, W, H, lc, 2.0 * lwS);

      for (const pd of bossPuddles) {
        const pp = P(pd.x, 0.02, pd.z); if (!pp) continue;
        const r = Math.max(8, (pp.scale / 54) * pd.r * 28), a = Math.min(0.68, pd.life * 0.25);
        ctx.save(); ctx.globalAlpha = a;
        ctx.fillStyle = 'rgba(0, 229, 255, 0.38)'; ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 1.6 * lwS;
        ctx.beginPath(); ctx.ellipse(pp.x, pp.y, r, r * 0.40, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }

      if (floorCracks && floorCracks.length) {
        // MARCAS DE IMPACTO INTEGRADAS AL CÉSPED SINTÉTICO (100% PLANAS EN PERSPECTIVA 3D, SIN BARRO NI ARAÑAS!)
        for (const cr of floorCracks) {
          const cp = P(cr.x, 0.01, cr.z); if (!cp) continue;
          const fade = cr.life !== undefined ? Math.max(0, Math.min(1, cr.life / 3.0)) : 1;
          if (fade <= 0.02) continue;
          const rPx = Math.max(8, (cp.scale / 54) * cr.r * 22);
          ctx.save();
          ctx.globalAlpha = fade;

          // 1) Halo suave de arena blanca desplazada sobre el césped
          const sandG = ctx.createRadialGradient(cp.x, cp.y, rPx * 0.35, cp.x, cp.y, rPx * 1.45);
          sandG.addColorStop(0, 'rgba(226, 232, 240, 0.28)');
          sandG.addColorStop(0.60, 'rgba(186, 230, 253, 0.14)');
          sandG.addColorStop(1, 'rgba(186, 230, 253, 0)');
          ctx.fillStyle = sandG;
          ctx.beginPath(); ctx.ellipse(cp.x, cp.y, rPx * 1.45, rPx * 0.56, 0, 0, Math.PI * 2); ctx.fill();

          // 2) Hundimiento limpio teñido al tono real de la pista (azul marino / verde oscuro / índigo)
          const pitTint = theme === 'street' ? 'rgba(6, 26, 20, 0.62)' : (theme === 'cosmic' ? 'rgba(18, 6, 46, 0.66)' : 'rgba(5, 19, 54, 0.64)');
          const pitG = ctx.createRadialGradient(cp.x, cp.y, 1, cp.x, cp.y, rPx * 0.88);
          pitG.addColorStop(0, 'rgba(3, 8, 22, 0.78)');
          pitG.addColorStop(0.55, pitTint);
          pitG.addColorStop(1, 'rgba(5, 19, 54, 0)');
          ctx.fillStyle = pitG;
          ctx.beginPath(); ctx.ellipse(cp.x, cp.y, rPx * 0.88, rPx * 0.34, 0, 0, Math.PI * 2); ctx.fill();

          // 3) Fisuras finas y cortas contenidas en el radio real (ahusadas, CERO patas largas!)
          ctx.lineCap = 'round';
          for (let bi = 0; bi < cr.branches.length; bi++) {
            const br = cr.branches[bi];
            const scaleLen = 0.52;
            const pMid = P(cr.x + br.mx * scaleLen, 0.01, cr.z + br.mz * scaleLen);
            const pEnd = P(cr.x + br.dx * scaleLen, 0.01, cr.z + br.dz * scaleLen);
            if (!pMid || !pEnd) continue;
            ctx.strokeStyle = 'rgba(3, 9, 24, 0.76)'; ctx.lineWidth = 1.8 * lwS;
            ctx.beginPath(); ctx.moveTo(cp.x, cp.y); ctx.lineTo(pMid.x, pMid.y); ctx.stroke();
            ctx.lineWidth = 0.9 * lwS;
            ctx.beginPath(); ctx.moveTo(pMid.x, pMid.y); ctx.lineTo(pEnd.x, pEnd.y); ctx.stroke();
            ctx.strokeStyle = cr.glow || 'rgba(186, 230, 253, 0.42)'; ctx.globalAlpha = fade * 0.45; ctx.lineWidth = 0.85 * lwS;
            ctx.beginPath(); ctx.moveTo(cp.x, cp.y - 0.8 * lwS); ctx.lineTo(pMid.x, pMid.y - 0.8 * lwS); ctx.stroke();
            ctx.globalAlpha = fade;
          }
          ctx.restore();
        }
      }

      // Huellas de frenada realistas (doble marca paralela de suela + arena desplazada!)
      for (const sk of skidMarks) {
        if (sk.x1 === undefined) continue;
        const skA = Math.max(0, sk.life / sk.maxLife);
        this._line3D(ctx, sk.x1, 0.02, sk.z1, sk.x2, 0.02, sk.z2, W, H, `rgba(241, 245, 249, ${(skA * 0.52).toFixed(2)})`, 3.2 * lwS);
        this._line3D(ctx, sk.x1 + 0.12, 0.02, sk.z1 + 0.06, sk.x2 + 0.12, 0.02, sk.z2 + 0.06, W, H, `rgba(148, 163, 184, ${(skA * 0.42).toFixed(2)})`, 1.8 * lwS);
      }
      // Marcas de pique de pelota con doble anillo y punto de compresión en el césped
      for (const bm of bounceMarks) {
        const bp = P(bm.x, 0.01, bm.z); if (!bp) continue;
        const a = Math.max(0, bm.life / bm.maxLife), progB = 1 - a;
        const r = Math.max(3.5, (bp.scale / 54) * (11 + progB * (bm.splash ? 46 : 24)));
        ctx.save();
        ctx.fillStyle = bm.splash ? 'rgba(0, 229, 255, 0.35)' : 'rgba(241, 245, 249, 0.45)';
        ctx.globalAlpha = a * 0.72;
        ctx.beginPath(); ctx.ellipse(bp.x, bp.y, Math.max(2.5, r * 0.34), Math.max(1.2, r * 0.14), 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = bm.color; ctx.globalAlpha = a * 0.92; ctx.lineWidth = (bm.splash ? 3.0 : 1.9) * lwS;
        ctx.beginPath(); ctx.ellipse(bp.x, bp.y, r, r * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = a * 0.65; ctx.lineWidth = 1.1 * lwS;
        ctx.beginPath(); ctx.ellipse(bp.x, bp.y, r * 0.62, r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      // Intensidad de impacto en cada paño del blindex
      let backFlash = 0, leftFlash = 0, rightFlash = 0;
      let backCol = '#38bdf8', leftCol = '#38bdf8', rightCol = '#38bdf8';
      for (const rp of wallRipples) {
        const a = Math.max(0, rp.life / rp.maxLife) * (rp.heavy ? 1.35 : 1.0);
        if (rp.side === 'back' && rp.z < 0 && a > backFlash) { backFlash = Math.min(1, a); backCol = rp.color || '#38bdf8'; }
        else if (rp.x < 0 && a > leftFlash) { leftFlash = Math.min(1, a); leftCol = rp.color || '#38bdf8'; }
        else if (rp.x > 0 && a > rightFlash) { rightFlash = Math.min(1, a); rightCol = rp.color || '#38bdf8'; }
      }

      // === PARED TRASERA RIVAL: 3.2m BLINDEX TEMPLADO REAL + 1.2m REJA ===
      const backGlassFill = backFlash > 0.05 ? `rgba(186, 246, 255, ${(0.13 + backFlash * 0.28).toFixed(2)})` : 'rgba(165, 232, 248, 0.11)';
      this._quad(ctx, P(-C.HW, C.GLASS_H, -C.WALL_Z), P(C.HW, C.GLASS_H, -C.WALL_Z), P(C.HW, 0, -C.WALL_Z), P(-C.HW, 0, -C.WALL_Z), backGlassFill, backFlash > 0.08 ? backCol : 'rgba(125, 211, 252, 0.65)', (1.6 + backFlash * 2.6) * lwS);
      // Filo superior biselado de espesor de cristal templado (12mm) + doble reflejo especular con paralaje!
      this._line3D(ctx, -C.HW, C.GLASS_H, -C.WALL_Z, C.HW, C.GLASS_H, -C.WALL_Z, W, H, 'rgba(224, 248, 255, 0.88)', 2.4 * lwS);
      const camPxG = (this.cam && this.cam.x) ? this.cam.x * 0.22 : 0;
      const sheenShift = backFlash > 0.05 ? (1 - backFlash) * 14 - 7 : (-3.6 + camPxG);
      this._quad(ctx, P(sheenShift - 1.5, C.GLASS_H, -C.WALL_Z), P(sheenShift + 1.1, C.GLASS_H, -C.WALL_Z), P(sheenShift - 0.9, 0, -C.WALL_Z), P(sheenShift - 3.3, 0, -C.WALL_Z), `rgba(255, 255, 255, ${(0.08 + backFlash * 0.24).toFixed(2)})`);
      this._quad(ctx, P(sheenShift + 4.8, C.GLASS_H, -C.WALL_Z), P(sheenShift + 5.7, C.GLASS_H, -C.WALL_Z), P(sheenShift + 4.1, 0, -C.WALL_Z), P(sheenShift + 3.2, 0, -C.WALL_Z), 'rgba(224, 242, 254, 0.07)');
      // REJA METÁLICA SUPERIOR DEL FONDO (MARCO ACERO GRUESO + MALLA TUPIDA SEPARADA DEL BLINDEX!)
      this._quad(ctx, P(-C.HW, C.WALL_H, -C.WALL_Z), P(C.HW, C.WALL_H, -C.WALL_Z), P(C.HW, C.GLASS_H, -C.WALL_Z), P(-C.HW, C.GLASS_H, -C.WALL_Z), 'rgba(12, 18, 30, 0.38)', '#1e293b', 2.4 * lwS);
      for (let x = -C.HW + 0.58; x < C.HW; x += 0.58) this._line3D(ctx, x, C.GLASS_H, -C.WALL_Z, x, C.WALL_H, -C.WALL_Z, W, H, 'rgba(148, 163, 184, 0.46)', 0.85 * lwS);
      for (let y = C.GLASS_H + 0.38; y < C.WALL_H - 0.1; y += 0.38) this._line3D(ctx, -C.HW, y, -C.WALL_Z, C.HW, y, -C.WALL_Z, W, H, 'rgba(148, 163, 184, 0.42)', 0.85 * lwS);
      this._line3D(ctx, -C.HW, C.GLASS_H, -C.WALL_Z, C.HW, C.GLASS_H, -C.WALL_Z, W, H, '#0f172a', 4.2 * lwS);
      this._line3D(ctx, -C.HW, C.GLASS_H, -C.WALL_Z, C.HW, C.GLASS_H, -C.WALL_Z, W, H, '#bae6fd', 1.5 * lwS);
      this._line3D(ctx, -C.HW, C.WALL_H, -C.WALL_Z, C.HW, C.WALL_H, -C.WALL_Z, W, H, '#0f172a', 3.4 * lwS);
      this._line3D(ctx, -C.HW, C.WALL_H, -C.WALL_Z, C.HW, C.WALL_H, -C.WALL_Z, W, H, '#94a3b8', 1.2 * lwS);
      [-5.3, 0, 5.3].forEach(x => {
        this._line3D(ctx, x, 0, -C.WALL_Z, x, C.GLASS_H, -C.WALL_Z, W, H, backFlash > 0.2 ? '#ffffff' : 'rgba(226, 232, 240, 0.46)', (1.4 + backFlash * 1.1) * lwS);
        for (const hy of [0.22, C.GLASS_H - 0.18]) {
          const bp = P(x, hy, -C.WALL_Z);
          if (bp) { ctx.fillStyle = '#94a3b8'; ctx.fillRect(bp.x - 2.5 * lwS, bp.y - 2.5 * lwS, 5 * lwS, 5 * lwS); }
        }
      });

      // === PAREDES LATERALES ESCALONADAS ===
      [-C.HW, C.HW].forEach(sx => {
        const sFlash = sx < 0 ? leftFlash : rightFlash;
        const sCol = sx < 0 ? leftCol : rightCol;
        const gFill = `rgba(150, 238, 255, ${(0.09 + sFlash * 0.26).toFixed(2)})`;
        const gStroke = sFlash > 0.08 ? sCol : 'rgba(0, 243, 255, 0.70)';
        const gLw = (1.5 + sFlash * 2.2) * lwS;

        this._quad(ctx, P(sx, C.GLASS_H, -C.WALL_Z), P(sx, C.GLASS_H, -C.STEP_Z1), P(sx, 0, -C.STEP_Z1), P(sx, 0, -C.WALL_Z), gFill, gStroke, gLw);
        // Reflejos especulares realistas de vidrio templado en paneles traseros y delanteros!
        this._quad(ctx, P(sx, C.GLASS_H, -C.WALL_Z + 0.6), P(sx, C.GLASS_H, -C.WALL_Z + 2.5), P(sx, 0, -C.WALL_Z + 1.1), P(sx, 0, -C.WALL_Z + 0.1), 'rgba(224, 242, 254, 0.15)');
        this._quad(ctx, P(sx, C.GLASS_H, C.STEP_Z1 + 0.8), P(sx, C.GLASS_H, C.STEP_Z1 + 2.6), P(sx, 0, C.STEP_Z1 + 1.4), P(sx, 0, C.STEP_Z1 + 0.2), 'rgba(224, 242, 254, 0.14)');
        this._line3D(ctx, sx, C.GLASS_H, -C.WALL_Z, sx, C.GLASS_H, -C.STEP_Z1, W, H, 'rgba(224, 248, 255, 0.86)', 2.1 * lwS);
        this._line3D(ctx, sx, C.GLASS_H, C.STEP_Z1, sx, C.GLASS_H, C.WALL_Z, W, H, 'rgba(224, 248, 255, 0.86)', 2.1 * lwS);
        this._quad(ctx, P(sx, C.STEP_GLASS_H, -C.STEP_Z1), P(sx, C.STEP_GLASS_H, -C.STEP_Z2), P(sx, 0, -C.STEP_Z2), P(sx, 0, -C.STEP_Z1), gFill, gStroke, gLw * 0.92);
        // Herrajes metálicos en las esquinas de los cristales laterales
        for (const hz of [-C.WALL_Z + 0.2, -C.STEP_Z1, C.STEP_Z1, C.WALL_Z - 0.2]) {
          for (const hy of [0.22, C.GLASS_H - 0.18]) {
            const hp = P(sx, hy, hz);
            if (hp) { ctx.fillStyle = '#94a3b8'; ctx.fillRect(hp.x - 2.2 * lwS, hp.y - 2.2 * lwS, 4.4 * lwS, 4.4 * lwS); }
          }
        }
        this._drawFencePanelSide(ctx, sx, -C.STEP_Z1, -C.STEP_Z2, C.STEP_GLASS_H, C.FENCE_H, W, H, lwS);
        this._drawFencePanelSide(ctx, sx, -C.STEP_Z2, -C.DOOR_Z, 0, C.FENCE_H, W, H, lwS);
        this._drawFencePanelSide(ctx, sx,  C.DOOR_Z,   C.STEP_Z2, 0, C.FENCE_H, W, H, lwS);
        this._drawFencePanelSide(ctx, sx, -C.DOOR_Z,   C.DOOR_Z, 2.25, C.FENCE_H, W, H, lwS);
        this._quad(ctx, P(sx, C.STEP_GLASS_H, C.STEP_Z2), P(sx, C.STEP_GLASS_H, C.STEP_Z1), P(sx, 0, C.STEP_Z1), P(sx, 0, C.STEP_Z2), gFill, gStroke, gLw * 0.92);
        this._drawFencePanelSide(ctx, sx, C.STEP_Z2, C.STEP_Z1, C.STEP_GLASS_H, C.FENCE_H, W, H, lwS);
        this._quad(ctx, P(sx, C.GLASS_H, C.STEP_Z1), P(sx, C.GLASS_H, C.WALL_Z), P(sx, 0, C.WALL_Z), P(sx, 0, C.STEP_Z1), gFill, gStroke, gLw);

        [
          [-C.WALL_Z, C.WALL_H], [-C.STEP_Z1, C.GLASS_H], [-C.STEP_Z2, C.FENCE_H],
          [-5.5, C.FENCE_H], [-C.DOOR_Z, C.FENCE_H], [C.DOOR_Z, C.FENCE_H],
          [5.5, C.FENCE_H], [C.STEP_Z2, C.FENCE_H], [C.STEP_Z1, C.GLASS_H], [C.WALL_Z, C.GLASS_H]
        ].forEach(([pz, ph]) => {
          this._line3D(ctx, sx, 0, pz, sx, ph, pz, W, H, sFlash > 0.25 ? '#ffffff' : '#cbd5e1', 1.9 * lwS);
        });
      });

      if (glassCracks && glassCracks.length) {
        // CRISTAL TEMPLADO QUEBRADO ORGÁNICO (5 QUIEBRES EN ZIG-ZAG + BIFURCACIONES FINAS + PUENTES DE TELARAÑA, CERO LÍNEAS RECTAS!)
        for (const gc of glassCracks) {
          const gp = P(gc.x, Math.min(C.GLASS_H - 0.3, gc.y), gc.z); if (!gp) continue;
          const fade = gc.life !== undefined ? Math.max(0, Math.min(1, gc.life / 3.5)) : 1;
          if (fade <= 0.02) continue;
          const rPx = Math.max(12, Math.min(gc.big ? 96 : 64, (gp.scale / 54) * (gc.big ? 88 : 58)));
          const rays = gc.big ? 11 : 8;
          const sx = gc.side === 'back' ? 1 : 0.44;
          const hG = (n) => Math.abs(Math.sin(gc.seed * 19.7 + n * 7.313));
          ctx.save();
          ctx.globalAlpha = fade;

          const angles = [];
          for (let k = 0; k < rays; k++) angles.push(((Math.PI * 2 * k) / rays) + (hG(k + 1) - 0.5) * 0.46 + gc.seed);
          angles.sort((a, b) => a - b);

          const chains = [];
          for (let k = 0; k < rays; k++) {
            let curA = angles[k];
            const totalLen = rPx * (0.58 + hG(k + 13) * 0.54);
            const pts = [{ x: gp.x, y: gp.y }];
            let cx = gp.x, cy = gp.y;
            const steps = 5;
            for (let s = 1; s <= steps; s++) {
              const stepL = (totalLen / steps) * (0.76 + hG(k * 17 + s * 5) * 0.48);
              curA += (hG(k * 23 + s * 11) - 0.5) * 0.58;
              cx += Math.cos(curA) * stepL * sx;
              cy += Math.sin(curA) * stepL;
              pts.push({ x: cx, y: cy, a: curA });
            }
            chains.push(pts);
          }

          for (let k = 0; k < rays; k++) {
            if (hG(k + 37) < 0.46) continue;
            const c1 = chains[k], c2 = chains[(k + 1) % rays];
            ctx.fillStyle = k % 3 === 0 ? 'rgba(224, 242, 254, 0.16)' : 'rgba(125, 211, 252, 0.10)';
            ctx.beginPath();
            ctx.moveTo(c1[1].x, c1[1].y); ctx.lineTo(c1[3].x, c1[3].y);
            ctx.lineTo(c2[3].x, c2[3].y); ctx.lineTo(c2[1].x, c2[1].y);
            ctx.closePath(); ctx.fill();
          }

          ctx.lineCap = 'round'; ctx.lineJoin = 'miter';
          for (let k = 0; k < rays; k++) {
            const pts = chains[k];
            ctx.strokeStyle = 'rgba(6, 20, 48, 0.38)'; ctx.lineWidth = 1.55 * lwS;
            ctx.beginPath();
            pts.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x + 1, pt.y + 1) : ctx.lineTo(pt.x + 1, pt.y + 1));
            ctx.stroke();
            ctx.strokeStyle = 'rgba(232, 249, 255, 0.80)'; ctx.lineWidth = 0.95 * lwS;
            ctx.beginPath();
            pts.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
            ctx.stroke();

            for (const nodeIdx of [2, 3]) {
              if (hG(k * 31 + nodeIdx * 13) > 0.34) {
                const orig = pts[nodeIdx];
                const sideDir = hG(k * 43 + nodeIdx) > 0.5 ? 1 : -1;
                const bA1 = orig.a + sideDir * (0.48 + hG(k * 19 + nodeIdx) * 0.42);
                const bL1 = rPx * (0.14 + hG(k * 7 + nodeIdx) * 0.14);
                const bx1 = orig.x + Math.cos(bA1) * bL1 * sx, by1 = orig.y + Math.sin(bA1) * bL1;
                const bA2 = bA1 + sideDir * (0.35 - hG(k * 29 + nodeIdx) * 0.70);
                const bx2 = bx1 + Math.cos(bA2) * bL1 * 0.75 * sx, by2 = by1 + Math.sin(bA2) * bL1 * 0.75;
                ctx.strokeStyle = 'rgba(224, 242, 254, 0.62)'; ctx.lineWidth = 0.72 * lwS;
                ctx.beginPath(); ctx.moveTo(orig.x, orig.y); ctx.lineTo(bx1, by1); ctx.lineTo(bx2, by2); ctx.stroke();
              }
            }
          }

          ctx.strokeStyle = 'rgba(224, 242, 254, 0.54)'; ctx.lineWidth = 0.74 * lwS;
          for (let k = 0; k < rays; k++) {
            const c1 = chains[k], c2 = chains[(k + 1) % rays];
            for (const tier of [1, 2, 3]) {
              if (hG(k * 41 + tier * 17) > (tier === 1 ? 0.22 : (tier === 2 ? 0.36 : 0.55))) {
                const pA = c1[tier], pB = c2[tier];
                const midX = (pA.x + pB.x) * 0.5 + (hG(k * 53 + tier) - 0.5) * rPx * 0.08 * sx;
                const midY = (pA.y + pB.y) * 0.5 + (hG(k * 59 + tier) - 0.5) * rPx * 0.08;
                ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(midX, midY); ctx.lineTo(pB.x, pB.y); ctx.stroke();
              }
            }
          }

          ctx.fillStyle = 'rgba(12, 26, 56, 0.55)'; ctx.strokeStyle = 'rgba(240, 249, 255, 0.88)'; ctx.lineWidth = 1.1 * lwS;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (Math.PI * 2 * k) / 6 + gc.seed;
            const cr = rPx * (0.045 + hG(k + 111) * 0.040);
            if (k === 0) ctx.moveTo(gp.x + Math.cos(a) * cr * sx, gp.y + Math.sin(a) * cr);
            else ctx.lineTo(gp.x + Math.cos(a) * cr * sx, gp.y + Math.sin(a) * cr);
          }
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore();
        }
      }

      // Ondas pesadas en el blindex (con auto-limpieza para evitar ondas colgadas titilando)
      for (let ri = wallRipples.length - 1; ri >= 0; ri--) {
        const rp = wallRipples[ri];
        if (!rp || !(rp.life > 0.01) || !(rp.maxLife > 0)) { wallRipples.splice(ri, 1); continue; }
        rp._seenFrames = (rp._seenFrames || 0) + 1;
        if (rp._seenFrames > 90) { wallRipples.splice(ri, 1); continue; }
        const pr = P(rp.x, rp.y, rp.z); if (!pr) continue;
        const a = Math.max(0, Math.min(1, rp.life / rp.maxLife));
        const prog = 1 - a;
        const mult = rp.heavy ? 1.42 : 1.0;
        const sx = rp.side === 'back' ? 1 : 0.48;
        const radOuter = (prog * 92 + 16) * mult * lwS;
        const radInner = (prog * 48 + 7) * mult * lwS;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        if (a > 0.48) {
          const coreA = (a - 0.48) / 0.52;
          const cg = ctx.createRadialGradient(pr.x, pr.y, 1, pr.x, pr.y, radInner * 1.55);
          cg.addColorStop(0, `rgba(255,255,255,${(coreA * 0.96).toFixed(2)})`);
          cg.addColorStop(0.5, rp.color || '#00f3ff');
          cg.addColorStop(1, 'rgba(0,243,255,0)');
          ctx.fillStyle = cg;
          ctx.beginPath(); ctx.ellipse(pr.x, pr.y, radInner * 1.55 * sx, radInner * 1.55, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = rp.color || '#00f3ff';
        ctx.globalAlpha = a * 0.95;
        ctx.lineWidth = (3.6 * a + 1.1) * mult * lwS;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI / 3) * k + time * 2.2;
          const rx = pr.x + Math.cos(ang) * radOuter * sx;
          const ry = pr.y + Math.sin(ang) * radOuter;
          if (k === 0) ctx.moveTo(rx, ry); else ctx.lineTo(rx, ry);
        }
        ctx.closePath(); ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = a * 0.86;
        ctx.lineWidth = 2.0 * mult * lwS;
        ctx.beginPath(); ctx.ellipse(pr.x, pr.y, radInner * sx, radInner, 0, 0, Math.PI * 2); ctx.stroke();

        // Telaraña de grietas luminosas temporales en el blindex cuando pega fuerte
        if (rp.heavy && a > 0.12) {
          ctx.save();
          ctx.strokeStyle = '#e0f2fe';
          ctx.globalAlpha = a * 0.78;
          ctx.lineWidth = 1.6 * lwS;
          for (let c = 0; c < 7; c++) {
            const ca = (Math.PI * 2 * c) / 7 + (rp.x * 1.7);
            const clen = (38 + (c % 3) * 18) * lwS;
            ctx.beginPath();
            ctx.moveTo(pr.x, pr.y);
            ctx.lineTo(pr.x + Math.cos(ca + 0.16) * clen * 0.48 * sx, pr.y + Math.sin(ca + 0.16) * clen * 0.48);
            ctx.lineTo(pr.x + Math.cos(ca) * clen * sx, pr.y + Math.sin(ca) * clen);
            ctx.stroke();
          }
          ctx.restore();
        }
        // Chispas secas del vidrio cuando pega fuerte
        const sparkCount = rp.heavy ? 8 : 5;
        ctx.lineWidth = 1.6 * lwS;
        for (let k = 0; k < sparkCount; k++) {
          const ang = (Math.PI * 2 * k) / sparkCount + rp.x;
          const r0 = radInner * 0.72, r1 = radOuter * 1.15;
          ctx.beginPath();
          ctx.moveTo(pr.x + Math.cos(ang) * r0 * sx, pr.y + Math.sin(ang) * r0);
          ctx.lineTo(pr.x + Math.cos(ang) * r1 * sx, pr.y + Math.sin(ang) * r1);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    drawAfterimages3D(ctx, afterimages, W, H) {
      for (const af of afterimages) {
        const p = this.cam.project(af.x, 0, af.z, W, H); if (!p) continue;
        const a = Math.max(0, af.life / af.maxLife), sc = p.scale / 56;
        const col = af.color || '#00f3ff';
        ctx.save(); ctx.translate(p.x, p.y); ctx.scale(sc, sc);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a * 0.65;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(-16, -60); ctx.lineTo(16, -60);
        ctx.lineTo(11, -30); ctx.lineTo(15, -2); ctx.lineTo(7, -2); ctx.lineTo(2, -25);
        ctx.lineTo(-2, -25); ctx.lineTo(-7, -2); ctx.lineTo(-15, -2); ctx.lineTo(-11, -30);
        ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.arc(0, -72, 11.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    drawRearBounceRadar(ctx, W, H, ball, time) {
      if (!ball || ball.held || ball.lastHitter === 'PLAYER' || ball.isGlassBreaker) return;
      const goingBack = ball.vz > 1.8 && ball.z > 9.5 && !ball.wallRebounded;
      const justRebounded = ball.wallRebounded && ball.z > 13.5 && ball.vz < 0;
      if (!goingBack && !justRebounded) return;

      let targetX = ball.x;
      if (goingBack) {
        const tWall = Math.max(0.02, (C.WALL_Z - ball.z) / ball.vz);
        if (tWall > 1.6) return;
        const rebY = Math.max(0.55, Math.min(2.6, ball.y + ball.vy * tWall - 0.5 * 14.8 * tWall * tWall));
        const ghostP = this.cam.project(ball.x + ball.vx * tWall, rebY, C.WALL_Z - 1.35, W, H);
        if (ghostP) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = '#00f3ff';
          ctx.globalAlpha = 0.72;
          ctx.lineWidth = 2.0;
          ctx.setLineDash([4, 3]);
          ctx.beginPath(); ctx.arc(ghostP.x, ghostP.y, Math.max(7, ghostP.scale * 0.16), 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
        targetX = Math.max(-C.HW + 0.5, Math.min(C.HW - 0.5, ball.x + ball.vx * tWall));
      }

      const refP = this.cam.project(targetX, 0, Math.min(C.WALL_Z, 15.8), W, H); if (!refP) return;
      const sc = Math.max(0.55, H / 720);
      const sx = Math.max(48, Math.min(W - 48, refP.x)), sy = H - Math.round(H * 0.11);
      ctx.save(); ctx.translate(sx, sy); ctx.scale(sc, sc);
      ctx.fillStyle = justRebounded ? 'rgba(0, 243, 255, 0.94)' : 'rgba(255, 234, 0, 0.94)';
      ctx.strokeStyle = '#070514'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(12, 2); ctx.lineTo(5, 2); ctx.lineTo(5, 10); ctx.lineTo(-5, 10); ctx.lineTo(-5, 2); ctx.lineTo(-12, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.font = '900 11px "Orbitron", sans-serif'; ctx.textAlign = 'center';
      const lbl = justRebounded ? '¡SALE DEL VIDRIO!' : '▲ REBOTE ATRÁS';
      ctx.fillStyle = '#070514'; ctx.fillText(lbl, 1, -19);
      ctx.fillStyle = justRebounded ? '#00f3ff' : '#ffea00'; ctx.fillText(lbl, 0, -20); ctx.restore();
    }

    drawServeAim3D(ctx, player, tx, tz, color, serveSide, W, H, time) {
      const P = (x, y, z) => this.cam.project(x, y, z, W, H);
      const lwS = Math.max(0.6, H / 700);
      const boxL = serveSide > 0 ? -C.HW + 0.1 : 0.1, boxR = serveSide > 0 ? -0.1 : C.HW - 0.1;
      this._quad(ctx, P(boxL, 0.02, -10.8), P(boxR, 0.02, -10.8), P(boxR, 0.02, -0.3), P(boxL, 0.02, -0.3), 'rgba(0, 243, 255, 0.07)', 'rgba(0, 243, 255, 0.34)', 1.3 * lwS);

      const pTarget = P(tx, 0.02, tz); if (!pTarget) return;
      const r = Math.max(7, (pTarget.scale / 54) * (24 + Math.sin(time * 7) * 2.5));
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = color; ctx.globalAlpha = 0.38; ctx.lineWidth = 1.6 * lwS; ctx.setLineDash([4, 5]);
      ctx.beginPath();
      const p0 = P(player.x, 1.0, player.z), pMid = P((player.x + tx) * 0.5, 2.2, (player.z + tz) * 0.5);
      if (p0 && pMid) { ctx.moveTo(p0.x, p0.y); ctx.quadraticCurveTo(pMid.x, pMid.y, pTarget.x, pTarget.y); ctx.stroke(); }
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.90; ctx.fillStyle = 'rgba(0, 243, 255, 0.20)';
      ctx.beginPath(); ctx.ellipse(pTarget.x, pTarget.y, r, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 2.2 * lwS; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pTarget.x - r * 0.65, pTarget.y); ctx.lineTo(pTarget.x + r * 0.65, pTarget.y);
      ctx.moveTo(pTarget.x, pTarget.y - r * 0.28); ctx.lineTo(pTarget.x, pTarget.y + r * 0.28); ctx.stroke();
      ctx.restore();
    }

    drawAimMarker3D(ctx, player, tx, tz, shotColor, charge, isLob, W, H, isOutRisk = false) {
      if (charge <= 0.03) return;
      const lwS = Math.max(0.6, H / 700);
      const col = isOutRisk ? '#ff3838' : (charge >= 0.78 ? '#ffea00' : shotColor);
      const clampedX = Math.max(-C.HW + 0.15, Math.min(C.HW - 0.15, tx));
      const clampedZ = Math.max(-C.WALL_Z + 0.15, Math.min(-0.6, tz));
      const pTarget = this.cam.project(clampedX, 0, clampedZ, W, H); if (!pTarget) return;
      const r = Math.max(6, (pTarget.scale / 54) * (28 - charge * 8));

      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = col; ctx.globalAlpha = 0.30 + charge * 0.38;
      ctx.lineWidth = (isOutRisk ? 2.4 : 1.8) * lwS; ctx.setLineDash([5, 5]); ctx.beginPath();
      let started = false;
      for (let i = 0; i <= 16; i++) {
        const u = i / 16;
        const wx = player.x + (clampedX - player.x) * u, wz = player.z + (clampedZ - player.z) * u;
        const wy = (1 - u) * 1.1 + Math.sin(u * Math.PI) * (isLob ? 5.6 : 1.9);
        const pr = this.cam.project(wx, wy, wz, W, H); if (!pr) continue;
        if (!started) { ctx.moveTo(pr.x, pr.y); started = true; } else ctx.lineTo(pr.x, pr.y);
      }
      ctx.stroke(); ctx.setLineDash([]);

      ctx.globalAlpha = Math.min(0.96, 0.45 + charge * 0.55);
      ctx.fillStyle = isOutRisk ? 'rgba(255,56,56,0.28)' : (charge >= 0.78 ? 'rgba(255,234,0,0.22)' : 'rgba(0,243,255,0.14)');
      ctx.beginPath(); ctx.ellipse(pTarget.x, pTarget.y, r, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = (charge >= 0.78 ? 2.6 : 1.8) * lwS; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pTarget.x - r * 0.7, pTarget.y); ctx.lineTo(pTarget.x + r * 0.7, pTarget.y);
      ctx.moveTo(pTarget.x, pTarget.y - r * 0.32); ctx.lineTo(pTarget.x, pTarget.y + r * 0.32); ctx.stroke();
      ctx.restore();
    }

    drawNet3D(ctx, W, H, netShake = 0, netImpactX = 0, netImpactY = 0.85, netImpactDir = -1) {
      // RED DE PÁDEL 3D REAL FLEXIBLE: malla tejida multi-fila que se hunde y ondula en Z e Y cuando la pelota le pega!
      const P = (x, y, z) => this.cam.project(x, y, z, W, H);
      const lwS = Math.max(0.65, H / 700);
      const nowT = performance.now() * 0.022;
      const shake = Math.max(0, netShake || 0);
      const dir = netImpactDir || -1;

      const deform = (x, y) => {
        if (shake <= 0.01) return { dy: 0, dz: 0 };
        const dx = Math.abs(x - netImpactX);
        const dyDist = Math.abs(y - netImpactY);
        const envX = Math.exp(-dx * 0.42);
        const envY = Math.exp(-dyDist * 1.15);
        const osc = Math.cos(nowT * 1.8 - dx * 0.8);
        const pushZ = (0.38 * shake * shake * dir + 0.16 * shake * osc * dir) * envX * envY * (y / Math.max(0.2, C.NET_H));
        const sagY  = -0.15 * shake * envX * (0.55 + 0.45 * Math.sin(nowT * 2.2));
        return { dy: sagY, dz: pushZ };
      };

      this._quad(ctx, P(-C.HW - 0.25, 0.01, -0.35), P(C.HW + 0.25, 0.01, -0.35), P(C.HW + 0.25, 0.01, 0.42), P(-C.HW - 0.25, 0.01, 0.42), 'rgba(4, 12, 32, 0.34)');

      const cols = 24;
      const topPts = [];
      const botPts = [];
      for (let i = 0; i <= cols; i++) {
        const x = -C.HW - 0.18 + ((C.HW * 2 + 0.36) * i) / cols;
        const catenary = -0.045 * (1 - Math.pow(x / C.HW, 2));
        const df = deform(x, C.NET_H);
        topPts.push({ x, y: C.NET_H + catenary + df.dy, z: df.dz, p: P(x, C.NET_H + catenary + df.dy, df.dz) });
        botPts.push({ x, y: 0.02, z: 0, p: P(x, 0.02, 0) });
      }

      ctx.save();
      ctx.fillStyle = 'rgba(6, 12, 26, 0.46)';
      ctx.beginPath();
      let startedFill = false;
      for (let i = 0; i <= cols; i++) {
        if (!topPts[i].p) continue;
        if (!startedFill) { ctx.moveTo(topPts[i].p.x, topPts[i].p.y); startedFill = true; }
        else ctx.lineTo(topPts[i].p.x, topPts[i].p.y);
      }
      for (let i = cols; i >= 0; i--) {
        if (botPts[i].p) ctx.lineTo(botPts[i].p.x, botPts[i].p.y);
      }
      ctx.closePath(); ctx.fill();
      ctx.restore();

      ctx.save();
      for (let r = 1; r <= 6; r++) {
        const fracY = r / 7;
        ctx.strokeStyle = r === 6 ? 'rgba(226, 232, 240, 0.34)' : 'rgba(203, 213, 225, 0.24)';
        ctx.lineWidth = (r === 6 ? 1.05 : 0.82) * lwS;
        ctx.beginPath();
        let st = false;
        for (let i = 0; i <= cols; i++) {
          const x = topPts[i].x;
          const wy = topPts[i].y * fracY;
          const df = deform(x, wy);
          const pt = P(x, wy + df.dy * fracY, df.dz);
          if (!pt) continue;
          if (!st) { ctx.moveTo(pt.x, pt.y); st = true; } else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.26)';
      ctx.lineWidth = 0.82 * lwS;
      for (let i = 1; i < cols; i++) {
        const x = topPts[i].x;
        const p0 = botPts[i].p;
        const dfM = deform(x, C.NET_H * 0.55);
        const pM = P(x, C.NET_H * 0.55 + dfM.dy * 0.5, dfM.dz);
        const p1 = topPts[i].p;
        if (!p0 || !pM || !p1) continue;
        ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.quadraticCurveTo(pM.x, pM.y, p1.x, p1.y); ctx.stroke();
      }
      const cBot = P(0, 0.02, 0), cTop = topPts[Math.floor(cols / 2)].p;
      if (cBot && cTop) {
        ctx.strokeStyle = 'rgba(241, 245, 249, 0.65)'; ctx.lineWidth = 2.0 * lwS;
        ctx.beginPath(); ctx.moveTo(cBot.x, cBot.y); ctx.lineTo(cTop.x, cTop.y); ctx.stroke();
      }
      ctx.restore();

      [-C.HW - 0.25, C.HW + 0.25].forEach(px => {
        this._line3D(ctx, px, 0, 0, px, C.NET_H + 0.14, 0, W, H, '#0f172a', 5.2 * lwS);
        this._line3D(ctx, px, 0, 0, px, C.NET_H + 0.14, 0, W, H, '#cbd5e1', 2.4 * lwS);
        const cap = P(px, C.NET_H + 0.14, 0);
        if (cap) { ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(cap.x, cap.y, 3.6 * lwS, 0, Math.PI * 2); ctx.fill(); }
      });

      ctx.save();
      const traceTape = () => {
        ctx.beginPath();
        let st = false;
        for (let i = 0; i <= cols; i++) {
          const pt = topPts[i].p; if (!pt) continue;
          if (!st) { ctx.moveTo(pt.x, pt.y); st = true; } else ctx.lineTo(pt.x, pt.y);
        }
      };
      traceTape(); ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 5.2 * lwS; ctx.lineCap = 'round'; ctx.stroke();
      traceTape(); ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 3.2 * lwS; ctx.stroke();
      if (shake > 0.04) {
        const sp = P(netImpactX, Math.min(C.NET_H + 0.04, Math.max(0.18, netImpactY)), 0);
        if (sp) {
          ctx.globalCompositeOperation = 'lighter';
          const cnt = Math.min(8, Math.ceil(shake * 9));
          for (let k = 0; k < cnt; k++) {
            const ang = (k / cnt) * Math.PI * 2 + nowT;
            const rr = (1 - shake) * 18 * lwS + 5 * lwS;
            ctx.fillStyle = '#ffffff'; ctx.globalAlpha = shake * 0.85;
            ctx.beginPath(); ctx.arc(sp.x + Math.cos(ang) * rr, sp.y + Math.sin(ang) * rr * 0.65, 1.8 * lwS, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
      ctx.restore();
    }

    drawRostremkran3D(ctx, wx, wy, wz, W, H, thrusterOn = true, bank = 0) {
      // NAVE ROSTREMKRAM FIEL A LA TAPA DEL ÁLBUM (casco blindado azul/blanco + alas de cristal prismático arcoíris + turbinas plasma!)
      const p = this.cam.project(wx, wy, wz, W, H), shadow = this.cam.project(wx, 0, wz, W, H);
      if (!p) return;
      const nowS = performance.now() * 0.001;
      if (shadow) {
        const shScale = Math.max(0.22, 1 - wy * 0.035) * (shadow.scale / 46);
        ctx.save();
        ctx.fillStyle = 'rgba(3, 8, 22, 0.42)';
        ctx.beginPath(); ctx.ellipse(shadow.x, shadow.y, 132 * shScale, 30 * shScale, 0, 0, Math.PI * 2); ctx.fill();
        if (thrusterOn) {
          ctx.globalCompositeOperation = 'lighter';
          const hg = ctx.createRadialGradient(shadow.x, shadow.y, 4, shadow.x, shadow.y, 95 * shScale);
          hg.addColorStop(0, 'rgba(0, 243, 255, 0.34)'); hg.addColorStop(0.55, 'rgba(244, 114, 182, 0.16)'); hg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(shadow.x, shadow.y, 95 * shScale, 24 * shScale, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      const sc = p.scale / 30;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(bank);
      ctx.scale(sc, sc);

      if (thrusterOn) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const f = 26 + Math.sin(nowS * 28) * 9;
        for (const tx of [-54, -30, 30, 54]) {
          const eg = ctx.createRadialGradient(tx, 18, 2, tx, 20 + f * 0.45, f * 1.15);
          eg.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
          eg.addColorStop(0.32, 'rgba(0, 243, 255, 0.82)');
          eg.addColorStop(0.68, 'rgba(244, 114, 182, 0.45)');
          eg.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = eg;
          ctx.beginPath(); ctx.ellipse(tx, 20 + f * 0.45, 13, f * 1.15, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      const drawCrystalWing = (dir) => {
        ctx.save();
        const wg = ctx.createLinearGradient(dir * 45, -22, dir * 145, 18);
        wg.addColorStop(0, '#00f3ff');
        wg.addColorStop(0.38, '#f472b6');
        wg.addColorStop(0.72, '#facc15');
        wg.addColorStop(1, '#38bdf8');
        ctx.fillStyle = wg;
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(dir * 52, -14);
        ctx.lineTo(dir * 144, -26);
        ctx.lineTo(dir * 124, 16);
        ctx.lineTo(dir * 58, 18);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.beginPath();
        ctx.moveTo(dir * 56, -12); ctx.lineTo(dir * 140, -24); ctx.lineTo(dir * 96, 2); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(dir * 56, -12); ctx.lineTo(dir * 122, 14); ctx.moveTo(dir * 96, 2); ctx.lineTo(dir * 140, -24); ctx.stroke();
        ctx.fillStyle = wg; ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(dir * 46, -16); ctx.lineTo(dir * 86, -44); ctx.lineTo(dir * 76, -10); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      };
      drawCrystalWing(-1);
      drawCrystalWing(1);

      for (const dir of [-1, 1]) {
        const podG = ctx.createLinearGradient(dir * 26, -24, dir * 82, 24);
        podG.addColorStop(0, '#f1f5f9'); podG.addColorStop(0.45, '#64748b'); podG.addColorStop(1, '#1e293b');
        ctx.fillStyle = podG; ctx.strokeStyle = '#0d1424'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(dir * 28, -22); ctx.lineTo(dir * 66, -14); ctx.lineTo(dir * 78, 14);
        ctx.lineTo(dir * 62, 24); ctx.lineTo(dir * 24, 24); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1d4ed8';
        ctx.fillRect(dir > 0 ? 34 : -64, -6, 30, 9);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(dir > 0 ? 64 : -70, 5, 6, 5);
        ctx.strokeStyle = '#0d1424'; ctx.lineWidth = 4.6;
        ctx.beginPath(); ctx.moveTo(dir * 48, 8); ctx.lineTo(dir * 52, 34); ctx.stroke();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2.2; ctx.stroke();
      }

      const hullG = ctx.createLinearGradient(0, -48, 0, 30);
      hullG.addColorStop(0, '#ffffff'); hullG.addColorStop(0.45, '#cbd5e1'); hullG.addColorStop(0.82, '#334155'); hullG.addColorStop(1, '#0f172a');
      ctx.fillStyle = hullG; ctx.strokeStyle = '#0d1424'; ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -48); ctx.lineTo(36, -12); ctx.lineTo(32, 26); ctx.lineTo(14, 32);
      ctx.lineTo(-14, 32); ctx.lineTo(-32, 26); ctx.lineTo(-36, -12); ctx.closePath();
      ctx.fill(); ctx.stroke();

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-22, -20); ctx.lineTo(-22, 24); ctx.moveTo(22, -20); ctx.lineTo(22, 24); ctx.stroke();

      const capG = ctx.createLinearGradient(0, -30, 0, 10);
      capG.addColorStop(0, '#fef08a'); capG.addColorStop(0.42, '#f97316'); capG.addColorStop(0.78, '#be185d'); capG.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = capG; ctx.strokeStyle = '#00f3ff'; ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -30); ctx.lineTo(16, -8); ctx.lineTo(11, 10); ctx.lineTo(-11, 10); ctx.lineTo(-16, -8); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.beginPath(); ctx.moveTo(-2, -25); ctx.lineTo(7, -11); ctx.lineTo(2, -9); ctx.lineTo(-6, -21); ctx.closePath(); ctx.fill();

      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      drawStar4(ctx, -142, -24, 16 + Math.sin(nowS * 9) * 4, '#00f3ff');
      drawStar4(ctx,  142, -24, 16 + Math.cos(nowS * 9) * 4, '#f472b6');
      ctx.restore();

      ctx.restore();
    }

    drawPowerClash3D(ctx, W, H, clash, time) {
      if (!clash || !clash.active) return;
      const bp = this.cam.project(clash.x, clash.y, clash.z, W, H);
      const cx = bp ? bp.x : W * 0.5, cy = bp ? bp.y : H * 0.52;
      const pCol = clash.playerCol || '#00f3ff', bCol = clash.bossCol || '#ff2a00', push = clash.push;

      ctx.save();
      ctx.fillStyle = 'rgba(4, 2, 14, 0.44)'; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 24; i++) {
        const a = (Math.PI * 2 * i) / 24 + time * 3.5;
        const r0 = 70 + Math.sin(time * 25 + i) * 18, r1 = Math.max(W, H) * 0.72;
        ctx.strokeStyle = i % 2 === 0 ? pCol : bCol; ctx.globalAlpha = 0.24; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.stroke();
      }

      const pRad = 36 + push * 42 + Math.sin(time * 40) * 6;
      const bRad = 36 + (1 - push) * 42 + Math.cos(time * 38) * 6;
      ctx.globalAlpha = 0.85;
      const gP = ctx.createRadialGradient(cx, cy + 16, 6, cx, cy + 16, pRad);
      gP.addColorStop(0, '#ffffff'); gP.addColorStop(0.45, pCol); gP.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gP; ctx.beginPath(); ctx.arc(cx, cy + 16, pRad, 0, Math.PI * 2); ctx.fill();

      const gB = ctx.createRadialGradient(cx, cy - 16, 6, cx, cy - 16, bRad);
      gB.addColorStop(0, '#ffffff'); gB.addColorStop(0.45, bCol); gB.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gB; ctx.beginPath(); ctx.arc(cx, cy - 16, bRad, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6; ctx.globalAlpha = 0.9;
      for (let k = 0; k < 6; k++) {
        const a = time * 14 + k * 1.05, l1 = 30 + Math.random() * 25, l2 = 65 + Math.random() * 45;
        ctx.beginPath(); ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * l1, cy + Math.sin(a) * l1);
        ctx.lineTo(cx + Math.cos(a + 0.35) * l2, cy + Math.sin(a + 0.35) * l2); ctx.stroke();
      }
      ctx.restore();

      const bw = Math.min(460, W - 48), bx = (W - bw) * 0.5, by = H * 0.72;
      ctx.save();
      ctx.fillStyle = 'rgba(6, 4, 18, 0.92)'; ctx.fillRect(bx - 6, by - 36, bw + 12, 74);
      ctx.strokeStyle = '#ffea00'; ctx.lineWidth = 2.5; ctx.strokeRect(bx - 6, by - 36, bw + 12, 74);
      ctx.textAlign = 'center'; ctx.font = 'italic 900 16px "Orbitron", sans-serif'; ctx.fillStyle = '#ffea00';
      ctx.fillText('⚔️ ¡CHOQUE DE PODERES! ¡MACHACÁ [ESPACIO] / CLICK! ⚔️', W * 0.5, by - 14);
      ctx.fillStyle = bCol; ctx.fillRect(bx, by, bw, 22);
      ctx.fillStyle = pCol; ctx.fillRect(bx, by, bw * Math.max(0.05, Math.min(0.95, push)), 22);
      const splitX = bx + bw * Math.max(0.05, Math.min(0.95, push));
      ctx.fillStyle = '#ffffff'; ctx.fillRect(splitX - 3, by - 4, 6, 30);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.strokeRect(bx, by, bw, 22);
      ctx.font = 'bold 11px "Orbitron", sans-serif'; ctx.fillStyle = '#e2e8f0';
      ctx.fillText(`TIEMPO: ${Math.max(0, clash.timeLeft).toFixed(1)}s`, W * 0.5, by + 35);
      ctx.restore();
    }

    prepareCharacterRig(ent, view = 'back', isHero = true, time = 0) {
      if (!ent) return null;
      if (!ent._rig) {
        ent._rig = {
          hipYaw: 0, chestYaw: 0, lean: 0.18, roll: 0, squat: 0.78,
          reachX: 0, reachZ: 0, reachMag: 0,
          prevVx: 0, prevX: ent.x || 0, prevZ: ent.z || 0,
          prevJumpY: ent.jumpY || 0, brakeDip: 0, landDip: 0,
          stepPhase: 0, strideBlend: 0,
          peakCharge: 0, chargeHoldT: 0, activePowerFactor: 1.0, prevSwing: 0,
          skidDust: [], skidCd: 0,
          curLFoot: null, curRFoot: null, curLToeY: 0.04, curRToeY: 0.04,
          curRHand: null, curLHand: null, curPadDir: null,
          pelvisShiftX: 0, hoverY: 0,
          lastTime: time - 0.016, trail: []
        };
      }
      const rig = ent._rig;
      if (rig.lastTime === time && ent._pose3D) return ent._anchors;

      const dt = Math.min(0.05, Math.max(0.001, time - rig.lastTime));
      rig.lastTime = time;

      const st = CHAR_STYLES[ent.id] || CHAR_STYLES.poke;
      const hS = st.bodyH || 1.0, wS = st.bodyW || 1.0, lW = st.limbW || 1.0;
      const pose = ent.pose || 'IDLE';
      const isSaiyan = (!isHero && ent.phase === 3 && !ent.climaxDuel);
      const isChestBlast = pose === 'CHEST_BLAST';
      const isCpTurn = (pose === 'CP_TURN');
      const isContrapared = (pose === 'CONTRAPARED' || isCpTurn || (ent.contraparedT || 0) > 0);
      const liveBall = ent.lookBall || (window.game && window.game.ball) || null;
      const hitterMatches = !!(liveBall && ((isHero && liveBall.lastHitter === 'PLAYER') || (!isHero && liveBall.lastHitter === 'BOSS')));
      const isPowerSwing = !!(ent.swing > 0 && hitterMatches && (liveBall.power === ent.id || liveBall.isOverdrive || liveBall.isFinisher || liveBall.isGlassBreaker || liveBall.bossPower));
      const isSliceSwing = !!(ent.swing > 0 && ((hitterMatches && liveBall.shotType === 'slice') || ent._lastShotKind === 'slice'));
      const isLobSwing   = !!(ent.swing > 0 && ((hitterMatches && liveBall.shotType === 'lob')   || ent._lastShotKind === 'lob'));
      if (isHero && ent.charge > 0.04) ent._lastShotKind = ent.chargeType || 'topspin';
      else if (ent.swing <= 0.01) ent._lastShotKind = 'topspin';
      const isLevitating = (isHero && ent.isLevitating);
      const isTossPose = !!ent.serveTossActive;
      const isWallBlock = (isHero && (ent.wallBlockT || 0) > 0);
      const isKneeSlide = (isHero && ent.diveT > 0 && ent.diveStyle === 'kneeSlide');
      const isLeafDash  = (isHero && ent.diveT > 0 && ent.diveStyle === 'leafDash');
      const baseYaw = view === 'back' ? 0 : Math.PI;
      const sSign = (view === 'back') ? (ent.swingSide || 1) : -(ent.swingSide || 1);
      const sProg = ent.swing > 0 ? (1 - ent.swing) : 0;

      const locVx = view === 'back' ? (ent.vx || 0) : -(ent.vx || 0);
      const locVf = view === 'back' ? -(ent.vz || 0) : (ent.vz || 0);
      const spd = Math.hypot(locVx, locVf);
      // PERFILADO AUTOMÁTICO REAL: apenas sale la pelota rival, el personaje detecta si viene al drive, revés, globo o baja y prepara hombros + paleta!
      const ballIncoming = !!(
        liveBall && !liveBall.held && ent.swing <= 0 && (ent.charge || 0) <= 0.04 &&
        pose !== 'WALK' && pose !== 'PRE_SERVE' && !isTossPose && ent.diveT <= 0 && ent.recoverT <= 0 &&
        !isChestBlast && !isContrapared && !isWallBlock &&
        (isHero ? (liveBall.vz > 1.2 && liveBall.lastHitter === 'BOSS' && liveBall.z > -9.5)
                : (liveBall.vz < -1.2 && liveBall.lastHitter === 'PLAYER' && liveBall.z < 9.5))
      );
      let profSide = 0, profWeight = 0, profHigh = false, profLow = false;
      if (ballIncoming) {
        const predX = liveBall.x + (liveBall.vx || 0) * 0.24;
        const relX = view === 'back' ? (predX - ent.x) : -(predX - ent.x);
        profSide = relX >= -0.14 ? 1 : -1;
        const distZ = Math.abs(liveBall.z - ent.z);
        profWeight = clamp(1 - (distZ - 2.2) / 14.5, 0.22, 1.0);
        profHigh = (liveBall.y > 2.25 && distZ < 13.5);
        profLow  = (liveBall.y < 0.72 && distZ < 9.0);
      }

      // Amortiguación en rodillas + DERRAPE CON POLVO AZUL/BLANCO al frenar o invertir dirección (D -> A)
      rig.skidCd = Math.max(0, (rig.skidCd || 0) - dt);
      const hardReverse = (locVx * rig.prevVx < -4.8) || (Math.abs(rig.prevVx) > 5.8 && Math.abs(locVx) < 1.2);
      if (hardReverse && (ent.jumpY || 0) < 0.08) {
        rig.brakeDip = Math.min(1, rig.brakeDip + 0.72);
        if (rig.skidCd <= 0) {
          rig.skidCd = 0.14;
          const sDir = Math.sign(rig.prevVx || 1);
          for (let k = 0; k < 6; k++) {
            rig.skidDust.push({
              x: ent.x + (Math.random() - 0.5) * 0.48,
              y: 0.06 + Math.random() * 0.12,
              z: ent.z + (Math.random() - 0.5) * 0.25,
              vx: sDir * (1.2 + Math.random() * 2.2),
              vy: 0.9 + Math.random() * 1.4,
              vz: (Math.random() - 0.5) * 1.1,
              r: 5 + Math.random() * 6,
              col: k % 2 === 0 ? '#e0f2fe' : '#38bdf8',
              life: 0.34 + Math.random() * 0.14,
              maxLife: 0.48
            });
          }
          if (rig.skidDust.length > 24) rig.skidDust.splice(0, rig.skidDust.length - 24);
          if (window.game && Array.isArray(window.game.skidMarks)) {
            window.game.skidMarks.push({
              x1: ent.x - sDir * 0.35, z1: ent.z,
              x2: ent.x + sDir * 0.35, z2: ent.z + 0.08,
              life: 1.6, maxLife: 1.6
            });
          }
        }
      }
      if (rig.skidDust && rig.skidDust.length) {
        for (let i = rig.skidDust.length - 1; i >= 0; i--) {
          const p = rig.skidDust[i];
          p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          p.vy -= 2.4 * dt; p.y = Math.max(0.03, p.y);
          p.life -= dt;
          if (p.life <= 0) rig.skidDust.splice(i, 1);
        }
      }
      rig.prevVx = locVx;
      rig.brakeDip = Math.max(0, rig.brakeDip - dt * 4.5);

      // Recordar potencia real de carga antes de que game.js resetee ent.charge = 0 al impactar
      if ((ent.charge || 0) > 0.03) {
        rig.peakCharge = Math.max(rig.peakCharge, ent.charge);
        rig.chargeHoldT = 0.25;
      } else if (rig.chargeHoldT > 0) {
        rig.chargeHoldT = Math.max(0, rig.chargeHoldT - dt);
        if (rig.chargeHoldT <= 0 && (ent.swing || 0) <= 0.02) rig.peakCharge = 0;
      }
      if ((ent.swing || 0) > 0.65 && rig.prevSwing < 0.55) {
        rig.activePowerFactor = rig.peakCharge >= 0.52 ? 1.32 : (rig.peakCharge < 0.16 ? 0.68 : 1.0);
        if (isHero && this.cam && this.cam.pulseZoom) {
          if (isContrapared) this.cam.pulseZoom(0.10, 0.34);
          else if (pose === 'AERIAL_SMASH' || ent.hitPose === 'AERIAL_SMASH') this.cam.pulseZoom(0.11, 0.32);
          else if (rig.peakCharge >= 0.62 || isPowerSwing) this.cam.pulseZoom(0.075, 0.24);
        }
        rig.peakCharge = 0;
      }
      rig.prevSwing = ent.swing || 0;

      // Amortiguación real de rodillas al aterrizar de un salto o remate!
      const curJY = ent.jumpY || 0;
      if (rig.prevJumpY > 0.08 && curJY <= 0.02) {
        rig.landDip = Math.min(1.0, rig.landDip + 0.85);
      }
      rig.prevJumpY = curJY;
      rig.landDip = Math.max(0, rig.landDip - dt * 5.2);

      // Desplazamiento real en metros (el ciclo de paso avanza EXACTO según la distancia recorrida -> CERO patinaje!)
      const moveDx = (ent.x || 0) - rig.prevX;
      const moveDz = (ent.z || 0) - rig.prevZ;
      const worldDist = Math.hypot(moveDx, moveDz);
      rig.prevX = ent.x || 0;
      rig.prevZ = ent.z || 0;
      const effSpd = Math.max(spd, worldDist / Math.max(0.008, dt));
      const isActuallyMoving = (effSpd > 0.35 && (ent.moving || pose === 'WALK' || isLeafDash) && ent.diveT <= 0 && !isChestBlast);
      rig.strideBlend += ((isActuallyMoving ? 1 : 0) - rig.strideBlend) * Math.min(1, dt * 15);
      if (isActuallyMoving) {
        const strideFreq = pose === 'WALK'
          ? (ent.id === 'randy' ? 2.15 : (ent.id === 'tongas' ? 1.45 : (ent.id === 'cesar' ? 1.55 : 1.80)))
          : 1.48;
        const stepAdvance = worldDist > 0.002 ? worldDist * strideFreq : effSpd * dt * strideFreq;
        rig.stepPhase = (rig.stepPhase + stepAdvance) % (Math.PI * 2);
      }

      // Estiramiento firme hacia la pelota exigida (sin patinar de más)
      let wantReachX = 0, wantReachZ = 0, wantReachMag = 0;
      if (ent.swing > 0.05 && ent.contactWorld && ent.diveT <= 0 && !isChestBlast && !isContrapared) {
        const dxB = ent.contactWorld.x - ent.x;
        const dzB = ent.contactWorld.z - ent.z;
        const distB = Math.hypot(dxB, dzB);
        if (distB > 0.68) {
          const reachWave = Math.sin(Math.min(1, sProg * 1.45) * Math.PI);
          const extra = Math.min(0.46, (distB - 0.58) * 0.58) * reachWave;
          wantReachX = (dxB / distB) * extra;
          wantReachZ = (dzB / distB) * extra * 0.50;
          wantReachMag = clamp((distB - 0.68) / 1.05, 0, 1) * reachWave;
        }
      }
      const rBlend = Math.min(1, dt * (ent.swing > 0 ? 22 : 11));
      rig.reachX += (wantReachX - rig.reachX) * rBlend;
      rig.reachZ += (wantReachZ - rig.reachZ) * rBlend;
      rig.reachMag += (wantReachMag - rig.reachMag) * rBlend;

      const bodyX = ent.x + rig.reachX;
      const bodyZ = ent.z + rig.reachZ;

      let wantHipYaw = st.idleHipYaw, wantChestYaw = st.idleChestYaw;
      let wantLean = st.idleLean, wantRoll = 0, wantSquat = st.idleSquat;

      if (isChestBlast) { wantHipYaw = 0; wantChestYaw = 0; wantLean = -0.78; wantSquat = 0.80; }
      else if (isContrapared) {
        // Giro defensivo hacia tu propio vidrio trasero metiendo globo alto
        wantHipYaw = Math.PI * 0.84 * sSign;
        wantChestYaw = Math.PI * 0.94 * sSign;
        wantLean = 0.28;
        wantRoll = -0.10 * sSign;
        wantSquat = 0.64;
      } else if (isWallBlock) { wantHipYaw = 0; wantChestYaw = 0; wantLean = 0.24; wantSquat = 0.62; }
      else if (isKneeSlide) {
        // BARRIDA ATLÉTICA DE CÉSAR: rodilla apoyada, torso firme mirando la bola y brazo extendido!
        const dSign = view === 'back' ? ent.diveDir : -ent.diveDir;
        wantHipYaw = -dSign * 0.42; wantChestYaw = -dSign * 0.62; wantLean = 0.14; wantRoll = dSign * 0.24; wantSquat = 0.36;
      } else if (isLeafDash) {
        const dSign = view === 'back' ? ent.diveDir : -ent.diveDir;
        wantHipYaw = -dSign * 0.72; wantChestYaw = -dSign * 0.68; wantLean = 0.52; wantRoll = dSign * 0.30; wantSquat = 0.60;
      } else if (ent.diveT > 0) {
        // PLANCHA DE PÁDEL REAL (estiramiento horizontal aerodinámico hacia la pelota!)
        const dSign = view === 'back' ? ent.diveDir : -ent.diveDir;
        wantHipYaw = -dSign * 0.82; wantChestYaw = -dSign * 0.92; wantLean = 1.02; wantRoll = dSign * 0.68; wantSquat = 0.34;
      } else if (ent.recoverT > 0) { wantHipYaw = 0; wantChestYaw = 0; wantLean = 0.58; wantSquat = 0.56; }
      else if (isTossPose) {
        if (ent.id === 'fran') { wantHipYaw = -0.28; wantChestYaw = -0.45; wantLean = 0.04; wantSquat = 0.84; }
        else { wantHipYaw = -0.58; wantChestYaw = -0.82; wantLean = 0.22; wantRoll = -0.06; wantSquat = 0.71; }
      } else if (pose === 'PRE_SERVE') {
        wantHipYaw = -0.22; wantChestYaw = -0.26;
        wantLean = ent.preServeAnim === 'bounce' ? 0.26 : (ent.preServeAnim === 'franRoutine' ? (ent.franPreStage === 'bounce' ? 0.22 : 0.06) : 0.16);
        wantSquat = ent.preServeAnim === 'franRoutine' ? 0.83 : 0.79;
      } else if (pose === 'AERIAL_SMASH' && ent.swing > 0) {
        const snap = Math.min(1, sProg * 1.55);
        wantHipYaw = (-0.60 + snap * 1.25) * sSign; wantChestYaw = (-1.05 + snap * 2.05) * sSign;
        wantLean = -0.26 + snap * 0.70; wantRoll = (ent.id === 'poke') ? Math.sin(sProg * Math.PI) * 0.36 * sSign : 0; wantSquat = 0.84;
      } else if (ent.swing > 0) {
        // CADENA CINÉTICA SECUENCIAL: 1) Cadera dispara primero -> 2) Pecho sigue con micro-retraso -> 3) Latigazo de brazo!
        const easeHip = 1 - Math.pow(1 - Math.min(1, sProg * 1.76), 2.7);
        const easeChest = 1 - Math.pow(1 - Math.max(0, Math.min(1, (sProg - 0.065) * 1.56)), 2.4);
        const baseTorque = st.swingStyle === 'fighter' ? 1.12 : (st.swingStyle === 'wall' ? 0.96 : (st.swingStyle === 'psychic' ? 0.88 : 1.00));
        const isNetVolley = (isHero && (ent.z || 10) < 6.4 && pose !== 'AERIAL_SMASH' && !isContrapared);
        const torque = baseTorque * (isNetVolley ? 0.64 : (rig.activePowerFactor || 1.0));
        wantHipYaw = (-0.52 * torque + easeHip * 1.08 * torque) * sSign;
        wantChestYaw = (-0.86 * torque + easeChest * 1.74 * torque) * sSign;
        wantLean = (pose === 'HIT_LOW' ? 0.46 : 0.26) + rig.reachMag * 0.16 - rig.landDip * 0.06;
        wantRoll = (view === 'back' ? rig.reachX : -rig.reachX) * 0.34;
        wantSquat = Math.max(0.54, st.idleSquat - 0.04 - rig.reachMag * 0.11 - rig.landDip * 0.12 - (pose === 'HIT_LOW' ? 0.12 : 0));
      } else if (ent._ultiPose) {
        const up = ent._ultiPose;
        if (up === 'cesar_stance') {
          wantHipYaw = -0.58 * sSign; wantChestYaw = -1.15 * sSign; wantLean = 0.34; wantRoll = 0.08 * sSign; wantSquat = 0.54;
        } else if (up === 'fran_astral') {
          wantHipYaw = Math.sin(time * 3.5) * 0.18; wantChestYaw = -wantHipYaw * 0.5; wantLean = -0.06; wantRoll = 0; wantSquat = 0.88;
        } else if (up === 'brock_drum') {
          const beat = Math.sin(time * 22);
          wantHipYaw = beat * 0.26; wantChestYaw = -beat * 0.32; wantLean = 0.22; wantRoll = beat * 0.10; wantSquat = 0.66;
        } else if (up === 'randy_spin') {
          wantHipYaw = (time * 18) % (Math.PI * 2); wantChestYaw = wantHipYaw + 0.45; wantLean = 0.38; wantRoll = 0.24; wantSquat = 0.62;
        } else if (up === 'poke_star') {
          wantHipYaw = -0.45 * sSign; wantChestYaw = -0.95 * sSign; wantLean = -0.26; wantRoll = -0.14 * sSign; wantSquat = 0.84;
        }
      } else if (isHero && ent.charge > 0.04) {
        const torque = st.swingStyle === 'fighter' ? 1.24 : (st.swingStyle === 'wall' ? 0.76 : (st.swingStyle === 'psychic' ? 0.74 : 1.06));
        wantHipYaw = -0.52 * sSign * (0.4 + ent.charge * 0.6);
        wantChestYaw = -torque * sSign * (0.45 + ent.charge * 0.55);
        wantLean = 0.24 + ent.charge * 0.14; wantSquat = Math.min(0.75, st.idleSquat) - ent.charge * 0.14 - rig.landDip * 0.10;
      } else if (pose === 'WALK') {
        // CAMINATA EN PERFIL REAL (CHAU MODO CANGREJO): gira el cuerpo hacia donde camina + personalidad única por personaje!
        const wVx = ent.vx || 0, wVz = ent.vz || 0;
        const wSpd = Math.hypot(wVx, wVz);
        let travelYaw = 0;
        if (wSpd > 0.2) {
          const worldFaceYaw = Math.atan2(-wVx, -wVz);
          travelYaw = lerpAngle(0, worldFaceYaw - baseYaw, 1);
        }
        // CAMINATA ERGUIDA Y NATURAL (ESPALDA RECTA, CERO POSE FORZADA DE PÁDEL AL ENTRAR!)
        const walkSin = Math.sin(rig.stepPhase);
        const charSway = ent.id === 'cesar' ? 0.09 : (ent.id === 'tongas' ? 0.08 : (ent.id === 'fran' ? 0.01 : (ent.id === 'brock' ? 0.05 : 0.045)));
        const charLean = ent.id === 'randy' ? 0.07 : (ent.id === 'tongas' ? -0.04 : 0.015);
        const charSquat = ent.id === 'fran' ? 0.92 : (ent.id === 'randy' ? 0.88 : 0.90);
        wantHipYaw = travelYaw + walkSin * charSway;
        wantChestYaw = travelYaw - walkSin * (charSway * 1.15);
        wantLean = charLean;
        wantRoll = walkSin * (ent.id === 'cesar' ? 0.040 : (ent.id === 'fran' ? 0.006 : 0.024));
        wantSquat = charSquat;
      } else if (spd > 0.65) {
        const isBackpedal = (locVf < -1.0 && Math.abs(locVf) > Math.abs(locVx) * 0.65);
        const brakeLean = rig.brakeDip * -0.14; // Al frenar fuerte inclina el torso en contra de la inercia!
        if (isBackpedal) {
          // Retroceso atlético mirando la bola por encima del hombro (desacoplo pelvis/pecho real!)
          wantHipYaw = clamp(-locVx * 0.06, -0.38, 0.38);
          wantChestYaw = clamp(-locVx * 0.028, -0.18, 0.18);
          wantLean = 0.09 + brakeLean;
          wantRoll = clamp(locVx * 0.018, -0.12, 0.12);
          wantSquat = Math.min(0.79, st.idleSquat) - 0.03 - rig.brakeDip * 0.08 - rig.landDip * 0.11;
        } else {
          // CAMBIO DE PERFIL REAL IZQUIERDA / DERECHA (NUNCA QUEDA TRABADO A UN SOLO PERFIL!)
          const runAngle = Math.atan2(-locVx, Math.max(2.2, locVf + 4.4));
          const profHip = ballIncoming ? (-0.42 * profSide * profWeight) : 0;
          const profChest = ballIncoming ? (-0.78 * profSide * profWeight) : 0;
          wantHipYaw = clamp(runAngle * 0.78 + profHip, -0.88, 0.88);
          wantChestYaw = clamp(runAngle * 0.56 + profChest, -0.96, 0.96);
          wantLean = 0.18 + st.runLeanBonus + Math.min(0.14, spd * 0.015) + brakeLean + (profLow ? 0.14 : (profHigh ? -0.14 : 0));
          wantRoll = clamp(locVx * 0.022, -0.16, 0.16);
          wantSquat = Math.min(0.80, st.idleSquat) - Math.min(0.06, spd * 0.005) - (ballIncoming ? 0.045 * profWeight : 0) - rig.brakeDip * 0.09 - rig.landDip * 0.11;
        }
      } else if (ent._emote === 'celebrate' && (ent._emoteT || 0) > 0) {
        // Festejo único por personaje!
        if (ent.id === 'fran') {
          wantHipYaw = Math.sin(time * 3.5) * 0.12; wantChestYaw = 0; wantLean = -0.06;
          wantSquat = st.idleSquat + 0.12 + Math.sin(time * 6) * 0.04; // Levitación zen
        } else if (ent.id === 'cesar') {
          wantHipYaw = 0; wantChestYaw = Math.sin(time * 10) * 0.14; wantLean = -0.18;
          wantSquat = st.idleSquat + 0.06; // Pose marcial de poder
        } else if (ent.id === 'randy') {
          wantHipYaw = Math.sin(time * 16) * 0.25; wantChestYaw = -wantHipYaw * 0.6; wantLean = 0.05;
          wantSquat = st.idleSquat + Math.abs(Math.sin(time * 14)) * 0.08; // Saltitos ágiles
        } else if (ent.id === 'brock') {
          wantHipYaw = Math.sin(time * 11) * 0.18; wantChestYaw = Math.cos(time * 11) * 0.15; wantLean = -0.08;
          wantSquat = st.idleSquat + 0.04; // Ritmo de batería (Magic Drum)
        } else if (ent.id === 'tongas') {
          wantHipYaw = 0.22; wantChestYaw = -0.15; wantLean = -0.14;
          wantSquat = st.idleSquat + 0.05; // Pose sobradora
        } else {
          // Poké: salto enérgico con puño arriba
          wantHipYaw = 0; wantChestYaw = Math.sin(time * 12) * 0.12; wantLean = -0.12;
          wantSquat = st.idleSquat + 0.06 + Math.abs(Math.sin(time * 11)) * 0.07;
        }
      } else if (ent._emote === 'frustrated' && (ent._emoteT || 0) > 0) {
        // Frustración única por personaje!
        if (ent.id === 'cesar') {
          wantHipYaw = -0.15; wantChestYaw = 0.20; wantLean = 0.42;
          wantSquat = st.idleSquat - 0.10 + Math.abs(Math.sin(time * 14)) * 0.03; // Golpea el aire con bronca
        } else if (ent.id === 'fran') {
          wantHipYaw = Math.sin(time * 8) * 0.10; wantChestYaw = 0; wantLean = 0.18;
          wantSquat = st.idleSquat - 0.04; // Se agarra las sienes
        } else if (ent.id === 'randy') {
          wantHipYaw = Math.sin(time * 18) * 0.22; wantChestYaw = 0; wantLean = 0.25;
          wantSquat = st.idleSquat - 0.06; // Impaciente moviendo los pies
        } else if (ent.id === 'brock') {
          wantHipYaw = 0; wantChestYaw = 0; wantLean = 0.48;
          wantSquat = st.idleSquat - 0.14; // Se desploma apoyado en la paleta
        } else if (ent.id === 'tongas') {
          wantHipYaw = 0; wantChestYaw = Math.sin(time * 22) * 0.16; wantLean = 0.30;
          wantSquat = st.idleSquat - 0.09; // Temblor de furia
        } else {
          // Poké: manos en las rodillas negando con la cabeza
          wantHipYaw = 0; wantChestYaw = Math.sin(time * 9) * 0.12; wantLean = 0.54;
          wantSquat = st.idleSquat - 0.11;
        }
      } else if (isSaiyan) {
        wantHipYaw = 0; wantChestYaw = 0; wantLean = 0.32; wantSquat = 0.68 - Math.abs(Math.sin(time * 9.0)) * 0.02;
      } else {
        // POSTURA HUMANA NATURAL: erguidos y relajados cuando la pelota está lejos; la guardia baja nace EN EL MOMENTO cuando viene la bola!
        const livePlay = !!(window.game && window.game.state === 'PLAY');
        const alertBlend = ballIncoming ? 1.0 : (livePlay ? 0.35 : 0.0);
        const relaxedSquat = Math.min(0.90, st.idleSquat + 0.11);
        const relaxedLean  = Math.max(0.02, st.idleLean * 0.32);
        wantSquat = (relaxedSquat + (st.idleSquat - relaxedSquat) * alertBlend) - Math.abs(Math.sin(time * st.idleBounceFreq + (isHero ? 0 : 1.7))) * (st.idleBounceAmp * (0.45 + alertBlend * 0.55)) - rig.brakeDip * 0.07 - rig.landDip * 0.13;
        wantLean  = relaxedLean + (st.idleLean - relaxedLean) * alertBlend;
        wantRoll  = Math.sin(time * (st.idleBounceFreq * 0.5)) * st.idleSway;
        if (ballIncoming) {
          wantHipYaw = st.idleHipYaw - 0.36 * profSide * profWeight;
          wantChestYaw = st.idleChestYaw - 0.68 * profSide * profWeight;
          wantLean = st.idleLean + (profLow ? 0.16 : (profHigh ? -0.18 : 0.06 * profWeight));
          wantSquat -= 0.055 * profWeight;
        } else if (ent.lookBall && !ent.lookBall.held) {
          const lookAngle = clamp((view === 'back' ? -(ent.lookBall.x - ent.x) : (ent.lookBall.x - ent.x)) * 0.045, -0.34, 0.34);
          wantHipYaw = lookAngle * 0.42;
          wantChestYaw = lookAngle;
        }
      }

      // Amortiguación orgánica: ágil al impactar la bola, fluida y con peso real al caminar/correr/recuperar
      const isActionFast = (ent.swing > 0.28 || ent.diveT > 0 || isContrapared);
      const hipRate   = isActionFast ? 18 : (pose === 'WALK' ? 8.5 : 11.5);
      const chestRate = isActionFast ? 21 : (pose === 'WALK' ? 9.5 : 13.5);
      const bodyRate  = isActionFast ? 17 : 11.5;
      rig.hipYaw = lerpAngle(rig.hipYaw, wantHipYaw, Math.min(1, dt * hipRate));
      rig.chestYaw = lerpAngle(rig.chestYaw, wantChestYaw, Math.min(1, dt * chestRate));
      rig.lean += (wantLean - rig.lean) * Math.min(1, dt * bodyRate);
      rig.roll += (wantRoll - rig.roll) * Math.min(1, dt * bodyRate);
      rig.squat += (wantSquat - rig.squat) * Math.min(1, dt * bodyRate);

      // FRAN PSÍQUICO: flota la mayor parte del tiempo (quieto, entrando y deslizándose!) y baja a tocar la cancha al frenar fuerte o plantar un golpe seco!
      let wantHover = 0;
      if (st.idleFloat > 0 && ent.diveT <= 0 && ent.recoverT <= 0 && !isChestBlast) {
        const franTouchingDown = (rig.brakeDip > 0.16) || (ent.charge > 0.38) || (ent.swing > 0.20 && pose !== 'AERIAL_SMASH') || isContrapared || pose === 'PRE_SERVE';
        if (franTouchingDown) {
          wantHover = 0; // Apoya las zapatillas en el césped!
        } else if (pose === 'WALK') {
          wantHover = 0.24 + Math.sin(time * 3.2) * 0.055; // Entra levitando suave!
        } else if (ent.moving) {
          wantHover = 0.20 + Math.sin(time * 4.8) * 0.050; // Se desliza flotando por la pista!
        } else {
          wantHover = 0.27 + Math.sin(time * 2.9) * 0.065; // Flotación serena y bien legible!
        }
      }
      rig.hoverY += (wantHover - (rig.hoverY || 0)) * Math.min(1, dt * (wantHover < (rig.hoverY || 0) ? 14 : 6.5));
      const idleFloat = rig.hoverY;
      const jumpY = (ent.jumpY || 0) + idleFloat;
      const breath = Math.sin(ent.breathPhase || 0) * (ent.stamina < 45 ? 0.028 : 0.012);
      const stride = Math.sin(rig.stepPhase) * rig.strideBlend;
      const strideCos = Math.cos(rig.stepPhase) * rig.strideBlend;
      const runBob = Math.abs(stride) * 0.046 * st.runBobScale;
      const pelvisY = (rig.squat + runBob) * hS + (isLevitating ? Math.sin(time * 8) * 0.06 : 0);
      const wantWeightShift = rig.strideBlend > 0.08
        ? (Math.sin(rig.stepPhase) * 0.036 * rig.strideBlend * (ent.id === 'fran' ? 0.35 : 1.0))
        : (Math.sin(time * (st.idleBounceFreq * 0.5)) * 0.018);
      rig.pelvisShiftX += (wantWeightShift - rig.pelvisShiftX) * Math.min(1, dt * 10);

      const lowerToWorld = (lx, ly, lz) => {
        const y = baseYaw + rig.hipYaw, cy = Math.cos(y), sy = Math.sin(y);
        const sx = lx + rig.pelvisShiftX;
        return { x: bodyX + sx * cy + lz * sy, y: jumpY + ly, z: bodyZ - sx * sy + lz * cy };
      };
      const upperToWorld = (lx, ly, lz) => {
        const dy = ly - pelvisY, cl = Math.cos(rig.lean), sl = Math.sin(rig.lean);
        const y1 = pelvisY + dy * cl + lz * sl, z1 = lz * cl - dy * sl;
        const cr = Math.cos(rig.roll), sr = Math.sin(rig.roll);
        const x2 = (lx + rig.pelvisShiftX) * cr + (y1 - pelvisY) * sr, y2 = pelvisY - lx * sr + (y1 - pelvisY) * cr;
        const y = baseYaw + rig.chestYaw, cy = Math.cos(y), sy = Math.sin(y);
        return { x: bodyX + x2 * cy + z1 * sy, y: jumpY + y2, z: bodyZ - x2 * sy + z1 * cy };
      };
      const worldToUpperLocal = (wx, wy, wz) => {
        const dx = wx - bodyX, dz = wz - bodyZ, y2 = wy - jumpY;
        const y = baseYaw + rig.chestYaw, cy = Math.cos(y), sy = Math.sin(y);
        const x2 = dx * cy - dz * sy, z1 = dx * sy + dz * cy;
        const cr = Math.cos(rig.roll), sr = Math.sin(rig.roll), dy2 = y2 - pelvisY;
        const lx = x2 * cr - dy2 * sr, dy1 = x2 * sr + dy2 * cr;
        const cl = Math.cos(rig.lean), sl = Math.sin(rig.lean);
        return { x: lx, y: pelvisY + (dy1 * cl - z1 * sl), z: dy1 * sl + z1 * cl };
      };

      const lHip = lowerToWorld(-0.145 * wS, pelvisY, 0), rHip = lowerToWorld(0.145 * wS, pelvisY, 0);
      const sw = isSaiyan ? 0.34 : (isWallBlock ? 0.38 : st.stanceW);
      let lFootLoc = { x: -sw, y: 0.08 * hS, z: 0.04 }, rFootLoc = { x: sw, y: 0.08 * hS, z: -0.04 };
      let lToeY = 0.04 * hS, rToeY = 0.04 * hS;
      let lFootPivot = false, rFootPivot = false;

      if (isChestBlast) { lFootLoc = { x: -0.26, y: 0.25 * hS, z: -0.35 }; rFootLoc = { x: 0.26, y: 0.18 * hS, z: -0.25 }; }
      else if (isKneeSlide) { lFootLoc = { x: -0.20, y: 0.12 * hS, z: 0.50 * hS }; rFootLoc = { x: 0.22, y: 0.10 * hS, z: 0.46 * hS }; }
      else if (isLevitating || idleFloat > 0.08) {
        // Piernas relajadas en levitación psíquica (puntas ligeramente hacia abajo, inclinándose con el desplazamiento!)
        const glideTiltZ = clamp(locVf * 0.032, -0.22, 0.26);
        const glideTiltX = clamp(-locVx * 0.022, -0.16, 0.16);
        lFootLoc = { x: -0.16 + glideTiltX, y: (0.14 + Math.sin(time * 3.2) * 0.035) * hS, z: 0.12 + glideTiltZ };
        rFootLoc = { x:  0.18 + glideTiltX, y: (0.21 + Math.cos(time * 3.2) * 0.035) * hS, z: -0.05 + glideTiltZ };
        lToeY = Math.max(0.03 * hS, lFootLoc.y - 0.065 * hS);
        rToeY = Math.max(0.03 * hS, rFootLoc.y - 0.065 * hS);
      }
      else if (ent.diveT > 0 && !isLeafDash) { lFootLoc = { x: -0.16, y: 0.14 * hS, z: 0.58 * hS }; rFootLoc = { x: 0.18, y: 0.10 * hS, z: 0.42 * hS }; }
      else if (ent.swing > 0.05 || isContrapared) {
        // PIVOTE REAL SIN SALTITO: la punta trasera queda CLAVADA en el piso (y = 0.035),
        // solo se eleva sutilmente el talón acompañando la transferencia de peso!
        const pivotWave = Math.sin(Math.min(1, sProg * 1.25) * Math.PI);
        const heelLift = 0.055 * pivotWave * hS;
        const lungeSpread = (0.25 + rig.reachMag * 0.18) * hS;
        if (sSign > 0) {
          lFootLoc = { x: -0.25 - rig.reachMag * 0.08, y: 0.075 * hS, z: -lungeSpread };
          rFootLoc = { x:  0.24 + rig.reachMag * 0.10, y: 0.075 * hS + heelLift, z: 0.22 * hS };
          lToeY = 0.035 * hS;
          rToeY = 0.035 * hS; // Punta siempre en el césped!
          rFootPivot = heelLift > 0.025;
        } else {
          rFootLoc = { x:  0.25 + rig.reachMag * 0.08, y: 0.075 * hS, z: -lungeSpread };
          lFootLoc = { x: -0.24 - rig.reachMag * 0.10, y: 0.075 * hS + heelLift, z: 0.22 * hS };
          lToeY = 0.035 * hS; // Punta siempre en el césped!
          rToeY = 0.035 * hS;
          lFootPivot = heelLift > 0.025;
        }
      } else if (rig.strideBlend > 0.05) {
        const isSidestep = (pose !== 'WALK') && Math.abs(locVx) > Math.abs(locVf) * 0.92;
        if (isSidestep) {
          // Paso lateral real de pádel (abre y junta piernas sin girar el cuerpo de costado!)
          const latWave = Math.abs(stride);
          const sDir = Math.sign(locVx) || 1;
          const openW = (0.17 + latWave * 0.22) * hS;
          const liftLead  = Math.max(0, strideCos) * 0.12 * hS;
          const liftTrail = Math.max(0, -strideCos) * 0.11 * hS;
          lFootLoc = { x: -openW + sDir * 0.04 * latWave, y: 0.075 * hS + (sDir < 0 ? liftLead : liftTrail), z: 0.03 * stride };
          rFootLoc = { x:  openW + sDir * 0.04 * latWave, y: 0.075 * hS + (sDir > 0 ? liftLead : liftTrail), z: -0.03 * stride };
          lToeY = Math.max(0.035 * hS, lFootLoc.y - 0.038 * hS);
          rToeY = Math.max(0.035 * hS, rFootLoc.y - 0.038 * hS);
        } else {
          // Carrera frontal / diagonal / retroceso con rodado real de tobillo (talón -> planta -> punta)
          const backDir = (locVf < -1.0 && Math.abs(locVf) > Math.abs(locVx) * 0.65) ? -1 : 1;
          const amp = Math.min(0.46, (0.18 + spd * 0.028) * st.runStrideScale) * hS * (backDir < 0 ? 0.76 : 1.0);
          const liftL = Math.max(0, strideCos) * (backDir < 0 ? 0.14 : 0.19) * st.runBobScale * hS;
          const liftR = Math.max(0, -strideCos) * (backDir < 0 ? 0.14 : 0.19) * st.runBobScale * hS;
          lFootLoc = { x: -0.19, y: 0.078 * hS + liftL, z: -stride * amp * backDir };
          rFootLoc = { x:  0.19, y: 0.078 * hS + liftR, z:  stride * amp * backDir };
          // Punta acompaña la fase: despega más baja que el talón en el empuje, apunta adelante al apoyar
          lToeY = Math.max(0.035 * hS, lFootLoc.y - (0.042 + Math.max(0, -stride) * 0.018) * hS);
          rToeY = Math.max(0.035 * hS, rFootLoc.y - (0.042 + Math.max(0,  stride) * 0.018) * hS);
        }
      } else if (ent.charge > 0.05) {
        lFootLoc = { x: -0.28, y: 0.08 * hS, z: -0.20 * sSign * hS };
        rFootLoc = { x:  0.28, y: 0.08 * hS, z:  0.20 * sSign * hS };
      } else if (pose === 'PRE_SERVE' || isTossPose) {
        lFootLoc = { x: -0.22, y: 0.08 * hS, z: -0.18 * hS };
        rFootLoc = { x:  0.22, y: 0.08 * hS, z:  0.18 * hS };
      } else if (ent.id === 'randy') {
        lFootLoc = { x: -0.24, y: 0.08 * hS, z: -0.11 };
        rFootLoc = { x:  0.24, y: 0.08 * hS, z:  0.11 };
      }

      // Suavizado continuo de pies (elimina los saltos bruscos de 1 frame al cambiar entre caminar, correr, paso lateral y golpe!)
      const footAlpha = Math.min(1, dt * (ent.swing > 0.25 || ent.diveT > 0 ? 22 : 14));
      if (!rig.curLFoot) {
        rig.curLFoot = { ...lFootLoc }; rig.curRFoot = { ...rFootLoc };
        rig.curLToeY = lToeY; rig.curRToeY = rToeY;
      } else {
        rig.curLFoot = lerpV3(rig.curLFoot, lFootLoc, footAlpha);
        rig.curRFoot = lerpV3(rig.curRFoot, rFootLoc, footAlpha);
        rig.curLToeY += (lToeY - rig.curLToeY) * footAlpha;
        rig.curRToeY += (rToeY - rig.curRToeY) * footAlpha;
      }
      const lAnkle = lowerToWorld(rig.curLFoot.x, rig.curLFoot.y, rig.curLFoot.z);
      const rAnkle = lowerToWorld(rig.curRFoot.x, rig.curRFoot.y, rig.curRFoot.z);
      const lToe = lowerToWorld(rig.curLFoot.x - 0.042 * hS, rig.curLToeY, rig.curLFoot.z - 0.19 * hS);
      const rToe = lowerToWorld(rig.curRFoot.x + 0.042 * hS, rig.curRToeY, rig.curRFoot.z - 0.19 * hS);

      const hipYawW = baseYaw + rig.hipYaw;
      const kneePoleL = { x: -Math.sin(hipYawW) - Math.cos(hipYawW) * 0.22, y: 0.08, z: -Math.cos(hipYawW) + Math.sin(hipYawW) * 0.22 };
      const kneePoleR = { x: -Math.sin(hipYawW) + Math.cos(hipYawW) * 0.22, y: 0.08, z: -Math.cos(hipYawW) - Math.sin(hipYawW) * 0.22 };
      const lKnee = solveIK3D(lHip, lAnkle, 0.45 * hS, 0.44 * hS, kneePoleL);
      const rKnee = solveIK3D(rHip, rAnkle, 0.45 * hS, 0.44 * hS, kneePoleR);

      const shY = pelvisY + 0.50 * hS + breath, shHalfW = 0.235 * wS;
      const lSh = upperToWorld(-shHalfW, shY, 0), rSh = upperToWorld(shHalfW, shY, 0);
      const neck = upperToWorld(0, shY + 0.06 * hS, 0), headC = upperToWorld(0, shY + 0.225 * hS, -0.02);

      let rHandLoc = { x: st.idleRHand.x, y: pelvisY + st.idleRHand.y * hS, z: st.idleRHand.z };
      let lHandLoc = { x: st.idleLHand.x, y: pelvisY + st.idleLHand.y * hS, z: st.idleLHand.z };
      let padDirLoc = { ...st.idlePadDir }, padFaceUp = false;

      if (isSaiyan && !ent.moving && ent.swing <= 0 && !isChestBlast) {
        const vib = Math.sin(time * 42) * 0.012;
        rHandLoc = { x: 0.30 + vib, y: pelvisY + 0.22 * hS, z: -0.26 };
        lHandLoc = { x: -0.34 - vib, y: pelvisY + 0.16 * hS, z: -0.20 };
        padDirLoc = { x: 0.20, y: 0.78, z: -0.58 };
      } else if (st.idleDrum && !ent.moving && ent.swing <= 0 && pose === 'IDLE') {
        const beat = Math.abs(Math.sin(time * 7.4));
        rHandLoc.y += beat * 0.07; lHandLoc.y += Math.abs(Math.cos(time * 7.4)) * 0.06;
        padDirLoc = { x: -0.14, y: 0.65 + beat * 0.30, z: -0.68 };
      } else if (!ent.moving && ent.swing <= 0 && ent.charge <= 0.04 && pose === 'IDLE') {
        padDirLoc.x += Math.sin(time * 3.2) * 0.12;
      }

      if (ent._emoteT > 0) ent._emoteT = Math.max(0, ent._emoteT - dt);
      if (isChestBlast) {
        rHandLoc = { x: 0.44, y: shY + 0.10, z: -0.30 }; lHandLoc = { x: -0.44, y: shY + 0.10, z: -0.30 }; padDirLoc = { x: 0.5, y: 0.7, z: -0.5 };
      } else if (ent._emote === 'celebrate' && (ent._emoteT || 0) > 0) {
        const pump = Math.sin(time * 12) * 0.10;
        if (ent.id === 'brock') {
          // Air-drumming de victoria!
          const dL = Math.sin(time * 18) * 0.16, dR = Math.cos(time * 18) * 0.16;
          rHandLoc = { x: 0.34, y: shY - 0.06 * hS + dR, z: -0.36 };
          lHandLoc = { x: -0.34, y: shY - 0.06 * hS + dL, z: -0.36 };
          padDirLoc = { x: 0.1, y: 0.4 + dR, z: -0.85 };
        } else if (ent.id === 'cesar') {
          // Doble flexión marcial de fuerza!
          rHandLoc = { x: 0.44, y: shY + 0.18 * hS, z: -0.14 };
          lHandLoc = { x: -0.44, y: shY + 0.18 * hS, z: -0.14 };
          padDirLoc = { x: 0.25, y: 0.92, z: -0.20 };
        } else if (ent.id === 'fran') {
          // Meditación psíquica con manos abiertas
          rHandLoc = { x: 0.38, y: shY - 0.04 * hS + Math.sin(time * 6) * 0.05, z: -0.22 };
          lHandLoc = { x: -0.38, y: shY - 0.04 * hS + Math.sin(time * 6) * 0.05, z: -0.22 };
          padDirLoc = { x: 0.0, y: 0.95, z: -0.25 };
        } else if (ent.id === 'randy') {
          // Shadow-boxing ágil
          const jab = Math.sin(time * 20) * 0.18;
          rHandLoc = { x: 0.30, y: shY + 0.14 * hS, z: -0.24 - Math.max(0, jab) };
          lHandLoc = { x: -0.30, y: shY + 0.14 * hS, z: -0.24 - Math.max(0, -jab) };
          padDirLoc = { x: 0.15, y: 0.85, z: -0.45 };
        } else {
          // Poké y Tongas: puño en alto festejando
          rHandLoc = { x: 0.32, y: shY + (0.38 + pump) * hS, z: -0.18 };
          lHandLoc = { x: -0.34, y: shY + (0.26 - pump) * hS, z: -0.18 };
          padDirLoc = { x: 0.12, y: 0.96, z: -0.22 };
        }
      } else if (ent._emote === 'frustrated' && (ent._emoteT || 0) > 0) {
        if (ent.id === 'fran') {
          // Manos a la cabeza / sienes
          rHandLoc = { x: 0.24, y: shY + 0.26 * hS, z: -0.12 };
          lHandLoc = { x: -0.24, y: shY + 0.26 * hS, z: -0.12 };
          padDirLoc = { x: 0.3, y: 0.5, z: -0.7 };
        } else if (ent.id === 'cesar') {
          // Sacude la paleta hacia abajo con rabia
          const slam = Math.abs(Math.sin(time * 14)) * 0.18;
          rHandLoc = { x: 0.32, y: pelvisY - (0.04 + slam) * hS, z: -0.30 };
          lHandLoc = { x: -0.32, y: pelvisY + 0.05 * hS, z: -0.22 };
          padDirLoc = { x: 0.1, y: -0.92, z: -0.35 };
        } else {
          rHandLoc = { x: 0.24, y: pelvisY - 0.14 * hS, z: -0.32 };
          lHandLoc = { x: -0.24, y: pelvisY - 0.14 * hS, z: -0.32 };
          padDirLoc = { x: 0.20, y: -0.78, z: -0.58 };
        }
      } else if (isContrapared) {
        // Barrido ascendente hacia el vidrio trasero (contrapared argentina)
        const cpEase = Math.min(1, sProg * 1.4);
        rHandLoc = lerpV3({ x: 0.34, y: pelvisY + 0.08 * hS, z: -0.32 }, { x: 0.12, y: shY + 0.36 * hS, z: -0.42 }, cpEase);
        lHandLoc = { x: -0.34, y: pelvisY + 0.26 * hS, z: -0.12 };
        padDirLoc = { x: 0.15, y: 0.92, z: -0.35 };
      } else if (isWallBlock) {
        rHandLoc = { x: 0.04, y: pelvisY + 0.34 * hS, z: -0.46 }; lHandLoc = { x: -0.06, y: pelvisY + 0.32 * hS, z: -0.44 }; padDirLoc = { x: -0.10, y: 0.96, z: -0.22 };
      } else if (isKneeSlide) {
        const dSign = view === 'back' ? ent.diveDir : -ent.diveDir;
        rHandLoc = { x: dSign * 0.44, y: pelvisY + 0.18 * hS, z: -0.54 };
        lHandLoc = { x: -dSign * 0.36, y: pelvisY + 0.26 * hS, z: -0.14 };
        padDirLoc = { x: dSign * 0.46, y: 0.36, z: -0.82 };
      } else if (ent.diveT > 0 && !isLeafDash) {
        const dSign = view === 'back' ? ent.diveDir : -ent.diveDir;
        rHandLoc = { x: dSign * 0.40, y: pelvisY + 0.44 * hS, z: -0.62 };
        lHandLoc = { x: -dSign * 0.34, y: pelvisY + 0.08 * hS, z: 0.08 };
        padDirLoc = { x: dSign * 0.30, y: 0.22, z: -0.94 };
        padFaceUp = true;
      } else if (isTossPose) {
        if (ent.id === 'fran') { rHandLoc = { x: 0.34, y: pelvisY + 0.28 * hS, z: 0.16 }; lHandLoc = { x: -0.34, y: shY + 0.04, z: -0.40 }; padDirLoc = { x: 0.45, y: 0.52, z: 0.72 }; }
        else { rHandLoc = { x: 0.38, y: pelvisY + 0.16 * hS, z: 0.26 }; lHandLoc = { x: -0.34, y: pelvisY + 0.26 * hS, z: -0.40 }; padDirLoc = { x: 0.48, y: 0.18, z: 0.85 }; }
      } else if (pose === 'PRE_SERVE') {
        const ps = ent.preServeNorm || 0;
        if (ent.preServeAnim === 'bounce') {
          rHandLoc = { x: 0.30, y: pelvisY + 0.18 * hS, z: -0.30 };
          lHandLoc = { x: -0.40, y: pelvisY + (0.04 + ps * 0.24) * hS, z: -0.34 };
          padDirLoc = { x: 0.08, y: 0.76, z: -0.64 };
        } else if (ent.preServeAnim === 'franRoutine') {
          const stg = ent.franPreStage || 'hover';
          rHandLoc = { x: 0.26, y: pelvisY + 0.18 * hS, z: -0.28 };
          if (stg === 'catch') lHandLoc = { x: -0.38, y: pelvisY + 0.20 * hS, z: -0.36 };
          else if (stg === 'bounce') lHandLoc = { x: -0.40, y: pelvisY + (0.04 + ps * 0.22) * hS, z: -0.36 };
          else if (stg === 'lift') lHandLoc = { x: -0.38, y: pelvisY + (0.24 + ps * 0.26) * hS, z: -0.38 };
          else lHandLoc = { x: -0.38, y: shY + 0.04 + Math.sin(time * 4) * 0.03, z: -0.38 };
          padDirLoc = { x: 0.08, y: 0.88, z: -0.46 };
        } else if (ent.preServeAnim === 'juggle') {
          const dip = Math.max(0, 1 - ps * 3.2) * 0.08;
          rHandLoc = { x: 0.38, y: pelvisY + 0.18 * hS - dip, z: -0.36 };
          lHandLoc = { x: -0.28, y: pelvisY + 0.22 * hS, z: -0.24 };
          padDirLoc = { x: 0.26, y: 0.06, z: -0.96 }; padFaceUp = true;
        } else if (ent.preServeAnim === 'drum') {
          const dip = Math.max(0, 1 - ps * 2.8) * 0.06;
          rHandLoc = { x: 0.36, y: pelvisY + 0.20 * hS - dip, z: -0.36 };
          lHandLoc = { x: -0.28, y: pelvisY + 0.22 * hS + dip, z: -0.30 };
          padDirLoc = { x: 0.18, y: 0.10, z: -0.97 }; padFaceUp = true;
        } else {
          const dip = Math.max(0, 1 - ps * 2.6) * 0.06;
          rHandLoc = { x: 0.36, y: pelvisY + 0.20 * hS, z: -0.28 };
          lHandLoc = { x: -0.40, y: pelvisY + 0.20 * hS - dip, z: -0.30 };
          const spA = ent.preServeSpin || 0;
          padDirLoc = { x: Math.cos(spA) * 0.35, y: Math.sin(spA), z: -Math.cos(spA) * 0.88 };
        }
      } else if (pose === 'AERIAL_SMASH' && ent.swing > 0) {
        const sw = Math.min(1, sProg * 1.45);
        const snap = Math.sin(Math.min(1, sProg * 2.2) * Math.PI) * 0.35;
        rHandLoc = lerpV3({ x: 0.18, y: shY + 0.46 * hS, z: -0.28 }, { x: -0.28, y: pelvisY + 0.10 * hS, z: -0.38 }, sw);
        rHandLoc.z -= Math.sin(sw * Math.PI) * 0.24;
        lHandLoc = { x: -0.26, y: shY + (0.18 - sw * 0.36) * hS, z: -0.26 };
        padDirLoc = { x: -0.12 - sw * 0.38, y: 0.96 - sw * 1.55 - snap, z: -0.32 - sw * 0.62 };
      } else if (ent.swing > 0) {
        let contactHand;
        if (ent.contactWorld) {
          const cLoc = worldToUpperLocal(ent.contactWorld.x, ent.contactWorld.y, ent.contactWorld.z);
          const dx = cLoc.x - shHalfW, dy = cLoc.y - shY, dz = cLoc.z, d = Math.hypot(dx, dy, dz) || 1;
          const maxR = (0.58 + rig.reachMag * 0.16) * hS, sc = d > maxR ? (maxR / d) : 1;
          contactHand = {
            x: shHalfW + dx * sc * 0.92,
            y: clamp(shY + dy * sc * 0.92, pelvisY - 0.36 * hS, shY + 0.48 * hS),
            z: Math.min(-0.18, dz * sc * 0.88)
          };
        } else {
          contactHand = { x: sSign * 0.42, y: pelvisY + (0.22 + (pose === 'HIT_LOW' ? -0.30 : 0)) * hS, z: -0.38 };
        }

        let followHand;
        if (sSign > 0) {
          followHand = st.swingStyle === 'fighter' ? { x: -0.16, y: shY + 0.04 * hS, z: -0.40 }
                     : st.swingStyle === 'wall'    ? { x: -0.06, y: pelvisY + 0.36 * hS, z: -0.40 }
                     : { x: -0.14, y: shY + 0.14 * hS, z: -0.38 };
        } else {
          followHand = st.swingStyle === 'wall' ? { x: 0.28, y: pelvisY + 0.36 * hS, z: -0.36 } : { x: 0.44, y: shY + 0.14 * hS, z: -0.28 };
        }

        const ease = 1 - Math.pow(1 - clamp((sProg - 0.06) / 0.88, 0, 1), 2.2);
        if (isSliceSwing) {
          // CORTADA / VÍBORA (C): tajo diagonal de arriba hacia abajo con cara abierta
          const startS = { x: sSign * 0.44, y: shY + 0.24 * hS, z: -0.12 };
          const endS   = { x: sSign > 0 ? -0.12 : 0.38, y: pelvisY + 0.04 * hS, z: -0.46 };
          rHandLoc = lerpV3(startS, endS, ease);
          lHandLoc = { x: -0.36, y: pelvisY + 0.30 * hS, z: -0.10 + ease * 0.28 };
          padDirLoc = lerpV3({ x: sSign * 0.55, y: 0.65, z: -0.52 }, { x: sSign > 0 ? -0.32 : 0.55, y: 0.22, z: -0.90 }, ease);
          padFaceUp = true;
        } else if (isLobSwing) {
          // GLOBITO (Q): cuchara baja elevando la paleta bien arriba
          const startL = { x: sSign * 0.36, y: pelvisY - 0.12 * hS, z: -0.30 };
          const endL   = { x: sSign > 0 ? -0.08 : 0.24, y: shY + 0.44 * hS, z: -0.42 };
          rHandLoc = lerpV3(startL, endL, ease);
          lHandLoc = { x: -0.34, y: pelvisY + (0.18 + ease * 0.18) * hS, z: -0.18 + ease * 0.22 };
          padDirLoc = lerpV3({ x: sSign * 0.42, y: -0.10, z: -0.90 }, { x: sSign * 0.12, y: 0.96, z: -0.24 }, ease);
          padFaceUp = true;
        } else {
          if (isPowerSwing) {
            followHand = sSign > 0
              ? { x: -0.20, y: shY + 0.22 * hS, z: -0.38 }
              : { x:  0.48, y: shY + 0.22 * hS, z: -0.28 };
          }
          rHandLoc = lerpV3(contactHand, followHand, ease); rHandLoc.z -= Math.sin(ease * Math.PI) * (isPowerSwing ? 0.24 : 0.18);

          const stretchOneHand = rig.reachMag > 0.32 || isPowerSwing;
          if (sSign < 0 && st.twoHandBH && !stretchOneHand) {
            lHandLoc = { x: rHandLoc.x - 0.06, y: rHandLoc.y + 0.04, z: rHandLoc.z + 0.03 };
          } else if (sSign < 0 || stretchOneHand) {
            lHandLoc = { x: -0.42 - rig.reachMag * 0.14, y: pelvisY + 0.32 * hS, z: 0.22 + ease * 0.28 };
          } else {
            lHandLoc = { x: -0.34, y: pelvisY + (0.26 + ease * 0.08) * hS, z: -0.22 + ease * 0.32 };
          }

          const wristSnap = Math.sin(Math.min(1, sProg * 2.4) * Math.PI) * 0.38 * sSign;
          const cPad = sSign > 0 ? { x: 0.72, y: 0.18, z: -0.74 } : { x: -0.72, y: 0.18, z: -0.74 };
          const fPad = sSign > 0 ? { x: -0.86, y: 0.64, z: -0.18 } : { x: 0.86, y: 0.66, z: -0.18 };
          padDirLoc = lerpV3(cPad, fPad, ease);
          padDirLoc.x -= wristSnap;
          padDirLoc.z -= Math.abs(wristSnap) * 0.45;
        }
      } else if (ent._ultiPose) {
        const up = ent._ultiPose;
        if (up === 'cesar_stance') {
          rHandLoc = { x: 0.46, y: pelvisY + 0.10 * hS, z: 0.34 };
          lHandLoc = { x: -0.26, y: shY + 0.04 * hS, z: -0.46 };
          padDirLoc = { x: 0.62, y: 0.14, z: 0.78 };
        } else if (up === 'fran_astral') {
          rHandLoc = { x: 0.42, y: shY + 0.04 * hS, z: -0.20 };
          lHandLoc = { x: -0.42, y: shY + 0.10 * hS, z: -0.28 };
          padDirLoc = { x: 0.12, y: 0.96, z: -0.24 };
        } else if (up === 'brock_drum') {
          const tap = Math.sin(time * 24) * 0.18;
          rHandLoc = { x: 0.32, y: pelvisY + (0.20 + tap) * hS, z: -0.38 };
          lHandLoc = { x: -0.32, y: pelvisY + (0.20 - tap) * hS, z: -0.36 };
          padDirLoc = { x: 0.08, y: 0.25 + tap * 2.2, z: -0.88 };
        } else if (up === 'randy_spin') {
          rHandLoc = { x: 0.48, y: pelvisY + 0.24 * hS, z: -0.20 };
          lHandLoc = { x: -0.44, y: pelvisY + 0.26 * hS, z: 0.18 };
          padDirLoc = { x: 0.78, y: 0.18, z: -0.60 };
        } else if (up === 'poke_star') {
          rHandLoc = { x: 0.32, y: shY + 0.44 * hS, z: -0.10 };
          lHandLoc = { x: -0.32, y: shY + 0.36 * hS, z: -0.32 };
          padDirLoc = { x: 0.18, y: 0.96, z: -0.18 };
        }
      } else if (isHero && ent.charge > 0.04) {
        const c = ent.charge, extra = ent.id === 'cesar' ? 0.14 : 0;
        const cType = ent.chargeType || 'topspin';
        if (cType === 'slice') {
          rHandLoc = { x: sSign * (0.38 + c * 0.10), y: shY + (0.14 + c * 0.14) * hS, z: 0.02 + c * 0.14 };
          lHandLoc = { x: -0.24, y: pelvisY + 0.34 * hS, z: -0.36 };
          padDirLoc = { x: sSign * 0.50, y: 0.72, z: 0.48 }; padFaceUp = true;
        } else if (cType === 'lob') {
          rHandLoc = { x: sSign * (0.32 + c * 0.08), y: pelvisY - (0.04 + c * 0.10) * hS, z: -0.06 + c * 0.14 };
          lHandLoc = { x: -0.24, y: pelvisY + 0.24 * hS, z: -0.34 };
          padDirLoc = { x: sSign * 0.44, y: 0.08, z: -0.88 }; padFaceUp = true;
        } else if (sSign > 0) {
          rHandLoc = { x: 0.34 + c * (0.12 + extra), y: pelvisY + 0.18 * hS, z: 0.05 + c * 0.28 };
          lHandLoc = { x: -0.20, y: pelvisY + 0.34 * hS, z: -0.40 - c * 0.10 };
          padDirLoc = { x: 0.45 + c * 0.22, y: 0.36 - c * 0.10, z: 0.82 };
        } else {
          rHandLoc = { x: -0.28 - c * 0.08, y: pelvisY + 0.18 * hS, z: 0.02 + c * 0.24 };
          lHandLoc = st.twoHandBH ? { x: -0.34 - c * 0.08, y: pelvisY + 0.22 * hS, z: 0.04 + c * 0.24 } : { x: -0.26, y: pelvisY + 0.30 * hS, z: -0.30 };
          padDirLoc = { x: -0.55 - c * 0.20, y: 0.35, z: 0.78 };
        }
      } else if (pose === 'WALK') {
        // Brazos en la caminata de entrada con personalidad única para cada personaje!
        if (ent.id === 'brock') {
          const drumTap = Math.abs(Math.sin(time * 7.8));
          rHandLoc = { x: 0.30, y: pelvisY + (0.14 + drumTap * 0.08) * hS, z: -0.22 };
          lHandLoc = { x: -0.28, y: pelvisY + (0.12 + stride * 0.06) * hS, z: -0.14 - stride * 0.12 };
          padDirLoc = { x: 0.06, y: 0.25 + drumTap * 0.45, z: -0.86 };
        } else if (ent.id === 'cesar') {
          rHandLoc = { x: 0.35, y: pelvisY + (0.08 - stride * 0.07) * hS, z: -0.06 + stride * 0.18 };
          lHandLoc = { x: -0.35, y: pelvisY + (0.10 + stride * 0.07) * hS, z: -0.06 - stride * 0.18 };
          padDirLoc = { x: 0.22, y: -0.35, z: -0.88 };
        } else if (ent.id === 'fran') {
          rHandLoc = { x: 0.26, y: pelvisY + 0.14 * hS, z: -0.18 };
          lHandLoc = { x: -0.26, y: pelvisY + 0.18 * hS, z: -0.20 };
          padDirLoc = { x: 0.05, y: 0.65, z: -0.74 };
        } else if (ent.id === 'randy') {
          rHandLoc = { x: 0.30, y: pelvisY + (0.18 - stride * 0.08) * hS, z: -0.18 + stride * 0.22 };
          lHandLoc = { x: -0.30, y: pelvisY + (0.20 + stride * 0.09) * hS, z: -0.16 - stride * 0.24 };
          padDirLoc = { x: 0.18, y: 0.55, z: -0.80 };
        } else if (ent.id === 'tongas') {
          rHandLoc = { x: 0.32, y: pelvisY + (0.02 - stride * 0.04) * hS, z: -0.04 + stride * 0.12 };
          lHandLoc = { x: -0.30, y: pelvisY + (0.06 + stride * 0.05) * hS, z: -0.04 - stride * 0.12 };
          padDirLoc = { x: 0.25, y: -0.68, z: -0.66 };
        } else {
          rHandLoc = { x: 0.29, y: pelvisY + (0.08 - stride * 0.06) * hS, z: -0.10 + stride * 0.16 };
          lHandLoc = { x: -0.29, y: pelvisY + (0.10 + stride * 0.06) * hS, z: -0.08 - stride * 0.16 };
          padDirLoc = { x: 0.12, y: -0.38, z: -0.88 };
        }
      } else if (ent.moving || isLeafDash) {
        // Brazo libre como contrapeso real (se abre al frenar fuerte y señala la bola si viene un globo!)
        const armSwing = ent.id === 'fran' ? 0.06 : 0.22;
        const highBallIncoming = !!(liveBall && !liveBall.held && liveBall.y > 2.6 && ((isHero && liveBall.vz > 0) || (!isHero && liveBall.vz < 0)));
        const brakeFlare = rig.brakeDip * 0.22;
        // Cambio natural de paleta entre derecha e izquierda al desplazarse (Drive vs Revés!)
        const leftShift = clamp(-locVx / 6.0, 0, 1);
        rHandLoc = { x: 0.32 - leftShift * 0.42, y: pelvisY + (0.20 - stride * (armSwing * 0.35)) * hS, z: -0.26 + stride * (armSwing * 0.55) };
        lHandLoc = highBallIncoming
          ? { x: -0.26, y: shY + 0.34 * hS, z: -0.36 }
          : { x: -0.28 - brakeFlare + leftShift * 0.06, y: pelvisY + (0.22 + brakeFlare * 0.3 + stride * (armSwing * 0.45)) * hS, z: -0.24 - stride * armSwing };
        padDirLoc = { x: 0.24 - leftShift * 0.66, y: 0.76, z: -0.58 };
        if (ballIncoming && profWeight > 0.25) {
          const pw = profWeight;
          if (profHigh) {
            rHandLoc = lerpV3(rHandLoc, { x: 0.36, y: shY + 0.26 * hS, z: 0.14 }, pw * 0.85);
            lHandLoc = lerpV3(lHandLoc, { x: -0.24, y: shY + 0.38 * hS, z: -0.38 }, pw * 0.88);
            padDirLoc = lerpV3(padDirLoc, { x: 0.25, y: 0.94, z: 0.25 }, pw * 0.85);
          } else if (profSide > 0) {
            rHandLoc = lerpV3(rHandLoc, { x: 0.42, y: pelvisY + (profLow ? 0.04 : 0.20) * hS, z: 0.16 }, pw * 0.80);
            lHandLoc = lerpV3(lHandLoc, { x: -0.22, y: pelvisY + 0.32 * hS, z: -0.38 }, pw * 0.75);
            padDirLoc = lerpV3(padDirLoc, { x: 0.56, y: profLow ? 0.12 : 0.38, z: 0.76 }, pw * 0.80);
            if (profLow) padFaceUp = true;
          } else {
            rHandLoc = lerpV3(rHandLoc, { x: -0.26, y: pelvisY + (profLow ? 0.06 : 0.22) * hS, z: 0.12 }, pw * 0.80);
            lHandLoc = lerpV3(lHandLoc, st.twoHandBH ? { x: -0.32, y: pelvisY + 0.24 * hS, z: 0.14 } : { x: -0.26, y: pelvisY + 0.30 * hS, z: -0.28 }, pw * 0.75);
            padDirLoc = lerpV3(padDirLoc, { x: -0.58, y: profLow ? 0.14 : 0.36, z: 0.74 }, pw * 0.80);
            if (profLow) padFaceUp = true;
          }
        }
      } else if (ballIncoming && profWeight > 0.25 && pose === 'IDLE') {
        const pw = profWeight;
        if (profHigh) {
          rHandLoc = lerpV3(rHandLoc, { x: 0.34, y: shY + 0.28 * hS, z: 0.16 }, pw * 0.88);
          lHandLoc = lerpV3(lHandLoc, { x: -0.24, y: shY + 0.40 * hS, z: -0.38 }, pw * 0.90);
          padDirLoc = lerpV3(padDirLoc, { x: 0.22, y: 0.95, z: 0.22 }, pw * 0.88);
        } else if (profSide > 0) {
          rHandLoc = lerpV3(rHandLoc, { x: 0.42, y: pelvisY + (profLow ? 0.04 : 0.19) * hS, z: 0.18 }, pw * 0.82);
          lHandLoc = lerpV3(lHandLoc, { x: -0.22, y: pelvisY + 0.32 * hS, z: -0.38 }, pw * 0.78);
          padDirLoc = lerpV3(padDirLoc, { x: 0.56, y: profLow ? 0.12 : 0.36, z: 0.78 }, pw * 0.82);
          if (profLow) padFaceUp = true;
        } else {
          rHandLoc = lerpV3(rHandLoc, { x: -0.28, y: pelvisY + (profLow ? 0.06 : 0.22) * hS, z: 0.14 }, pw * 0.82);
          lHandLoc = lerpV3(lHandLoc, st.twoHandBH ? { x: -0.34, y: pelvisY + 0.24 * hS, z: 0.16 } : { x: -0.26, y: pelvisY + 0.30 * hS, z: -0.28 }, pw * 0.78);
          padDirLoc = lerpV3(padDirLoc, { x: -0.60, y: profLow ? 0.14 : 0.36, z: 0.76 }, pw * 0.82);
          if (profLow) padFaceUp = true;
        }
      }

      const armReachScale = 1 + rig.reachMag * 0.14;
      const maxRArm = 0.565 * hS * armReachScale;
      const maxLArm = 0.565 * hS;
      const clampHandToSh = (sh, h, maxL) => {
        const dx = h.x - sh.x, dy = h.y - sh.y, dz = h.z - sh.z, d = Math.hypot(dx, dy, dz);
        if (d > maxL && d > 0.0001) { const sc = maxL / d; return { x: sh.x + dx * sc, y: sh.y + dy * sc, z: sh.z + dz * sc }; }
        return h;
      };
      // Suavizado continuo de brazos y muñeca (rápido al impactar para contacto exacto, sedoso en transiciones y recuperación!)
      const handRate = (ent.swing > 0.32 || isTossPose || ent.diveT > 0) ? 28 : (pose === 'PRE_SERVE' ? 20 : 12.5);
      const padRate  = (ent.swing > 0.32 || isTossPose || ent.diveT > 0) ? 24 : 10.5; // Micro-inercia de muñeca en la paleta!
      const handAlpha = Math.min(1, dt * handRate);
      const padAlpha  = Math.min(1, dt * padRate);
      if (!rig.curRHand) {
        rig.curRHand = { ...rHandLoc }; rig.curLHand = { ...lHandLoc }; rig.curPadDir = { ...padDirLoc };
      } else {
        rig.curRHand = lerpV3(rig.curRHand, rHandLoc, handAlpha);
        rig.curLHand = lerpV3(rig.curLHand, lHandLoc, handAlpha);
        rig.curPadDir = lerpV3(rig.curPadDir, padDirLoc, padAlpha);
      }
      rHandLoc = rig.curRHand;
      lHandLoc = rig.curLHand;
      padDirLoc = rig.curPadDir;

      const rawRHand = upperToWorld(rHandLoc.x, rHandLoc.y, rHandLoc.z);
      const rawLHand = upperToWorld(lHandLoc.x, lHandLoc.y, lHandLoc.z);
      const rHand = clampHandToSh(rSh, rawRHand, maxRArm);
      const lHand = clampHandToSh(lSh, rawLHand, maxLArm);

      const chYawW = baseYaw + rig.chestYaw, rightX = Math.cos(chYawW), rightZ = -Math.sin(chYawW), backX = Math.sin(chYawW), backZ = Math.cos(chYawW);
      const rCross = clamp((0.08 - rHandLoc.x) / 0.30, 0, 1);
      const rElbowPole = {
        x: rightX * (0.55 - rCross * 0.32) + backX * (0.35 - rCross * 0.85),
        y: -0.88,
        z: rightZ * (0.55 - rCross * 0.32) + backZ * (0.35 - rCross * 0.85)
      };
      const lCross = clamp((lHandLoc.x + 0.08) / 0.30, 0, 1);
      const lElbowPole = {
        x: -rightX * (0.55 - lCross * 0.32) + backX * (0.35 - lCross * 0.85),
        y: -0.88,
        z: -rightZ * (0.55 - lCross * 0.32) + backZ * (0.35 - lCross * 0.85)
      };
      const rElbow = solveIK3D(rSh, rHand, 0.30 * hS * armReachScale, 0.29 * hS * armReachScale, rElbowPole);
      const lElbow = solveIK3D(lSh, lHand, 0.30 * hS, 0.29 * hS, lElbowPole);

      const pLen = Math.hypot(padDirLoc.x, padDirLoc.y, padDirLoc.z) || 1;
      const padTipRaw = upperToWorld(rHandLoc.x + (padDirLoc.x / pLen) * 0.54, rHandLoc.y + (padDirLoc.y / pLen) * 0.54, rHandLoc.z + (padDirLoc.z / pLen) * 0.54);
      const padTip = { x: rHand.x + (padTipRaw.x - rawRHand.x), y: rHand.y + (padTipRaw.y - rawRHand.y), z: rHand.z + (padTipRaw.z - rawRHand.z) };
      const padCenter = { x: rHand.x + (padTip.x - rHand.x) * 0.68, y: rHand.y + (padTip.y - rHand.y) * 0.68, z: rHand.z + (padTip.z - rHand.z) * 0.68 };

      if (ent.swing > 0.10 && !isChestBlast) {
        rig.trail.push({ x: padTip.x, y: padTip.y, z: padTip.z, life: 0.18 });
        if (rig.trail.length > 9) rig.trail.shift();
      }
      for (let i = rig.trail.length - 1; i >= 0; i--) { rig.trail[i].life -= dt; if (rig.trail[i].life <= 0) rig.trail.splice(i, 1); }

      ent._anchors = { lHand, rHand, padCenter, padTip };
      ent._pose3D = {
        bodyX, bodyZ, lHip, rHip, lKnee, rKnee, lAnkle, rAnkle, lToe, rToe,
        lFootPivot, rFootPivot,
        lSh, rSh, neck, headC, lElbow, rElbow, lHand, rHand,
        padTip, padCenter, padFaceUp,
        packW: upperToWorld(0, pelvisY + 0.30 * hS, 0.15 * wS),
        chestW: upperToWorld(0, pelvisY + 0.34 * hS, -0.14 * wS),
        noseW: (() => {
          let lookLx = 0, lookLy = 0;
          if (liveBall && !liveBall.held && pose !== 'WALK') {
            const bRelX = (view === 'back' ? (liveBall.x - bodyX) : -(liveBall.x - bodyX));
            lookLx = clamp(bRelX * 0.022, -0.075, 0.075);
            lookLy = clamp((liveBall.y - (shY + 0.20)) * 0.024, -0.04, 0.085);
          }
          return upperToWorld(lookLx, shY + (0.21 + lookLy) * hS, -0.15);
        })(),
        chYawW, rightX, rightZ, jumpY, hS, wS, lW,
        isSaiyan, isChestBlast, isLevitating, idleFloat, isWallBlock, isLeafDash,
        shotKind: isContrapared ? 'contrapared' : (isPowerSwing ? 'power' : (pose === 'AERIAL_SMASH' ? 'smash' : (isLobSwing ? 'lob' : (isSliceSwing ? 'slice' : (sSign >= 0 ? 'drive' : 'reves'))))),
        sSign, sProg
      };
      return ent._anchors;
    }

    drawCharacter3D(ctx, ent, W, H, view = 'back', isHero = true, time = 0, attachedBall = null) {
      this.prepareCharacterRig(ent, view, isHero, time);
      const d = ent._pose3D;
      if (!d) return;
      const baseP = this.cam.project(d.bodyX, 0, d.bodyZ, W, H);
      if (!baseP) return;

      const v = resolveVisual(ent), rig = ent._rig;
      const olW = Math.max(1.20, Math.min(2.15, H / 410));
      const { isSaiyan, isChestBlast, isLevitating, idleFloat, isWallBlock, isLeafDash, jumpY, wS, lW, chYawW, rightX, rightZ, padFaceUp } = d;

      if (attachedBall && attachedBall.ball) {
        this.drawBallGround3D(ctx, attachedBall.ball, attachedBall.landing, W, H, time, attachedBall.opts || {});
      }

      const shS = Math.max(0.45, 1 - jumpY * 0.22), baseSc = baseP.scale / 56;
      ctx.save(); ctx.translate(baseP.x, baseP.y);
      const shRx = (ent.diveT > 0 ? 38 : 28 + rig.reachMag * 8) * shS * baseSc;
      const shRy = 10.8 * shS * baseSc;
      const shGrad = ctx.createRadialGradient(0, 1.5, shRx * 0.1, 0, 1.5, shRx);
      shGrad.addColorStop(0, 'rgba(3, 8, 22, 0.66)');
      shGrad.addColorStop(0.65, 'rgba(3, 8, 22, 0.30)');
      shGrad.addColorStop(1, 'rgba(3, 8, 22, 0)');
      ctx.fillStyle = shGrad;
      ctx.beginPath(); ctx.ellipse(0, 1.5, shRx, shRy, 0, 0, Math.PI * 2); ctx.fill();

      // Sombra proyectada real del cuerpo por los reflectores del estadio
      if (jumpY < 0.85) {
        const castA = Math.max(0.08, 0.26 - jumpY * 0.22);
        const dirX = (d.bodyX >= 0 ? 1 : -1) * 0.45 + 0.35;
        ctx.save();
        ctx.fillStyle = `rgba(3, 8, 22, ${castA.toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(dirX * 22 * baseSc, 4 * baseSc, 22 * shS * baseSc, 8.5 * shS * baseSc, dirX * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Sombras de contacto individuales debajo de cada zapatilla (ancla real al piso)
      if (jumpY < 0.28) {
        const feet3 = [d.lAnkle, d.rAnkle];
        for (const ft of feet3) {
          if (!ft) continue;
          const lift = Math.max(0, ft.y - 0.08 * d.hS);
          const fp = this.cam.project(ft.x, 0.01, ft.z, W, H);
          if (!fp) continue;
          const fa = Math.max(0.10, 0.58 - lift * 1.8 - jumpY * 1.5);
          const fr = Math.max(4, (fp.scale / 56) * (11.5 - lift * 10));
          ctx.fillStyle = `rgba(3, 8, 22, ${fa.toFixed(2)})`;
          ctx.beginPath();
          ctx.ellipse(fp.x - baseP.x, fp.y - baseP.y + 1, fr, fr * 0.36, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (isLevitating || idleFloat > 0.02) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#c084fc'; ctx.lineWidth = (isLevitating ? 2.4 : 1.4); ctx.globalAlpha = isLevitating ? 0.9 : 0.45;
        ctx.beginPath(); ctx.ellipse(0, 1, (24 + Math.sin(time * 12) * 3) * baseSc, 8.5 * baseSc, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
      // AURAS FIRMA COHESIVAS PARA LOS 6 PERSONAJES (POKÉ, CÉSAR, FRAN, RANDY, BROCK Y TONGAS!)
      if (!isChestBlast) {
        const powerInt = Math.max(
          ent._ultiPose ? 1.0 : 0,
          (ent.charge || 0) * 0.95,
          (ent.energy || 0) >= 100 ? 0.74 : 0,
          (!isHero && ent.phase >= 2) ? (ent.phase === 3 ? 0.95 : 0.48) : 0,
          0.22
        );
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        if (ent.id === 'cesar') {
          // 🥊 CÉSAR (LUCHA PURA — CERO FUEGO): presión marcial cinética blanco/carmesí
          ctx.strokeStyle = powerInt > 0.6 ? '#ffffff' : 'rgba(220, 38, 38, 0.75)';
          ctx.globalAlpha = 0.26 + powerInt * 0.48;
          ctx.lineWidth = (1.5 + powerInt * 2.2) * baseSc;
          ctx.beginPath(); ctx.ellipse(0, 1, (25 + Math.sin(time * 14) * 3 + powerInt * 14) * baseSc, (9.2 + powerInt * 4) * baseSc, 0, 0, Math.PI * 2); ctx.stroke();
          if (powerInt > 0.34) {
            for (let k = 0; k < 5; k++) {
              const ph = ((time * 3.8 + k * 0.21) % 1);
              const sx = (k - 2) * 14 * baseSc, sy = (-ph * 92 - 6) * baseSc;
              ctx.strokeStyle = k % 2 === 0 ? '#ffffff' : '#ef4444'; ctx.globalAlpha = (1 - ph) * powerInt * 0.78; ctx.lineWidth = (2.2 - ph) * baseSc;
              ctx.beginPath(); ctx.moveTo(sx, sy + 18 * baseSc); ctx.lineTo(sx + Math.sin(time * 18 + k) * 3 * baseSc, sy); ctx.stroke();
            }
          }
        } else if (ent.id === 'poke') {
          // ✨ POKÉ (HADA): halo cristalino + destellos de estrellas rosas/doradas flotando
          ctx.strokeStyle = '#ff77cc'; ctx.globalAlpha = 0.22 + powerInt * 0.42; ctx.lineWidth = (1.4 + powerInt * 1.4) * baseSc;
          ctx.beginPath(); ctx.ellipse(0, 1, (24 + Math.sin(time * 8) * 2.5 + powerInt * 10) * baseSc, (8.6 + powerInt * 3) * baseSc, 0, 0, Math.PI * 2); ctx.stroke();
          const starsN = powerInt > 0.45 ? 5 : 2;
          for (let k = 0; k < starsN; k++) {
            const a = time * 2.8 + (Math.PI * 2 * k) / starsN;
            const sy = -18 * baseSc - ((time * 28 + k * 23) % 68) * baseSc;
            ctx.globalAlpha = 0.42 + powerInt * 0.50;
            drawStar4(ctx, Math.cos(a) * 24 * baseSc, sy, (4.5 + powerInt * 5.0) * baseSc, k % 2 === 0 ? '#ffea00' : '#ff99dd');
          }
        } else if (ent.id === 'fran') {
          // 🔮 FRAN (PSÍQUICO — CERO RAYITOS): anillos astrales violeta/cian orbitando suavemente
          for (let r = 0; r < 2; r++) {
            ctx.strokeStyle = r === 0 ? '#c084fc' : '#00f3ff';
            ctx.globalAlpha = (0.28 + powerInt * 0.46) * (1 - r * 0.22);
            ctx.lineWidth = (1.5 + powerInt * 1.2) * baseSc;
            ctx.beginPath();
            ctx.ellipse(0, (1 - r * 36 * baseSc), (25 + r * 6 + Math.sin(time * 6 + r) * 3) * baseSc, (8.5 + r * 2) * baseSc, Math.sin(time * 2.2 + r) * 0.14, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (ent.id === 'randy') {
          // 🍃 RANDY (HOJA / VELOCIDAD): cintas de viento esmeralda + hojas estilizadas girando al ras
          ctx.strokeStyle = '#2ed573'; ctx.globalAlpha = 0.24 + powerInt * 0.45; ctx.lineWidth = (1.5 + powerInt * 1.5) * baseSc;
          ctx.beginPath(); ctx.ellipse(0, 1, (26 + powerInt * 11) * baseSc, (9.0 + powerInt * 3) * baseSc, 0, time * 6, time * 6 + Math.PI * 1.35); ctx.stroke();
          const leafN = (ent.moving || powerInt > 0.42) ? 4 : 2;
          for (let k = 0; k < leafN; k++) {
            const a = time * 5.2 + (Math.PI * 2 * k) / leafN;
            ctx.globalAlpha = 0.45 + powerInt * 0.48;
            drawLeaf(ctx, Math.cos(a) * 27 * baseSc, -12 * baseSc - Math.abs(Math.sin(a * 1.5)) * 34 * baseSc, (4.8 + powerInt * 3.8) * baseSc, a, '#2ed573', '#dcfce7');
          }
        } else if (ent.id === 'brock') {
          // 🌊 BROCK (AGUA / MURALLA): ondas turquesas concéntricas + bruma de gotas bajo las zapatillas
          for (let r = 0; r < 2; r++) {
            const ph = (time * 1.6 + r * 0.5) % 1;
            ctx.strokeStyle = r === 0 ? '#00e5ff' : '#bae6fd';
            ctx.globalAlpha = (1 - ph) * (0.34 + powerInt * 0.46);
            ctx.lineWidth = (2.0 + powerInt * 1.4) * baseSc;
            ctx.beginPath(); ctx.ellipse(0, 1, (18 + ph * (22 + powerInt * 14)) * baseSc, (6.5 + ph * 8.5) * baseSc, 0, 0, Math.PI * 2); ctx.stroke();
          }
        } else if (!isHero && ent.phase >= 2) {
          // 🌑 TONGAS (TIPO OSCURO / ECLIPSE): espirales de sombra carmesí/violeta
          ctx.strokeStyle = ent.phase === 3 ? '#dc2626' : '#a855f7';
          ctx.globalAlpha = 0.35 + powerInt * 0.48; ctx.lineWidth = (2.0 + powerInt * 1.8) * baseSc;
          ctx.beginPath(); ctx.ellipse(0, 1, (28 + Math.sin(time * 12) * 4 + powerInt * 12) * baseSc, (10.5 + powerInt * 4) * baseSc, 0, 0, Math.PI * 2); ctx.stroke();
          for (let k = 0; k < (ent.phase === 3 ? 6 : 3); k++) {
            const ph = ((time * 3.2 + k * 0.19) % 1);
            const sx = Math.sin(time * 5 + k * 2.1) * 22 * baseSc, sy = (-ph * 96 - 4) * baseSc;
            ctx.strokeStyle = k % 2 === 0 ? '#dc2626' : '#a855f7'; ctx.globalAlpha = (1 - ph) * 0.72; ctx.lineWidth = (2.4 - ph) * baseSc;
            ctx.beginPath(); ctx.moveTo(sx, sy + 16 * baseSc); ctx.quadraticCurveTo(sx + 6 * baseSc, sy + 8 * baseSc, sx - 2 * baseSc, sy); ctx.stroke();
          }
        }
        ctx.restore();
      }
      if (isWallBlock) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#00f3ff'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.ellipse(0, -34 * baseSc, 48 * baseSc, 52 * baseSc, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(0, 243, 255, 0.18)'; ctx.fill(); ctx.restore();
      }
      if (isLeafDash) {
        for (let k = 0; k < 5; k++) {
          const ang = time * 14 + k * 1.25;
          drawLeaf(ctx, Math.cos(ang) * 28 * baseSc, (-28 + Math.sin(ang * 1.5) * 16) * baseSc, 7 * baseSc, ang, '#2ed573');
        }
      }
      if (isHero && ent.finisherReady) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const pulse = 1 + Math.sin(time * 16) * 0.14; ctx.strokeStyle = '#ffea00'; ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.ellipse(0, 1.5, 35 * pulse * baseSc, 13.5 * pulse * baseSc, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = ent.color || '#ff77cc'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.ellipse(0, 1.5, 28 * pulse * baseSc, 10.5 * pulse * baseSc, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      if (isHero && ent.charge > 0.04) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const cCol = ent.charge >= 0.78 ? '#ffea00' : (ent.chargeType === 'slice' ? '#38bdf8' : ent.color);
        ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 3.0; ctx.beginPath(); ctx.ellipse(0, 1.5, 31 * baseSc, 12.5 * baseSc, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = cCol; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.ellipse(0, 1.5, 31 * baseSc, 12.5 * baseSc, 0, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ent.charge); ctx.stroke(); ctx.restore();
      } else if (isHero && ent.stamina < (ent.maxStamina || 100) * 0.8) {
        const sp = Math.max(0, ent.stamina / (ent.maxStamina || 100));
        ctx.save();
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)'; ctx.lineWidth = 3.0; ctx.beginPath(); ctx.ellipse(0, 1.5, 29 * baseSc, 12 * baseSc, 0, 0.2, Math.PI - 0.2); ctx.stroke();
        ctx.strokeStyle = sp < 0.30 ? '#ff4757' : (sp < 0.55 ? '#ffea00' : '#2ed573'); ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(0, 1.5, 29 * baseSc, 12 * baseSc, 0, 0.2, 0.2 + (Math.PI - 0.4) * sp); ctx.stroke(); ctx.restore();
      } else if (!isHero && !isSaiyan && !isChestBlast) {
        const powerReady = (ent.phase === 2 && ent.energy >= 100 && ent.guardBrokenT <= 0);
        if (powerReady || ent.guardBrokenT > 0 || ent.smashWarn > 0) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          const pulse = 1 + Math.sin(Date.now() * 0.016) * 0.12;
          ctx.strokeStyle = ent.smashWarn > 0 ? '#ff3838' : (powerReady ? '#a855f7' : '#00f3ff'); ctx.lineWidth = powerReady ? 3.5 : 2.5;
          if (ent.guardBrokenT > 0) ctx.setLineDash([5, 4]);
          ctx.beginPath(); ctx.ellipse(0, 1, 34 * pulse * baseSc, 13 * pulse * baseSc, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }
      }
      ctx.restore();

      if (isSaiyan && !isChestBlast) {
        const kp = this.cam.project(d.bodyX, jumpY, d.bodyZ, W, H);
        if (kp) {
          const ksc = kp.scale / 56, f = Math.sin(time * 24) * 5;
          ctx.save(); ctx.translate(kp.x, kp.y); ctx.scale(ksc, ksc); ctx.globalCompositeOperation = 'lighter';
          const kiGrad = ctx.createRadialGradient(0, -48, 6, 0, -52, 72 + f);
          kiGrad.addColorStop(0, 'rgba(255, 255, 180, 0.88)'); kiGrad.addColorStop(0.45, 'rgba(255, 210, 0, 0.52)'); kiGrad.addColorStop(1, 'rgba(255, 60, 0, 0)');
          ctx.fillStyle = kiGrad;
          ctx.beginPath(); ctx.moveTo(-42, 4); ctx.quadraticCurveTo(-54 - f, -48, -18, -116 - f); ctx.lineTo(0, -138 - Math.abs(f)); ctx.lineTo(18, -114 - f); ctx.quadraticCurveTo(54 + f, -48, 42, 4); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#ffea00'; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.ellipse(0, 2, 42 + f * 0.5, 14.5, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }
      } else if (isHero && (ent.finisherReady || ent.charge > 0.65)) {
        const kp = this.cam.project(d.bodyX, jumpY, d.bodyZ, W, H);
        if (kp) {
          const ksc = kp.scale / 56;
          const auraA = ent.finisherReady ? 0.42 : (ent.charge - 0.65) * 1.1;
          ctx.save(); ctx.translate(kp.x, kp.y); ctx.scale(ksc, ksc); ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = Math.min(0.62, auraA);
          const ag = ctx.createRadialGradient(0, -46, 6, 0, -48, 56);
          ag.addColorStop(0, '#ffffff'); ag.addColorStop(0.4, ent.color || '#ff77cc'); ag.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = ag; ctx.beginPath(); ctx.ellipse(0, -46, 36, 56, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }

      const proj = (pt) => this.cam.project(pt.x, pt.y, pt.z, W, H);
      const P = {
        lHip: proj(d.lHip), rHip: proj(d.rHip), lKnee: proj(d.lKnee), rKnee: proj(d.rKnee),
        lAnkle: proj(d.lAnkle), rAnkle: proj(d.rAnkle), lToe: proj(d.lToe), rToe: proj(d.rToe),
        lSh: proj(d.lSh), rSh: proj(d.rSh), neck: proj(d.neck), head: proj(d.headC),
        lElbow: proj(d.lElbow), rElbow: proj(d.rElbow), lHand: proj(d.lHand), rHand: proj(d.rHand),
        padTip: proj(d.padTip), padCenter: proj(d.padCenter), packP: proj(d.packW), chestP: proj(d.chestW), noseP: proj(d.noseW)
      };
      if (!P.head || !P.lHip || !P.rHip || !P.lSh || !P.rSh) return;

      const effCam = this.cam._effectiveCam();
      const camDx = effCam.x - d.bodyX, camDz = effCam.z - d.bodyZ, camD = Math.hypot(camDx, camDz) || 1;
      const facingCam = (-Math.sin(chYawW) * camDx - Math.cos(chYawW) * camDz) / camD;

      const drawList = [];
      const addPart = (depth, fn) => drawList.push({ depth, fn });

      if (attachedBall && attachedBall.ball) {
        const bp = this.cam.project(attachedBall.ball.x, attachedBall.ball.y, attachedBall.ball.z, W, H);
        if (bp) addPart(bp.depth, () => this.drawBallBody3D(ctx, attachedBall.ball, attachedBall.decoys || [], W, H, time, attachedBall.opts || {}));
      }

      if (P.lAnkle && P.lToe) addPart((P.lAnkle.depth + P.lToe.depth) * 0.5 + 0.01, () => {
        const lpG = proj({ x: d.lAnkle.x, y: 0.02, z: d.lAnkle.z });
        if (lpG) {
          const liftL = Math.max(0, d.lAnkle.y - 0.12);
          ctx.save(); ctx.fillStyle = `rgba(3, 8, 22, ${Math.max(0.18, 0.58 - liftL * 0.45).toFixed(2)})`;
          ctx.beginPath(); ctx.ellipse(lpG.x, lpG.y, Math.max(5, lpG.scale * 0.16), Math.max(2.5, lpG.scale * 0.06), 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }
        drawSneaker3D(ctx, P.lAnkle, P.lToe, P.lAnkle.scale * lW, v, olW, d.lFootPivot);
      });
      if (P.rAnkle && P.rToe) addPart((P.rAnkle.depth + P.rToe.depth) * 0.5 + 0.01, () => {
        const rpG = proj({ x: d.rAnkle.x, y: 0.02, z: d.rAnkle.z });
        if (rpG) {
          const liftR = Math.max(0, d.rAnkle.y - 0.12);
          ctx.save(); ctx.fillStyle = `rgba(3, 8, 22, ${Math.max(0.18, 0.58 - liftR * 0.45).toFixed(2)})`;
          ctx.beginPath(); ctx.ellipse(rpG.x, rpG.y, Math.max(5, rpG.scale * 0.16), Math.max(2.5, rpG.scale * 0.06), 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }
        drawSneaker3D(ctx, P.rAnkle, P.rToe, P.rAnkle.scale * lW, v, olW, d.rFootPivot);
      });
      if (false)
      if (P.rAnkle && P.rToe) addPart((P.rAnkle.depth + P.rToe.depth) * 0.5, () => drawSneaker3D(ctx, P.rAnkle, P.rToe, P.rAnkle.scale * lW, v, olW, d.rFootPivot));

      const addLeg = (hipP, kneeP, ankleP) => {
        if (!hipP || !kneeP || !ankleP) return;
        const isSuitPants = (ent.id === 'randy' || ent.id === 'brock');
        const thighCol = isSuitPants ? (ent.id === 'brock' ? v.dark : v.suit) : v.dark;
        const thighSh  = isSuitPants ? (ent.id === 'brock' ? v.darkSh : v.suitSh) : v.darkSh;
        const shinCol  = ent.id === 'tongas' ? v.skin : (ent.id === 'poke' ? v.suit : (ent.id === 'fran' ? v.plate : thighCol));
        const shinSh   = ent.id === 'tongas' ? v.skinSh : (ent.id === 'poke' ? v.suitSh : (ent.id === 'fran' ? v.plateSh : thighSh));
        const legDepth = (hipP.depth + kneeP.depth + ankleP.depth) / 3;

        addPart(legDepth, () => {
          drawContinuousLimb(
            ctx,
            hipP, hipP.scale * 0.098 * lW,
            kneeP, kneeP.scale * 0.072 * lW,
            ankleP, ankleP.scale * 0.052 * lW,
            { fill: thighCol, shadow: thighSh, hi: v.plate || v.suitHi, bulge: 0.22, peakU: 0.45, stripeCol: ent.id === 'poke' ? '#f8fafc' : null },
            { fill: shinCol, shadow: shinSh, hi: ent.id === 'tongas' ? '#f5cba7' : (v.plate || v.suitHi), bulge: 0.24, peakU: 0.35, bandCol: ent.id === 'poke' ? '#f8fafc' : (ent.id === 'cesar' ? v.suit : '#f8fafc'), bandStart: 0.68, bandEnd: 0.96 },
            olW,
            isHero ? (kp, kr) => {
              ctx.save();
              ctx.fillStyle = '#090b10';
              ctx.beginPath(); ctx.ellipse(kp.x, kp.y, kr * 0.80, kr * 0.62, 0, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = v.kneeCol || v.accent;
              ctx.beginPath(); ctx.ellipse(kp.x, kp.y, kr * 0.62, kr * 0.46, 0, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = 'rgba(255,255,255,0.45)';
              ctx.beginPath(); ctx.ellipse(kp.x - kr * 0.16, kp.y - kr * 0.14, kr * 0.24, kr * 0.12, -0.3, 0, Math.PI * 2); ctx.fill();
              ctx.restore();
            } : null
          );
        });
      };
      addLeg(P.lHip, P.lKnee, P.lAnkle);
      addLeg(P.rHip, P.rKnee, P.rAnkle);

      addPart((P.lHip.depth + P.rHip.depth) * 0.5 + 0.01, () => {
        ctx.fillStyle = '#090b10';
        traceMuscleSegment(ctx, P.lHip, P.lHip.scale * 0.102 * wS, P.rHip, P.rHip.scale * 0.102 * wS, 0.10, 0.5, olW); ctx.fill();
        fillShadedSegment(ctx, P.lHip, P.lHip.scale * 0.102 * wS, P.rHip, P.rHip.scale * 0.102 * wS, 0.10, 0.5, v.dark, v.darkSh, null);
      });

      const torsoDepth = (P.lSh.depth + P.rSh.depth + P.lHip.depth + P.rHip.depth) * 0.25;
      addPart(torsoDepth, () => {
        const shMidX = (P.lSh.x + P.rSh.x) * 0.5, shMidY = (P.lSh.y + P.rSh.y) * 0.5;
        const hipMidX = (P.lHip.x + P.rHip.x) * 0.5, hipMidY = (P.lHip.y + P.rHip.y) * 0.5;
        const upX = shMidX - hipMidX, upY = shMidY - hipMidY;
        const sc = (P.lSh.scale + P.rSh.scale) * 0.5;
        const padW = sc * 0.072 * wS;

        let sdx = P.rSh.x - P.lSh.x, sdy = P.rSh.y - P.lSh.y;
        const sLen = Math.hypot(sdx, sdy) || 1;
        sdx /= sLen; sdy /= sLen;

        const lsOutX = P.lSh.x - sdx * padW, lsOutY = P.lSh.y - sdy * padW;
        const rsOutX = P.rSh.x + sdx * padW, rsOutY = P.rSh.y + sdy * padW;
        const lhOutX = P.lHip.x - sdx * padW * 0.62, lhOutY = P.lHip.y - sdy * padW * 0.62;
        const rhOutX = P.rHip.x + sdx * padW * 0.62, rhOutY = P.rHip.y + sdy * padW * 0.62;

        const waistLX = lhOutX + (lsOutX - lhOutX) * 0.34 + (hipMidX - lhOutX) * 0.20;
        const waistLY = lhOutY + (lsOutY - lhOutY) * 0.34 + (hipMidY - lhOutY) * 0.20;
        const waistRX = rhOutX + (rsOutX - rhOutX) * 0.34 + (hipMidX - rhOutX) * 0.20;
        const waistRY = rhOutY + (rsOutY - rhOutY) * 0.34 + (hipMidY - rhOutY) * 0.20;

        const trapX = P.neck ? P.neck.x : shMidX + upX * 0.16;
        const trapY = P.neck ? P.neck.y : shMidY + upY * 0.16;
        const bottomX = hipMidX - upX * 0.09, bottomY = hipMidY - upY * 0.09;

        const traceTorso = () => {
          ctx.beginPath();
          ctx.moveTo(lsOutX, lsOutY);
          ctx.quadraticCurveTo(trapX - sdx * sc * 0.09, trapY + sc * 0.03, trapX, trapY);
          ctx.quadraticCurveTo(trapX + sdx * sc * 0.09, trapY + sc * 0.03, rsOutX, rsOutY);
          ctx.quadraticCurveTo(waistRX, waistRY, rhOutX, rhOutY);
          ctx.quadraticCurveTo(bottomX, bottomY, lhOutX, lhOutY);
          ctx.quadraticCurveTo(waistLX, waistLY, lsOutX, lsOutY);
          ctx.closePath();
        };

        ctx.save();
        traceTorso();
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#090b10';
        ctx.lineWidth = Math.max(2.4, sc * 0.052) + olW * 1.4;
        ctx.stroke();

        // Sombreado anatómico direccional multi-tono (elimina el torso plano cuadrado!)
        const tGrad = ctx.createLinearGradient(lsOutX, lsOutY, rsOutX, rhOutY);
        tGrad.addColorStop(0, v.suitHi || v.suit);
        tGrad.addColorStop(0.45, v.suit);
        tGrad.addColorStop(1, v.suitSh);
        ctx.fillStyle = tGrad;
        ctx.fill();

        ctx.save();
        traceTorso();
        ctx.clip();

        // Curva orgánica de sombra lateral + pliegue dorsal/pectoral
        ctx.fillStyle = v.suitSh;
        ctx.globalAlpha = 0.58;
        ctx.beginPath();
        ctx.moveTo(shMidX + sdx * sc * 0.06, shMidY - sc * 0.25);
        ctx.quadraticCurveTo(shMidX - upX * 0.45 + sdx * sc * 0.14, shMidY - upY * 0.45, hipMidX + sdx * sc * 0.02, hipMidY + sc * 0.25);
        ctx.lineTo(rhOutX + sdx * sc * 0.30, rhOutY + sc * 0.25);
        ctx.lineTo(rsOutX + sdx * sc * 0.30, rsOutY - sc * 0.25);
        ctx.closePath();
        ctx.fill();
        // Relieve de escápulas / pecho atlético
        ctx.strokeStyle = 'rgba(9, 11, 16, 0.22)'; ctx.lineWidth = Math.max(1.1, sc * 0.022);
        ctx.beginPath();
        ctx.moveTo(shMidX, shMidY + sc * 0.04); ctx.lineTo(hipMidX, hipMidY - sc * 0.10);
        ctx.stroke();
        ctx.globalAlpha = 1;

        ctx.fillStyle = v.suitHi || 'rgba(255,255,255,0.36)';
        ctx.globalAlpha = 0.62;
        ctx.beginPath();
        ctx.ellipse(lsOutX + sdx * sLen * 0.26, lsOutY - upY * 0.10, sLen * 0.36, sc * 0.115, Math.atan2(sdy, sdx), 0, Math.PI * 2);
        ctx.fill();
        // Rim-light cian en el hombro superior izquierdo (efecto cómic 2.5D)
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = Math.max(1.4, sc * 0.032);
        ctx.globalAlpha = 0.68;
        ctx.beginPath();
        ctx.moveTo(lsOutX + sdx * sc * 0.02, lsOutY + sc * 0.02);
        ctx.quadraticCurveTo(trapX - sdx * sc * 0.08, trapY + sc * 0.05, trapX, trapY + sc * 0.02);
        ctx.stroke();
        ctx.globalAlpha = 1;

        if (ent.id === 'poke' || ent.id === 'cesar' || ent.id === 'randy') {
          ctx.fillStyle = v.dark;
          ctx.beginPath();
          ctx.moveTo(lsOutX, lsOutY + sc * 0.08);
          ctx.lineTo(lsOutX + sdx * sc * 0.09, lsOutY + sc * 0.14);
          ctx.lineTo(waistLX + sdx * sc * 0.05, waistLY);
          ctx.lineTo(lhOutX, lhOutY);
          ctx.closePath(); ctx.fill();
          ctx.beginPath();
          ctx.moveTo(rsOutX, rsOutY + sc * 0.08);
          ctx.lineTo(rsOutX - sdx * sc * 0.09, rsOutY + sc * 0.14);
          ctx.lineTo(waistRX - sdx * sc * 0.05, waistRY);
          ctx.lineTo(rhOutX, rhOutY);
          ctx.closePath(); ctx.fill();
        }

        if (ent.id === 'poke') {
          // Poké: cuello técnico blanco + peto frontal rojo/azul + arnés dorsal blanco
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath(); ctx.ellipse(trapX, trapY + sc * 0.02, sc * 0.16, sc * 0.06, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = Math.max(1.8, sc * 0.042);
          ctx.beginPath();
          ctx.moveTo(lsOutX + sdx * sc * 0.12, lsOutY + sc * 0.06);
          ctx.lineTo(shMidX - upX * 0.32, shMidY - upY * 0.32);
          ctx.lineTo(rsOutX - sdx * sc * 0.12, rsOutY + sc * 0.06);
          ctx.stroke();
        } else if (ent.id === 'randy') {
          // Randy: cuello alto abullonado verde oliva + dos broches naranjas
          ctx.fillStyle = v.hoodCol || '#556b3d';
          ctx.strokeStyle = '#090b10'; ctx.lineWidth = Math.max(1.6, sc * 0.032);
          ctx.beginPath(); ctx.ellipse(trapX, trapY + sc * 0.02, sc * 0.19, sc * 0.075, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = v.claspCol || '#f97316';
          ctx.fillRect(lsOutX + sdx * sc * 0.10, lsOutY + sc * 0.09, sc * 0.06, sc * 0.10);
          ctx.fillRect(rsOutX - sdx * sc * 0.16, rsOutY + sc * 0.09, sc * 0.06, sc * 0.10);
        } else if (ent.id === 'fran') {
          // Fran: cierres azules de chaqueta blanca/negra
          ctx.fillStyle = '#2563eb';
          ctx.fillRect(lsOutX + sdx * sc * 0.10, lsOutY + sc * 0.09, sc * 0.055, sc * 0.10);
          ctx.fillRect(rsOutX - sdx * sc * 0.155, rsOutY + sc * 0.09, sc * 0.055, sc * 0.10);
        } else if (ent.id === 'brock') {
          // Broock: chaqueta crema superior + triángulo naranja invertido si se ve de frente
          ctx.fillStyle = v.suitHi;
          ctx.beginPath(); ctx.ellipse(shMidX, shMidY + sc * 0.04, sc * 0.24, sc * 0.09, 0, 0, Math.PI * 2); ctx.fill();
          if (facingCam > -0.1) {
            ctx.fillStyle = v.chestTri || '#f97316';
            ctx.beginPath();
            ctx.moveTo(shMidX - sc * 0.07, shMidY + sc * 0.02);
            ctx.lineTo(shMidX + sc * 0.07, shMidY + sc * 0.02);
            ctx.lineTo(shMidX, shMidY + sc * 0.14);
            ctx.closePath(); ctx.fill();
          }
        }

        if (v.whiteHarness) {
          ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = Math.max(1.8, sc * 0.056);
          ctx.beginPath();
          ctx.moveTo(P.lSh.x, P.lSh.y); ctx.lineTo(P.lHip.x, P.lHip.y);
          ctx.moveTo(P.rSh.x, P.rSh.y); ctx.lineTo(P.rHip.x, P.rHip.y);
          ctx.stroke();
        }

        const midLX = lhOutX + (lsOutX - lhOutX) * 0.19, midLY = lhOutY + (lsOutY - lhOutY) * 0.19;
        const midRX = rhOutX + (rsOutX - rhOutX) * 0.19, midRY = rhOutY + (rsOutY - rhOutY) * 0.19;
        ctx.strokeStyle = '#090b10'; ctx.lineWidth = Math.max(3.2, sc * 0.105);
        ctx.beginPath(); ctx.moveTo(midLX, midLY); ctx.lineTo(midRX, midRY); ctx.stroke();
        ctx.strokeStyle = v.belt; ctx.lineWidth = Math.max(2.2, sc * 0.075);
        ctx.beginPath(); ctx.moveTo(midLX, midLY); ctx.lineTo(midRX, midRY); ctx.stroke();
        ctx.strokeStyle = v.accent; ctx.lineWidth = Math.max(1.6, sc * 0.048);
        ctx.beginPath();
        ctx.moveTo(midLX + (midRX - midLX) * 0.36, midLY + (midRY - midLY) * 0.36);
        ctx.lineTo(midLX + (midRX - midLX) * 0.64, midLY + (midRY - midLY) * 0.64);
        ctx.stroke();

        if (ent.id === 'poke' || ent.id === 'brock') {
          ctx.fillStyle = ent.id === 'poke' ? v.accent : (v.pouchCol || '#78350f');
          [0.18, 0.82].forEach(u => {
            const px = midLX + (midRX - midLX) * u, py = midLY + (midRY - midLY) * u;
            ctx.beginPath(); ctx.roundRect(px - sc * 0.042, py - sc * 0.045, sc * 0.084, sc * 0.09, sc * 0.02); ctx.fill();
          });
        }

        if (isChestBlast) {
          const cx = (P.lSh.x + P.rSh.x + P.lHip.x + P.rHip.x) * 0.25, cy = (P.lSh.y + P.rSh.y + P.lHip.y + P.rHip.y) * 0.25;
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = '#ffea00'; ctx.beginPath(); ctx.arc(cx, cy, sc * 0.28, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx, cy, sc * 0.14, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        ctx.restore();
      });

      if (v.chestCore && P.chestP && facingCam > -0.1) {
        addPart(P.chestP.depth - 0.03, () => {
          const cr = P.chestP.scale * 0.095;
          ctx.save(); ctx.translate(P.chestP.x, P.chestP.y);
          ctx.fillStyle = '#090b10'; ctx.beginPath(); ctx.arc(0, 0, cr * 1.15, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = v.chestCore; ctx.beginPath(); ctx.arc(0, 0, cr * 0.85, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-cr * 0.22, -cr * 0.22, cr * 0.30, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        });
      }

      if (P.packP && isHero) {
        addPart(P.packP.depth, () => {
          const s = P.packP.scale;
          ctx.save(); ctx.translate(P.packP.x, P.packP.y);
          // Silueta ergonómica biselada en escudo/hexágono (CERO mochilas cuadradas!)
          const traceHexPack = (w, h, pad = 0) => {
            const hw = w + pad, hh = h + pad;
            ctx.beginPath();
            ctx.moveTo(0, -hh);
            ctx.lineTo(hw * 0.86, -hh * 0.68);
            ctx.lineTo(hw, hh * 0.22);
            ctx.lineTo(hw * 0.68, hh);
            ctx.lineTo(-hw * 0.68, hh);
            ctx.lineTo(-hw, hh * 0.22);
            ctx.lineTo(-hw * 0.86, -hh * 0.68);
            ctx.closePath();
          };
          const baseCol = ent.id === 'randy' ? '#273026' : (ent.id === 'brock' ? '#4d6342' : (ent.id === 'fran' ? '#1d4ed8' : '#1e293b'));
          const hiCol   = ent.id === 'randy' ? '#3f4f3c' : (ent.id === 'brock' ? '#78552b' : (ent.id === 'fran' ? '#3b82f6' : '#334155'));
          const coreCol = ent.id === 'poke' ? '#38bdf8' : (ent.id === 'cesar' ? '#00f3ff' : (ent.id === 'fran' ? '#38bdf8' : (ent.id === 'randy' ? '#2ed573' : '#f97316')));

          traceHexPack(s * 0.145, s * 0.155, olW * 0.85); ctx.fillStyle = '#090b10'; ctx.fill();
          const pg = ctx.createLinearGradient(-s * 0.14, -s * 0.15, s * 0.14, s * 0.15);
          pg.addColorStop(0, hiCol); pg.addColorStop(0.55, baseCol); pg.addColorStop(1, '#0f172a');
          traceHexPack(s * 0.145, s * 0.155, 0); ctx.fillStyle = pg; ctx.fill();
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.45)'; ctx.lineWidth = Math.max(1.0, s * 0.016);
          ctx.beginPath(); ctx.moveTo(-s * 0.12, -s * 0.09); ctx.lineTo(0, -s * 0.14); ctx.lineTo(s * 0.12, -s * 0.09); ctx.stroke();

          const gScale = 1 + (ent.charge || 0) * 0.22 + ((ent.energy || 0) >= 100 ? Math.sin(time * 12) * 0.10 : 0);
          ctx.save(); ctx.scale(gScale, gScale);
          if (ent.id === 'poke') {
            // Poké: mochila negra táctica limpia con franja superior y visor LED sutil (fiel a la vista trasera de lámina!)
            ctx.fillStyle = '#334155'; ctx.fillRect(-s * 0.09, -s * 0.10, s * 0.18, s * 0.05);
            ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(0, s * 0.02, s * 0.048, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = coreCol; ctx.beginPath(); ctx.arc(0, s * 0.02, s * 0.032, 0, Math.PI * 2); ctx.fill();
          } else if (ent.id === 'cesar') {
            ctx.fillStyle = '#090b10'; ctx.beginPath(); ctx.arc(0, 0, s * 0.072, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = coreCol; ctx.beginPath(); ctx.arc(0, 0, s * 0.056, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-s * 0.016, -s * 0.016, s * 0.020, 0, Math.PI * 2); ctx.fill();
          } else if (ent.id === 'fran') {
            ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.068, s * 0.092, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#00f3ff'; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.044, s * 0.070, 0, 0, Math.PI * 2); ctx.fill();
          } else if (ent.id === 'randy') {
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = Math.max(1.8, s * 0.028); ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(-s * 0.065, -s * 0.02); ctx.lineTo(0, s * 0.055); ctx.lineTo(s * 0.065, -s * 0.02); ctx.stroke();
            ctx.fillStyle = '#2ed573'; ctx.beginPath(); ctx.arc(0, -s * 0.04, s * 0.028, 0, Math.PI * 2); ctx.fill();
          } else if (ent.id === 'brock') {
            // Broock: doble canister explorador verde oliva/naranja en espalda
            ctx.fillStyle = '#090b10';
            ctx.beginPath(); ctx.ellipse(-s * 0.058, 0, s * 0.052, s * 0.115, 0, 0, Math.PI * 2); ctx.ellipse(s * 0.058, 0, s * 0.052, s * 0.115, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#4d6342';
            ctx.beginPath(); ctx.ellipse(-s * 0.058, 0, s * 0.036, s * 0.092, 0, 0, Math.PI * 2); ctx.ellipse(s * 0.058, 0, s * 0.036, s * 0.092, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f97316';
            ctx.fillRect(-s * 0.082, -s * 0.04, s * 0.048, s * 0.028);
            ctx.fillRect( s * 0.034, -s * 0.04, s * 0.048, s * 0.028);
          }
          ctx.restore();
          ctx.restore();
        });
      }

      if (v.leftPad && P.lSh) {
        addPart(P.lSh.depth - 0.05, () => {
          const r = P.lSh.scale * (ent.id === 'brock' ? 0.128 : 0.118);
          ctx.save(); ctx.translate(P.lSh.x, P.lSh.y - r * 0.08);
          ctx.fillStyle = '#090b10'; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.12 + olW, r * 0.98 + olW, -0.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = v.leftPad;
          ctx.beginPath(); ctx.ellipse(0, 0, r * 1.08, r * 0.95, -0.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = v.leftPadSh || 'rgba(0,0,0,0.34)';
          ctx.beginPath(); ctx.arc(0, 0, r * 0.94, 0.2, Math.PI * 0.95); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = Math.max(1.0, r * 0.14);
          ctx.beginPath(); ctx.arc(0, 0, r * 0.84, Math.PI * 1.05, Math.PI * 1.75); ctx.stroke();
          ctx.restore();
        });
      }
      if (v.rightPad && P.rSh) {
        addPart(P.rSh.depth - 0.05, () => {
          const r = P.rSh.scale * (ent.id === 'brock' ? 0.126 : 0.116);
          ctx.save(); ctx.translate(P.rSh.x, P.rSh.y - r * 0.06);
          ctx.fillStyle = '#090b10'; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.10 + olW, r * 0.95 + olW, 0.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = v.rightPad; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.06, r * 0.92, 0.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = v.rightPadSh || 'rgba(0,0,0,0.32)'; ctx.beginPath(); ctx.arc(0, 0, r * 0.90, 0.15, Math.PI * 0.95); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(-r * 0.22, -r * 0.34, r * 0.34, r * 0.16, -0.3, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        });
      }

      addPart(P.head.depth - 0.02, () => {
        const s = P.head.scale, r = s * (ent.id === 'randy' ? 0.165 : 0.174);
        ctx.save(); ctx.translate(P.head.x, P.head.y);

        if (P.neck) {
          ctx.strokeStyle = '#090b10'; ctx.lineWidth = s * 0.122; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(0, r * 0.55); ctx.lineTo(P.neck.x - P.head.x, P.neck.y - P.head.y); ctx.stroke();
          ctx.strokeStyle = v.skinSh; ctx.lineWidth = s * 0.090; ctx.stroke();
        }

        ctx.fillStyle = '#090b10';
        ctx.beginPath(); ctx.ellipse(-r * 0.96, r * 0.05, r * 0.22 + olW * 0.5, r * 0.30 + olW * 0.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse( r * 0.96, r * 0.05, r * 0.22 + olW * 0.5, r * 0.30 + olW * 0.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = v.skin;
        ctx.beginPath(); ctx.ellipse(-r * 0.94, r * 0.05, r * 0.20, r * 0.27, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = v.skinSh;
        ctx.beginPath(); ctx.ellipse( r * 0.94, r * 0.05, r * 0.20, r * 0.27, 0, 0, Math.PI * 2); ctx.fill();

        const traceHead = (pad) => {
          const rx = r * 0.96 + pad, ry = r * 1.06 + pad;
          ctx.beginPath();
          ctx.moveTo(-rx, -ry * 0.15);
          ctx.bezierCurveTo(-rx * 1.04, -ry * 1.18, rx * 1.04, -ry * 1.18, rx, -ry * 0.15);
          ctx.bezierCurveTo(rx * 0.95, ry * 0.62, rx * 0.54, ry * 1.04, 0, ry * 1.10);
          ctx.bezierCurveTo(-rx * 0.54, ry * 1.04, -rx * 0.95, ry * 0.62, -rx, -ry * 0.15);
          ctx.closePath();
        };

        traceHead(olW); ctx.fillStyle = '#090b10'; ctx.fill();
        traceHead(0); ctx.fillStyle = v.skin; ctx.fill();

        ctx.save();
        traceHead(0); ctx.clip();
        ctx.fillStyle = v.skinSh;
        ctx.beginPath(); ctx.ellipse(r * 0.62, r * 0.20, r * 0.78, r * 1.15, 0.14, 0, Math.PI * 2); ctx.fill();
        // Rim-light cómic en el borde superior izquierdo de la cabeza
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = Math.max(1.2, r * 0.16);
        ctx.globalAlpha = 0.62;
        ctx.beginPath();
        ctx.arc(0, -r * 0.06, r * 0.88, Math.PI * 0.92, Math.PI * 1.52);
        ctx.stroke();
        ctx.globalAlpha = 1;

        if (!v.hair && !v.cap) {
          ctx.fillStyle = '#fff5eb';
          ctx.globalAlpha = 0.44;
          ctx.beginPath(); ctx.ellipse(-r * 0.34, -r * 0.48, r * 0.34, r * 0.20, -0.35, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 1;
        }
        ctx.restore();

        const fx = P.noseP ? clamp(P.noseP.x - P.head.x, -r * 0.65, r * 0.65) : 0;

        if (isSaiyan) {
          // TONGAS FASE 3 (ECLIPSE OSCURO): mechones anime esculpidos con gradiente oscuro/carmesí/violeta incandescente!
          const traceEclipseHair = (scM) => {
            ctx.beginPath();
            ctx.moveTo(-r * 1.08 * scM, -r * 0.10);
            ctx.quadraticCurveTo(-r * 1.38 * scM, -r * 0.85, -r * 1.24 * scM, -r * 1.56 * scM);
            ctx.lineTo(-r * 0.52 * scM, -r * 0.96 * scM);
            ctx.quadraticCurveTo(-r * 0.35 * scM, -r * 1.65 * scM, 0, -r * 1.98 * scM);
            ctx.quadraticCurveTo( r * 0.35 * scM, -r * 1.65 * scM, r * 0.52 * scM, -r * 0.96 * scM);
            ctx.lineTo( r * 1.24 * scM, -r * 1.56 * scM);
            ctx.quadraticCurveTo( r * 1.38 * scM, -r * 0.85, r * 1.08 * scM, -r * 0.10);
            ctx.closePath();
          };
          traceEclipseHair(1.06); ctx.fillStyle = '#090b10'; ctx.fill();
          const hg = ctx.createLinearGradient(0, -r * 1.95, 0, 0);
          hg.addColorStop(0, '#fef08a'); hg.addColorStop(0.35, '#f43f5e'); hg.addColorStop(0.75, '#7e22ce'); hg.addColorStop(1, '#1e1b4b');
          traceEclipseHair(1.0); ctx.fillStyle = hg; ctx.fill();
        } else if (v.hair) {
          ctx.fillStyle = v.hair;
          if (v.hairStyle === 'wavy') {
            // BROCK: volumen de rulos ondulados con nuca orgánica
            ctx.fillStyle = '#090b10';
            const curls = [
              [-0.86, -0.22, 0.44], [-0.62, -0.66, 0.50], [-0.18, -0.82, 0.54],
              [ 0.28, -0.80, 0.52], [ 0.68, -0.62, 0.48], [ 0.88, -0.20, 0.42]
            ];
            for (const [cx, cy, cr] of curls) { ctx.beginPath(); ctx.arc(cx * r, cy * r, cr * r + olW * 0.6, 0, Math.PI * 2); ctx.fill(); }
            if (facingCam < -0.1) {
              ctx.beginPath();
              ctx.moveTo(-r * 0.98, -r * 0.24);
              ctx.bezierCurveTo(-r * 1.04, r * 0.42, -r * 0.64, r * 0.78, 0, r * 0.72);
              ctx.bezierCurveTo( r * 0.64, r * 0.78,  r * 1.04, r * 0.42, r * 0.98, -r * 0.24);
              ctx.closePath(); ctx.fill();
            }
            ctx.fillStyle = v.hair;
            for (const [cx, cy, cr] of curls) { ctx.beginPath(); ctx.arc(cx * r, cy * r, cr * r, 0, Math.PI * 2); ctx.fill(); }
            if (facingCam < -0.1) {
              ctx.beginPath();
              ctx.moveTo(-r * 0.92, -r * 0.22);
              ctx.bezierCurveTo(-r * 0.96, r * 0.36, -r * 0.58, r * 0.70, 0, r * 0.65);
              ctx.bezierCurveTo( r * 0.58, r * 0.70,  r * 0.96, r * 0.36, r * 0.92, -r * 0.22);
              ctx.closePath(); ctx.fill();
            }
          } else if (v.hairStyle === 'spiky') {
            // FRAN: picos oscuros puntiagudos anime arriba de la vincha
            const traceSpikes = (pad) => {
              ctx.beginPath();
              ctx.arc(0, -r * 0.14, r * 1.02 + pad, Math.PI * 0.95, Math.PI * 2.05);
              ctx.lineTo(r * 1.08 + pad, -r * 0.56);
              ctx.lineTo(r * 0.62, -r * 0.48);
              ctx.lineTo(r * 0.52, -r * 1.24 - pad);
              ctx.lineTo(r * 0.16, -r * 0.78);
              ctx.lineTo(-r * 0.08, -r * 1.32 - pad);
              ctx.lineTo(-r * 0.32, -r * 0.78);
              ctx.lineTo(-r * 0.74, -r * 1.14 - pad);
              ctx.lineTo(-r * 1.06 - pad, -r * 0.48);
              ctx.closePath();
            };
            traceSpikes(olW * 0.65); ctx.fillStyle = '#090b10'; ctx.fill();
            traceSpikes(0); ctx.fillStyle = v.hair; ctx.fill();
          } else {
            // CÉSAR ('bangs'), RANDY ('peeking'), TONGAS ('rival'): mechones anime esculpidos con nuca cónica
            const traceHairBack = (pad) => {
              const hr = r * 1.04 + pad;
              ctx.beginPath();
              ctx.arc(0, -r * 0.14, hr, Math.PI * 0.92, Math.PI * 2.08);
              if (facingCam < -0.12) {
                ctx.lineTo(r * 0.96 + pad, r * 0.28);
                ctx.lineTo(r * 0.62, r * 0.66 + pad);
                ctx.lineTo(r * 0.34, r * 0.46);
                ctx.lineTo(0, r * 0.76 + pad);
                ctx.lineTo(-r * 0.34, r * 0.46);
                ctx.lineTo(-r * 0.62, r * 0.66 + pad);
                ctx.lineTo(-r * 0.96 - pad, r * 0.28);
              } else {
                ctx.quadraticCurveTo(r * 0.85, -r * 0.38, r * 0.46, -r * 0.06);
                ctx.lineTo(r * 0.16, -r * 0.28);
                ctx.lineTo(0, -r * 0.04);
                ctx.lineTo(-r * 0.20, -r * 0.28);
                ctx.lineTo(-r * 0.48, -r * 0.06);
                ctx.quadraticCurveTo(-r * 0.85, -r * 0.38, -hr, -r * 0.14);
              }
              ctx.closePath();
            };
            traceHairBack(olW * 0.65); ctx.fillStyle = '#090b10'; ctx.fill();
            traceHairBack(0); ctx.fillStyle = v.hair; ctx.fill();
          }
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)'; ctx.lineWidth = Math.max(1.4, r * 0.14); ctx.lineCap = 'round';
          ctx.beginPath(); ctx.arc(0, -r * 0.22, r * 0.74, Math.PI * 1.15, Math.PI * 1.72); ctx.stroke();
        }
        if (v.cap) {
          ctx.fillStyle = '#090b10'; ctx.beginPath(); ctx.arc(0, -r * 0.22, r * 1.10, Math.PI * 0.96, Math.PI * 2.04); ctx.closePath(); ctx.fill();
          const capG = ctx.createLinearGradient(-r, -r * 1.1, r, -r * 0.2);
          capG.addColorStop(0, '#475569'); capG.addColorStop(0.5, v.cap); capG.addColorStop(1, '#0f172a');
          ctx.fillStyle = capG; ctx.beginPath(); ctx.arc(0, -r * 0.22, r * 0.98, Math.PI * 0.96, Math.PI * 2.04); ctx.closePath(); ctx.fill();
          const visX = v.backCap ? (-fx * 0.75) : (fx * 0.70);
          ctx.fillStyle = '#090b10';
          ctx.beginPath(); ctx.ellipse(visX, -r * 0.10, r * 0.72, r * 0.22, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#1e293b';
          ctx.beginPath(); ctx.ellipse(visX, -r * 0.12, r * 0.64, r * 0.16, 0, 0, Math.PI * 2); ctx.fill();
          if (facingCam > -0.15) {
            ctx.fillStyle = v.capStrap || '#d97706';
            ctx.fillRect(fx - r * 0.48, -r * 0.40, r * 0.96, r * 0.18);
            ctx.fillStyle = '#facc15';
            ctx.fillRect(fx - r * 0.12, -r * 0.40, r * 0.24, r * 0.18);
          }
          ctx.strokeStyle = v.accent || '#f97316'; ctx.lineWidth = Math.max(1.0, r * 0.08);
          ctx.beginPath(); ctx.arc(visX, -r * 0.12, r * 0.56, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
        }
        if (v.headband) {
          ctx.strokeStyle = '#090b10'; ctx.lineWidth = r * 0.36; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.arc(0, -r * 0.12, r * 0.96, Math.PI * 1.06, Math.PI * 1.94); ctx.stroke();
          ctx.strokeStyle = v.headband; ctx.lineWidth = r * 0.26;
          ctx.beginPath(); ctx.arc(0, -r * 0.12, r * 0.96, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
          if (facingCam < 0.15) {
            const flut = Math.sin(time * 9.5 + (ent.vx || 0) * 0.5) * r * 0.24;
            ctx.strokeStyle = '#090b10'; ctx.lineWidth = r * 0.22;
            ctx.beginPath(); ctx.moveTo(0, -r * 0.22); ctx.quadraticCurveTo(-r * 0.45, r * 0.25, -r * 0.68 + flut, r * 0.82); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, -r * 0.22); ctx.quadraticCurveTo( r * 0.38, r * 0.28,  r * 0.52 + flut * 0.8, r * 0.76); ctx.stroke();
            ctx.strokeStyle = v.headband; ctx.lineWidth = r * 0.14;
            ctx.beginPath(); ctx.moveTo(0, -r * 0.22); ctx.quadraticCurveTo(-r * 0.45, r * 0.25, -r * 0.68 + flut, r * 0.82); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, -r * 0.22); ctx.quadraticCurveTo( r * 0.38, r * 0.28,  r * 0.52 + flut * 0.8, r * 0.76); ctx.stroke();
          }
          if (facingCam > -0.1) {
            if (v.gemGold) { ctx.fillStyle = v.gemGold; ctx.beginPath(); ctx.ellipse(fx * 0.75, -r * 0.34, r * 0.24, r * 0.28, 0, 0, Math.PI * 2); ctx.fill(); }
            ctx.fillStyle = v.gem; ctx.beginPath(); ctx.ellipse(fx * 0.75, -r * 0.34, r * 0.18, r * 0.22, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(fx * 0.75 - r * 0.05, -r * 0.40, r * 0.06, 0, Math.PI * 2); ctx.fill();
          }
        }
        if (v.earring) {
          ctx.strokeStyle = v.earring; ctx.lineWidth = Math.max(1.2, r * 0.08);
          ctx.beginPath(); ctx.arc(r * 0.98, r * 0.22, r * 0.14, 0, Math.PI * 2); ctx.stroke();
        }
        if (facingCam > -0.12) {
          const eyeSpread = r * 0.36 * Math.max(0.4, Math.abs(facingCam));
          if (v.fullBeard) {
            ctx.fillStyle = v.hair; ctx.beginPath(); ctx.arc(fx * 0.5, r * 0.40, r * 0.76, 0, Math.PI); ctx.fill();
          } else if (v.stubble) {
            ctx.fillStyle = 'rgba(38,24,18,0.28)';
            ctx.beginPath(); ctx.arc(fx * 0.6, r * 0.46, r * 0.58, 0, Math.PI); ctx.fill();
            if (v.mustache) {
              ctx.fillStyle = v.hair || '#291c16';
              ctx.fillRect(fx - r * 0.26, r * 0.24, r * 0.52, r * 0.10);
            }
          }
          if (!isHero) {
            ctx.fillStyle = '#090b10';
            ctx.beginPath(); ctx.roundRect(fx - eyeSpread - r * 0.24, -r * 0.16, r * 0.48, r * 0.30, 2); ctx.fill();
            ctx.beginPath(); ctx.roundRect(fx + eyeSpread - r * 0.24, -r * 0.16, r * 0.48, r * 0.30, 2); ctx.fill();
            ctx.fillStyle = isChestBlast ? '#fff' : (isSaiyan ? '#00f3ff' : (ent.phase >= 2 ? '#ff3838' : '#00f3ff'));
            ctx.fillRect(fx - eyeSpread - r * 0.12, -r * 0.08, r * 0.24, r * 0.12);
            ctx.fillRect(fx + eyeSpread - r * 0.12, -r * 0.08, r * 0.24, r * 0.12);
          } else {
            const iCol = v.eyeCol || '#1e293b';
            [-1, 1].forEach(es => {
              const ex = fx + es * eyeSpread * 0.78, ey = -r * 0.06;
              ctx.fillStyle = '#ffffff';
              ctx.beginPath(); ctx.ellipse(ex, ey, r * 0.17, r * 0.13, 0, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = iCol;
              ctx.beginPath(); ctx.arc(ex, ey, r * 0.105, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#090b10';
              ctx.beginPath(); ctx.arc(ex, ey, r * 0.055, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#ffffff';
              ctx.beginPath(); ctx.arc(ex - r * 0.035, ey - r * 0.035, r * 0.032, 0, Math.PI * 2); ctx.fill();
            });
          }
        }
        // Gotas de sudor cómic cuando la estamina baja del 32%
        const maxStam = ent.maxStamina || 100;
        if (isHero && (ent.stamina || maxStam) < maxStam * 0.32) {
          for (let swi = 0; swi < 2; swi++) {
            const ph = (time * 3.6 + swi * 0.5) % 1;
            const sideS = swi === 0 ? -1 : 1;
            const sx = sideS * (r * 0.95 + ph * r * 0.55);
            const sy = -r * 0.45 - ph * r * 0.25 + ph * ph * r * 0.95;
            const sr = Math.max(1.8, r * 0.18 * (1 - ph * 0.4));
            ctx.save();
            ctx.globalAlpha = (1 - ph) * 0.92;
            ctx.fillStyle = '#38bdf8';
            ctx.strokeStyle = '#090b10';
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(sx, sy - sr * 1.4);
            ctx.quadraticCurveTo(sx + sr, sy, sx, sy + sr);
            ctx.quadraticCurveTo(sx - sr, sy, sx, sy - sr * 1.4);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.restore();
          }
        }
        ctx.restore();
      });

      const armTopCol = v.bareArms ? v.skin : v.suit;
      const armTopSh  = v.bareArms ? v.skinSh : v.suitSh;
      const armLowCol = v.bareArms ? v.skin : (ent.id === 'poke' ? v.suit : v.dark);
      const armLowSh  = v.bareArms ? v.skinSh : (ent.id === 'poke' ? v.suitSh : v.darkSh);
      const armHiCol  = v.bareArms ? '#f5cba7' : v.suitHi;

      const addArm = (shP, elP, hP, glowCol = null) => {
        if (!shP || !elP || !hP) return;
        const armDepth = (shP.depth + elP.depth + hP.depth) / 3;
        addPart(armDepth, () => {
          drawContinuousLimb(
            ctx,
            shP, shP.scale * 0.072 * lW,
            elP, elP.scale * 0.056 * lW,
            hP, hP.scale * 0.044 * lW,
            { fill: armTopCol, shadow: armTopSh, hi: armHiCol, bulge: 0.20, peakU: 0.42 },
            { fill: armLowCol, shadow: armLowSh, hi: v.bareArms ? '#f5cba7' : armHiCol, bulge: 0.16, peakU: 0.35, bandCol: ent.id === 'poke' ? v.accent : v.dark, bandStart: 0.72, bandEnd: 0.96 },
            olW
          );
          const hr = hP.scale * 0.052 * lW;
          if (glowCol) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = glowCol; ctx.beginPath(); ctx.arc(hP.x, hP.y, hr * 2.2, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
          ctx.fillStyle = '#090b10'; ctx.beginPath(); ctx.arc(hP.x, hP.y, hr + olW * 0.8, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = (ent.id === 'poke' || v.bareArms) ? v.glove : v.skin;
          ctx.beginPath(); ctx.arc(hP.x, hP.y, hr, 0, Math.PI * 2); ctx.fill();
        });
      };
      addArm(P.lSh, P.lElbow, P.lHand, ent.id === 'fran' ? 'rgba(192, 132, 252, 0.55)' : null);
      addArm(P.rSh, P.rElbow, P.rHand, (ent.id === 'cesar' && (ent.charge > 0.35 || ent.serveTossActive || ent._ultiPose === 'cesar_stance')) ? 'rgba(248, 250, 252, 0.72)' : null);

      if (P.rHand && P.padCenter && P.padTip) {
        addPart(P.padCenter.depth - 0.03, () => {
          const rimCol = isHero ? ent.color : (isSaiyan ? '#ffea00' : (ent.phase >= 2 ? '#ff3838' : '#ffea00'));

          if (rig.trail.length > 2) {
            const projTrail = [];
            for (let i = 0; i < rig.trail.length; i++) {
              const tp = proj(rig.trail[i]);
              if (tp) projTrail.push({ x: tp.x, y: tp.y, wMult: Math.min(1.2, rig.trail[i].life * 7) });
            }
            if (projTrail.length > 2) {
              const sk = d.shotKind || 'drive';
              const trCol = sk === 'slice' ? '#38bdf8'
                : sk === 'lob' ? '#2ed573'
                : sk === 'contrapared' ? '#00f3ff'
                : (sk === 'smash' || sk === 'power' || (rig.activePowerFactor || 1) > 1.15) ? '#ffea00'
                : (isHero ? (ent.finisherReady ? '#ffea00' : rimCol) : rimCol);
              const wMult = (sk === 'smash' || sk === 'power' || (rig.activePowerFactor || 1) > 1.15) ? 0.21 : 0.16;
              drawTaperedRibbon(ctx, projTrail, trCol, Math.max(4, P.padCenter.scale * wMult), 0.95);
            }
          }

          const throatP = proj({
            x: d.rHand.x + (d.padTip.x - d.rHand.x) * 0.36,
            y: d.rHand.y + (d.padTip.y - d.rHand.y) * 0.36,
            z: d.rHand.z + (d.padTip.z - d.rHand.z) * 0.36
          });
          if (throatP) {
            ctx.fillStyle = '#090b10';
            traceMuscleSegment(ctx, P.rHand, P.rHand.scale * 0.030, throatP, throatP.scale * 0.028, 0, 0.5, olW * 0.75); ctx.fill();
            fillShadedSegment(ctx, P.rHand, P.rHand.scale * 0.030, throatP, throatP.scale * 0.028, 0, 0.5, '#f8fafc', '#cbd5e1', '#ffffff');
          }

          const ax = d.padTip.x - d.rHand.x, ay = d.padTip.y - d.rHand.y, az = d.padTip.z - d.rHand.z, alen = Math.hypot(ax, ay, az) || 1;
          const ux = ax / alen, uy = ay / alen, uz = az / alen;
          let rx = padFaceUp ? rightX : uz, ry = 0, rz = padFaceUp ? rightZ : -ux;
          const rlen = Math.hypot(rx, ry, rz) || 1;
          rx /= rlen; ry /= rlen; rz /= rlen;

          if (isHero && (ent.charge > 0.22 || ent.finisherReady)) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter';
            const glowR = P.padCenter.scale * (0.28 + (ent.charge || 0) * 0.16);
            const pg = ctx.createRadialGradient(P.padCenter.x, P.padCenter.y, 1, P.padCenter.x, P.padCenter.y, glowR);
            pg.addColorStop(0, 'rgba(255,255,255,0.85)');
            pg.addColorStop(0.45, ent.finisherReady ? '#ffea00' : rimCol);
            pg.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = pg;
            ctx.beginPath(); ctx.arc(P.padCenter.x, P.padCenter.y, glowR, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }

          const pts = [];
          for (let k = 0; k < 12; k++) {
            const ang = (Math.PI * 2 * k) / 12, ca = Math.cos(ang) * 0.152, sa = Math.sin(ang) * 0.192;
            const vp = proj({ x: d.padCenter.x + rx * ca + ux * sa, y: d.padCenter.y + ry * ca + uy * sa, z: d.padCenter.z + rz * ca + uz * sa });
            if (vp) pts.push(vp);
          }

          if (pts.length >= 6) {
            ctx.save();
            // CANTO 3D EXTRUIDO DE LA PALETA (3 capas desplazadas para dar grosor real de carbono!)
            const edgeDx = (ent.swingSide || 1) * Math.max(2.2, P.padCenter.scale * 0.044);
            const edgeDy = Math.max(1.8, P.padCenter.scale * 0.032);
            const rimVibX = (ent._rimShakeT > 0) ? Math.sin(time * 95) * 4.5 : 0;
            for (let layer = 2; layer >= 1; layer--) {
              ctx.beginPath();
              pts.forEach((pt, idx) => {
                const lx = pt.x + edgeDx * (layer * 0.65) + rimVibX, ly = pt.y + edgeDy * (layer * 0.65);
                if (idx === 0) ctx.moveTo(lx, ly); else ctx.lineTo(lx, ly);
              });
              ctx.closePath();
              ctx.fillStyle = layer === 2 ? '#090b10' : rimCol;
              ctx.fill();
              ctx.strokeStyle = '#090b10'; ctx.lineWidth = Math.max(2.0, P.padCenter.scale * 0.048); ctx.stroke();
            }
            ctx.beginPath();
            pts.forEach((pt, idx) => { if (idx === 0) ctx.moveTo(pt.x + rimVibX, pt.y); else ctx.lineTo(pt.x + rimVibX, pt.y); });
            ctx.closePath();
            // Paleta de pádel personalizada según personaje
            const rFaces = {
              poke: ['#991b1b', '#dc2626', '#facc15'],
              cesar: ['#0f294a', '#06b6d4', '#00f3ff'],
              fran: ['#1e1b4b', '#7c3aed', '#f8fafc'],
              randy: ['#14532d', '#22c55e', '#f97316'],
              brock: ['#0c4a6e', '#0284c7', '#e0f2fe'],
              tongas: [isSaiyan ? '#3b0764' : '#18181f', isSaiyan ? '#f43f5e' : '#ef4444', '#facc15']
            };
            const rf = rFaces[ent.id] || ['#182032', rimCol, '#ffffff'];
            const padG = ctx.createLinearGradient(P.padCenter.x - 16, P.padCenter.y - 16, P.padCenter.x + 16, P.padCenter.y + 16);
            padG.addColorStop(0, rf[0]); padG.addColorStop(1, '#0b1020');
            ctx.fillStyle = padG; ctx.fill();
            if (ent._rimShakeT > 0) {
              const sx = P.padCenter.x + edgeDx * 1.5, sy = P.padCenter.y;
              const sr = Math.max(14, P.padCenter.scale * 0.30);
              ctx.save(); ctx.globalCompositeOperation = 'lighter';
              ctx.fillStyle = '#ffea00'; ctx.strokeStyle = '#f97316'; ctx.lineWidth = 1.6;
              ctx.beginPath();
              for (let k = 0; k < 12; k++) {
                const a = (Math.PI * k) / 6 + time * 14, r = k % 2 === 0 ? sr : sr * 0.28;
                if (k === 0) ctx.moveTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
                else ctx.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
              }
              ctx.closePath(); ctx.fill(); ctx.stroke();
              drawStar4(ctx, sx, sy, sr * 0.72, '#ffffff');
              ctx.restore();
            }
            ctx.strokeStyle = '#090b10'; ctx.lineWidth = Math.max(2.6, P.padCenter.scale * 0.066); ctx.stroke();
            ctx.strokeStyle = rf[1]; ctx.lineWidth = Math.max(1.5, P.padCenter.scale * 0.036); ctx.stroke();

            if (P.padCenter.scale > 15) {
              ctx.fillStyle = 'rgba(226, 232, 240, 0.56)';
              const hr = Math.max(0.85, P.padCenter.scale * 0.013);
              [[-0.06, -0.07], [0, -0.09], [0.06, -0.07], [-0.07, 0], [0.07, 0], [-0.06, 0.07], [0, 0.09], [0.06, 0.07]].forEach(([ca, sa]) => {
                const hp = proj({ x: d.padCenter.x + rx * ca + ux * sa, y: d.padCenter.y + ry * ca + uy * sa, z: d.padCenter.z + rz * ca + uz * sa });
                if (hp) { ctx.beginPath(); ctx.arc(hp.x, hp.y, hr, 0, Math.PI * 2); ctx.fill(); }
              });
              const cr = Math.max(2.2, P.padCenter.scale * 0.034);
              ctx.fillStyle = rf[2];
              if (ent.id === 'poke') {
                drawStar4(ctx, P.padCenter.x, P.padCenter.y, cr * 1.45, '#facc15');
              } else if (ent.id === 'randy') {
                drawLeaf(ctx, P.padCenter.x, P.padCenter.y, cr * 1.25, -0.5, '#2ed573', '#dcfce7');
              } else {
                ctx.beginPath(); ctx.arc(P.padCenter.x, P.padCenter.y, cr, 0, Math.PI * 2); ctx.fill();
              }
            }

            if (ent.contactFlash > 0) {
              ctx.globalCompositeOperation = 'lighter';
              ctx.fillStyle = '#ffffff'; ctx.globalAlpha = Math.min(0.45, ent.contactFlash * 2.5);
              ctx.beginPath(); ctx.arc(P.padCenter.x, P.padCenter.y, P.padCenter.scale * 0.20, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
          }
        });
      }

      // Aura cómic de racha en los pies al encadenar 5+ golpes (rally >= 5)
      const curRally = (window.game && window.game.rally) ? window.game.rally : 0;
      if (isHero && curRally >= 5) {
        const intensity = Math.min(1, (curRally - 4) / 6);
        const auraCol = curRally >= 10 ? '#ffea00' : (ent.color || '#00f3ff');
        ctx.save();
        ctx.translate(baseP.x, baseP.y);
        ctx.globalCompositeOperation = 'lighter';
        const pulse = 1 + Math.sin(time * 12) * 0.08;
        ctx.strokeStyle = auraCol;
        ctx.globalAlpha = 0.42 + intensity * 0.36;
        ctx.lineWidth = (2.0 + intensity * 1.6);
        ctx.beginPath();
        ctx.ellipse(0, 1.5, 34 * pulse * baseSc, 12.2 * pulse * baseSc, 0, 0, Math.PI * 2);
        ctx.stroke();
        // Chispas ascendentes de racha
        for (let k = 0; k < 4; k++) {
          const ang = time * 4.5 + k * 1.57;
          const spx = Math.cos(ang) * 28 * baseSc;
          const spy = Math.sin(ang) * 9 * baseSc - ((time * 28 + k * 11) % 24) * baseSc;
          drawStar4(ctx, spx, spy, (3.2 + intensity * 2.2) * baseSc, k % 2 === 0 ? '#ffffff' : auraCol);
        }
        ctx.restore();
      }

      // Reflejo sutil en el blindex trasero cuando el jugador se pega al vidrio del fondo
      const distBackGlass = Math.abs(Math.abs(d.bodyZ) - C.WALL_Z);
      if (distBackGlass < 4.2 && P.head && baseP) {
        const reflA = (1 - distBackGlass / 4.2) * 0.18;
        const gz = d.bodyZ < 0 ? -C.WALL_Z : C.WALL_Z;
        const gp = this.cam.project(d.bodyX, 0.9, gz, W, H);
        if (gp) {
          ctx.save();
          ctx.globalAlpha = reflA;
          ctx.fillStyle = '#bae6fd';
          ctx.beginPath();
          ctx.ellipse(gp.x, gp.y, 16 * baseSc, 34 * baseSc, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      drawList.sort((a, b) => b.depth - a.depth);
      for (const part of drawList) part.fn();

      // Nubes de polvo cómic al derrapar (D -> A)
      if (rig.skidDust && rig.skidDust.length) {
        for (const p of rig.skidDust) {
          const dp = this.cam.project(p.x, p.y, p.z, W, H);
          if (!dp) continue;
          const a = Math.max(0, p.life / p.maxLife);
          const rad = Math.max(2.2, (dp.scale / 56) * p.r * (1.35 - a * 0.45));
          ctx.save();
          ctx.globalAlpha = a * 0.85;
          ctx.fillStyle = p.col;
          ctx.strokeStyle = '#090b10';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(dp.x, dp.y, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    drawServeGauge3D(ctx, player, ball, W, H, opts = {}) {
      const p = this.cam.project(player.x + 1.5, 0.2, player.z, W, H);
      if (!p) return;
      const sc = Math.max(0.55, H / 720);
      const barH = 92 * sc, barW = 14 * sc, x = p.x, y = p.y - barH - 10 * sc;
      const norm = opts.norm !== undefined ? opts.norm : Math.max(0, Math.min(1, (ball.y - 0.1) / 1.4));
      const sweet = opts.sweetStart !== undefined ? opts.sweetStart : 0.74, isSweet = norm >= sweet;
      const elemCol = opts.color || player.color || '#00f3ff';

      if (player.id === 'fran') {
        const bp = this.cam.project(ball.x, ball.y, ball.z, W, H);
        if (bp) {
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = isSweet ? '#ffea00' : '#c084fc'; ctx.lineWidth = (isSweet ? 2.6 : 1.6);
          ctx.beginPath(); ctx.arc(bp.x, bp.y, (14 + (1 - norm) * 18) * sc, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }
      }
      ctx.save();
      ctx.fillStyle = 'rgba(8, 10, 26, 0.9)'; ctx.fillRect(x, y, barW, barH);
      ctx.fillStyle = 'rgba(255, 234, 0, 0.36)'; ctx.fillRect(x + 1.5, y + 1.5, barW - 3, barH * (1 - sweet));
      const fillH = norm * (barH - 3);
      ctx.fillStyle = isSweet ? '#ffea00' : elemCol; ctx.fillRect(x + 1.5, y + barH - 1.5 - fillH, barW - 3, fillH);
      ctx.strokeStyle = isSweet ? '#ffea00' : '#fff'; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, barW, barH);
      ctx.restore();
    }


    drawEpicPowerVFX3D(ctx, list, W, H, time, layer = 'all') {
      if (!list || !list.length) return;
      const P = (x, y, z) => this.cam.project(x, y, z, W, H);
      const lwS = Math.max(0.65, H / 700);
      const BG_TYPES = new Set(['eclipseSun', 'panaderoVortex', 'spinetianoWaves']);

      for (const fx of list) {
        const isBg = BG_TYPES.has(fx.type);
        if (layer === 'bg' && !isBg) continue;
        if (layer === 'fg' && isBg) continue;
        const a = Math.max(0, Math.min(1, fx.life / fx.maxLife));
        const prog = 1 - a;

        // 0) TONGAS: SOL PERDIDO (SOL NEGRO COLOSAL PROCEDURAL CON CORONA VIOLETA/CARMESÍ ANIMADA)
        if (fx.type === 'eclipseSun') {
          // SOL PERDIDO — ECLIPSE GRAVITATORIO COLOSAL (lente gravitacional, disco de acreción, prominencias carmesí/violeta y partículas absorbidas!)
          const p = P(fx.x, fx.y, fx.z); if (!p) continue;
          const sc = (p.scale / 54);
          const grow = 1 - Math.pow(1 - Math.min(1, prog * 1.85), 2.4);
          const pulse = 1 + Math.sin(time * 14) * 0.035;
          const rad = Math.max(54, sc * (fx.r || 5.6) * 50 * grow * pulse);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.globalAlpha = Math.min(1, a * 2.8);

          ctx.globalCompositeOperation = 'lighter';
          const bgHalo = ctx.createRadialGradient(0, 0, rad * 0.45, 0, 0, rad * 2.45);
          bgHalo.addColorStop(0, 'rgba(255, 240, 248, 0.96)');
          bgHalo.addColorStop(0.24, 'rgba(225, 29, 72, 0.88)');
          bgHalo.addColorStop(0.50, 'rgba(126, 34, 206, 0.65)');
          bgHalo.addColorStop(0.76, 'rgba(49, 10, 92, 0.28)');
          bgHalo.addColorStop(1, 'rgba(4, 1, 14, 0)');
          ctx.fillStyle = bgHalo;
          ctx.beginPath(); ctx.arc(0, 0, rad * 2.45, 0, Math.PI * 2); ctx.fill();

          for (let s = 0; s < 24; s++) {
            const sp = (time * 1.8 + s * 0.17) % 1;
            const dist = rad * (2.5 - sp * 1.65);
            const ang = (Math.PI * 2 * s) / 24 + sp * 1.4 + time * 0.7;
            const x0 = Math.cos(ang) * dist, y0 = Math.sin(ang) * dist;
            const x1 = Math.cos(ang + 0.14) * (dist * 0.80), y1 = Math.sin(ang + 0.14) * (dist * 0.80);
            ctx.strokeStyle = s % 3 === 0 ? '#fff1f2' : (s % 2 === 0 ? '#f43f5e' : '#c084fc');
            ctx.globalAlpha = Math.sin(sp * Math.PI) * 0.88;
            ctx.lineWidth = (2.8 - sp * 1.4) * lwS;
            ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
          }
          ctx.globalAlpha = Math.min(1, a * 2.8);

          for (let f = 0; f < 22; f++) {
            const fa = (Math.PI * 2 * f) / 22 + time * (f % 2 === 0 ? 1.25 : -0.95);
            const flen = rad * (1.28 + Math.sin(time * 10 + f * 2.3) * 0.34);
            const twist = (f % 2 === 0 ? 0.24 : -0.24);
            ctx.fillStyle = f % 3 === 0 ? 'rgba(255, 228, 230, 0.55)' : (f % 2 === 0 ? 'rgba(225, 29, 72, 0.72)' : 'rgba(147, 51, 234, 0.68)');
            ctx.beginPath();
            ctx.moveTo(Math.cos(fa - 0.13) * rad * 0.78, Math.sin(fa - 0.13) * rad * 0.78);
            ctx.quadraticCurveTo(Math.cos(fa + twist) * flen * 0.86, Math.sin(fa + twist) * flen * 0.86, Math.cos(fa) * flen, Math.sin(fa) * flen);
            ctx.quadraticCurveTo(Math.cos(fa - twist * 0.5) * flen * 0.84, Math.sin(fa - twist * 0.5) * flen * 0.84, Math.cos(fa + 0.13) * rad * 0.78, Math.sin(fa + 0.13) * rad * 0.78);
            ctx.closePath(); ctx.fill();
          }

          ctx.strokeStyle = 'rgba(244, 63, 94, 0.85)'; ctx.lineWidth = 6.5 * lwS;
          ctx.beginPath(); ctx.ellipse(0, 0, rad * 2.15, rad * 0.44, -0.18 + Math.sin(time * 2.2) * 0.06, Math.PI, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = 'rgba(192, 132, 252, 0.90)'; ctx.lineWidth = 3.2 * lwS;
          ctx.beginPath(); ctx.ellipse(0, 0, rad * 1.78, rad * 0.36, 0.22 - Math.sin(time * 2.5) * 0.06, Math.PI, Math.PI * 2); ctx.stroke();

          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = '#020007';
          ctx.beginPath(); ctx.arc(0, 0, rad * 0.84, 0, Math.PI * 2); ctx.fill();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 9.5 * lwS; ctx.globalAlpha = 0.65;
          ctx.beginPath(); ctx.arc(0, 0, rad * 0.88, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = '#fff1f2'; ctx.lineWidth = 3.8 * lwS; ctx.globalAlpha = 0.98;
          ctx.beginPath(); ctx.arc(0, 0, rad * 0.84, 0, Math.PI * 2); ctx.stroke();

          ctx.strokeStyle = 'rgba(255, 241, 242, 0.92)'; ctx.lineWidth = 4.2 * lwS;
          ctx.beginPath(); ctx.ellipse(0, 0, rad * 2.15, rad * 0.44, -0.18 + Math.sin(time * 2.2) * 0.06, 0, Math.PI); ctx.stroke();
          ctx.strokeStyle = 'rgba(192, 132, 252, 0.82)'; ctx.lineWidth = 2.6 * lwS;
          ctx.beginPath(); ctx.ellipse(0, 0, rad * 1.78, rad * 0.36, 0.22 - Math.sin(time * 2.5) * 0.06, 0, Math.PI); ctx.stroke();

          const flG = ctx.createLinearGradient(-rad * 2.6, 0, rad * 2.6, 0);
          flG.addColorStop(0, 'rgba(244, 63, 94, 0)');
          flG.addColorStop(0.35, 'rgba(244, 63, 94, 0.45)');
          flG.addColorStop(0.5, 'rgba(255, 255, 255, 0.85)');
          flG.addColorStop(0.65, 'rgba(192, 132, 252, 0.45)');
          flG.addColorStop(1, 'rgba(192, 132, 252, 0)');
          ctx.fillStyle = flG;
          ctx.fillRect(-rad * 2.6, -3.2 * lwS, rad * 5.2, 6.4 * lwS);

          ctx.restore();
        }
        // 0B) CAÑA (CHISPA DE IMPACTO EN EL BORDE DE LA PALETA)
        else if (fx.type === 'rimSpark') {
          const p = P(fx.x, fx.y, fx.z); if (!p) continue;
          const rad = Math.max(14, (p.scale / 54) * (22 + prog * 28));
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
          ctx.fillStyle = '#ffea00';
          ctx.beginPath();
          for (let k = 0; k < 12; k++) {
            const ang = (Math.PI * k) / 6 + prog * 2.5, rr = k % 2 === 0 ? rad : rad * 0.26;
            if (k === 0) ctx.moveTo(p.x + Math.cos(ang) * rr, p.y + Math.sin(ang) * rr);
            else ctx.lineTo(p.x + Math.cos(ang) * rr, p.y + Math.sin(ang) * rr);
          }
          ctx.closePath(); ctx.fill();
          drawStar4(ctx, p.x, p.y, rad * 0.75, '#ffffff');
          ctx.restore();
        }
        // 0C) TONGAS: MEDIALUNA CELESTIAL / PANADERO DESENCARAMAMELO (ESCALA SOL PERDIDO: LUNA CRECIENTE DORADA COLOSAL + LLUVIA DE CARAMELO!)
        else if (fx.type === 'panaderoVortex') {
          const p = P(fx.x, fx.y, fx.z); if (!p) continue;
          const sc = p.scale / 54;
          const grow = Math.min(1, prog * 2.3);
          const rad = Math.max(46, sc * (fx.r || 4.8) * 46 * grow);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.globalAlpha = Math.min(1, a * 2.4);
          ctx.globalCompositeOperation = 'lighter';
          const mg = ctx.createRadialGradient(0, 0, rad * 0.25, 0, 0, rad * 1.75);
          mg.addColorStop(0, 'rgba(255, 251, 215, 0.96)');
          mg.addColorStop(0.32, 'rgba(251, 191, 36, 0.85)');
          mg.addColorStop(0.62, 'rgba(217, 119, 6, 0.55)');
          mg.addColorStop(1, 'rgba(120, 53, 15, 0)');
          ctx.fillStyle = mg;
          ctx.beginPath(); ctx.arc(0, 0, rad * 1.75, 0, Math.PI * 2); ctx.fill();
          for (let r = 0; r < 14; r++) {
            const ra = (Math.PI * 2 * r) / 14 + time * (r % 2 === 0 ? 0.85 : -0.65);
            const rlen = rad * (1.22 + Math.sin(time * 8 + r * 1.9) * 0.24);
            ctx.fillStyle = r % 2 === 0 ? 'rgba(253, 224, 71, 0.52)' : 'rgba(245, 158, 11, 0.55)';
            ctx.beginPath();
            ctx.moveTo(Math.cos(ra - 0.12) * rad * 0.55, Math.sin(ra - 0.12) * rad * 0.55);
            ctx.lineTo(Math.cos(ra) * rlen, Math.sin(ra) * rlen);
            ctx.lineTo(Math.cos(ra + 0.12) * rad * 0.55, Math.sin(ra + 0.12) * rad * 0.55);
            ctx.closePath(); ctx.fill();
          }
          for (let orb = 0; orb < 2; orb++) {
            ctx.strokeStyle = orb === 0 ? 'rgba(254, 240, 138, 0.88)' : 'rgba(245, 158, 11, 0.80)';
            ctx.lineWidth = (4.6 - orb * 1.4) * lwS;
            ctx.beginPath();
            ctx.ellipse(0, 0, rad * (1.55 - orb * 0.28), rad * (0.44 - orb * 0.08), (orb === 0 ? -0.24 : 0.30) + Math.sin(time * 2.5) * 0.08, 0, Math.PI * 2);
            ctx.stroke();
          }
          // MEDIALUNA DORADA DE ALTA OPACIDAD (cuerpo glaseado sólido + contorno oscuro + brillo crema bien legible!)
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = Math.min(1, a * 3.4);
          ctx.rotate(-0.32 + Math.sin(time * 3.5) * 0.07);
          // Contorno oscuro grueso para máximo contraste visual contra el estadio
          ctx.strokeStyle = '#451a03'; ctx.lineWidth = 8.2 * lwS;
          ctx.beginPath();
          ctx.arc(0, 0, rad * 0.84, Math.PI * 0.20, Math.PI * 1.80);
          ctx.arc(rad * 0.38, 0, rad * 0.60, Math.PI * 1.66, Math.PI * 0.34, true);
          ctx.closePath(); ctx.stroke();
          // Relleno sólido caramelo-miel
          const bodyG = ctx.createLinearGradient(-rad * 0.75, -rad * 0.75, rad * 0.65, rad * 0.75);
          bodyG.addColorStop(0, '#fef9c3');
          bodyG.addColorStop(0.30, '#f59e0b');
          bodyG.addColorStop(0.70, '#b45309');
          bodyG.addColorStop(1, '#78350f');
          ctx.fillStyle = bodyG;
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3.6 * lwS;
          ctx.fill(); ctx.stroke();
          // Reflejo glaseado crema-blanco de alto contraste
          ctx.fillStyle = 'rgba(255, 251, 235, 0.76)';
          ctx.beginPath();
          ctx.ellipse(-rad * 0.38, -rad * 0.24, rad * 0.14, rad * 0.36, 0.38, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalCompositeOperation = 'lighter';
          drawStar4(ctx, Math.cos(Math.PI * 0.22) * rad * 0.78, Math.sin(Math.PI * 0.22) * rad * 0.78, rad * 0.24, '#ffffff');
          drawStar4(ctx, Math.cos(Math.PI * 1.78) * rad * 0.78, Math.sin(Math.PI * 1.78) * rad * 0.78, rad * 0.24, '#fef08a');
          ctx.restore();
        }
        // 0C2) TONGAS: OLA DE CARAMELO LÍQUIDO DE ALTA OPACIDAD AL PEGAR (SE PERCIBE 100% EL IMPACTO!)
        else if (fx.type === 'caramelWave') {
          const p = P(fx.x, 0.28, fx.z); if (!p) continue;
          const sc = p.scale / 54;
          const w = Math.max(90, sc * 340);
          const h = Math.max(32, sc * 116);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.globalAlpha = Math.min(0.95, a * 1.45);
          // Contorno oscuro toffee para lectura instantánea sobre el césped azul
          ctx.strokeStyle = '#451a03'; ctx.lineWidth = 4.6 * lwS;
          const traceCaramel = () => {
            ctx.beginPath();
            ctx.moveTo(-w * 0.52, h * 0.24);
            ctx.quadraticCurveTo(-w * 0.32, -h * 1.05, -w * 0.08, -h * 0.62);
            ctx.quadraticCurveTo(w * 0.14, -h * 1.12, w * 0.36, -h * 0.58);
            ctx.quadraticCurveTo(w * 0.48, -h * 0.85, w * 0.52, h * 0.24);
            ctx.closePath();
          };
          const cwG = ctx.createLinearGradient(0, -h, 0, h * 0.3);
          cwG.addColorStop(0, '#fef08a');
          cwG.addColorStop(0.28, '#f59e0b');
          cwG.addColorStop(0.72, '#b45309');
          cwG.addColorStop(1, '#78350f');
          traceCaramel(); ctx.fillStyle = cwG; ctx.fill(); ctx.stroke();
          // Cresta cremosa dorada brillante + gotas espesas volando
          ctx.strokeStyle = '#fffbeb'; ctx.lineWidth = 3.2 * lwS;
          ctx.beginPath();
          ctx.moveTo(-w * 0.42, -h * 0.14);
          ctx.quadraticCurveTo(-w * 0.24, -h * 0.88, -w * 0.06, -h * 0.48);
          ctx.quadraticCurveTo(w * 0.14, -h * 0.94, w * 0.38, -h * 0.38);
          ctx.stroke();
          for (let g = 0; g < 8; g++) {
            const gx = (-0.42 + (g / 7) * 0.84) * w;
            const gy = -h * (0.48 + Math.sin(time * 16 + g * 1.7) * 0.38);
            const gr = Math.max(3.5, (5.5 + (g % 3) * 2.5) * lwS);
            ctx.fillStyle = g % 2 === 0 ? '#fbbf24' : '#fef08a';
            ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.4 * lwS;
            ctx.beginPath(); ctx.ellipse(gx, gy, gr, gr * 1.35, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          }
          ctx.restore();
        }
        // 0D) TONGAS: SIEMPRE MOTORIZADO (ANILLOS TURBO CARMESÍ + CHISPAS DE ESCAPE)
        else if (fx.type === 'motorBoost') {
          const p = P(fx.x, fx.y, fx.z); if (!p) continue;
          const sc = p.scale / 54;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (let r = 0; r < 4; r++) {
            const rp = Math.min(1, prog * 1.5 - r * 0.14);
            if (rp <= 0) continue;
            const pR = P(fx.x, fx.y, fx.z + rp * 6.5);
            if (!pR) continue;
            const rr = Math.max(16, (pR.scale / 54) * (24 + rp * 115));
            ctx.strokeStyle = r % 2 === 0 ? '#ef4444' : '#ffea00';
            ctx.globalAlpha = (1 - rp) * 0.92;
            ctx.lineWidth = (6.2 - r * 1.1) * lwS;
            ctx.beginPath(); ctx.ellipse(pR.x, pR.y, rr, rr * 0.58, 0, 0, Math.PI * 2); ctx.stroke();
          }
          ctx.restore();
        }
        // 0D2) TONGAS: TÚNEL DE VELOCIDAD MOTORIZADO A LO LARGO DE TODA LA CANCHA
        else if (fx.type === 'motorTunnel') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (let seg = 0; seg < 6; seg++) {
            const tz = -12 + seg * 4.4 + ((time * 28) % 4.4);
            const pT = P(fx.x * (1 - seg * 0.08), 1.35, tz);
            if (!pT) continue;
            const rT = Math.max(18, (pT.scale / 54) * (58 + seg * 14));
            ctx.strokeStyle = seg % 2 === 0 ? '#ff3838' : '#ffea00';
            ctx.globalAlpha = a * (0.78 - seg * 0.08);
            ctx.lineWidth = (4.8 - seg * 0.4) * lwS;
            ctx.beginPath(); ctx.ellipse(pT.x, pT.y, rT * 1.15, rT * 0.56, 0, 0, Math.PI * 2); ctx.stroke();
          }
          ctx.restore();
        }
        // 0E) TONGAS: SOLO SPINETIANO (ESCALA SOL PERDIDO: ESCENARIO CÓSMICO DE 5 CUERDAS NEÓN + PILARES DE ECUALIZADOR + ONDAS DE GUITARRA!)
        else if (fx.type === 'spinetianoWaves') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = Math.min(1, a * 2.2);
          const pillarZs = [-11, -5, 1];
          for (const pz of pillarZs) {
            for (const sideX of [-C.HW + 0.2, C.HW - 0.2]) {
              const pBot = P(sideX, 0, pz);
              const hEq = 4.2 + Math.abs(Math.sin(time * 12 + pz * 0.7 + sideX)) * 4.4;
              const pTop = P(sideX, hEq, pz);
              if (!pBot || !pTop) continue;
              const colP = (pz === -5) ? '#f472b6' : '#a855f7';
              const gP = ctx.createLinearGradient(pBot.x, pBot.y, pTop.x, pTop.y);
              gP.addColorStop(0, colP);
              gP.addColorStop(0.7, 'rgba(232, 121, 249, 0.45)');
              gP.addColorStop(1, 'rgba(168, 85, 247, 0)');
              ctx.strokeStyle = gP;
              ctx.lineWidth = Math.max(6, (pBot.scale / 54) * 26);
              ctx.beginPath(); ctx.moveTo(pBot.x, pBot.y); ctx.lineTo(pTop.x, pTop.y); ctx.stroke();
            }
          }
          for (let str = 0; str < 5; str++) {
            const baseY = 2.0 + str * 0.62;
            const colS = str % 2 === 0 ? '#e879f9' : (str === 2 ? '#38bdf8' : '#f472b6');
            ctx.strokeStyle = colS;
            ctx.lineWidth = (str === 2 ? 3.2 : 2.2) * lwS;
            ctx.beginPath();
            let startedS = false;
            for (let i = 0; i <= 20; i++) {
              const wx = -C.HW + (2 * C.HW * i) / 20;
              const vib = Math.sin(i * 0.65 + time * 26 + str * 1.4) * (0.28 + Math.sin(prog * Math.PI) * 0.25);
              const ps = P(wx, baseY + vib, fx.z);
              if (!ps) continue;
              if (!startedS) { ctx.moveTo(ps.x, ps.y); startedS = true; } else ctx.lineTo(ps.x, ps.y);
            }
            ctx.stroke();
          }
          const p = P(fx.x, fx.y, fx.z);
          if (p) {
            const sc = p.scale / 54;
            const rad = Math.max(40, sc * (48 + prog * 185));
            ctx.translate(p.x, p.y);
            for (let w = 0; w < 4; w++) {
              const wr = rad * (1 - w * 0.20);
              ctx.strokeStyle = w === 0 ? '#ffffff' : (w % 2 === 0 ? '#c084fc' : '#f472b6');
              ctx.globalAlpha = a * (0.95 - w * 0.16);
              ctx.lineWidth = (4.6 - w * 0.7) * lwS;
              ctx.beginPath();
              for (let s = 0; s <= 32; s++) {
                const ang = (Math.PI * 2 * s) / 32;
                const amp = Math.sin(ang * 8 + time * 22 + w) * (9 * lwS);
                const px = Math.cos(ang) * (wr + amp), py = Math.sin(ang) * (wr * 0.62 + amp * 0.6);
                if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
              }
              ctx.closePath(); ctx.stroke();
            }
            drawStar4(ctx, 0, 0, rad * 0.35, '#ffffff');
          }
          ctx.restore();
        }
        // 1) FRAN: PORTAL DIMENSIONAL 3D GIRATORIO (VIOLETA / CIAN)
        else if (fx.type === 'portal') {
          const p = P(fx.x, fx.y, fx.z); if (!p) continue;
          const sc = (p.scale / 54);
          const rad = Math.max(12, sc * (fx.r || 1.15) * 42 * (0.4 + Math.min(1, prog * 4) * 0.6));
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.globalCompositeOperation = 'lighter';
          // Núcleo oscuro-violeta con halo neón
          const g = ctx.createRadialGradient(0, 0, rad * 0.1, 0, 0, rad * 1.45);
          g.addColorStop(0, `rgba(255,255,255,${(a * 0.9).toFixed(2)})`);
          g.addColorStop(0.35, `rgba(192,132,252,${(a * 0.85).toFixed(2)})`);
          g.addColorStop(0.70, `rgba(0,243,255,${(a * 0.48).toFixed(2)})`);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.ellipse(0, 0, rad * 1.45, rad * 1.15, 0, 0, Math.PI * 2); ctx.fill();
          // Anillos giratorios rúnicos
          ctx.strokeStyle = fx.col || '#c084fc';
          ctx.globalAlpha = a * 0.95;
          ctx.lineWidth = 3.2 * lwS;
          ctx.setLineDash([8 * lwS, 5 * lwS]);
          ctx.beginPath(); ctx.ellipse(0, 0, rad, rad * 0.78, time * 7 + (fx.seed || 0), 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = '#00f3ff';
          ctx.lineWidth = 2.0 * lwS;
          ctx.setLineDash([5 * lwS, 4 * lwS]);
          ctx.beginPath(); ctx.ellipse(0, 0, rad * 0.65, rad * 0.50, -time * 10, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
        // 2) FRAN: ONDA ESPACIO-TEMPORAL PSÍQUICA (SIN RAYITOS — PURA DISTORSIÓN ASTRAL)
        else if (fx.type === 'warpRipple') {
          const p = P(fx.x, fx.y, fx.z); if (!p) continue;
          const sc = p.scale / 54;
          const baseR = Math.max(12, sc * (18 + prog * 115));
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.globalCompositeOperation = 'lighter';
          // 3 ondas concéntricas suaves como agua en el espacio
          for (let k = 0; k < 3; k++) {
            const kr = baseR * (1 - k * 0.24);
            if (kr <= 2) continue;
            ctx.strokeStyle = k === 0 ? '#00f3ff' : '#c084fc';
            ctx.globalAlpha = a * (0.85 - k * 0.22);
            ctx.lineWidth = (3.0 - k * 0.7) * lwS;
            ctx.beginPath(); ctx.ellipse(0, 0, kr, kr * 0.72, 0, 0, Math.PI * 2); ctx.stroke();
          }
          // Destello en cruz astral al materializarse
          if (prog < 0.45) {
            const fa = (1 - prog / 0.45) * 0.95;
            ctx.globalAlpha = fa;
            drawStar4(ctx, 0, 0, baseR * 0.95, '#ffffff');
          }
          ctx.restore();
        }
        // 3) CÉSAR (LUCHA PURA): CAÑÓN MACH DE AIRE COMPRIMIDO (7 ANILLOS SÓNICOS + CONO DE VACÍO — CERO FUEGO!)
        else if (fx.type === 'cone') {
          const p0 = P(fx.x, fx.y, fx.z); if (!p0) continue;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const pFar = P(fx.x * 0.55, 1.15, fx.z - 16.5 * Math.min(1, prog * 1.8));
          if (pFar) {
            const w0 = Math.max(12, (p0.scale / 54) * 34);
            const w1 = Math.max(42, (pFar.scale / 54) * 168);
            const cg = ctx.createLinearGradient(p0.x, p0.y, pFar.x, pFar.y);
            cg.addColorStop(0, `rgba(255, 255, 255, ${(a * 0.72).toFixed(2)})`);
            cg.addColorStop(0.55, `rgba(220, 38, 38, ${(a * 0.42).toFixed(2)})`);
            cg.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = cg;
            ctx.beginPath();
            ctx.moveTo(p0.x - w0, p0.y); ctx.lineTo(p0.x + w0, p0.y);
            ctx.lineTo(pFar.x + w1, pFar.y); ctx.lineTo(pFar.x - w1, pFar.y);
            ctx.closePath(); ctx.fill();
          }
          for (let ring = 0; ring < 7; ring++) {
            const rp = Math.min(1, prog * 1.65 - ring * 0.11);
            if (rp <= 0) continue;
            const pR = P(fx.x * (1 - rp * 0.35), Math.max(0.6, fx.y - rp * 0.35), fx.z - rp * 18.0);
            if (!pR) continue;
            const rr = Math.max(18, (pR.scale / 54) * (28 + rp * 175));
            ctx.strokeStyle = ring % 2 === 0 ? '#ffffff' : '#ef4444';
            ctx.globalAlpha = (1 - rp) * 0.96;
            ctx.lineWidth = (7.4 - ring * 0.75) * lwS;
            ctx.beginPath(); ctx.ellipse(pR.x, pR.y, rr, rr * 0.64, 0, 0, Math.PI * 2); ctx.stroke();
          }
          ctx.restore();
        }
        // 4) CÉSAR (LUCHA PURA): ONDA DE CHOQUE CINÉTICA GIGANTE EN EL PIQUE (SIN FUEGO)
        else if (fx.type === 'quakeDome') {
          const p = P(fx.x, 0.08, fx.z); if (!p) continue;
          const sc = (p.scale / 54);
          const rx = Math.max(26, sc * (36 + prog * 225));
          const ry = rx * 0.42;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          // Doble onda expansiva de presión blanca y carmesí en el piso
          ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = a * 0.95; ctx.lineWidth = 5.5 * lwS;
          ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = '#dc2626'; ctx.globalAlpha = a * 0.88; ctx.lineWidth = 4.0 * lwS;
          ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * 0.72, ry * 0.72, 0, 0, Math.PI * 2); ctx.stroke();
          // Domo de aire comprimido semiesférico (puro impacto marcial)
          ctx.strokeStyle = '#f8fafc'; ctx.globalAlpha = a * 0.85; ctx.lineWidth = 3.8 * lwS;
          ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * 0.86, rx * 0.65, 0, Math.PI, Math.PI * 2); ctx.stroke();
          // Líneas de viento de impacto saliendo disparadas
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4 * lwS;
          for (let k = 0; k < 10; k++) {
            const ang = (Math.PI * 2 * k) / 10 + prog * 0.4;
            ctx.beginPath();
            ctx.moveTo(p.x + Math.cos(ang) * rx * 0.35, p.y + Math.sin(ang) * ry * 0.35);
            ctx.lineTo(p.x + Math.cos(ang) * rx * 1.35, p.y + Math.sin(ang) * ry * 1.35 - prog * 36 * lwS);
            ctx.stroke();
          }
          ctx.restore();
        }
        // 5) RANDY: TORNADO 3D DE HOJAS CORTANTES EN EL PIQUE
        else if (fx.type === 'tornado') {
          ctx.save();
          for (let tier = 0; tier < 9; tier++) {
            const u = tier / 8;
            const ty = 0.12 + u * 3.4;
            const sway = Math.sin(time * 14 + u * 5) * 0.22 * u;
            const pt = P(fx.x + sway, ty, fx.z);
            if (!pt) continue;
            const sc = pt.scale / 54;
            const rad = Math.max(12, sc * (22 + u * 92) * (0.65 + a * 0.5));
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = tier % 2 === 0 ? '#2ed573' : '#bef264';
            ctx.globalAlpha = a * (0.85 - u * 0.25);
            ctx.lineWidth = (3.4 - u * 1.4) * lwS;
            ctx.beginPath();
            ctx.ellipse(pt.x, pt.y, rad, rad * 0.32, 0, time * 12 + tier, time * 12 + tier + Math.PI * 1.45);
            ctx.stroke();
            // Hojas girando en cada nivel del embudo
            const la = time * 16 + tier * 1.7;
            const lx = pt.x + Math.cos(la) * rad * 1.12;
            const ly = pt.y + Math.sin(la) * rad * 0.36;
            ctx.globalCompositeOperation = 'source-over';
            ctx.fillStyle = '#2ed573'; ctx.strokeStyle = '#090b10'; ctx.lineWidth = 1.1;
            ctx.beginPath(); ctx.ellipse(lx, ly, 6.5 * lwS, 2.8 * lwS, la, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          }
          ctx.restore();
        }
        // 6) BROCK (AGUA): MAREJADA HIDRO-CINÉTICA LIMPIA (CRESTA EN ARCO + ESPUMA + ESTELA EN EL PISO!)
        else if (fx.type === 'wave') {
          const p = P(fx.x, 0.08, fx.z); if (!p) continue;
          const sc = p.scale / 54;
          const w = Math.max(96, sc * 340);
          const h = Math.max(30, sc * 108);
          ctx.save();
          ctx.translate(p.x, p.y);
          const wakeG = ctx.createRadialGradient(0, h * 0.10, w * 0.08, 0, h * 0.10, w * 0.56);
          wakeG.addColorStop(0, `rgba(224, 242, 254, ${(a * 0.48).toFixed(2)})`);
          wakeG.addColorStop(0.55, `rgba(0, 229, 255, ${(a * 0.28).toFixed(2)})`);
          wakeG.addColorStop(1, 'rgba(2, 132, 199, 0)');
          ctx.fillStyle = wakeG;
          ctx.beginPath(); ctx.ellipse(0, h * 0.12, w * 0.56, h * 0.34, 0, 0, Math.PI * 2); ctx.fill();

          const wg = ctx.createLinearGradient(0, -h, 0, h * 0.15);
          wg.addColorStop(0, `rgba(240, 249, 255, ${(a * 0.86).toFixed(2)})`);
          wg.addColorStop(0.28, `rgba(56, 189, 248, ${(a * 0.68).toFixed(2)})`);
          wg.addColorStop(0.72, `rgba(2, 132, 199, ${(a * 0.56).toFixed(2)})`);
          wg.addColorStop(1, `rgba(7, 89, 133, ${(a * 0.28).toFixed(2)})`);
          ctx.fillStyle = wg;
          ctx.beginPath();
          ctx.moveTo(-w * 0.52, h * 0.12);
          ctx.bezierCurveTo(-w * 0.42, -h * 0.82, -w * 0.16, -h * 1.12, 0, -h * 1.02);
          ctx.bezierCurveTo( w * 0.16, -h * 1.12,  w * 0.42, -h * 0.82, w * 0.52, h * 0.12);
          ctx.quadraticCurveTo(0, -h * 0.12, -w * 0.52, h * 0.12);
          ctx.closePath();
          ctx.fill();

          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = `rgba(255, 255, 255, ${(a * 0.94).toFixed(2)})`; ctx.lineWidth = 3.6 * lwS; ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-w * 0.46, -h * 0.18);
          ctx.bezierCurveTo(-w * 0.34, -h * 0.88, -w * 0.14, -h * 1.08, 0, -h * 0.98);
          ctx.bezierCurveTo( w * 0.14, -h * 1.08,  w * 0.34, -h * 0.88, w * 0.46, -h * 0.18);
          ctx.stroke();
          for (let d = 0; d < 10; d++) {
            const uD = (d / 9) * 2 - 1;
            const dx = uD * w * 0.44 + Math.sin(time * 14 + d) * 6 * lwS;
            const dy = -(1 - uD * uD) * h * 1.04 - (6 + (d % 3) * 7) * lwS;
            const dr = (2.4 + (d % 3) * 1.3) * lwS;
            ctx.fillStyle = d % 2 === 0 ? '#ffffff' : '#bae6fd'; ctx.globalAlpha = a * 0.88;
            ctx.beginPath(); ctx.arc(dx, dy, dr, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }
        // 6B) CÉSAR: PRESIÓN MARCIAL GRAVITATORIA (ANILLOS SÓNICOS + PEDAZOS DE CÉSPED FLOTANDO — CERO FUEGO!)
        else if (fx.type === 'cesarPressure') {
          const p = P(fx.x, 0.12, fx.z); if (!p) continue;
          const sc = p.scale / 54;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (let r = 0; r < 4; r++) {
            const rp = (prog * 1.45 + r * 0.25) % 1;
            const inv = 1 - rp;
            const rad = Math.max(20, sc * (22 + (fx.outward ? rp : inv) * 165));
            ctx.strokeStyle = r % 2 === 0 ? '#ffffff' : '#ef4444';
            ctx.globalAlpha = a * (0.92 - r * 0.14);
            ctx.lineWidth = (5.4 - r * 0.9) * lwS;
            ctx.beginPath(); ctx.ellipse(p.x, p.y, rad, rad * 0.38, 0, 0, Math.PI * 2); ctx.stroke();
          }
          ctx.globalCompositeOperation = 'source-over';
          for (let k = 0; k < 10; k++) {
            const ang = (Math.PI * 2 * k) / 10 + time * 2.4;
            const dist = 0.8 + (k % 3) * 0.55;
            const ly = 0.12 + prog * (1.2 + (k % 4) * 0.35);
            const pd = P(fx.x + Math.cos(ang) * dist, ly, fx.z + Math.sin(ang) * dist);
            if (!pd) continue;
            const dr = Math.max(3.2, (pd.scale / 54) * (6.5 + (k % 3) * 2.5));
            ctx.fillStyle = k % 2 === 0 ? '#1e3a8a' : '#475569';
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.0;
            ctx.globalAlpha = a * 0.95;
            ctx.beginPath(); ctx.rect(pd.x - dr * 0.5, pd.y - dr * 0.5, dr, dr * 0.72); ctx.fill(); ctx.stroke();
          }
          ctx.restore();
        }
        // 6C) BROCK: ANILLO DE AGUA EN CADA GOLPE DE BATERÍA
        else if (fx.type === 'brockBeatRing') {
          const p = P(fx.x, 0.08, fx.z); if (!p) continue;
          const sc = p.scale / 54;
          const rad = Math.max(20, sc * (24 + prog * 155));
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = a * 0.92;
          ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = (5.2 * a + 1.5) * lwS;
          ctx.beginPath(); ctx.ellipse(p.x, p.y, rad, rad * 0.40, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2 * lwS;
          ctx.beginPath(); ctx.ellipse(p.x, p.y - prog * 18 * lwS, rad * 0.78, rad * 0.30, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
        // 6D) RANDY: REMOLINO ESMERALDA DE HOJAS EN TORNO AL CUERPO
        else if (fx.type === 'randyVortex') {
          const p = P(fx.x, 1.0, fx.z); if (!p) continue;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (let k = 0; k < 10; k++) {
            const ang = time * 14 + k * (Math.PI * 2 / 10);
            const hOff = ((k / 10 + prog * 1.5) % 1) * 2.1;
            const pL = P(fx.x + Math.cos(ang) * (0.65 + hOff * 0.45), 0.15 + hOff, fx.z + Math.sin(ang) * 0.55);
            if (!pL) continue;
            const lr = Math.max(5, (pL.scale / 54) * 14);
            ctx.save();
            ctx.translate(pL.x, pL.y); ctx.rotate(ang);
            ctx.fillStyle = k % 2 === 0 ? '#2ed573' : '#bbf7d0';
            ctx.globalAlpha = a * 0.92;
            ctx.beginPath(); ctx.ellipse(0, 0, lr * 1.5, lr * 0.55, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
          ctx.restore();
        }
        // 6E) POKÉ: CORAZÓN PRISMÁTICO ESTELAR (DIAMANTE ARCOÍRIS COLOSAL DEL CÓMIC + 12 RAYOS DE REFRACCIÓN + FRAGMENTOS ORBITANDO!)
        else if (fx.type === 'pokeHalo') {
          const pc = P(fx.x, fx.y + 0.85, fx.z - 0.6);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          if (pc) {
            const sc = pc.scale / 54;
            const grow = Math.min(1, prog * 2.4);
            const R = Math.max(38, sc * 128 * grow);
            ctx.save();
            ctx.translate(pc.x, pc.y);
            const pg = ctx.createRadialGradient(0, 0, R * 0.12, 0, 0, R * 2.15);
            pg.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
            pg.addColorStop(0.28, 'rgba(0, 243, 255, 0.68)');
            pg.addColorStop(0.56, 'rgba(255, 119, 204, 0.56)');
            pg.addColorStop(0.80, 'rgba(250, 204, 21, 0.30)');
            pg.addColorStop(1, 'rgba(192, 132, 252, 0)');
            ctx.globalAlpha = Math.min(1, a * 2.4);
            ctx.fillStyle = pg;
            ctx.beginPath(); ctx.arc(0, 0, R * 2.15, 0, Math.PI * 2); ctx.fill();

            const prismCols = ['#00f3ff', '#ff77cc', '#facc15', '#c084fc', '#2ed573', '#38bdf8'];
            for (let r = 0; r < 12; r++) {
              const ra = (Math.PI * 2 * r) / 12 + time * 1.45;
              const rLen = R * (1.75 + Math.sin(time * 9 + r) * 0.35);
              ctx.fillStyle = prismCols[r % prismCols.length];
              ctx.globalAlpha = a * 0.52;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.lineTo(Math.cos(ra - 0.08) * rLen, Math.sin(ra - 0.08) * rLen);
              ctx.lineTo(Math.cos(ra + 0.08) * rLen, Math.sin(ra + 0.08) * rLen);
              ctx.closePath(); ctx.fill();
            }

            ctx.strokeStyle = '#00f3ff'; ctx.lineWidth = 3.2 * lwS; ctx.globalAlpha = a * 0.88;
            ctx.beginPath(); ctx.ellipse(0, 0, R * 1.55, R * 0.42, -0.30 + time * 0.4, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#ff77cc'; ctx.lineWidth = 2.8 * lwS;
            ctx.beginPath(); ctx.ellipse(0, 0, R * 1.45, R * 0.40, 0.34 - time * 0.4, 0, Math.PI * 2); ctx.stroke();

            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = Math.min(1, a * 2.6);
            const dw = R * 0.62, dh = R * 0.96;
            const dG = ctx.createLinearGradient(-dw, -dh, dw, dh);
            dG.addColorStop(0, '#ffffff'); dG.addColorStop(0.28, '#00f3ff'); dG.addColorStop(0.55, '#ff77cc'); dG.addColorStop(0.82, '#facc15'); dG.addColorStop(1, '#c084fc');
            ctx.fillStyle = dG; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.2 * lwS;
            ctx.beginPath();
            ctx.moveTo(0, -dh); ctx.lineTo(dw, -dh * 0.10); ctx.lineTo(0, dh); ctx.lineTo(-dw, -dh * 0.10); ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.48)';
            ctx.beginPath(); ctx.moveTo(0, -dh); ctx.lineTo(dw * 0.45, -dh * 0.10); ctx.lineTo(0, dh * 0.12); ctx.lineTo(-dw * 0.45, -dh * 0.10); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.6 * lwS;
            ctx.beginPath(); ctx.moveTo(-dw, -dh * 0.10); ctx.lineTo(dw, -dh * 0.10); ctx.moveTo(0, -dh); ctx.lineTo(0, dh); ctx.stroke();
            ctx.globalCompositeOperation = 'lighter';
            drawStar4(ctx, 0, -dh * 0.10, R * 0.55, '#ffffff');
            ctx.restore();
          }
          const shardCols = ['#00f3ff', '#ff77cc', '#facc15', '#c084fc', '#2ed573'];
          for (let k = 0; k < 9; k++) {
            const ang = time * 6.2 + (Math.PI * 2 * k) / 9;
            const ps = P(fx.x + Math.cos(ang) * 1.75, fx.y + Math.sin(ang) * 0.88, fx.z + Math.sin(ang * 2) * 0.65);
            if (!ps) continue;
            const sr = Math.max(7, (ps.scale / 54) * (15 + Math.sin(time * 12 + k) * 4));
            ctx.globalAlpha = a * 0.96;
            ctx.fillStyle = shardCols[k % shardCols.length]; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.3 * lwS;
            ctx.beginPath(); ctx.moveTo(ps.x, ps.y - sr * 1.25); ctx.lineTo(ps.x + sr * 0.65, ps.y); ctx.lineTo(ps.x, ps.y + sr * 1.25); ctx.lineTo(ps.x - sr * 0.65, ps.y); ctx.closePath();
            ctx.fill(); ctx.stroke();
            drawStar4(ctx, ps.x, ps.y, sr * 1.35, '#ffffff');
          }
          ctx.restore();
        }
        // 6F) TONGAS FASE 3: PULSO UMBRÍO (HAZ OSCURO CON ANILLOS CARMESÍ DE PUNTA A PUNTA)
        else if (fx.type === 'darkPulseBeam') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (let seg = 0; seg < 7; seg++) {
            const tz = fx.z + seg * 3.8 + prog * 6.5;
            const pp = P(fx.x * (1 - seg * 0.05), 1.35, tz);
            if (!pp) continue;
            const rr = Math.max(16, (pp.scale / 54) * (36 + seg * 12));
            ctx.strokeStyle = seg % 2 === 0 ? '#dc2626' : '#a855f7';
            ctx.globalAlpha = a * (0.9 - seg * 0.08);
            ctx.lineWidth = (5.4 - seg * 0.4) * lwS;
            ctx.beginPath(); ctx.ellipse(pp.x, pp.y, rr * 1.2, rr * 0.75, 0, 0, Math.PI * 2); ctx.stroke();
          }
          ctx.restore();
        }
        // 7) POKÉ: ESTALLIDO DE ESTRELLA HADA
        else if (fx.type === 'starPop') {
          const p = P(fx.x, fx.y, fx.z); if (!p) continue;
          const sc = p.scale / 54;
          const rad = Math.max(12, sc * (16 + prog * 72));
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = a;
          drawStar4(ctx, p.x, p.y, rad, fx.col || '#ff77cc');
          drawStar4(ctx, p.x, p.y, rad * 0.55, '#ffffff');
          ctx.strokeStyle = '#ffea00'; ctx.lineWidth = 2.4 * lwS;
          ctx.beginPath(); ctx.arc(p.x, p.y, rad * 0.85, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
      }
    }

    drawImpactRings3D(ctx, rings, W, H) {
      const lwS = Math.max(0.6, H / 700);
      for (let ri = rings.length - 1; ri >= 0; ri--) {
        const rg = rings[ri];
        if (!rg || !(rg.life > 0.01) || !(rg.maxLife > 0)) { rings.splice(ri, 1); continue; }
        rg._seenFrames = (rg._seenFrames || 0) + 1;
        if (rg._seenFrames > 75) { rings.splice(ri, 1); continue; }
        const p = this.cam.project(rg.x, rg.y, rg.z, W, H); if (!p) continue;
        const a = Math.max(0, Math.min(1, rg.life / rg.maxLife));
        const sc = p.scale / 54;
        const rad = ((1 - a) * (rg.big ? 132 : 74) + 12) * sc;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a * 0.96;
        ctx.strokeStyle = rg.color || '#00f3ff';
        ctx.lineWidth = Math.max(1.4, ((rg.big ? 5.2 : 3.2) * a + 1.0) * lwS);
        ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, Math.PI * 2); ctx.stroke();

        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.0, (rg.big ? 2.4 : 1.5) * a * lwS);
        ctx.beginPath(); ctx.arc(p.x, p.y, rad * 0.64, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }

    drawBallGround3D(ctx, ball, landing, W, H, time, opts = {}) {
      const reticleAlpha = opts.reticleAlpha !== undefined ? opts.reticleAlpha : 1.0;
      const psychicSense = !!opts.psychicSense;
      const lwS = Math.max(0.6, H / 700);

      if (landing && ball && !ball.held && ball.lastHitter !== 'PLAYER') {
        const lp = this.cam.project(landing.x, 0, landing.z, W, H);
        if (lp) {
          if (reticleAlpha > 0.02) {
            const baseR = Math.max(6, (lp.scale / 54) * 28), ratio = Math.max(0, Math.min(1, landing.timeLeft / Math.max(0.2, landing.totalTime)));
            ctx.save(); ctx.globalAlpha = reticleAlpha;
            ctx.fillStyle = landing.inSweetSpot ? 'rgba(255, 234, 0, 0.28)' : 'rgba(0, 243, 255, 0.16)';
            ctx.beginPath(); ctx.ellipse(lp.x, lp.y, baseR * 0.65, baseR * 0.28, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = landing.inSweetSpot ? '#ffea00' : '#00f3ff'; ctx.lineWidth = 1.8 * lwS; ctx.stroke();
            ctx.strokeStyle = ratio < 0.25 ? '#ffea00' : '#ffffff'; ctx.lineWidth = (ratio < 0.25 ? 2.6 : 1.4) * lwS;
            ctx.beginPath(); ctx.ellipse(lp.x, lp.y, baseR * (0.45 + ratio * 1.55), baseR * (0.45 + ratio * 1.55) * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
          } else if (psychicSense) {
            const pr = Math.max(5, (lp.scale / 54) * 18) * (0.85 + 0.15 * Math.sin(time * 14));
            ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55; ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 1.6 * lwS;
            ctx.beginPath(); ctx.moveTo(lp.x, lp.y - pr * 0.45); ctx.lineTo(lp.x + pr, lp.y); ctx.lineTo(lp.x, lp.y + pr * 0.45); ctx.lineTo(lp.x - pr, lp.y); ctx.closePath(); ctx.stroke(); ctx.restore();
          }
        }
      }
      if (!ball) return;
      const sh = this.cam.project(ball.x, 0, ball.z, W, H), bp = this.cam.project(ball.x, ball.y, ball.z, W, H);
      if (sh && bp && ball.y > 2.5 && !ball.held) {
        ctx.save(); ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)'; ctx.lineWidth = 1.2 * lwS; ctx.setLineDash([3, 4]);
        ctx.beginPath(); ctx.moveTo(bp.x, bp.y); ctx.lineTo(sh.x, sh.y); ctx.stroke(); ctx.restore();
      }
      if (sh) {
        const sr = Math.max(2.4, (sh.scale / 54) * 10.8 * Math.max(0.36, 1 - ball.y * 0.062));
        // Penumbra suave + núcleo de contacto nítido en el césped (sin mancha de luz difusa!)
        const penA = Math.max(0.22, 0.44 - ball.y * 0.045);
        ctx.fillStyle = `rgba(2, 6, 18, ${penA.toFixed(2)})`;
        ctx.beginPath(); ctx.ellipse(sh.x, sh.y, sr * 1.38, sr * 0.56, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(2, 6, 18, ${Math.max(0.34, 0.78 - ball.y * 0.08).toFixed(2)})`;
        ctx.beginPath(); ctx.ellipse(sh.x, sh.y, sr * 0.92, sr * 0.39, 0, 0, Math.PI * 2); ctx.fill();
      }
    }

    drawBallBody3D(ctx, ball, decoys, W, H, time, opts = {}) {
      const psychicPreServe = !!opts.psychicPreServe;
      for (const d of decoys) {
        const dp = this.cam.project(d.x, d.y, d.z, W, H); if (!dp) continue;
        const r = Math.max(3.0, (dp.scale / 54) * (d.kind === 'fairy' ? 10.5 : 8.5));
        ctx.save(); ctx.globalAlpha = Math.min(1, 0.92 * (d.life / d.maxLife));
        if (d.kind === 'fairy') {
          ctx.globalCompositeOperation = 'lighter';
          const cg = ctx.createRadialGradient(dp.x, dp.y, 1, dp.x, dp.y, r * 2.6);
          cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.4, d.color || '#ff77cc'); cg.addColorStop(1, 'rgba(0,243,255,0)');
          ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(dp.x, dp.y, r * 2.6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = d.color || '#00f3ff'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(dp.x, dp.y - r * 1.45); ctx.lineTo(dp.x + r * 0.85, dp.y); ctx.lineTo(dp.x, dp.y + r * 1.45); ctx.lineTo(dp.x - r * 0.85, dp.y); ctx.closePath();
          ctx.fill(); ctx.stroke();
          drawStar4(ctx, dp.x, dp.y, r * 2.5, '#ffffff');
        } else {
          ctx.fillStyle = d.color || '#a855f7'; ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(dp.x, dp.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }
      if (!ball) return;

      const elem = ball.element || null;
      const isPowerBall = !!(ball.isGlassBreaker || ball.isFinisher || elem);
      const elemTrailCol = elem === 'fighting' ? '#ef4444'
                         : elem === 'water'    ? '#00e5ff'
                         : elem === 'grass'    ? '#2ed573'
                         : elem === 'psychic'  ? '#c084fc'
                         : elem === 'fairy'    ? '#ff77cc'
                         : ball.contrapared    ? '#00f3ff'
                         : ball.shotType === 'slice' ? '#38bdf8'
                         : ball.shotType === 'lob'   ? '#2ed573'
                         : (ball.color || '#eaff2b');

      if (ball.trail && ball.trail.length > 1) {
        const projPts = [];
        for (let i = 0; i < ball.trail.length; i++) {
          const tr = ball.trail[i], tp = this.cam.project(tr.x, tr.y, tr.z, W, H);
          if (tp) projPts.push({ x: tp.x, y: tp.y, sc: tp.scale });
        }
        const bpNow = this.cam.project(ball.x, ball.y, ball.z, W, H);
        if (bpNow) projPts.push({ x: bpNow.x, y: bpNow.y, sc: bpNow.scale });

        if (projPts.length > 2) {
          const lastSc = projPts[projPts.length - 1].sc;
          const ribW = Math.max(2.2, (lastSc / 54) * (isPowerBall ? 7.6 : 4.8));
          drawTaperedRibbon(ctx, projPts, elemTrailCol, ribW, isPowerBall ? 0.52 : 0.40);
          if (isPowerBall) {
            drawTaperedRibbon(ctx, projPts, '#ffffff', Math.max(1.1, ribW * 0.28), 0.36);
          }
          if (ball.bossPower === 'spinetiano' && projPts.length > 4) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = '#00f3ff'; ctx.lineWidth = 1.8; ctx.globalAlpha = 0.72;
            ctx.beginPath();
            for (let i = 0; i < projPts.length; i++) {
              const pt = projPts[i], waveY = Math.sin(time * 28 + i * 1.4) * (pt.sc / 54) * 10;
              if (i === 0) ctx.moveTo(pt.x, pt.y + waveY); else ctx.lineTo(pt.x, pt.y + waveY);
            }
            ctx.stroke(); ctx.restore();
          }
        }

        for (let i = 0; i < projPts.length - 1; i++) {
          const tp = projPts[i];
          const a = (i + 1) / projPts.length;
          const rad = Math.max(1.4, (tp.sc / 54) * (2.2 + a * 5.2));
          if (elem === 'grass' && i % 2 === 0) {
            ctx.save(); ctx.globalAlpha = a * 0.9;
            drawLeaf(ctx, tp.x, tp.y, rad * 1.6, time * 12 + i, '#2ed573', '#dcfce7');
            ctx.restore();
          } else if (elem === 'fairy' && i % 2 === 0) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.95;
            drawStar4(ctx, tp.x, tp.y, rad * 2.1, i % 4 === 0 ? '#fff7ae' : '#ff99dd');
            ctx.restore();
          } else if (elem === 'fighting' && i % 3 === 1) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.85;
            ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : '#ef4444'; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.ellipse(tp.x, tp.y, rad * 1.9, rad * 1.15, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
          } else if (elem === 'water' && i % 2 === 0) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.82;
            ctx.fillStyle = '#bae6fd';
            ctx.beginPath(); ctx.arc(tp.x + Math.sin(time * 18 + i) * rad, tp.y + Math.cos(time * 16 + i) * rad * 0.6, Math.max(1.5, rad * 0.55), 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          } else if ((elem === 'psychic' || ball.bossPower === 'spinetiano') && i % 2 === 0) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.86;
            ctx.strokeStyle = i % 4 === 0 ? '#00f3ff' : '#e879f9'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(tp.x, tp.y, rad * 1.5, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
          }
        }
      }

      const bp = this.cam.project(ball.x, ball.y, ball.z, W, H); if (!bp) return;
      if (psychicPreServe && ball.held) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(bp.x, bp.y, 10, 4.5, Math.sin(time * 4) * 0.4, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }

      const br = Math.max(2.6, (bp.scale / 54) * ((ball.isGlassBreaker || ball.isFinisher) ? 10.0 : (elem ? 8.6 : 7.8)));

      const spd = Math.hypot(ball.vx || 0, ball.vy || 0, ball.vz || 0);
      const speedStretch = !ball.held && spd > 18 ? Math.min(1.24, 1 + (spd - 18) * 0.011) : 1;
      const clingSquash = ball.clingT > 0 ? 1.50 : (ball.squashT > 0 ? 1 + (ball.squashT / 0.14) * 0.35 : speedStretch);

      const bounceSq = (ball.squashT > 0) ? (1 + ball.squashT * 2.5) : clingSquash;
      ctx.save(); ctx.translate(bp.x, bp.y); ctx.scale(bounceSq, 1 / Math.sqrt(bounceSq));
      // Contorno elemental nítido (sin esfera blanca borrosa tapando la pelota!)
      if (isPowerBall && !ball.held) {
        ctx.strokeStyle = elemTrailCol;
        ctx.lineWidth = Math.max(2.0, br * 0.28);
        ctx.beginPath(); ctx.arc(0, 0, br * 1.20, 0, Math.PI * 2); ctx.stroke();
      }
      // Sombreado esférico cel-shaded nítido de pelota de pádel amarilla óptica
      const sphereG = ctx.createRadialGradient(-br * 0.32, -br * 0.34, br * 0.08, 0, 0, br * 1.04);
      sphereG.addColorStop(0, '#f7ff96');
      sphereG.addColorStop(0.56, '#dcf93c');
      sphereG.addColorStop(1, '#8ead0c');
      ctx.fillStyle = sphereG; ctx.strokeStyle = '#090b10'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 0, br, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Costuras blancas nítidas + brillo especular limpio
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.beginPath(); ctx.arc(-br * 0.30, -br * 0.32, br * 0.20, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.94)'; ctx.lineWidth = Math.max(0.95, br * 0.13);
      const spinRot = time * (8 + Math.abs(ball.spinX || 0) * 1.4);
      ctx.beginPath(); ctx.arc(0, 0, br * 0.64, spinRot, spinRot + Math.PI * 0.85); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, br * 0.56, spinRot + Math.PI, spinRot + Math.PI * 1.72); ctx.stroke();

      // Accesorios vectoriales nítidos en vuelo sin tapar la pelota
      if (!ball.held && ball.element === 'grass') {
        for (let lf = 0; lf < 4; lf++) {
          const la = time * 18 + lf * (Math.PI * 0.5);
          const lx = Math.cos(la) * br * 1.85, ly = Math.sin(la) * br * 1.35;
          ctx.fillStyle = lf % 2 === 0 ? '#2ed573' : '#bef264';
          ctx.strokeStyle = '#090b10'; ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.ellipse(lx, ly, br * 0.52, br * 0.24, la, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      } else if (!ball.held && ball.element === 'water') {
        ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(0, 0, br * 1.52, time * 11, time * 11 + Math.PI * 1.35); ctx.stroke();
        for (let w = 0; w < 3; w++) {
          const wa = time * 14 + w * (Math.PI * 2 / 3);
          ctx.fillStyle = '#bae6fd';
          ctx.beginPath(); ctx.arc(Math.cos(wa) * br * 1.65, Math.sin(wa) * br * 1.45, Math.max(1.4, br * 0.22), 0, Math.PI * 2); ctx.fill();
        }
      } else if (!ball.held && ball.element === 'fighting') {
        const backX = -(ball.vx || 0), backZ = -(ball.vz || 0);
        const dirA = Math.atan2(-backZ * 0.55 - (ball.vy || 0) * 0.25, backX * 0.85 || -1);
        ctx.save(); ctx.rotate(dirA);
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.moveTo(-br * 3.2, -br * 1.25); ctx.lineTo(br * 0.6, 0); ctx.lineTo(-br * 3.2, br * 1.25); ctx.stroke();
        ctx.restore();
      } else if (!ball.held && ball.element === 'psychic') {
        ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.ellipse(0, 0, br * 1.85, br * 0.72, time * 10, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#00f3ff'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.ellipse(0, 0, br * 1.65, br * 0.62, -time * 8, 0, Math.PI * 2); ctx.stroke();
      } else if (!ball.held && ball.element === 'fairy') {
        ctx.strokeStyle = '#ff77cc'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.ellipse(0, 0, br * 1.80, br * 0.85, time * 7, 0, Math.PI * 2); ctx.stroke();
        for (let k = 0; k < 3; k++) {
          const a = time * 10 + k * (Math.PI * 2 / 3);
          drawStar4(ctx, Math.cos(a) * br * 1.75, Math.sin(a) * br * 1.30, br * 0.45, k % 2 === 0 ? '#fef08a' : '#ff99dd');
        }
      }
      if (!ball.held && (ball.bossPower || ball.isGlassBreaker)) {
        ctx.strokeStyle = ball.bossPower === 'panadero' ? '#fbbf24' : (ball.bossPower === 'spinetiano' ? '#e879f9' : '#ff2a00');
        ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.ellipse(0, 0, br * 1.75, br * 0.85, time * 10, 0, Math.PI * 2); ctx.stroke();
      }

      // Fresnel sutil en el blindex lateral cuando la pelota roza la pared
      if (!ball.held && (C.HW - Math.abs(ball.x)) < 3.5) {
        const sx = ball.x < 0 ? -C.HW : C.HW;
        const fProx = 1 - (C.HW - Math.abs(ball.x)) / 3.5;
        const pTop = this.cam.project(sx, 2.8, ball.z, W, H);
        const pBot = this.cam.project(sx, 0, ball.z, W, H);
        if (pTop && pBot) {
          ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = elemTrailCol || '#00f3ff';
          ctx.globalAlpha = fProx * 0.45;
          ctx.lineWidth = 3.0;
          ctx.beginPath(); ctx.moveTo(pTop.x, pTop.y); ctx.lineTo(pBot.x, pBot.y); ctx.stroke();
          ctx.restore();
        }
      }

      // Indicador nítido de punto dulce en perímetro exterior (sin destello blanco encimado!)
      const g = window.game;
      if (g && g.player && !ball.held && ball.lastHitter !== 'PLAYER' && ball.vz > 0) {
        const distP = Math.hypot(ball.x - g.player.x, ball.z - g.player.z);
        if (distP < 2.25 && ball.y > 0.35 && ball.y < 2.35) {
          const pulse = 0.65 + 0.35 * Math.sin(time * 24);
          ctx.strokeStyle = '#ffea00';
          ctx.lineWidth = 1.8;
          ctx.globalAlpha = 0.85 * pulse;
          ctx.beginPath();
          ctx.arc(0, 0, br * (1.28 + pulse * 0.14), 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    drawBall3D(ctx, ball, decoys, landing, W, H, time, opts = {}) {
      this.drawBallGround3D(ctx, ball, landing, W, H, time, opts);
      this.drawBallBody3D(ctx, ball, decoys, W, H, time, opts);
    }

    drawAnimeCutInCanvas(ctx, W, H, cutIn) {
      if (!cutIn || cutIn.timer <= 0 || !cutIn.charData) return;
      const p = 1 - Math.max(0, cutIn.timer / cutIn.maxTimer), slideIn = Math.min(1, p * 7.5);
      const mode = cutIn.mode || 'standard', col = cutIn.charData.color || '#ffea00';

      ctx.save();
      if (mode === 'eyes') {
        ctx.fillStyle = 'rgba(4, 2, 12, 0.72)'; ctx.fillRect(0, 0, W, H);
        const stripH = Math.min(120, H * 0.18) * slideIn;
        ctx.translate(W * 0.5, H * 0.44); ctx.rotate(-0.035);
        ctx.fillStyle = '#07040e'; ctx.fillRect(-W * 0.65, -stripH * 0.5, W * 1.3, stripH);
        ctx.fillStyle = '#d99a74'; ctx.fillRect(-W * 0.28, -stripH * 0.46, W * 0.56, stripH * 0.92);
        ctx.fillStyle = 'rgba(12, 4, 20, 0.55)'; ctx.fillRect(-W * 0.28, -stripH * 0.46, W * 0.56, stripH * 0.32);
        [-1, 1].forEach(side => {
          const ex = side * Math.min(115, W * 0.11);
          ctx.strokeStyle = '#ffe600'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(ex - side * 44, -22); ctx.lineTo(ex + side * 48, -10); ctx.stroke();
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(ex, 4, 34, 15, side * -0.08, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#00f3ff'; ctx.beginPath(); ctx.arc(ex, 4, 13, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex, 4, 6, 0, Math.PI * 2); ctx.fill();
          ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#00f3ff'; ctx.lineWidth = 3;
          const flare = 26 + p * 75;
          ctx.beginPath(); ctx.moveTo(ex - flare, 4); ctx.lineTo(ex + flare, 4); ctx.moveTo(ex, 4 - flare * 0.45); ctx.lineTo(ex, 4 + flare * 0.45); ctx.stroke();
          ctx.globalCompositeOperation = 'source-over';
        });
        ctx.fillStyle = '#ffe600'; ctx.fillRect(-W * 0.65, -stripH * 0.5, W * 1.3, 4); ctx.fillRect(-W * 0.65, stripH * 0.5 - 4, W * 1.3, 4);
        ctx.textAlign = 'center'; ctx.font = 'italic 900 18px "Orbitron", sans-serif'; ctx.fillStyle = '#ffe600';
        ctx.fillText(cutIn.title || '¡TE TENGO EN LA MIRA!', 0, stripH * 0.5 + 26); ctx.restore(); return;
      }

      const isAscended = mode === 'ascended', isSmash = mode === 'smash';
      const barH = Math.min(isAscended ? 250 : 195, H * (isAscended ? 0.36 : 0.28));
      ctx.fillStyle = `rgba(5, 2, 14, ${((isAscended ? 0.82 : 0.58) * slideIn).toFixed(2)})`; ctx.fillRect(0, 0, W, H);
      ctx.translate(W * 0.5, H * 0.5); ctx.rotate(isSmash ? 0.045 : -0.052);
      const curH = barH * slideIn;

      const grad = ctx.createLinearGradient(-W * 0.6, 0, W * 0.6, 0);
      if (isAscended) { grad.addColorStop(0, '#070414'); grad.addColorStop(0.22, col); grad.addColorStop(0.50, '#ffffff'); grad.addColorStop(0.62, '#ffea00'); grad.addColorStop(0.84, col); grad.addColorStop(1, '#070414'); }
      else if (isSmash) { grad.addColorStop(0, '#140208'); grad.addColorStop(0.35, '#ff2a00'); grad.addColorStop(0.68, '#ffbe0b'); grad.addColorStop(1, '#140208'); }
      else { grad.addColorStop(0, '#070414'); grad.addColorStop(0.32, col); grad.addColorStop(0.70, '#120826'); grad.addColorStop(1, '#070414'); }
      ctx.fillStyle = grad; ctx.fillRect(-W * 0.65, -curH * 0.5, W * 1.3, curH);

      ctx.strokeStyle = isAscended ? 'rgba(255,255,255,0.62)' : 'rgba(255,255,255,0.34)'; ctx.lineWidth = isAscended ? 3.5 : 2;
      for (let i = 0; i < 20; i++) {
        const ly = -curH * 0.45 + (i / 19) * curH * 0.9, lx = ((Date.now() * (isSmash || isAscended ? 3.0 : 1.9) + i * 197) % (W * 1.2)) - W * 0.6;
        ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + 170 + (i % 3) * 90, ly); ctx.stroke();
      }
      ctx.fillStyle = isAscended ? '#ffffff' : '#ffea00'; ctx.fillRect(-W * 0.65, -curH * 0.5, W * 1.3, isAscended ? 8 : 5);
      ctx.fillStyle = isSmash ? '#ff3838' : '#00f3ff'; ctx.fillRect(-W * 0.65, curH * 0.5 - (isAscended ? 8 : 5), W * 1.3, isAscended ? 8 : 5);

      if (slideIn > 0.42) {
        const portSize = Math.round(barH * 0.86), px = -Math.min(360, W * 0.36), py = -portSize * 0.5;
        ctx.fillStyle = isAscended ? '#ffea00' : '#ffffff'; ctx.fillRect(px - 5, py - 5, portSize + 10, portSize + 10);
        drawPortraitInCtx(ctx, px, py, portSize, portSize, cutIn.charData, true, (isSmash || cutIn.isSaiyan) ? 'saiyan' : 'normal');
        const tx = px + portSize + 28;
        ctx.textAlign = 'left'; ctx.font = `900 ${isAscended ? 17 : 15}px "Orbitron", sans-serif`;
        ctx.fillStyle = '#070514'; ctx.fillText(cutIn.sub, tx + 2, -20);
        ctx.fillStyle = isAscended ? '#070514' : '#ffea00'; ctx.fillText(cutIn.sub, tx, -22);
        const titleSize = Math.min(isAscended ? 50 : 44, Math.max(24, Math.round(W * 0.037)));
        ctx.font = `italic 900 ${titleSize}px "Orbitron", sans-serif`;
        ctx.fillStyle = '#070514'; ctx.fillText(cutIn.title, tx + 4, 28);
        ctx.fillStyle = '#ffffff'; ctx.fillText(cutIn.title, tx, 24);
      }
      if ((isSmash || isAscended) && p < 0.20) { ctx.fillStyle = `rgba(255,255,255,${((0.20 - p) * 3.5).toFixed(2)})`; ctx.fillRect(-W, -H, W * 2, H * 2); }
      ctx.restore();
    }

    drawCinematicOverlay(ctx, W, H, cine) {
      if (!cine || !cine.active) return;
      if (cine.whiteFlash > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(1, cine.whiteFlash).toFixed(2)})`; ctx.fillRect(0, 0, W, H); }
      if (cine.blackCut > 0) { ctx.fillStyle = `rgba(4, 2, 10, ${Math.min(1, cine.blackCut).toFixed(2)})`; ctx.fillRect(0, 0, W, H); }
    }
  }

  window.COURT_3D = C;
  window.Renderer3D = Renderer3D;
  window.drawAnimePortrait = drawAnimePortrait;
})(window);