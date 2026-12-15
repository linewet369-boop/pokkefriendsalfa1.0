// ============================================================================
// js/gameplay_feel.js v6.2 — VELOCIDAD 100% NATIVA, BAJADITA Y CONTRAPARED
// - FIX CRÍTICO: NO toca rawDt ni pisa el hitstop/slowMo de game.js
//   (velocidad 1.0x real y responsiva en todo el partido)
// - FIX: NO intercepta Espacio (controles 100% nativos de game.js)
// - Mantiene sonido/peso en blindex, "La Bajadita" y Contrapared (S + Click Izq)
// ============================================================================
(function (window) {
  'use strict';

  const C = () => window.COURT_3D || { HW: 10.6, HZ: 16.8, WALL_Z: 18.6, NET_H: 1.06, GLASS_H: 3.2 };

  let feelEnabled = true;
  let baseRallyTempo = 1.0;
  let powerShowcaseEnabled = false;
  let spacePowerBind = 'off';

  let audioCtx = null;
  function getAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function playGlassThump(intensity = 0.85) {
    const ac = getAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const gainMaster = Math.min(0.40, 0.14 + intensity * 0.24);
    const osc = ac.createOscillator(), g1 = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(118 + intensity * 48, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.14);
    g1.gain.setValueAtTime(gainMaster, now);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g1).connect(ac.destination);
    osc.start(now); osc.stop(now + 0.17);
  }

  function playBajaditaSnap() {
    const ac = getAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator(), g1 = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.09);
    g1.gain.setValueAtTime(0.26, now);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.10);
    osc.connect(g1).connect(ac.destination);
    osc.start(now); osc.stop(now + 0.11);
  }

  const ST = {
    sHeld: false, wHeld: false, swallowLeftUp: false,
    prevBall: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, held: true, lastHitter: null },
    wallHitCd: 0,
    cpStage: 'none', cpTimer: 0, cpTargetX: 0, contraparedReady: false,
    bajaditaArmT: 0, bajaditaCd: 0,
    lastRippleCount: 0,
    lastFrameTs: performance.now()
  };

  function getRefs(g) {
    if (!g) return {};
    return {
      player: g.player || g.hero || g.p1 || null,
      boss: g.tongas || g.boss || g.enemy || g.rival || g.p2 || null,
      ball: g.ball || null
    };
  }

  function pushHeavyRipple(g, x, y, z, side, col, heavy = true) {
    if (!g || !Array.isArray(g.wallRipples)) return;
    g.wallRipples.push({ x, y: Math.max(0.4, y), z, side, color: col || '#00f3ff', life: heavy ? 0.56 : 0.38, maxLife: heavy ? 0.56 : 0.38, heavy });
  }

  function pushImpactRing(g, x, y, z, col, big = true) {
    if (!g || !Array.isArray(g.impactRings)) return;
    g.impactRings.push({ x, y: Math.max(0.3, y), z, color: col || '#ffea00', life: big ? 0.44 : 0.28, maxLife: big ? 0.44 : 0.28, big });
  }

  function canTriggerContrapared(g) {
    const { player, ball } = getRefs(g);
    const court = C();
    if (!player || !ball || ball.held || g.state !== 'PLAY') return false;
    if (ball.lastHitter === 'PLAYER' || ST.cpStage !== 'none') return false;
    if (typeof ball.bouncesOnSide === 'number' && ball.bouncesOnSide >= 2) return false;

    const nearBackWall = player.z > court.WALL_Z - 5.4;
    const ballNearGlass = ball.z > court.WALL_Z - 6.0 && ball.z <= court.WALL_Z + 0.35;
    const ballAtOrBehindBody = ball.z >= player.z - 0.45;
    const dist = Math.hypot(ball.x - player.x, ball.z - player.z);
    return nearBackWall && ballNearGlass && ballAtOrBehindBody && dist <= 2.65 && ball.y >= 0.12 && ball.y <= 2.65;
  }

  function startContrapared(g) {
    const { player, boss, ball } = getRefs(g);
    const court = C();
    if (!player || !ball) return false;

    ST.cpStage = 'turn';
    ST.cpTimer = 0.16;
    ST.cpTargetX = boss ? (boss.x > 0 ? -court.HW * 0.58 : court.HW * 0.58) : 0;

    player.pose = 'CP_TURN';
    player.contraparedT = 0.65;
    player.swingSide = ball.x >= player.x ? 1 : -1;

    ball.lastHitter = 'PLAYER';
    ball.bouncesOnSide = 0;
    ball.vx *= 0.30;
    ball.vz = Math.max(2.0, ball.vz * 0.30);
    ball.vy = Math.max(1.0, Math.min(2.4, ball.vy));
    return true;
  }

  function updateContraparedSequence(g, dt) {
    const { player, ball } = getRefs(g);
    const court = C();
    if (!player || !ball || ST.cpStage === 'none') return;

    ST.cpTimer -= dt;
    if (ST.cpStage === 'turn') {
      player.pose = 'CP_TURN';
      if (ST.cpTimer <= 0) {
        ST.cpStage = 'toGlass';
        ST.cpTimer = 0.16;

        player.pose = 'CONTRAPARED';
        player.contraparedT = 0.48;
        player.swing = 1.0;
        player.contactFlash = 0.26;
        player.contactWorld = { x: ball.x, y: ball.y, z: ball.z };

        const distGlass = Math.max(0.3, court.WALL_Z - ball.z);
        ball.vx = (ST.cpTargetX - ball.x) * 0.18;
        ball.vy = Math.max(5.2, 6.8 - ball.y * 0.5);
        ball.vz = Math.max(14.5, distGlass * 17.5);
        ball.squashT = 0.16;
        ball.color = '#ffea00';
        pushImpactRing(g, ball.x, ball.y, ball.z, '#ffea00', true);
      }
    } else if (ST.cpStage === 'toGlass') {
      player.pose = 'CONTRAPARED';
      if (ball.z >= court.WALL_Z - 0.55 || ST.cpTimer <= 0) {
        ST.cpStage = 'none';
        ball.z = Math.min(court.WALL_Z - 0.42, ball.z);
        ball.y = Math.max(1.45, Math.min(2.9, ball.y));

        const targetZ = -court.WALL_Z + 4.4, flightT = 1.46;
        ball.vx = (ST.cpTargetX - ball.x) / flightT;
        ball.vz = (targetZ - ball.z) / flightT;
        ball.vy = Math.max(10.2, 11.8 - ball.y * 0.38);
        ball.lastHitter = 'PLAYER';
        ball.wallRebounded = false;
        ball.bouncesOnSide = 0;
        ball.squashT = 0.18;

        pushHeavyRipple(g, ball.x, ball.y, court.WALL_Z - 0.05, 'back', '#ffea00', true);
        playGlassThump(0.95);
      }
    }
  }

  function checkBajaditaLogic(g, dt) {
    const { player, ball } = getRefs(g);
    const court = C();
    ST.bajaditaCd = Math.max(0, ST.bajaditaCd - dt);
    if (!player || !ball || ball.held || ST.cpStage !== 'none' || g.state !== 'PLAY') {
      ST.bajaditaArmT = 0;
      return;
    }

    const prev = ST.prevBall;
    const reboundedPlayerBackGlass =
      ball.lastHitter !== 'PLAYER' &&
      ball.z > court.WALL_Z - 1.65 &&
      prev.vz > 1.8 && ball.vz < -1.0;

    if (reboundedPlayerBackGlass) ST.bajaditaArmT = 1.20;
    if (ST.bajaditaArmT > 0) {
      ST.bajaditaArmT = Math.max(0, ST.bajaditaArmT - dt);
      if (ball.z < 2.0) ST.bajaditaArmT = 0;
    }

    const playerJustHit =
      ball.lastHitter === 'PLAYER' &&
      (prev.lastHitter !== 'PLAYER' || (prev.vz > -3.0 && ball.vz < -8.0));

    if (playerJustHit && ST.bajaditaArmT > 0 && ST.bajaditaCd <= 0) {
      if (ball.y >= 1.08 && player.z > 7.4 && ball.z > 6.5 && !ball.isFinisher && !ball.isGlassBreaker && ball.vz < -5.5) {
        ST.bajaditaArmT = 0;
        ST.bajaditaCd = 1.10;
        const aggro = ST.wHeld ? 1.15 : 1.10;
        ball.vz *= aggro;
        ball.vx *= 1.07;
        if (ball.vy > 3.8) ball.vy = Math.max(3.6, ball.vy * 0.82);
        if (!ball.element) ball.color = '#fb923c';
        player.contactFlash = Math.max(player.contactFlash || 0, 0.24);
        playBajaditaSnap();
        pushImpactRing(g, ball.x, ball.y, ball.z, '#fb923c', true);
      } else {
        ST.bajaditaArmT = 0;
      }
    }
  }

  function checkGlassImpactFeel(g, dt) {
    const { ball } = getRefs(g);
    const court = C();
    if (!ball || ball.held || ST.cpStage !== 'none') return;

    ST.wallHitCd = Math.max(0, ST.wallHitCd - dt);
    const prev = ST.prevBall;
    const hitSideWall = (Math.abs(ball.x) > court.HW - 1.25) && (prev.vx * ball.vx < -2.5);
    const hitBackWall = (Math.abs(ball.z) > court.WALL_Z - 1.35) && (prev.vz * ball.vz < -2.5);
    const curRipples = Array.isArray(g.wallRipples) ? g.wallRipples.length : 0;
    const rippleAdded = curRipples > ST.lastRippleCount;
    ST.lastRippleCount = curRipples;

    if ((hitSideWall || hitBackWall || rippleAdded) && ST.wallHitCd <= 0) {
      const prevSpd = Math.hypot(prev.vx || ball.vx || 0, prev.vy || 0, prev.vz || ball.vz || 0);
      const intensity = Math.max(0.28, Math.min(1.0, (prevSpd - 6.5) / 21));
      const isHeavy = prevSpd > 14.0 || ball.isGlassBreaker || ball.isFinisher || !!ball.element;
      ST.wallHitCd = 0.12;
      playGlassThump(isHeavy ? Math.max(0.80, intensity) : intensity);
      if (Array.isArray(g.wallRipples) && g.wallRipples.length > 0 && rippleAdded) {
        const lastRp = g.wallRipples[g.wallRipples.length - 1];
        if (lastRp) lastRp.heavy = isHeavy;
      }
    }
  }

  function stepFeel(g, dt) {
    if (!feelEnabled || !g) return;
    const { player, ball } = getRefs(g);
    if (player && player.contraparedT > 0) {
      player.contraparedT = Math.max(0, player.contraparedT - dt);
      if (player.contraparedT <= 0 && (player.pose === 'CONTRAPARED' || player.pose === 'CP_TURN')) player.pose = 'IDLE';
    }
    ST.contraparedReady = canTriggerContrapared(g);
    updateContraparedSequence(g, dt);
    checkBajaditaLogic(g, dt);
    checkGlassImpactFeel(g, dt);
    if (ball) {
      ST.prevBall = { x: ball.x, y: ball.y, z: ball.z, vx: ball.vx, vy: ball.vy, vz: ball.vz, held: !!ball.held, lastHitter: ball.lastHitter };
    }
  }

  function drawDiegeticCue(renderer, ctx, W, H) {
    if (!feelEnabled || !renderer || !renderer.cam) return;
    const g = window.game;
    if (!g) return;
    const { player, ball } = getRefs(g);

    if (ST.contraparedReady && player) {
      const p = renderer.cam.project(player.x, 0.04, player.z + 0.55, W, H);
      if (p) {
        const pulse = 0.72 + Math.sin(performance.now() * 0.016) * 0.28;
        const r = Math.max(16, (p.scale / 54) * 30);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = pulse * 0.85;
        ctx.strokeStyle = '#ffea00'; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.36, 0, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
        ctx.restore();
      }
    }

    if (ST.bajaditaArmT > 0 && ball && !ball.held && ball.y >= 1.05 && ball.z > 6.5) {
      const bp = renderer.cam.project(ball.x, ball.y, ball.z, W, H);
      if (bp) {
        const pulse = 0.75 + Math.sin(performance.now() * 0.022) * 0.25;
        const r = Math.max(10, (bp.scale / 54) * 16 * pulse);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.72 * pulse;
        ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(bp.x, bp.y, r, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }
  }

  function isGameCanvasEvent(e) {
    const t = e && e.target;
    if (!t) return false;
    if (t.closest && (t.closest('#miami-dev-panel') || t.closest('#miami-tutorial-modal'))) return false;
    return t.tagName === 'CANVAS';
  }

  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - ST.lastFrameTs) / 1000));
    ST.lastFrameTs = now;
    stepFeel(window.game, dt);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  function hookRendererOverlay() {
    if (!window.Renderer3D || !window.Renderer3D.prototype || window.Renderer3D.prototype._feelOverlayHooked) return false;
    const proto = window.Renderer3D.prototype;
    proto._feelOverlayHooked = true;
    const origEnd = proto.endScene;
    proto.endScene = function (mainCtx, W, H) {
      const res = origEnd ? origEnd.call(this, mainCtx, W, H) : undefined;
      drawDiegeticCue(this, mainCtx, W, H);
      return res;
    };
    return true;
  }

  if (!hookRendererOverlay()) {
    const iv = setInterval(() => { if (hookRendererOverlay()) clearInterval(iv); }, 120);
    setTimeout(() => clearInterval(iv), 6000);
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyS' || e.code === 'ArrowDown') ST.sHeld = true;
    if (e.code === 'KeyW' || e.code === 'ArrowUp') ST.wHeld = true;
  }, true);
  window.addEventListener('keyup', (e) => {
    if (e.code === 'KeyS' || e.code === 'ArrowDown') ST.sHeld = false;
    if (e.code === 'KeyW' || e.code === 'ArrowUp') ST.wHeld = false;
  }, true);
  window.addEventListener('blur', () => { ST.sHeld = false; ST.wHeld = false; });
  window.addEventListener('contextmenu', (e) => { if (isGameCanvasEvent(e)) e.preventDefault(); }, true);

  window.addEventListener('mousedown', (e) => {
    if (!feelEnabled || !window.game || !isGameCanvasEvent(e)) return;
    if (e.button === 0 && ST.sHeld && canTriggerContrapared(window.game)) {
      e.preventDefault(); e.stopImmediatePropagation();
      ST.swallowLeftUp = true;
      startContrapared(window.game);
    }
  }, true);

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0 && ST.swallowLeftUp) {
      ST.swallowLeftUp = false; e.preventDefault(); e.stopImmediatePropagation();
    }
  }, true);

  window.GameplayFeel = {
    triggerContrapared: () => window.game && startContrapared(window.game),
    setBaseTempo: (v) => { baseRallyTempo = Math.max(0.60, Math.min(1.20, Number(v) || 1.0)); },
    getBaseTempo: () => baseRallyTempo,
    setPowerShowcase: (v) => { powerShowcaseEnabled = !!v; },
    setSpacePowerBind: (b) => { spacePowerBind = b || 'off'; },
    getSpacePowerBind: () => spacePowerBind,
    setEnabled: (v) => { feelEnabled = !!v; }
  };
})(window);
