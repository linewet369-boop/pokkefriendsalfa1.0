// Motor de Música Dinámica (MP3 + Crossfade Clímax Vocal) + Progreso Rostremkram
(function (window) {
  'use strict';

  // Si usás UN SOLO MP3 (assets/audio/miami_despedida.mp3), poné acá en qué segundo entra el clímax cantado:
  const CLIMAX_START_SEC = 75;
  const TARGET_VOL = 0.62;
  const STORAGE_KEY = 'rostremkram_album_progress_v1';

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { cleared: [], unlocked: [1] };
  }

  function saveChapterCleared(chapterNum) {
    try {
      const prog = loadProgress();
      if (!prog.cleared.includes(chapterNum)) prog.cleared.push(chapterNum);
      if (!prog.unlocked.includes(chapterNum)) prog.unlocked.push(chapterNum);
      if (chapterNum < 9 && !prog.unlocked.includes(chapterNum + 1)) prog.unlocked.push(chapterNum + 1);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prog));
    } catch (_) {}
  }

  class DynamicMusicEngine {
    constructor() {
      this.mode = 'none'; // 'dual' | 'single' | 'none'
      this.inst = null;
      this.climax = null;
      this.single = null;
      this.currentPhase = 0;
      this.muted = false;
      this.fadeTimer = null;
      this.climaxTriggered = false;
      this._probeTracks();
    }

    _probeAudio(src) {
      return new Promise((resolve) => {
        const a = new Audio();
        a.preload = 'metadata';
        a.loop = true;
        const done = (ok) => {
          a.oncanplaythrough = null; a.onloadedmetadata = null; a.onerror = null;
          resolve(ok ? a : null);
        };
        a.onloadedmetadata = () => done(true);
        a.oncanplaythrough = () => done(true);
        a.onerror = () => done(false);
        a.src = src;
      });
    }

    async _probeTracks() {
      const [inst, climax] = await Promise.all([
        this._probeAudio('assets/audio/miami_inst.mp3'),
        this._probeAudio('assets/audio/miami_climax.mp3')
      ]);

      if (inst && climax) {
        this.inst = inst; this.climax = climax;
        this.inst.volume = 0; this.climax.volume = 0;
        this.mode = 'dual';
        if (this.currentPhase > 0) this.playPhase(this.currentPhase);
        return;
      }

      const single = inst || (await this._probeAudio('assets/audio/miami_despedida.mp3'));
      if (single) {
        this.single = single;
        this.single.volume = 0;
        this.mode = 'single';
        if (this.currentPhase > 0) this.playPhase(this.currentPhase);
      }
    }

    hasRealTracks() { return this.mode !== 'none'; }

    _showNowPlaying(label, accent = '#00f3ff') {
      let el = document.getElementById('np-banner');
      if (!el) {
        el = document.createElement('div');
        el.id = 'np-banner';
        el.style.cssText = 'position:fixed;top:14px;right:64px;z-index:9990;padding:6px 14px;background:rgba(8,10,28,0.90);border:1.5px solid #00f3ff;border-radius:999px;color:#fff;font:700 11px "Orbitron",sans-serif;letter-spacing:1px;pointer-events:none;transition:opacity 0.4s,transform 0.4s;opacity:0;transform:translateY(-8px);';
        document.body.appendChild(el);
      }
      el.textContent = label;
      el.style.borderColor = accent;
      el.style.color = accent;
      el.style.opacity = '1';
      el.style.transform = 'translateY(0)';
      clearTimeout(this._npTimer);
      this._npTimer = setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateY(-8px)'; }, 3400);
    }

    _crossfade(toAudio, fromAudio, durMs = 1100) {
      clearInterval(this.fadeTimer);
      const steps = 24, stepMs = durMs / steps;
      const startTo = toAudio ? toAudio.volume : 0;
      const startFrom = fromAudio ? fromAudio.volume : 0;
      const goalTo = this.muted ? 0 : TARGET_VOL;
      let i = 0;
      this.fadeTimer = setInterval(() => {
        i++;
        const u = Math.min(1, i / steps);
        if (toAudio) toAudio.volume = Math.max(0, Math.min(1, startTo + (goalTo - startTo) * u));
        if (fromAudio) fromAudio.volume = Math.max(0, Math.min(1, startFrom * (1 - u)));
        if (i >= steps) {
          clearInterval(this.fadeTimer);
          if (fromAudio && fromAudio !== toAudio) fromAudio.pause();
        }
      }, stepMs);
    }

    playPhase(phase = 1) {
      this.currentPhase = phase;
      if (this.mode === 'none') return false;
      if (this.muted) return true;

      if (this.mode === 'dual') {
        if (phase >= 3) {
          if (!this.climaxTriggered) {
            this.climaxTriggered = true;
            this.climax.currentTime = 0;
            this._showNowPlaying('♪ CLÍMAX VOCAL · MIAMI DESPEDIDA', '#ffea00');
          }
          this.climax.play().catch(() => {});
          this._crossfade(this.climax, this.inst, 950);
        } else {
          this.climaxTriggered = false;
          if (this.inst.paused) {
            this.inst.play().catch(() => {});
            this._showNowPlaying('♪ MIAMI DESPEDIDA (INSTRUMENTAL)', '#00f3ff');
          }
          this._crossfade(this.inst, this.climax, 800);
        }
        return true;
      }

      if (this.mode === 'single') {
        if (phase >= 3 && !this.climaxTriggered) {
          this.climaxTriggered = true;
          if (Number.isFinite(this.single.duration) && this.single.duration > CLIMAX_START_SEC + 5) {
            this.single.currentTime = CLIMAX_START_SEC;
          }
          this._showNowPlaying('♪ CLÍMAX VOCAL · MIAMI DESPEDIDA', '#ffea00');
        } else if (phase === 1 && this.single.paused) {
          this.climaxTriggered = false;
          this.single.currentTime = 0;
          this._showNowPlaying('♪ MIAMI DESPEDIDA', '#00f3ff');
        }
        this.single.play().catch(() => {});
        this._crossfade(this.single, null, 700);
        return true;
      }
      return false;
    }

    stop() {
      this.currentPhase = 0;
      this.climaxTriggered = false;
      clearInterval(this.fadeTimer);
      [this.inst, this.climax, this.single].forEach(a => {
        if (a) { a.pause(); a.volume = 0; }
      });
    }

    setMuted(m) {
      this.muted = !!m;
      if (this.muted) {
        [this.inst, this.climax, this.single].forEach(a => { if (a) a.volume = 0; });
      } else if (this.currentPhase > 0) {
        this.playPhase(this.currentPhase);
      }
    }
  }

  const music = new DynamicMusicEngine();
  window.RostremkramMusic = music;
  window.saveRostremkramProgress = saveChapterCleared;

  // Enganche limpio sobre window.sfx
  if (window.sfx && !window.sfx._mp3Hooked) {
    window.sfx._mp3Hooked = true;
    const origPlay = window.sfx.playPhaseMusic ? window.sfx.playPhaseMusic.bind(window.sfx) : () => {};
    const origStop = window.sfx.stopMusic ? window.sfx.stopMusic.bind(window.sfx) : () => {};
    const origMute = window.sfx.toggleMute ? window.sfx.toggleMute.bind(window.sfx) : () => false;

    window.sfx.playPhaseMusic = (phase = 1) => {
      if (music.hasRealTracks()) {
        origStop();
        music.playPhase(phase);
      } else {
        music.currentPhase = phase;
        origPlay(phase);
      }
    };
    window.sfx.stopMusic = () => { music.stop(); origStop(); };
    window.sfx.toggleMute = () => {
      const m = origMute();
      music.setMuted(m);
      return m;
    };
  }

  const isEmbedded = (window.parent && window.parent !== window) || /[?&]embedded=1/.test(window.location.search);

  // Botón "Volver a la Nave" en pantalla de selección + desbloqueo automático al vencer a Tongas
  function injectHubButtons() {
    const sel = document.getElementById('screen-select');
    if (sel && !document.getElementById('btn-back-hub-top')) {
      const a = document.createElement('a');
      a.id = 'btn-back-hub-top';
      a.href = isEmbedded ? '#exit-padel' : 'hub.html';
      a.textContent = isEmbedded ? '🪐 VOLVER A PLANETAS' : '🚀 VOLVER A LA NAVE';
      a.style.cssText = 'position:fixed;top:14px;right:68px;z-index:9995;padding:8px 14px;background:rgba(10,12,30,0.92);color:#00f3ff;border:2px solid #00f3ff;border-radius:8px;font:700 12px "Orbitron",sans-serif;text-decoration:none;box-shadow:0 0 16px rgba(0,243,255,0.28);';
      if (isEmbedded) {
        a.addEventListener('click', (e) => {
          e.preventDefault();
          window.parent.postMessage({ type: 'pokke_padel_exit', victory: false }, '*');
        });
      }
      sel.appendChild(a);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injectHubButtons);
  else injectHubButtons();

  function attachEndHook() {
    if (!(window.VirtuaPadelGame && window.VirtuaPadelGame.prototype && !window.VirtuaPadelGame.prototype._albumHooked)) return;
    const proto = window.VirtuaPadelGame.prototype;
    proto._albumHooked = true;

    const origEnd = proto._openEndOverlay;
    proto._openEndOverlay = function (pWon) {
      origEnd.call(this, pWon);
      if (pWon) {
        saveChapterCleared(1);
        if (isEmbedded) {
          window.parent.postMessage({
            type: 'pokke_padel_cleared',
            score: `${this.pScore ?? ''}-${this.bScore ?? ''}`
          }, '*');
        }
      }

      const overlay = document.getElementById('end-overlay');
      const rematchBtn = document.getElementById('btn-rematch');
      if (overlay && rematchBtn && !document.getElementById('btn-end-hub')) {
        const hubBtn = document.createElement('button');
        hubBtn.id = 'btn-end-hub';
        hubBtn.style.cssText = 'margin-top:10px;padding:12px 24px;background:linear-gradient(90deg,#00f3ff,#a855f7);color:#070514;border:none;border-radius:8px;font:900 13px "Orbitron",sans-serif;cursor:pointer;letter-spacing:1px;box-shadow:0 0 22px rgba(0,243,255,0.45);';
        hubBtn.addEventListener('click', () => {
          if (isEmbedded) {
            window.parent.postMessage({ type: 'pokke_padel_exit', victory: !!pWon }, '*');
          } else {
            window.location.href = 'hub.html';
          }
        });
        rematchBtn.parentElement.appendChild(hubBtn);
      }
      if (overlay && rematchBtn && isEmbedded && pWon && !document.getElementById('btn-end-next-lvl2')) {
        const lvl2Btn = document.createElement('button');
        lvl2Btn.id = 'btn-end-next-lvl2';
        lvl2Btn.textContent = '🔥 IR AL NIVEL 2: RUTA CONCRETADA';
        lvl2Btn.style.cssText = 'margin-top:10px;padding:12px 24px;background:linear-gradient(90deg,#ff2a85,#f59e0b);color:#ffffff;border:none;border-radius:8px;font:900 13px "Orbitron",sans-serif;cursor:pointer;letter-spacing:1px;box-shadow:0 0 22px rgba(255,42,133,0.45);';
        lvl2Btn.addEventListener('click', () => {
          window.parent.postMessage({ type: 'pokke_padel_next_world2' }, '*');
        });
        rematchBtn.parentElement.appendChild(lvl2Btn);
      }
      const hb = document.getElementById('btn-end-hub');
      if (hb) {
        hb.textContent = pWon
          ? (isEmbedded ? '♥ CORAZÓN #1 OBTENIDO · VOLVER A PLANETAS' : '🚀 FRAGMENTO OBTENIDO · VOLVER A LA NAVE (DESBLOQUEA CAP. 2)')
          : (isEmbedded ? '🪐 VOLVER A LOS 9 PLANETAS' : '🚀 VOLVER A LA NAVE ROSTREMKRAM');
      }
    };
  }

  attachEndHook();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachEndHook);
  }
  window.addEventListener('load', attachEndHook);
})(window);