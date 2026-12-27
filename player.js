/* asset-engine web player
 * Live mode: drives the deterministic 1920x1080 film iframe through
 * postMessage('film-seek') and uses the 100s score as clock + sound.
 * Video mode: 720p MP4 fallback for mobile / no WebGL2 / save-data / ?mode=video.
 */
(function () {
  'use strict';

  const W = 1920, H = 1080, DUR = 100;
  const $ = (s) => document.querySelector(s);

  const el = {
    player: $('#player'),
    screen: $('#screen'),
    film: $('#film'),
    video: $('#video'),
    intro: $('#intro'),
    statusText: $('#statusText'),
    playIntro: $('#playIntro'),
    toggle: $('#toggleBtn'),
    scrub: $('#scrub'),
    cur: $('#curTime'),
    mute: $('#muteBtn'),
    fs: $('#fsBtn'),
  };

  const params = new URLSearchParams(location.search);
  const requested = params.get('mode');
  const forceMode = requested === 'video' || requested === 'live'
    ? requested
    : (params.get('video') === '1' ? 'video' : (params.get('live') === '1' ? 'live' : ''));

  function detectWebGL2() {
    try {
      if (!window.WebGL2RenderingContext) return false;
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2');
      if (!gl) return false;
      const lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
      return true;
    } catch (e) {
      return false;
    }
  }

  const webgl2 = detectWebGL2();
  const coarseSmall = matchMedia('(pointer: coarse)').matches && matchMedia('(max-width: 1024px)').matches;
  const narrow = matchMedia('(max-width: 760px)').matches;
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  const initialMode = forceMode || ((!webgl2 || narrow || coarseSmall || saveData) ? 'video' : 'live');

  let mode = '';
  let ready = false;
  let started = false;
  let playing = false;
  let ended = false;
  let muted = false;
  let t = 0;

  let raf = 0;
  let lastSentFrame = -1;
  let lastTimeLabel = '';
  let liveWatchdog = 0;
  let score = null;
  let audioFailed = false;
  let wallT0 = 0;
  let wallStart = 0;
  let scrubbing = false;
  let ignoreVideoClockUntil = 0;

  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }

  function fmt(sec) {
    const s = Math.floor(clamp(sec, 0, DUR));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }

  function updateUI() {
    el.player.classList.toggle('is-playing', playing);
    el.player.classList.toggle('is-ended', ended);
    el.player.classList.toggle('is-muted', muted);
    el.player.classList.toggle('has-started', started);

    const toggleLabel = playing ? 'Pause' : (ended ? 'Replay' : 'Play');
    el.toggle.setAttribute('aria-label', toggleLabel);
    el.toggle.title = toggleLabel + ' (Space)';
    el.mute.setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
    el.mute.title = (muted ? 'Unmute' : 'Mute') + ' (M)';
    const fsLabel = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen';
    el.fs.setAttribute('aria-label', fsLabel);
    el.fs.title = fsLabel + ' (F)';
  }

  function updateTransport() {
    const v = clamp(t, 0, DUR);
    if (!scrubbing) el.scrub.value = v.toFixed(2);
    el.scrub.style.setProperty('--pct', ((v / DUR) * 100).toFixed(2) + '%');
    const label = fmt(v);
    if (label !== lastTimeLabel) {
      lastTimeLabel = label;
      el.cur.textContent = label;
    }
  }

  function sendSeek(nt, force) {
    if (mode !== 'live' || !ready || !el.film.contentWindow) return;
    const frame = Math.round(nt * 30);
    if (!force && frame === lastSentFrame) return;
    lastSentFrame = frame;
    el.film.contentWindow.postMessage({ type: 'film-seek', t: nt }, '*');
  }

  /* ---------- layout (scaled 1920x1080 iframe) ---------- */
  function layout() {
    if (mode !== 'live') return;
    const w = el.screen.clientWidth;
    const h = el.screen.clientHeight;
    if (!w || !h) return;
    const s = Math.min(w / W, h / H);
    const x = (w - W * s) / 2;
    const y = (h - H * s) / 2;
    el.film.style.transform =
      'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) scale(' + s.toFixed(6) + ')';
  }

  window.addEventListener('resize', layout);
  if (window.ResizeObserver) new ResizeObserver(layout).observe(el.screen);

  /* ---------- loading / errors ---------- */
  function setLoading(text) {
    el.intro.classList.remove('is-ready', 'is-error');
    el.intro.classList.add('is-loading');
    el.intro.inert = false;
    el.statusText.textContent = text;
    el.playIntro.disabled = true;
  }

  function markReady() {
    if (ready) return;
    ready = true;
    el.intro.classList.remove('is-loading', 'is-error');
    el.intro.classList.add('is-ready');
    el.statusText.textContent = mode === 'video' ? 'Video ready · click to play' : 'Live scene ready · click to play';
    el.playIntro.disabled = false;
    updateUI();
    updateTransport();
    layout();
  }

  function showError(message) {
    clearTimeout(liveWatchdog);
    cancelAnimationFrame(raf);
    ready = false;
    started = false;
    playing = false;
    ended = false;
    if (mode === 'video') {
      try { el.video.pause(); } catch (e) {}
    }
    if (score) {
      try { score.pause(); } catch (e) {}
    }
    el.intro.inert = false;
    el.intro.classList.remove('is-hidden', 'is-loading', 'is-ready');
    el.intro.removeAttribute('aria-hidden');
    el.intro.classList.add('is-error');
    el.statusText.textContent = message || 'Could not load the film. Try again in a moment.';
    el.playIntro.disabled = true;
    updateUI();
  }

  /* ---------- video fallback ---------- */
  function onVideoReady() {
    if (mode !== 'video' || ready) return;
    t = 0;
    ended = false;
    try { el.video.currentTime = 0; } catch (e) {}
    markReady();
  }

  function onVideoError() {
    if (mode !== 'video') return;
    showError('Could not load the film. You can download the 720p MP4 instead.');
  }

  function initVideoLoad() {
    audioFailed = false;
    setLoading('Loading film…');
    el.video.muted = muted;
    el.video.src = 'assets/asset-engine_ad_720p.mp4';
    el.video.load();
    el.video.addEventListener('loadedmetadata', onVideoReady, { once: true });
  }

  function initVideoMode() {
    mode = 'video';
    el.player.dataset.mode = 'video';
    el.film.hidden = true;
    el.film.removeAttribute('src');
    el.video.hidden = false;
    el.video.style.display = 'block';
    initVideoLoad();
  }

  /* ---------- live film ---------- */
  function onFilmReady() {
    if (mode !== 'live' || ready) return;
    clearTimeout(liveWatchdog);
    lastSentFrame = -1;
    markReady();
    sendSeek(0, true);
  }

  function onFilmMessage(ev) {
    if (!el.film.contentWindow || ev.source !== el.film.contentWindow) return;
    const d = ev.data || {};
    if (d.type === 'film-ready') {
      onFilmReady();
    } else if (d.type === 'film-error' && mode === 'live' && !ready) {
      switchToVideo();
    }
  }

  function switchToVideo() {
    if (mode === 'video') return;
    clearTimeout(liveWatchdog);
    window.removeEventListener('message', onFilmMessage);
    if (score) {
      try { score.pause(); score.removeAttribute('src'); score.load(); } catch (e) {}
      score = null;
    }
    mode = 'video';
    el.player.dataset.mode = 'video';
    el.film.hidden = true;
    el.film.removeAttribute('src');
    el.video.hidden = false;
    el.video.style.display = 'block';
    ready = false;
    started = false;
    playing = false;
    ended = false;
    t = 0;
    updateUI();
    initVideoLoad();
  }

  function initLive() {
    mode = 'live';
    el.player.dataset.mode = 'live';
    el.video.hidden = true;
    el.film.hidden = false;
    el.film.style.display = 'block';
    setLoading('Loading real-time scene…');
    layout();

    if (!audioFailed) {
      score = new Audio();
      score.preload = 'auto';
      score.volume = 1;
      score.muted = muted;
      score.src = 'assets/audio/asset_engine_score.m4a';
      score.addEventListener('error', () => {
        audioFailed = true;
        if (playing) {
          wallT0 = t;
          wallStart = performance.now();
        }
      }, { once: true });
      score.addEventListener('loadedmetadata', () => {
        try { score.currentTime = clamp(t, 0, DUR); } catch (e) {}
      }, { once: true });
    }

    window.addEventListener('message', onFilmMessage);
    liveWatchdog = window.setTimeout(() => {
      if (mode === 'live' && !ready) switchToVideo();
    }, 15000);

    el.film.src = 'ad.html';
    layout();
  }

  /* ---------- playback ---------- */
  function resetToStart() {
    ended = false;
    t = 0;
    wallT0 = 0;
    wallStart = performance.now();
    lastSentFrame = -1;
    if (mode === 'video') {
      try { el.video.currentTime = 0; } catch (e) {}
    } else {
      if (score && !audioFailed) {
        try { score.currentTime = 0; } catch (e) {}
      }
      sendSeek(0, true);
    }
    updateUI();
    updateTransport();
  }

  function hideIntro() {
    if (el.intro.classList.contains('is-hidden')) return;
    el.intro.classList.add('is-hidden');
    el.intro.setAttribute('aria-hidden', 'true');
    if (el.intro.contains(document.activeElement)) {
      el.toggle.focus({ preventScroll: true });
    }
    window.setTimeout(() => {
      if (el.intro.classList.contains('is-hidden')) el.intro.inert = true;
    }, 600);
  }

  function finish() {
    if (ended && !playing) return;
    cancelAnimationFrame(raf);
    playing = false;
    ended = true;
    started = true;
    t = DUR;
    if (mode === 'video') {
      try { el.video.pause(); } catch (e) {}
    } else {
      if (score) {
        try { score.pause(); } catch (e) {}
      }
      sendSeek(DUR, true);
    }
    updateUI();
    updateTransport();
  }

  function tick() {
    if (!playing) return;

    if (mode === 'video') {
      if (performance.now() < ignoreVideoClockUntil) {
        updateTransport();
        raf = requestAnimationFrame(tick);
        return;
      }
      const nt = el.video.currentTime || 0;
      if (el.video.ended || nt >= DUR - 0.02) {
        finish();
        return;
      }
      t = clamp(nt, 0, DUR);
      updateTransport();
      raf = requestAnimationFrame(tick);
      return;
    }

    let nt;
    if (score && !audioFailed && !score.paused) {
      nt = score.currentTime;
      if (score.ended || nt >= DUR - 0.005) {
        finish();
        return;
      }
    } else {
      nt = wallT0 + (performance.now() - wallStart) / 1000;
      if (nt >= DUR) {
        finish();
        return;
      }
    }
    t = clamp(nt, 0, DUR);
    sendSeek(t);
    updateTransport();
    raf = requestAnimationFrame(tick);
  }

  function beginPlayback() {
    if (!ready) return;
    if (!started) {
      started = true;
      hideIntro();
    }
    if (ended) resetToStart();
    ended = false;
    playing = true;

    if (mode === 'video') {
      el.video.muted = muted;
      try {
        if (Math.abs((el.video.currentTime || 0) - t) > 0.04) el.video.currentTime = t;
      } catch (e) {}
      const p = el.video.play();
      if (p && p.catch) {
        p.catch(() => {
          if (mode === 'video' && playing) {
            playing = false;
            cancelAnimationFrame(raf);
            updateUI();
          }
        });
      }
    } else {
      if (score && !audioFailed) {
        score.muted = muted;
        try { score.currentTime = t; } catch (e) {}
        const p = score.play();
        if (p && p.catch) {
          p.catch(() => {
            audioFailed = true;
            wallT0 = t;
            wallStart = performance.now();
          });
        }
      }
      wallT0 = t;
      wallStart = performance.now();
    }

    updateUI();
    updateTransport();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(tick);
  }

  function pause() {
    if (!playing) return;
    if (mode === 'video') {
      t = clamp(el.video.currentTime || t, 0, DUR);
      try { el.video.pause(); } catch (e) {}
    } else {
      if (score && !audioFailed && !score.paused) {
        t = clamp(score.currentTime, 0, DUR);
      } else {
        t = clamp(wallT0 + (performance.now() - wallStart) / 1000, 0, DUR);
      }
      if (score) {
        try { score.pause(); } catch (e) {}
      }
    }
    playing = false;
    cancelAnimationFrame(raf);
    updateUI();
    updateTransport();
  }

  function togglePlay() {
    if (!ready) return;
    if (ended) {
      resetToStart();
      beginPlayback();
      return;
    }
    if (playing) pause(); else beginPlayback();
  }

  function seekTo(nt, user) {
    if (!ready) return;
    nt = clamp(nt, 0, DUR);
    if (user && !started) {
      started = true;
      hideIntro();
    }
    t = nt;

    if (mode === 'video') {
      ignoreVideoClockUntil = performance.now() + 280;
      try { el.video.currentTime = nt; } catch (e) {}
      if (!playing) ended = nt >= DUR - 0.015;
    } else {
      if (score && !audioFailed) {
        try { score.currentTime = nt; } catch (e) {}
      }
      wallT0 = nt;
      wallStart = performance.now();
      sendSeek(nt, true);
      if (!playing) ended = nt >= DUR - 0.015;
    }

    updateUI();
    updateTransport();
    if (playing) {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    }
  }

  function toggleMute() {
    muted = !muted;
    if (mode === 'video') el.video.muted = muted;
    else if (score) score.muted = muted;
    updateUI();
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      try { document.exitFullscreen(); } catch (e) {}
      return;
    }
    if (el.player.requestFullscreen) {
      const p = el.player.requestFullscreen();
      if (p && p.catch) p.catch(() => {});
      return;
    }
    if (mode === 'video' && el.video.webkitEnterFullscreen) {
      try { el.video.webkitEnterFullscreen(); } catch (e) {}
    }
  }

  document.addEventListener('fullscreenchange', () => {
    document.body.classList.toggle('is-fs', !!document.fullscreenElement);
    updateUI();
    requestAnimationFrame(layout);
    window.setTimeout(layout, 80);
  });

  /* ---------- events ---------- */
  el.playIntro.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (ready) beginPlayback();
  });

  el.toggle.addEventListener('click', togglePlay);
  el.mute.addEventListener('click', toggleMute);
  el.fs.addEventListener('click', toggleFullscreen);

  el.screen.addEventListener('click', () => {
    if (!ready || !started) return;
    togglePlay();
  });

  el.scrub.addEventListener('pointerdown', () => { scrubbing = true; });
  window.addEventListener('pointerup', () => {
    if (!scrubbing) return;
    scrubbing = false;
    updateTransport();
  });
  window.addEventListener('pointercancel', () => {
    if (!scrubbing) return;
    scrubbing = false;
    updateTransport();
  });
  el.scrub.addEventListener('input', () => {
    if (!ready) return;
    const nt = parseFloat(el.scrub.value);
    if (Number.isFinite(nt)) seekTo(nt, true);
  });
  el.scrub.addEventListener('keydown', (e) => {
    if (!ready) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      seekTo(t + (e.key === 'ArrowRight' ? 5 : -5), true);
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      seekTo(e.key === 'Home' ? 0 : DUR, true);
    }
  });

  el.video.addEventListener('ended', () => {
    if (mode === 'video') finish();
  });
  el.video.addEventListener('error', () => {
    if (mode === 'video') onVideoError();
  });

  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const target = e.target;
    const tag = target && target.tagName ? target.tagName : '';
    const inField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    const inButton = target && target.closest && target.closest('button, a');

    if (e.code === 'Space' || e.key === ' ') {
      if (inField || inButton) return;
      e.preventDefault();
      togglePlay();
      return;
    }
    if (inField) return;

    const key = e.key.toLowerCase();
    if (key === 'k') {
      e.preventDefault();
      togglePlay();
    } else if (key === 'm') {
      e.preventDefault();
      toggleMute();
    } else if (key === 'f') {
      e.preventDefault();
      toggleFullscreen();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      if (!ready || !started) return;
      e.preventDefault();
      seekTo(t + (e.key === 'ArrowRight' ? 5 : -5), true);
    }
  });

  /* ---------- boot ---------- */
  updateUI();
  updateTransport();
  if (initialMode === 'video') initVideoMode();
  else initLive();
})();
