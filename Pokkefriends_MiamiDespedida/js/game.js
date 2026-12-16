(() => {
  // Auto-parche de audio real de pádel sobre window.sfx (paleta carbono/EVA, cristal templado y reja metálica)
  (function upgradePadelAudio() {
    if (!window.sfx) {
      window.sfx = { muted: false, unlock() {}, toggleMute() { return false; }, playPhaseMusic() {}, stopMusic() {} };
    }
    const s = window.sfx;
    if (s._padelV20) return;
    s._padelV20 = true;

    const getCtx = () => {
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

    const tone = (f1, f2, dur, type = 'sine', gv = 0.2, delay = 0) => {
      if (s.muted) return;
      const c = getCtx(); if (!c) return;
      const a = Number.isFinite(f1) ? Math.max(28, f1) : 220;
      const b = Number.isFinite(f2) ? Math.max(28, f2) : a;
      const d = Number.isFinite(dur) ? Math.max(0.02, dur) : 0.1;
      const gVal = Number.isFinite(gv) ? Math.max(0.001, Math.min(0.6, gv)) : 0.15;
      const t0 = c.currentTime + Math.max(0, delay || 0);
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(a, t0);
      if (b !== a) o.frequency.exponentialRampToValueAtTime(b, t0 + d);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gVal, t0 + Math.min(0.008, d * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + d + 0.02);
    };

    const noise = (dur, fType, f1, q, gv, delay = 0, f2 = null) => {
      if (s.muted) return;
      const c = getCtx(); if (!c || !s._nb) return;
      const d = Number.isFinite(dur) ? Math.max(0.02, Math.min(0.95, dur)) : 0.08;
      const gVal = Number.isFinite(gv) ? Math.max(0.001, Math.min(0.6, gv)) : 0.15;
      const t0 = c.currentTime + Math.max(0, delay || 0);
      const src = c.createBufferSource(), flt = c.createBiquadFilter(), g = c.createGain();
      src.buffer = s._nb; flt.type = fType;
      flt.frequency.setValueAtTime(Math.max(40, f1 || 1000), t0);
      if (f2 && Number.isFinite(f2)) flt.frequency.exponentialRampToValueAtTime(Math.max(40, f2), t0 + d);
      flt.Q.value = q || 1.5;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gVal, t0 + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      src.connect(flt); flt.connect(g); g.connect(c.destination);
      src.start(t0, Math.random() * 0.2, d + 0.02);
    };

    const origUnlock = s.unlock ? s.unlock.bind(s) : () => {};
    s.unlock = () => { origUnlock(); getCtx(); };

    s.hit = (heavy = false, rally = 1, style = 'normal') => {
      const p = 1 + Math.min(0.16, (rally || 1) * 0.012) + (Math.random() - 0.5) * 0.05;
      if (style === 'slice') {
        tone(430 * p, 190, 0.075, 'triangle', 0.24);
        noise(0.095, 'bandpass', 2400, 1.4, 0.22, 0, 950);
        noise(0.032, 'highpass', 3200, 0.9, 0.14);
      } else if (style === 'smash' || heavy) {
        tone(520 * p, 125, 0.11, 'triangle', 0.36);
        tone(165 * p, 58, 0.13, 'sine', 0.32);
        noise(0.055, 'bandpass', 1550 * p, 2.2, 0.34, 0, 520);
        noise(0.022, 'highpass', 2800, 1.0, 0.20);
      } else {
        tone(460 * p, 165, 0.08, 'triangle', 0.26);
        tone(190 * p, 82, 0.07, 'sine', 0.16);
        noise(0.042, 'bandpass', 1350 * p, 2.6, 0.24, 0, 600);
      }
    };
    s.mishit = () => { tone(680, 290, 0.075, 'square', 0.11); noise(0.05, 'bandpass', 920, 4.5, 0.18); };
    s.floor = (int = 0.7) => {
      const k = Math.max(0.25, Math.min(1.25, Number.isFinite(int) ? int : 0.7));
      tone(185, 68, 0.068, 'sine', 0.22 * k);
      noise(0.048, 'bandpass', 1900, 1.2, 0.11 * k, 0, 900);
    };
    s.wall = (int = 0.8, isFence = false) => {
      const k = Math.max(0.35, Math.min(1.35, Number.isFinite(int) ? int : 0.8));
      if (isFence) {
        tone(640, 290, 0.12, 'sawtooth', 0.16 * k);
        tone(1120, 740, 0.09, 'square', 0.09 * k);
        noise(0.13, 'bandpass', 2600, 4.2, 0.22 * k, 0, 1200);
        return;
      }
      tone(138, 62, 0.19, 'sine', 0.36 * k);
      tone(275, 168, 0.12, 'triangle', 0.20 * k);
      noise(0.06, 'bandpass', 880, 3.2, 0.24 * k, 0, 280);
      tone(1780, 1420, 0.045, 'sine', 0.06 * k);
    };
    s.netCord = () => { tone(310, 140, 0.14, 'triangle', 0.20); noise(0.12, 'bandpass', 1400, 3.5, 0.16, 0, 500); };
    s.contrapared = () => { s.wall(1.15, false); tone(240, 420, 0.16, 'sine', 0.14, 0.04); };
    s.outCall = () => { tone(390, 260, 0.16, 'sawtooth', 0.16); tone(250, 175, 0.24, 'sawtooth', 0.18, 0.14); };
    s.clashStart = () => { tone(180, 540, 0.30, 'sawtooth', 0.26); tone(95, 45, 0.35, 'sine', 0.34); noise(0.28, 'bandpass', 1200, 1.5, 0.28, 0, 3200); };
    s.clashTick = (p = 0.5) => { const f = 260 + (p || 0.5) * 480; tone(f, f * 1.25, 0.07, 'square', 0.16); noise(0.045, 'highpass', 1800, 1.2, 0.12); };
    s.clashExplode = (won = true) => { tone(won ? 240 : 140, won ? 880 : 48, 0.45, 'sawtooth', 0.30); tone(110, 36, 0.50, 'sine', 0.40); noise(0.42, 'lowpass', 2400, 0.9, 0.36, 0, 260); };
    s.waterSplash = () => { noise(0.22, 'bandpass', 1600, 1.1, 0.24, 0, 420); tone(420, 180, 0.14, 'sine', 0.16); };
    s.leafBurst = () => { noise(0.18, 'bandpass', 3400, 1.8, 0.22, 0, 1400); tone(680, 960, 0.10, 'triangle', 0.12); };
    s.fairyChime = () => { [880, 1174, 1568].forEach((f, i) => tone(f, f * 1.04, 0.18, 'sine', 0.12, i * 0.045)); };
    if (!s.preServeTap) s.preServeTap = (p = 1) => { tone(420 * p, 210 * p, 0.055, 'triangle', 0.16); };
    if (!s.step) s.step = () => noise(0.032, 'bandpass', 950, 1.4, 0.055);
    if (!s.squeak) s.squeak = () => { tone(1650, 2350, 0.09, 'sine', 0.09); };
    if (!s.dash) s.dash = () => { noise(0.11, 'bandpass', 1100, 1.0, 0.18, 0, 360); tone(260, 110, 0.10, 'sine', 0.12); };
    if (!s.beep) s.beep = () => tone(660, 880, 0.07, 'square', 0.09);
    if (!s.power) s.power = (u) => { tone(u ? 260 : 320, u ? 980 : 680, 0.28, 'sawtooth', 0.22); tone(120, 52, 0.28, 'sine', 0.28); };
    if (!s.guardBreak) s.guardBreak = () => { tone(580, 110, 0.32, 'sawtooth', 0.26); noise(0.26, 'highpass', 1600, 1.1, 0.28); };
    if (!s.floorCrack) s.floorCrack = () => { tone(120, 36, 0.26, 'sine', 0.34); noise(0.20, 'lowpass', 720, 1.4, 0.28, 0, 140); };
    if (!s.glassShatter) s.glassShatter = () => { tone(210, 44, 0.36, 'sine', 0.36); noise(0.38, 'highpass', 2400, 0.8, 0.32, 0, 900); };
    if (!s.teleport) s.teleport = () => { tone(340, 1420, 0.13, 'sine', 0.20); };
    if (!s.eyeFlash) s.eyeFlash = () => { tone(980, 1960, 0.22, 'sine', 0.20); };
    if (!s.saiyanTransform) s.saiyanTransform = () => { tone(110, 440, 0.55, 'sawtooth', 0.26); };
    if (!s.finisher) s.finisher = () => { tone(180, 1280, 0.45, 'sawtooth', 0.28); };
    if (!s.point) s.point = (w) => { (w ? [523, 659, 784] : [330, 294, 247]).forEach((n, i) => tone(n, n, 0.14, 'triangle', 0.15, i * 0.075)); };
    if (!s.crowdGasp) s.crowdGasp = () => noise(0.28, 'bandpass', 1050, 1.8, 0.12, 0, 1550);
    if (!s.crowdCheer) s.crowdCheer = (b) => noise(b ? 0.85 : 0.42, 'bandpass', 1200, 1.1, 0.16, 0, 1850);
    if (!s.shipLand) s.shipLand = () => { tone(160, 52, 0.9, 'sawtooth', 0.16); };
  })();

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const R3D = new window.Renderer3D();
  const C = window.COURT_3D;
  const BASE_G = 14.8;
  const WIN_SCORE = 12;

  const PRESERVE_BY_HERO = { poke: 'bounce', cesar: 'juggle', fran: 'franRoutine', randy: 'spin', brock: 'drum' };

  const ARCHETYPES = {
    poke:  { elem: 'fairy',    elemCol: '#ff77cc', serveLbl: 'HADA',     shiftName: 'Plancha Ágil',    dropG: 0.72, sweet: 0.72, chargeRate: 1.80, maxStamina: 100, speedMult: 1.04, reachBonus: 0 },
    cesar: { elem: 'fighting', elemCol: '#dc2626', serveLbl: 'LUCHA',    shiftName: 'Barrida Lucha',   dropG: 0.62, sweet: 0.76, chargeRate: 1.50, maxStamina: 100, speedMult: 0.90, reachBonus: 0.05 },
    fran:  { elem: 'psychic',  elemCol: '#c084fc', serveLbl: 'PSÍQUICO', shiftName: 'Paso Astral',     dropG: 0,    sweet: 0.76, chargeRate: 1.72, maxStamina: 100, speedMult: 0.96, reachBonus: 0.36 },
    randy: { elem: 'grass',    elemCol: '#2ed573', serveLbl: 'HOJA',     shiftName: 'Impulso Hoja',    dropG: 0.78, sweet: 0.72, chargeRate: 1.85, maxStamina: 105, speedMult: 1.05, reachBonus: 0 },
    brock: { elem: 'water',    elemCol: '#00e5ff', serveLbl: 'AGUA',     shiftName: 'Bloqueo Muralla', dropG: 0.64, sweet: 0.76, chargeRate: 1.65, maxStamina: 135, speedMult: 0.94, reachBonus: 0.16 }
  };

  const ASCENDED_TITLES = {
    poke:  'POKKEMIRADA: ECLIPSE HADA!!',
    cesar: 'SOLO DESGARRADOR: IMPACTO LUCHA!!',
    fran:  'VIAJE CHAMÁNICO: SINGULARIDAD!!',
    randy: 'TORMENTA DE HOJAS: CRUCE VERDE!!',
    brock: 'SUPER MAGIC DRUM: MAREJADA CÓSMICA!!'
  };

  class VirtuaPadelGame {
    constructor() {
      this.state = 'SELECT';
      this.heroCfg = window.ROSTER[0];
      this.keys = {}; this.prevKeys = {}; this.time = 0; this._lastErr = '';

      this.hitstop = 0; this.slowMo = 0; this.blackoutT = 0;
      this.shakeT = 0; this.shakeMag = 0; this.netShake = 0; this.netTapeFlash = 0; this._netEventCd = 0; this.netImpactX = 0; this.netImpactY = 0.85; this.netImpactDir = -1; this.serveFaults = 0;
      this.crowdExcite = 0; this.weakBannerT = 0;
      this.cutIn = { timer: 0, maxTimer: 0.7, charData: null, sub: '', title: '', mode: 'standard', isSaiyan: false };
      this.cutInQueue = [];

      this.introT = 0; this.dialogueQueue = []; this.dialogueIdx = 0;
      this.tutorialSeen = false; this.serveStep = 'READY';
      this._lastTapStep = -1; this.preServeT = 0; this.franTossT = 0;
      this.serveDropBounced = false; this.serveStrikeQueued = false;
      this.serveLane = 0;

      this.pScore = 0; this.bScore = 0; this.phase = 1; this.climaxDuel = false;
      this.server = 'PLAYER'; this.serveSide = 1;
      this.rally = 0; this.maxRally = 0; this.perfectHits = 0;
      this.matchTime = 0; this.freezeT = 0;
      this.lastPlayerCorner = 0; this.sameCornerStreak = 0; this.tongasPowerCycle = 0;
      this.finaleCine = { active: false, step: 'FLIGHT', t: 0, whiteFlash: 0, blackCut: 0, startX: 0, startZ: 0 };
      this.ultiCine = { active: false, step: 'WINDUP', t: 0, heroId: 'poke', tx: 0, tz: -14, flightT: 0.85, spinX: 0, shotType: 'topspin', hopsLeft: 0, hopT: 0 };
      this.replayBuf = []; this.replay = { active: false, idx: 0, timer: 0, frames: [], winner: 'PLAYER' }; this._ultiPointWindow = 0; this.ultUnlocked = false; this._awakeningPlayed = false; this.bossCine = { active: false, kind: 'apagon', t: 0, vfxSpawned: false, struck: false, openSide: 1, isAwakening: false }; this.ultTutorialT = 0; this.spinetianoTintT = 0; this.panaderoTintT = 0; this.ultiTint = { t: 0, col: '#ffffff' }; this.ultiAtmo = { t: 0, kind: null }; this._tongasServeCycle = 0; this.aiMemory = { shotSides: [], avgPlayerZ: 11.5, lobCount: 0, powerCount: 0, pressure: 0 }; this.difficulty = this.difficulty || 'adaptive';
      this.clash = { active: false, x: 0, y: 1.2, z: 12, push: 0.45, timeLeft: 2.3, playerCol: '#00f3ff', bossCol: '#ff2a00', fromDev: false };

      this.dev = { active: false, charId: 'poke', action: 'idle', actionT: 0, feedHitDone: false, camAngle: Math.PI * 0.82, autoOrbit: false, slow: false, lineup: false, lineupEnts: [] };

      this.player = null; this.tongas = null; this.ball = null;
      this.decoys = []; this.hazards = []; this.bossPuddles = [];
      this.wallRipples = []; this.impactRings = []; this.epicVfx = []; this.skidMarks = []; this.bounceMarks = [];
      this.floorCracks = []; this.glassCracks = []; this.afterimages = []; this.particles = []; this.toasts = [];
      this.tongasBubble = { text: '', timer: 0 };

      this._buildSelectUI();
      this._buildDevUI();
      this._bindInputs();
      this._resize();
      window.addEventListener('resize', () => this._resize());
      this.lastTime = performance.now();
      requestAnimationFrame((t) => this._loop(t));
    }

    _resize() {
      this.dpr = Math.min(2, window.devicePixelRatio || 1);
      this.W = window.innerWidth;
      this.H = window.innerHeight;
      canvas.width = Math.round(this.W * this.dpr);
      canvas.height = Math.round(this.H * this.dpr);
      canvas.style.width = this.W + 'px';
      canvas.style.height = this.H + 'px';
    }

    _buildSelectUI() {
      const grid = document.getElementById('roster-grid');
      grid.innerHTML = '';
      const oldDiffBar = document.getElementById('diff-select-bar');
      if (oldDiffBar) oldDiffBar.remove();
      window.ROSTER.forEach(hero => {
        const arch = ARCHETYPES[hero.id] || ARCHETYPES.poke;
        const card = document.createElement('div');
        card.className = 'hero-card'; card.style.setProperty('--c', hero.color);
        const av = document.createElement('canvas');
        av.width = 112; av.height = 112; av.className = 'hero-avatar';
        window.drawAnimePortrait(av, hero, false, 'normal');
        card.innerHTML = `
          <div class="hero-name">${hero.name}</div>
          <div class="hero-role">${hero.role.toUpperCase().includes(arch.serveLbl.toUpperCase()) ? hero.role : `${hero.role} · ${arch.serveLbl}`}</div>
          <div class="hero-power"><b>★ ${hero.powerName}</b>${hero.powerDesc}</div>
          <div class="hero-stats">${hero.statsText}<br>Shift: ${arch.shiftName}</div>
          <button class="hero-btn">ELEGIR</button>`;
        card.prepend(av);
        card.addEventListener('click', () => { window.sfx.unlock(); this.startFromIntro(hero); });
        grid.appendChild(card);
      });
    }

    _buildDevUI() {
      // Modo Desarrollador removido para versión limpia de juego
      const oldBtn = document.getElementById('dev-toggle-btn'); if (oldBtn) oldBtn.remove();
      const oldPan = document.getElementById('dev-panel'); if (oldPan) oldPan.remove();
    }

    _toggleDevMode() { /* Modo Dev desactivado */ }

    _setupDevChar(id) {
      this.dev.charId = id;
      const isBoss = (id === 'tongas' || id === 'supertongas');
      const hero = isBoss ? window.ROSTER[0] : (window.ROSTER.find(h => h.id === id) || window.ROSTER[0]);
      this.heroCfg = hero; this._initEntities();
      this.phase = id === 'supertongas' ? 3 : 1;
      if (isBoss) {
        this.player = { ...this.tongas, arch: ARCHETYPES.cesar, maxStamina: 100, reach3d: 2.6, speed3d: 9.0, powerName: 'PULSO UMBRÍO', shotSpeed: 1.0, guardDmg: 25 };
        this.player.phase = id === 'supertongas' ? 3 : 2; this.player.climaxDuel = false;
      }
      this.player.x = 0; this.player.z = 10.0; this.player.vx = 0; this.player.vz = 0;
      this.player.energy = 100; this.player.stamina = this.player.maxStamina;
      this.tongas.x = 0; this.tongas.z = -14.2;
      this._triggerDevAction('idle');
    }

    _triggerDevAction(act) {
      this.clash.active = false;
      if (act === 'lineup') {
        this.dev.lineup = true; this.dev.action = 'lineup'; this.dev.autoOrbit = false; this.dev.camAngle = Math.PI;
        const ids = ['randy', 'poke', 'cesar', 'brock', 'fran', 'tongas'];
        this.dev.lineupEnts = ids.map((id, i) => {
          const base = id === 'tongas' ? { id: 'tongas', name: 'TONGAS', color: '#ffea00', visual: window.TONGAS_DATA.visual } : window.ROSTER.find(h => h.id === id);
          return { ...base, x: (i - 2.5) * 1.85, z: 10.0, vx: 0, vz: 0, facing: 1, swingSide: 1, walk: 0, moving: false, jumpY: 0, jumpVy: 0, torsoTwist: 0, stamina: 100, maxStamina: 100, breathPhase: i * 0.7, charge: 0, swing: 0, diveT: 0, recoverT: 0, wallBlockT: 0, pose: 'IDLE', phase: 1, guardBrokenT: 0, energy: 0, contactFlash: 0 };
        });
        this.ball.held = true; this.ball.y = -5; return;
      }
      this.dev.lineup = false; this.dev.action = act; this.dev.actionT = 0; this.dev.feedHitDone = false;
      const p = this.player, b = this.ball;
      p.x = 0; p.z = 10.0; p.vx = 0; p.vz = 0; p.jumpY = 0; p.jumpVy = 0; p.diveT = 0; p.recoverT = 0;
      p.wallBlockT = 0; p.levitateT = 0; p.isLevitating = false; p.swing = 0; p.charge = 0;
      p.preServeAnim = null; p.serveTossActive = false; p.contactWorld = null; p.pose = 'IDLE'; p.stamina = p.maxStamina;
      this.preServeT = 0; this.franTossT = 0; this.serveDropBounced = false; this._lastTapStep = -1;
      this.floorCracks = []; this.particles = []; this.impactRings = []; this.afterimages = []; this.bossPuddles = []; this.decoys = [];
      b.trail = []; b.element = null; b.isGlassBreaker = false; b.isFinisher = false; b.held = true; b.y = -5;

      if (act === 'clash') {
        this.dev.camAngle = 0; this.dev.autoOrbit = false;
        this.tongas.x = 0; this.tongas.z = -12.0; this.tongas.phase = 3;
        b.held = false; b.x = 0.2; b.y = 1.18; b.z = 9.3; b.color = '#ff2a00'; b.isGlassBreaker = true;
        this._startPowerClash(true); return;
      }
      if (act === 'preserve') {
        p.preServeAnim = PRESERVE_BY_HERO[p.id] || 'bounce'; p.pose = 'PRE_SERVE'; b.held = true;
      } else if (act === 'serve_norm' || act === 'serve_max') {
        p.serveTossActive = true; p.pose = 'PREP'; b.held = true;
        const anc = R3D.prepareCharacterRig(p, 'back', p.id !== 'tongas', this.time);
        b.x = anc ? anc.lHand.x : -0.35; b.z = anc ? anc.lHand.z : 9.6;
        b.y = anc ? anc.lHand.y : 1.15; b.vy = p.id === 'fran' ? 0 : -1.2;
      } else if (['forehand', 'backhand', 'low', 'smash', 'power'].includes(act)) {
        const side = act === 'backhand' ? -1 : 1; p.swingSide = side;
        const T = act === 'smash' ? 0.92 : 0.72, tx = side * 0.66, tz = 9.45;
        const ty = act === 'low' ? 0.44 : (act === 'smash' ? 2.25 : 1.08);
        b.held = false; b.lastHitter = 'BOSS'; b.bouncesOnSide = 1; b.color = '#e6ff3b'; b.spinX = 0; b.effG = BASE_G;
        b.x = -side * 1.1; b.z = act === 'smash' ? -4.5 : -2.2; b.y = 1.65;
        b.vx = (tx - b.x) / T; b.vz = (tz - b.z) / T; b.vy = (ty - b.y + 0.5 * BASE_G * T * T) / T;
      } else if (act === 'shift') {
        p.diveCd = 0; this._triggerHeroShift(1, 0);
      } else if (act === 'ascended') {
        const charInfo = (this.dev.charId === 'tongas' || this.dev.charId === 'supertongas') ? window.TONGAS_DATA : p;
        this._queueCutIn({ charData: charInfo, sub: `★★★ ASCENSIÓN · ${charInfo.name} ★★★`, title: ASCENDED_TITLES[p.id] || '¡¡PULSO UMBRÍO!!', dur: 1.1, mode: 'ascended', isSaiyan: this.dev.charId === 'supertongas' });
      }
    }

    _updateDevMode(rawDt) {
      const dt = this.dev.slow ? rawDt * 0.35 : rawDt;
      const d = this.dev, p = this.player, b = this.ball;
      d.actionT += dt;
      if (d.autoOrbit) d.camAngle += rawDt * 0.75;

      const dist = d.lineup ? 11.4 : (d.action === 'power' ? 9.5 : 6.4);
      const camY = d.lineup ? 3.4 : (d.action === 'power' ? 4.8 : 2.9);
      R3D.cam.x = Math.sin(d.camAngle) * dist; R3D.cam.z = 10.0 + Math.cos(d.camAngle) * dist;
      R3D.cam.y = camY; R3D.cam.yaw = d.camAngle; R3D.cam.pitch = Math.atan2(camY - 1.05, dist); R3D.cam.roll = 0; R3D.cam.fovScale = 1.05;

      if (d.lineup) { for (const e of d.lineupEnts) e.breathPhase += dt * 3.5; return; }

      if (p.swing > 0) p.swing = Math.max(0, p.swing - dt * 3.4);
      if (p.wallBlockT > 0) p.wallBlockT = Math.max(0, p.wallBlockT - dt);
      if (p.diveT > 0) {
        p.diveT = Math.max(0, p.diveT - dt); p.x = Math.max(-4.5, Math.min(4.5, p.x + p.diveVx * dt * 0.45));
        if (p.diveT <= 0) p.recoverT = p.diveStyle === 'leafDash' ? 0.08 : (p.diveStyle === 'agileDive' ? 0.22 : 0.40);
      } else if (p.recoverT > 0) p.recoverT = Math.max(0, p.recoverT - dt);

      if (p.levitateT > 0) {
        p.levitateT = Math.max(0, p.levitateT - dt); p.isLevitating = true; p.jumpY += (1.18 - p.jumpY) * Math.min(1, dt * 10);
        if (p.levitateT <= 0) { p.isLevitating = false; p.jumpVy = -1.5; }
      } else if (p.jumpY > 0 || p.jumpVy > 0) {
        p.jumpVy -= 18 * dt; p.jumpY = Math.max(0, p.jumpY + p.jumpVy * dt); if (p.jumpY === 0) p.jumpVy = 0;
      }
      p.breathPhase += dt * 3.5;

      if (d.action === 'walk') {
        p.moving = true; p.vz = -4.0; p.walk += dt * 6.8; p.pose = 'WALK';
      } else if (d.action === 'run') {
        p.moving = true; p.vz = -7.5; p.walk += dt * 11.5; p.pose = 'RUN';
      } else if (d.action === 'preserve') {
        this.preServeT += dt; this._updatePreServeBall(p, 'back', p.id !== 'tongas', p.preServeAnim || 'bounce', dt);
      } else if (d.action === 'serve_norm' || d.action === 'serve_max') {
        if (b.held) {
          const anc = R3D.prepareCharacterRig(p, 'back', p.id !== 'tongas', this.time);
          if (anc && anc.lHand) { b.x = anc.lHand.x; b.z = anc.lHand.z; }
          if (p.id === 'fran') {
            b.y = (anc ? anc.lHand.y : 1.4) + 0.45 + Math.sin(d.actionT * 5) * 0.1;
            if (d.actionT > 0.62) { this.serveSide = 1; this.serveLane = 0; this._servePlayer(d.action === 'serve_max' ? 0.96 : 0.40); this.state = 'DEV'; }
          } else {
            b.vy -= BASE_G * (p.arch ? p.arch.dropG : 0.70) * dt; b.y += b.vy * dt;
            if (b.y <= 0.06 && !this.serveDropBounced) { b.y = 0.06; b.vy = 4.9; this.serveDropBounced = true; window.sfx.floor(0.65); }
            if (this.serveDropBounced && b.y >= 1.02 && b.vy <= 0.8) { this.serveSide = 1; this.serveLane = 0; this._servePlayer(d.action === 'serve_max' ? 0.96 : 0.40); this.state = 'DEV'; }
          }
        }
      } else if (['forehand', 'backhand', 'low', 'smash', 'power'].includes(d.action) && !d.feedHitDone) {
        if (b.z > 2.5) p.charge = Math.min(0.92, (b.z - 2.5) / 6.8);
        if (b.z >= 9.30) {
          d.feedHitDone = true; const dir = d.action === 'backhand' ? -0.6 : 0.6;
          if (d.action === 'power') { p.energy = 100; p.finisherReady = false; this._hitBallPlayer('power', dir, 0, true, 0.5); }
          else this._hitBallPlayer('topspin', dir, 0, false, 0.5);
          this.state = 'DEV';
        }
      }

      if (p.swing > 0) p.pose = p.hitPose || 'HIT_MID';
      else if (p.diveT > 0) p.pose = 'DIVE';
      else if (d.action === 'walk') p.pose = 'WALK';
      else if (d.action === 'run') p.pose = 'RUN';
      else if (d.action === 'preserve') p.pose = 'PRE_SERVE';
      else if (p.serveTossActive || p.charge > 0.05) p.pose = 'PREP';
      else p.pose = 'IDLE';

      this._updateDecoys(dt);
      for (let i = this.bossPuddles.length - 1; i >= 0; i--) { this.bossPuddles[i].life -= dt; if (this.bossPuddles[i].life <= 0) this.bossPuddles.splice(i, 1); }

      if (b && !b.held && b.y > -2) {
        const prevZ = b.z;
        b.trail.push({ x: b.x, y: b.y, z: b.z }); if (b.trail.length > 14) b.trail.shift();
        b.vx += b.spinX * dt; b.x += b.vx * dt; b.z += b.vz * dt; b.vy -= (b.effG || BASE_G) * dt; b.y += b.vy * dt;
        this._checkPowerMidFlight(prevZ, b);
      // FRAN: BUCLE ASTRAL EN TIEMPO REAL (4 teleports visibles encadenados con portales 3D y rayos!)
      if (b.power === 'fran' && (b.franChain || 0) > 0 && b.z < -0.6 && b.bouncesOnSide === 0) {
        b.franChainT -= dt;
        if (b.franChainT <= 0) {
          const hopIdx = 4 - b.franChain;
          b.franChain--;
          b.franChainT = 0.115;
          const oldX = b.x, oldY = Math.max(0.9, b.y), oldZ = b.z;
          // Elegir destino dramático: los 3 primeros rebotan por toda la cancha, el 4to apunta al lado libre!
          let nx, nz;
          if (b.franChain > 0) {
            const side = (hopIdx % 2 === 0) ? -1 : 1;
            nx = side * (3.2 + (hopIdx * 1.4));
            nz = -3.2 - hopIdx * 2.4;
          } else {
            const openS = this.tongas.x >= 0 ? -1 : 1;
            nx = openS * (C.HW - 2.2);
            nz = -10.8;
            // Al soltarla del último portal, acelera hacia la esquina libre!
            this._launchBallistic(openS * (C.HW - 1.1), -15.4, 0.54, 0, 0.28, 'topspin');
          }
          nx = Math.max(-C.HW + 1.3, Math.min(C.HW - 1.3, nx));
          b.x = nx; b.z = nz; b.y = Math.max(1.15, oldY);
          b.trail = [];
          this.epicVfx.push(
            { type: 'portal', x: oldX, y: oldY, z: oldZ, r: 1.05, col: '#c084fc', seed: hopIdx * 2.1, life: 0.95, maxLife: 0.95 },
            { type: 'portal', x: b.x,  y: b.y,  z: b.z,  r: 1.25, col: '#00f3ff', seed: hopIdx * 3.3, life: 1.05, maxLife: 1.05 },
            { type: 'bolt', x1: oldX, y1: oldY, z1: oldZ, x2: b.x, y2: b.y, z2: b.z, seed: hopIdx, life: 0.45, maxLife: 0.45 }
          );
          this._burst3D(oldX, oldY, oldZ, '#c084fc', 12, 5.5);
          this._burst3D(b.x, b.y, b.z, '#00f3ff', 16, 6.2);
          window.sfx.teleport();
          this._shake(7, 0.12);
        }
      }
      // CÉSAR (LUCHA PURA): Anillos de choque de aire comprimido y presión cinética al volar
      if (b.power === 'cesar' && b.bouncesOnSide === 0 && Math.random() < dt * 26) {
        this.impactRings.push({ x: b.x, y: Math.max(0.25, b.y), z: b.z, color: Math.random() < 0.55 ? '#ffffff' : '#dc2626', life: 0.32, maxLife: 0.32 });
        this._burst3D(b.x, Math.max(0.15, b.y), b.z, '#f8fafc', 2, 3.8);
      }
        if (b.y <= 0) {
          b.y = 0; b.bouncesOnSide++; b.squashT = 0.14; window.sfx.floor(Math.abs(b.vy) / 10);
          this._triggerPowerBounceEffects(b);
          b.vy = Math.abs(b.vy) * (b.element === 'water' ? 0.34 : 0.68);
          this.bounceMarks.push({ x: b.x, z: b.z, color: b.color, life: 1.0, maxLife: 1.0, splash: b.element === 'water' });
        }
        if (Math.abs(b.x) > C.HW - 0.25) {
          b.x = Math.sign(b.x) * (C.HW - 0.25); b.vx *= -1.05; window.sfx.wall(0.95, Math.abs(b.z) < 9.8);
          this.wallRipples.push({ x: Math.sign(b.x) * C.HW, y: b.y, z: b.z, side: b.x < 0 ? 'left' : 'right', color: b.color, life: 0.5, maxLife: 0.5 });
          this._burst3D(b.x, b.y, b.z, b.color, 12, 5);
        }
        if (b.z < -C.WALL_Z) { window.sfx.wall(1.0, false); b.held = true; }
      }
    }

    _bindInputs() {
      window.addEventListener('keydown', (e) => {
        window.sfx.unlock();
        if (/^F([1-9]|1[0-2])$/.test(e.code)) { e.preventDefault(); return; }
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
        this.keys[e.code] = true;
        if (e.code === 'KeyM') window.sfx.toggleMute();
        if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat && (this.state === 'PLAY' || this.state === 'SERVE' || this.state === 'POINT')) {
          e.preventDefault();
          this.togglePause();
          return;
        }
        if ((this.state === 'DIALOGUE' || this.state === 'FINALE_DIALOGUE') && (e.code === 'Space' || e.code === 'Enter')) this._advanceDialogue();
        else if (this.state === 'TUTORIAL' && (e.code === 'Space' || e.code === 'Enter')) this._beginMatch();
        else if (this.state === 'END' && e.code === 'KeyR') this.startQuickRematch();
      });
      window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
      window.addEventListener('blur', () => { this.keys = {}; });

      canvas.addEventListener('mousedown', (e) => {
        window.sfx.unlock();
        if (this.state === 'DIALOGUE' || this.state === 'FINALE_DIALOGUE') { this._advanceDialogue(); return; }
        if (e.button === 0) this.keys['MouseLeft'] = true;
        if (e.button === 2) this.keys['MouseRight'] = true;
      });
      window.addEventListener('mouseup', (e) => {
        if (e.button === 0) this.keys['MouseLeft'] = false;
        if (e.button === 2) this.keys['MouseRight'] = false;
      });
      canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      document.getElementById('dialogue-box').addEventListener('click', () => this._advanceDialogue());
      document.getElementById('btn-start-match').addEventListener('click', () => this._beginMatch());
      document.getElementById('btn-rematch').addEventListener('click', () => this.startQuickRematch());
      document.getElementById('btn-change-char').addEventListener('click', () => {
        window.sfx.stopMusic();
        document.getElementById('end-overlay').classList.add('hidden');
        document.getElementById('screen-select').classList.remove('hidden');
        this.state = 'SELECT';
      });
      document.getElementById('btn-mute').addEventListener('click', () => { window.sfx.unlock(); window.sfx.toggleMute(); });
    }

    _justPressed(code) { return !!(this.keys[code] && !this.prevKeys[code]); }
    _justReleased(code) { return !!(!this.keys[code] && this.prevKeys[code]); }
    _syncKeys() { this.prevKeys = { ...this.keys }; }

    _initEntities() {
      const h = this.heroCfg, arch = ARCHETYPES[h.id] || ARCHETYPES.poke;
      this.player = {
        ...h, arch,
        x: 3.8, z: 14.8, vx: 0, vz: 0, facing: 1, swingSide: 1, walk: 0, moving: false,
        speed3d: (h.speed / 38) * arch.speedMult, reach3d: (h.reach / 20.5) + arch.reachBonus,
        jumpY: 0, jumpVy: 0, torsoTwist: 0, maxStamina: arch.maxStamina, stamina: arch.maxStamina, breathPhase: 0,
        aimX: 0, aimLocked: false, lastDirX: 0, lastDirT: 0,
        charge: 0, chargeType: 'topspin', lungeT: 0, lungeVx: 0, lungeVz: 0,
        swing: 0, swingBuf: 0, swingBufType: 'topspin', swingCd: 0,
        diveT: 0, diveStyle: 'agileDive', recoverT: 0, diveCd: 0, diveVx: 0, diveVz: 0, diveDir: 1,
        wallBlockT: 0, netRushT: 0, energy: 40, slowT: 0, pose: 'IDLE', hitPose: 'HIT_MID',
        contactFlash: 0, contactWorld: null, isLevitating: false, levitateT: 0,
        preServeAnim: null, preServeNorm: 0, preServeSpin: 0, franPreStage: 'catch', serveTossActive: false,
        lookBall: null, finisherReady: false
      };
      this.tongas = {
        id: 'tongas', color: '#ffea00', visual: window.TONGAS_DATA.visual,
        x: -4.2, z: -14.2, vx: 0, vz: 0, facing: -1, swingSide: -1, walk: 0, moving: false,
        jumpY: 0, jumpVy: 0, torsoTwist: 0, stamina: 100, breathPhase: 1.5,
        smashWarn: 0, rushNetT: 0, hesitateT: 0, slipT: 0, decoyX: 0, decoyT: 0,
        swing: 0, guard: 100, maxGuard: 100, guardBrokenT: 0,
        energy: 0, phase: 1, climaxDuel: false, pose: 'IDLE', hitPose: 'HIT_MID',
        contactFlash: 0, contactWorld: null, preServeAnim: null, preServeNorm: 0,
        serveTossActive: false, lookBall: null, stunT: 0, dashT: 0, dashCd: 2.0, dashVx: 0,
        diveT: 0, recoverT: 0, diveDir: 1
      };
      this.phase = 1; this.climaxDuel = false; this.clash.active = false;
      this.finaleCine = { active: false, step: 'FLIGHT', t: 0, whiteFlash: 0, blackCut: 0, startX: 0, startZ: 0 };
      this.ultiCine = { active: false, step: 'WINDUP', t: 0, heroId: 'poke', tx: 0, tz: -14, flightT: 0.85, spinX: 0, shotType: 'topspin', hopsLeft: 0, hopT: 0 };
      this.replayBuf = []; this.replay = { active: false, idx: 0, timer: 0, frames: [], winner: 'PLAYER' }; this._ultiPointWindow = 0; this.ultUnlocked = false; this._awakeningPlayed = false; this.bossCine = { active: false, kind: 'apagon', t: 0, vfxSpawned: false, struck: false, openSide: 1, isAwakening: false }; this.ultTutorialT = 0; this.spinetianoTintT = 0; this.ultiTint = { t: 0, col: '#ffffff' }; this.ultiAtmo = { t: 0, kind: null }; this._tongasServeCycle = 0; this.aiMemory = { shotSides: [], avgPlayerZ: 11.5, lobCount: 0, powerCount: 0, pressure: 0 }; this.difficulty = this.difficulty || 'adaptive';
      this.decoys = []; this.hazards = []; this.bossPuddles = []; this.wallRipples = []; this.impactRings = []; this.epicVfx = [];
      this.skidMarks = []; this.bounceMarks = []; this.floorCracks = []; this.glassCracks = [];
      this.afterimages = []; this.particles = []; this.toasts = []; this.cutInQueue = [];
      this.cutIn = { timer: 0, maxTimer: 0.7, charData: null, sub: '', title: '', mode: 'standard', isSaiyan: false };
      this.tongasBubble = { text: '', timer: 0 };
      this.pScore = 0; this.bScore = 0; this.rally = 0; this.maxRally = 0; this.perfectHits = 0;
      this.matchTime = 0; this.crowdExcite = 0; this.blackoutT = 0; this.weakBannerT = 0;
      this.lastPlayerCorner = 0; this.sameCornerStreak = 0; this.tongasPowerCycle = 0;
      this._resetBall('PLAYER');
    }

    _resetBall(side) {
      this.server = side;
      this.serveSide = ((this.pScore + this.bScore) % 2 === 0) ? 1 : -1;
      this.serveStep = 'READY'; this._lastTapStep = -1; this.preServeT = 0; this.franTossT = 0;
      this.serveDropBounced = false; this.serveStrikeQueued = false; this.serveLane = 0;
      this.rally = 0; this.decoys = []; this.blackoutT = 0; this.clash.active = false;

      const p = this.player, t = this.tongas;
      p.stamina = p.maxStamina; p.recoverT = 0; p.diveT = 0; p.wallBlockT = 0; p.netRushT = 0; p.charge = 0;
      p.aimX = 0; p.aimLocked = false; p.preServeAnim = null; p.serveTossActive = false; p.franPreStage = 'catch';
      p.isLevitating = false; p.levitateT = 0; p.jumpY = 0; p.jumpVy = 0; p.vx = 0; p.vz = 0; p.pose = 'IDLE'; p.contactWorld = null;

      t.stamina = 100; t.smashWarn = 0; t.rushNetT = 0; t.hesitateT = 0; t.decoyT = 0; t.jumpY = 0; t.jumpVy = 0;
      t.vx = 0; t.vz = 0; t.pose = 'IDLE'; t.preServeAnim = null; t.serveTossActive = false; t.contactWorld = null;

      if (side === 'PLAYER') { p.x = this.serveSide * 4.0; p.z = 13.8; t.x = -this.serveSide * 4.4; t.z = -14.2; }
      else { t.x = -this.serveSide * 3.8; t.z = -14.4; p.x = this.serveSide * 4.2; p.z = 14.4; }

      const h = side === 'PLAYER' ? p : t;
      this.ball = {
        x: h.x + 0.45, y: 1.15, z: h.z + (side === 'PLAYER' ? -0.65 : 0.65),
        vx: 0, vy: 0, vz: 0, spinX: 0, effG: BASE_G, shotType: 'topspin',
        flightTotal: 1.0, squashT: 0, clingT: 0, held: true, lastHitter: side,
        bouncesOnSide: 0, bouncedOpponent: false, wallRebounded: false, isWeakBall: false,
        power: null, bossPower: null, panaderoDropped: false,
        isGlassBreaker: false, isSuperServe: false, isFinisher: false, contrapared: false,
        element: null, serveFx: null, serveBlinkDone: false, teleportedCounter: false,
        fairySplitDone: false, leafBreakDone: false, waterWaveDone: false, fightQuakeDone: false,
        wallBoost: false, color: '#e6ff3b', trail: [], blinkDone: false, cableBoost: false, isOverdrive: false
      };
      p.lookBall = this.ball; t.lookBall = this.ball;
    }

    startFromIntro(heroCfg) {
      this.heroCfg = heroCfg; this.dev.active = false;
      const pan = document.getElementById('dev-panel'); if (pan) pan.style.display = 'none';
      R3D.cam.yaw = 0;
      document.getElementById('screen-select').classList.add('hidden');
      document.getElementById('end-overlay').classList.add('hidden');
      this._initEntities();
      this.player.x = -C.HW - 0.8; this.player.z = 2.0; this.player.pose = 'WALK'; this.tongas.x = C.HW + 0.8; this.tongas.z = -2.0; this.tongas.pose = 'WALK';
      this.introT = 0; this.state = 'INTRO';
      
    }

    startQuickRematch() {
      document.getElementById('end-overlay').classList.add('hidden');
      document.getElementById('dialogue-box').classList.add('hidden');
      R3D.cam.yaw = 0; this._initEntities();
      this.state = 'SERVE'; this.freezeT = 0.15;
      if (window.randomizePadelStage) window.randomizePadelStage();
      window.sfx.playPhaseMusic(1);
      this._toast(`🔥 ${this.player.name} (${this.player.arch.serveLbl}) · [ESC] OPCIONES`, this.player.color);
    }

    _startDialogue() {
      this.state = 'DIALOGUE'; const T = window.TONGAS_DATA;
      const mate = window.ROSTER.find(h => h.id !== this.heroCfg.id) || this.heroCfg;
      this.dialogueQueue = [
        { speaker: T.name, data: T, mood: 'normal', text: '¿El fragmento? Olvídense, no se los voy a dar. (Se parecen demasiado a mis amigos desaparecidos...)' },
        { speaker: T.name, data: T, mood: 'normal', text: 'Si lo quieren, me lo ganan en la cancha. Un partido de pádel, acá y ahora.' },
        { speaker: mate.name, data: mate, mood: 'normal', text: `¡Listo! ¿Qué dúo mandamos? ¿Vamos ${this.heroCfg.name} y yo al frente?` },
        { speaker: T.name, data: T, mood: 'normal', text: '¿Dúo? Qué ingenuos... Acá se juega 1 vs 1. ¡A la cancha!' },
        { speaker: this.heroCfg.name, data: this.heroCfg, mood: 'normal', text: this.heroCfg.introLine }
      ];
      this.dialogueIdx = 0; this._renderDialogue();
      document.getElementById('dialogue-box').classList.remove('hidden');
    }

    _startFinaleDialogue() {
      this.state = 'FINALE_DIALOGUE'; const T = window.TONGAS_DATA;
      this.dialogueQueue = [
        { speaker: T.name, data: T, mood: 'defeated', text: 'Tsk... mirá cómo me dejaste el cristal, hermano. Un desastre...' },
        { speaker: this.heroCfg.name, data: this.heroCfg, mood: 'normal', text: '¡Se terminó, Tongas! El primer fragmento del Corazón es nuestro.' },
        { speaker: T.name, data: T, mood: 'defeated', text: 'Eh, pará un poco, no te agrandes. La verdad... te dejé ganar para ver si estaban listos para lo que viene.' },
        { speaker: T.name, data: T, mood: 'defeated', text: 'Llevate el fragmento. Pero en la revancha no me guardo nada, ¿eh?' }
      ];
      this.dialogueIdx = 0; this._renderDialogue();
      document.getElementById('dialogue-box').classList.remove('hidden');
    }

    _renderDialogue() {
      const d = this.dialogueQueue[this.dialogueIdx];
      document.getElementById('dlg-speaker').textContent = d.speaker;
      document.getElementById('dlg-speaker').style.color = d.data.color;
      document.getElementById('dlg-text').textContent = d.text;
      window.drawAnimePortrait(document.getElementById('dlg-portrait'), d.data, false, d.mood || 'normal');
      window.sfx.beep();
    }

    _advanceDialogue() {
      this.dialogueIdx++;
      if (this.dialogueIdx < this.dialogueQueue.length) { this._renderDialogue(); return; }
      document.getElementById('dialogue-box').classList.add('hidden');
      if (this.state === 'FINALE_DIALOGUE') this._openEndOverlay(true);
      else if (!this.tutorialSeen) { this.state = 'TUTORIAL'; document.getElementById('tutorial-overlay').classList.remove('hidden'); }
      else this._beginMatch();
    }

    _beginMatch() {
      this.tutorialSeen = true;
      document.getElementById('tutorial-overlay').classList.add('hidden');
      this._resetBall('PLAYER');
      this.state = 'SERVE'; this.freezeT = 0.15;
      if (window.randomizePadelStage) window.randomizePadelStage();
      window.sfx.playPhaseMusic(1);
      this._toast(`🎾 ¡A LA CANCHA! · [ESC / P] OPCIONES Y ESTADIO`, '#00f3ff');
    }

    // === PEGAR PARTE 2 JUSTO DEBAJO DE ESTA LÍNEA ===
_queueCutIn(item) { if (this.cutIn.timer <= 0) this._startCutIn(item); else this.cutInQueue.push(item); }
    _startCutIn(item) {
      const dur = item.dur || 0.68;
      this.cutIn = { timer: dur, maxTimer: dur, charData: item.charData, sub: item.sub || '', title: item.title || '', mode: item.mode || 'standard', isSaiyan: !!item.isSaiyan, onDone: item.onDone || null };
      if (item.onStart) item.onStart();
    }
    _triggerAnimeCutIn(charData, sub, title, dur = 0.68, mode = 'standard', isSaiyan = false) {
      this._queueCutIn({ charData, sub, title, dur, mode, isSaiyan });
    }
    _shake(mag, dur) { this.shakeMag = Math.max(this.shakeMag, mag); this.shakeT = Math.max(this.shakeT, dur); }

    _burst3D(x, y, z, color, count = 12, spd = 5) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2, v = spd * (0.4 + Math.random() * 0.8);
        this.particles.push({ x, y, z, vx: Math.cos(a) * v, vy: 1.4 + Math.random() * 4.0, vz: Math.sin(a) * v, life: 0.35 + Math.random() * 0.25, maxLife: 0.6, color, size: 2.5 + Math.random() * 2.5 });
      }
    }

    _addFloorCrack(x, z, r = 1.25, glow = 'rgba(186, 230, 253, 0.55)') {
      const branches = [], count = 5 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.38, len = r * (0.75 + Math.random() * 0.55), midA = a + (Math.random() - 0.5) * 0.30;
        branches.push({ mx: Math.cos(midA) * len * 0.52, mz: Math.sin(midA) * len * 0.52, dx: Math.cos(a) * len, dz: Math.sin(a) * len });
      }
      this.floorCracks.push({ x, z, r: Math.min(2.1, r), glow, branches, life: 16.0 });
      if (this.floorCracks.length > 3) this.floorCracks.shift();
      window.sfx.floorCrack();
    }

    _addGlassCrack(x, y, z, side = 'back', big = false) {
      this.glassCracks.push({ x, y: Math.max(0.65, Math.min((C.GLASS_H || 3.2) - 0.35, y)), z, side, big, seed: Math.random() * 6.28, life: 22.0 });
      if (this.glassCracks.length > 3) this.glassCracks.shift();
    }

    _toast(text, color = '#ffea00', x = 0, y = 3.1, z = 0) { this.toasts.push({ text, color, x, y, z, life: 1.55, maxLife: 1.55 }); }
    _triggerSplitStep(ent) { if (ent && ent.jumpY <= 0.05 && ent.diveT <= 0 && ent.recoverT <= 0) { ent.jumpY = 0.04; ent.jumpVy = 2.6; } }

    _launchBallistic(tx, tz, flightTime, spinX = 0, netClear = 0.44, shotType = 'topspin', allowNetHit = false) {
      const b = this.ball, T = Math.max(0.46, flightTime);
      const effG = shotType === 'topspin' ? BASE_G * 1.15 : (shotType === 'slice' ? BASE_G * 0.78 : BASE_G);
      b.effG = effG; b.shotType = shotType; b.y = Math.max(0.42, b.y); b.flightTotal = T; b.squashT = 0.14;
      b.vz = (tz - b.z) / T;
      b.vx = (tx - b.x - 0.5 * spinX * T * T) / T;
      b.vy = (0 - b.y + 0.5 * effG * T * T) / T;
      b.spinX = spinX;
      if ((b.z > 0 && tz < 0) || (b.z < 0 && tz > 0)) {
        const tNet = (0 - b.z) / b.vz;
        const yAtNet = b.y + b.vy * tNet - 0.5 * effG * tNet * tNet;
        if (allowNetHit) {
          if (yAtNet > C.NET_H + netClear) b.vy -= (yAtNet - (C.NET_H + netClear)) / Math.max(0.14, tNet);
        } else {
          if (yAtNet < C.NET_H + netClear) b.vy += ((C.NET_H + netClear + 0.08) - yAtNet) / Math.max(0.14, tNet);
        }
      }
    }

    _predictLanding() {
      const b = this.ball;
      if (!b || b.held || b.bouncesOnSide >= 1) return null;
      const g = b.effG || BASE_G, t = (b.vy + Math.sqrt(b.vy * b.vy + 2 * g * Math.max(0, b.y))) / g;
      if (!Number.isFinite(t) || t <= 0 || t > 3.8) return null;
      let px = b.x + b.vx * t + 0.5 * b.spinX * t * t, pz = b.z + b.vz * t;
      px = Math.max(-C.HW + 0.25, Math.min(C.HW - 0.25, px));
      pz = Math.max(-C.WALL_Z, Math.min(C.WALL_Z, pz));
      return { x: px, z: pz, timeLeft: t, totalTime: b.flightTotal || 1.0, inSweetSpot: Math.hypot(px - this.player.x, pz - this.player.z) <= this.player.reach3d * 0.90 };
    }

    _startPowerClash(fromDev = false) {
      const p = this.player, b = this.ball;
      p.contactWorld = { x: b.x, y: b.y, z: b.z };
      p.swing = 0.85; p.hitPose = 'HIT_MID'; p.contactFlash = 0.22;
      if (!fromDev && !this.climaxDuel) p.energy = Math.max(0, p.energy - 50);
      this.clash = {
        active: true, fromDev, x: b.x, y: Math.max(1.15, b.y), z: b.z,
        push: 0.46, timeLeft: 2.35, playerCol: p.arch ? p.arch.elemCol : p.color, bossCol: '#ff2a00'
      };
      this.state = 'CLASH';
      window.sfx.clashStart(); this._shake(16, 0.45);
      this._triggerAnimeCutIn(this.heroCfg, '⚔️ ¡¡CHOQUE DE PODERES!! ⚔️', '¡DEVOLVÉSELO CON TODO!!', 0.58, 'smash', false);
    }

    _updatePowerClash(rawDt) {
      const cl = this.clash, p = this.player, b = this.ball;
      cl.timeLeft -= rawDt; cl.push -= rawDt * 0.26;
      const mash = this._justPressed('Space') || this._justPressed('MouseLeft') || this._justPressed('KeyE') || this._justPressed('KeyJ');
      if (mash) {
        cl.push += 0.115; p.contactFlash = 0.12;
        window.sfx.clashTick(cl.push); this._shake(9, 0.12);
        this._burst3D(cl.x, cl.y, cl.z, cl.playerCol, 8, 6.5);
      }
      cl.push = Math.max(0.02, Math.min(1.0, cl.push));

      R3D.cam.yaw = 0;
      R3D.cam.x += (cl.x * 0.55 - R3D.cam.x) * Math.min(1, rawDt * 8);
      R3D.cam.z += ((cl.z + 8.5) - R3D.cam.z) * Math.min(1, rawDt * 7);
      R3D.cam.y += (3.6 - R3D.cam.y) * Math.min(1, rawDt * 7);
      R3D.cam.fovScale += (1.18 - R3D.cam.fovScale) * Math.min(1, rawDt * 6);

      if (cl.push >= 0.98 || cl.push <= 0.04 || cl.timeLeft <= 0) {
        const won = cl.push >= 0.52; cl.active = false;
        window.sfx.clashExplode(won); this._shake(24, 0.55);
        this.impactRings.push({ x: cl.x, y: cl.y, z: cl.z, color: won ? cl.playerCol : '#ff2a00', life: 0.55, maxLife: 0.55, big: true });
        this._burst3D(cl.x, cl.y, cl.z, won ? cl.playerCol : '#ff2a00', 34, 9.5);

        if (won) {
          p.swing = 1.0; p.hitPose = 'AERIAL_SMASH'; p.jumpY = 0.14; p.jumpVy = 5.8;
          this._addFloorCrack(p.x, p.z, 1.8, cl.playerCol);
          this._launchBallistic(this.tongas.x * 0.5, -15.6, 0.62, 0, 0.30, 'topspin');
          Object.assign(b, { lastHitter: 'PLAYER', bouncesOnSide: 0, bouncedOpponent: false, wallRebounded: false, isGlassBreaker: false, isOverdrive: true, power: p.id, element: p.arch.elem, color: '#ffea00', clingT: 0.05 });
          this.tongas.stunT = 0.75; this.tongas.guard = 0; this.tongas.guardBrokenT = 2.6;
          this.crowdExcite = 1.0; window.sfx.crowdCheer(true);
          this._toast('💥 ¡¡CHOQUE GANADO!! ¡¡SE LO DEVOLVISTE!!', '#ffea00', cl.x, 3.0, cl.z);
        } else {
          p.vx = Math.sign(p.x - cl.x || 1) * 11; p.vz = 9.5; p.recoverT = 0.50;
          b.vx = (p.x - cl.x) * 2; b.vz = 26; b.vy = 1.2; b.isGlassBreaker = true; b.lastHitter = 'BOSS';
          this._toast('💀 ¡TONGAS GANÓ EL CHOQUE!', '#ff3838', cl.x, 2.8, cl.z);
        }
        this.state = cl.fromDev ? 'DEV' : 'PLAY';
      }
    }

    _checkPowerMidFlight(prevZ, b) {
      if (prevZ >= 0 && b.z < 0) {
        if (b.power === 'fran' && !b.blinkDone) {
          b.blinkDone = true;
          if (!b.franChain) { b.franChain = 4; b.franChainT = 0.04; }
        } else if (b.serveFx === 'fran' && !b.serveBlinkDone) {
          b.serveBlinkDone = true;
          this._burst3D(b.x, b.y, b.z, '#c084fc', 16, 5.5);
          b.x = Math.max(-C.HW + 1.3, Math.min(C.HW - 1.3, b.x + (b.x >= 0 ? -2.2 : 2.2)));
          this._burst3D(b.x, b.y, b.z, '#00f3ff', 16, 5.5);
          window.sfx.teleport();
        } else if (b.power === 'poke' && !b.fairySplitDone) {
          b.fairySplitDone = true; window.sfx.fairyChime();
          const fakeSide = b.x >= 0 ? -1 : 1, fakeTargetX = fakeSide * (5.5 + Math.random() * 2.5);
          this.tongas.decoyX = fakeTargetX; this.tongas.decoyT = 0.68;
          this.decoys.push(
            { x: b.x, y: b.y, z: b.z, vx: (fakeTargetX - b.x) * 1.45, vy: b.vy + 0.6, vz: b.vz * 1.08, life: 1.05, maxLife: 1.05, color: '#00f3ff', kind: 'fairy' },
            { x: b.x, y: b.y, z: b.z, vx: (fakeTargetX * 0.45 - b.x) * 1.35, vy: b.vy + 1.1, vz: b.vz * 0.95, life: 1.00, maxLife: 1.00, color: '#ff77cc', kind: 'fairy' },
            { x: b.x, y: b.y, z: b.z, vx: (-fakeTargetX * 0.55 - b.x) * 1.25, vy: b.vy + 1.4, vz: b.vz * 1.02, life: 0.98, maxLife: 0.98, color: '#facc15', kind: 'fairy' },
            { x: b.x, y: b.y, z: b.z, vx: (fakeTargetX * 0.85 - b.x) * 1.15, vy: b.vy + 0.3, vz: b.vz * 0.88, life: 1.02, maxLife: 1.02, color: '#c084fc', kind: 'fairy' },
            { x: b.x, y: b.y, z: b.z, vx: (-fakeTargetX * 0.95 - b.x) * 1.30, vy: b.vy + 0.8, vz: b.vz * 1.10, life: 1.06, maxLife: 1.06, color: '#2ed573', kind: 'fairy' },
            { x: b.x, y: b.y, z: b.z, vx: (0 - b.x) * 1.10, vy: b.vy + 1.5, vz: b.vz * 0.96, life: 1.04, maxLife: 1.04, color: '#ffffff', kind: 'fairy' },
            { x: b.x, y: b.y, z: b.z, vx: (-fakeTargetX * 0.25 - b.x) * 1.38, vy: b.vy + 0.9, vz: b.vz * 1.04, life: 1.02, maxLife: 1.02, color: '#38bdf8', kind: 'fairy' }
          );
          b.vx = -fakeSide * 6.2; b.vz *= 0.80; b.spinX = -fakeSide * 5.5;
          this._burst3D(b.x, b.y, b.z, '#ff77cc', 18, 6);
          this._toast('✨ ¡ESPEJISMO HADA!', '#ff77cc', b.x, 2.5, b.z);
        }
      }
    }

    _triggerPowerBounceEffects(b) {
      if (b.z >= 0) return;
      if (b.power === 'randy' && !b.leafBreakDone) {
        b.leafBreakDone = true; window.sfx.leafBurst();
        const wallDir = b.x >= 0 ? 1 : -1;
        b.vx = wallDir * 15.5; b.vz *= 0.62; b.vy = Math.max(4.6, Math.abs(b.vy) * 0.85); b.cableBoost = true;
        this.epicVfx.push({ type: 'tornado', x: b.x, z: b.z, life: 1.25, maxLife: 1.25 });
        this.impactRings.push({ x: b.x, y: 0.2, z: b.z, color: '#2ed573', life: 0.55, maxLife: 0.55, big: true });
        this._burst3D(b.x, 0.35, b.z, '#2ed573', 22, 6.8);
        this._toast('🍃 ¡QUIEBRE DE HOJAS 90°!', '#2ed573', b.x, 2.3, b.z);
      } else if (b.power === 'cesar' && !b.fightQuakeDone) {
        b.fightQuakeDone = true;
        this._addFloorCrack(b.x, b.z, 2.6, '#dc2626');
        this.epicVfx.push({ type: 'quakeDome', x: b.x, z: b.z, life: 0.72, maxLife: 0.72 });
        this.impactRings.push({ x: b.x, y: 0.25, z: b.z, color: '#ffea00', life: 0.58, maxLife: 0.58, big: true });
        this._burst3D(b.x, 0.35, b.z, '#fbbf24', 22, 7.2); this._shake(16, 0.32);
        if (this.phase < 3) {
          this.tongas.z = Math.max(-C.WALL_Z + 0.9, this.tongas.z - 3.6);
          this.tongas.guard = Math.max(0, this.tongas.guard - 42);
          this.tongas.stunT = Math.max(this.tongas.stunT, 0.28);
        }
        this._toast('🥊 ¡ONDA SÍSMICA LUCHA!', '#dc2626', b.x, 2.6, b.z);
      } else if (b.power === 'brock' && !b.waterWaveDone) {
        b.waterWaveDone = true; window.sfx.waterSplash();
        this.bossPuddles.push({ x: b.x, z: b.z, r: 3.1, life: 6.5 });
        if (this.bossPuddles.length > 2) this.bossPuddles.shift();
        this.impactRings.push({ x: b.x, y: 0.15, z: b.z, color: '#00e5ff', life: 0.48, maxLife: 0.48, big: true });
        this._burst3D(b.x, 0.25, b.z, '#7dd3fc', 24, 6.2);
        this._toast('🌊 ¡MAREJADA EN PISTA!', '#00e5ff', b.x, 2.4, b.z);
      }
    }

    _checkPhaseTransitions() {
      const t = this.tongas;
      if (this.phase === 1 && this.pScore >= 4) {
        this.phase = 2; t.phase = 2; t.energy = 60;
        window.sfx.playPhaseMusic(2); window.sfx.power(true); this._shake(12, 0.35);
        this._triggerAnimeCutIn({ ...window.TONGAS_DATA, color: '#ff2a85' }, '⚡ FASE 2 · SE TERMINÓ EL CALENTAMIENTO', '¡AHORA JUEGO EN SERIO!!', 0.90);
      }
      if (this.phase < 3 && this.pScore >= WIN_SCORE - 1) {
        this.phase = 3; t.phase = 3; t.energy = 0; t.guard = 100; t.guardBrokenT = 0;
        this.hazards = []; this.decoys = []; this.blackoutT = 0;
        window.sfx.playPhaseMusic(3); window.sfx.saiyanTransform(); this._shake(20, 0.65);
        this._addFloorCrack(t.x, t.z, 2.3, 'rgba(255, 234, 0, 0.85)');
        this._queueCutIn({ charData: { ...window.TONGAS_DATA, color: '#ffe600' }, title: '¡NO VAS A GANARME TAN FÁCIL!!', dur: 0.62, mode: 'eyes', isSaiyan: true, onStart: () => window.sfx.eyeFlash() });
        this._queueCutIn({ charData: { ...window.TONGAS_DATA, color: '#ffe600' }, sub: '⚡ FASE 3 · TONGAS ECLIPSE · TIPO OSCURO ⚡', title: '¡VOY A EMPATARTE ESTO!!', dur: 0.95, mode: 'smash', isSaiyan: true });
      }
      if (this.phase === 3 && !this.climaxDuel && this.bScore >= WIN_SCORE - 1) {
        this.climaxDuel = true; t.climaxDuel = true; this.player.energy = 0; this.player.finisherReady = false;
        this.hazards = []; this.decoys = []; this.blackoutT = 0; this.weakBannerT = 3.8;
        this._shake(14, 0.35); window.sfx.guardBreak();
        this._triggerAnimeCutIn(this.heroCfg, '⚡ 11 - 11 · DUELO PURO SIN PODERES ⚡', '¡AGUANTÁ Y CARGÁ TU ASCENSIÓN!!', 1.05);
      }
    }

    _loop(now) {
      requestAnimationFrame((t) => this._loop(t));
      const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now; this.time += rawDt;
      try {
        this._update(rawDt);
        this._render();
      } catch (err) {
        console.error(err);
        this._lastErr = String(err && err.message ? err.message : err);
      }
      this._syncKeys();
    }

    togglePause(force) {
      const want = (typeof force === 'boolean') ? force : !this.paused;
      this.paused = want;
      let ov = document.getElementById('comic-pause-overlay');
      if (!ov) {
        ov = document.createElement('div');
        ov.id = 'comic-pause-overlay';
        ov.style.cssText = 'position:fixed;inset:0;background:rgba(6,9,22,0.72);backdrop-filter:blur(5px);display:none;align-items:center;justify-content:center;z-index:99995;font-family:"Orbitron",sans-serif;';
        ov.innerHTML = `
          <div style="width:356px;background:linear-gradient(155deg,#0f172a 0%,#090d1f 100%);border:3px solid #090b10;box-shadow:8px 8px 0 #090b10,inset 0 0 0 2px #00f3ff;padding:24px;text-align:center;transform:skewX(-3deg);">
            <div style="font-size:23px;font-weight:900;color:#ffea00;letter-spacing:2px;margin-bottom:6px;text-shadow:2px 2px 0 #090b10;">⚙️ PAUSA Y OPCIONES</div>
            <div style="font:600 13px 'Rajdhani',sans-serif;color:#94a3b8;margin-bottom:16px;">[ESC] o [P] para volver al partido</div>
            <div style="display:flex;flex-direction:column;gap:9px;">
              <button id="pause-resume" style="padding:10px;background:#00f3ff;color:#090b10;border:2.5px solid #090b10;box-shadow:3px 3px 0 #090b10;font:900 13px 'Orbitron',sans-serif;cursor:pointer;">▶ CONTINUAR</button>
              <button id="pause-mute" style="padding:9px;background:#1e293b;color:#f8fafc;border:2px solid #090b10;box-shadow:3px 3px 0 #090b10;font:800 12px 'Orbitron',sans-serif;cursor:pointer;">🔊 SONIDO Y MÚSICA (M)</button>
              <button id="pause-stage" style="padding:9px;background:#1e293b;color:#f8fafc;border:2px solid #090b10;box-shadow:3px 3px 0 #090b10;font:800 12px 'Orbitron',sans-serif;cursor:pointer;">🌴 CAMBIAR ESTADIO</button>
              <button id="pause-pixel" style="padding:9px;background:#1e293b;color:#f8fafc;border:2px solid #090b10;box-shadow:3px 3px 0 #090b10;font:800 12px 'Orbitron',sans-serif;cursor:pointer;">✨ ESTILO: CÓMIC HD / PIXEL</button>
              <button id="pause-restart" style="padding:9px;background:#7c2d12;color:#fde047;border:2px solid #090b10;box-shadow:3px 3px 0 #090b10;font:800 12px 'Orbitron',sans-serif;cursor:pointer;">↺ REINICIAR PARTIDO</button>
              <button id="pause-menu" style="padding:9px;background:#991b1b;color:#fff;border:2px solid #090b10;box-shadow:3px 3px 0 #090b10;font:800 12px 'Orbitron',sans-serif;cursor:pointer;">✕ ELEGIR PERSONAJE</button>
            </div>
          </div>`;
        document.body.appendChild(ov);
        ov.querySelector('#pause-resume').onclick = () => this.togglePause(false);
        ov.querySelector('#pause-stage').onclick = () => { if (window.cyclePadelStage) window.cyclePadelStage(); };
        ov.querySelector('#pause-pixel').onclick = () => { if (R3D.togglePixelMode) R3D.togglePixelMode(); };
        ov.querySelector('#pause-mute').onclick = () => { const mb = document.getElementById('btn-mute'); if (mb) mb.click(); else window.sfx.toggleMute(); };
        ov.querySelector('#pause-restart').onclick = () => { this.togglePause(false); this.startQuickRematch(); };
        ov.querySelector('#pause-menu').onclick = () => {
          this.togglePause(false);
          window.sfx.stopMusic();
          document.getElementById('screen-select').classList.remove('hidden');
          this.state = 'SELECT';
        };
      }
      ov.style.display = want ? 'flex' : 'none';
    }

    _update(rawDt) {
      if (this.paused) return;
      if (this.cutIn.timer > 0) {
        this.cutIn.timer = Math.max(0, this.cutIn.timer - rawDt);
        if (this.cutIn.timer <= 0) {
          const cb = this.cutIn.onDone; this.cutIn.onDone = null;
          if (cb) cb();
          if (this.cutInQueue.length > 0) this._startCutIn(this.cutInQueue.shift());
        }
        return;
      }

      if (this.shakeT > 0) {
        this.shakeT -= rawDt;
        R3D.cam.shakeX = (Math.random() - 0.5) * this.shakeMag * 2;
        R3D.cam.shakeY = (Math.random() - 0.5) * this.shakeMag * 2;
      } else { R3D.cam.shakeX = 0; R3D.cam.shakeY = 0; this.shakeMag = 0; }

      if (this.netShake > 0) this.netShake = Math.max(0, this.netShake - rawDt * 4);
      if (this.netTapeFlash > 0) this.netTapeFlash = Math.max(0, this.netTapeFlash - rawDt * 4.2);
      if (this._netEventCd > 0) this._netEventCd = Math.max(0, this._netEventCd - rawDt);
      if (this.crowdExcite > 0) this.crowdExcite = Math.max(0, this.crowdExcite - rawDt * 0.35);
      if (this.blackoutT > 0) this.blackoutT = Math.max(0, this.blackoutT - rawDt);
      if (this.spinetianoTintT > 0) this.spinetianoTintT = Math.max(0, this.spinetianoTintT - rawDt);
      if (this.panaderoTintT > 0) this.panaderoTintT = Math.max(0, this.panaderoTintT - rawDt);
      for (let i = this.floorCracks.length - 1; i >= 0; i--) { if (this.floorCracks[i].life !== undefined) { this.floorCracks[i].life -= rawDt; if (this.floorCracks[i].life <= 0) this.floorCracks.splice(i, 1); } }
      for (let i = this.glassCracks.length - 1; i >= 0; i--) { if (this.glassCracks[i].life !== undefined) { this.glassCracks[i].life -= rawDt; if (this.glassCracks[i].life <= 0) this.glassCracks.splice(i, 1); } }
      if (this.ultiTint && this.ultiTint.t > 0) this.ultiTint.t = Math.max(0, this.ultiTint.t - rawDt);
      if (this.ultiAtmo && this.ultiAtmo.t > 0) this.ultiAtmo.t = Math.max(0, this.ultiAtmo.t - rawDt);
      if (this.weakBannerT > 0) this.weakBannerT = Math.max(0, this.weakBannerT - rawDt);
      if (this.tongasBubble.timer > 0) this.tongasBubble.timer -= rawDt;
      if (this.ball && this.ball.squashT > 0) this.ball.squashT = Math.max(0, this.ball.squashT - rawDt);
      if (this.player && this.player.contactFlash > 0) this.player.contactFlash = Math.max(0, this.player.contactFlash - rawDt);
      if (this.tongas && this.tongas.contactFlash > 0) this.tongas.contactFlash = Math.max(0, this.tongas.contactFlash - rawDt);

      const decay = (arr) => { for (let i = arr.length - 1; i >= 0; i--) { arr[i].life -= rawDt; if (arr[i].life <= 0) arr.splice(i, 1); } };
      decay(this.wallRipples); decay(this.impactRings); decay(this.afterimages); decay(this.skidMarks); decay(this.bounceMarks); decay(this.bossPuddles);
      for (let i = this.epicVfx.length - 1; i >= 0; i--) {
        const fx = this.epicVfx[i];
        if (fx.vz) fx.z += fx.vz * rawDt;
        if (fx.vx) fx.x += fx.vx * rawDt;
        fx.life -= rawDt;
        if (fx.life <= 0) this.epicVfx.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * rawDt; p.y = Math.max(0, p.y + p.vy * rawDt); p.z += p.vz * rawDt;
        p.vy -= 12 * rawDt; p.life -= rawDt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.toasts.length - 1; i >= 0; i--) {
        this.toasts[i].y += 1.2 * rawDt; this.toasts[i].life -= rawDt;
        if (this.toasts[i].life <= 0) this.toasts.splice(i, 1);
      }

      if (this.state === 'CLASH') { this._updatePowerClash(rawDt); return; }
      if (this.state === 'DEV') { this._updateDevMode(rawDt); return; }
      if (this.state !== 'ULTI_CINE' && this.state !== 'BOSS_POWER_CINE') { R3D.cam.cinematicMode = false; R3D.cam.yaw = 0; }

      if (['SELECT', 'DIALOGUE', 'TUTORIAL', 'FINALE_DIALOGUE', 'END'].includes(this.state)) return;
      if (this.state === 'FINALE_CINE') { this._updateFinaleCinematic(rawDt); return; }
      if (this.state === 'ULTI_CINE') { this._updateUltiCinematic(rawDt); return; }

      if (this.state === 'BOSS_POWER_CINE') {
        const bc = this.bossCine, t = this.tongas, b = this.ball;
        bc.t += rawDt;
        const dur = bc.kind === 'apagon' ? 1.68 : ((bc.kind === 'panadero' || bc.kind === 'spinetiano') ? 1.32 : 1.08);
        if (bc.t < dur) {
          const u = Math.min(1, bc.t / (dur * 0.72));
          t.pose = 'PREP';
          if (bc.kind === 'apagon') {
            t.x += (0 - t.x) * Math.min(1, rawDt * 6.5);
            t.z += (-4.0 - t.z) * Math.min(1, rawDt * 6.5);
            t.jumpY = 0.25 + u * 1.45;
            b.x = t.x + 0.72; b.y = 1.65 + t.jumpY; b.z = t.z + 0.45;
            this.blackoutT = Math.min(2.6, bc.t * 1.8);
          } else if (bc.kind === 'panadero') {
            // Se eleva DESDE SU POSICIÓN REAL (sin deslizarse raro al centro!) invocando la Medialuna dorada opaca!
            t.jumpY = 0.22 + u * 1.10;
            b.x = t.x + 0.68; b.y = 1.55 + t.jumpY; b.z = t.z + 0.48;
            this.panaderoTintT = Math.min(2.8, bc.t * 2.2);
            if (Math.random() < rawDt * 28) this._burst3D((Math.random() - 0.5) * 10, 4.5, 6 + Math.random() * 8, '#f59e0b', 3, 4.6);
          } else if (bc.kind === 'spinetiano') {
            t.x += (0 - t.x) * Math.min(1, rawDt * 6.0);
            t.z += (-4.6 - t.z) * Math.min(1, rawDt * 6.0);
            t.jumpY = 0.30 + Math.sin(bc.t * 7) * 0.14 + u * 0.95;
            b.x = t.x + Math.cos(bc.t * 11) * 0.85; b.y = 1.72 + t.jumpY; b.z = t.z + 0.55;
            this.spinetianoTintT = Math.min(3.0, bc.t * 2.4);
          } else {
            t.jumpY = Math.sin(u * Math.PI) * 0.65;
            b.x = t.x + 0.62; b.y = 1.45 + t.jumpY; b.z = t.z + 0.48;
          }
          const isSkyEpic = (bc.kind === 'apagon' || bc.kind === 'panadero' || bc.kind === 'spinetiano');
          R3D.cam.lookAt(
            t.x * 0.62, isSkyEpic ? 2.10 : 2.55, t.z + 12.6,
            t.x, isSkyEpic ? 3.25 : 1.75, t.z,
            1.22, rawDt, 9
          );

          if (!bc.vfxSpawned && bc.t > 0.24) {
            bc.vfxSpawned = true;
            if (bc.kind === 'apagon') {
              this.epicVfx.push({ type: 'eclipseSun', x: 0, y: 5.1, z: -4.2, r: 5.8, life: 1.95, maxLife: 1.95 });
              this._addGlassCrack(-C.HW, 2.2, -3.5, 'left', true);
              this._addGlassCrack(C.HW, 2.2, -3.5, 'right', true);
              window.sfx.wall(1.0, false);
            } else if (bc.kind === 'panadero') {
              this.epicVfx.push({ type: 'panaderoVortex', x: Math.max(-4.5, Math.min(4.5, t.x)), y: 4.6, z: t.z - 0.6, r: 5.4, life: 1.75, maxLife: 1.75 });
              this.hazards = [
                { x: -3.4 + Math.random() * 1.4, z: 7.2 + Math.random() * 1.6, r: 2.55, life: 9.0, maxLife: 9.0 },
                { x:  3.4 - Math.random() * 1.4, z: 10.6 + Math.random() * 1.6, r: 2.55, life: 9.0, maxLife: 9.0 },
                { x: (Math.random() - 0.5) * 3.0, z: 13.4 + Math.random() * 1.2, r: 2.65, life: 9.0, maxLife: 9.0 }
              ];
              for (const hz of this.hazards) {
                this._burst3D(hz.x, 0.28, hz.z, '#fbbf24', 22, 6.8);
                this.impactRings.push({ x: hz.x, y: 0.08, z: hz.z, color: '#f59e0b', life: 0.65, maxLife: 0.65, big: true });
              }
            } else if (bc.kind === 'motorizado') {
              this.epicVfx.push(
                { type: 'motorBoost', x: t.x, y: 1.35, z: t.z + 0.6, life: 1.35, maxLife: 1.35 },
                { type: 'motorTunnel', x: t.x, y: 1.35, z: 0, life: 1.55, maxLife: 1.55 }
              );
              this._addFloorCrack(t.x, t.z, 2.2, '#ef4444');
              for (let k = 0; k < 4; k++) this.skidMarks.push({ x1: t.x - 0.4, z1: t.z + k * 1.4, x2: t.x + 0.4, z2: t.z + (k + 1) * 1.4, life: 3.5, maxLife: 3.5 });
            } else if (bc.kind === 'spinetiano') {
              this.spinetianoTintT = 3.0;
              this.epicVfx.push({ type: 'spinetianoWaves', x: 0, y: 3.4, z: -4.4, life: 1.65, maxLife: 1.65 });
              
            }
            this._shake(18, 0.42);
          }
          return;
        }
        // ¡PAF! Ejecuta el impacto real y su efecto clásico exacto!
        if (!bc.struck) {
          bc.struck = true;
          const os = bc.openSide || 1;
          t.swing = 1.0; t.hitPose = 'AERIAL_SMASH'; t.contactFlash = 0.26;
          t.contactWorld = { x: b.x, y: b.y, z: b.z };
          window.sfx.hit(true, this.rally + 5, 'smash');
          this._shake(20, 0.34);

          let col = '#a855f7';
          if (bc.kind === 'apagon') {
            this.blackoutT = 2.8; // ¡APAGÓN REAL EN TODA LA CANCHA AL PEGAR!
            col = '#ff2a85';
            this._launchBallistic(os * (6.6 + Math.random() * 2.2), 13.8, 1.08, -os * 4.2, 0.50, 'topspin');
          } else if (bc.kind === 'panadero') {
            col = '#f59e0b';
            this.panaderoTintT = 2.4;
            this.epicVfx.push({ type: 'caramelWave', x: t.x * 0.55, z: t.z + 1.4, vz: 16.5, life: 1.75, maxLife: 1.75 });
            this._burst3D(b.x, b.y, b.z, '#fbbf24', 34, 9.0);
            this._launchBallistic(Math.max(-C.HW + 1.4, Math.min(C.HW - 1.4, this.player.x * 0.45 + os * 3.8)), 11.8 + Math.random() * 2.6, 1.12, -os * 2.0, 0.65, 'slice');
          } else if (bc.kind === 'motorizado') {
            col = '#ff3838';
            this._launchBallistic(os * (C.HW - 0.9), 11.4, 0.88, os * 4.6, 0.30, 'topspin');
          } else {
            col = '#c084fc';
            this.spinetianoTintT = 2.6;
            this._launchBallistic(os * (6.2 + Math.random() * 2.4), 13.4, 1.02, -os * 5.6, 0.52, 'topspin');
            // 4 copias luminosas en zigzag cruzándose por toda la cancha!
            [-1.05, -0.45, 0.55, 1.15].forEach((m, idx) => this.decoys.push({
              x: b.x, y: b.y, z: b.z,
              vx: b.vx * m + (idx % 2 === 0 ? -3.6 : 3.6),
              vy: b.vy * (0.98 + idx * 0.03),
              vz: b.vz * (0.94 + idx * 0.02),
              weave: (idx % 2 === 0 ? 1 : -1) * (10 + idx * 3),
              phase: idx * 1.6,
              color: idx % 2 === 0 ? '#c084fc' : '#f472b6',
              life: 1.25, maxLife: 1.25
            }));
          }
          Object.assign(b, { lastHitter: 'BOSS', bouncesOnSide: 0, bouncedOpponent: false, wallRebounded: false, isWeakBall: false, power: null, isOverdrive: false, isGlassBreaker: false, isSuperServe: false, isFinisher: false, contrapared: false, bossPower: bc.kind, panaderoDropped: false, element: null, wallBoost: false, color: col });
          this._triggerSplitStep(this.player);
          this.impactRings.push({ x: b.x, y: b.y, z: b.z, color: col, life: 0.42, maxLife: 0.42, big: true });
          this._burst3D(b.x, b.y, b.z, col, 28, 8.2);
        }
        // Volver cámara a tu espalda
        R3D.cam.cinematicMode = false; R3D.cam.yaw = 0; R3D.cam.x = this.player.x * 0.45; R3D.cam.y = 7.4; R3D.cam.z = 27.2; R3D.cam.pitch = 0.345; R3D.cam.fovScale = 1.05;
        bc.active = false;
        if (bc.isAwakening && !this.ultUnlocked) {
          // Desbloqueo instantáneo sin pausas ni carteles que tapen la pelota!
          this.ultUnlocked = true;
          this.player.energy = 100;
        }
        this.state = 'PLAY';
        return;
      }
      if (this.state === 'REPLAY') {
        const rp = this.replay;
        rp.timer += rawDt;
        const fIdx = Math.floor(rp.timer * 36); // Replay fluido de punta a punta!
        if (fIdx >= rp.frames.length || this._justPressed('Space') || this._justPressed('MouseLeft')) {
          rp.active = false;
          R3D.cam.yaw = 0; R3D.cam.x = 0; R3D.cam.y = 7.4; R3D.cam.z = 27.2; R3D.cam.pitch = 0.345; R3D.cam.fovScale = 1.05;
          this.state = 'POINT'; this.freezeT = 0.65;
          return;
        }
        const f = rp.frames[fIdx];
        this.ball.held = false;
        this.ball.x = f.bx; this.ball.y = Math.max(0.08, f.by); this.ball.z = f.bz;
        this.ball.color = f.bcol; this.ball.element = f.belem;
        // Reconstruir la estela de la pelota para que se vea todo el recorrido en el replay!
        this.ball.trail = [];
        for (let ti = Math.max(0, fIdx - 12); ti <= fIdx; ti++) {
          const tf = rp.frames[ti];
          this.ball.trail.push({ x: tf.bx, y: Math.max(0.08, tf.by), z: tf.bz });
        }
        this.ball.squashT = f.bsq || 0;
        this.player.x = f.px; this.player.z = f.pz; this.player.jumpY = f.pjy || 0; this.player.pose = f.ppose;
        this.player.swing = f.pswing; this.player.hitPose = f.phitPose || this.player.hitPose;
        if (f.pss) this.player.swingSide = f.pss;
        this.player.contactFlash = f.pcf || 0; this.player.contactWorld = f.pcw || null;
        this.tongas.x = f.tx; this.tongas.z = f.tz; this.tongas.jumpY = f.tjy || 0; this.tongas.pose = f.tpose;
        this.tongas.swing = f.tswing; this.tongas.hitPose = f.thitPose || this.tongas.hitPose;
        if (f.tss) this.tongas.swingSide = f.tss;
        this.tongas.contactFlash = f.tcf || 0; this.tongas.contactWorld = f.tcw || null;
        // Cámara televisiva elevada siguiendo la pelota suavemente (SIEMPRE visible de inicio a fin!)
        R3D.cam.yaw = 0;
        R3D.cam.x += (f.bx * 0.42 - R3D.cam.x) * Math.min(1, rawDt * 6);
        R3D.cam.y += (8.6 - R3D.cam.y) * Math.min(1, rawDt * 6);
        R3D.cam.z += (26.5 - R3D.cam.z) * Math.min(1, rawDt * 6);
        R3D.cam.pitch += (0.37 - R3D.cam.pitch) * Math.min(1, rawDt * 6);
        R3D.cam.fovScale += (1.06 - R3D.cam.fovScale) * Math.min(1, rawDt * 6);
        return;
      }

      if (this.state === 'INTRO') {
        this.introT += rawDt;
        const skipIntro = this.introT > 0.35 && (this._justPressed('Space') || this._justPressed('Enter') || this._justPressed('Escape'));
        R3D.cam.x = Math.sin(this.introT * 0.65) * 1.1;
        R3D.cam.z = 29.6 - Math.min(1, this.introT / 3.8) * 2.4;
        R3D.cam.fovScale = 0.97 + Math.min(1, this.introT / 3.8) * 0.08;
        if (!skipIntro && this.introT > 0.45 && this.introT < 4.25) {
          // CAMINATA HUMANA TRANQUILA (~2.2 m/s) POR CURVA BÉZIER SUAVE DESDE LAS PUERTAS DEL MEDIO!
          const u = Math.min(1, (this.introT - 0.45) / 3.75);
          const s = u * u * (3 - 2 * u);
          const omt = 1 - s;
          const prevPx = this.player.x, prevPz = this.player.z;
          const prevTx = this.tongas.x, prevTz = this.tongas.z;
          // Curva natural sin quiebres bruscos: puerta lateral (-HW-0.8, 2.0) -> arco suave (-1.2, 4.4) -> centro (0, 9.6)
          const p0x = -C.HW - 0.8, p0z = 2.0, p1x = -1.2, p1z = 4.4, p2x = 0.0, p2z = 9.6;
          this.player.x = omt * omt * p0x + 2 * omt * s * p1x + s * s * p2x;
          this.player.z = omt * omt * p0z + 2 * omt * s * p1z + s * s * p2z;
          this.tongas.x = -this.player.x;
          this.tongas.z = -this.player.z;
          const invDt = 1 / Math.max(0.01, rawDt);
          const stillW = u < 0.95;
          this.player.vx = stillW ? (this.player.x - prevPx) * invDt : 0;
          this.player.vz = stillW ? (this.player.z - prevPz) * invDt : 0;
          this.player.moving = stillW; this.player.pose = stillW ? 'WALK' : 'IDLE';
          this.tongas.vx = stillW ? (this.tongas.x - prevTx) * invDt : 0;
          this.tongas.vz = stillW ? (this.tongas.z - prevTz) * invDt : 0;
          this.tongas.moving = stillW; this.tongas.pose = stillW ? 'WALK' : 'IDLE';
        } else if (skipIntro || this.introT >= 4.25) {
          this.player.moving = false; this.player.vx = 0; this.player.vz = 0; this.player.pose = 'IDLE'; this.player.x = 0; this.player.z = 9.6;
          this.tongas.moving = false; this.tongas.vx = 0; this.tongas.vz = 0; this.tongas.pose = 'IDLE'; this.tongas.x = 0; this.tongas.z = -9.6;
        }
        if (skipIntro || this.introT >= 4.65) {
          R3D.cam.x = 0; R3D.cam.z = 27.2; R3D.cam.fovScale = 1.05;
          this._startDialogue();
        }
        return;
      }

      if (this.hitstop > 0) { this.hitstop -= rawDt; return; }
      if (this.ball && this.ball.clingT > 0) { this.ball.clingT = Math.max(0, this.ball.clingT - rawDt); return; }

      const dt = this.slowMo > 0 ? rawDt * 0.30 : rawDt;
      if (this.slowMo > 0) this.slowMo = Math.max(0, this.slowMo - rawDt);

      const ballBehindPull = (this.ball && !this.ball.held && this.ball.z > 14.5) ? Math.min(2.6, (this.ball.z - 14.5) * 0.65) : 0;
      const wantCamX = this.player.x * 0.78 + (this.ball ? this.ball.x * 0.10 : 0);
      const wantCamZ = 22.8 + Math.max(0, (this.player.z - 9.0) * 0.78) + ballBehindPull;
      const wantCamY = 7.4 - Math.max(0, (14.8 - this.player.z) * 0.15);
      const lobTilt = (this.ball && !this.ball.held && this.ball.y > 4.4) ? Math.min(0.075, (this.ball.y - 4.4) * 0.016) : 0;
      const wantRoll = Math.max(-0.030, Math.min(0.030, -(this.player.vx || 0) * 0.0024));

      R3D.cam.x += (wantCamX - R3D.cam.x) * Math.min(1, rawDt * 5.8);
      R3D.cam.z += (wantCamZ - R3D.cam.z) * Math.min(1, rawDt * 4.6);
      R3D.cam.y += (wantCamY - R3D.cam.y) * Math.min(1, rawDt * 4.6);
      R3D.cam.pitch += ((0.345 - lobTilt) - R3D.cam.pitch) * Math.min(1, rawDt * 4.2);
      R3D.cam.roll += (wantRoll - R3D.cam.roll) * Math.min(1, rawDt * 5.8);
      R3D.cam.fovScale += ((this.player.charge > 0.25 ? 1.09 : (this.state === 'SERVE' ? 1.07 : 1.05)) - R3D.cam.fovScale) * Math.min(1, rawDt * 4.0);

      if (this.state === 'POINT') {
        this.freezeT -= rawDt;
        // CONCIENCIA HUMANA ENTRE PUNTOS: en vez de quedar congelados y teletransportarse, caminan erguidos y tranquilos hacia su próximo lado de saque!
        const nextSide = ((this.pScore + this.bScore) % 2 === 0) ? 1 : -1;
        const walkEntTo = (ent, tx, tz) => {
          if (!ent) return;
          if (ent.swing > 0) ent.swing = Math.max(0, ent.swing - rawDt * 4);
          if (ent.jumpY > 0) ent.jumpY = Math.max(0, ent.jumpY - rawDt * 4);
          ent.charge = 0; ent.diveT = 0; ent.recoverT = 0;
          // Si está en un festejo importante, respeta los primeros 0.55s y después camina tranquilo!
          if ((ent._emoteT || 0) > 0.60) { ent.vx = 0; ent.vz = 0; ent.moving = false; ent.pose = 'IDLE'; return; }
          const dx = tx - ent.x, dz = tz - ent.z, d = Math.hypot(dx, dz);
          if (d > 0.32) {
            const spdW = Math.min(3.4, d * 2.2);
            ent.vx = (dx / d) * spdW; ent.vz = (dz / d) * spdW;
            ent.x += ent.vx * rawDt; ent.z += ent.vz * rawDt;
            ent.moving = true; ent.pose = 'WALK';
          } else {
            ent.vx = 0; ent.vz = 0; ent.moving = false; ent.pose = 'IDLE';
          }
        };
        const pNextX = nextSide * (this.server === 'PLAYER' ? 4.0 : 4.2);
        const pNextZ = this.server === 'PLAYER' ? 13.8 : 14.4;
        const tNextX = -nextSide * (this.server === 'BOSS' ? 3.8 : 4.4);
        const tNextZ = this.server === 'BOSS' ? -14.4 : -14.2;
        walkEntTo(this.player, pNextX, pNextZ);
        walkEntTo(this.tongas, tNextX, tNextZ);

        if (this.freezeT <= 0) {
          if (this._checkMatchEnd()) return;
          this._resetBall(this.server); this._checkPhaseTransitions();
          this.state = 'SERVE'; this.freezeT = this.server === 'BOSS' ? 0.95 : 0.15;
        }
        return;
      }

      this.matchTime += rawDt;
      this.player.lookBall = this.ball; this.tongas.lookBall = this.ball;
      this._updatePlayer(dt);
      this._updateTongas(dt);

      if (this.state === 'SERVE') {
        this.freezeT -= rawDt;
        if (this.server === 'PLAYER') {
          this.tongas.preServeAnim = null; this.tongas.serveTossActive = false;
          const hitNow = this._justPressed('Space') || this._justPressed('MouseLeft') || this._justPressed('KeyJ');
          const ix = ((this.keys['KeyD'] || this.keys['ArrowRight']) ? 1 : 0) - ((this.keys['KeyA'] || this.keys['ArrowLeft']) ? 1 : 0);
          if (this._justPressed('Digit1') || this._justPressed('KeyQ')) this.serveLane = -1;
          else if (this._justPressed('Digit2')) this.serveLane = 0;
          else if (this._justPressed('Digit3') || this._justPressed('KeyE')) this.serveLane = 1;
          const arch = this.player.arch;

          if (this.serveStep === 'READY') {
            this.preServeT += dt;
            const style = PRESERVE_BY_HERO[this.player.id] || 'bounce';
            this.player.preServeAnim = style; this.player.serveTossActive = false;
            this.player.pose = this.player.moving ? 'WALK' : 'PRE_SERVE';
            this._updatePreServeBall(this.player, 'back', true, style, dt);

            if (this.freezeT <= 0 && hitNow) {
              this.player.preServeAnim = null; this.player.serveTossActive = true; this.player.pose = 'PREP';
              this.serveStep = 'TOSS'; this.franTossT = 0; this.serveDropBounced = false; this.serveStrikeQueued = false;
              const anc = R3D.prepareCharacterRig(this.player, 'back', true, this.time);
              if (anc && anc.lHand) { this.ball.x = anc.lHand.x; this.ball.z = anc.lHand.z; this.ball.y = Math.max(1.05, anc.lHand.y + (this.player.id === 'fran' ? 0.42 : 0)); }
              else { this.ball.x = this.player.x - 0.3; this.ball.z = this.player.z - 0.45; this.ball.y = 1.15; }
              this.ball.vy = this.player.id === 'fran' ? 0 : -1.4;
              window.sfx.dash();
            }
          } else {
            if (ix !== 0) this.serveLane = ix;
            if (hitNow && !this.serveDropBounced && this.player.id !== 'fran') this.serveStrikeQueued = true;

            this.player.preServeAnim = null; this.player.serveTossActive = true; this.player.pose = 'PREP';
            const anc = R3D.prepareCharacterRig(this.player, 'back', true, this.time);
            if (anc && anc.lHand) { this.ball.x = anc.lHand.x; this.ball.z = anc.lHand.z; }

            if (this.player.id === 'fran') {
              this.franTossT += dt;
              const pulseNorm = 0.5 - 0.5 * Math.cos(this.franTossT * 3.6);
              this.ball.y = (anc ? anc.lHand.y : 1.4) + 0.45 + Math.sin(this.franTossT * 3.6) * 0.14;
              if (hitNow && this.franTossT > 0.12) this._servePlayer(pulseNorm);
            } else {
              this.ball.vy -= (BASE_G * arch.dropG) * dt;
              this.ball.y += this.ball.vy * dt;
              if (this.ball.y <= 0.06 && !this.serveDropBounced) {
                this.ball.y = 0.06; this.ball.vy = 5.0; this.serveDropBounced = true;
                window.sfx.floor(0.65); this._burst3D(this.ball.x, 0.06, this.ball.z, '#e2c799', 5, 2.2);
              }
              const maxH = (5.0 * 5.0) / (2 * BASE_G * arch.dropG);
              const norm = this.serveDropBounced ? Math.max(0, Math.min(1, this.ball.y / Math.max(1.0, maxH * 0.92))) : 0.12;
              if (this.serveDropBounced && this.ball.y > 0.28 && (hitNow || this.serveStrikeQueued)) {
                this.serveStrikeQueued = false; this._servePlayer(norm);
              } else if (this.serveDropBounced && this.ball.y <= 0.08 && this.ball.vy < 0) {
                this.serveStep = 'READY'; this.player.serveTossActive = false; this.serveDropBounced = false; this.serveStrikeQueued = false;
                this.ball.y = 1.15; this.ball.vy = 0;
              }
            }
          }
        } else {
          this.player.preServeAnim = null; this.player.serveTossActive = false;
          if (this.freezeT > 0.36) {
            this.tongas.preServeAnim = 'bounce'; this.tongas.serveTossActive = false; this.tongas.pose = 'PRE_SERVE';
            this._updatePreServeBall(this.tongas, 'front', false, 'bounce', dt);
          } else {
            this.tongas.preServeAnim = null; this.tongas.serveTossActive = true; this.tongas.pose = 'PREP';
            const anc = R3D.prepareCharacterRig(this.tongas, 'front', false, this.time);
            if (anc && anc.lHand) { this.ball.x = anc.lHand.x; this.ball.z = anc.lHand.z; }
            this.ball.y = 0.25 + (0.36 - Math.max(0, this.freezeT)) * 2.6;
          }
          if (this.freezeT <= 0) this._serveTongas();
        }
        return;
      }

      this.player.preServeAnim = null; this.player.serveTossActive = false;
      this.tongas.preServeAnim = null; this.tongas.serveTossActive = false;
      this._updateHazards(dt); this._updateDecoys(dt); this._updateBall(dt);
      if (this._ultiPointWindow > 0) this._ultiPointWindow = Math.max(0, this._ultiPointWindow - rawDt);
      if (this.state === 'PLAY' && this.ball && this.player && this.tongas) {
        this.replayBuf.push({
          bx: this.ball.x, by: this.ball.y, bz: this.ball.z, bcol: this.ball.color, belem: this.ball.element, bsq: this.ball.squashT || 0,
          px: this.player.x, pz: this.player.z, pjy: this.player.jumpY || 0, ppose: this.player.pose,
          pswing: this.player.swing, phitPose: this.player.hitPose, pss: this.player.swingSide,
          pcf: this.player.contactFlash || 0, pcw: this.player.contactWorld ? { ...this.player.contactWorld } : null,
          tx: this.tongas.x, tz: this.tongas.z, tjy: this.tongas.jumpY || 0, tpose: this.tongas.pose,
          tswing: this.tongas.swing, thitPose: this.tongas.hitPose, tss: this.tongas.swingSide,
          tcf: this.tongas.contactFlash || 0, tcw: this.tongas.contactWorld ? { ...this.tongas.contactWorld } : null
        });
        if (this.replayBuf.length > 160) this.replayBuf.shift();
      }
    }


    _updateUltiCinematic(rawDt) {
      const uc = this.ultiCine, p = this.player, t = this.tongas, b = this.ball;
      uc.t += rawDt;

      // PASO 1: COREOGRAFÍA Y CÁMARA ÚNICA POR PERSONAJE (ESCALA SOL PERDIDO!)
      if (uc.step === 'WINDUP') {
        p.pose = 'PREP'; p.charge = 1.0;
        const sideS = p.swingSide || 1;
        const durMap = { cesar: 0.76, fran: 0.90, brock: 0.86, randy: 0.70, poke: 1.04 };
        const dur = durMap[uc.heroId] || 0.75;
        const u = Math.min(1, uc.t / dur);
        this.ultiAtmo = { t: 1.4, kind: uc.heroId };

        // CÁMARAS CINEMATOGRÁFICAS LOOKAT REALES POR PERSONAJE (MATEMÁTICAMENTE CLAVADAS AL PERSONAJE -> JAMÁS SE VAN DE CUADRO!)
        const camInward = p.x >= 0 ? -1 : 1; // La cámara siempre gira hacia adentro de la cancha (nunca choca con la pared!)
        if (uc.heroId === 'cesar') {
          // 🥊 CÉSAR: contrapicado marcial bien bajo mirando hacia arriba a su guardia mientras levitan cascotes!
          R3D.cam.lookAt(p.x + camInward * (2.6 - u * 0.6), 1.25, p.z + 5.2 - u * 0.7, p.x, 1.35, p.z, 1.26 + u * 0.12, rawDt, 12);
        } else if (uc.heroId === 'fran') {
          // 🔮 FRAN: barrido orbital suave rodeándolo mientras levita y la bola gira entre dos portales!
          const orbA = -0.55 + u * 1.10;
          R3D.cam.lookAt(p.x + Math.sin(orbA) * 4.8 * camInward, 2.0 + p.jumpY * 0.5, p.z + Math.cos(orbA) * 5.2, p.x, 1.55 + p.jumpY * 0.6, p.z, 1.24, rawDt, 11);
        } else if (uc.heroId === 'brock') {
          // 🌊 BROCK: plano lateral bajo siguiendo los 3 golpes de ritmo y el agua brotando bajo sus pies!
          R3D.cam.lookAt(p.x + camInward * 3.8, 1.65, p.z + 4.8 - u * 0.5, p.x, 1.25, p.z, 1.26, rawDt, 12);
        } else if (uc.heroId === 'randy') {
          // 🍃 RANDY: cámara ágil girando a favor de su remolino esmeralda de hojas!
          const rAng = (u - 0.5) * 0.95 * camInward;
          R3D.cam.lookAt(p.x + Math.sin(rAng) * 4.4, 1.90, p.z + 4.9, p.x, 1.30 + p.jumpY * 0.4, p.z, 1.30, rawDt, 14);
        } else {
          // 💎 POKÉ: contrapicado épico desde abajo mirando hacia el cielo estrellado y el Corazón Prismático!
          R3D.cam.lookAt(p.x + camInward * 2.2, 1.25, p.z + 5.8, p.x, 2.25 + p.jumpY * 0.55, p.z - 0.3, 1.22, rawDt, 11);
        }

        if (uc.heroId === 'cesar') {
          p._ultiPose = 'cesar_stance'; p.jumpY = 0;
          b.x = p.x + sideS * 0.56; b.y = 1.05; b.z = p.z - 0.62;
          if (!uc.stompDone && uc.t > 0.14) {
            uc.stompDone = true;
            this._addFloorCrack(p.x, p.z, 1.65, '#ffffff');
            this.epicVfx.push({ type: 'cesarPressure', x: p.x, z: p.z, outward: false, life: 0.72, maxLife: 0.72 });
            window.sfx.floorCrack(); this._shake(18, 0.30);
            this._burst3D(p.x, 0.14, p.z, '#f8fafc', 30, 7.2);
          }
          if (!uc.stomp2Done && uc.t > 0.44) {
            uc.stomp2Done = true;
            this.impactRings.push({ x: p.x, y: 0.12, z: p.z, color: '#ef4444', life: 0.42, maxLife: 0.42, big: true });
            this._shake(14, 0.20);
          }
        } else if (uc.heroId === 'fran') {
          p._ultiPose = 'fran_astral'; p.isLevitating = true;
          p.jumpY = 0.52 + Math.sin(uc.t * 7) * 0.08;
          const orbA = uc.t * 9.8;
          b.x = p.x + Math.cos(orbA) * 0.95;
          b.y = 1.38 + p.jumpY + Math.sin(orbA * 2) * 0.16;
          b.z = p.z + Math.sin(orbA) * 0.72;
          if (!uc.portalPre && uc.t > 0.18) {
            uc.portalPre = true;
            this.epicVfx.push(
              { type: 'portal', x: p.x - 1.35, y: 1.85, z: p.z - 0.5, r: 1.05, seed: 1.2, life: 0.88, maxLife: 0.88 },
              { type: 'portal', x: p.x + 1.35, y: 1.85, z: p.z - 0.5, r: 1.05, seed: 3.4, life: 0.88, maxLife: 0.88 }
            );
            window.sfx.teleport();
          }
        } else if (uc.heroId === 'brock') {
          p._ultiPose = 'brock_drum'; p.jumpY = 0;
          b.x = p.x + sideS * 0.55; b.y = 1.28 + Math.abs(Math.sin(uc.t * 14)) * 0.14; b.z = p.z - 0.55;
          const beatIdx = uc.t > 0.58 ? 3 : (uc.t > 0.36 ? 2 : (uc.t > 0.14 ? 1 : 0));
          if (beatIdx > (uc.brockBeats || 0)) {
            uc.brockBeats = beatIdx;
            this.epicVfx.push({ type: 'brockBeatRing', x: p.x, z: p.z, life: 0.58, maxLife: 0.58 });
            this._burst3D(p.x, 0.18, p.z, '#00e5ff', 16 + beatIdx * 5, 5.8 + beatIdx);
            window.sfx.waterSplash(); this._shake(6 + beatIdx * 3, 0.14);
          }
        } else if (uc.heroId === 'randy') {
          // Giro rápido con estelas verdes y remolino de hojas (mantenido intacto con cámara estable!)
          p._ultiPose = 'randy_spin';
          p.jumpY = Math.sin(u * Math.PI) * 0.42;
          b.x = p.x + sideS * 0.62; b.y = 1.25 + p.jumpY; b.z = p.z - 0.52;
          if (!uc.vortexDone && uc.t > 0.10) {
            uc.vortexDone = true;
            this.epicVfx.push({ type: 'randyVortex', x: p.x, z: p.z, life: 0.90, maxLife: 0.90 });
            window.sfx.leafBurst();
          }
          if (Math.random() < rawDt * 24) {
            this.afterimages.push({ x: p.x + (Math.random() - 0.5) * 0.7, z: p.z + (Math.random() - 0.5) * 0.4, life: 0.34, maxLife: 0.34, color: '#2ed573' });
          }
        } else {
          p._ultiPose = 'poke_star';
          p.jumpY = Math.sin(u * Math.PI * 0.65) * 1.48;
          b.x = p.x + sideS * 0.55; b.y = 1.75 + p.jumpY; b.z = p.z - 0.50;
          if (!uc.haloDone && uc.t > 0.14) {
            uc.haloDone = true;
            this.epicVfx.push({ type: 'pokeHalo', x: p.x, y: 2.15, z: p.z - 0.2, life: 1.35, maxLife: 1.35 });
            window.sfx.fairyChime();
          }
        }

        if (Math.random() < rawDt * 24) {
          this._burst3D(p.x, 0.9 + p.jumpY, p.z, p.id === 'cesar' ? '#ffffff' : p.arch.elemCol, 3, 5.4);
        }
        if (uc.t >= dur) {
          uc.step = 'STRIKE'; uc.t = 0;
          p._ultiPose = null; p.isLevitating = false;
          b.x = p.x + sideS * 0.58; b.y = Math.max(1.05, 1.25 + p.jumpY * 0.7); b.z = p.z - 0.55;
          p.swing = 1.0; p.hitPose = (uc.heroId === 'cesar' || uc.heroId === 'brock') ? 'HIT_MID' : 'AERIAL_SMASH';
          p.contactFlash = 0.28;
          p.contactWorld = { x: b.x, y: b.y, z: b.z };
          window.sfx.hit(true, this.rally + 4, 'smash');
          window.sfx.floorCrack();
          this.ultiTint = { t: 0.65, col: p.id === 'cesar' ? '#ffffff' : p.arch.elemCol };
          this.ultiAtmo = { t: 1.65, kind: uc.heroId };
          this._shake(24, 0.44);
          if (uc.heroId !== 'cesar') this._addFloorCrack(p.x, p.z, 1.45, p.arch.elemCol);
          this.impactRings.push({ x: b.x, y: b.y, z: b.z, color: p.id === 'cesar' ? '#ffffff' : p.arch.elemCol, life: 0.58, maxLife: 0.58, big: true });
          this._burst3D(b.x, b.y, b.z, p.id === 'cesar' ? '#ffffff' : p.arch.elemCol, 36, 9.6);

          if (uc.heroId === 'cesar') {
            this.epicVfx.push(
              { type: 'cone', x: p.x, y: 1.25, z: p.z - 0.8, life: 1.18, maxLife: 1.18 },
              { type: 'cesarPressure', x: p.x, z: p.z, outward: true, life: 0.78, maxLife: 0.78 }
            );
            
            this._burst3D(b.x, b.y, b.z, '#ffffff', 42, 11.2);
          } else if (uc.heroId === 'brock') {
            this.epicVfx.push(
              { type: 'wave', x: p.x * 0.25, z: p.z - 1.4, vz: -16.2, life: 2.2, maxLife: 2.2 },
              { type: 'brockBeatRing', x: p.x, z: p.z - 1.2, life: 0.72, maxLife: 0.72 }
            );
            window.sfx.waterSplash();
          } else if (uc.heroId === 'randy') {
            this.epicVfx.push({ type: 'tornado', x: p.x * 0.55, z: p.z - 1.8, vz: -19.2, life: 1.55, maxLife: 1.55 });
            this._burst3D(p.x, 1.2, p.z, '#2ed573', 44, 9.8);
          } else if (uc.heroId === 'poke') {
            this.epicVfx.push(
              { type: 'starPop', x: p.x, y: 1.55 + p.jumpY * 0.5, z: p.z - 1.0, col: '#ff77cc', life: 0.85, maxLife: 0.85 },
              { type: 'starPop', x: p.x - 1.6, y: 2.0, z: p.z - 2.2, col: '#ffea00', life: 0.82, maxLife: 0.82 },
              { type: 'starPop', x: p.x + 1.6, y: 2.0, z: p.z - 2.2, col: '#ff77cc', life: 0.82, maxLife: 0.82 }
            );
            this._burst3D(p.x, 1.4, p.z, '#ff77cc', 40, 9.2);
          }

          this._launchBallistic(uc.tx, uc.tz, uc.flightT, uc.spinX, 0.36, uc.shotType);
          this.rally++; this.maxRally = Math.max(this.maxRally, this.rally);
          if (this.aiMemory) {
            const mem = this.aiMemory;
            mem.shotSides.push(Math.sign(uc.tx || 0));
            if (mem.shotSides.length > 8) mem.shotSides.shift();
            mem.avgPlayerZ = mem.avgPlayerZ * 0.78 + p.z * 0.22;
            mem.powerCount++;
            mem.pressure = Math.min(1, mem.pressure + 0.12);
          }
          if (this.phase < 3) {
            this.tongas.guard = Math.max(0, this.tongas.guard - 46);
            this.tongas.hesitateT = Math.max(this.tongas.hesitateT, 0.24); // ¡A Tongas le cuesta leer y arrancar contra tu Ulti!
          } else {
            this.tongas.hesitateT = Math.max(this.tongas.hesitateT, 0.14);
          }
        }
        return;
      }

      // PASO 2: MICRO-CONGELAMIENTO DE IMPACTO (0.16s) -> SALIDA A VELOCIDAD REAL!
      if (uc.step === 'STRIKE') {
        if (this._ultiPointWindow <= 0) this.replayBuf = [];
        this._ultiPointWindow = 5.5;
        this.replayBuf.push({
          bx: b.x, by: b.y, bz: b.z, bcol: b.color, belem: b.element, bsq: b.squashT || 0,
          px: p.x, pz: p.z, pjy: p.jumpY || 0, ppose: p.pose, pswing: p.swing, phitPose: p.hitPose, pss: p.swingSide,
          pcf: p.contactFlash || 0, pcw: p.contactWorld ? { ...p.contactWorld } : null,
          tx: t.x, tz: t.z, tjy: t.jumpY || 0, tpose: t.pose, tswing: t.swing, thitPose: t.hitPose, tss: t.swingSide,
          tcf: t.contactFlash || 0, tcw: t.contactWorld ? { ...t.contactWorld } : null
        });
        p.swing = Math.max(0.3, p.swing - rawDt * 1.4);
        p.jumpY = Math.max(0, p.jumpY - rawDt * 1.1);
        if (uc.t >= 0.16) {
          uc.step = (uc.heroId === 'fran') ? 'FRAN_BLINK_SHOW' : 'RETURN_CAM';
          uc.t = 0; uc.hopT = 0.04;
          R3D.cam.cinematicMode = false;
          R3D.cam.yaw = 0;
          R3D.cam.roll = 0;
          R3D.cam.x = p.x * 0.35;
          R3D.cam.y = 7.6;
          R3D.cam.z = 27.4;
          R3D.cam.pitch = 0.35;
          R3D.cam.fovScale = 1.05;
          if (uc.heroId === 'fran') {
            b.x = 0; b.y = 1.65; b.z = -3.0; b.vx = 0; b.vy = 0; b.vz = 0; b.trail = [];
          }
        }
        return;
      }

      // PASO 3 ESPECIAL DE FRAN: 7 TELEPORTS VISIBLES POR TODA LA CANCHA RIVAL (~1.6 SEGUNDOS!)
      if (uc.step === 'FRAN_BLINK_SHOW') {
        uc.hopT -= rawDt;
        // Tongas intenta seguir los portales volviéndose loco!
        t.x += (b.x - t.x) * Math.min(1, rawDt * 4.2);
        if (uc.hopT <= 0) {
          if (uc.hopsLeft > 0) {
            const hopIdx = 7 - uc.hopsLeft;
            uc.hopsLeft--;
            uc.hopT = 0.21; // 0.21s entre cada portal -> 1.5s de puro espectáculo visible!
            const oldX = b.x, oldY = b.y, oldZ = b.z;
            const side = (hopIdx % 2 === 0) ? -1 : 1;
            const nx = Math.max(-C.HW + 1.4, Math.min(C.HW - 1.4, side * (2.6 + (hopIdx % 3) * 2.2)));
            const nz = -2.6 - (hopIdx * 1.45);
            const ny = 1.15 + (hopIdx % 3) * 0.48;
            b.x = nx; b.y = ny; b.z = nz; b.trail = [];
            this.epicVfx.push(
              { type: 'portal', x: oldX, y: oldY, z: oldZ, r: 1.25, col: '#c084fc', seed: hopIdx * 1.9, life: 1.15, maxLife: 1.15 },
              { type: 'portal', x: b.x,  y: b.y,  z: b.z,  r: 1.40, col: '#00f3ff', seed: hopIdx * 3.1, life: 1.25, maxLife: 1.25 },
              { type: 'warpRipple', x: b.x, y: b.y, z: b.z, life: 0.72, maxLife: 0.72 }
            );
            this._burst3D(oldX, oldY, oldZ, '#c084fc', 14, 6.0);
            this._burst3D(b.x, b.y, b.z, '#00f3ff', 18, 6.8);
            window.sfx.teleport();
            this._shake(8, 0.12);
            this.replayBuf.push({
              bx: b.x, by: b.y, bz: b.z, bcol: b.color, belem: b.element,
              px: p.x, pz: p.z, ppose: p.pose, pswing: p.swing,
              tx: t.x, tz: t.z, tpose: t.pose, tswing: t.swing
            });
          } else {
            // 7mo portal completado -> ¡SOLTAR LA PELOTA DISPARADA A LA ESQUINA LIBRE!
            const openS = t.x >= 0 ? -1 : 1;
            this._launchBallistic(openS * (C.HW - 1.2), -15.2, 0.56, 0, 0.26, 'topspin');
            t.hesitateT = Math.max(t.hesitateT, 0.28);
            b.blinkDone = true;
            this.epicVfx.push({ type: 'portal', x: b.x, y: b.y, z: b.z, r: 1.65, col: '#00f3ff', seed: 9, life: 1.0, maxLife: 1.0 });
            window.sfx.hit(true, this.rally, 'smash');
            this._shake(14, 0.24);
            this.ultiCine.active = false;
            this.slowMo = 0.55;
            this.state = 'PLAY';
          }
        }
        return;
      }

      // PASO 3 GENERAL: DEVOLVER CONTROL CON SLOW-MO PROFUNDO PARA VER EL IMPACTO EN EL PISO
      if (uc.step === 'RETURN_CAM') {
        this.ultiCine.active = false;
        // César vuela a VELOCIDAD BRUTAL REAL (sin cámara lenta que lo arruine); el resto tiene un toque sutil
        this.slowMo = (uc.heroId === 'cesar') ? 0 : (uc.heroId === 'poke' ? 0.55 : 0.30);
        this.state = 'PLAY';
      }
    }

    _updateFinaleCinematic(rawDt) {
      const c = this.finaleCine, b = this.ball, t = this.tongas;
      c.t += rawDt;
      if (c.whiteFlash > 0) c.whiteFlash = Math.max(0, c.whiteFlash - rawDt * 2.2);

      if (c.step === 'FLIGHT') {
        b.trail.push({ x: b.x, y: b.y, z: b.z }); if (b.trail.length > 18) b.trail.shift();
        b.x += b.vx * rawDt * 0.62; b.z += b.vz * rawDt * 0.62; b.y = Math.max(1.2, b.y + (1.45 - b.y) * rawDt * 4);
        t.x += (b.x - t.x) * Math.min(1, rawDt * 7.5);
        t.z = Math.max(-13.5, Math.min(-7.5, t.z + (-10.0 - t.z) * rawDt * 3));
        t.jumpY = Math.min(1.1, c.t * 2.4); t.diveT = 0.2; t.diveDir = Math.sign(b.x - t.x) || 1;
        R3D.cam.x += (t.x * 0.5 - R3D.cam.x) * rawDt * 4; R3D.cam.fovScale += (1.22 - R3D.cam.fovScale) * rawDt * 3;
        if (b.z <= t.z + 0.9 || c.t > 0.72) {
          c.step = 'CHEST_IMPACT'; c.t = 0; c.startX = t.x; c.startZ = t.z;
          t.pose = 'CHEST_BLAST'; t.diveT = 0; c.whiteFlash = 0.85;
          window.sfx.guardBreak(); window.sfx.floorCrack(); this._shake(24, 0.55);
          this._burst3D(t.x, 1.4, t.z, '#ffea00', 28, 9); this._burst3D(t.x, 1.4, t.z, '#ffffff', 16, 7);
          this._toast('💥 ¡¡IMPACTO DIRECTO EN EL PECHO!!', '#ffea00', t.x, 3.2, t.z);
        }
      } else if (c.step === 'CHEST_IMPACT') {
        const p = Math.min(1, c.t / 0.62), ease = 1 - Math.pow(1 - p, 2);
        t.z = c.startZ + (-C.WALL_Z + 0.8 - c.startZ) * ease;
        t.jumpY = 0.9 + Math.sin(p * Math.PI) * 1.1;
        b.x = t.x; b.z = t.z + 0.45; b.y = 1.2 + t.jumpY;
        if (Math.random() < 0.7) this._burst3D(t.x, b.y, t.z, '#ffea00', 2, 5);
        if (p >= 1) {
          c.step = 'SHATTER_BLACK'; c.t = 0; c.whiteFlash = 1.0;
          window.sfx.glassShatter(); window.sfx.crowdCheer(true); this._shake(28, 0.60);
          this._addGlassCrack(t.x, 2.0, -C.WALL_Z, 'back', true);
          this._burst3D(t.x, 1.8, -C.WALL_Z, '#e0f7ff', 42, 11); this._burst3D(t.x, 1.8, -C.WALL_Z, '#ffea00', 22, 8);
          this.pScore = Math.max(WIN_SCORE, this.bScore + 2);
        }
      } else {
        if (c.t > 0.42) c.blackCut = Math.min(1, (c.t - 0.42) / 0.45);
        if (c.t >= 1.12) { c.blackCut = 1.0; this._startFinaleDialogue(); }
      }
    }

    _updatePreServeBall(ent, view, isHero, style, dt) {
      const b = this.ball;
      if (style === 'franRoutine') {
        const t = this.preServeT;
        if (t < 0.55) { ent.franPreStage = 'catch'; ent.preServeNorm = 1 - t / 0.55; }
        else if (t < 1.15) {
          ent.franPreStage = 'bounce'; const u = (t - 0.55) / 0.60;
          ent.preServeNorm = Math.abs(Math.cos(u * Math.PI));
          if (u >= 0.45 && this._lastTapStep !== 99) { this._lastTapStep = 99; window.sfx.floor(0.55); }
        } else if (t < 1.65) {
          ent.franPreStage = 'lift'; ent.preServeNorm = (t - 1.15) / 0.50;
          if (this._lastTapStep !== 100) { this._lastTapStep = 100; window.sfx.preServeTap(1.45); }
        } else { ent.franPreStage = 'hover'; ent.preServeNorm = 0.5 + 0.5 * Math.sin((t - 1.65) * 4.0); }
        const anc = R3D.prepareCharacterRig(ent, view, isHero, this.time);
        const lh = anc ? anc.lHand : { x: ent.x - 0.4, y: 1.2, z: ent.z - 0.4 };
        b.x = lh.x + (ent.franPreStage === 'hover' ? Math.cos(this.time * 4) * 0.06 : 0); b.z = lh.z;
        if (ent.franPreStage === 'catch') b.y = lh.y + 0.06 + (1 - t / 0.55) * 0.45;
        else if (ent.franPreStage === 'bounce') b.y = 0.08 + ent.preServeNorm * Math.max(0.5, lh.y - 0.1);
        else if (ent.franPreStage === 'lift') b.y = lh.y + 0.08 + ent.preServeNorm * 0.44;
        else b.y = lh.y + 0.46 + Math.sin((t - 1.65) * 4.0) * 0.11;
      } else if (style === 'bounce') {
        const ph = this.time * 5.2, s = Math.abs(Math.sin(ph)); ent.preServeNorm = s;
        const anc = R3D.prepareCharacterRig(ent, view, isHero, this.time);
        const lh = anc ? anc.lHand : { x: ent.x - 0.4, y: 1.05, z: ent.z - 0.4 };
        b.x = lh.x; b.z = lh.z; b.y = 0.08 + s * Math.max(0.45, lh.y - 0.14);
        const step = Math.floor(ph / Math.PI);
        if (step !== this._lastTapStep && s < 0.14) { this._lastTapStep = step; window.sfx.floor(0.45); }
      } else if (style === 'juggle' || style === 'drum') {
        const freq = style === 'juggle' ? 4.8 : 7.6, ph = this.time * freq, s = Math.abs(Math.sin(ph)); ent.preServeNorm = s;
        const anc = R3D.prepareCharacterRig(ent, view, isHero, this.time);
        const pc = anc ? anc.padCenter : { x: ent.x + 0.5, y: 0.95, z: ent.z - 0.4 };
        b.x = pc.x; b.z = pc.z; b.y = pc.y + 0.09 + s * (style === 'juggle' ? 0.84 : 0.50);
        const step = Math.floor(ph / Math.PI);
        if (step !== this._lastTapStep && s < 0.15) { this._lastTapStep = step; window.sfx.preServeTap(style === 'juggle' ? 0.95 + (step % 3) * 0.14 : 1.32); }
      } else {
        const ph = this.time * 5.2, s = Math.abs(Math.sin(ph)); ent.preServeSpin += dt * 9.5; ent.preServeNorm = s;
        const anc = R3D.prepareCharacterRig(ent, view, isHero, this.time);
        const lh = anc ? anc.lHand : { x: ent.x - 0.4, y: 1.05, z: ent.z - 0.4 };
        b.x = lh.x; b.z = lh.z; b.y = lh.y + 0.08 + s * 0.40;
      }
    }

    _triggerHeroShift(ix, iz) {
      const p = this.player, b = this.ball;
      // ASISTENCIA INTELIGENTE DE PLANCHA: predice hacia dónde va la pelota para tirarse con ángulo humano real!
      let dx = ix, dz = iz, len = Math.hypot(dx, dz);
      const ballLive = !!(b && !b.held && b.lastHitter !== 'PLAYER' && b.z > -4.5);
      if (ballLive) {
        const predX = Math.max(-C.HW + 0.6, Math.min(C.HW - 0.6, b.x + (b.vx || 0) * 0.16));
        const predZ = Math.max(1.2, Math.min(C.WALL_Z - 0.6, b.z + (b.vz || 0) * 0.16));
        const bdx = predX - p.x, bdz = predZ - p.z, bl = Math.hypot(bdx, bdz) || 1;
        if (len < 0.1) {
          dx = bdx / bl; dz = bdz / bl;
        } else {
          dx /= len; dz /= len;
          const dot = dx * (bdx / bl) + dz * (bdz / bl);
          if (dot > 0.25) { dx = dx * 0.58 + (bdx / bl) * 0.42; dz = dz * 0.58 + (bdz / bl) * 0.42; const nl = Math.hypot(dx, dz) || 1; dx /= nl; dz /= nl; }
        }
      } else if (len > 0) {
        dx /= len; dz /= len;
      } else {
        dx = p.swingSide || 1; dz = 0;
      }

      if (p.id === 'fran') {
        if (p.stamina < 26) return;
        p.stamina -= 26; p.diveCd = 1.65; p.charge = 0;
        this.afterimages.push({ x: p.x, z: p.z, life: 0.40, maxLife: 0.40, color: '#c084fc' });
        this._burst3D(p.x, 1.0, p.z, '#c084fc', 12, 4.8);
        p.x = Math.max(-C.HW + 0.7, Math.min(C.HW - 0.7, p.x + dx * 3.6));
        p.z = Math.max(1.2, Math.min(C.WALL_Z - 0.7, p.z + dz * 3.2));
        this._burst3D(p.x, 1.0, p.z, '#00f3ff', 12, 4.8);
        window.sfx.teleport();
      } else if (p.id === 'brock') {
        if (p.stamina < 22) return;
        p.stamina -= 22; p.wallBlockT = 0.42; p.diveCd = 1.35; p.charge = 0;
        p.vx = dx * 11.2; p.vz = dz * 9.0; window.sfx.waterSplash();
        this.impactRings.push({ x: p.x, y: 1.0, z: p.z, color: '#00e5ff', life: 0.36, maxLife: 0.36 });
      } else if (p.id === 'randy') {
        if (p.stamina < 20) return;
        const nearWall = Math.abs(p.x) > C.HW - 2.6;
        if (nearWall && Math.abs(ix) < 0.1 && !ballLive) dx = -Math.sign(p.x);
        p.stamina -= 20; p.diveT = 0.24; p.diveHitWin = 0.34; p.diveStyle = 'leafDash'; p.diveCd = 1.05;
        p.diveVx = dx * (nearWall ? 22.0 : 19.8); p.diveVz = dz * 16.0; p.diveDir = dx >= 0 ? 1 : -1; p.charge = 0;
        this.afterimages.push({ x: p.x, z: p.z, life: 0.30, maxLife: 0.30, color: '#2ed573' });
        window.sfx.dash(); this._burst3D(p.x, 0.5, p.z, '#2ed573', 12, 5.2);
      } else if (p.id === 'cesar') {
        if (p.stamina < 24) return;
        p.stamina -= 24; p.diveT = 0.28; p.diveHitWin = 0.38; p.diveStyle = 'kneeSlide'; p.diveCd = 1.25;
        p.diveVx = dx * 17.8; p.diveVz = dz * 14.8; p.diveDir = dx >= 0 ? 1 : -1; p.charge = 0;
        window.sfx.squeak(); window.sfx.dash();
        this._burst3D(p.x, 0.10, p.z, '#f1f5f9', 14, 4.6);
        this.skidMarks.push({ x1: p.x, z1: p.z, x2: p.x + dx * 1.4, z2: p.z + dz * 1.2, life: 2.6, maxLife: 2.6 });
      } else {
        if (p.stamina < 22) return;
        p.stamina -= 22; p.diveT = 0.26; p.diveHitWin = 0.36; p.diveStyle = 'agileDive'; p.diveCd = 1.15;
        p.diveVx = dx * 18.6; p.diveVz = dz * 15.6; p.diveDir = dx >= 0 ? 1 : -1; p.charge = 0;
        window.sfx.dash();
        this._burst3D(p.x, 0.10, p.z, '#f1f5f9', 12, 4.5);
        this.skidMarks.push({ x1: p.x, z1: p.z, x2: p.x + dx * 1.3, z2: p.z + dz * 1.1, life: 2.4, maxLife: 2.4 });
      }
    }

    _updatePlayer(dt) {
      const p = this.player, arch = p.arch;
      if (p.swing > 0) p.swing = Math.max(0, p.swing - dt * 3.6);
      if (p.swingCd > 0) p.swingCd = Math.max(0, p.swingCd - dt);
      if (p.swingBuf > 0) p.swingBuf = Math.max(0, p.swingBuf - dt);
      if (p.diveCd > 0) p.diveCd = Math.max(0, p.diveCd - dt);
      if (p.wallBlockT > 0) p.wallBlockT = Math.max(0, p.wallBlockT - dt);
      if (p.netRushT > 0) p.netRushT = Math.max(0, p.netRushT - dt);
      if (p.slowT > 0) p.slowT = Math.max(0, p.slowT - dt);
      if (p.lastDirT > 0) p.lastDirT = Math.max(0, p.lastDirT - dt);

      const stamPct = p.stamina / p.maxStamina;
      p.breathPhase += dt * (stamPct < 0.35 ? 9.5 : (this.rally > 6 ? 6.5 : 3.2));
      if (stamPct < 0.35 && Math.random() < dt * 4.5) this._burst3D(p.x + (Math.random() - 0.5) * 0.4, 1.7, p.z, '#bae6fd', 1, 1.8);
      p.torsoTwist += ((p.swing > 0 ? -p.swingSide * p.swing * 0.95 : (p.charge > 0 ? p.swingSide * p.charge * 0.88 : 0)) - p.torsoTwist) * Math.min(1, dt * 16);

      if (p.levitateT > 0) {
        p.levitateT = Math.max(0, p.levitateT - dt); p.isLevitating = true;
        p.jumpY += (1.18 - p.jumpY) * Math.min(1, dt * 10);
        if (p.levitateT <= 0) { p.isLevitating = false; p.jumpVy = -1.5; }
      } else if (p.jumpY > 0 || p.jumpVy > 0) {
        p.jumpVy -= 18 * dt; p.jumpY = Math.max(0, p.jumpY + p.jumpVy * dt); if (p.jumpY === 0) p.jumpVy = 0;
      }

      const ix = ((this.keys['KeyD'] || this.keys['ArrowRight']) ? 1 : 0) - ((this.keys['KeyA'] || this.keys['ArrowLeft']) ? 1 : 0);
      const iz = ((this.keys['KeyS'] || this.keys['ArrowDown']) ? 1 : 0) - ((this.keys['KeyW'] || this.keys['ArrowUp']) ? 1 : 0);
      if (ix !== 0) { p.lastDirX = ix; p.lastDirT = 0.24; }

      const holdTop = !!(this.keys['Space'] || this.keys['MouseLeft'] || this.keys['KeyJ']);
      const holdSlice = !!this.keys['KeyC'], holdLob = !!this.keys['KeyQ'];
      const holdingAny = (this.state === 'PLAY' && p.recoverT <= 0 && p.diveT <= 0 && p.wallBlockT <= 0 && p.swingCd <= 0) && (holdTop || holdSlice || holdLob);
      const flowBonus = p.id === 'poke' ? (1 + Math.min(0.42, this.rally * 0.045)) : 1.0;

      if (holdingAny) {
        if (p.charge === 0) { p.aimX = ix !== 0 ? ix * 0.48 : 0; p.aimLocked = (ix !== 0); }
        p.chargeType = holdLob ? 'lob' : (holdSlice ? 'slice' : 'topspin');
        p.charge = Math.min(1, p.charge + dt * arch.chargeRate * flowBonus);
        if (ix !== 0) {
          if (Math.sign(p.aimX) !== ix && Math.abs(p.aimX) > 0.05) p.aimX = ix * 0.42;
          const steerSpd = Math.abs(p.aimX) >= 0.84 ? 0.55 : 2.65;
          const maxLimit = p.charge > 0.78 ? 1.12 : 0.96;
          p.aimX = Math.max(-maxLimit, Math.min(maxLimit, p.aimX + ix * dt * steerSpd)); p.aimLocked = true;
        }
      } else {
        const effDir = ix !== 0 ? ix : (p.lastDirT > 0 ? p.lastDirX : 0);
        p.aimX = effDir * 0.84; p.aimLocked = (effDir !== 0);
      }

      const isPlayerServing = (this.state === 'SERVE' && this.server === 'PLAYER');
      const moveLock = isPlayerServing ? (this.serveStep === 'TOSS' ? 0.0 : 0.85) : 1.0;

      if (this.state === 'PLAY' && p.recoverT <= 0 && p.diveT <= 0 && p.wallBlockT <= 0 && p.diveCd <= 0 &&
          (this._justPressed('ShiftLeft') || this._justPressed('ShiftRight'))) {
        this._triggerHeroShift(ix, iz);
      }

      if (p.diveHitWin > 0) p.diveHitWin = Math.max(0, p.diveHitWin - dt);
      if (p.diveT > 0) {
        p.diveT -= dt; p.vx = p.diveVx; p.vz = p.diveVz;
        if (Math.random() < dt * 26) this._burst3D(p.x, 0.08, p.z, p.diveStyle === 'leafDash' ? '#2ed573' : '#f1f5f9', 2, 2.4);
        if (p.diveT <= 0) { p.recoverT = p.diveStyle === 'leafDash' ? 0.07 : (p.diveStyle === 'agileDive' ? 0.18 : 0.24); p.vx *= 0.26; p.vz *= 0.26; }
      } else if (p.wallBlockT > 0) {
        p.vx *= Math.max(0, 1 - dt * 8); p.vz *= Math.max(0, 1 - dt * 8);
      } else if (p.recoverT > 0) {
        p.recoverT -= dt; p.vx *= Math.max(0, 1 - dt * 10); p.vz *= Math.max(0, 1 - dt * 10);
      } else if (p.lungeT > 0) {
        p.lungeT -= dt; p.vx = p.lungeVx; p.vz = p.lungeVz;
      } else {
        const len = Math.hypot(ix, iz) || 1;
        const slowFactor = p.slowT > 0 ? (p.id === 'brock' ? 0.80 : 0.50) : 1.0;
        const maxSpd = p.speed3d * (holdingAny ? 0.34 : 1.0) * (stamPct < 0.22 ? 0.84 : 1.0) * slowFactor * (p.netRushT > 0 ? 1.32 : 1.0) * moveLock;
        const wantVx = (ix !== 0 || iz !== 0) ? (ix / len) * maxSpd : 0;
        const wantVz = (p.netRushT > 0 && iz === 0 && !isPlayerServing) ? -maxSpd * 0.85 : ((ix !== 0 || iz !== 0) ? (iz / len) * maxSpd : 0);
        const curSpd = Math.hypot(p.vx, p.vz);
        if (!holdingAny && curSpd > 5.8 && (wantVx * p.vx + wantVz * p.vz) < -15) {
          window.sfx.squeak(); this._burst3D(p.x, 0.08, p.z, '#e2c799', 6, 2.8);
          this.skidMarks.push({ x1: p.x, z1: p.z, x2: p.x + p.vx * 0.10, z2: p.z + p.vz * 0.10, life: 2.4, maxLife: 2.4 });
          if (this.skidMarks.length > 28) this.skidMarks.shift();
          p.stamina = Math.max(0, p.stamina - 3.0);
        }
        const prevSpdP = Math.hypot(p.vx, p.vz);
        const brakeDot = (ix !== 0 || iz !== 0) && prevSpdP > 5.8 ? ((p.vx * wantVx + p.vz * wantVz) / (prevSpdP * (Math.hypot(wantVx, wantVz) || 1))) : 1;
        if (brakeDot < -0.22 && !(p._brakeCd > 0)) {
          p._brakeCd = 0.28;
          this._burst3D(p.x, 0.08, p.z, '#f1f5f9', 8, 3.6);
          this.skidMarks.push({ x: p.x, z: p.z, life: 2.2, maxLife: 2.2 });
          if (window.PadelAudio && window.PadelAudio.playBrakeSqueak) window.PadelAudio.playBrakeSqueak();
        }
        if (p._brakeCd > 0) p._brakeCd = Math.max(0, p._brakeCd - dt);
        if (p._rimShakeT > 0) p._rimShakeT = Math.max(0, p._rimShakeT - dt);
        const accel = (ix !== 0 || iz !== 0 || p.netRushT > 0) ? 32 : 20;
        p.vx += (wantVx - p.vx) * Math.min(1, accel * dt);
        p.vz += (wantVz - p.vz) * Math.min(1, accel * dt);
        const stamRec = (curSpd < 1.5 ? 25 : 12) * (p.id === 'poke' ? flowBonus : (p.id === 'brock' ? 1.25 : 1.0));
        p.stamina = (curSpd > 6.8 && this.state === 'PLAY' && p.netRushT <= 0) ? Math.max(0, p.stamina - 8.2 * dt) : Math.min(p.maxStamina, p.stamina + stamRec * dt);
      }

      if (isPlayerServing) {
        p.x = Math.max(this.serveSide > 0 ? 0.65 : (-C.HW + 1.0), Math.min(this.serveSide > 0 ? (C.HW - 1.0) : -0.65, p.x + p.vx * dt));
        p.z = Math.max(11.2, Math.min(C.WALL_Z - 1.1, p.z + p.vz * dt));
      } else {
        p.x = Math.max(-C.HW + 0.65, Math.min(C.HW - 0.65, p.x + p.vx * dt));
        p.z = Math.max(this.state === 'SERVE' ? 11.2 : 1.15, Math.min(C.WALL_Z - 0.65, p.z + p.vz * dt));
      }

      p.moving = Math.hypot(p.vx, p.vz) > 0.8 && p.recoverT <= 0 && p.diveT <= 0 && p.wallBlockT <= 0;
      if (p.moving) {
        const prevSin = Math.sin(p.walk), curSpd = Math.hypot(p.vx, p.vz);
        p.walk += dt * (isPlayerServing ? 6.5 : (7.2 + curSpd * 0.68));
        if (prevSin < 0 && Math.sin(p.walk) >= 0) {
          window.sfx.step();
          if (p.id === 'brock') this._burst3D(p.x, 0.10, p.z, '#00e5ff', 4, 2.4);
          else if (curSpd > 7.2) this._burst3D(p.x, 0.06, p.z, '#e2c799', 2, 1.5);
        }
      }
      if (Math.abs(p.vx) > 0.8) p.facing = p.vx > 0 ? 1 : -1;
      p.swingSide = (this.ball && this.state === 'PLAY') ? (this.ball.x >= p.x ? 1 : -1) : 1;
      p.pose = p.diveT > 0 ? 'DIVE' : (p.swing > 0 ? (p.hitPose || 'HIT_MID') : (p.charge > 0.04 ? 'PREP' : (p.moving ? 'RUN' : 'IDLE')));

      if (this.state !== 'PLAY' || p.recoverT > 0) { p.charge = 0; return; }

      const pressedTop = this._justPressed('Space') || this._justPressed('MouseLeft') || this._justPressed('KeyJ');
      const releasedTop = this._justReleased('Space') || this._justReleased('MouseLeft') || this._justReleased('KeyJ');
      const pressedSlice = this._justPressed('KeyC'), releasedSlice = this._justReleased('KeyC');
      const pressedLob = this._justPressed('KeyQ'), releasedLob = this._justReleased('KeyQ');
      const pressedPower = this._justPressed('KeyE') || this._justPressed('MouseRight');

      if (pressedTop || (releasedTop && p.charge > 0.12)) { p.swingBuf = 0.22; p.swingBufType = 'topspin'; }
      if (pressedSlice || (releasedSlice && p.charge > 0.12)) { p.swingBuf = 0.22; p.swingBufType = 'slice'; }
      if (pressedLob || (releasedLob && p.charge > 0.12)) { p.swingBuf = 0.22; p.swingBufType = 'lob'; }
      if (!holdingAny && !releasedTop && !releasedSlice && !releasedLob) p.charge = 0;

      const distXZ = Math.hypot(this.ball.x - p.x, this.ball.z - p.z);
      const reach = p.reach3d + ((p.diveT > 0 || p.diveHitWin > 0) ? 1.65 : 0) + (p.wallBlockT > 0 ? 2.1 : 0) + (p.finisherReady && pressedPower ? 2.2 : 0);
      const canHitNow = this.ball.lastHitter !== 'PLAYER' && this.ball.z > -0.35 && this.ball.y < 4.5;
      const canUsePowerNow = this.climaxDuel ? p.finisherReady : (this.ultUnlocked && p.energy >= 100);

      if (canHitNow && this.ball.isGlassBreaker && distXZ <= reach * 1.35 && pressedPower && canUsePowerNow) {
        this._startPowerClash(false); return;
      }

      if (canHitNow && this.ball.isGlassBreaker && distXZ <= reach * 0.92 && (pressedTop || pressedSlice || (pressedPower && !canUsePowerNow) || p.diveT > 0 || p.wallBlockT > 0)) {
        p.vx = Math.sign(p.x - this.ball.x || 1) * 10; p.vz = 9.0; p.recoverT = 0.35; p.wallBlockT = 0;
        this._shake(14, 0.25); this._burst3D(this.ball.x, this.ball.y, this.ball.z, '#ff3838', 18, 7);
        this._toast('💥 ¡USÁ [E] PARA CHOCAR PODERES!', '#ffea00', p.x, 2.6, p.z); return;
      }

      if (canHitNow && p.diveT <= 0 && p.wallBlockT <= 0 && p.swingCd <= 0 && (pressedTop || pressedSlice || pressedPower || pressedLob) && distXZ > reach && distXZ <= reach * 1.45) {
        const dx = this.ball.x - p.x, dz = Math.max(1.15, this.ball.z) - p.z, d = Math.hypot(dx, dz) || 1;
        p.lungeT = 0.13; p.lungeVx = (dx / d) * 13.0; p.lungeVz = (dz / d) * 11.4; p.swingBuf = 0.22;
      }

      if (canHitNow && distXZ <= reach && p.swingCd <= 0) {
        if (p.wallBlockT > 0) this._hitBallWallBlock();
        else if (p.diveT > 0 || p.diveHitWin > 0) this._hitBallDiveSave();
        else if (pressedPower && canUsePowerNow) this._hitBallPlayer('power', ix, iz, p.energy >= 100 || p.finisherReady, distXZ);
        else if (pressedPower && !canUsePowerNow) this._hitBallPlayer('topspin', ix, iz, false, distXZ); // Cero tiro fantasma en 11-11!
        else if (holdingAny && distXZ <= reach * 0.78) this._hitBallPlayer(p.chargeType, ix, iz, false, distXZ);
        else if (p.swingBuf > 0) this._hitBallPlayer(p.swingBufType, ix, iz, false, distXZ);
      } else if ((pressedTop || pressedSlice || pressedLob) && !holdingAny && p.swingCd <= 0 && p.lungeT <= 0) {
        p.swing = 1.0; p.hitPose = 'HIT_MID'; p.contactWorld = null; p.swingCd = 0.34; p.stamina = Math.max(0, p.stamina - 5);
        window.sfx.dash();
      }
      if (!holdingAny) p.charge = 0;
    }

    _hitBallWallBlock() {
      const p = this.player, b = this.ball;
      p.wallBlockT = 0; p.swing = 1.0; p.hitPose = 'HIT_MID'; p.contactFlash = 0.18; p.contactWorld = { x: b.x, y: b.y, z: b.z };
      p.swingCd = 0.32; p.swingBuf = 0; p.charge = 0;
      this.rally++; this.maxRally = Math.max(this.maxRally, this.rally); this.crowdExcite = Math.min(1, this.crowdExcite + 0.7);
      if (this.climaxDuel && !p.finisherReady) this._chargeClimaxAscension(18); else p.energy = Math.min(100, p.energy + 20);
      this._launchBallistic(Math.max(-C.HW + 1.2, Math.min(C.HW - 1.2, -this.tongas.x * 0.75 + (this.tongas.x >= 0 ? -2.8 : 2.8))), -12.4, 0.94, 0, 0.34, 'topspin');
      Object.assign(b, { lastHitter: 'PLAYER', bouncesOnSide: 0, bouncedOpponent: false, wallRebounded: false, isWeakBall: false, power: null, bossPower: null, isOverdrive: false, isGlassBreaker: false, isSuperServe: false, isFinisher: false, contrapared: false, teleportedCounter: false, serveFx: null, element: 'water', color: '#00e5ff', clingT: 0.04 });
      if (this.phase < 3) this.tongas.guard = Math.max(0, this.tongas.guard - 22);
      this._triggerSplitStep(this.tongas); this.hitstop = 0.065; this._shake(10, 0.20);
      window.sfx.hit(true, this.rally, 'smash'); window.sfx.crowdGasp();
      this.impactRings.push({ x: b.x, y: b.y, z: b.z, color: '#00e5ff', life: 0.36, maxLife: 0.36 });
      this._toast('🌊 ¡BLOQUEO CONTRAATAQUE!', '#00e5ff', p.x, 2.5, p.z);
    }

    _hitBallDiveSave() {
      const p = this.player, b = this.ball, isCesar = p.diveStyle === 'kneeSlide', isRandy = p.diveStyle === 'leafDash';
      p.swing = 1.0; p.hitPose = 'DIVE'; p.contactFlash = 0.14; p.contactWorld = { x: b.x, y: b.y, z: b.z };
      p.swingCd = 0.30; p.swingBuf = 0; p.charge = 0; p.diveHitWin = 0; p.diveT = Math.min(p.diveT, 0.07);
      this.rally++; this.maxRally = Math.max(this.maxRally, this.rally); this.crowdExcite = Math.min(1, this.crowdExcite + 0.65);
      if (this.climaxDuel && !p.finisherReady) this._chargeClimaxAscension(14);

      if (isCesar) {
        this._launchBallistic((this.tongas.x >= 0 ? -1 : 1) * 7.2, -13.6, 0.96, 0, 0.38, 'topspin');
        Object.assign(b, { lastHitter: 'PLAYER', bouncesOnSide: 0, bouncedOpponent: false, wallRebounded: false, isWeakBall: false, power: null, bossPower: null, isOverdrive: false, isGlassBreaker: false, isSuperServe: false, isFinisher: false, contrapared: false, teleportedCounter: false, serveFx: null, element: 'fighting', color: '#dc2626' });
        if (this.phase < 3) this.tongas.guard = Math.max(0, this.tongas.guard - 20);
        
      } else if (isRandy) {
        const s = this.tongas.x >= 0 ? -1 : 1;
        this._launchBallistic(s * (C.HW - 0.8), -10.8, 1.02, s * 3.8, 0.38, 'topspin');
        Object.assign(b, { lastHitter: 'PLAYER', bouncesOnSide: 0, bouncedOpponent: false, wallRebounded: false, isWeakBall: false, power: null, bossPower: null, isOverdrive: false, isGlassBreaker: false, isSuperServe: false, isFinisher: false, contrapared: false, teleportedCounter: false, serveFx: null, element: 'grass', wallBoost: true, color: '#2ed573' });
        
      } else {
        const openSideP = this.tongas.x >= 0 ? -1 : 1;
        this._launchBallistic(openSideP * 5.8, -13.2, 1.24, openSideP * 2.2, 0.85, 'topspin');
        p.diveHitWin = 0; p.diveT = Math.min(p.diveT, 0.06);
        Object.assign(b, { lastHitter: 'PLAYER', bouncesOnSide: 0, bouncedOpponent: false, wallRebounded: false, isWeakBall: false, power: null, bossPower: null, isOverdrive: false, isGlassBreaker: false, isSuperServe: false, isFinisher: false, contrapared: false, teleportedCounter: false, serveFx: null, element: 'fairy', color: '#ff77cc' });
        this._toast('✨ ¡SALVADA ÁGIL!', '#ff77cc', p.x, 2.2, p.z);
      }
      this._triggerSplitStep(this.tongas); this.hitstop = 0.05; this._shake(7, 0.16);
      window.sfx.hit(isCesar || isRandy, this.rally, isCesar ? 'smash' : 'normal'); window.sfx.crowdGasp();
      this.impactRings.push({ x: b.x, y: b.y, z: b.z, color: b.color, life: 0.32, maxLife: 0.32 });
    }

    _getServeAim() {
      const crossDir = -this.serveSide;
      const boxMin = crossDir < 0 ? (-C.HW + 1.05) : 1.15;
      const boxMax = crossDir < 0 ? -1.15 : (C.HW - 1.05);
      const boxMid = (boxMin + boxMax) * 0.5;
      const tx = this.serveLane < 0 ? boxMin : (this.serveLane > 0 ? boxMax : boxMid);
      const tz = this.serveLane === 0 ? -9.2 : -8.5;
      const label = this.serveLane < 0 ? 'IZQ' : (this.serveLane > 0 ? 'DER' : 'CENTRO');
      return { tx, tz, crossDir, label };
    }

    _servePlayer(powerNorm) {
      const p = this.player, b = this.ball, arch = p.arch, isMax = powerNorm >= arch.sweet;
      p.swing = 1.0; p.hitPose = p.id === 'fran' ? 'AERIAL_SMASH' : 'HIT_MID';
      p.contactFlash = 0.16; p.swingCd = 0.30; p.serveTossActive = false;
      p.contactWorld = { x: b.x, y: b.y, z: b.z };
      if (p.id === 'fran') { p.levitateT = 0.36; p.isLevitating = true; } else if (isMax) { p.jumpY = 0.08; p.jumpVy = 3.6; }

      if (this.state !== 'DEV') this.state = 'PLAY';
      this.serveStep = 'READY'; this.serveDropBounced = false; this.serveStrikeQueued = false; this.rally = 1;
      b.serveLaneTactic = this.serveLane;
      Object.assign(b, { held: false, lastHitter: 'PLAYER', bouncesOnSide: 0, bouncedOpponent: false, wallRebounded: false, isWeakBall: false, bossPower: null, power: null, isGlassBreaker: false, isSuperServe: false, isFinisher: false, contrapared: false, teleportedCounter: false, serveFx: null, serveBlinkDone: false, fairySplitDone: false, leafBreakDone: false, waterWaveDone: false, fightQuakeDone: false, cableBoost: false, wallBoost: p.id === 'randy', element: null });

      const { tx: aimTx, tz: aimTz, crossDir } = this._getServeAim();
      let tx = aimTx, tz = aimTz, flightT = 1.16 / p.shotSpeed, spinX = crossDir * 1.4, shotType = 'slice';
      if (p.id === 'cesar') { flightT = 1.02 / p.shotSpeed; spinX = 0; shotType = 'topspin'; }
      else if (p.id === 'fran') { flightT = 1.22; spinX = -crossDir * 2.2; shotType = 'slice'; }
      else if (p.id === 'randy') { flightT = 1.08 / p.shotSpeed; spinX = crossDir * 2.8; shotType = 'slice'; }
      else if (p.id === 'brock') { flightT = 1.20; spinX = crossDir * 1.8; shotType = 'slice'; }
      b.color = isMax ? arch.elemCol : '#e6ff3b';

      if (isMax) {
        this.perfectHits++; this.hitstop = 0.06; b.clingT = 0.045; this._shake(9, 0.20);
        b.serveFx = p.id; b.element = arch.elem;
        if (!this.climaxDuel && this.ultUnlocked) p.energy = Math.min(100, p.energy + (p.id === 'poke' ? 15 : 11));
        if (R3D.cam && R3D.cam.pulseZoom) R3D.cam.pulseZoom(0.055, 0.22);
        if (p.id === 'poke') { flightT = 0.94 / p.shotSpeed; spinX = crossDir * 6.5; shotType = 'topspin'; this.tongas.hesitateT = 0.24; window.sfx.fairyChime(); this.epicVfx.push({ type: 'starPop', x: b.x, y: b.y, z: b.z, col: '#ff77cc', life: 0.45, maxLife: 0.45 }); }
        else if (p.id === 'cesar') { flightT = 0.84 / p.shotSpeed; spinX = 0; shotType = 'topspin'; this.epicVfx.push({ type: 'cesarPressure', x: p.x, z: p.z, outward: true, life: 0.42, maxLife: 0.42 }); }
        else if (p.id === 'fran') { flightT = 1.04; spinX = 0; shotType = 'topspin'; window.sfx.teleport(); this.epicVfx.push({ type: 'portal', x: b.x, y: b.y, z: b.z - 0.6, r: 0.85, seed: 2.1, life: 0.48, maxLife: 0.48 }); }
        else if (p.id === 'randy') { tx = crossDir * (C.HW - 1.15); tz = -10.4; flightT = 0.94 / p.shotSpeed; spinX = crossDir * 2.8; b.cableBoost = true; window.sfx.leafBurst(); this.epicVfx.push({ type: 'randyVortex', x: p.x, z: p.z, life: 0.46, maxLife: 0.46 }); }
        else if (p.id === 'brock') { shotType = 'slice'; flightT = 1.06; p.netRushT = 0.58; window.sfx.waterSplash(); this.epicVfx.push({ type: 'brockBeatRing', x: p.x, z: p.z, life: 0.48, maxLife: 0.48 }); }
      }

      // REALISMO DE SAQUE: un clic rápido nunca va a la red solo por apretar S/↓ o apurar; solo si dejás caer tarde la pelota (powerNorm < 0.13 cayendo)
      const holdingUpServe = !!(this.keys['KeyW'] || this.keys['ArrowUp']);
      const tooLowServe = (this.state !== 'DEV') && !this.serveStrikeQueued && (b.vy < 0) && (powerNorm < 0.13 && this.player.id !== 'fran') && (this._netEventCd || 0) <= 0;
      const tooLongServe = (this.state !== 'DEV') && !tooLowServe && holdingUpServe && powerNorm > 0.90;
      b.isServeShot = true; b.fajaGrazed = false;
      if (tooLowServe) {
        this._netEventCd = 7.0;
        const netHOffset = (Math.random() < 0.65) ? 0.02 : -0.16;
        this._launchBallistic(tx, tz * 0.78, flightT * 0.95, spinX * 0.5, netHOffset, 'topspin', true);
      } else if (tooLongServe) {
        this._launchBallistic(tx, -12.6, flightT * 0.98, spinX, 0.42, shotType, false);
      } else {
        this._launchBallistic(tx, tz, flightT, spinX, shotType === 'slice' ? 0.22 : 0.30, shotType, false);
      }
      this._triggerSplitStep(this.tongas);
      this.impactRings.push({ x: b.x, y: b.y, z: b.z, color: b.color, life: 0.34, maxLife: 0.34 });
      window.sfx.hit(isMax, 1, shotType === 'slice' ? 'slice' : (isMax ? 'smash' : 'normal'));
      this._burst3D(b.x, b.y, b.z, b.color, isMax ? 20 : 9, isMax ? 6.2 : 5);
    }

    _chargeClimaxAscension(amount) {
      const p = this.player;
      if (!this.climaxDuel || p.finisherReady) return;
      p.energy = Math.min(100, p.energy + amount);
      if (p.energy >= 100) {
        p.finisherReady = true; this.weakBannerT = 5.0; window.sfx.guardBreak(); this._shake(14, 0.35);
        this._toast('⚡ ¡TONGAS SE DEBILITA! ¡APRETÁ [E] PARA LIQUIDARLO!', '#ffea00', 0, 3.6, 0);
        this.tongasBubble = { text: 'Agh... ¡qué aguante! No me queda aire...', timer: 3.4 };
      }
    }

    _getAimTarget(mode, ix, iz) {
      const p = this.player;
      const effDir = ix !== 0 ? ix : (p.lastDirT > 0 ? p.lastDirX : 0);
      const rawDir = p.aimLocked ? p.aimX : (effDir * 0.84);
      const tx = Math.abs(rawDir) <= 1.0 ? rawDir * (C.HW - 0.65) : Math.sign(rawDir) * (C.HW - 0.65 + (Math.abs(rawDir) - 1.0) * 14.0);
      let tz = -13.6 - p.charge * 1.9;
      if (mode === 'slice') tz = iz > 0 ? -4.5 : (Math.abs(rawDir) > 0.85 ? -10.0 : -12.6);
      else if (mode === 'lob') tz = -16.2;
      else if (iz > 0 && Math.abs(rawDir) > 0.72) tz = -9.4;
      else if (iz < 0) tz = -15.6 - (p.charge > 0.85 ? 2.6 : 0);
      return { tx, tz, aimDir: Math.max(-1, Math.min(1, rawDir)), isOutRisk: (Math.abs(tx) > C.HW - 0.15) || (tz < -C.WALL_Z + 0.2) };
    }

    _hitBallPlayer(mode, ix, iz, isUlt, distXZ) {
      const p = this.player, b = this.ball, arch = p.arch, charge = p.charge;
      const usePower = (mode === 'power'), isFinisher = usePower && p.finisherReady && this.state !== 'DEV';
      const isLob = (mode === 'lob'), isSlice = (mode === 'slice');

      if (!usePower && this.state === 'PLAY' && p.z > 13.6 && b.z > 12.6 && iz > 0 && charge < 0.45) {
        p.contactWorld = { x: b.x, y: b.y, z: b.z };
        p.swing = 1.0; p.hitPose = 'HIT_LOW'; p.swingCd = 0.34; p.swingBuf = 0; p.charge = 0; p.contactFlash = 0.14;
        this.rally++; this.maxRally = Math.max(this.maxRally, this.rally);
        b.lastHitter = 'PLAYER'; b.bouncesOnSide = 0; b.bouncedOpponent = false; b.wallRebounded = false;
        b.contrapared = true; b.power = null; b.bossPower = null; b.element = null; b.color = '#00f3ff';
        b.vx = -p.x * 0.25; b.vz = 15.5; b.vy = 4.4; b.spinX = 0; b.effG = BASE_G;
        window.sfx.hit(false, this.rally, 'normal'); this._burst3D(b.x, b.y, b.z, '#00f3ff', 10, 4.5); return;
      }

      const isDrop = isSlice && iz > 0 && Math.abs(p.aimX) < 0.75;
      const isChiquita = !usePower && !isLob && !isSlice && iz > 0 && this.tongas.z > -8.5 && charge < 0.30;
      const isVolley = (p.z < 7.8 && b.bouncesOnSide === 0 && !isLob);
      const isBandeja = (b.y >= 1.65 && isSlice && !usePower);
      const isAerialSmash = (b.y >= 1.78 && !isLob && !isSlice && !usePower);
      const isLowBall = (b.y < 0.65 && !isAerialSmash && !isBandeja);
      const isRandyWallReturn = (p.id === 'randy' && b.wallRebounded && !isLob);
      const isOffBalance = !usePower && !isLob && !isAerialSmash && !isBandeja && charge < 0.14 && distXZ > p.reach3d * 0.92 && Math.hypot(p.vx, p.vz) > 6.5;
      // 1) TIMING PERFECTO (SWEET SPOT): contacto limpio en la zona óptima (sin apurar ni forzar)
      const isRimHit = !usePower && !isLob && !isAerialSmash && !isBandeja && (distXZ > p.reach3d * 0.84 || b.y < 0.24 || b.y > 2.38);
      const isSweetSpot = !usePower && !isOffBalance && !isRimHit && distXZ <= p.reach3d * 0.62 && b.y >= 0.65 && b.y <= 1.85;
      // ALINEACIÓN REAL PALETA-PELOTA: acerca el punto de impacto a la cara de la paleta para contacto 100% visible!
      if (distXZ > 0.72) {
        const pull = Math.min(0.45, distXZ - 0.68);
        b.x -= ((b.x - p.x) / distXZ) * pull;
        b.z -= ((b.z - p.z) / distXZ) * pull;
      }
      p.contactWorld = { x: b.x, y: Math.max(0.35, b.y), z: b.z };
      p.contactFlash = 0.22;
      b.squashT = 0.14;
      const isMaxCharge = charge >= 0.76 || isAerialSmash;
      const isCounter = !!((b.bossPower || b.isSuperServe) && (isMaxCharge || usePower));
      const { tx: aimTx, tz: aimTz, aimDir } = this._getAimTarget(mode, ix, iz);

      const cornerSign = Math.abs(aimDir) > 0.35 ? Math.sign(aimDir) : 0;
      if (cornerSign !== 0 && cornerSign === this.lastPlayerCorner) this.sameCornerStreak++;
      else { this.lastPlayerCorner = cornerSign; this.sameCornerStreak = cornerSign !== 0 ? 1 : 0; }

      p.contactWorld = { x: b.x, y: b.y, z: b.z };
      p.swing = 1.0; p.swingCd = 0.28; p.swingBuf = 0; p.lungeT = 0; p.charge = 0; p.aimLocked = false; p.contactFlash = 0.15;
      p.hitPose = (isAerialSmash || isBandeja || isFinisher) ? 'AERIAL_SMASH' : (isLowBall ? 'HIT_LOW' : 'HIT_MID');

      this.rally++; this.maxRally = Math.max(this.maxRally, this.rally);
      if (this.rally >= 7) this.crowdExcite = Math.min(1, this.crowdExcite + 0.22);
      if (this.aiMemory) {
        const mem = this.aiMemory;
        mem.shotSides.push(Math.sign(aimTx || 0));
        if (mem.shotSides.length > 8) mem.shotSides.shift();
        mem.avgPlayerZ = mem.avgPlayerZ * 0.78 + p.z * 0.22;
        if (isLob) mem.lobCount++;
        if (isMaxCharge || isSweetSpot) mem.powerCount++;
        mem.pressure = Math.min(1, mem.pressure + (isSweetSpot ? 0.08 : 0.03));
      }

      const pokeFlowUlt = (p.id === 'poke') ? Math.min(5, Math.floor(this.rally * 0.7)) : 0;
      const sweetUlt = isSweetSpot ? 4 : 0;
      if (this.climaxDuel) { if (!isFinisher) this._chargeClimaxAscension((isMaxCharge ? 16 : 10) + (isSweetSpot ? 4 : 0)); }
      else if (usePower) p.energy = 0;
      else if (this.ultUnlocked) p.energy = Math.min(100, p.energy + (isCounter ? 14 : (isMaxCharge ? 10 : 5)) + sweetUlt + pokeFlowUlt);

      if (isFinisher) {
        p.finisherReady = false; p.energy = 0; p.jumpY = 0.14; p.jumpVy = 6.0;
        window.sfx.finisher(); this._shake(22, 0.55); this._addFloorCrack(p.x, p.z, 2.0, p.color);
        b.x = p.x; b.z = p.z - 0.8; b.y = 1.6;
        b.vx = (this.tongas.x - b.x) / 0.55; b.vz = (this.tongas.z - b.z) / 0.55;
        b.vy = 0; b.spinX = 0; b.color = '#ffea00'; b.element = arch.elem; b.trail = []; b.isFinisher = true;
        this.finaleCine = { active: true, step: 'FLIGHT', t: 0, whiteFlash: 0, blackCut: 0, startX: this.tongas.x, startZ: this.tongas.z };
        this.state = 'FINALE_CINE';
        this._queueCutIn({ charData: this.heroCfg, sub: `★★★ ASCENSIÓN DEFINITIVA · ${p.name} ★★★`, title: ASCENDED_TITLES[p.id] || `${p.powerName} FINAL!!`, dur: 1.25, mode: 'ascended' });
        return;
      }

      let tx = aimTx, tz = isChiquita ? -6.2 : (isOffBalance ? Math.max(-11.4, aimTz + 2.4) : (isAerialSmash ? -12.6 : aimTz));
      // 2) RIESGO/RECOMPENSA EN RED: voleas más secas y cruzadas que abren la cancha
      if (isVolley) {
        const crossSide = tx !== 0 ? Math.sign(tx) : (this.tongas.x >= 0 ? -1 : 1);
        tx = Math.max(-C.HW + 0.75, Math.min(C.HW - 0.75, tx + crossSide * 1.35));
        tz = Math.max(-13.8, tz + 1.4);
      }
      // 4) FIEBRE DE RALLY (MOMENTUM): a partir de 7 golpes seguidos la bola gana chispa y velocidad!
      const feverMult = this.rally >= 7 ? Math.max(0.78, 1 - (this.rally - 6) * 0.032) : 1.0;
      const rallyRamp = Math.max(0.72, 1 - this.rally * 0.013) * feverMult;
      let flightT = (isLob ? 1.96 : isChiquita ? 1.48 : isCounter ? 0.80 : isAerialSmash ? 0.78 : isBandeja ? 1.06 : isDrop ? 1.08 : isSlice ? 1.34 : isVolley ? (p.id === 'brock' ? 0.68 : 0.82) : isOffBalance ? 1.44 : (1.28 - charge * 0.28)) / p.shotSpeed * rallyRamp;
      if (isSweetSpot) flightT *= 0.90; // Premio de velocidad por Timing Perfecto!
      if (isRandyWallReturn) flightT *= 0.82;
      if (p.id === 'poke' && this.rally >= 4) flightT *= Math.max(0.86, 1 - this.rally * 0.012);
      // 3) ESENCIA EN PELOTEO NORMAL: Fran mete efecto psíquico raro incluso en tiros comunes!
      let spinX = (isSlice || isBandeja) ? aimDir * 3.8 : (p.id === 'fran' ? (aimDir || (this.rally % 2 === 0 ? 1 : -1)) * 3.1 : aimDir * 0.9);
      const shotType = isLob ? 'lob' : ((isSlice || isBandeja) ? 'slice' : 'topspin');
      const activeElem = usePower ? arch.elem : (p.id === 'cesar' && isMaxCharge ? 'fighting' : (p.id === 'brock' && isVolley ? 'water' : (isRandyWallReturn ? 'grass' : null)));

      Object.assign(b, { power: usePower ? p.id : null, bossPower: null, panaderoDropped: false, serveFx: null, isOverdrive: isUlt, isFinisher: false, isGlassBreaker: false, isSuperServe: false, contrapared: false, teleportedCounter: false, isWeakBall: isOffBalance, blinkDone: false, fairySplitDone: false, leafBreakDone: false, waterWaveDone: false, fightQuakeDone: false, cableBoost: false, wallBoost: p.id === 'randy', element: activeElem });
      if (isMaxCharge || usePower || isAerialSmash || isCounter) b.clingT = 0.045;

      if (isAerialSmash) {
        if (p.id === 'fran') { p.levitateT = 0.56; p.isLevitating = true; spinX = (aimDir >= 0 ? -1 : 1) * 6.5; b.element = 'psychic'; this._toast('🔮 ¡REMATE PSÍQUICO!', '#c084fc', p.x, 3.0, p.z); }
        else if (p.id === 'cesar') { p.jumpY = 0.14; p.jumpVy = 6.6; flightT *= 0.86; spinX = 0; b.element = 'fighting'; this.impactRings.push({ x: p.x, y: 0.12, z: p.z, color: '#ffffff', life: 0.36, maxLife: 0.36 }); }
        else if (p.id === 'randy') { p.jumpY = 0.14; p.jumpVy = 6.0; const sd = aimDir !== 0 ? Math.sign(aimDir) : (this.tongas.x >= 0 ? -1 : 1); tx = sd * (C.HW - 0.85); tz = -9.6; spinX = sd * 4.5; b.cableBoost = true; b.element = 'grass'; this._toast('🍃 ¡REMATE POR TRES HOJA!', '#2ed573', p.x, 3.0, p.z); }
        else if (p.id === 'brock') { p.jumpY = 0.14; p.jumpVy = 5.8; flightT *= 0.90; b.element = 'water'; this._toast('🌊 ¡BAQUETAZO ACUÁTICO!', '#00e5ff', p.x, 3.0, p.z); }
        else { p.jumpY = 0.14; p.jumpVy = 6.2; spinX = (tx >= 0 ? -1 : 1) * 6.4; b.element = 'fairy'; this._toast('✨ ¡REMATE HADA!', '#ff77cc', p.x, 3.0, p.z); }
      }

      if (usePower) {
        // ENTRAR EN SECUENCIA CINEMATOGRÁFICA 3D DE ULTI (PLANO FRONTAL + IMPACTO + SHOWCASE)
        window.sfx.power(true);
        this._triggerAnimeCutIn(this.heroCfg, `★★★ ULTI · ${p.name} ★★★`, `${p.powerName}!!`, 0.78, 'ascended');
        tx = Math.max(-C.HW + 1.2, Math.min(C.HW - 1.2, tx));
        tz = Math.max(-15.5, Math.min(-7.5, tz));
        if (p.id === 'cesar') { flightT *= 0.74; spinX = 0; tz = -13.6; }
        else if (p.id === 'randy') { const sd = aimDir !== 0 ? Math.sign(aimDir) : (this.tongas.x >= 0 ? -1 : 1); tx = sd * (C.HW - 2.4); tz = -9.5; }
        else if (p.id === 'brock') { this.hazards = []; tz = -11.8; }

        p.swing = 0; p.charge = 1.0; p.pose = 'PREP'; p.vx = 0; p.vz = 0;
        b.vx = 0; b.vy = 0; b.vz = 0; b.held = false;
        b.x = p.x + p.swingSide * 0.55; b.y = 1.35; b.z = p.z - 0.55;
        b.power = p.id; b.element = arch.elem; b.color = arch.elemCol;
        b.lastHitter = 'PLAYER'; b.bouncesOnSide = 0; b.bouncedOpponent = false; b.wallRebounded = false;
        b.blinkDone = false; b.fairySplitDone = false; b.leafBreakDone = false; b.waterWaveDone = false; b.fightQuakeDone = false;

        this.ultiCine = {
          active: true, step: 'WINDUP', t: 0, heroId: p.id,
          tx, tz, flightT: flightT * 0.84, spinX, shotType,
          hopsLeft: p.id === 'fran' ? 7 : 0, hopT: 0,
          cesarImpactDone: false
        };
        this.state = 'ULTI_CINE';
        return;
      }
      if (false) {
      } else if (isOffBalance) window.sfx.mishit();
      else window.sfx.hit(isMaxCharge || isAerialSmash || isCounter || isSweetSpot || this.rally >= 7, this.rally, (isSlice || isBandeja) ? 'slice' : ((isMaxCharge || isAerialSmash || isSweetSpot) ? 'smash' : 'normal'));
      if (isRimHit) {
        p._rimShakeT = 0.26;
        if (window.PadelAudio && window.PadelAudio.playRimHit) window.PadelAudio.playRimHit();
        this.epicVfx.push({ type: 'rimSpark', x: b.x, y: Math.max(0.35, b.y), z: b.z, life: 0.28, maxLife: 0.28 });
        b.vx += (Math.random() - 0.5) * 5.2;
        b.vy += 2.2 + Math.random() * 1.4;
        b.vz *= 0.82;
        this._shake(4, 0.08);
      } else if (isSweetSpot) {
        this.perfectHits++;
        this.hitstop = Math.max(this.hitstop, 0.042);
        this.impactRings.push({ x: b.x, y: b.y, z: b.z, color: '#ffffff', life: 0.28, maxLife: 0.28 });
        this._burst3D(b.x, b.y, b.z, '#ffea00', 10, 5.4);
      }
      if (this.rally === 7) {
        this.crowdExcite = 1.0;
        window.sfx.crowdGasp();
      }

      // REALISMO DE RED / FAJA EQUILIBRADO: caminar hacia atrás (S/↓) NUNCA regala puntos a la red; el roce de faja es raro (con cooldown) y emocionante!
      b.isServeShot = false; b.fajaGrazed = false;
      const canNetEvent = (this.state !== 'DEV') && !isLob && !usePower && !isFinisher && ((this._netEventCd || 0) <= 0);
      const riskNetDrop = canNetEvent && (
        (isRimHit && Math.random() < 0.22) ||
        (isOffBalance && isLowBall && Math.random() < 0.18) ||
        ((isDrop || isChiquita) && Math.random() < 0.14)
      );
      if (riskNetDrop) {
        this._netEventCd = 7.5;
        const deadFault = isRimHit && Math.random() < 0.22;
        const netOff = deadFault ? -0.17 : (-0.03 + Math.random() * 0.08);
        this._launchBallistic(tx, tz, flightT, spinX, netOff, shotType, true);
      } else {
        this._launchBallistic(tx, tz, flightT, spinX, isLob ? 4.0 : (isDrop || isChiquita ? 0.16 : (isSlice || isBandeja ? 0.24 : 0.40)), shotType, false);
      }
      b.lastHitter = 'PLAYER'; b.bouncesOnSide = 0; b.bouncedOpponent = false; b.wallRebounded = false;
      b.color = isCounter ? '#00f3ff' : (isUlt ? '#ffea00' : (activeElem ? arch.elemCol : ((isSlice || isBandeja) ? '#38bdf8' : (isMaxCharge ? '#ffea00' : '#e6ff3b'))));

      this._triggerSplitStep(this.tongas);
      this.impactRings.push({ x: b.x, y: b.y, z: b.z, color: b.color, life: 0.34, maxLife: 0.34 });

      if (this.phase < 3) {
        const gBase = (usePower ? p.guardDmg * (isUlt ? 1.8 : 1.25) : (isAerialSmash ? p.guardDmg * 1.2 : (isMaxCharge ? p.guardDmg * 0.72 : (isOffBalance ? 3 : 9)))) * (p.id === 'cesar' ? 1.35 : 1.0);
        this.tongas.guard = Math.max(0, this.tongas.guard - (isCounter ? gBase * 1.85 : gBase));
        if (this.tongas.guard <= 0 && this.tongas.guardBrokenT <= 0) {
          this.tongas.guardBrokenT = 2.6; window.sfx.guardBreak(); this._shake(14, 0.35);
          this._toast('💥 ¡GUARDIA ROTA!', '#ffea00', this.tongas.x, 2.8, this.tongas.z);
        }
      }

      if (isCounter) { this.perfectHits++; this.hitstop = 0.085; this._shake(13, 0.24); this.crowdExcite = Math.min(1, this.crowdExcite + 0.75); window.sfx.crowdGasp(); this._toast('⚡ ¡CONTRAATAQUE PERFECTO!', '#00f3ff', p.x, 2.8, p.z); }
      else if (isBandeja) { this.hitstop = 0.05; this._toast('🐍 ¡VÍBORA / BANDEJA!', '#38bdf8', p.x, 2.7, p.z); }
      else if (isChiquita) { this.hitstop = 0.03; this._toast('🎯 ¡CHIQUITA A LOS PIES!', '#00f3ff', p.x, 2.4, p.z); }
      else if (isAerialSmash) { this.perfectHits++; this.hitstop = 0.075; this._shake(11, 0.22); }
      else if (isRandyWallReturn) { this.hitstop = 0.05; this._toast('🍃 ¡SALIDA DE PARED HOJA!', '#2ed573', p.x, 2.6, p.z); }
      else if (isDrop) { this.hitstop = 0.035; this._toast('🪶 ¡DEJADA!', '#38bdf8', p.x, 2.4, p.z); }
      else if (isSlice) { this.hitstop = 0.035; this._toast('❄️ CORTADA', '#38bdf8', p.x, 2.4, p.z); }
      else if (isVolley) { this.hitstop = 0.05; this._shake(p.id === 'brock' ? 8 : 5, 0.14); this._toast(p.id === 'brock' ? '🌊 ¡VOLEA MURALLA!' : '⚡ ¡VOLEA!', '#00e5ff', p.x, 2.5, p.z); }
      else if (isMaxCharge) { this.perfectHits++; this.hitstop = usePower ? 0.08 : 0.05; this._shake(usePower ? 10 : 6, 0.16); this._toast(p.id === 'cesar' ? '🥊 ¡GOLPE LUCHA MAX!' : '🔥 ¡MAX POWER!', p.id === 'cesar' ? '#dc2626' : '#ffea00', p.x, 2.4, p.z); }
      else if (isOffBalance) this._toast('😅 ¡FORZADO!', '#fb923c', p.x, 2.3, p.z);
      this._burst3D(b.x, b.y, b.z, b.color, isMaxCharge || usePower || isAerialSmash || isCounter ? 18 : 8, 5.8);
    }

    _updateTongas(dt) {
      const t = this.tongas;
      t.phase = this.phase; t.climaxDuel = this.climaxDuel;
      t.breathPhase += dt * (this.climaxDuel ? 8.5 : (this.phase === 3 ? 9.5 : (this.phase === 2 ? 6.2 : 3.2)));
      if (t.swing > 0) t.swing = Math.max(0, t.swing - dt * 3.6);
      if (t.smashWarn > 0) t.smashWarn = Math.max(0, t.smashWarn - dt);
      if (t.rushNetT > 0) t.rushNetT = Math.max(0, t.rushNetT - dt);
      if (t.decoyT > 0) t.decoyT = Math.max(0, t.decoyT - dt);
      if (t.hesitateT > 0) { t.hesitateT = Math.max(0, t.hesitateT - dt); t.vx *= 0.85; t.moving = false; return; }
      t.torsoTwist += ((t.swing > 0 ? -t.swingSide * t.swing * 0.9 : 0) - t.torsoTwist) * Math.min(1, dt * 14);
      if (t.jumpY > 0 || t.jumpVy > 0) { t.jumpVy -= 18 * dt; t.jumpY = Math.max(0, t.jumpY + t.jumpVy * dt); if (t.jumpY === 0) t.jumpVy = 0; }
      if (t.stunT > 0) { t.stunT -= dt; t.moving = false; return; }
      if (t.dashCd > 0) t.dashCd = Math.max(0, t.dashCd - dt);
      if (t.guardBrokenT > 0) { t.guardBrokenT -= dt; if (t.guardBrokenT <= 0) t.guard = t.maxGuard; }
      if (this.state !== 'PLAY') return;

      let onPuddle = false;
      for (const pd of this.bossPuddles) if (Math.hypot(t.x - pd.x, t.z - pd.z) <= pd.r) { onPuddle = true; break; }

      const b = this.ball, unstoppableSaiyan = (this.phase === 3 && !this.climaxDuel);
      // FASE 3 (11-X): Tongas remonta fuerte si va atrás, pero va perdiendo poder/velocidad a medida que se acerca o empata!
      const p3Lead = Math.max(0, this.pScore - this.bScore);
      const p3Decay = (this.phase === 3) ? Math.max(0, Math.min(1, (4 - p3Lead) * 0.25)) : 0; // 0 = furia total (muy atrás), 1 = empatado/desgastado!

      // NIVEL 1 DE 9 (Dificultad única y fija: accesible al inicio, picante en 4-X y pelea real al llegar al 11!)
      const adaptSpd = 0, adaptErr = 0;

      // FASE 2 (4-X): Tongas ya NO se teletransporta gratis a tus Ultis (!b.power) -> tus Ultis le cuestan de verdad!
      const canPhase2Tp = (this.phase === 2 && t.dashCd <= 0 && b && !b.held && !b.power && b.lastHitter === 'PLAYER' && !b.teleportedCounter && b.z < -9.0);
      if (canPhase2Tp) {
        const distP2 = Math.hypot(b.x - t.x, b.z - t.z);
        if (b.z < -13.2 && distP2 > 4.6) {
          b.teleportedCounter = true; t.dashCd = 4.8;
          this.afterimages.push({ x: t.x, z: t.z, life: 0.42, maxLife: 0.42, color: '#a855f7' });
          t.x = Math.max(-C.HW + 0.9, Math.min(C.HW - 0.9, b.x));
          t.z = Math.max(-C.WALL_Z + 0.9, Math.min(-2.2, b.z));
          window.sfx.teleport();
          this._hitBallTongas(true, false); return;
        }
      }

      if (unstoppableSaiyan && b && !b.held && b.lastHitter === 'PLAYER' && !b.teleportedCounter && b.z < -2.2) {
        const distNow = Math.hypot(b.x - t.x, b.z - t.z);
        // Incluso en Fase 3, las Ultis del jugador tienen chance real de superarlo!
        const tpChance = (b.power ? 0.42 : 0.92) - p3Decay * 0.55;
        if (Math.random() < tpChance && (b.power || (b.z < -12.5 && distNow > 3.6) || (b.bouncesOnSide >= 1 && distNow > 2.8))) {
          b.teleportedCounter = true;
          this.afterimages.push({ x: t.x, z: t.z, life: 0.45, maxLife: 0.45, color: '#ffea00' });
          this._burst3D(t.x, 1.2, t.z, '#ffea00', 14, 6);
          t.x = Math.max(-C.HW + 0.8, Math.min(C.HW - 0.8, b.x));
          t.z = Math.max(-C.WALL_Z + 1.2, Math.min(-1.8, b.z - 0.5));
          this.afterimages.push({ x: t.x, z: t.z, life: 0.28, maxLife: 0.28, color: '#00f3ff' });
          window.sfx.teleport(); this._toast('⚡ ¡PASO UMBRÍO!', '#ffea00', t.x, 3.2, t.z);
          this._hitBallTongas(true, !!b.power); return;
        }
      }

      // IA QUE APRENDE EN VIVO (NIVEL 1 ÚNICO, SIN MENÚ DE DIFICULTADES!)
      // Detecta tu tendencia (lado favorito, subida a red, ventaja y timing perfecto) y se adapta partido adentro!
      const mem = this.aiMemory || { shotSides: [], avgPlayerZ: 11.5, pressure: 0 };
      const sideBias = mem.shotSides.length >= 3 ? (mem.shotSides.reduce((a, v) => a + v, 0) / mem.shotSides.length) : 0;
      const playerLead = Math.max(0, this.pScore - this.bScore);
      const learnBoost = Math.min(1.0, playerLead * 0.18 + (this.perfectHits || 0) * 0.045 + mem.pressure * 0.35);

      // Velocidad y precisión firmes desde Fase 1 (nunca regala 10 puntos gratis!) + escala orgánica si dominás
      const p3Spd = 15.6 - p3Decay * 3.0;
      const p3Err = 0.07 + p3Decay * 0.28;
      const rawBaseSpd = unstoppableSaiyan ? p3Spd : (this.phase === 2 ? (13.8 + learnBoost * 1.4) : (this.climaxDuel ? 12.0 : (11.2 + learnBoost * 1.8)));
      const rawErrBase = unstoppableSaiyan ? p3Err : (this.climaxDuel ? 0.18 : (this.phase === 2 ? (0.12 - learnBoost * 0.05) : (0.28 - learnBoost * 0.14)));
      const baseSpd = Math.max(9.5, Math.min(16.6, rawBaseSpd));
      const errBase = Math.max(0.05, Math.min(0.45, rawErrBase));

      // Pre-posicionamiento inteligente cuando le toca esperar: cubre tu esquina favorita!
      let tx = Math.abs(sideBias) > 0.35 ? (sideBias * 3.2) : (b.x * 0.34);
      let tz = t.rushNetT > 0 ? -5.8 : (mem.avgPlayerZ < 8.6 ? -13.2 : -11.6);

      if (t.decoyT > 0 && b.lastHitter === 'PLAYER') { tx = t.decoyX; tz = -12.4; }
      else if (b.lastHitter === 'PLAYER') {
        if (b.vz < -0.15) {
          // SOLVER BALÍSTICO REAL: predice el punto exacto de pique/intercepción (incluye spinX y rebote lateral!)
          const gEff = b.effG || BASE_G;
          const disc = Math.max(0, b.vy * b.vy + 2 * gEff * Math.max(0, b.y));
          let tLand = Math.max(0.08, Math.min(1.45, (b.vy + Math.sqrt(disc)) / gEff));
          let predZ = b.z + b.vz * tLand;
          // Si la bola pica muy profunda contra el vidrio trasero, se planta a esperar la salida del blindex!
          if (predZ < -C.WALL_Z + 1.1) {
            tLand = Math.max(0.08, (-C.WALL_Z + 1.4 - b.z) / b.vz);
            predZ = -C.WALL_Z + 2.2;
          } else if (predZ > -1.5) {
            tLand = Math.max(0.08, (-9.5 - b.z) / b.vz);
            predZ = -9.5;
          }
          let predX = b.x + b.vx * tLand + 0.5 * (b.spinX || 0) * tLand * tLand;
          if (predX > C.HW - 0.3) predX = (C.HW - 0.3) - (predX - (C.HW - 0.3)) * 0.84;
          if (predX < -C.HW + 0.3) predX = (-C.HW + 0.3) + ((-C.HW + 0.3) - predX) * 0.84;
          const noise = t.guardBrokenT > 0 ? 2.1 : errBase;
          tx = Math.max(-C.HW + 0.75, Math.min(C.HW - 0.75, predX + Math.sin(this.time * 2.2) * noise));
          tz = Math.max(-C.WALL_Z + 1.1, Math.min(-3.0, predZ - 0.45));
        } else if (b.z < -0.5) {
          // Defiende rebotes del blindex trasero en TODAS LAS FASES (también Fase 1!)
          tx = Math.max(-C.HW + 0.75, Math.min(C.HW - 0.75, b.x + b.vx * 0.24));
          tz = Math.max(-C.WALL_Z + 1.0, Math.min(-2.4, b.z + b.vz * 0.24));
        }
        if (this.phase >= 2 && b.isWeakBall && t.guardBrokenT <= 0 && !this.climaxDuel) t.smashWarn = 0.25;
        if (this.phase >= 2 && !(b.power && this.phase < 3) && Math.abs(tx - t.x) > 4.2 && t.dashCd <= 0 && t.guardBrokenT <= 0 && b.z < 2 && !onPuddle) {
          this.afterimages.push({ x: t.x, z: t.z, life: 0.35, maxLife: 0.35, color: this.phase >= 3 ? '#ffea00' : '#a855f7' });
          t.dashT = 0.17; t.dashCd = unstoppableSaiyan ? 1.1 : 2.0;
          t.dashVx = Math.sign(tx - t.x) * (unstoppableSaiyan ? 25.0 : 20.5);
          t.guard = Math.max(0, t.guard - 10); this._burst3D(t.x, 0.2, t.z, this.phase >= 3 ? '#ffea00' : '#c084fc', 10, 4.8);
        }
      }

      if (t.dashT > 0) { t.dashT -= dt; t.vx = t.dashVx; t.vz = 0; }
      else {
        const ultiShock = (b && b.power && b.lastHitter === 'PLAYER') ? (this.phase < 3 ? 0.78 : 0.88) : 1.0;
        const maxSpd = baseSpd * ultiShock * (t.guardBrokenT > 0 ? 0.56 : 1.0) * (onPuddle ? 0.62 : 1.0);
        const dx = tx - t.x, dz = tz - t.z, d = Math.hypot(dx, dz), grip = onPuddle ? 3.5 : 25;
        t.vx += ((d > 0.18 ? (dx / d) * Math.min(maxSpd, d * 5.8) : 0) - t.vx) * Math.min(1, grip * dt);
        t.vz += ((d > 0.18 ? (dz / d) * Math.min(maxSpd, d * 5.8) : 0) - t.vz) * Math.min(1, grip * dt);
        if (onPuddle && Math.hypot(t.vx, t.vz) > 2 && Math.random() < dt * 8) this._burst3D(t.x, 0.08, t.z, '#7dd3fc', 2, 2.2);
      }

      t.x = Math.max(-C.HW + 0.7, Math.min(C.HW - 0.7, t.x + t.vx * dt));
      t.z = Math.max(-C.WALL_Z + 0.7, Math.min(-1.6, t.z + t.vz * dt));
      t.moving = Math.hypot(t.vx, t.vz) > 0.6;
      if (t.moving) t.walk += dt * 11;
      t.swingSide = b.x >= t.x ? 1 : -1;
      t.pose = t.swing > 0 ? (t.hitPose || 'HIT_MID') : (t.moving ? 'RUN' : 'IDLE');
    }

    _serveTongas() {
      const t = this.tongas, b = this.ball;
      this.state = 'PLAY'; t.preServeAnim = null; t.serveTossActive = false;
      t.swing = 1.0; t.hitPose = 'HIT_MID'; t.contactFlash = 0.14;
      t.contactWorld = { x: b.x, y: b.y, z: b.z }; this.rally = 1;
      Object.assign(b, { held: false, lastHitter: 'BOSS', bouncesOnSide: 0, bouncedOpponent: false, wallRebounded: false, isWeakBall: false, bossPower: null, panaderoDropped: false, isGlassBreaker: false, isSuperServe: false, isFinisher: false, contrapared: false, element: null, wallBoost: false });
      const crossSide = this.serveSide;

      if (this.phase === 1) {
        b.color = '#e6ff3b';
        this._launchBallistic(crossSide * (3.4 + Math.random() * 2.2), 8.8, 1.38, -crossSide * 0.5, 0.42, 'slice');
        window.sfx.hit(false, 1, 'slice');
      } else {
        // Fase 2 y 3: 3 SAQUES FIRMA DISTINTOS DE TONGAS (espectaculares y ágiles SIN cinemáticas repetitivas!)
        const sIdx = (this._tongasServeCycle = (this._tongasServeCycle || 0) + 1) % 3;
        const isP3 = (this.phase === 3 && !this.climaxDuel);
        if (R3D.cam && R3D.cam.pulseZoom) R3D.cam.pulseZoom(isP3 ? 0.08 : 0.05, 0.24);

        if (sIdx === 0) {
          b.isSuperServe = isP3; b.color = isP3 ? '#dc2626' : '#a855f7'; b.element = isP3 ? 'fighting' : null;
          this._launchBallistic(crossSide * (5.6 + Math.random() * 2.4), 9.2, isP3 ? 0.84 : 0.98, -crossSide * 2.8, 0.28, 'topspin');
          
          this._burst3D(b.x, b.y, b.z, b.color, isP3 ? 22 : 14, 7.2);
          this._shake(isP3 ? 13 : 8, 0.24);
          window.sfx.power(isP3);
          if (isP3) this.epicVfx.push({ type: 'darkPulseBeam', x: t.x, z: t.z + 1.0, life: 0.52, maxLife: 0.52 });
        } else if (sIdx === 1) {
          b.isSuperServe = isP3; b.color = '#f59e0b'; b.serveFx = 'brock';
          this._launchBallistic(crossSide * (6.2 + Math.random() * 2.2), 9.9, isP3 ? 0.92 : 1.04, -crossSide * 3.6, 0.24, 'slice');
          this._burst3D(b.x, b.y, b.z, '#fbbf24', 18, 6.4);
          this.epicVfx.push({ type: 'panaderoVortex', x: t.x, y: 1.5, z: t.z + 0.6, life: 0.45, maxLife: 0.45 });
          this._shake(7, 0.18);
          window.sfx.hit(true, 3, 'slice');
        } else {
          b.isSuperServe = isP3; b.color = '#ff3838'; b.wallBoost = true;
          this._launchBallistic(crossSide * (C.HW - 0.85), 9.5, isP3 ? 0.82 : 0.94, crossSide * 3.8, 0.26, 'topspin');
          this._burst3D(b.x, b.y, b.z, '#ffea00', 20, 7.6);
          this.epicVfx.push({ type: 'motorBoost', x: t.x, y: 1.35, z: t.z + 0.5, life: 0.46, maxLife: 0.46 });
          this._shake(isP3 ? 12 : 8, 0.22);
          window.sfx.hit(true, 5, 'smash');
        }
      }
      this._triggerSplitStep(this.player);
      this.impactRings.push({ x: b.x, y: b.y, z: b.z, color: b.color, life: 0.32, maxLife: 0.32 });
    }

    _fireTongasPowerShot(openSide, isAwakening = false) {
      const t = this.tongas, b = this.ball;
      t.energy = 0; t.vx = 0; t.vz = 0;
      b.vx = 0; b.vy = 0; b.vz = 0;
      // PODERES CONSCIENTES DE LA POSICIÓN EN CANCHA:
      // - Si la pelota va al CENTRO (|x| < 3.6): Sol Perdido o Solo Spinetiano (puesta en escena central natural!)
      // - Si la pelota va a una PUNTA / VIDRIO LATERAL (|x| >= 3.6): Siempre Motorizado o Panadero Desencaramamelo desde ese flanco!
      const isCenterZone = Math.abs(b.x) < 3.6;
      const zonePool = isCenterZone ? ['apagon', 'spinetiano'] : ['motorizado', 'panadero'];
      let pool = zonePool.filter(k => k !== this._lastBossPower);
      if (!pool.length) pool = zonePool;
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      this._lastBossPower = chosen;

      const meta = {
        apagon:     { col: '#ff007f', sub: '🌑 PODER SECRETO',      title: 'APAGÓN: SOL PERDIDO!!',         mode: 'eyes'  },
        panadero:   { col: '#ff9f1a', sub: '🥐 TRAMPA CARAMELIZADA', title: 'PANADERO DESENCARAMAMELO!!',   mode: 'smash' },
        motorizado: { col: '#ff3838', sub: '🏍️ OVERDRIVE DE TONGAS', title: 'SIEMPRE MOTORIZADO!!',         mode: 'smash' },
        spinetiano: { col: '#c084fc', sub: '🎸 PODER DEL FUNDADOR',  title: 'SOLO SPINETIANO!!',            mode: 'smash' }
      }[chosen];

      window.sfx.power(true);
      this._triggerAnimeCutIn({ ...window.TONGAS_DATA, color: meta.col }, meta.sub, meta.title, 0.82, meta.mode, true);
      this.bossCine = { active: true, kind: chosen, t: 0, vfxSpawned: false, struck: false, openSide, isAwakening };
      this.state = 'BOSS_POWER_CINE';
    }

    _fireTongasSaiyanBreaker(openSide) {
      const t = this.tongas, b = this.ball;
      t.hitPose = 'AERIAL_SMASH'; t.contactFlash = 0.18; t.contactWorld = { x: b.x, y: b.y, z: b.z };
      t.jumpY = 0.16; t.jumpVy = 5.6;
      this._addFloorCrack(t.x, t.z, 2.2, '#dc2626'); this._shake(20, 0.42); this.blackoutT = Math.max(this.blackoutT, 1.05);
      this.epicVfx.push({ type: 'darkPulseBeam', x: t.x, z: t.z + 1.2, life: 0.95, maxLife: 0.95 });
      if (R3D.cam && R3D.cam.pulseZoom) R3D.cam.pulseZoom(0.10, 0.34);
      this._launchBallistic(openSide * (5.4 + Math.random() * 2.8), 15.0, 0.72, -openSide * 1.4, 0.26, 'topspin');
      Object.assign(b, { lastHitter: 'BOSS', bouncesOnSide: 0, bouncedOpponent: false, wallRebounded: false, isWeakBall: false, power: null, bossPower: null, isOverdrive: false, isFinisher: false, contrapared: false, isGlassBreaker: true, element: 'fighting', wallBoost: false, color: '#ff2a00' });
      this._queueCutIn({ charData: { ...window.TONGAS_DATA, color: '#ffea00' }, title: '¡SE ACABÓ TU SUERTE...!', dur: 0.44, mode: 'eyes', isSaiyan: true, onStart: () => window.sfx.eyeFlash() });
      this._queueCutIn({ charData: { ...window.TONGAS_DATA, color: '#ff2a00' }, sub: '💥 TONGAS ECLIPSE · ¡USÁ [E] PARA CHOCARLO! 💥', title: '¡¡PULSO UMBRÍO!!', dur: 0.56, mode: 'smash', isSaiyan: true, onStart: () => { window.sfx.power(true); this._shake(18, 0.35); } });
      this._triggerSplitStep(this.player);
      this.impactRings.push({ x: b.x, y: b.y, z: b.z, color: '#ff2a00', life: 0.42, maxLife: 0.42 });
      this._burst3D(b.x, b.y, b.z, '#ffea00', 22, 7.5);
    }

    _hitBallTongas(fromTeleport = false, counteredPlayerPower = false) {
      const t = this.tongas, b = this.ball, openSide = this.player.x >= 0 ? -1 : 1;
      t.swing = 1.0; t.contactFlash = 0.14; t.contactWorld = { x: b.x, y: b.y, z: b.z };
      t.hitPose = b.y < 0.65 ? 'HIT_LOW' : (b.y >= 1.85 ? 'AERIAL_SMASH' : 'HIT_MID');
      this.rally++; this.maxRally = Math.max(this.maxRally, this.rally);

      if ((b.serveFx === 'cesar' || (this.player.id === 'cesar' && b.element === 'fighting')) && this.phase < 3) {
        t.z = Math.max(-C.WALL_Z + 0.8, t.z - (b.serveFx === 'cesar' ? 2.4 : 1.2));
        t.guard = Math.max(0, t.guard - (b.serveFx === 'cesar' ? 30 : 14));
        
      }

      const finishBossBall = (col, hitstop = 0.032, heavy = false, style = 'normal') => {
        Object.assign(b, { lastHitter: 'BOSS', bouncesOnSide: 0, bouncedOpponent: false, wallRebounded: false, isWeakBall: false, power: null, bossPower: null, serveFx: null, isOverdrive: false, isGlassBreaker: false, isSuperServe: false, isFinisher: false, contrapared: false, fajaGrazed: false, element: null, wallBoost: false, color: col });
        this._triggerSplitStep(this.player);
        this.impactRings.push({ x: b.x, y: b.y, z: b.z, color: col, life: 0.28, maxLife: 0.28 });
        this.hitstop = hitstop; window.sfx.hit(heavy, this.rally, style);
        this._burst3D(b.x, b.y, b.z, col, heavy ? 14 : 8, heavy ? 5.8 : 4.5);
      };

      // Respuesta forzada realista si Tongas llega apurado arriba de la red tras un roce de faja
      if (b.fajaGrazed && this.phase < 3 && !b.power && t.z > -6.8 && Math.random() < 0.24) {
        const goLong = Math.random() < 0.42;
        this._launchBallistic(openSide * (3.2 + Math.random() * 4.5), goLong ? 22.4 : 11.0, goLong ? 0.72 : 1.38, openSide * -0.8, 0.55, goLong ? 'topspin' : 'lob');
        this._toast(goLong ? '💨 ¡SE LE FUE LARGA A TONGAS!' : '💦 ¡TONGAS LA SALVA JUSTITO!', '#ffea00', t.x, 2.7, t.z);
        finishBossBall('#fbbf24', 0.030, false, 'normal');
        return;
      }


      // 5) SAQUE TÁCTICO: si sacaste al cuerpo (0) o abierto al vidrio, Tongas devuelve forzado o más corto!
      const isServeReturn = (this.rally === 2);
      const jammedServe = isServeReturn && b.serveLaneTactic === 0;
      const wideServe = isServeReturn && Math.abs(b.serveLaneTactic || 0) === 1;
      if (this.phase === 1) {
        // Fase 1 inteligente y competitiva: castiga tu posición en cancha (globo si subís a red, dejada/ángulo si te quedás atrás)!
        const mem1 = this.aiMemory || { avgPlayerZ: 11.5 };
        const punishNetLob = (this.player.z < 7.4 && Math.random() < 0.76);
        const punishDeepDrop = (!punishNetLob && !jammedServe && this.player.z > 13.2 && Math.random() < 0.34);
        const doLob1 = punishNetLob || wideServe || Math.random() < 0.16 || b.serveFx === 'brock' || b.serveFx === 'fran';
        const retX = openSide * (jammedServe ? 2.8 : (punishDeepDrop ? (4.6 + Math.random() * 2.4) : (4.8 + Math.random() * 3.4)));
        const retZ = jammedServe ? 9.2 : (punishDeepDrop ? 6.4 : (doLob1 ? 14.4 : (12.8 + Math.random() * 2.2)));
        const retT = jammedServe ? 1.32 : (punishDeepDrop ? 1.08 : (doLob1 ? 1.72 : (1.10 - Math.min(0.22, this.rally * 0.018))));
        this._launchBallistic(retX, retZ, retT, openSide * (punishDeepDrop ? -2.4 : -1.4), doLob1 ? 3.7 : 0.42, doLob1 ? 'lob' : (punishDeepDrop ? 'slice' : 'topspin'));
        finishBossBall(doLob1 ? '#2ed573' : (punishDeepDrop ? '#38bdf8' : '#e6ff3b'), 0.024, !doLob1, punishDeepDrop ? 'slice' : 'normal'); return;
      }
      if (this.climaxDuel) {
        const doLobC = (this.player.z < 7.6 && Math.random() < 0.5) || Math.random() < 0.18;
        this._launchBallistic(openSide * (4.8 + Math.random() * 3.6), doLobC ? 12.6 : (13.4 + Math.random() * 1.4), doLobC ? 1.80 : (1.06 * Math.max(0.84, 1 - this.rally * 0.01)), openSide * -1.4, doLobC ? 3.2 : 0.44, doLobC ? 'lob' : 'topspin');
        finishBossBall('#38bdf8', 0.035, true); return;
      }
      if (this.phase === 3) {
        if (counteredPlayerPower || b.isWeakBall || this.rally >= 4 || (Math.hypot(b.x - t.x, b.z - t.z) < 1.8 && this.rally >= 2)) {
          if (Math.random() < 0.42) {
            // NUEVO PODER TIPO OSCURO: SOMBRA ABISAL (se divide en sombras + curva oscura!)
            t.hitPose = 'AERIAL_SMASH'; t.contactFlash = 0.18; t.jumpY = 0.14; t.jumpVy = 4.8;
            this.blackoutT = Math.max(this.blackoutT, 0.85);
            this._triggerAnimeCutIn({ ...window.TONGAS_DATA, color: '#a855f7' }, '🌑 TONGAS ECLIPSE · TIPO OSCURO 🌑', '¡¡SOMBRA ABISAL!!', 0.56, 'smash', true);
            this._launchBallistic(openSide * (6.4 + Math.random() * 2.2), 14.2, 0.82, -openSide * 5.8, 0.32, 'topspin');
            this.afterimages.push(
              { x: t.x - 2.2, z: t.z + 0.6, life: 0.85, maxLife: 0.85, color: '#a855f7' },
              { x: t.x + 2.2, z: t.z + 0.6, life: 0.85, maxLife: 0.85, color: '#a855f7' }
            );
            this.epicVfx.push({ type: 'eclipseSun', x: t.x, y: 3.8, z: t.z - 0.5, r: 3.2, life: 0.82, maxLife: 0.82 });
            [-1.0, -0.42, 0.58].forEach((m, i) => this.decoys.push({ x: b.x, y: b.y, z: b.z, vx: b.vx * m, vy: b.vy, vz: b.vz * 0.96, weave: (i % 2 === 0 ? 1 : -1) * 12, phase: i * 2.1, life: 1.15, maxLife: 1.15, color: '#a855f7' }));
            Object.assign(b, { lastHitter: 'BOSS', bouncesOnSide: 0, bouncedOpponent: false, wallRebounded: false, isWeakBall: false, power: null, bossPower: 'apagon', isOverdrive: false, isGlassBreaker: false, isSuperServe: false, isFinisher: false, contrapared: false, element: null, wallBoost: false, color: '#a855f7' });
            this._triggerSplitStep(this.player); window.sfx.power(true); this._shake(15, 0.30);
            return;
          }
          this._fireTongasSaiyanBreaker(openSide); return;
        }
        
        this._launchBallistic(openSide * (6.2 + Math.random() * 2.8), 13.8 + Math.random() * 1.2, (fromTeleport ? 0.88 : 0.94) * Math.max(0.80, 1 - this.rally * 0.012), -openSide * 2.4, 0.36, 'topspin');
        this._shake(9, 0.18); finishBossBall('#ffea00', 0.048, true, 'smash'); return;
      }

      const hypno = (b.power === 'poke');
      if (hypno) { t.stunT = 0.42; this._toast('✨ ¡ENCANTADO!', '#ff77cc', t.x, 2.5, t.z); }
      // DESPERTAR EXACTO EN 4-X: apenas llegás a 4 puntos, Tongas avisa que juega en serio y tira su 1er Ultimate cinemático!
      if (!this._awakeningPlayed && this.pScore >= 4) {
        this._awakeningPlayed = true;
        this.tongasBubble = { text: '¡Se terminó el calentamiento! ¡Ahora juego en serio!', timer: 3.2 };
        this._fireTongasPowerShot(openSide, true);
        return;
      }
      t.energy = Math.min(100, t.energy + 34);
      if (t.energy >= 100 && t.guardBrokenT <= 0 && !hypno) { this._fireTongasPowerShot(openSide, false); return; }

      const punish = b.isWeakBall && t.guardBrokenT <= 0 && !hypno;
      const doLob = !punish && ((this.player.z < 7.2 && Math.random() < 0.74) || wideServe || Math.random() < 0.16 || b.serveFx === 'brock');
      const doFake = !punish && !doLob && this.player.z > 13.0 && Math.random() < 0.28;
      const doDoubleWall = !punish && !doLob && !doFake && Math.random() < 0.42;
      const doDrop = !punish && !doLob && !doFake && !doDoubleWall && this.player.z > 13.2 && Math.random() < 0.22;

      let tx = openSide * (5.6 + Math.random() * 3.2), tz = t.z > -7.6 ? 10.6 : 14.4, baseT = t.z > -7.6 ? 0.88 : 1.02, shotType = 'topspin', col = '#ff4757', spin = openSide * -2.0;
      if (punish) { tx = openSide * (6.2 + Math.random() * 2.6); tz = 13.2; baseT = 0.80; col = '#ff3838'; t.jumpY = 0.14; t.jumpVy = 5.4; this._shake(11, 0.24); this._toast('💀 ¡CASTIGO DE TONGAS!', '#ff3838', t.x, 3.0, t.z); }
      else if (doFake) { t.jumpY = 0.14; t.jumpVy = 4.6; tx = openSide * (4.6 + Math.random() * 3.2); tz = 5.0; baseT = 1.16; shotType = 'slice'; col = '#38bdf8'; this._toast('😏 ¡FINTA DE TONGAS!', '#ffea00', t.x, 3.0, t.z); }
      else if (doDoubleWall) { tx = openSide * (C.HW - 0.85); tz = 10.0 + Math.random() * 3.4; baseT = 1.02; shotType = 'slice'; spin = openSide * 4.0; col = '#00f3ff'; }
      else if (doLob) { tx = openSide * (5.2 + Math.random() * 3.2); tz = 13.8; baseT = 1.85; shotType = 'lob'; }
      else if (doDrop) { tx = openSide * (4.8 + Math.random() * 3.4); tz = 5.2; baseT = 1.18; shotType = 'slice'; col = '#38bdf8'; }

      if (!doLob && !punish && t.guardBrokenT <= 0 && Math.random() < 0.36) t.rushNetT = 2.6;
      this._launchBallistic(tx, tz, baseT * Math.max(0.76, 1 - this.rally * 0.013) * (hypno ? 1.18 : 1), spin, (t.guardBrokenT > 0 || doLob) ? 3.2 : ((doDrop || doFake) ? 0.25 : 0.44), shotType);
      finishBossBall(col, punish ? 0.065 : 0.032, true, shotType === 'slice' ? 'slice' : (punish ? 'smash' : 'normal'));
    }

    _updateHazards(dt) {
      for (let i = this.hazards.length - 1; i >= 0; i--) {
        const h = this.hazards[i]; h.life -= dt;
        if (this.player.diveT <= 0 && Math.hypot(this.player.x - h.x, this.player.z - h.z) <= h.r) {
          this.player.slowT = this.player.id === 'brock' ? 0.24 : 0.50;
          if (this.player.moving && Math.random() < dt * 14) this._burst3D(this.player.x, 0.14, this.player.z, '#fbbf24', 3, 2.8);
        }
        if (h.life <= 0) this.hazards.splice(i, 1);
      }
    }

    _updateDecoys(dt) {
      for (let i = this.decoys.length - 1; i >= 0; i--) {
        const d = this.decoys[i];
        if (d.weave) { d.phase = (d.phase || 0) + dt * 11; d.vx += Math.sin(d.phase) * d.weave * dt; }
        d.x += d.vx * dt; d.y = Math.max(0.2, d.y + d.vy * dt); d.z += d.vz * dt; d.vy -= BASE_G * dt; d.life -= dt;
        if (Math.abs(d.x) > C.HW) d.vx *= -1;
        if (d.life <= 0) {
          if (d.kind === 'fairy') this.epicVfx.push({ type: 'starPop', x: d.x, y: Math.max(0.5, d.y), z: d.z, col: d.color, life: 0.42, maxLife: 0.42 });
          this.decoys.splice(i, 1);
        }
      }
    }

    _updateBall(dt) {
      const b = this.ball;
      if (b.held) return;
      b.trail.push({ x: b.x, y: b.y, z: b.z });
      if (b.trail.length > 13) b.trail.shift();

      const prevZ = b.z, g = b.effG || BASE_G;
      b.vx += b.spinX * dt; if (b.squashT > 0) b.squashT = Math.max(0, b.squashT - dt);
      b.x += b.vx * dt; b.z += b.vz * dt; b.vy -= g * dt; b.y += b.vy * dt;

      this._checkPowerMidFlight(prevZ, b);

      if ((prevZ > 0 && b.z <= 0) || (prevZ < 0 && b.z >= 0)) {
        const hitDir = Math.sign(b.vz || (prevZ > 0 ? -1 : 1));
        if (b.y < C.NET_H + 0.12) {
          this.netShake = 1.0; this.netTapeFlash = 1.0; this.netImpactX = b.x; this.netImpactY = Math.max(0.15, b.y); this.netImpactDir = hitDir;
          window.sfx.netCord(); b.squashT = 0.14;
          this._burst3D(b.x, Math.max(0.25, b.y), 0, '#f8fafc', 12, 4.6);

          if (b.y < C.NET_H - 0.10 && !b.power && !b.bossPower && !b.isFinisher) {
            b.z = prevZ > 0 ? 0.16 : -0.16;
            b.vz = -b.vz * 0.22; b.vx *= 0.25; b.vy = Math.max(0.6, Math.abs(b.vy) * 0.25);
            window.sfx.outCall();
            if (b.isServeShot && b.lastHitter === 'PLAYER' && this.rally === 1) {
              this.serveFaults = (this.serveFaults || 0) + 1;
              if (this.serveFaults < 2) {
                this._toast('❌ ¡RED! · 2do SAQUE', '#ffea00', b.x, 2.3, 0);
                this._resetBall('PLAYER'); this.state = 'SERVE'; this.freezeT = 0.65; return;
              } else {
                this._toast('❌ ¡DOBLE FALTA! (RED)', '#ff4757', b.x, 2.4, 0);
                this._scorePoint('BOSS'); return;
              }
            } else {
              const hitterWon = (b.lastHitter === 'BOSS');
              this._toast(hitterWon ? '✅ ¡RED DE TONGAS!' : '❌ ¡EN LA RED!', hitterWon ? '#2ed573' : '#ff4757', b.x, 2.3, 0);
              this._scorePoint(hitterWon ? 'PLAYER' : 'BOSS'); return;
            }
          } else {
            b.fajaGrazed = true;
            b.vx *= 0.62; b.vz *= 0.56; b.vy = Math.max(1.45, b.vy * 0.52 + 1.50);
            if (!b.power && !b.bossPower) {
              this._toast('🪢 ¡FAJA!', '#f8fafc', b.x, C.NET_H + 1.15, 0);
              if (b.lastHitter === 'PLAYER' && this.phase < 3 && this.tongas) this.tongas.hesitateT = Math.max(this.tongas.hesitateT || 0, 0.12);
            }
          }
        }
        if (b.lastHitter === 'PLAYER' && b.bouncedOpponent && prevZ < 0 && b.z >= 0) { this._toast('🔥 ¡LA TRAJISTE A TU CAMPO!', '#ffea00', b.x, 3.2, 0); window.sfx.crowdCheer(true); this._scorePoint('PLAYER'); return; }
        if (b.lastHitter === 'BOSS' && b.bouncedOpponent && prevZ > 0 && b.z <= 0) { this._toast('💀 ¡TONGAS LA TRAJO!', '#ff4757', b.x, 3.2, 0); this._scorePoint('BOSS'); return; }
        b.bouncesOnSide = 0; b.wallRebounded = false;
      }

      if (b.y <= 0) {
        b.y = 0; b.bouncesOnSide++; b.squashT = 0.14;
        const imp = Math.abs(b.vy); window.sfx.floor(imp / 10);
        const isWaterSplash = (b.element === 'water' && b.bouncesOnSide === 1);
        this.bounceMarks.push({ x: b.x, z: b.z, color: b.color, life: isWaterSplash ? 1.2 : 0.9, maxLife: isWaterSplash ? 1.2 : 0.9, splash: isWaterSplash });
        this._burst3D(b.x, 0.08, b.z, isWaterSplash ? '#7dd3fc' : '#e2c799', isWaterSplash ? 14 : 6, isWaterSplash ? 5.2 : 3.0);

        if (b.bouncesOnSide === 1 && b.isGlassBreaker) {
          this._addFloorCrack(b.x, b.z, 1.35, b.color); this._shake(12, 0.22);
        }
        if (b.bossPower === 'panadero' && !b.panaderoDropped && b.z > 0.5) {
          b.panaderoDropped = true; this.hazards.push({ x: b.x, z: b.z, r: 2.2, life: 7.5 });
          if (this.hazards.length > 3) this.hazards.shift();
          this._burst3D(b.x, 0.2, b.z, '#ff9f1a', 18, 6); this._toast('🥐 ¡CARAMELO EN PISTA!', '#ff9f1a', b.x, 2.0, b.z);
        }
        const onBoss = b.z < 0;
        if (b.isServeShot && b.lastHitter === 'PLAYER' && b.bouncesOnSide === 1 && onBoss) {
          b.isServeShot = false;
          const wrongBox = (b.z < -11.25) || (this.serveSide > 0 ? b.x > 0.25 : b.x < -0.25);
          if (wrongBox) {
            window.sfx.outCall();
            this.serveFaults = (this.serveFaults || 0) + 1;
            if (this.serveFaults < 2) {
              this._toast('❌ ¡FALTA DE SAQUE! · 2do SAQUE', '#ffea00', b.x, 2.4, b.z);
              this._resetBall('PLAYER'); this.state = 'SERVE'; this.freezeT = 0.65; return;
            } else {
              this._toast('❌ ¡DOBLE FALTA!', '#ff4757', b.x, 2.5, b.z);
              this._scorePoint('BOSS'); return;
            }
          } else {
            this.serveFaults = 0;
          }
        }
        if (b.lastHitter === 'PLAYER' && onBoss) { b.bouncedOpponent = true; if (b.bouncesOnSide === 1) this._triggerPowerBounceEffects(b); }
        if (b.lastHitter === 'BOSS' && !onBoss) b.bouncedOpponent = true;
        if (b.bouncesOnSide >= 2) { this._scorePoint(onBoss ? 'PLAYER' : 'BOSS'); return; }

        if (b.power === 'cesar' && b.bouncesOnSide === 1 && onBoss) {
          // ULTI CÉSAR (LUCHA): rompe el piso y se clava SIN REBOTE (si Tongas no la agarró de aire, muere en el cráter!)
          b.vy = 0.55; b.vx *= 0.14; b.vz *= 0.14;
          this._toast('💥 ¡¡CRÁTER SIN REBOTE!!', '#ffffff', b.x, 2.8, b.z);
        } else if (b.power === 'brock' && b.bouncesOnSide === 1) { b.vy = 2.4; b.vx *= 0.72; b.vz *= 0.74; }
        else if (b.shotType === 'slice' || b.serveFx === 'brock') { b.vy = Math.max(1.75, imp * (b.serveFx === 'brock' ? 0.34 : 0.38)); b.vx *= 0.88; b.vz *= 0.90; }
        else if (!b.leafBreakDone) { b.vy = Math.max(5.0, imp * 0.74); b.vx *= 0.92; b.vz *= 0.92; }
        b.effG = BASE_G; b.squashT = 0.09;
      }

      if (b.x <= -C.HW + 0.25 || b.x >= C.HW - 0.25) {
        const isL = b.x < 0;
        const sIn = Math.abs(b.vx), az = Math.abs(b.z);
        const stepZ1 = C.STEP_Z1 || 14.2, stepZ2 = C.STEP_Z2 || 9.8, stepGH = C.STEP_GLASS_H || 2.1, fenceH = C.FENCE_H || 3.2;
        const hitFence = (az < stepZ2) || (az < stepZ1 && b.y > stepGH);

        if (b.bouncedOpponent && b.y > fenceH) {
          if (b.lastHitter === 'PLAYER' && b.z < 0 && (this.phase < 3 || this.climaxDuel)) {
            window.sfx.crowdCheer(true); this._shake(14, 0.30);
            this._burst3D(b.x, b.y, b.z, '#ffea00', 24, 8);
            this._toast('🚀 ¡¡LA SACASTE POR TRES!!', '#ffea00', b.x * 0.7, 3.4, b.z);
            this._scorePoint('PLAYER'); return;
          }
          if (b.lastHitter === 'BOSS' && b.z > 0) {
            this._toast('💀 ¡TONGAS LA SACÓ POR TRES!', '#ff4757', b.x * 0.7, 3.4, b.z);
            this._scorePoint('BOSS'); return;
          }
        }

        b.x = isL ? (-C.HW + 0.25) : (C.HW - 0.25);

        if (b.lastHitter === 'PLAYER' && b.z < -0.25 && !b.bouncedOpponent) {
          window.sfx.wall(sIn / 8, hitFence); window.sfx.outCall();
          this.wallRipples.push({ x: isL ? -C.HW : C.HW, y: b.y, z: b.z, side: isL ? 'left' : 'right', color: '#ff3838', life: 0.55, maxLife: 0.55 });
          this._toast(hitFence ? '❌ ¡MALA! REJA DIRECTA' : '❌ ¡MALA! CRISTAL DIRECTO', '#ff4757', b.x, 2.4, b.z);
          this._scorePoint('BOSS'); return;
        }
        if (b.lastHitter === 'BOSS' && b.z > 0.25 && !b.bouncedOpponent && !b.isGlassBreaker) {
          window.sfx.wall(sIn / 8, hitFence); window.sfx.outCall();
          this.wallRipples.push({ x: isL ? -C.HW : C.HW, y: b.y, z: b.z, side: isL ? 'left' : 'right', color: '#2ed573', life: 0.55, maxLife: 0.55 });
          this._toast(hitFence ? '✅ ¡MALA DE TONGAS! (REJA)' : '✅ ¡MALA DE TONGAS! (CRISTAL)', '#2ed573', b.x, 2.4, b.z);
          this._scorePoint('PLAYER'); return;
        }

        if (hitFence && this.rally === 1 && b.bouncedOpponent && az < 8.6) {
          window.sfx.wall(sIn / 8, true); window.sfx.outCall();
          this.wallRipples.push({ x: isL ? -C.HW : C.HW, y: b.y, z: b.z, side: isL ? 'left' : 'right', color: '#fbbf24', life: 0.55, maxLife: 0.55 });
          const pServed = b.lastHitter === 'PLAYER';
          this._toast(pServed ? '❌ ¡FALTA! SAQUE A LA REJA' : '✅ ¡FALTA DE TONGAS! (REJA)', pServed ? '#ff4757' : '#2ed573', b.x, 2.4, b.z);
          this._scorePoint(pServed ? 'BOSS' : 'PLAYER'); return;
        }

        const boost = b.cableBoost || b.wallBoost || b.bossPower === 'motorizado';
        if (hitFence) {
          b.vx = (isL ? 1 : -1) * Math.max(4.0, sIn * (boost ? 1.05 : 0.72));
          b.vz = b.vz * (0.68 + Math.random() * 0.48) + (Math.random() - 0.5) * 5.2;
          b.vy = Math.max(3.2, Math.abs(b.vy) * 0.75 + (Math.random() - 0.2) * 2.4);
          b.spinX *= -0.35; b.squashT = 0.12;
          window.sfx.wall(sIn / 8, true);
          this.wallRipples.push({ x: isL ? -C.HW : C.HW, y: b.y, z: b.z, side: isL ? 'left' : 'right', color: '#fbbf24', life: 0.5, maxLife: 0.5 });
          this._burst3D(b.x, b.y, b.z, '#fbbf24', 12, 5.8);
          
        } else {
          b._hitSideWall = true; b.squashT = 0.12;
          if (b.bossPower === 'motorizado' || b.power) {
            this._addGlassCrack(isL ? -C.HW : C.HW, Math.max(0.8, b.y), b.z, isL ? 'left' : 'right', true);
            this._burst3D(b.x, b.y, b.z, b.bossPower === 'motorizado' ? '#ffea00' : '#e0f2fe', 20, 7.6);
            this._shake(b.power ? 12 : 8, 0.20);
          }
          b.vx = (isL ? 1 : -1) * Math.max(4.8, sIn * (b.bossPower === 'motorizado' ? 1.48 : (boost ? 1.32 : 0.86)));
          if (b.wallBoost) { b.element = 'grass'; b.color = '#2ed573'; }
          b.vz *= 0.94; b.spinX *= -0.45; b.squashT = 0.11;
          window.sfx.wall(sIn / 8, false);
          this.wallRipples.push({ x: isL ? -C.HW : C.HW, y: b.y, z: b.z, side: isL ? 'left' : 'right', color: b.bossPower === 'motorizado' ? '#ff3838' : (boost ? '#2ed573' : '#00f3ff'), life: 0.5, maxLife: 0.5 });
          this._burst3D(b.x, b.y, b.z, boost ? '#2ed573' : b.color, boost ? 16 : 10, 5.2);
        }
      }

      const wRest = b.shotType === 'slice' ? 0.46 : 0.66;
      if (b.z >= C.WALL_Z - 0.25) {
        b.z = C.WALL_Z - 0.25; const sIn = Math.abs(b.vz); b.squashT = 0.10;
        if (b.contrapared && b.lastHitter === 'PLAYER') {
          b.contrapared = false; window.sfx.contrapared();
          this.wallRipples.push({ x: b.x, y: b.y, z: C.WALL_Z, side: 'back', color: '#ffea00', life: 0.55, maxLife: 0.55 });
          this._launchBallistic(Math.max(-C.HW + 1.4, Math.min(C.HW - 1.4, -this.tongas.x * 0.6)), -14.8, 1.65, 0, 3.6, 'lob');
          this._toast('🧱 ¡CONTRAPARED ARGENTINA!', '#ffea00', b.x, 2.4, C.WALL_Z - 1.6);
          this._burst3D(b.x, b.y, C.WALL_Z, '#00f3ff', 14, 5.2); return;
        }
        if (b.isGlassBreaker) {
          window.sfx.glassShatter(); this._shake(22, 0.50);
          this._burst3D(b.x, Math.max(0.8, b.y), C.WALL_Z, '#e0f7ff', 32, 9.5);
          this._burst3D(b.x, Math.max(0.8, b.y), C.WALL_Z, '#ff3838', 18, 7.5);
          this._toast('💥 ¡¡PAFFFF!! ¡REVENTÓ TU CRISTAL!', '#ff3838', b.x, 2.8, C.WALL_Z - 2); this._scorePoint('BOSS'); return;
        }
        if (b.lastHitter === 'BOSS' && !b.bouncedOpponent) {
          window.sfx.wall(sIn / 9, false); window.sfx.outCall();
          this._toast('✅ ¡LARGA DE TONGAS! (OUT)', '#2ed573', b.x, 2.4, C.WALL_Z - 1.5); this._scorePoint('PLAYER'); return;
        }
        window.sfx.wall(sIn / 10, false); this.wallRipples.push({ x: b.x, y: b.y, z: C.WALL_Z, side: 'back', color: '#00f3ff', life: 0.50, maxLife: 0.50 });
        if (!b.wallRebounded) {
          b.wallRebounded = true; if (b.lastHitter === 'BOSS') b.bouncedOpponent = true;
          b.vz = -sIn * wRest; b.vy = Math.max(b.vy * 0.88, Math.min(6.0, sIn * 0.36)); b.vx *= 0.88;
          
        } else { this._scorePoint('BOSS'); return; }
      } else if (b.z <= -C.WALL_Z + 0.25) {
        b.z = -C.WALL_Z + 0.25; const sIn = Math.abs(b.vz); b.squashT = 0.10;
        const backFence = b.y > (C.GLASS_H || 3.2);
        if (b.lastHitter === 'PLAYER' && !b.bouncedOpponent && !b.isOverdrive) {
          window.sfx.wall(sIn / 9, backFence); window.sfx.outCall();
          this.wallRipples.push({ x: b.x, y: b.y, z: -C.WALL_Z, side: 'back', color: '#ff3838', life: 0.55, maxLife: 0.55 });
          this._toast('❌ ¡LARGA AL FONDO! (OUT)', '#ff4757', b.x, 2.5, -C.WALL_Z + 1.5); this._scorePoint('BOSS'); return;
        }
        if (b.isOverdrive && b.bouncesOnSide >= 1 && (this.phase < 3 || this.climaxDuel)) {
          window.sfx.glassShatter(); this._addGlassCrack(b.x, b.y, -C.WALL_Z, 'back', false); this._shake(20, 0.45);
          this._burst3D(b.x, Math.max(1.0, b.y), -C.WALL_Z, '#e0f7ff', 26, 8.5);
          this._toast('🚀 ¡POR TRES IMPARABLE!', '#ffea00', b.x, 3.2, -C.WALL_Z);
          window.sfx.crowdCheer(true); this._scorePoint('PLAYER'); return;
        }
        window.sfx.wall(sIn / 10, backFence); this.wallRipples.push({ x: b.x, y: b.y, z: -C.WALL_Z, side: 'back', color: backFence ? '#fbbf24' : '#ff2a85', life: 0.48, maxLife: 0.48 });
        if (!backFence && b.power) {
          this._addGlassCrack(b.x, Math.max(0.7, b.y), -C.WALL_Z, 'back', true);
          this._burst3D(b.x, Math.max(0.7, b.y), -C.WALL_Z, '#e0f2fe', 16, 6.8);
        }
        if (!b.wallRebounded) {
          b.wallRebounded = true; if (b.lastHitter === 'PLAYER') b.bouncedOpponent = true;
          b.vz = sIn * wRest; b.vy = Math.max(b.vy * 0.88, Math.min(6.0, sIn * 0.36)); b.vx *= 0.88;
        } else { this._scorePoint('PLAYER'); return; }
      }

      if (b.lastHitter === 'PLAYER' && b.z < -0.5 && b.y < 3.1 && this.tongas.stunT <= 0) {
        const reach = this.tongas.guardBrokenT > 0 ? 1.75 : (this.phase === 3 && !this.climaxDuel ? 3.2 : 2.8);
        if (Math.hypot(b.x - this.tongas.x, b.z - this.tongas.z) <= reach) this._hitBallTongas(false, false);
      }
    }

    _scorePoint(winner) {
      this.hazards = []; this.decoys = []; this.blackoutT = 0; this.clash.active = false; this.serveFaults = 0;
      const T = window.TONGAS_DATA;
      if (winner === 'PLAYER') {
        if (this.climaxDuel && !this.player.finisherReady) {
          this._chargeClimaxAscension(24); this.server = 'PLAYER'; this.crowdExcite = 1.0; window.sfx.point(true);
          this._toast(`🔥 ¡VENTAJA ${this.heroCfg.name}! (+ASCENSIÓN)`, '#2ed573', 0, 3.3, 0);
          this.tongasBubble = { text: '¡Todavía sigo acá! ¡Dame más!', timer: 2.2 };
        } else {
          this.pScore++; this.server = 'PLAYER';
          if (!this.climaxDuel && this.ultUnlocked) this.player.energy = Math.min(100, this.player.energy + 8);
          this.tongas.guard = Math.min(100, this.tongas.guard + 42);
          if (this.phase === 2) this.tongas.energy = Math.min(100, this.tongas.energy + 35);
          this.crowdExcite = 1.0; window.sfx.point(true);
          this._toast(`🎾 ¡PUNTO ${this.heroCfg.name}! (${this.pScore} - ${this.bScore})`, '#2ed573', 0, 3.3, 0);
          this.tongasBubble = { text: T.tauntPlayerScore[this.pScore % T.tauntPlayerScore.length], timer: 2.3 };
        }
      } else {
        this.bScore++; this.server = 'BOSS';
        if (this.phase === 2) this.tongas.energy = Math.min(100, this.tongas.energy + 18);
        window.sfx.point(false);
        this._toast(`💀 PUNTO TONGAS (${this.pScore} - ${this.bScore})`, '#ff4757', 0, 3.3, 0);
        this.tongasBubble = { text: T.tauntBossScore[this.bScore % T.tauntBossScore.length], timer: 2.3 };
      }

      const isFinalPt = this._isBossWinScore();
      if (isFinalPt) this.slowMo = 0.65;
      this._shake(isFinalPt ? 16 : 10, 0.30);
      if (this.rally >= 10 && this.replayBuf.length > 24 && !isFinalPt) {
        this._ultiPointWindow = 0;
        this.replay = { active: true, idx: 0, timer: 0, frames: this.replayBuf.slice(), winner };
        this.state = 'REPLAY';
        this.freezeT = 1.6;
      } else {
        this.state = 'POINT'; this.freezeT = isFinalPt ? 1.65 : 1.35;
      }
    }

    _isBossWinScore() { return (this.bScore >= WIN_SCORE && this.bScore - this.pScore >= 2); }
    _checkMatchEnd() { if (this._isBossWinScore()) { this._openEndOverlay(false); return true; } return false; }

    _openEndOverlay(pWon) {
      this.state = 'END'; this.finaleCine.active = false; window.sfx.stopMusic();
      if (pWon) window.sfx.crowdCheer(true);
      document.getElementById('end-title').textContent = pWon ? '🏆 ¡GANASTE EL FRAGMENTO!' : '💀 TONGAS ECLIPSE TE BAILÓ';
      document.getElementById('end-title').style.color = pWon ? '#2ed573' : '#ff4757';
      document.getElementById('end-score').textContent = `${this.pScore} - ${this.bScore}`;
      document.getElementById('end-quote').textContent = pWon ? '“La verdad... te dejé ganar para ver si estaban listos. Pero quiero revancha YA.”' : window.TONGAS_DATA.winQuote;
      const mins = Math.floor(this.matchTime / 60), secs = String(Math.floor(this.matchTime % 60)).padStart(2, '0');
      document.getElementById('end-stats').textContent = `Rally Máx: ${this.maxRally} golpes · Max Power: ${this.perfectHits} · Duración: ${mins}:${secs}`;
      document.getElementById('end-overlay').classList.remove('hidden');
    }

    _getReticleAlpha() {
      if (!this.ball || this.ball.lastHitter === 'PLAYER') return 0;
      if (this.phase >= 3 || this.ball.bossPower || this.ball.isSuperServe || this.ball.isGlassBreaker) return 0;
      return this.phase === 2 ? 0.36 : 1.0;
    }

    _render() {
      const dpr = this.dpr || 1;
      const W = this.W || canvas.width, H = this.H || canvas.height;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const sc = R3D.beginScene ? R3D.beginScene(ctx, W, H) : { ctx, W, H };
      const sCtx = sc.ctx, sW = sc.W, sH = sc.H;
      const endScene = () => { if (R3D.endScene) R3D.endScene(ctx, W, H); };

      R3D.drawBackdrop(sCtx, sW, sH, this.time, this.phase, this.crowdExcite, this.climaxDuel);
      if (this.state === 'SELECT') { endScene(); return; }

      if (this.state === 'DEV') {
        R3D.drawCourt3D(sCtx, sW, sH, this.wallRipples, this.skidMarks, this.bounceMarks, this.floorCracks, this.glassCracks, this.time, this.bossPuddles);
        const hasBall = !!(this.ball && this.ball.y > -2 && !this.dev.lineup);
        const franHov = !!(this.player && this.player.id === 'fran' && (this.player.franPreStage === 'hover' || this.player.serveTossActive));
        const devBallOpts = { reticleAlpha: 0, psychicPreServe: franHov };

        if (hasBall && this.ball.z < 0) R3D.drawBall3D(sCtx, this.ball, this.decoys, null, sW, sH, this.time, devBallOpts);
        R3D.drawNet3D(sCtx, sW, sH, this.netShake, this.netImpactX, this.netImpactY, this.netImpactDir);
        R3D.drawAfterimages3D(sCtx, this.afterimages, sW, sH);

        if (this.dev.lineup) {
          for (const e of this.dev.lineupEnts) R3D.drawCharacter3D(sCtx, e, sW, sH, 'back', e.id !== 'tongas', this.time);
        } else {
          const isBossDev = (this.dev.charId === 'tongas' || this.dev.charId === 'supertongas');
          R3D.prepareCharacterRig(this.player, 'back', !isBossDev, this.time);
          const attached = (hasBall && this.ball.z >= 0) ? { ball: this.ball, decoys: this.decoys, landing: null, opts: devBallOpts } : null;
          R3D.drawCharacter3D(sCtx, this.player, sW, sH, 'back', !isBossDev, this.time, attached);
        }

        R3D.drawEpicPowerVFX3D(sCtx, this.epicVfx, sW, sH, this.time, 'fg');
      R3D.drawImpactRings3D(sCtx, this.impactRings, sW, sH);
        for (const pt of this.particles) {
          const pp = R3D.cam.project(pt.x, pt.y, pt.z, sW, sH); if (!pp) continue;
          sCtx.save(); sCtx.globalAlpha = Math.max(0, pt.life / pt.maxLife); sCtx.fillStyle = pt.color;
          sCtx.beginPath(); sCtx.arc(pp.x, pp.y, Math.max(1.2, (pp.scale / 54) * pt.size), 0, Math.PI * 2); sCtx.fill(); sCtx.restore();
        }
        endScene();

        if (this.dev.lineup) {
          for (const e of this.dev.lineupEnts) {
            const lp = R3D.cam.project(e.x, 2.35, e.z, W, H);
            if (lp) {
              ctx.save(); ctx.textAlign = 'center'; ctx.font = '900 12px "Orbitron", sans-serif';
              ctx.fillStyle = '#070514'; ctx.fillText(e.name, lp.x + 1, lp.y + 1);
              ctx.fillStyle = e.color || '#ffea00'; ctx.fillText(e.name, lp.x, lp.y); ctx.restore();
            }
          }
        }
        ctx.textAlign = 'center';
        for (const ts of this.toasts) {
          const tp = R3D.cam.project(ts.x, ts.y, ts.z, W, H); if (!tp) continue;
          ctx.save(); ctx.globalAlpha = Math.min(1, ts.life * 2); ctx.font = '900 18px "Orbitron", sans-serif';
          ctx.fillStyle = '#070514'; ctx.fillText(ts.text, tp.x + 2, tp.y + 2);
          ctx.fillStyle = ts.color; ctx.fillText(ts.text, tp.x, tp.y); ctx.restore();
        }
        R3D.drawAnimeCutInCanvas(ctx, W, H, this.cutIn);
        return;
      }

      const heroView = 'back';
      R3D.prepareCharacterRig(this.tongas, 'front', false, this.time);
      R3D.prepareCharacterRig(this.player, heroView, true, this.time);
      R3D.drawCourt3D(sCtx, sW, sH, this.wallRipples, this.skidMarks, this.bounceMarks, this.floorCracks, this.glassCracks, this.time, this.bossPuddles);

      if (this.state === 'SERVE' && this.server === 'PLAYER') {
        const sAim = this._getServeAim();
        R3D.drawServeAim3D(sCtx, this.player, sAim.tx, sAim.tz, this.player.arch.elemCol, this.serveSide, sW, sH, this.time);
      }

      if (this.state === 'PLAY' && this.player.charge > 0.03) {
        const ix = ((this.keys['KeyD'] || this.keys['ArrowRight']) ? 1 : 0) - ((this.keys['KeyA'] || this.keys['ArrowLeft']) ? 1 : 0);
        const iz = ((this.keys['KeyS'] || this.keys['ArrowDown']) ? 1 : 0) - ((this.keys['KeyW'] || this.keys['ArrowUp']) ? 1 : 0);
        const aim = this._getAimTarget(this.player.chargeType, ix, iz);
        const col = this.player.chargeType === 'slice' ? '#38bdf8' : (this.player.chargeType === 'lob' ? '#2ed573' : this.player.color);
        R3D.drawAimMarker3D(sCtx, this.player, aim.tx, aim.tz, col, this.player.charge, this.player.chargeType === 'lob', sW, sH, aim.isOutRisk);
      }


      if ((this.state === 'INTRO' || this.state === 'DIALOGUE') && R3D.drawCenterCrystal) {
        R3D.drawCenterCrystal(sCtx, sW, sH, this.time);
      }

      for (const hz of this.hazards) {
        const hp = R3D.cam.project(hz.x, 0.02, hz.z, sW, sH); if (!hp) continue;
        const r = (hp.scale / 54) * hz.r * 28;
        const fade = Math.min(1, hz.life * 0.9);
        const pulse = 1 + Math.sin(this.time * 5 + hz.x) * 0.04;
        sCtx.save();
        sCtx.globalAlpha = fade * 0.94;
        // Charco espeso de caramelo opaco con contorno toffee oscuro y brillo glaseado!
        const cg = sCtx.createRadialGradient(hp.x, hp.y, r * 0.10, hp.x, hp.y, r * pulse);
        cg.addColorStop(0, '#fef08a');
        cg.addColorStop(0.38, '#f59e0b');
        cg.addColorStop(0.78, '#b45309');
        cg.addColorStop(1, '#78350f');
        sCtx.fillStyle = cg;
        sCtx.strokeStyle = '#451a03'; sCtx.lineWidth = 2.6;
        sCtx.beginPath(); sCtx.ellipse(hp.x, hp.y, r * pulse, r * 0.42 * pulse, 0, 0, Math.PI * 2); sCtx.fill(); sCtx.stroke();
        sCtx.strokeStyle = '#fde047'; sCtx.lineWidth = 1.8;
        sCtx.beginPath(); sCtx.ellipse(hp.x, hp.y, r * 0.84, r * 0.34, 0, 0, Math.PI * 2); sCtx.stroke();
        sCtx.fillStyle = 'rgba(255, 251, 235, 0.72)';
        sCtx.beginPath(); sCtx.ellipse(hp.x - r * 0.26, hp.y - r * 0.10, r * 0.26, r * 0.08, -0.2, 0, Math.PI * 2); sCtx.fill();
        sCtx.restore();
      }

      const landing = this.state === 'PLAY' ? this._predictLanding() : null;
      const franHovering = !!(this.player && this.player.id === 'fran' && (this.player.franPreStage === 'hover' || this.player.serveTossActive));
      const ballOpts = { reticleAlpha: this._getReticleAlpha(), psychicSense: !!(this.player && this.player.id === 'fran'), psychicPreServe: franHovering };
      const showBall = (this.state !== 'INTRO' && this.state !== 'DIALOGUE');
      const ballOnBoss = !!(showBall && this.ball && this.ball.z < 0);

      // Capa trasera de poderes colosales (Sol Perdido, Medialuna Panadero, Escenario Spinetiano) DETRÁS de Tongas!
      R3D.drawEpicPowerVFX3D(sCtx, this.epicVfx, sW, sH, this.time, 'bg');
      R3D.drawAfterimages3D(sCtx, this.afterimages, sW, sH);
      R3D.drawCharacter3D(sCtx, this.tongas, sW, sH, 'front', false, this.time, ballOnBoss ? { ball: this.ball, decoys: this.decoys, landing, opts: ballOpts } : null);

      if (this.blackoutT > 0) {
        sCtx.fillStyle = `rgba(3, 1, 12, ${Math.min(0.86, this.blackoutT * 0.88).toFixed(2)})`;
        sCtx.fillRect(0, 0, sW, sH);
      } else if (this.spinetianoTintT > 0) {
        const spA = Math.min(0.62, this.spinetianoTintT * 0.34);
        const sg = sCtx.createRadialGradient(sW * 0.5, sH * 0.36, sW * 0.08, sW * 0.5, sH * 0.5, sW * 0.76);
        sg.addColorStop(0, `rgba(244, 114, 182, ${(spA * 0.45).toFixed(2)})`);
        sg.addColorStop(0.55, `rgba(76, 29, 149, ${(spA * 0.78).toFixed(2)})`);
        sg.addColorStop(1, `rgba(12, 4, 34, ${spA.toFixed(2)})`);
        sCtx.fillStyle = sg; sCtx.fillRect(0, 0, sW, sH);
      } else if (this.panaderoTintT > 0) {
        const paA = Math.min(0.36, this.panaderoTintT * 0.22);
        const pg = sCtx.createRadialGradient(sW * 0.5, sH * 0.30, sW * 0.08, sW * 0.5, sH * 0.5, sW * 0.78);
        pg.addColorStop(0, `rgba(253, 224, 71, ${(paA * 0.40).toFixed(2)})`);
        pg.addColorStop(0.55, `rgba(180, 83, 9, ${(paA * 0.72).toFixed(2)})`);
        pg.addColorStop(1, `rgba(38, 14, 4, ${paA.toFixed(2)})`);
        sCtx.fillStyle = pg; sCtx.fillRect(0, 0, sW, sH);
      }
      if (this.ultiAtmo && this.ultiAtmo.t > 0) {
        const ak = this.ultiAtmo.kind, aa = Math.min(1, this.ultiAtmo.t * 1.15);
        sCtx.save();
        if (ak === 'poke') {
          sCtx.fillStyle = `rgba(10, 8, 36, ${(0.52 * aa).toFixed(2)})`;
          sCtx.fillRect(0, 0, sW, sH);
          sCtx.fillStyle = '#fff9db';
          for (let i = 0; i < 28; i++) {
            const sx = ((i * 197 + 43) % 1000) * 0.001 * sW;
            const sy = ((i * 131 + 29) % 520) * 0.001 * sH;
            const sr = 1.5 + ((i % 3) + Math.sin(this.time * 8 + i)) * 0.9;
            sCtx.globalAlpha = aa * (0.55 + 0.40 * Math.sin(this.time * 9 + i));
            sCtx.beginPath(); sCtx.arc(sx, sy, Math.max(0.8, sr), 0, Math.PI * 2); sCtx.fill();
          }
        } else if (ak === 'fran') {
          const fg = sCtx.createRadialGradient(sW * 0.5, sH * 0.45, sW * 0.08, sW * 0.5, sH * 0.5, sW * 0.72);
          fg.addColorStop(0, `rgba(168, 85, 247, ${(0.18 * aa).toFixed(2)})`);
          fg.addColorStop(1, `rgba(12, 6, 38, ${(0.58 * aa).toFixed(2)})`);
          sCtx.fillStyle = fg; sCtx.fillRect(0, 0, sW, sH);
        } else if (ak === 'cesar') {
          const cg = sCtx.createRadialGradient(sW * 0.5, sH * 0.55, sW * 0.14, sW * 0.5, sH * 0.5, sW * 0.68);
          cg.addColorStop(0, 'rgba(255, 255, 255, 0)');
          cg.addColorStop(1, `rgba(153, 27, 27, ${(0.42 * aa).toFixed(2)})`);
          sCtx.fillStyle = cg; sCtx.fillRect(0, 0, sW, sH);
        } else if (ak === 'brock') {
          const bg = sCtx.createLinearGradient(0, sH * 0.35, 0, sH);
          bg.addColorStop(0, 'rgba(0, 229, 255, 0)');
          bg.addColorStop(1, `rgba(0, 180, 216, ${(0.34 * aa).toFixed(2)})`);
          sCtx.fillStyle = bg; sCtx.fillRect(0, 0, sW, sH);
        } else if (ak === 'randy') {
          sCtx.strokeStyle = `rgba(46, 213, 115, ${(0.45 * aa).toFixed(2)})`;
          sCtx.lineWidth = 2.2;
          for (let i = 0; i < 14; i++) {
            const ang = (Math.PI * 2 * i) / 14 + Math.sin(this.time * 6) * 0.05;
            sCtx.beginPath();
            sCtx.moveTo(sW * 0.5 + Math.cos(ang) * sW * 0.36, sH * 0.5 + Math.sin(ang) * sH * 0.34);
            sCtx.lineTo(sW * 0.5 + Math.cos(ang) * sW * 0.65, sH * 0.5 + Math.sin(ang) * sH * 0.65);
            sCtx.stroke();
          }
        }
        sCtx.restore();
      }
      if (this.ultiTint && this.ultiTint.t > 0) {
        sCtx.save();
        sCtx.globalAlpha = Math.min(0.28, this.ultiTint.t * 0.36);
        sCtx.fillStyle = this.ultiTint.col || '#ffffff';
        sCtx.fillRect(0, 0, sW, sH);
        sCtx.restore();
      }

      R3D.drawNet3D(sCtx, sW, sH, this.netShake, this.netImpactX, this.netImpactY, this.netImpactDir);
      R3D.drawCharacter3D(sCtx, this.player, sW, sH, heroView, true, this.time, (showBall && !ballOnBoss && this.ball) ? { ball: this.ball, decoys: this.decoys, landing, opts: ballOpts } : null);
      R3D.drawEpicPowerVFX3D(sCtx, this.epicVfx, sW, sH, this.time, 'fg');
      R3D.drawImpactRings3D(sCtx, this.impactRings, sW, sH);

      if (this.state === 'SERVE' && this.server === 'PLAYER' && this.serveStep === 'TOSS') {
        const arch = this.player.arch;
        const maxH = arch.dropG ? (25 / (2 * BASE_G * arch.dropG)) : 1.5;
        const norm = this.player.id === 'fran'
          ? (0.5 - 0.5 * Math.cos(this.franTossT * 3.6))
          : (this.serveDropBounced ? Math.max(0, Math.min(1, this.ball.y / Math.max(1.0, maxH * 0.92))) : 0.12);
        R3D.drawServeGauge3D(sCtx, this.player, this.ball, sW, sH, { norm, sweetStart: arch.sweet, color: arch.elemCol, label: arch.serveLbl, maxLabel: `MAX ${arch.serveLbl}!` });
      }

      for (const pt of this.particles) {
        const pp = R3D.cam.project(pt.x, pt.y, pt.z, sW, sH); if (!pp) continue;
        sCtx.save(); sCtx.globalAlpha = Math.max(0, pt.life / pt.maxLife); sCtx.fillStyle = pt.color;
        sCtx.beginPath(); sCtx.arc(pp.x, pp.y, Math.max(1.2, (pp.scale / 54) * pt.size), 0, Math.PI * 2); sCtx.fill(); sCtx.restore();
      }

      endScene();

      if (this.tongasBubble.timer > 0 && this.state !== 'FINALE_DIALOGUE') {
        const tp = R3D.cam.project(this.tongas.x, 3.0, this.tongas.z, W, H);
        if (tp) {
          ctx.save(); ctx.font = 'bold 13px "Rajdhani", sans-serif';
          const tw = Math.min(280, ctx.measureText(this.tongasBubble.text).width + 22);
          ctx.fillStyle = 'rgba(10, 8, 26, 0.92)'; ctx.strokeStyle = '#ffea00'; ctx.lineWidth = 2;
          const by = Math.max(80, tp.y - 26);
          ctx.fillRect(tp.x - tw / 2, by, tw, 26); ctx.strokeRect(tp.x - tw / 2, by, tw, 26);
          ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(this.tongasBubble.text, tp.x, by + 17); ctx.restore();
        }
      }

      if (this.state === 'PLAY') R3D.drawRearBounceRadar(ctx, W, H, this.ball, this.time);

      ctx.textAlign = 'center';
      for (const ts of this.toasts) {
        const tp = R3D.cam.project(ts.x, ts.y, ts.z, W, H); if (!tp) continue;
        ctx.save(); ctx.globalAlpha = Math.min(1, ts.life * 2); ctx.font = '900 18px "Orbitron", sans-serif';
        ctx.fillStyle = '#070514'; ctx.fillText(ts.text, tp.x + 2, tp.y + 2);
        ctx.fillStyle = ts.color; ctx.fillText(ts.text, tp.x, tp.y); ctx.restore();
      }

      if (this.clash.active) R3D.drawPowerClash3D(ctx, W, H, this.clash, this.time);
      if (this.state === 'REPLAY') {
        ctx.save();
        ctx.fillStyle = '#090b10'; ctx.fillRect(W - 196, 20, 174, 36);
        ctx.fillStyle = '#dc2626'; ctx.fillRect(W - 192, 24, 166, 28);
        ctx.fillStyle = '#ffffff'; ctx.font = '900 14px "Orbitron", sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('● INSTANT REPLAY', W - 109, 43);
        ctx.restore();
      } else if (this.state !== 'FINALE_CINE' && this.state !== 'FINALE_DIALOGUE' && this.state !== 'ULTI_CINE' && this.state !== 'BOSS_POWER_CINE' && !this.clash.active) this._drawHUD(W, H);
      R3D.drawAnimeCutInCanvas(ctx, W, H, this.cutIn);
      R3D.drawCinematicOverlay(ctx, W, H, this.finaleCine);

      if (this._lastErr) {
        ctx.fillStyle = 'rgba(180,20,20,0.9)'; ctx.fillRect(12, H - 36, W - 24, 26);
        ctx.fillStyle = '#fff'; ctx.font = '12px monospace'; ctx.textAlign = 'left';
        ctx.fillText('ERR: ' + this._lastErr, 20, H - 19);
      }
    }

    _drawHUD(W, H) {
      if (this.state === 'INTRO') return;
      const bw = Math.min(580, W - 36), bx = (W - bw) * 0.5;
      const borderCol = this.climaxDuel ? '#38bdf8' : (this.phase === 3 ? '#ffea00' : (this.tongas.energy >= 100 && this.phase === 2 ? '#a855f7' : '#00f3ff'));
      ctx.fillStyle = 'rgba(8, 10, 28, 0.88)'; ctx.strokeStyle = borderCol; ctx.lineWidth = 2;
      ctx.fillRect(bx, 8, bw, 58); ctx.strokeRect(bx, 8, bw, 58);

      ctx.font = '900 15px "Orbitron", sans-serif';
      ctx.textAlign = 'left'; ctx.fillStyle = this.player.color; ctx.fillText(`${this.player.name}  ${this.pScore}`, bx + 16, 29);
      const tag = this.climaxDuel ? (this.player.finisherReady ? '⚡ ¡MATCH POINT FINAL!' : '⚔️ 11-11 · DUELO PURO') : (this.phase === 3 ? '🔥 FASE 3 · MODO ECLIPSE' : `FASE ${this.phase} · RALLY x${this.rally}`);
      ctx.textAlign = 'center'; ctx.fillStyle = this.climaxDuel ? '#38bdf8' : (this.phase === 3 ? '#ffea00' : '#00f3ff'); ctx.fillText(tag, W * 0.5, 29);
      ctx.textAlign = 'right'; ctx.fillStyle = '#ffea00'; ctx.fillText(`${this.bScore}  ${this.phase === 3 && !this.climaxDuel ? 'TONGAS ECLIPSE' : 'TONGAS'}`, bx + bw - 16, 29);

      const fullW = bw - 32;
      if (this.climaxDuel) {
        ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(bx + 16, 40, fullW, 16);
        ctx.fillStyle = this.player.finisherReady ? '#ffea00' : '#38bdf8';
        ctx.fillRect(bx + 16, 40, fullW * Math.max(0, Math.min(1, this.player.energy / 100)), 16);
        ctx.font = 'bold 10px "Orbitron", sans-serif'; ctx.textAlign = 'center';
        ctx.fillStyle = this.player.finisherReady ? '#070514' : '#ffffff';
        ctx.fillText(this.player.finisherReady ? '★★★ ¡TONGAS DEBILITADO! APRETÁ [E] PARA REMATARLO ★★★' : `⚔️ SIN PODERES · CARGANDO ASCENSIÓN ${Math.floor(this.player.energy)}%`, W * 0.5, 52);
      } else if (this.phase === 3) {
        ctx.fillStyle = '#ffea00'; ctx.fillRect(bx + 16, 40, fullW, 16);
        ctx.font = 'bold 10px "Orbitron", sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#070514';
        ctx.fillText('🔥 AURA OSCURA DESBORDADA · ¡USÁ [E] PARA CHOCAR SU PULSO UMBRÍO!', W * 0.5, 52);
      } else {
        const halfBar = (bw - 44) * 0.5;
        ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(bx + 16, 41, halfBar, 14);
        ctx.fillStyle = this.tongas.guardBrokenT > 0 ? '#00f3ff' : '#ffea00';
        ctx.fillRect(bx + 16, 41, halfBar * Math.max(0, this.tongas.guard / this.tongas.maxGuard), 14);
        ctx.font = 'bold 9.5px "Orbitron", sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#070514';
        ctx.fillText(this.tongas.guardBrokenT > 0 ? 'GUARDIA ROTA' : 'GUARDIA TONGAS', bx + 16 + halfBar * 0.5, 51);

        const tx2 = bx + 28 + halfBar, tp = this.phase === 1 ? 0 : Math.max(0, Math.min(1, this.tongas.energy / 100));
        ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(tx2, 41, halfBar, 14);
        ctx.fillStyle = tp >= 1 ? '#ff2a85' : '#a855f7'; ctx.fillRect(tx2, 41, halfBar * tp, 14);
        ctx.fillStyle = '#fff';
        ctx.fillText(this.phase === 1 ? 'CALENTAMIENTO' : (tp >= 1 ? '⚡ PODER LISTO!' : `PODER TONGAS ${Math.floor(this.tongas.energy)}%`), tx2 + halfBar * 0.5, 51);
      }

      if (this.weakBannerT > 0) {
        ctx.save(); ctx.fillStyle = 'rgba(7, 5, 20, 0.88)'; ctx.fillRect(0, 76, W, 38);
        ctx.fillStyle = this.player.finisherReady ? '#ffea00' : '#38bdf8'; ctx.fillRect(0, 76, W, 2); ctx.fillRect(0, 112, W, 2);
        ctx.font = '900 14.5px "Orbitron", sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(this.player.finisherReady ? '⚡ ¡PARECE QUE TONGAS SE DEBILITA! ¡ES TU OPORTUNIDAD — APRETÁ [E]! ⚡' : '⚔️ ¡11 - 11! SIN PODERES · ¡AGUANTÁ EL PELOTEO HASTA CARGAR TU ASCENSIÓN! ⚔️', W * 0.5, 100);
        ctx.restore();
      }

      const ey = H - 44, ew = 295, sw = 135, gap = 12, startX = (W - (ew + sw + gap)) * 0.5;
      ctx.fillStyle = 'rgba(8, 10, 28, 0.90)'; ctx.fillRect(startX, ey, ew, 22);
      const ep = this.player.finisherReady ? 1 : (this.player.energy / 100);
      ctx.fillStyle = this.player.finisherReady ? '#ffea00' : (this.climaxDuel ? '#38bdf8' : (ep >= 1 ? '#ffea00' : (ep >= 0.5 ? this.player.color : '#475569')));
      ctx.fillRect(startX + 2, ey + 2, (ew - 4) * ep, 18);
      ctx.strokeStyle = (this.player.finisherReady || (!this.climaxDuel && ep >= 0.5)) ? '#ffea00' : '#64748b'; ctx.lineWidth = 2; ctx.strokeRect(startX, ey, ew, 22);
      ctx.textAlign = 'center'; ctx.font = 'bold 10px "Orbitron", sans-serif'; ctx.fillStyle = this.player.finisherReady ? '#070514' : '#fff';
      const lbl = this.player.finisherReady ? `★★★ [E] ASCENSIÓN: ${this.player.powerName}!! ★★★` : (!this.ultUnlocked ? `🔒 PÁDEL PURO (${this.pScore}/4)` : (this.climaxDuel ? `⚔️ ASCENSIÓN ${Math.floor(this.player.energy)}% (SIN PODERES)` : (ep >= 1 ? `★ [E] ULTRA PODER: ${this.player.powerName}!!` : `ENERGÍA ULTRA ${Math.floor(this.player.energy)}%`)));
      ctx.fillText(lbl, startX + ew * 0.5, ey + 15);

      const sx = startX + ew + gap, sp = Math.max(0, Math.min(1, this.player.stamina / this.player.maxStamina));
      ctx.fillStyle = 'rgba(8, 10, 28, 0.90)'; ctx.fillRect(sx, ey, sw, 22);
      ctx.fillStyle = sp < 0.30 ? '#ff4757' : (sp < 0.55 ? '#ffea00' : '#2ed573'); ctx.fillRect(sx + 2, ey + 2, (sw - 4) * sp, 18);
      ctx.strokeStyle = sp < 0.30 ? '#ff4757' : '#2ed573'; ctx.lineWidth = 2; ctx.strokeRect(sx, ey, sw, 22);
      ctx.fillStyle = '#fff'; ctx.fillText(`ESTAMINA ${Math.round(sp * 100)}%`, sx + sw * 0.5, ey + 15);

      ctx.font = '600 10.5px "Rajdhani", sans-serif'; ctx.fillStyle = 'rgba(203, 213, 225, 0.90)';
      const sLbl = this._getServeAim().label;
      const tip = (this.state === 'SERVE' && this.server === 'PLAYER')
        ? `[WASD] Moverse · Saque: ${sLbl} ([1/Q] IZQ · [2] CENTRO · [3/E] DER) · [ESPACIO/CLICK] Sacar · [ESC] Opciones`
        : `[WASD] Correr/Apuntar · [ESPACIO/CLICK] Topspin · [C] Cortada · [Q] Globo · [S+Golpe] Contrapared · [E] Poder · [ESC] Opciones`;
      ctx.fillText(tip, W * 0.5, H - 8);
    }
  }

  window.VirtuaPadelGame = VirtuaPadelGame;
  window.addEventListener('DOMContentLoaded', () => { window.game = new VirtuaPadelGame(); });
})();