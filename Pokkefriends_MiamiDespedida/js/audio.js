// Motor de Audio v2 — Soporte MP3 real (GBA en Fase 1/2 + Vocal Original en Fase 3) + SFX Estadio y Anime
class SoundFX {
  constructor() {
    this.ctx = null;
    this.noiseBuf = null;
    this.muted = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.mp3Player = null;
    this.currentPhase = 0;
    this._lastStep = 0;
    this._lastSqueak = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
        this._buildNoiseBuffer();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _buildNoiseBuffer() {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 1.5;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.mp3Player) this.mp3Player.muted = this.muted;
    const btn = document.getElementById('btn-mute');
    if (btn) btn.textContent = this.muted ? '🔇' : '🔊';
  }

  _tone(freq, endFreq, dur, type = 'triangle', vol = 0.18, delay = 0) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    }
    g.gain.setValueAtTime(Math.max(0.0001, vol), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  _noise(dur, filterType, freq, q = 1, vol = 0.15, delay = 0, endFreq = null) {
    if (this.muted || !this.ctx || !this.noiseBuf) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(freq, t);
    if (endFreq) flt.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + dur);
    flt.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.0001, vol), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt); flt.connect(g); g.connect(this.ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  // Golpes de raqueta
  hit(isPerfect = false, rally = 1) {
    const p = Math.min(1.38, 1 + rally * 0.025) * (0.97 + Math.random() * 0.06);
    if (isPerfect) {
      this._tone(165 * p, 52, 0.16, 'sawtooth', 0.28);
      this._noise(0.09, 'bandpass', 1800 * p, 2.2, 0.26);
      this._tone(680 * p, 1120 * p, 0.11, 'triangle', 0.18);
      this._noise(0.12, 'bandpass', 950, 1.5, 0.07, 0.11);
    } else {
      this._tone(210 * p, 88, 0.10, 'triangle', 0.22);
      this._noise(0.06, 'bandpass', 1350 * p, 1.8, 0.18);
    }
  }

  // Toquecito suave para los jueguitos/pique antes de sacar
  preServeTap(pitch = 1.0) {
    this._tone(310 * pitch, 140 * pitch, 0.055, 'triangle', 0.09);
  }

  mishit() {
    this._tone(310, 190, 0.09, 'square', 0.12);
    this._noise(0.07, 'bandpass', 620, 4.0, 0.16);
  }

  wall(intensity = 1) {
    const v = Math.max(0.4, Math.min(1.25, intensity));
    this._tone(125, 58, 0.11, 'sine', 0.22 * v);
    this._tone(960, 640, 0.09, 'sine', 0.12 * v);
    this._noise(0.07, 'highpass', 2400, 1.2, 0.10 * v);
  }

  floor(intensity = 1) {
    const v = Math.max(0.35, Math.min(1.1, intensity));
    this._tone(148, 66, 0.07, 'sine', 0.16 * v);
    this._noise(0.04, 'lowpass', 750, 1.0, 0.07 * v);
  }

  step() {
    const now = performance.now();
    if (now - this._lastStep < 180) return;
    this._lastStep = now;
    this._noise(0.035, 'lowpass', 420 + Math.random() * 140, 1.0, 0.045);
  }

  squeak() {
    const now = performance.now();
    if (now - this._lastSqueak < 340) return;
    this._lastSqueak = now;
    const base = 2400 + Math.random() * 650;
    this._tone(base, base * 0.78, 0.085, 'sine', 0.055);
    this._tone(base * 1.18, base * 0.92, 0.07, 'triangle', 0.03);
  }

  dash() {
    this._noise(0.14, 'bandpass', 1100, 1.4, 0.16, 0, 320);
    this._tone(260, 105, 0.12, 'triangle', 0.11);
  }

  // SFX Fase 3 Super Tongas
  teleport() {
    // Clásico "Ziuuu-pop!" de teletransporte anime
    this._tone(1400, 260, 0.09, 'sawtooth', 0.20);
    this._tone(320, 1850, 0.07, 'sine', 0.16, 0.04);
    this._noise(0.08, 'highpass', 2600, 1.5, 0.14);
  }

  eyeFlash() {
    // Destello agudo de ojos anime ("¡SHING!")
    this._tone(1950, 2850, 0.22, 'sine', 0.20);
    this._tone(980, 1420, 0.18, 'triangle', 0.12, 0.02);
  }

  glassShatter() {
    // Explosión real de cristal roto + grave brutal
    this._tone(130, 32, 0.42, 'sawtooth', 0.34);
    this._noise(0.45, 'highpass', 2800, 0.8, 0.30);
    [2200, 3100, 4200, 2700, 3800].forEach((f, i) => {
      this._tone(f, f * 0.75, 0.09, 'triangle', 0.12, i * 0.035);
    });
  }

  floorCrack() {
    this._tone(95, 28, 0.38, 'sawtooth', 0.32);
    this._noise(0.32, 'lowpass', 380, 1.2, 0.28, 0, 90);
  }

  saiyanTransform() {
    this._tone(85, 340, 0.75, 'sawtooth', 0.22);
    this._tone(170, 680, 0.70, 'triangle', 0.16, 0.06);
    this._noise(0.85, 'bandpass', 520, 1.5, 0.22, 0, 1800);
  }

  finisher() {
    [261.6, 329.6, 392, 523.2, 659.2, 1046.5].forEach((f, i) => {
      this._tone(f, f * 1.05, 0.45, 'sawtooth', 0.14, i * 0.04);
    });
    this._noise(0.5, 'bandpass', 1400, 1.2, 0.22, 0.1, 400);
  }

  crowdGasp() {
    this._noise(0.55, 'bandpass', 720, 2.8, 0.13, 0, 1180);
  }

  crowdCheer(big = false) {
    const dur = big ? 1.15 : 0.65;
    this._noise(dur, 'bandpass', 1050, 0.9, big ? 0.19 : 0.11, 0, 620);
  }

  power(isUlt = false) {
    const notes = isUlt ? [440, 554, 659, 880, 1108] : [330, 494, 659];
    notes.forEach((f, i) => this._tone(f, f * 1.1, 0.17, 'sawtooth', 0.15, i * 0.045));
  }

  guardBreak() {
    this._tone(140, 38, 0.36, 'sawtooth', 0.30);
    this._noise(0.28, 'highpass', 1800, 1.5, 0.22);
  }

  point(win) {
    const seq = win ? [523, 659, 784, 1046] : [311, 277, 233, 185];
    seq.forEach((f, i) => this._tone(f, f, 0.16, 'triangle', 0.16, i * 0.075));
    if (win) this.crowdCheer(false);
  }

  shipLand() {
    this._tone(115, 38, 0.85, 'sawtooth', 0.18);
    this._noise(0.75, 'lowpass', 600, 1.0, 0.16, 0, 160);
  }

  beep() {
    this._tone(680 + Math.random() * 120, 680, 0.03, 'square', 0.045);
  }

  // Música por Fase:
  // Fase 1 y 2 -> intenta 'audio/miami_gba.mp3' (fallback a synth GBA)
  // Fase 3 (Super Tongas) -> explota 'audio/miami_original.mp3' CON VOZ! (fallback a synth épico)
  playPhaseMusic(phase = 1) {
    if (this.currentPhase === phase && (this.mp3Player || this.bgmTimer)) return;
    this.stopMusic();
    this.currentPhase = phase;

    const candidates = phase >= 3
      ? [
          'audio/miami_original.mp3',
          'assets/audio/02.Pokkefriends-Miami despedida mst v1.mp3',
          'audio/02.Pokkefriends-Miami despedida mst v1.mp3'
        ]
      : [
          'audio/miami_gba.mp3',
          'assets/audio/stage_1_garage.mp3'
        ];

    let idx = 0;
    const tryNext = () => {
      if (this.currentPhase !== phase) return;
      if (idx >= candidates.length) {
        this._startSynthLoop(phase);
        return;
      }
      const el = new Audio();
      el.loop = true;
      el.muted = this.muted;
      el.volume = phase >= 3 ? 0.58 : 0.34;
      el.playbackRate = phase === 2 ? 1.06 : 1.0;
      el.src = candidates[idx++];
      this.mp3Player = el;
      const p = el.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          if (this.mp3Player === el) this.mp3Player = null;
          tryNext();
        });
      }
    };
    tryNext();
  }

  // Compatibilidad con llamadas viejas
  startMusic(intense = false) {
    this.playPhaseMusic(intense ? 2 : 1);
  }

  _startSynthLoop(phase) {
    const bpm = phase >= 3 ? 148 : (phase === 2 ? 132 : 116);
    const stepMs = (60000 / bpm) / 2;
    const bass = [110, 110, 130.8, 146.8, 98, 98, 123.5, 130.8];
    const arp  = [440, 523.2, 659.2, 523.2, 392, 493.9, 587.3, 659.2];
    const lead = [880, 0, 784, 659.2, 587.3, 659.2, 784, 1046.5];
    this.bgmTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const s = this.bgmStep % 8;
      if (s % 2 === 0 || phase >= 3) this._tone(phase >= 3 ? 120 : 105, 36, 0.10, 'sine', phase >= 3 ? 0.14 : 0.10);
      this._tone(bass[s], bass[s] * 0.98, 0.16, 'sawtooth', phase >= 3 ? 0.055 : 0.036);
      if (phase >= 2 || s % 2 === 1) this._tone(arp[s], arp[s], 0.11, 'triangle', 0.032);
      if (phase >= 3 && lead[s]) this._tone(lead[s], lead[s] * 1.01, 0.14, 'square', 0.028);
      this.bgmStep++;
    }, stepMs);
  }

  stopMusic() {
    this.currentPhase = 0;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.mp3Player) {
      try { this.mp3Player.pause(); this.mp3Player.currentTime = 0; } catch (e) {}
      this.mp3Player = null;
    }
  }
}

window.sfx = new SoundFX();