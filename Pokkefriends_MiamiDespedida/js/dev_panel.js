// ============================================================================
// js/dev_panel.js v3.7
// - FIX DEFINITIVO DE DOBLE CANCIÓN:
//     * Intercepta HTMLMediaElement.prototype.play Y eventos play/loadedmetadata
//       (caza pistas incluso si arrancan con duration=NaN o URL relativa/blob)
//     * Intercepta WebAudio AudioBufferSourceNode.prototype.start para cualquier
//       buffer musical (> 4.5s), dejando 100% intactos los SFX cortos (< 4.5s)
//     * Garantiza estrictamente 1 sola pista oficial activa (miami_inst / climax)
// - Ritmo base 0.82x persistido + Callouts silenciados (diálogos Tongas sanos)
// ============================================================================
(function (window) {
  'use strict';

  if (window._miamiDevPanelLoaded) return;
  window._miamiDevPanelLoaded = true;

  const CLIMAX_SEC_KEY = 'miami_despedida_climax_sec_v1';
  const TEMPO_KEY      = 'miami_despedida_tempo_v1';

  let savedClimaxSec = 68;
  let savedTempo = 0.82;
  try {
    const cs = parseInt(localStorage.getItem(CLIMAX_SEC_KEY), 10);
    if (!isNaN(cs) && cs >= 0 && cs <= 300) savedClimaxSec = cs;
    const tp = parseFloat(localStorage.getItem(TEMPO_KEY));
    if (!isNaN(tp) && tp >= 0.60 && tp <= 1.15) savedTempo = tp;
  } catch (_) {}

  const CFG = {
    silenceCourtText: true,
    sprites: true,
    auras: true,
    stageHD: true,
    feel: true,
    powerShowcase: true,
    vfx: true,
    audioPadel: true,
    eclipseTongas: false,
    tempo: savedTempo,
    spacePowerBind: 'auto',
    climaxStartSec: savedClimaxSec
  };

  // =========================================================================
  // 0) BLOQUEADOR TOTAL DE MÚSICA DUPLICADA (<audio> + WEBAUDIO BUFFERS > 4.5s)
  // =========================================================================
  const trackedMedia = new Set();
  const trackedWebSources = new Set();
  const BGM_SRC_RX = /(miami|bgm|music|theme|track|climax|gba|song|inst|ost|\.(mp3|ogg|m4a|flac)(\?|$))/i;

  const MUS = {
    mode: 'idle',        // 'idle' | 'inst' | 'climax' | 'muted'
    activeAudio: null,
    urls: { inst: null, climax: null },
    status: 'Listo (1 pista única activa)',
    blockedCount: 0,
    unlocked: false
  };

  function isMusicMedia(el) {
    if (!el) return false;
    if (el._isMiamiDirectorTrack) return false;
    const src = String(el.currentSrc || el.src || el.getAttribute && el.getAttribute('src') || '');
    if (BGM_SRC_RX.test(src)) return true;
    if (el.loop) return true;
    if (isFinite(el.duration) && el.duration > 4.5) return true;
    return false;
  }

  function killRogueMedia(el) {
    if (!el || el === MUS.activeAudio || el._isMiamiDirectorTrack) return;
    if (!isMusicMedia(el)) return;
    try {
      const wasPlaying = !el.paused && !el.muted;
      el.muted = true;
      el.volume = 0;
      el.pause();
      if (isFinite(el.currentTime) && el.currentTime > 0) el.currentTime = 0;
      if (wasPlaying) MUS.blockedCount++;
    } catch (_) {}
  }

  // Hook A: Todos los HTMLMediaElement / new Audio() (incluso fuera del DOM!)
  if (!HTMLMediaElement.prototype._miamiSingleTrackV37) {
    HTMLMediaElement.prototype._miamiSingleTrackV37 = true;
    const origPlay = HTMLMediaElement.prototype.play;

    HTMLMediaElement.prototype.play = function () {
      trackedMedia.add(this);
      if (!this._isMiamiDirectorTrack) {
        // Si ya parece música, lo frenamos en el acto; si duration aún es NaN, lo vigilamos al cargar!
        if (isMusicMedia(this)) {
          killRogueMedia(this);
          return Promise.resolve();
        }
        if (!this._miamiWatchBound) {
          this._miamiWatchBound = true;
          const watch = () => killRogueMedia(this);
          this.addEventListener('loadedmetadata', watch);
          this.addEventListener('playing', watch);
        }
      }
      return origPlay.apply(this, arguments);
    };
  }

  // Hook B: WebAudio AudioBufferSourceNode (mata música cargada por fetch/decodeAudioData sin tocar SFX cortos!)
  if (window.AudioBufferSourceNode && !AudioBufferSourceNode.prototype._miamiSingleTrackV37) {
    AudioBufferSourceNode.prototype._miamiSingleTrackV37 = true;
    const origStart = AudioBufferSourceNode.prototype.start;

    AudioBufferSourceNode.prototype.start = function () {
      try {
        const dur = this.buffer && this.buffer.duration;
        const isLongMusic = (typeof dur === 'number' && dur > 4.5) || (this.loop && typeof dur === 'number' && dur > 2.2);
        if (isLongMusic && !this._isMiamiDirectorTrack) {
          MUS.blockedCount++;
          try { this.disconnect(); } catch (_) {}
          return; // No reproduce la segunda canción!
        }
        if (isLongMusic) trackedWebSources.add(this);
      } catch (_) {}
      return origStart.apply(this, arguments);
    };
  }

  // Captura cualquier <audio> del DOM que intente sonar
  document.addEventListener('play', (ev) => {
    const el = ev && ev.target;
    if (el && el.tagName === 'AUDIO') {
      trackedMedia.add(el);
      killRogueMedia(el);
    }
  }, true);

  // =========================================================================
  // 1) BLOQUEO DE F-KEYS SUELTAS (SOLO [F2] DEV Y [T] TUTORIAL)
  // =========================================================================
  const BLOCKED_FKEYS = new Set(['F3', 'F4', 'F6', 'F11']); // F7 Pixel/HD, F8 Estadios y F9 Modo Dev libres
  window.addEventListener('keydown', (e) => {
    if (e.code === 'F2') {
      e.preventDefault(); e.stopImmediatePropagation();
      return;
    }
    if (e.code === 'KeyT' && !e.repeat) {
      const tag = (e.target && e.target.tagName) || '';
      if (tag !== 'INPUT' && tag !== 'TEXTAREA') toggleTutorial();
      return;
    }
    if (BLOCKED_FKEYS.has(e.code)) {
      e.preventDefault(); e.stopImmediatePropagation();
    }
  }, true);

  // =========================================================================
  // 2) SILENCIADOR QUIRÚRGICO DE CALLOUTS (DIÁLOGOS DE TONGAS INTACTOS)
  // =========================================================================
  const fxBursts = [];
  let lastBurstMs = 0;

  const DIALOGUE_SAFE_RX = /\b(vos|sos|voy|vas|est[aá]s|miami|tongas|pok[eé]|amigos|nave|crees|puedes|pod[eé]s|vamos|veremos|ac[aá]|aqu[ií]|hora|listo|ganar|perder|nunca|siempre|todo|nada|quiero|dale|mira|mir[aá]|escuch[aá]|juego|partido|cancha|fuego|final)\b/i;
  const CALLOUT_WORDS_RX = /(CONTRAATAQUE|CONTRAGOLPE|CARAMELO|MAX\s*POWER|PERFECTO?|SWEET\s*SPOT|REBOTE\s*ATR[AÁ]S|SALE\s*DEL\s*VIDRIO|GUARD\s*BREAK|SUPER\s*SHOT|CR[IÍ]TICO|SMASH|VOLEA|BAJADITA|CONTRAPARED|FAJA|TIMING|COMBO|BONUS|POTENCIA|CARGADO|IMPACTO|FINISHER|ACE|BREAK|DEUCE|VENTAJA|DESV[IÍ]O|BLOQUEO|ESQUIVE|TELEPORT|▲)/i;

  function looksLikeNarrativeDialogue(str) {
    if (!str) return false;
    const hasLower = /[a-záéíóúñ]{3,}/.test(str);
    const words = str.split(/\s+/).filter(Boolean).length;
    if (str.length >= 28 && hasLower && words >= 4) return true;
    if (hasLower && words >= 3 && DIALOGUE_SAFE_RX.test(str)) return true;
    if (/[¿?]/.test(str) && hasLower) return true;
    return false;
  }

  function spawnCourtFxBurst(x, y, str) {
    const now = performance.now();
    if (now - lastBurstMs < 110) return;
    lastBurstMs = now;
    const col = /CONTRA|MAX|POWER|PERFECT|FINISHER|SMASH/i.test(str) ? '#fde047'
              : /CARAMELO|HADA/i.test(str) ? '#ff77cc'
              : /VIDRIO|REBOTE|AGUA|BLOQUEO|TELEPORT/i.test(str) ? '#38bdf8'
              : /FUEGO|BREAK|CR[IÍ]TICO/i.test(str) ? '#fb923c' : '#ffffff';
    fxBursts.push({ x, y, col, life: 0.34, maxLife: 0.34 });
  }

  function isCourtCalloutCanvas(text, ctx, x, y) {
    if (!CFG.silenceCourtText) return false;
    if (ctx && ctx._miamiAllowText) return false;
    const rawCheck = String(text || '').trim();
    if (/POKKE STREET PADEL|MIAMI PADEL ARENA|PUNTO ESPECTACULAR|POR TRES/i.test(rawCheck)) return false;
    const g = window.game;
    if (!g) return false;
    if ((g.cutIn && g.cutIn.timer > 0) || (g.clash && g.clash.active) || (g.cine && g.cine.active)) return false;
    if (g.dialogueActive || g.inDialogue || g.storyActive) return false;

    const str = String(text || '').trim();
    if (!str || str.length <= 2 || /^[\d\s:.\-\/]+$/.test(str)) return false;
    const cv = ctx && ctx.canvas;
    if (!cv || cv.width < 320 || cv.height < 220) return false;
    if (looksLikeNarrativeDialogue(str)) return false;

    const inCourtBand = (y > cv.height * 0.13 && y < cv.height * 0.87);
    const isAllCaps = (str === str.toUpperCase() && /[A-ZÁÉÍÓÚÑ]{4,}/.test(str));

    if (inCourtBand && CALLOUT_WORDS_RX.test(str)) {
      spawnCourtFxBurst(x, y, str);
      return true;
    }
    if (inCourtBand && isAllCaps && str.length <= 30 && !/^(POK[EÉ]|TONGAS|C[EÉ]SAR|FRAN|RANDY|BROCK|SET|GAME|MATCH|SAQUE|PAUSA)$/i.test(str)) {
      spawnCourtFxBurst(x, y, str);
      return true;
    }
    return false;
  }

  if (!CanvasRenderingContext2D.prototype._miamiTextGuarded) {
    CanvasRenderingContext2D.prototype._miamiTextGuarded = true;
    const origFill = CanvasRenderingContext2D.prototype.fillText;
    const origStroke = CanvasRenderingContext2D.prototype.strokeText;
    CanvasRenderingContext2D.prototype.fillText = function (t, x, y, m) {
      if (isCourtCalloutCanvas(t, this, x, y)) return;
      return m !== undefined ? origFill.call(this, t, x, y, m) : origFill.call(this, t, x, y);
    };
    CanvasRenderingContext2D.prototype.strokeText = function (t, x, y, m) {
      if (isCourtCalloutCanvas(t, this, x, y)) return;
      return m !== undefined ? origStroke.call(this, t, x, y, m) : origStroke.call(this, t, x, y);
    };
  }

  function patchGameToastMethods(g) {
    if (!g || g._devToastV3Patched) return;
    g._devToastV3Patched = true;
    ['_rawToast', 'showToast', 'toast', 'addToast', 'spawnFloatingText', 'addFloatingText'].forEach((fn) => {
      if (typeof g[fn] !== 'function') return;
      const orig = g[fn].bind(g);
      g[fn] = function (...args) {
        if (CFG.silenceCourtText) {
          const msg = String(args[0] || '').trim();
          if (msg && !looksLikeNarrativeDialogue(msg)) return;
        }
        return orig(...args);
      };
    });
  }

  function hideDomCallouts() {
    if (!CFG.silenceCourtText) return;
    document.querySelectorAll('[id*="toast"],[class*="toast"],[id*="callout"],[class*="callout"],[class*="floating-text"]').forEach((node) => {
      if (node.closest('#miami-dev-panel,#miami-tutorial-modal,[id*="dialog"],[class*="dialog"],[id*="story"],[class*="story"]')) return;
      const txt = (node.textContent || '').trim();
      if (!txt || looksLikeNarrativeDialogue(txt)) return;
      if (CALLOUT_WORDS_RX.test(txt) || (txt === txt.toUpperCase() && txt.length <= 32)) {
        node.style.opacity = '0';
        node.style.pointerEvents = 'none';
      }
    });
  }

  function hookBurstRender() {
    if (!window.Renderer3D || !window.Renderer3D.prototype || window.Renderer3D.prototype._devBurstHooked) return false;
    const proto = window.Renderer3D.prototype;
    proto._devBurstHooked = true;
    const origEnd = proto.endScene;
    let lastTs = performance.now();

    proto.endScene = function (mainCtx, W, H) {
      const res = origEnd ? origEnd.call(this, mainCtx, W, H) : undefined;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      for (let i = fxBursts.length - 1; i >= 0; i--) {
        const b = fxBursts[i]; b.life -= dt;
        if (b.life <= 0) { fxBursts.splice(i, 1); continue; }
        const a = b.life / b.maxLife, p = 1 - a, r = 8 + p * 38;
        mainCtx.save();
        mainCtx.globalCompositeOperation = 'lighter';
        mainCtx.globalAlpha = a * 0.88;
        mainCtx.strokeStyle = b.col; mainCtx.lineWidth = 2.6 * a + 0.8;
        mainCtx.beginPath(); mainCtx.arc(b.x, b.y, r, 0, Math.PI * 2); mainCtx.stroke();
        mainCtx.strokeStyle = '#ffffff'; mainCtx.lineWidth = 1.5 * a;
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI * 2 * k) / 6 + p * 0.5;
          mainCtx.beginPath();
          mainCtx.moveTo(b.x + Math.cos(ang) * r * 0.5, b.y + Math.sin(ang) * r * 0.5);
          mainCtx.lineTo(b.x + Math.cos(ang) * r * 1.3, b.y + Math.sin(ang) * r * 1.3);
          mainCtx.stroke();
        }
        mainCtx.restore();
      }
      return res;
    };
    return true;
  }

  // =========================================================================
  // 3) DIRECTOR MUSICAL ÚNICO (1 SOLA PISTA A LA VEZ — CERO DESFASAJE)
  // =========================================================================
  const DIR_PREFIXES = ['', 'audio/', 'assets/audio/', 'assets/', 'music/', 'sounds/', 'mp3/'];
  let playSeqId = 0;

  const unlockMusic = () => { MUS.unlocked = true; };
  window.addEventListener('pointerdown', unlockMusic, { once: true });
  window.addEventListener('keydown', unlockMusic, { once: true });

  // FIX SILENCIAR TOTAL: sincronizar botón 🔊 y tecla [M] con el reproductor de MP3
  function syncGlobalMute(forceMuted) {
    const isMuted = (typeof forceMuted === 'boolean') ? forceMuted : !!(window.sfx && window.sfx.muted);
    if (isMuted) {
      playSeqId++;
      if (MUS.activeAudio) {
        try { MUS.activeAudio.muted = true; MUS.activeAudio.pause(); } catch (_) {}
      }
      silenceAllOtherMusic(null);
      MUS.mode = 'muted';
      MUS.status = 'Silenciado [M]';
      refreshStatus();
    } else if (MUS.mode === 'muted') {
      MUS.mode = 'idle';
      if (MUS.activeAudio) {
        try { MUS.activeAudio.muted = false; MUS.activeAudio.play().catch(() => {}); } catch (_) {}
      }
      MUS.status = 'Audio reactivado';
      refreshStatus();
    }
  }
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM' && !e.repeat) setTimeout(() => syncGlobalMute(), 30);
  });
  window.addEventListener('DOMContentLoaded', () => {
    const mb = document.getElementById('btn-mute');
    if (mb) mb.addEventListener('click', () => setTimeout(() => syncGlobalMute(), 30));
  });

  function muteEngineObject(eng, keepEl) {
    if (!eng || typeof eng !== 'object') return;
    try {
      if (typeof eng.stop === 'function') eng.stop();
      if (typeof eng.stopMusic === 'function') eng.stopMusic();
      if (typeof eng.stopBGM === 'function') eng.stopBGM();
      if (typeof eng.pause === 'function') eng.pause();
      if (typeof eng.setMusicVolume === 'function') eng.setMusicVolume(0);
      if (typeof eng.setBgmVolume === 'function') eng.setBgmVolume(0);
      // Silenciar GainNodes musicales de WebAudio si existen (sin tocar SFX)
      ['musicGain', 'bgmGain', 'songGain', 'masterMusicGain'].forEach((gk) => {
        if (eng[gk] && eng[gk].gain) eng[gk].gain.value = 0;
      });
      // Pausar cualquier <audio> guardado dentro del motor
      ['bgmAudio', 'musicAudio', 'climaxAudio', 'instAudio', 'currentTrack', 'audio'].forEach((ak) => {
        const a = eng[ak];
        if (a && a !== keepEl && typeof a.pause === 'function' && isMusicMedia(a)) killRogueMedia(a);
      });
      // Anular métodos de arranque de música en el motor viejo para que nunca relance en medio del partido
      ['playMusic', 'playBGM', 'startMusic', 'startBGM', 'playClimax', 'playTheme'].forEach((mk) => {
        if (typeof eng[mk] === 'function' && !eng[mk]._miamiSilenced) {
          const noop = function () {};
          noop._miamiSilenced = true;
          eng[mk] = noop;
        }
      });
    } catch (_) {}
  }

  function silenceAllOtherMusic(keepEl) {
    try {
      trackedMedia.forEach((a) => { if (a !== keepEl) killRogueMedia(a); });
      document.querySelectorAll('audio').forEach((a) => {
        trackedMedia.add(a);
        if (a !== keepEl) killRogueMedia(a);
      });
      trackedWebSources.forEach((src) => {
        try { src.stop(); src.disconnect(); } catch (_) {}
        trackedWebSources.delete(src);
      });

      const g = window.game;
      const engines = [
        window.MusicEngine, window.musicEngine, window.music, window.BGM,
        window.AudioManager, window.GameAudio, window.AudioEngine,
        g && g.music, g && g.bgm, g && g.musicEngine, g && g.audio
      ];
      engines.forEach((eng) => muteEngineObject(eng, keepEl));
    } catch (_) {}
  }

  function stopPreviousDirectorAudio(prev) {
    if (!prev) return;
    try {
      prev._isMiamiDirectorTrack = false;
      prev.pause();
      prev.muted = true;
      prev.volume = 0;
      prev.currentTime = 0;
    } catch (_) {}
  }

  function fadeInAudio(audioEl, targetVol = 0.64, ms = 520) {
    if (!audioEl) return;
    try { audioEl.muted = false; audioEl.volume = 0.02; } catch (_) {}
    const t0 = performance.now();
    const step = (now) => {
      if (MUS.activeAudio !== audioEl) return;
      const k = Math.min(1, (now - t0) / ms);
      try { audioEl.volume = Math.min(targetVol, targetVol * k); } catch (_) {}
      if (k < 1 && !audioEl.paused) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function playTrack(trackKey, fileNames, startSec = 0) {
    if (MUS.mode === trackKey && MUS.activeAudio && !MUS.activeAudio.paused) return;
    const mySeq = ++playSeqId;
    MUS.mode = trackKey;

    const candidates = [];
    if (MUS.urls[trackKey]) candidates.push(MUS.urls[trackKey]);
    fileNames.forEach((fn) => DIR_PREFIXES.forEach((p) => candidates.push(p + fn)));
    const unique = Array.from(new Set(candidates));

    let idx = 0;
    const tryNext = () => {
      if (mySeq !== playSeqId) return;
      if (idx >= unique.length) {
        MUS.status = `Falta ${fileNames[0]} (en raíz o /audio/)`;
        refreshStatus();
        return;
      }
      const url = unique[idx++];
      const au = new Audio(url);
      au._isMiamiDirectorTrack = true;
      au.loop = true;
      au.preload = 'auto';

      let settled = false;
      au.onerror = () => { if (!settled) { settled = true; tryNext(); } };
      au.oncanplay = () => {
        if (settled || mySeq !== playSeqId) return;
        settled = true;
        MUS.urls[trackKey] = url;

        if (startSec > 0 && isFinite(au.duration) && au.duration > 12) {
          const target = startSec < au.duration - 10 ? startSec : Math.floor(au.duration * 0.52);
          try { au.currentTime = target; } catch (_) {}
        }

        // Corte limpio inmediato de cualquier pista previa (CERO solapamiento desfasado!)
        const prev = MUS.activeAudio;
        if (prev && prev !== au) stopPreviousDirectorAudio(prev);
        MUS.activeAudio = au;
        silenceAllOtherMusic(au);

        au.play().then(() => {
          if (mySeq !== playSeqId) { stopPreviousDirectorAudio(au); return; }
          silenceAllOtherMusic(au);
          fadeInAudio(au, trackKey === 'climax' ? 0.72 : 0.60, 520);
          MUS.status = trackKey === 'climax'
            ? `CLÍMAX: ${url} (${Math.round(au.currentTime)}s)`
            : `PARTIDO: ${url}`;
          refreshStatus();
        }).catch(() => {
          if (mySeq === playSeqId) MUS.mode = 'idle';
        });
      };
      au.load();
    };
    tryNext();
  }

  function readPlayerScore(g) {
    if (!g) return 0;
    const vals = [
      g.pScore, g.playerScore, g.p1Score, g.heroScore,
      g.player && g.player.score,
      g.score && (typeof g.score === 'number' ? g.score : (g.score.player ?? g.score.p1 ?? g.score.hero)),
      g.scores && (g.scores.player ?? g.scores.p1 ?? g.scores.hero)
    ];
    for (const v of vals) if (typeof v === 'number' && !isNaN(v)) return v;
    return 0;
  }

  function isMatchActive(g) {
    if (!g) return false;
    if (g.state && /menu|title|select|intro|over|win|lose|victory|defeat/i.test(String(g.state))) return false;
    return !!(g.ball && g.player) && !g.inMenu && !g.paused;
  }

  function updateMusicDirector(g) {
    if (!g || !MUS.unlocked) return;
    silenceAllOtherMusic(MUS.activeAudio);
    if (MUS.mode === 'muted') return;
    // FIX PAUSA: si el juego está en pausa ([ESC]/[P]), pausar la música al instante y reanudar al volver!
    if (g.paused) {
      if (MUS.activeAudio && !MUS.activeAudio.paused) {
        try { MUS.activeAudio.pause(); MUS._pausedByGame = true; } catch (_) {}
      }
      return;
    } else if (MUS._pausedByGame) {
      MUS._pausedByGame = false;
      if (MUS.activeAudio && MUS.activeAudio.paused) {
        try { MUS.activeAudio.play().catch(() => {}); } catch (_) {}
      }
    }
    if (!isMatchActive(g)) return;

    const boss = g.tongas || g.boss || g.enemy || g.rival || null;
    const score = readPlayerScore(g);
    const tongasClimax = !!(
      score >= 11 ||
      g.climaxDuel ||
      (boss && (boss.phase >= 3 || boss.isDark || boss.eclipse))
    );

    if (tongasClimax) {
      if (MUS.mode !== 'climax') playTrack('climax', ['miami_despedida.mp3', 'Miami_Despedida.mp3'], CFG.climaxStartSec);
    } else if (MUS.mode === 'idle') {
      playTrack('inst', ['miami_inst.mp3', 'Miami_Inst.mp3'], 0);
    }
  }

  let domSweepTick = 0;
  function sweepGameState() {
    const g = window.game;
    if (g) {
      patchGameToastMethods(g);
      if (CFG.silenceCourtText) {
        ['toasts', 'floatingTexts', 'courtToasts', 'popups', 'callouts'].forEach((k) => {
          if (Array.isArray(g[k]) && g[k].length > 0) {
            for (let i = g[k].length - 1; i >= 0; i--) {
              const item = g[k][i];
              const txt = String((item && (item.text || item.msg || item.label)) || '').trim();
              if (!looksLikeNarrativeDialogue(txt)) g[k].splice(i, 1);
            }
          }
        });
      }
      if ((domSweepTick % 8) === 0) updateMusicDirector(g);
    }
    if ((++domSweepTick % 12) === 0) hideDomCallouts();
    requestAnimationFrame(sweepGameState);
  }
  requestAnimationFrame(sweepGameState);

  // =========================================================================
  // 4) TUTORIAL VISUAL LIMPIO AL ARRANCAR ([T] / BOTÓN "?")
  // =========================================================================
  const TUT_STORAGE_KEY = 'miami_despedida_hide_tutorial_v1';
  let tutEl = null;

  function buildTutorial() {
    if (tutEl) return tutEl;
    const el = document.createElement('div');
    el.id = 'miami-tutorial-modal';
    el.style.cssText = 'position:fixed;inset:0;background:rgba(4,7,18,0.78);display:none;align-items:center;justify-content:center;z-index:99990;backdrop-filter:blur(6px);font-family:"Rajdhani",system-ui,sans-serif;color:#e2e8f0;';

    el.innerHTML = `
      <div style="width:540px;max-width:92vw;background:linear-gradient(160deg,#0c152e 0%,#080d1e 100%);border:1px solid rgba(56,189,248,0.55);border-radius:16px;box-shadow:0 28px 70px rgba(0,0,0,0.8);padding:22px 24px;">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.1);padding-bottom:10px;margin-bottom:14px;">
          <div>
            <div style="font-size:11px;letter-spacing:2px;color:#fde047;font-weight:800;">GUÍA RÁPIDA DE PÁDEL</div>
            <div style="font-size:22px;font-weight:900;color:#ffffff;letter-spacing:0.6px;">MIAMI DESPEDIDA · CONTROLES</div>
          </div>
          <button id="tut-x" style="background:#1e293b;color:#f8fafc;border:1px solid #334155;border-radius:8px;padding:5px 11px;cursor:pointer;font-weight:800;">✕</button>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;">
          <div style="background:rgba(15,23,42,0.85);border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:10px 12px;">
            <div style="color:#38bdf8;font-weight:800;font-size:13px;">W A S D</div>
            <div style="font-size:13px;color:#cbd5e1;margin-top:2px;">Moverte por la pista y perfilarte antes del pique.</div>
          </div>
          <div style="background:rgba(15,23,42,0.85);border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:10px 12px;">
            <div style="color:#fde047;font-weight:800;font-size:13px;">ESPACIO / CLICK IZQ</div>
            <div style="font-size:13px;color:#cbd5e1;margin-top:2px;"><b>Drive / Revés Topspin.</b> Mantenelo para cargar potencia.</div>
          </div>
          <div style="background:rgba(15,23,42,0.85);border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:10px 12px;">
            <div style="color:#c084fc;font-weight:800;font-size:13px;">E / CLICK DERECHO</div>
            <div style="font-size:13px;color:#cbd5e1;margin-top:2px;"><b>Poder Único</b> (50%) u <b>Overdrive / Ascensión</b> (100%).</div>
          </div>
          <div style="background:rgba(15,23,42,0.85);border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:10px 12px;">
            <div style="color:#4ade80;font-weight:800;font-size:13px;">C (Cortada) · Q (Globo) · SHIFT</div>
            <div style="font-size:13px;color:#cbd5e1;margin-top:2px;">Cortada/víbora, globito alto y maniobra especial (plancha/barrida/bloqueo/blink).</div>
          </div>
          <div style="background:rgba(15,23,42,0.85);border:1px solid rgba(253,224,71,0.35);border-radius:10px;padding:10px 12px;">
            <div style="color:#fde047;font-weight:800;font-size:13px;">S + GOLPE (Fondo)</div>
            <div style="font-size:13px;color:#cbd5e1;margin-top:2px;"><b>Contrapared:</b> si la bola te pasa pegado al blindex, girás y la reventás contra tu cristal.</div>
          </div>
          <div style="background:rgba(15,23,42,0.85);border:1px solid rgba(244,63,94,0.35);border-radius:10px;padding:10px 12px;">
            <div style="color:#fb7185;font-weight:800;font-size:13px;">[F8] Estadios · [F7] Pixel/HD</div>
            <div style="font-size:13px;color:#cbd5e1;margin-top:2px;">Cambiá de estadio en vivo (Miami / Callejera / Cósmico) o alterná modo visual.</div>
          </div>
        </div>

        <div style="background:rgba(2,132,199,0.14);border-left:3px solid #38bdf8;border-radius:6px;padding:8px 11px;font-size:12.5px;color:#e0f2fe;margin-bottom:14px;">
          <b>Tip de pádel:</b> dejá picar la pelota, aprovechá el rebote en tu cristal trasero y atacala alta hacia adelante para meter <b>La Bajadita</b>.
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
          <label style="display:flex;align-items:center;gap:6px;font-size:12.5px;color:#94a3b8;cursor:pointer;">
            <input id="tut-hide" type="checkbox" style="accent-color:#38bdf8;"> No mostrar al iniciar (reabrir con [T])
          </label>
          <button id="tut-go" style="background:linear-gradient(90deg,#0284c7,#38bdf8);color:#061020;border:none;border-radius:9px;padding:9px 22px;font-weight:900;font-size:14px;cursor:pointer;letter-spacing:0.6px;">¡A JUGAR!</button>
        </div>
      </div>
    `;

    document.body.appendChild(el);
    tutEl = el;
    const close = () => {
      const cb = el.querySelector('#tut-hide');
      if (cb && cb.checked) { try { localStorage.setItem(TUT_STORAGE_KEY, '1'); } catch (_) {} }
      el.style.display = 'none';
    };
    el.querySelector('#tut-x').onclick = close;
    el.querySelector('#tut-go').onclick = close;
    el.onclick = (ev) => { if (ev.target === el) close(); };

    const helpBtn = document.createElement('button');
    helpBtn.textContent = '?';
    helpBtn.title = 'Guía de controles [T]';
    helpBtn.style.cssText = 'position:fixed;left:12px;bottom:12px;width:26px;height:26px;border-radius:50%;background:rgba(8,14,32,0.72);color:#94a3b8;border:1px solid rgba(56,189,248,0.35);font-weight:800;font-size:13px;cursor:pointer;z-index:99980;opacity:0.68;';
    helpBtn.onmouseenter = () => { helpBtn.style.opacity = '1'; helpBtn.style.color = '#ffffff'; };
    helpBtn.onmouseleave = () => { helpBtn.style.opacity = '0.68'; helpBtn.style.color = '#94a3b8'; };
    helpBtn.onclick = () => toggleTutorial(true);
    document.body.appendChild(helpBtn);
    return el;
  }

  function toggleTutorial(force) {
    const el = buildTutorial();
    const open = (typeof force === 'boolean') ? force : (el.style.display === 'none');
    el.style.display = open ? 'flex' : 'none';
  }

  // =========================================================================
  // 5) PANTALLA DEV UNIFICADA ([F2])
  // =========================================================================
  let panelEl = null, statusEl = null, previewCanvas = null;
  let studioChar = 'poke', studioState = 'idle0', studioBack = true;

  function applyConfig() {
    if (window.PadelSprites2D) {
      window.PadelSprites2D.setEnabled(CFG.sprites);
      window.PadelSprites2D.setAurasEnabled(CFG.auras);
      window.PadelSprites2D.setEclipseTongas(CFG.eclipseTongas);
    }
    if (window.StageHD) window.StageHD.setEnabled(CFG.stageHD);
    if (window.GameplayFeel) {
      window.GameplayFeel.setEnabled(CFG.feel);
      window.GameplayFeel.setBaseTempo(CFG.tempo);
      window.GameplayFeel.setPowerShowcase(CFG.powerShowcase);
      window.GameplayFeel.setSpacePowerBind(CFG.spacePowerBind);
    }
    if (window.PowerAnimeVFX) window.PowerAnimeVFX.setEnabled(CFG.vfx);
    if (window.AudioPadel) window.AudioPadel.setEnabled(CFG.audioPadel);
  }

  function refreshStatus() {
    if (statusEl) {
      const extra = MUS.blockedCount > 0 ? ` · (${MUS.blockedCount} dup. bloqueadas)` : '';
      statusEl.textContent = MUS.status + extra;
    }
  }

  function fmtSec(s) {
    const m = Math.floor(s / 60), r = Math.floor(s % 60);
    return `${m}:${r < 10 ? '0' : ''}${r}`;
  }

  function drawStudioPreview() {
    if (!previewCanvas || !window.PadelSprites2D) return;
    const cx = previewCanvas.getContext('2d');
    cx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
    cx.fillStyle = '#0c1c3d';
    cx.fillRect(0, 0, previewCanvas.width, previewCanvas.height);
    cx.imageSmoothingEnabled = false;

    const isDark = CFG.eclipseTongas && studioChar === 'tongas';
    const sp = window.PadelSprites2D.getBakedFrame(studioChar, studioState, studioBack, isDark);
    if (sp) cx.drawImage(sp, 10, 6, 144, 152);
    const pk = window.PadelSprites2D.getPixelPadel3D(studioChar, 0.50, -0.22, 0.25, isDark, false);
    if (pk) cx.drawImage(pk, 166, 26, 92, 92);
    if (window.PadelSprites2D.getPixelBall3D) {
      const bl = window.PadelSprites2D.getPixelBall3D('#eaff2b', 3, null);
      if (bl) cx.drawImage(bl, 266, 56, 36, 36);
    }
  }

  function buildPanel() {
    if (panelEl) return panelEl;
    const el = document.createElement('div');
    el.id = 'miami-dev-panel';
    el.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:414px;max-width:94vw;max-height:90vh;overflow-y:auto;background:rgba(8,12,26,0.96);border:1px solid rgba(56,189,248,0.55);border-radius:14px;box-shadow:0 24px 60px rgba(0,0,0,0.78);color:#e2e8f0;font-family:"Rajdhani",system-ui,sans-serif;padding:16px 18px;z-index:99999;display:none;backdrop-filter:blur(10px);';

    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;border-bottom:1px solid rgba(255,255,255,0.12);padding-bottom:8px;">
        <div>
          <div style="font-size:15px;font-weight:800;letter-spacing:1.2px;color:#38bdf8;">MIAMI DESPEDIDA · DEV & ESTUDIO</div>
          <div style="font-size:11px;color:#94a3b8;">[F2] Dev · [T] Tutorial · [S+Click] Contrapared</div>
        </div>
        <button id="dev-close" style="background:#1e293b;color:#f8fafc;border:1px solid #334155;border-radius:6px;padding:3px 9px;cursor:pointer;font-weight:700;">✕</button>
      </div>
      <div id="dev-toggles" style="display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:10px;"></div>

      <div style="margin-bottom:10px;background:rgba(15,23,42,0.75);padding:8px 10px;border-radius:8px;border:1px solid rgba(255,255,255,0.08);">
        <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:4px;">
          <span>Ritmo de Peloteo (se guarda solo)</span>
          <span id="dev-tempo-val" style="color:#fde047;">${CFG.tempo.toFixed(2)}x</span>
        </div>
        <input id="dev-tempo" type="range" min="0.60" max="1.15" step="0.01" value="${CFG.tempo}" style="width:100%;accent-color:#38bdf8;cursor:pointer;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:12px;">
          <span>Barra Espaciadora → Poder:</span>
          <select id="dev-space-bind" style="background:#0f172a;color:#fde047;border:1px solid #334155;border-radius:5px;padding:2px 6px;font-weight:700;">
            <option value="auto">Auto (C / E)</option><option value="KeyC">Tecla C</option>
            <option value="KeyE">Tecla E</option><option value="KeyF">Tecla F</option><option value="off">Desactivado</option>
          </select>
        </div>
      </div>

      <div style="background:rgba(15,23,42,0.85);padding:10px;border-radius:9px;border:1px solid rgba(244,63,94,0.35);margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;color:#fb7185;margin-bottom:4px;">
          <span>CLÍMAX miami_despedida.mp3 (arranca en):</span>
          <span id="dev-climax-sec-val" style="color:#fde047;">${fmtSec(CFG.climaxStartSec)}</span>
        </div>
        <input id="dev-climax-sec" type="range" min="0" max="200" step="1" value="${CFG.climaxStartSec}" style="width:100%;accent-color:#f43f5e;cursor:pointer;margin-bottom:7px;">
        <div style="display:flex;gap:7px;margin-bottom:6px;">
          <button id="dev-inst-btn" style="flex:1;background:#0369a1;color:#fff;border:none;border-radius:6px;padding:6px;font-weight:800;cursor:pointer;font-size:11.5px;">▶ miami_inst</button>
          <button id="dev-climax-btn" style="flex:1;background:#be123c;color:#fff;border:none;border-radius:6px;padding:6px;font-weight:800;cursor:pointer;font-size:11.5px;">▶ Clímax (11)</button>
          <button id="dev-mute-btn" style="background:#1e293b;color:#cbd5e1;border:1px solid #334155;border-radius:6px;padding:6px 9px;font-weight:800;cursor:pointer;font-size:11.5px;">■ Stop</button>
        </div>
        <div style="font-size:11px;color:#94a3b8;background:rgba(2,6,23,0.7);padding:5px 7px;border-radius:5px;">
          <strong style="color:#cbd5e1;">Música:</strong> <span id="dev-climax-st">${MUS.status}</span>
        </div>
      </div>

      <div style="background:rgba(15,23,42,0.85);padding:10px;border-radius:9px;border:1px solid rgba(56,189,248,0.25);margin-bottom:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <span style="font-size:12px;font-weight:800;color:#fde047;">VISOR RÁPIDO</span>
          <span style="font-size:11px;color:#38bdf8;font-weight:700;">Motor 2.5D Cómic 60 FPS</span>
        </div>
        <div style="display:flex;gap:6px;margin-bottom:6px;">
          <select id="st-char" style="flex:1;background:#090f20;color:#fff;border:1px solid #334155;border-radius:5px;padding:4px;font-weight:700;">
            <option value="poke">Poké</option><option value="tongas">Tongas</option>
            <option value="cesar">César</option><option value="fran">Fran</option>
            <option value="randy">Randy</option><option value="brock">Brock</option>
          </select>
          <select id="st-state" style="flex:1;background:#090f20;color:#fff;border:1px solid #334155;border-radius:5px;padding:4px;font-weight:700;">
            <option value="idle0">Guardia</option>
            <option value="fwd_2">Zancada Adelante</option>
            <option value="shufR_2">Lateral Derecha</option>
            <option value="prep_fh">Carga Drive</option>
            <option value="prep_bh">Carga Revés</option>
            <option value="fh_2">Golpe Drive</option>
            <option value="bh_2">Golpe Revés</option>
            <option value="smash_windup">Salto (Arco)</option>
            <option value="smash_strike">Salto (Tijera)</option>
            <option value="cp_turn">Contrapared Giro</option>
          </select>
          <button id="st-view" style="background:#1e293b;color:#38bdf8;border:1px solid #334155;border-radius:5px;padding:4px 8px;font-weight:700;cursor:pointer;">Espalda</button>
        </div>
        <canvas id="st-preview" width="320" height="162" style="width:100%;border-radius:6px;border:1px solid rgba(255,255,255,0.1);display:block;margin-bottom:6px;image-rendering:pixelated;"></canvas>
        <div style="display:flex;gap:7px;">
          <button id="st-export" style="flex:2;background:#0284c7;color:#fff;border:none;border-radius:6px;padding:7px;font-weight:800;cursor:pointer;font-size:12px;">⬇ Exportar PNG (8×2)</button>
          <button id="dev-tut-btn" style="flex:1;background:#1e293b;color:#38bdf8;border:1px solid #38bdf8;border-radius:6px;padding:7px;font-weight:800;cursor:pointer;font-size:12px;">Tutorial</button>
        </div>
      </div>
    `;

    document.body.appendChild(el);
    panelEl = el;
    statusEl = el.querySelector('#dev-climax-st');
    previewCanvas = el.querySelector('#st-preview');

    const toggleDefs = [
      ['silenceCourtText', 'Sin Letras Cancha'],
      ['powerShowcase',    'Slow-Mo Poderes'],
      ['sprites',          'Sprites 3D→Pixel'],
      ['auras',            'Auras Sutiles'],
      ['eclipseTongas',    'Tongas Eclipse'],
      ['stageHD',          'Estadio Miami HD'],
      ['vfx',              'FX Poderes'],
      ['audioPadel',       'Audio Pádel']
    ];
    const wrap = el.querySelector('#dev-toggles');
    toggleDefs.forEach(([key, label]) => {
      const btn = document.createElement('button');
      const paint = () => {
        const on = !!CFG[key];
        btn.style.cssText = 'padding:7px 8px;border-radius:7px;cursor:pointer;font-weight:700;font-size:11.5px;text-align:left;display:flex;justify-content:space-between;align-items:center;'
          + (on ? 'background:rgba(14,116,144,0.42);border:1px solid #38bdf8;color:#f8fafc;' : 'background:rgba(15,23,42,0.85);border:1px solid #334155;color:#64748b;');
        btn.innerHTML = `<span>${label}</span><span style="color:${on ? '#4ade80' : '#ef4444'};">${on ? 'ON' : 'OFF'}</span>`;
      };
      btn.onclick = () => { CFG[key] = !CFG[key]; paint(); applyConfig(); drawStudioPreview(); };
      paint(); wrap.appendChild(btn);
    });

    el.querySelector('#dev-tempo').oninput = (e) => {
      CFG.tempo = parseFloat(e.target.value);
      el.querySelector('#dev-tempo-val').textContent = `${CFG.tempo.toFixed(2)}x`;
      try { localStorage.setItem(TEMPO_KEY, CFG.tempo.toFixed(2)); } catch (_) {}
      applyConfig();
    };
    el.querySelector('#dev-space-bind').onchange = (e) => { CFG.spacePowerBind = e.target.value; applyConfig(); };

    el.querySelector('#dev-climax-sec').oninput = (e) => {
      CFG.climaxStartSec = parseInt(e.target.value, 10) || 0;
      el.querySelector('#dev-climax-sec-val').textContent = fmtSec(CFG.climaxStartSec);
      try { localStorage.setItem(CLIMAX_SEC_KEY, String(CFG.climaxStartSec)); } catch (_) {}
    };
    el.querySelector('#dev-inst-btn').onclick = () => {
      MUS.unlocked = true; MUS.mode = 'idle';
      playTrack('inst', ['miami_inst.mp3', 'Miami_Inst.mp3'], 0);
    };
    el.querySelector('#dev-climax-btn').onclick = () => {
      MUS.unlocked = true; MUS.mode = 'idle';
      playTrack('climax', ['miami_despedida.mp3', 'Miami_Despedida.mp3'], CFG.climaxStartSec);
    };
    el.querySelector('#dev-mute-btn').onclick = () => {
      playSeqId++;
      if (MUS.activeAudio) { stopPreviousDirectorAudio(MUS.activeAudio); MUS.activeAudio = null; }
      silenceAllOtherMusic(null);
      MUS.mode = 'muted';
      MUS.status = 'Silenciado manualmente';
      refreshStatus();
    };

    el.querySelector('#st-char').onchange = (e) => { studioChar = e.target.value; drawStudioPreview(); };
    el.querySelector('#st-state').onchange = (e) => { studioState = e.target.value; drawStudioPreview(); };
    const vBtn = el.querySelector('#st-view');
    vBtn.onclick = () => { studioBack = !studioBack; vBtn.textContent = studioBack ? 'Espalda' : 'Frente'; drawStudioPreview(); };
    el.querySelector('#st-export').onclick = () => {
      if (window.PadelSprites2D) window.PadelSprites2D.exportSpritesheetPNG(studioChar, studioBack, CFG.eclipseTongas && studioChar === 'tongas');
    };
    el.querySelector('#dev-close').onclick = () => togglePanel(false);
    el.querySelector('#dev-tut-btn').onclick = () => { togglePanel(false); toggleTutorial(true); };
    return el;
  }

  function togglePanel(force) {
    const el = buildPanel();
    const open = (typeof force === 'boolean') ? force : (el.style.display === 'none');
    el.style.display = open ? 'block' : 'none';
    if (open) { applyConfig(); refreshStatus(); drawStudioPreview(); }
  }

  const boot = () => hookBurstRender();
  if (!boot()) {
    const iv = setInterval(() => { if (boot()) clearInterval(iv); }, 120);
    setTimeout(() => clearInterval(iv), 5000);
  }

  window.addEventListener('DOMContentLoaded', () => {
    buildTutorial(); // Solo se abre bajo demanda con [T] o botón "?" (sin duplicar el tutorial de index.html)
  });

  setTimeout(applyConfig, 350);
  setTimeout(applyConfig, 1200);

  window.MiamiDevPanel = { toggle: () => {}, toggleTutorial, config: CFG, apply: applyConfig };
})(window);