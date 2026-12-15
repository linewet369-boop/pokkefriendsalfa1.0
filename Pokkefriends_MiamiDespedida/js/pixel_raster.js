// ============================================================================
// js/pixel_raster.js v12.0 — SPINE-DRIVEN TORSO, CLEAN THIGH GAP & 3D SNEAKERS
// - Torso curvado siguiendo la columna 3D real (pelvis -> cintura -> pecho)
// - Corte pélvico atlético en V dejando espacio limpio entre los muslos
//   (sin bloque cuadrado ni líneas colgantes en la entrepierna)
// - Esqueleto debug completo con columna vertebral articulada y pies 3D
// - Zapatillas 3D reales 360° + Paleta lágrima 3D (-22%) + Pelota 3D (-20%)
// ============================================================================
(function (window) {
  'use strict';

  const IS_LE = new Uint8Array(new Uint32Array([0x11223344]).buffer)[0] === 0x44;

  function hexToU32(hex) {
    if (!hex || hex[0] !== '#') return 0xFFFFFFFF;
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return IS_LE
      ? ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0
      : ((r << 24) | (g << 16) | (b << 8) | 255) >>> 0;
  }

  function packRamp(r) {
    if (!r) return null;
    return {
      hi:   hexToU32(r.hi),
      mid:  hexToU32(r.mid),
      sh:   hexToU32(r.sh),
      deep: hexToU32(r.deep || r.sh),
      line: hexToU32(r.line || '#0c0e1c'),
      raw:  r
    };
  }

  // =========================================================================
  // 1) ROSTER BASE (MISMA MAQUETA HEROICA + PERSONALIDAD Y PALETA POR PERSONAJE)
  // =========================================================================
  const ROSTER_RAW = {
    poke: {
      build: { sh: 1.04, limb: 1.04, h: 1.00 }, stance: 'athletic',
      skin:  { hi: '#fbd3b4', mid: '#eaa980', sh: '#bc7354', deep: '#8a4a38', line: '#361518' },
      suit:  { hi: '#ff8259', mid: '#e03924', sh: '#961b24', deep: '#5c0e1c', line: '#260812' },
      pants: { hi: '#eb5038', mid: '#be2a1e', sh: '#741422', deep: '#460a18', line: '#200610' },
      dark:  { hi: '#465a80', mid: '#212d47', sh: '#11182b', deep: '#090d1a', line: '#060812' },
      pad:   { hi: '#60a5fa', mid: '#2563eb', sh: '#17378a', deep: '#0f2059', line: '#0a1233' },
      shoe:  { hi: '#f87171', mid: '#dc2626', sh: '#881822', deep: '#4c0d16', line: '#200610' },
      accent: '#fde047', accentSh: '#ca8a04', crystal: '#ff66cc', crystalHi: '#ffffff',
      padel: { rim: '#dc2626', rimHi: '#ff8a65', rimSh: '#7c1718', face: '#192136', faceHi: '#2c3b5e', stripe: '#fde047', acc: '#ff66cc' },
      hairStyle: 'bald', bareArms: false, starPad: true,
      auraType: 'fairy', auraCol: '#ff77cc', auraCol2: '#fef08a', smear: '#ff77cc',
      shadowTint: 'rgba(10, 14, 34, 0.56)'
    },
    tongas: {
      build: { sh: 1.14, limb: 1.12, h: 1.04 }, stance: 'boss',
      skin:  { hi: '#f5c7a6', mid: '#df9f78', sh: '#ab6a4c', deep: '#7a4434', line: '#321514' },
      suit:  { hi: '#435478', mid: '#1d253d', sh: '#0e1324', deep: '#070914', line: '#05060e' },
      pants: { hi: '#344060', mid: '#171e30', sh: '#0b0f1c', deep: '#060812', line: '#04050c' },
      dark:  { hi: '#3a4963', mid: '#182032', sh: '#0a0e1a', deep: '#060810', line: '#04050b' },
      pad: null,
      shoe:  { hi: '#4c5b75', mid: '#202536', sh: '#0e111c', deep: '#07080f', line: '#04050b' },
      accent: '#f8fafc', accentSh: '#94a3b8', crystal: null,
      padel: { rim: '#4338ca', rimHi: '#818cf8', rimSh: '#1e1b4b', face: '#141829', faceHi: '#293252', stripe: '#f43f5e', acc: '#f8fafc' },
      hairStyle: 'spiky', hair: { hi: '#4d3c3d', mid: '#1e161a', sh: '#0d090e', deep: '#060308', line: '#040206' },
      bareArms: true, whiteHarness: true,
      auraType: 'rival', auraCol: '#f43f5e', auraCol2: '#a855f7', smear: '#f43f5e',
      shadowTint: 'rgba(16, 6, 28, 0.62)'
    },
    cesar: {
      build: { sh: 1.10, limb: 1.08, h: 1.01 }, stance: 'boxer',
      skin:  { hi: '#f9cfa9', mid: '#e6a982', sh: '#b47252', deep: '#824b38', line: '#341715' },
      suit:  { hi: '#2dd4bf', mid: '#0d9488', sh: '#09585c', deep: '#06333c', line: '#051f26' },
      pants: { hi: '#3c4d66', mid: '#1e293b', sh: '#0f172a', deep: '#080c18', line: '#060912' },
      dark:  { hi: '#3c4d66', mid: '#1e293b', sh: '#0f172a', deep: '#080c18', line: '#060912' },
      pad:   { hi: '#4f627d', mid: '#1e293b', sh: '#0f172a', deep: '#080c18', line: '#060912' },
      shoe:  { hi: '#2dd4bf', mid: '#0f766e', sh: '#084445', deep: '#05282c', line: '#041a1e' },
      accent: '#38bdf8', accentSh: '#0284c7', crystal: '#00f3ff', crystalHi: '#ffffff',
      padel: { rim: '#0d9488', rimHi: '#5eead4', rimSh: '#084c4a', face: '#162134', faceHi: '#283d5c', stripe: '#38bdf8', acc: '#fb923c' },
      hairStyle: 'curly', hair: { hi: '#44444d', mid: '#1a1a1f', sh: '#0b0b0e', deep: '#060608', line: '#040406' },
      bareArms: false,
      auraType: 'ember', auraCol: '#fb923c', auraCol2: '#38bdf8', smear: '#2dd4bf',
      shadowTint: 'rgba(8, 18, 34, 0.56)'
    },
    fran: {
      build: { sh: 1.02, limb: 1.00, h: 1.06 }, stance: 'psychic', hover: 'momentary',
      skin:  { hi: '#bae6fd', mid: '#38bdf8', sh: '#0369a1', deep: '#08416e', line: '#072242' },
      suit:  { hi: '#ffffff', mid: '#dce6f2', sh: '#8da3c2', deep: '#556c8f', line: '#1a2944' },
      pants: { hi: '#3c4d66', mid: '#1e293b', sh: '#0f172a', deep: '#080c18', line: '#060912' },
      dark:  { hi: '#3c4d66', mid: '#1e293b', sh: '#0f172a', deep: '#080c18', line: '#060912' },
      pad:   { hi: '#7dd3fc', mid: '#0284c7', sh: '#0c4a6e', deep: '#082f4a', line: '#061c32' },
      shoe:  { hi: '#7dd3fc', mid: '#0284c7', sh: '#0c4a6e', deep: '#082f4a', line: '#061c32' },
      accent: '#38bdf8', accentSh: '#0284c7', headband: '#ffffff', gem: '#ef4444',
      crystal: '#c084fc', crystalHi: '#ffffff',
      padel: { rim: '#0284c7', rimHi: '#7dd3fc', rimSh: '#0c4a6e', face: '#162038', faceHi: '#2d416b', stripe: '#c084fc', acc: '#ffffff' },
      hairStyle: 'headband', hair: { hi: '#384863', mid: '#111827', sh: '#070b14', deep: '#04060c', line: '#03040a' },
      bareArms: false, coatTails: true,
      auraType: 'psychic', auraCol: '#38bdf8', auraCol2: '#c084fc', smear: '#c084fc',
      shadowTint: 'rgba(12, 10, 36, 0.50)'
    },
    randy: {
      build: { sh: 1.03, limb: 1.03, h: 0.98 }, stance: 'crouch',
      skin:  { hi: '#f4c9a6', mid: '#dd9e76', sh: '#ab6c4d', deep: '#7a4533', line: '#331614' },
      suit:  { hi: '#7c985e', mid: '#4d603a', sh: '#2b3920', deep: '#192412', line: '#0f170b' },
      pants: { hi: '#667e4d', mid: '#3f5030', sh: '#222e19', deep: '#141c0f', line: '#0d1409' },
      dark:  { hi: '#414d5e', mid: '#1f2937', sh: '#111827', deep: '#080c14', line: '#060910' },
      pad:   { hi: '#5e7448', mid: '#36422b', sh: '#1d2517', deep: '#11160e', line: '#0b1008' },
      shoe:  { hi: '#4ade80', mid: '#2f4728', sh: '#182614', deep: '#0d170b', line: '#091107' },
      accent: '#4ade80', accentSh: '#16a34a',
      cap:   { hi: '#4f5e75', mid: '#1f2937', sh: '#0f172a', deep: '#080c16', line: '#060910' },
      crystal: '#4ade80', crystalHi: '#dcfce7',
      padel: { rim: '#22c55e', rimHi: '#86efac', rimSh: '#14532d', face: '#162228', faceHi: '#29404a', stripe: '#4ade80', acc: '#fde047' },
      hairStyle: 'backcap', hair: { hi: '#473732', mid: '#1c1917', sh: '#0c0a09', deep: '#060505', line: '#050404' },
      bareArms: false,
      auraType: 'leaf', auraCol: '#4ade80', auraCol2: '#bbf7d0', smear: '#4ade80',
      shadowTint: 'rgba(8, 20, 22, 0.56)'
    },
    brock: {
      build: { sh: 1.16, limb: 1.14, h: 1.02 }, stance: 'heavy',
      skin:  { hi: '#f2c5a6', mid: '#dc9c76', sh: '#aa6a4b', deep: '#784432', line: '#321514' },
      suit:  { hi: '#eab308', mid: '#a36407', sh: '#603506', deep: '#3b1e04', line: '#221103' },
      pants: { hi: '#ca8a04', mid: '#854d0e', sh: '#4c2906', deep: '#2e1804', line: '#1d0e03' },
      dark:  { hi: '#4d4843', mid: '#292524', sh: '#171413', deep: '#0d0b0a', line: '#080706' },
      pad:   { hi: '#615c56', mid: '#3d3835', sh: '#211e1c', deep: '#12100f', line: '#0b0908' },
      shoe:  { hi: '#b45309', mid: '#78350f', sh: '#471b04', deep: '#290f02', line: '#1c0a02' },
      accent: '#22d3ee', accentSh: '#0891b2', crystal: '#22d3ee', crystalHi: '#ecfeff',
      padel: { rim: '#ca8a04', rimHi: '#fde047', rimSh: '#713f12', face: '#1c2030', faceHi: '#343c59', stripe: '#22d3ee', acc: '#fde047' },
      hairStyle: 'curly_beard', hair: { hi: '#423129', mid: '#1c1410', sh: '#0c0806', deep: '#060403', line: '#040302' },
      bareArms: false,
      auraType: 'water', auraCol: '#22d3ee', auraCol2: '#e0f2fe', smear: '#22d3ee',
      shadowTint: 'rgba(8, 18, 34, 0.58)'
    }
  };

  const ROSTER = {};
  for (const id of Object.keys(ROSTER_RAW)) {
    const r = ROSTER_RAW[id];
    ROSTER[id] = Object.assign({}, r, {
      uSkin:  packRamp(r.skin),
      uSuit:  packRamp(r.suit),
      uPants: packRamp(r.pants),
      uDark:  packRamp(r.dark),
      uPad:   packRamp(r.pad),
      uShoe:  packRamp(r.shoe),
      uHair:  packRamp(r.hair),
      uCap:   packRamp(r.cap),
      uAcc:   hexToU32(r.accent),
      uAccSh: hexToU32(r.accentSh),
      uCrys:  r.crystal ? hexToU32(r.crystal) : 0,
      uCrysH: r.crystalHi ? hexToU32(r.crystalHi) : 0,
      uBand:  r.headband ? hexToU32(r.headband) : 0,
      uGem:   r.gem ? hexToU32(r.gem) : 0
    });
  }

  const ECLIPSE_SUIT = packRamp({ hi: '#6d28d9', mid: '#18092e', sh: '#0a0317', deep: '#05010d', line: '#04010a' });
  const WRIST_GOLD   = packRamp({ hi: '#fef08a', mid: '#facc15', sh: '#ca8a04', deep: '#854d0e', line: '#422006' });
  const U_WHITE      = hexToU32('#ffffff');
  const U_EVA_HI     = hexToU32('#f8fafc');
  const U_EVA_SH     = hexToU32('#cbd5e1');
  const U_SOLE_BASE  = hexToU32('#94a3b8');
  const U_BALD_HI    = hexToU32('#fff1e3');
  const U_MOUTH      = hexToU32('#7f1d1d');
  const U_BROW_NORM  = hexToU32('#181020');
  const U_BROW_DARK  = hexToU32('#f43f5e');
  const U_IRIS_POKE  = hexToU32('#0284c7');
  const U_IRIS_BASE  = hexToU32('#1e293b');
  const U_IRIS_DARK  = hexToU32('#ff2a55');
  const U_PUPIL      = hexToU32('#0f172a');
  const U_GEM_HI     = hexToU32('#fca5a5');
  const U_SOCK_LIGHT = hexToU32('#e2e8f0');
  const U_ECLIPSE_LN = hexToU32('#1b0528');
  const U_ECLIPSE_AC = hexToU32('#f43f5e');

  // =========================================================================
  // 2) BUFFER RÁPIDO REUTILIZABLE (0 ASIGNACIONES EN RAM POR FRAME)
  // =========================================================================
  class FastPixelBuffer {
    constructor(w, h) {
      this.w = w; this.h = h;
      this.canvas = document.createElement('canvas');
      this.canvas.width = w; this.canvas.height = h;
      this.ctx = this.canvas.getContext('2d');
      this.img = this.ctx.createImageData(w, h);
      this.u32 = new Uint32Array(this.img.data.buffer);
      this.ink = new Uint32Array(w * h);
      this.solid = new Uint8Array(w * h);
    }

    clear() {
      this.u32.fill(0);
      this.solid.fill(0);
    }

    set(x, y, colU32, lineU32) {
      const ix = (x + 0.5) | 0, iy = (y + 0.5) | 0;
      if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return;
      const p = iy * this.w + ix;
      this.u32[p] = colU32;
      this.ink[p] = lineU32;
      this.solid[p] = 1;
    }

    rect(x, y, w, h, colU32, lineU32) {
      const x0 = Math.round(x), y0 = Math.round(y), rw = Math.round(w), rh = Math.round(h);
      for (let dy = 0; dy < rh; dy++) {
        for (let dx = 0; dx < rw; dx++) this.set(x0 + dx, y0 + dy, colU32, lineU32);
      }
    }

    ellipse(cx, cy, rx, ry, ramp, lx = -0.62, ly = -0.68) {
      const x0 = Math.floor(cx - rx - 1), x1 = Math.ceil(cx + rx + 1);
      const y0 = Math.floor(cy - ry - 1), y1 = Math.ceil(cy + ry + 1);
      const irx = Math.max(0.5, rx), iry = Math.max(0.5, ry);
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const nx = (x - cx) / irx, ny = (y - cy) / iry;
          if (nx * nx + ny * ny <= 1.0) {
            const dot = nx * lx + ny * ly;
            const col = dot > 0.42 ? ramp.hi : (dot < -0.52 ? ramp.deep : (dot < -0.15 ? ramp.sh : ramp.mid));
            this.set(x, y, col, ramp.line);
          }
        }
      }
    }

    limb(x1, y1, x2, y2, r1, r2, ramp, bulge = 0.18, seamRight = false) {
      const dx = x2 - x1, dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      const steps = Math.max(6, Math.ceil(len * 2.2));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const cx = x1 + dx * t, cy = y1 + dy * t;
        const r = (r1 + (r2 - r1) * t) * (1 + Math.sin(t * Math.PI) * bulge);
        const rLim = r + 0.22, rLim2 = rLim * rLim;
        const ir = Math.ceil(r + 0.5);
        for (let oy = -ir; oy <= ir; oy++) {
          const py = Math.round(cy + oy), ddy = py - cy;
          for (let ox = -ir; ox <= ir; ox++) {
            const px = Math.round(cx + ox), ddx = px - cx;
            if (ddx * ddx + ddy * ddy <= rLim2) {
              const side = ddx * 0.78 + ddy * 0.34;
              let col = ramp.mid;
              if (side < -r * 0.36) col = ramp.hi;
              else if (side > r * 0.56) col = ramp.deep;
              else if (side > r * 0.16) col = ramp.sh;
              if (seamRight && side > r * 0.76) col = ramp.line;
              this.set(px, py, col, ramp.line);
            }
          }
        }
      }
    }

    line(x0, y0, x1, y1, colU32, lineU32) {
      let ix0 = Math.round(x0), iy0 = Math.round(y0);
      const ix1 = Math.round(x1), iy1 = Math.round(y1);
      const dx = Math.abs(ix1 - ix0), dy = Math.abs(iy1 - iy0);
      const sx = ix0 < ix1 ? 1 : -1, sy = iy0 < iy1 ? 1 : -1;
      let err = dx - dy;
      while (true) {
        this.set(ix0, iy0, colU32, lineU32);
        if (ix0 === ix1 && iy0 === iy1) break;
        const e2 = err * 2;
        if (e2 > -dy) { err -= dy; ix0 += sx; }
        if (e2 < dx) { err += dx; iy0 += sy; }
      }
    }

    finalize(forcedOutlineU32, stadiumRim, turfBounce, footY) {
      const w = this.w, h = this.h, s = this.solid, u32 = this.u32, ink = this.ink;
      const d = this.img.data;

      if (stadiumRim || turfBounce) {
        const bounceTop = (footY || (h - 7)) - 13;
        for (let y = 2; y < h - 2; y++) {
          const row = y * w;
          const inBounce = turfBounce && y >= bounceTop;
          for (let x = 2; x < w - 2; x++) {
            const p = row + x;
            if (!s[p]) continue;
            const i = p << 2;
            if (stadiumRim && !s[p - w] && !s[p - 1]) {
              d[i]     = Math.min(255, d[i] + 22);
              d[i + 1] = Math.min(255, d[i + 1] + 28);
              d[i + 2] = Math.min(255, d[i + 2] + 38);
            }
            if (inBounce && !s[p + w]) {
              d[i]     = Math.max(0, d[i] - 8);
              d[i + 1] = Math.min(255, d[i + 1] + 10);
              d[i + 2] = Math.min(255, d[i + 2] + 26);
            }
          }
        }
      }

      for (let y = 1; y < h - 1; y++) {
        const row = y * w;
        for (let x = 1; x < w - 1; x++) {
          const p = row + x;
          if (s[p]) continue;
          let nb = -1;
          if (s[p - 1]) nb = p - 1;
          else if (s[p + 1]) nb = p + 1;
          else if (s[p - w]) nb = p - w;
          else if (s[p + w]) nb = p + w;
          if (nb !== -1) u32[p] = forcedOutlineU32 || ink[nb];
        }
      }

      this.ctx.putImageData(this.img, 0, 0);
      return this.canvas;
    }
  }

  // =========================================================================
  // 3) ZAPATILLA DE PÁDEL 3D REAL (DEPTH-SORT INTERNO TALÓN <-> PUNTERA)
  // =========================================================================
  function drawSneaker3DPx(pb, ank, heel, toe, pal, uAcc) {
    const hPt = heel || { x: ank.x, y: ank.y + 1.5, z: ank.z - 1.2 };
    const dx = toe.x - hPt.x, dy = toe.y - hPt.y, dz = toe.z - hPt.z;
    const toeAway = dz > 0.15;
    const facingCam = dz < -0.9;
    const foreshorten = 1 - Math.min(1, Math.abs(dx) / 5.4);

    const sh = pal.uShoe, dk = pal.uDark;
    const steps = 12;

    pb.line(ank.x - 1.4, ank.y - 0.6, ank.x + 1.4, ank.y - 0.6, dk.mid, sh.line);

    for (let s = 0; s <= steps; s++) {
      const t = toeAway ? (1 - s / steps) : (s / steps);
      const sx = hPt.x + dx * t, sy = hPt.y + dy * t;
      const baseHalfW = t < 0.22 ? 1.55 : (t < 0.74 ? 1.85 : (1.85 - ((t - 0.74) / 0.26) * 0.75));
      const hw = Math.max(0.45, baseHalfW * (0.28 + 0.72 * foreshorten));
      const iHw = Math.round(hw);

      let upperH;
      if (t < 0.24) upperH = 3.0;
      else if (t < 0.56) upperH = 2.4 - ((t - 0.24) / 0.32) * 0.4;
      else upperH = 2.0 - ((t - 0.56) / 0.44) * 0.95;
      const iUh = Math.max(1, Math.round(upperH));

      for (let ox = -iHw; ox <= iHw; ox++) {
        const px = sx + ox;
        const soleCol = (ox > 0 || (toeAway && t > 0.7)) ? U_EVA_SH : U_EVA_HI;
        pb.set(px, sy + 0.5, U_SOLE_BASE, sh.line);
        pb.set(px, sy,       soleCol,     sh.line);

        for (let uy = 1; uy <= iUh; uy++) {
          let col;
          if (t < 0.22) {
            if (t < 0.10 && uy === iUh && Math.abs(ox) <= 0.5) col = uAcc;
            else col = ox < 0 ? dk.hi : (ox > 0 ? dk.deep : dk.mid);
          } else if (t > 0.34 && t < 0.62 && uy === 1) {
            col = uAcc;
          } else if (facingCam && t > 0.30 && t < 0.68 && uy === iUh && ox === 0) {
            col = U_EVA_HI;
          } else if (t > 0.76) {
            col = (ox <= 0 && !toeAway) ? sh.hi : (ox > 0 ? sh.sh : sh.mid);
          } else {
            col = ox < 0 ? sh.hi : (ox > 0 ? sh.sh : sh.mid);
          }
          pb.set(px, sy - uy, col, sh.line);
        }
      }
    }
  }

  let defaultCharBuf = null;

  function renderCharacter(sk, charId, isDarkVariant = false, targetBuf = null) {
    const R = window.Rig3DCore || { SW: 76, SH: 80, FOOT_Y: 73 };
    const pb = targetBuf || defaultCharBuf || (defaultCharBuf = new FastPixelBuffer(R.SW, R.SH));
    pb.clear();

    const pal = ROSTER[charId] || ROSTER.poke;
    const bld = pal.build || { sh: 1, limb: 1, h: 1 };
    const uSuit = (isDarkVariant && charId === 'tongas') ? ECLIPSE_SUIT : pal.uSuit;
    const uAcc  = (isDarkVariant && charId === 'tongas') ? U_ECLIPSE_AC : pal.uAcc;

    const cosY = Math.cos(sk.chestYaw), sinY = Math.sin(sk.chestYaw);
    const showingBack = cosY >= -0.05;
    const headYaw = sk.headYaw !== undefined ? sk.headYaw : sk.chestYaw;
    const cosH = Math.cos(headYaw), sinH = Math.sin(headYaw);
    const headBack = cosH > 0.22;

    const ops = [];
    const addOp = (z, fn) => ops.push({ z, fn });

    // --- A) PIERNAS CON MUSLO, RODILLA, GEMELO, TOBILLO Y ZAPATILLA 3D ---
    const shinRamp = pal.bareArms ? pal.uSkin : pal.uPants;
    const sockCol  = charId === 'poke' ? pal.uDark.mid : U_SOCK_LIGHT;

    const queueLeg = (hip, knee, ank, heel, toe, seamR) => {
      const hPt = heel || ank;
      addOp((hPt.z + toe.z) * 0.5, () => drawSneaker3DPx(pb, ank, heel, toe, pal, uAcc));
      addOp((knee.z + ank.z) * 0.5, () => {
        pb.limb(knee.x, knee.y, ank.x, ank.y - 1.2, 2.55 * bld.limb, 1.55 * bld.limb, shinRamp, 0.24, false);
        pb.line(ank.x - 1.5, ank.y - 2.3, ank.x + 1.5, ank.y - 2.3, sockCol, pal.uDark.line);
        pb.line(ank.x - 1.4, ank.y - 1.4, ank.x + 1.4, ank.y - 1.4, sockCol, pal.uDark.line);
      });
      addOp((hip.z + knee.z) * 0.5, () => {
        pb.limb(hip.x, hip.y, knee.x, knee.y, 3.20 * bld.limb, 2.40 * bld.limb, pal.uPants, 0.20, seamR);
        const ikx = Math.round(knee.x), iky = Math.round(knee.y);
        pb.line(ikx - 1, iky + 2, ikx + 1, iky + 2, pal.uPants.line, pal.uPants.line);
        if (charId === 'poke' || charId === 'cesar' || charId === 'brock') {
          pb.rect(ikx - 2, iky - 1, 4, 2, pal.uDark.mid, pal.uDark.line);
          pb.set(ikx - 1, iky - 1, pal.uDark.hi, pal.uDark.line);
          pb.set(ikx,     iky - 1, uAcc,         pal.uDark.line);
        } else {
          pb.set(ikx, iky - 1, shinRamp.hi, shinRamp.line);
          pb.set(ikx + 1, iky, shinRamp.sh, shinRamp.line);
        }
      });
    };
    queueLeg(sk.lHip, sk.lKnee, sk.lAnk, sk.lHeel, sk.lToe, true);
    queueLeg(sk.rHip, sk.rKnee, sk.rAnk, sk.rHeel, sk.rToe, false);

    // --- B) BRAZOS MUSCULARES + MUÑEQUERA + MANOS ---
    const armRamp  = pal.bareArms ? pal.uSkin : uSuit;
    const foreRamp = pal.bareArms ? pal.uSkin : (charId === 'poke' ? uSuit : pal.uDark);
    const handRamp = (charId === 'poke' || pal.bareArms) ? pal.uDark : pal.uSkin;

    const queueArm = (shP, elb, hand, isRight) => {
      addOp((shP.z + elb.z) * 0.5, () => {
        pb.ellipse(shP.x, shP.y, 3.1 * bld.limb, 2.9 * bld.limb, armRamp);
        pb.limb(shP.x, shP.y, elb.x, elb.y, 2.6 * bld.limb, 2.05 * bld.limb, armRamp, 0.22, false);
      });
      addOp((elb.z + hand.z) * 0.5, () => {
        pb.limb(elb.x, elb.y, hand.x, hand.y, 2.05 * bld.limb, 1.55 * bld.limb, foreRamp, 0.14, false);
        if (isRight) {
          const wx = elb.x + (hand.x - elb.x) * 0.78, wy = elb.y + (hand.y - elb.y) * 0.78;
          pb.ellipse(wx, wy, 1.9, 1.7, charId === 'poke' ? WRIST_GOLD : pal.uDark);
        }
        pb.ellipse(hand.x, hand.y, 2.0, 2.0, handRamp);
      });
    };
    queueArm(sk.lSh, sk.lElb, sk.lHand, false);
    queueArm(sk.rSh, sk.rElb, sk.rHand, true);

    if (pal.uPad) {
      addOp(sk.lSh.z - 0.8, () => {
        pb.ellipse(sk.lSh.x, sk.lSh.y - 0.5, 3.8 * bld.sh, 3.1, pal.uPad);
        if (pal.starPad) {
          const sx = sk.lSh.x, sy = sk.lSh.y, pl = pal.uPad.line;
          pb.line(sx - 2, sy - 3, sx + 2, sy - 3, uAcc, pl);
          pb.set(sx, sy - 1, uAcc, pl); pb.set(sx - 1, sy, uAcc, pl);
          pb.set(sx, sy, U_WHITE, pl);  pb.set(sx + 1, sy, uAcc, pl);
          pb.set(sx, sy + 1, uAcc, pl);
        }
      });
    }

    // --- C) TORSO CURVADO POR LA COLUMNA + PELVIS EN V (ESPACIO LIMPIO ENTRE MUSLOS!) ---
    addOp(sk.torsoCenterZ, () => {
      const shMidX  = (sk.lSh.x + sk.rSh.x) * 0.5, shMidY  = (sk.lSh.y + sk.rSh.y) * 0.5;
      const hipMidX = (sk.pelvis ? sk.pelvis.x : (sk.lHip.x + sk.rHip.x) * 0.5);
      const hipMidY = (sk.pelvis ? sk.pelvis.y : (sk.lHip.y + sk.rHip.y) * 0.5);
      const waistX  = sk.waist ? sk.waist.x : (shMidX + hipMidX) * 0.5;

      const topY   = Math.round(shMidY - 2);
      const waistY = Math.round(hipMidY - 2);
      const botY   = Math.round(hipMidY + 1); // Cierre anatómico justo en la pelvis (nunca bloque cuadrado!)

      const effShHalf    = Math.hypot(sk.shHalf * cosY, 5.4 * bld.sh * sinY);
      const effWaistHalf = Math.hypot((sk.shHalf - 3.0 * bld.sh) * cosY, 4.3 * bld.sh * sinY);
      const effHipHalf   = Math.hypot((sk.shHalf - 1.5 * bld.sh) * cosY, 4.6 * bld.sh * sinY);
      const detailOffX   = showingBack ? (-sinY * 3.8) : (sinY * 3.8);

      for (let y = topY; y <= botY; y++) {
        const u = Math.max(0, Math.min(1, (y - topY) / Math.max(1, botY - topY)));
        // Curva cuadrática siguiendo los 3 puntos de la columna (hombros -> cintura -> pelvis)
        const inv = 1 - u;
        const rowCx = inv * inv * shMidX + 2 * inv * u * waistX + u * u * hipMidX;

        let halfW;
        if (y >= hipMidY) {
          // Corte en V de la entrepierna: afina limpio al centro dejando aire entre ambos muslos!
          const vDrop = (y - hipMidY) / Math.max(1, botY - hipMidY + 0.5);
          halfW = Math.max(1.4, effHipHalf * (1 - vDrop * 0.66));
        } else if (u < 0.18) {
          halfW = 3.6 * bld.sh + (u / 0.18) * (effShHalf - 3.0 * bld.sh);
        } else if (u < 0.74) {
          halfW = (effShHalf + 0.6) - ((u - 0.18) / 0.56) * (effShHalf + 0.6 - effWaistHalf);
        } else {
          halfW = effWaistHalf + ((u - 0.74) / 0.26) * (effHipHalf - effWaistHalf);
        }

        const xL = Math.round(rowCx - halfW), xR = Math.round(rowCx + halfW);
        for (let x = xL; x <= xR; x++) {
          const rel = (x - rowCx) / Math.max(1, halfW);
          let col = uSuit.mid, ln = uSuit.line;
          if (!pal.bareArms && Math.abs(rel) > 0.74 && u > 0.22 && u < 0.76) {
            col = rel > 0 ? pal.uDark.sh : pal.uDark.mid; ln = pal.uDark.line;
          } else {
            if (rel < -0.30 && u < 0.60) col = uSuit.hi;
            else if (rel > 0.45) col = uSuit.deep;
            else if (rel > 0.14) col = uSuit.sh;

            if (showingBack && u > 0.18 && u < 0.44 && Math.abs(rel) > 0.22 && Math.abs(rel) < 0.56) {
              col = rel < 0 ? uSuit.hi : uSuit.mid;
            } else if (!showingBack && u > 0.36 && u < 0.44 && Math.abs(rel) < 0.60) {
              col = uSuit.sh;
            }
          }
          if (u > 0.20 && u < 0.64 && Math.abs(x - (rowCx + detailOffX * 0.42)) < 1.0) col = uSuit.sh;

          // Sombreado limpio del corte pélvico inferior
          if (y >= hipMidY) {
            col = rel > 0.25 ? pal.uDark.sh : (rel < -0.35 ? pal.uDark.hi : pal.uDark.mid);
            ln = pal.uDark.line;
          }
          pb.set(x, y, col, ln);
        }
      }

      // Faldón SOLO para personajes con chaqueta larga (Fran), por fuera de las caderas (nunca en entrepierna!)
      if (pal.coatTails) {
        pb.line(hipMidX - effHipHalf * 0.92, hipMidY, hipMidX - effHipHalf * 1.08 + sk.hemSway, hipMidY + 5, uSuit.mid, uSuit.line);
        pb.line(hipMidX + effHipHalf * 0.92, hipMidY, hipMidX + effHipHalf * 1.08 + sk.hemSway, hipMidY + 5, uSuit.sh,  uSuit.line);
      }

      if (pal.whiteHarness) {
        const hCol = isDarkVariant ? U_ECLIPSE_AC : U_EVA_HI;
        pb.line(shMidX - 3.5 + detailOffX * 0.4, shMidY - 1, hipMidX - 2.5 + detailOffX * 0.4, waistY, hCol, pal.uDark.line);
        pb.line(shMidX + 3.5 + detailOffX * 0.4, shMidY - 1, hipMidX + 2.5 + detailOffX * 0.4, waistY, hCol, pal.uDark.line);
      } else {
        pb.line(shMidX - 3.5, shMidY - 1, shMidX + 3.5, shMidY - 1, pal.uDark.mid, pal.uDark.line);
        pb.line(shMidX - 3.5 + detailOffX * 0.3, shMidY, shMidX + detailOffX * 0.5, shMidY + 3, uAcc, uSuit.line);
        pb.line(shMidX + 3.5 + detailOffX * 0.3, shMidY, shMidX + detailOffX * 0.5, shMidY + 3, pal.uAccSh, uSuit.line);
      }

      // Cinturón táctico + hebilla
      pb.line(hipMidX - effHipHalf, waistY,     hipMidX + effHipHalf, waistY,     pal.uDark.mid, pal.uDark.line);
      pb.line(hipMidX - effHipHalf, waistY + 1, hipMidX + effHipHalf, waistY + 1, pal.uDark.sh,  pal.uDark.line);
      pb.rect(hipMidX + detailOffX * 0.4 - 2, waistY, 4, 2, uAcc, pal.uDark.line);
      pb.set(hipMidX + detailOffX * 0.4 - 1, waistY, U_WHITE, pal.uDark.line);

      if (pal.uCrys && Math.abs(cosY) > 0.22) {
        const cx = Math.round(shMidX + detailOffX * 0.6), cy = Math.round(shMidY + 6);
        if (showingBack) {
          pb.rect(cx - 3, cy - 3, 7, 6, pal.uDark.mid, pal.uDark.line);
          pb.line(cx - 2, cy - 3, cx + 2, cy - 3, pal.uDark.hi, pal.uDark.line);
          pb.set(cx, cy - 1, pal.uCrys, pal.uDark.line); pb.set(cx - 1, cy, pal.uCrys, pal.uDark.line);
          pb.set(cx, cy, pal.uCrysH, pal.uDark.line);    pb.set(cx + 1, cy, pal.uCrys, pal.uDark.line);
          pb.set(cx, cy + 1, pal.uCrys, pal.uDark.line);
        } else {
          pb.set(cx, cy - 2, pal.uCrys, uSuit.line); pb.set(cx - 1, cy - 1, pal.uCrys, uSuit.line);
          pb.set(cx, cy - 1, pal.uCrysH, uSuit.line); pb.set(cx + 1, cy - 1, pal.uCrys, uSuit.line);
          pb.set(cx, cy, pal.uCrys, uSuit.line);
        }
      }
    });

    // --- D) CABEZA 360° ---
    addOp(sk.head.z - 0.5, () => {
      const headX = Math.round(sk.head.x), headY = Math.round(sk.head.y);
      const skR = pal.uSkin;
      pb.rect(headX - 2, headY + 4, 4, 4, skR.sh, skR.line);
      pb.line(headX - 1, headY + 4, headX + 1, headY + 4, skR.deep, skR.line);

      const rxH = 5.4, ryH = 5.9;
      for (let dy = -5; dy <= 5; dy++) {
        const ny = dy / ryH;
        const hw = dy <= 0
          ? rxH * Math.sqrt(Math.max(0, 1 - ny * ny * 0.96))
          : (headBack ? rxH * (1 - Math.pow(dy / 6.4, 1.55) * 0.56) : rxH * (1 - Math.pow(dy / 6.0, 1.45) * 0.65));
        for (let x = Math.round(headX - hw); x <= Math.round(headX + hw); x++) {
          const light = -((x - headX) / rxH) * 0.62 - ny * 0.58;
          let col = skR.mid;
          if (light > 0.36 && dy <= 0) col = skR.hi;
          else if (light < -0.45 || dy >= 4) col = skR.deep;
          else if (light < -0.10 || (headBack && dy >= 3)) col = skR.sh;
          pb.set(x, headY + dy, col, skR.line);
        }
      }
      pb.set(headX - 6, headY, skR.mid, skR.line); pb.set(headX - 6, headY + 1, skR.sh, skR.line);
      pb.set(headX + 6, headY, skR.sh, skR.line);  pb.set(headX + 6, headY + 1, skR.deep, skR.line);

      if (pal.hairStyle === 'bald') {
        pb.set(headX - 2, headY - 4, U_BALD_HI, skR.line);
        pb.set(headX - 3, headY - 3, U_BALD_HI, skR.line);
        if (headBack) pb.line(headX - 2, headY + 3, headX + 2, headY + 3, skR.deep, skR.line);
      }

      if (pal.uHair) {
        const hr = pal.uHair;
        if (headBack) {
          pb.ellipse(headX, headY - 1.5, 6.0, 5.4, hr);
          if (pal.hairStyle === 'curly' || pal.hairStyle === 'curly_beard') {
            for (let k = -2; k <= 2; k++) pb.ellipse(headX + k * 2.4, headY - 4.8 + Math.abs(k) * 0.6, 2.6, 2.3, hr);
          } else if (pal.hairStyle === 'spiky') {
            pb.line(headX - 5, headY - 4, headX - 8, headY - 8, hr.mid, hr.line);
            pb.line(headX,     headY - 6, headX + 1, headY - 10, hr.hi, hr.line);
            pb.line(headX + 4, headY - 5, headX + 8, headY - 8, hr.sh, hr.line);
          }
        } else if (pal.hairStyle === 'curly' || pal.hairStyle === 'curly_beard') {
          for (let k = -2; k <= 2; k++) pb.ellipse(headX + k * 2.5, headY - 4.8 + Math.abs(k) * 0.7, 2.8, 2.5, hr);
        } else if (pal.hairStyle === 'spiky') {
          pb.ellipse(headX, headY - 4.2, 6.0, 3.2, hr);
          pb.line(headX - 5, headY - 4, headX - 8, headY - 8, hr.mid, hr.line);
          pb.line(headX - 1, headY - 6, headX,     headY - 10, hr.hi, hr.line);
          pb.line(headX + 4, headY - 5, headX + 8, headY - 8, hr.sh, hr.line);
          pb.line(headX - 4, headY - 3, headX - 5, headY, hr.mid, hr.line);
          pb.line(headX + 4, headY - 3, headX + 5, headY, hr.sh, hr.line);
        } else {
          pb.ellipse(headX, headY - 4.2, 5.9, 2.9, hr);
        }
        pb.line(headX - 3, headY - 4, headX + 2, headY - 4, hr.hi, hr.line);
      }

      if (pal.hairStyle === 'backcap' && pal.uCap) {
        pb.ellipse(headX, headY - 3.6, 5.9, 3.1, pal.uCap);
        pb.line(headX - 4, headY - 2, headX + 4, headY - 2, pal.uDark.sh, pal.uDark.line);
      }
      if (pal.hairStyle === 'headband') {
        pb.line(headX - 5, headY - 3, headX + 5, headY - 3, pal.uBand, pal.uDark.line);
        pb.line(headX - 5, headY - 2, headX + 5, headY - 2, U_EVA_SH, pal.uDark.line);
        if (!headBack) {
          const gx = Math.round(headX + sinH * 3.0);
          pb.set(gx, headY - 3, pal.uGem, pal.uDark.line);
          pb.set(gx, headY - 2, U_GEM_HI, pal.uDark.line);
        }
      }

      if (!headBack) {
        const lx = Math.round(sinH * 2.8);
        if (pal.hairStyle === 'curly_beard' && pal.uHair) pb.ellipse(headX + lx * 0.4, headY + 3.2, 4.9, 2.6, pal.uHair);
        const eyeY = headY, eL = headX - 3 + lx, eR = headX + 2 + lx;
        const brow = isDarkVariant ? U_BROW_DARK : U_BROW_NORM;
        const iris = isDarkVariant ? U_IRIS_DARK : (charId === 'poke' ? U_IRIS_POKE : U_IRIS_BASE);
        const pup  = isDarkVariant ? U_WHITE : U_PUPIL;

        if (lx < 2) {
          pb.line(eL - 1, eyeY - 2, eL + 1, eyeY - 1, brow, brow);
          pb.set(eL, eyeY, U_WHITE, brow); pb.set(eL + 1, eyeY, iris, brow); pb.set(eL + 1, eyeY + 1, pup, brow);
        }
        if (lx > -2) {
          pb.line(eR + 2, eyeY - 2, eR, eyeY - 1, brow, brow);
          pb.set(eR, eyeY, iris, brow); pb.set(eR + 1, eyeY, U_WHITE, brow); pb.set(eR, eyeY + 1, pup, brow);
        }
        pb.line(headX - 1 + lx, headY + 3, headX + 1 + lx, headY + 3, U_MOUTH, skR.line);
      }
    });

    ops.sort((a, b) => b.z - a.z);
    for (let i = 0; i < ops.length; i++) ops[i].fn();

    return pb.finalize(isDarkVariant ? U_ECLIPSE_LN : 0, true, true, R.FOOT_Y);
  }

  // =========================================================================
  // 4) PALETA DE PÁDEL LÁGRIMA 3D (-22% ESCALA REAL, CACHEADA)
  // =========================================================================
  const padelCache = new Map();
  const rotVec = (v, y, p, r) => {
    const R = window.Rig3DCore;
    if (R) return R.rotZ3(R.rotX3(R.rotY3(v, y), p), r);
    return v;
  };

  function padelHalfWidth(u) {
    if (u < 3.6 || u > 16.5) return 0;
    const t = (u - 3.6) / 12.9;
    if (t < 0.24) return 1.45 + (t / 0.24) * 2.95;
    const s = (t - 0.24) / 0.76;
    return Math.max(0, 4.4 * (1 - s) + 5.6 * Math.sin(Math.pow(s, 0.72) * Math.PI));
  }

  const U_PADEL_INK  = hexToU32('#090b14');
  const U_PADEL_OUT  = hexToU32('#080a14');
  const U_PADEL_HOLE = hexToU32('#070a12');
  const U_GRIP_LINE  = hexToU32('#182032');

  function getPixelPadel3D(charId, yaw, pitch, roll, isDark, isCharged) {
    const qY = Math.round(yaw * 10), qP = Math.round(pitch * 10), qR = Math.round(roll * 14);
    const key = `${charId}_${qY}_${qP}_${qR}_${isDark ? 1 : 0}_${isCharged ? 1 : 0}`;
    if (padelCache.has(key)) return padelCache.get(key);
    if (padelCache.size > 300) padelCache.clear();

    const basePk = (ROSTER[charId] || ROSTER.poke).padel;
    const rim    = hexToU32((isDark && charId === 'tongas') ? '#f43f5e' : basePk.rim);
    const rimHi  = hexToU32(isCharged ? '#ffffff' : ((isDark && charId === 'tongas') ? '#fda4af' : basePk.rimHi));
    const rimSh  = hexToU32((isDark && charId === 'tongas') ? '#881337' : basePk.rimSh);
    const face   = hexToU32(basePk.face);
    const faceHi = hexToU32(basePk.faceHi);
    const stripe = hexToU32(isCharged ? '#ffea00' : ((isDark && charId === 'tongas') ? '#a855f7' : basePk.stripe));
    const acc    = hexToU32(basePk.acc);

    const pb = new FastPixelBuffer(44, 44);
    const U = rotVec([0, -1, 0], qY / 10, qP / 10, qR / 14);
    const V = rotVec([1,  0, 0], qY / 10, qP / 10, qR / 14);
    const N = rotVec([0,  0, 1], qY / 10, qP / 10, qR / 14);

    const proj = (u, v, n) => {
      const wx = u * U[0] + v * V[0] + n * N[0];
      const wy = u * U[1] + v * V[1] + n * N[1];
      const wz = u * U[2] + v * V[2] + n * N[2];
      const ps = 1 / (1 - wz * 0.015);
      return [22 + wx * ps, 31 + wy * ps];
    };

    const frontSign = N[2] >= 0 ? 1 : -1, halfThick = 1.45, faceBright = Math.abs(N[2]);
    const butt = proj(-2.0, 0, 0);
    pb.line(butt[0], butt[1], butt[0] + 1.5, butt[1] + 3, stripe, U_PADEL_INK);
    for (let u = -1.5; u <= 3.7; u += 0.5) {
      const p0 = proj(u, -0.75, 0), p1 = proj(u, 0.75, 0);
      pb.line(p0[0], p0[1], p1[0], p1[1], (Math.floor(u * 1.5) % 2 === 0) ? U_EVA_HI : U_EVA_SH, U_GRIP_LINE);
    }

    const slices = [-1.0, -0.5, 0.0, 0.5, 1.0];
    for (let si = 0; si < slices.length; si++) {
      const nOff = slices[si] * frontSign * halfThick, isFront = (si === slices.length - 1);
      for (let u = 3.7; u <= 16.4; u += 0.55) {
        const hw = padelHalfWidth(u);
        if (hw < 0.35) continue;
        const inHeart = (u >= 4.4 && u <= 6.4);
        const holeW = inHeart ? (0.85 + ((u - 4.4) / 2.0) * 0.75) : 0;

        if (!isFront) {
          const pL = proj(u, -hw, nOff), pR = proj(u, hw, nOff);
          pb.set(pL[0], pL[1], si >= 2 ? rim : rimSh, U_PADEL_INK);
          pb.set(pR[0], pR[1], rimSh, U_PADEL_INK);
          if (u > 15.3) {
            for (let v = -hw; v <= hw; v += 0.7) {
              const pt = proj(u, v, nOff);
              pb.set(pt[0], pt[1], si >= 2 ? rimHi : rimSh, U_PADEL_INK);
            }
          }
        } else {
          for (let v = -hw; v <= hw; v += 0.55) {
            if (inHeart && Math.abs(v) < holeW) continue;
            const pt = proj(u, v, nOff);
            const isRim = (hw - Math.abs(v)) < 1.15 || u > 15.3 || u < 4.4;
            let col;
            if (isRim) col = (v < -0.8 && u > 9.5) ? rimHi : (v > 1.8 ? rimSh : rim);
            else {
              const inChev = Math.abs((u - 9.8) - Math.abs(v) * 0.78) < 0.85 && u > 7.8 && u < 13.8;
              const sheen = ((u - 11) * 0.55 - v * 0.8 + N[0] * 3.5);
              col = inChev ? stripe : ((sheen > 1.0 && sheen < 3.2 && faceBright > 0.35) ? faceHi : face);
            }
            pb.set(pt[0], pt[1], col, U_PADEL_INK);
          }
        }
      }
    }

    if (faceBright > 0.28) {
      const nFront = frontSign * halfThick;
      [[8.5, -1.9], [8.5, 0], [8.5, 1.9], [10.7, -3.0], [10.7, -1.1], [10.7, 1.1], [10.7, 3.0],
       [12.8, -2.6], [12.8, -0.9], [12.8, 0.9], [12.8, 2.6], [14.5, -1.4], [14.5, 1.4]].forEach(([hu, hv]) => {
        const hp = proj(hu, hv, nFront);
        pb.set(hp[0], hp[1], U_PADEL_HOLE, U_PADEL_HOLE);
      });
      const ep = proj(11.6, 0, nFront);
      pb.set(ep[0], ep[1], acc, U_PADEL_HOLE);
    }

    const res = pb.finalize(U_PADEL_OUT, true, false, 40);
    padelCache.set(key, res);
    return res;
  }

  // =========================================================================
  // 5) PELOTA DE PÁDEL 3D PIXEL-ART GIRATORIA (-20% ESCALA REAL)
  // =========================================================================
  const ballCache = new Map();
  const BALL_ELEMS = {
    default:  { hi: hexToU32('#f7ff9c'), mid: hexToU32('#d9f21f'), sh: hexToU32('#84a60d'), line: hexToU32('#1f2b06'), seam: U_EVA_HI },
    fairy:    { hi: hexToU32('#ffe4f6'), mid: hexToU32('#ff77cc'), sh: hexToU32('#be185d'), line: hexToU32('#4a0428'), seam: hexToU32('#fffbeb') },
    fighting: { hi: hexToU32('#fef08a'), mid: hexToU32('#f97316'), sh: hexToU32('#9a3412'), line: hexToU32('#431407'), seam: U_WHITE },
    psychic:  { hi: hexToU32('#f3e8ff'), mid: hexToU32('#c084fc'), sh: hexToU32('#6b21a8'), line: hexToU32('#2e1065'), seam: hexToU32('#e0f2fe') },
    grass:    { hi: hexToU32('#dcfce7'), mid: hexToU32('#4ade80'), sh: hexToU32('#15803d'), line: hexToU32('#052e16'), seam: hexToU32('#fef9c3') },
    water:    { hi: hexToU32('#e0f2fe'), mid: hexToU32('#22d3ee'), sh: hexToU32('#0369a1'), line: hexToU32('#082f49'), seam: U_WHITE }
  };

  function getPixelBall3D(baseHex, spinStep, elemKey) {
    const key = `${baseHex || '#eaff2b'}_${spinStep}_${elemKey || 'n'}`;
    if (ballCache.has(key)) return ballCache.get(key);
    if (ballCache.size > 160) ballCache.clear();

    const R = window.Rig3DCore;
    const pb = new FastPixelBuffer(16, 16);
    const pal = BALL_ELEMS[elemKey] || BALL_ELEMS.default;
    const rotY = (spinStep / 12) * Math.PI * 2;
    const rotX = 0.45 + (spinStep / 12) * Math.PI;

    for (let y = 1; y < 15; y++) {
      for (let x = 1; x < 15; x++) {
        const nx = (x - 7.5) / 5.6, ny = (y - 7.5) / 5.6;
        const r2 = nx * nx + ny * ny;
        if (r2 > 1.0) continue;
        const nz = Math.sqrt(Math.max(0, 1 - r2));
        const light = -nx * 0.55 - ny * 0.62 + nz * 0.56;
        let col = light > 0.64 ? pal.hi : (light < 0.08 ? pal.sh : pal.mid);
        if (R) {
          const s = R.rotX3(R.rotY3([nx, ny, nz], rotY), rotX);
          if (Math.abs(s[2] - (s[0] * s[0] - s[1] * s[1]) * 0.62) < 0.21) {
            col = light < 0.12 ? U_EVA_SH : pal.seam;
          }
        }
        pb.set(x, y, col, pal.line);
      }
    }
    const res = pb.finalize(pal.line, false, false, 15);
    ballCache.set(key, res);
    return res;
  }

  // =========================================================================
  // 6) ESQUELETO 3D COMPLETO CON COLUMNA VERTEBRAL + CADERAS + PIES
  // =========================================================================
  function drawSkeletonDebug(ctx, sk, ox, oy, scale) {
    const P = (pt) => [ox + pt.x * scale, oy + pt.y * scale];
    const bone = (a, b, col, mult = 0.55) => {
      if (!a || !b) return;
      const [x1, y1] = P(a), [x2, y2] = P(b);
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(2, scale * mult);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    };
    const joint = (a, col, rMult = 0.85) => {
      if (!a) return;
      const [x, y] = P(a);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(x, y, Math.max(3, scale * rMult), 0, Math.PI * 2); ctx.fill();
    };

    const pelvis = sk.pelvis || { x: (sk.lHip.x + sk.rHip.x) * 0.5, y: (sk.lHip.y + sk.rHip.y) * 0.5 };
    const chest  = sk.chest  || { x: (sk.lSh.x + sk.rSh.x) * 0.5,   y: (sk.lSh.y + sk.rSh.y) * 0.5 };
    const waist  = sk.waist  || { x: (pelvis.x + chest.x) * 0.5,    y: (pelvis.y + chest.y) * 0.5 };

    ctx.save();
    // Columna vertebral completa (pelvis -> cintura -> pecho -> cuello -> cabeza)
    bone(pelvis, waist, '#fde047', 0.72);
    bone(waist,  chest, '#fde047', 0.72);
    bone(chest,  sk.neck, '#ffffff', 0.65);
    bone(sk.neck, sk.head, '#ffffff', 0.65);

    // Cintura pélvica y cintura escapular conectadas a la columna
    bone(pelvis, sk.lHip, '#38bdf8'); bone(pelvis, sk.rHip, '#38bdf8');
    bone(chest,  sk.lSh,  '#38bdf8'); bone(chest,  sk.rSh,  '#38bdf8');

    // Piernas + triángulo real de cada zapatilla
    bone(sk.lHip, sk.lKnee, '#4ade80'); bone(sk.lKnee, sk.lAnk, '#4ade80');
    bone(sk.lAnk, sk.lHeel || sk.lAnk, '#fde047'); bone(sk.lHeel || sk.lAnk, sk.lToe, '#fde047'); bone(sk.lAnk, sk.lToe, '#fde047');

    bone(sk.rHip, sk.rKnee, '#22d3ee'); bone(sk.rKnee, sk.rAnk, '#22d3ee');
    bone(sk.rAnk, sk.rHeel || sk.rAnk, '#fde047'); bone(sk.rHeel || sk.rAnk, sk.rToe, '#fde047'); bone(sk.rAnk, sk.rToe, '#fde047');

    // Brazos
    bone(sk.lSh, sk.lElb, '#f472b6'); bone(sk.lElb, sk.lHand, '#f472b6');
    bone(sk.rSh, sk.rElb, '#fb923c'); bone(sk.rElb, sk.rHand, '#fb923c');

    // Articulaciones
    [sk.lHip, sk.rHip, sk.lKnee, sk.rKnee, sk.lAnk, sk.rAnk, sk.lSh, sk.rSh, sk.lElb, sk.rElb, sk.lHand, sk.rHand]
      .forEach((pt) => joint(pt, '#ffffff'));
    [pelvis, waist, chest, sk.neck].forEach((pt) => joint(pt, '#fde047', 0.95));
    [sk.lToe, sk.rToe].forEach((pt) => joint(pt, '#fde047', 0.75));
    ctx.restore();
  }

  window.PixelRaster3D = {
    ROSTER,
    ROSTER_IDS: Object.keys(ROSTER),
    createBuffer: (w, h) => new FastPixelBuffer(w || 76, h || 80),
    renderCharacter,
    getPixelPadel3D,
    getPixelBall3D,
    drawSkeletonDebug
  };
})(window);