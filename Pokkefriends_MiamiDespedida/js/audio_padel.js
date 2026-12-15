// ============================================================================
// js/audio_padel.js v2.0 — AUDIO PROCEDURAL DE PÁDEL (WEBAUDIO)
// - Golpe de paleta con pitch y cuerpo según potencia
// - Sonido grave y seco del blindex (vidrio templado) vs reja metálica
// - Chasquido de faja de red + rugido del estadio en rallies largos y puntos
// ============================================================================
(function (window) {
  'use strict';

  let actx = null;
  let muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) actx = new AC();
    }
    if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
    return actx;
  }

  function playHit(power = 0.5) {
    const c = ensureCtx(); if (!c) return;
    const now = c.currentTime;
    const p = Math.max(0.1, Math.min(1.4, power));
    // Golpe seco de carbono + goma EVA
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'triangle';
    const baseFreq = 165 + p * 95 + (Math.random() - 0.5) * 24;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.085);
    gain.gain.setValueAtTime(0.22 + p * 0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(gain); gain.connect(c.destination);
    osc.start(now); osc.stop(now + 0.10);
  }

  function playGlass(heavy = false) {
    const c = ensureCtx(); if (!c) return;
    const now = c.currentTime;
    // Resonancia grave y limpia de blindex templado
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 118 : 148, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + (heavy ? 0.19 : 0.12));
    gain.gain.setValueAtTime(heavy ? 0.30 : 0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.20 : 0.13));
    osc.connect(gain); gain.connect(c.destination);
    osc.start(now); osc.stop(now + 0.21);
  }

  function playFence() {
    const c = ensureCtx(); if (!c) return;
    const now = c.currentTime;
    // Timbre metálico corto de la reja lateral
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(520 + Math.random() * 140, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.09);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(gain); gain.connect(c.destination);
    osc.start(now); osc.stop(now + 0.10);
  }

  function crowdCheer(intensity = 0.8) {
    const c = ensureCtx(); if (!c) return;
    const now = c.currentTime;
    const dur = 0.65 + intensity * 0.55;
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(780, now);
    filter.Q.setValueAtTime(1.1, now);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08 * intensity, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter); filter.connect(gain); gain.connect(c.destination);
    src.start(now);
  }

  // Enganche automático en eventos de impacto de Renderer3D (cero riesgo de romper game.js)
  let lastRippleCount = 0;
  let lastPlayerSwing = 0;
  let lastBossSwing = 0;
  function pollEvents() {
    const g = window.game;
    if (g && !muted) {
      if (g.player && g.player.swing > 0.7 && lastPlayerSwing <= 0.7) {
        const spd = g.ball ? Math.hypot(g.ball.vx || 0, g.ball.vz || 0) / 24 : 0.6;
        playHit(spd);
      }
      lastPlayerSwing = g.player ? (g.player.swing || 0) : 0;

      if (g.tongas && g.tongas.swing > 0.7 && lastBossSwing <= 0.7) {
        playHit(0.75);
      }
      lastBossSwing = g.tongas ? (g.tongas.swing || 0) : 0;

      const rLen = g.wallRipples ? g.wallRipples.length : 0;
      if (rLen > lastRippleCount && g.wallRipples[rLen - 1]) {
        const rp = g.wallRipples[rLen - 1];
        if (rp.side === 'back' || Math.abs(rp.z || 0) > 9.8) playGlass(!!rp.heavy);
        else playFence();
      }
      lastRippleCount = rLen;
    }
    requestAnimationFrame(pollEvents);
  }
  requestAnimationFrame(pollEvents);

  const muteBtn = document.getElementById('btn-mute');
  if (muteBtn) muteBtn.addEventListener('click', () => { muted = !muted; });
  window.addEventListener('keydown', (e) => { if (e.key === 'm' || e.key === 'M') muted = !muted; });

  function playRimHit() {
    const c = ensureCtx(); if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator(), g = c.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(520 + Math.random() * 90, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.065);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(g); g.connect(c.destination);
    osc.start(now); osc.stop(now + 0.08);
  }

  function playBrakeSqueak() {
    const c = ensureCtx(); if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator(), g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1450 + Math.random() * 240, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.09);
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(g); g.connect(c.destination);
    osc.start(now); osc.stop(now + 0.10);
  }

  window.PadelAudio = { playHit, playRimHit, playBrakeSqueak, playGlass, playFence, crowdCheer, setMuted: (v) => { muted = !!v; } };
})(window);
