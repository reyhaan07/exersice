/* Rest timer: 60/90/120 s presets + custom, start/pause/reset.
   Uses an end timestamp so it stays accurate when the phone screen locks,
   and is saved to LocalStorage so it survives a page reload. */
(function () {
  'use strict';
  const WT = (window.WT = window.WT || {});
  const KEY = 'wt.timer';
  const icon = (n) => WT.ui.icon(n);

  let t = { duration: 90, remaining: 90, endAt: null, running: false, label: '', finishedAt: null };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && typeof saved.duration === 'number') t = Object.assign(t, saved);
  } catch (e) { /* ignore */ }

  let tickHandle = null, audioCtx = null, sheet = null;

  function persist() { try { localStorage.setItem(KEY, JSON.stringify(t)); } catch (e) { /* ignore */ } }
  function remaining() { return t.running ? Math.max(0, (t.endAt - Date.now()) / 1000) : t.remaining; }

  function unlockAudio() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch (e) { /* ignore */ }
  }
  function beep() {
    if (!audioCtx || !WT.store.state.settings.sound) return;
    try {
      [0, 0.3, 0.6].forEach((delay) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'sine'; o.frequency.value = 880;
        const s = audioCtx.currentTime + delay;
        g.gain.setValueAtTime(0.0001, s);
        g.gain.exponentialRampToValueAtTime(0.3, s + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, s + 0.2);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(s); o.stop(s + 0.22);
      });
    } catch (e) { /* ignore */ }
  }

  function finish() {
    t.running = false; t.remaining = 0; t.endAt = null; t.finishedAt = Date.now();
    stopTick(); persist(); paint();
    beep();
    if (WT.store.state.settings.vibrate && navigator.vibrate) { try { navigator.vibrate([300, 150, 300]); } catch (e) { /* ignore */ } }
    WT.ui.toast('Rest over — ready for the next set.', 'good');
  }

  function tick() {
    if (t.running && remaining() <= 0) { finish(); return; }
    paint();
  }
  function startTick() { stopTick(); tickHandle = setInterval(tick, 250); }
  function stopTick() { if (tickHandle) clearInterval(tickHandle); tickHandle = null; }

  const timer = {
    get state() { return Object.assign({}, t, { remaining: remaining() }); },
    /** Start (or restart) with an optional new duration in seconds. */
    start(seconds, label) {
      unlockAudio();
      if (typeof seconds === 'number' && seconds > 0) { t.duration = Math.round(seconds); t.remaining = t.duration; }
      if (t.remaining <= 0) t.remaining = t.duration;
      if (label !== undefined) t.label = label;
      t.running = true; t.finishedAt = null;
      t.endAt = Date.now() + t.remaining * 1000;
      persist(); startTick(); paint();
    },
    pause() {
      if (!t.running) return;
      t.remaining = remaining(); t.running = false; t.endAt = null;
      persist(); stopTick(); paint();
    },
    reset() {
      t.running = false; t.endAt = null; t.remaining = t.duration; t.finishedAt = null;
      persist(); stopTick(); paint();
    },
    setDuration(seconds) {
      t.duration = Math.round(seconds); t.remaining = t.duration; t.running = false; t.endAt = null; t.finishedAt = null;
      persist(); stopTick(); paint();
    },
    open, close
  };

  /** Parse "90", "1:30" or "1m30" into seconds. */
  function parseDuration(s) {
    s = String(s || '').trim();
    let m;
    if ((m = /^(\d{1,3})$/.exec(s))) return +m[1];
    if ((m = /^(\d{1,2}):([0-5]\d)$/.exec(s))) return +m[1] * 60 + +m[2];
    if ((m = /^(\d{1,2})\s*m(?:in)?\s*(?:(\d{1,2})\s*s?)?$/i.exec(s))) return +m[1] * 60 + (+m[2] || 0);
    return null;
  }

  /* ---------- UI ---------- */
  function paint() {
    const rem = remaining();
    const btn = document.getElementById('timer-btn');
    if (btn) {
      const active = t.running || (rem > 0 && rem < t.duration);
      btn.classList.toggle('running', t.running);
      btn.classList.toggle('paused', !t.running && active);
      btn.classList.toggle('done', !!t.finishedAt && Date.now() - t.finishedAt < 8000);
      btn.querySelector('.timer-btn-text').textContent = active ? WT.fmtSeconds(Math.ceil(rem)) : 'Rest';
      btn.setAttribute('aria-label', active ? 'Rest timer ' + WT.fmtSeconds(Math.ceil(rem)) + (t.running ? ' running' : ' paused') : 'Open rest timer');
    }
    if (!sheet) return;
    const pct = t.duration ? (rem / t.duration) * 100 : 0;
    sheet.querySelector('[data-time]').textContent = WT.fmtSeconds(Math.ceil(rem));
    sheet.querySelector('[data-sub]').textContent = t.running ? 'Resting' + (t.label ? ' · ' + t.label : '') : rem <= 0 ? 'Done' : rem < t.duration ? 'Paused' : 'Ready · ' + WT.fmtSeconds(t.duration);
    const c = sheet.querySelector('.ring-fill');
    const circ = +c.getAttribute('stroke-dasharray');
    c.setAttribute('stroke-dashoffset', String(circ * (1 - pct / 100)));
    const sp = sheet.querySelector('[data-startpause]');
    sp.innerHTML = t.running ? icon('pause') + '<span>Pause</span>' : icon('play') + '<span>' + (rem > 0 && rem < t.duration ? 'Resume' : 'Start') + '</span>';
    sheet.querySelectorAll('[data-preset]').forEach((b) => b.classList.toggle('active', +b.dataset.preset === t.duration));
  }

  function open() {
    if (sheet) return;
    const size = 200, stroke = 10, r = (size - stroke) / 2, circ = 2 * Math.PI * r;
    const wrap = document.createElement('div');
    wrap.className = 'sheet-backdrop';
    wrap.innerHTML =
      '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="timer-title">' +
        '<div class="sheet-grip"></div>' +
        '<div class="modal-head"><h2 id="timer-title">Rest timer</h2><button class="icon-btn" data-close aria-label="Close timer">' + icon('x') + '</button></div>' +
        '<div class="timer-face"><div class="ring" style="width:' + size + 'px;height:' + size + 'px"><svg viewBox="0 0 ' + size + ' ' + size + '">' +
          '<circle class="ring-track" cx="100" cy="100" r="' + r + '" stroke-width="' + stroke + '"/>' +
          '<circle class="ring-fill" cx="100" cy="100" r="' + r + '" stroke-width="' + stroke + '" stroke-dasharray="' + circ + '" stroke-dashoffset="0" transform="rotate(-90 100 100)"/></svg>' +
          '<div class="ring-label"><b class="timer-digits" data-time aria-live="off">0:00</b><span data-sub></span></div></div></div>' +
        '<div class="preset-row" role="group" aria-label="Presets">' +
          [60, 90, 120].map((s) => '<button class="btn chip-btn" data-preset="' + s + '">' + s + ' s</button>').join('') +
        '</div>' +
        '<form class="custom-row" data-custom novalidate><div class="field grow"><label for="timer-custom">Custom (seconds or m:ss)</label>' +
          '<input id="timer-custom" inputmode="numeric" placeholder="e.g. 45 or 2:30" autocomplete="off"></div>' +
          '<button class="btn ghost" type="submit">Set</button></form>' +
        '<div class="timer-actions">' +
          '<button class="btn ghost lg" data-reset>' + icon('reset') + '<span>Reset</span></button>' +
          '<button class="btn primary lg" data-startpause></button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(wrap);
    sheet = wrap;
    requestAnimationFrame(() => wrap.classList.add('show'));
    wrap.addEventListener('click', (e) => {
      if (e.target === wrap || e.target.closest('[data-close]')) { close(); return; }
      const preset = e.target.closest('[data-preset]');
      if (preset) { timer.setDuration(+preset.dataset.preset); return; }
      if (e.target.closest('[data-reset]')) { timer.reset(); return; }
      if (e.target.closest('[data-startpause]')) { if (t.running) timer.pause(); else timer.start(); }
    });
    wrap.querySelector('[data-custom]').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = wrap.querySelector('#timer-custom');
      const sec = parseDuration(input.value);
      if (sec === null || sec < 5 || sec > 3600) { WT.setFieldError(input, 'Enter 5 s to 60 min, e.g. 45 or 2:30.'); return; }
      WT.setFieldError(input, '');
      input.value = '';
      timer.setDuration(sec);
      WT.ui.toast('Timer set to ' + WT.fmtSeconds(sec));
    });
    paint();
  }
  function close() {
    if (!sheet) return;
    const s = sheet; sheet = null;
    s.classList.remove('show');
    setTimeout(() => s.remove(), 220);
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheet) close(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

  timer.parseDuration = parseDuration;
  timer.init = function () {
    const btn = document.getElementById('timer-btn');
    if (btn) btn.addEventListener('click', open);
    if (t.running) { if (remaining() <= 0) { t.running = false; t.remaining = 0; t.endAt = null; persist(); } else startTick(); }
    paint();
  };
  WT.timer = timer;
})();
