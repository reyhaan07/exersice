/* Daily workout: superset cards, per-round completion, logging, check-in,
   warm-up/cool-down, skip/modify. Every change is saved immediately. */
(function () {
  'use strict';
  const WT = (window.WT = window.WT || {});
  WT.views = WT.views || {};
  const { esc } = WT;
  const icon = (n, c) => WT.ui.icon(n, c);
  const M = () => WT.model;

  const openDetails = new Set(); // remembers expanded panels across re-renders
  let D = null; // current date

  const WARMUPS = {
    strength: ['March on the spot — 1 minute', 'Arm circles — 10 each direction', 'Hip circles — 10 each direction', '10 bodyweight squats', '10 wall push-ups', 'A few light practice reps of your first exercise'],
    conditioning: ['Easy marching — 1 minute', 'Shoulder rolls — 10 each direction', 'Gentle torso rotations — 10', 'Slow shadowboxing at 50% — 1 minute'],
    recovery: ['Easy walking around the room — 2–3 minutes', 'Slow, deep breathing'],
    rest: []
  };
  const COOLDOWN = ['Easy walking — 2–3 minutes', 'Slow breathing to bring your heart rate down', 'Gentle stretches for the muscles you trained (20–30 s each)'];

  function repLimits(unit) {
    return unit === 'sec' ? { max: 3600, label: 'Seconds' } : unit === 'min' ? { max: 600, label: 'Minutes' } : { max: 999, label: unit === 'reps' ? 'Reps' : WT.UNITS[unit].label };
  }

  /* ---------------- Rendering pieces ---------------- */
  function session() { return M().getSession(D); }
  function plan() { return M().planFor(D); }

  function summaryHtml() {
    const st = M().stats(D);
    const ses = session();
    return WT.ui.bar(st.pct) +
      '<div class="summary-row"><span><b>' + st.pct + '%</b> · ' + st.roundsDone + '/' + st.roundsTotal + ' rounds</span>' +
      '<span>Supersets ' + st.ssDone + '/' + st.ssTotal + '</span><span>Exercises ' + st.exDone + '/' + st.exTotal + '</span></div>' +
      (ses && ses.startedAt ? '<p class="small muted">Started ' + esc(WT.fmtTime(ses.startedAt)) + (ses.completedAt ? ' · finished ' + esc(WT.fmtTime(ses.completedAt)) : ' · last saved ' + esc(WT.relTime(ses.updatedAt))) + '</p>' : '');
  }

  function ssHeadHtml(ss) {
    const ses = session();
    let done = 0, total = 0;
    ss.items.forEach((it) => {
      const e = ses && ses.entries[it.id];
      const n = M().roundCount(it, e);
      total += n; done += Math.min(n, e ? e.rounds.filter((r) => r.done).length : 0);
    });
    const at = ses && ses.ssDoneAt[ss.id];
    const label = ss.label.length === 1 ? 'Superset ' + ss.label : ss.label;
    return '<div><p class="eyebrow">' + esc(ss.items.length > 1 && plan().type !== 'recovery' ? label : (ss.name || label)) + '</p><h3>' + esc(ss.items.length > 1 && plan().type !== 'recovery' ? ss.name : 'Recovery') + '</h3></div>' +
      (at ? '<span class="chip st-completed">' + icon('check') + ' Done ' + esc(WT.fmtTime(at)) + '</span>'
        : '<span class="chip">' + done + '/' + total + ' rounds</span>');
  }

  function compareHtml(item, entry) {
    const prev = M().previousEntry(D, item.exId);
    if (!prev) return '<span class="muted">First time logging this exercise — this sets your baseline.</span>';
    const pm = M().metrics(prev.entry);
    const prevDesc = (pm.reps.length ? pm.reps.join(', ') + ' ' + M().unitShort(prev.item.unit) : '') +
      (pm.weight !== null ? (pm.reps.length ? ' · ' : '') + WT.kgToDisplay(pm.weight) + ' ' + WT.weightUnit() : '');
    const c = M().compare(entry, prev.entry);
    let res = '';
    if (c.dir !== 'none') {
      const word = { up: 'Improved', down: 'Lower than last time', same: 'Same as last time', mixed: 'Mixed' }[c.dir];
      res = '<span class="delta ' + c.dir + '">' + icon(c.dir === 'up' ? 'up' : c.dir === 'down' ? 'down' : 'minus') + word + ' (' + esc(c.parts.map((p) => p.label).join(', ')) + ')</span>';
    }
    return '<span class="muted">Last time (' + esc(WT.fmtDate(prev.date)) + '): ' + esc(prevDesc || 'no reps logged') + '</span>' + res;
  }

  function exerciseHtml(item, weekCfg) {
    const ses = session();
    const entry = ses ? ses.entries[item.id] : null;
    const ex = WT.store.state.exercises[item.exId] || { name: item.name, description: '', technique: [], instructions: [], mistakes: [] };
    const n = M().roundCount(item, entry);
    const rounds = entry ? entry.rounds : [];
    const doneCount = rounds.filter((r) => r.done).length;
    const allDone = doneCount >= n;
    const target = (entry && entry.target) || item.target;
    const aim = M().aimText(item, weekCfg.repGuide, target);
    const unitS = M().unitShort(item.unit);
    const lim = repLimits(item.unit);
    const skipped = ses && ses.status === 'skipped';

    let h = '<article class="ex-card' + (allDone ? ' done' : '') + '" id="ex-' + esc(item.id) + '" data-item="' + esc(item.id) + '">';
    h += '<div class="ex-top"><label class="check big" title="Mark all rounds complete">' +
      '<input type="checkbox" data-ex-check ' + (allDone ? 'checked' : '') + ' ' + (skipped ? 'disabled' : '') + ' aria-label="Mark all rounds of ' + esc(ex.name) + ' complete"><span class="box">' + icon('check') + '</span></label>' +
      '<div class="ex-title"><h4><a href="#/library/' + esc(item.exId) + '">' + esc(ex.name) + '</a></h4>' +
      '<div class="ex-meta"><span class="pill">' + icon('today') + esc(M().targetText(item, target)) + '</span>' +
      '<span class="pill">' + esc(WT.plural(n, 'round')) + '</span>' +
      (item.rest > 0 ? '<button type="button" class="pill pill-btn" data-rest="' + item.rest + '" aria-label="Start ' + item.rest + ' second rest timer">' + icon('timer') + 'Rest ' + item.rest + ' s ' + icon('play', 'tiny') + '</button>' : '<span class="pill">No rest</span>') +
      '</div></div></div>';
    if (ex.description) h += '<p class="ex-desc">' + esc(ex.description) + '</p>';
    const showRir = weekCfg.rir && plan().type === 'strength' && item.unit === 'reps';
    h += '<p class="aim">' + icon('flame') + 'Week ' + plan().week + ' aim: <b>' + esc(aim) + ' ' + esc(unitS === 's' ? 's' : unitS) + (item.perSide ? ' per ' + esc(item.sideLabel) : '') + '</b>' +
      (weekCfg.repGuide === 'build' && /–/.test(aim) ? ' · add reps gradually' : '') +
      (showRir ? ' · keep ' + esc(weekCfg.rir) + ' in reserve' : '') + '</p>';
    if (item.note) h += '<p class="callout info small">' + icon('info') + '<span>' + esc(item.note) + '</span></p>';
    if (ex.safety) h += '<div class="callout danger small">' + icon('alert') + '<span>' + esc(ex.safety) + '</span></div>';

    // Rounds
    h += '<div class="rounds" role="group" aria-label="Rounds for ' + esc(ex.name) + '">';
    for (let i = 0; i < n; i++) {
      const r = rounds[i] || { done: false, reps: null };
      h += '<div class="round-row' + (r.done ? ' done' : '') + '">' +
        '<label class="check"><input type="checkbox" data-round="' + i + '" ' + (r.done ? 'checked' : '') + ' ' + (skipped ? 'disabled' : '') + '><span class="box">' + icon('check') + '</span>' +
        '<span class="round-label">Round ' + (i + 1) + (r.done && r.at ? '<small>' + esc(WT.fmtTime(r.at)) + '</small>' : '') + '</span></label>' +
        '<div class="field inline"><label class="sr-only" for="reps-' + esc(item.id) + '-' + i + '">' + esc(lim.label) + ' completed, round ' + (i + 1) + '</label>' +
        '<input id="reps-' + esc(item.id) + '-' + i + '" class="reps-input" type="number" inputmode="numeric" min="0" max="' + lim.max + '" step="1" data-reps="' + i + '" value="' + (r.reps === null || r.reps === undefined ? '' : r.reps) + '" placeholder="' + esc(String(aim).split('–')[0]) + '">' +
        '<span class="unit">' + esc(unitS) + '</span></div></div>';
    }
    h += '<div class="round-tools"><button type="button" class="btn ghost xs" data-add-round>' + icon('plus') + 'Add round</button>' +
      (n > item.rounds ? '<button type="button" class="btn ghost xs" data-remove-round>' + icon('minus') + 'Remove extra round</button>' : '') + '</div>';
    h += '</div>';

    h += '<div class="compare" data-compare>' + compareHtml(item, entry) + '</div>';

    // Log details
    const logKey = D + ':' + item.id + ':log', techKey = D + ':' + item.id + ':tech';
    const wl = WT.weightLimits(0, 100);
    const prev = M().previousEntry(D, item.exId);
    const lastW = prev && prev.entry.weight !== null ? WT.kgToDisplay(prev.entry.weight) : null;
    h += '<details class="ex-details" data-key="' + esc(logKey) + '" ' + (openDetails.has(logKey) ? 'open' : '') + '><summary>Log details' + icon('chevD', 'chev') + '</summary><div class="details-body"><div class="log-grid">' +
      '<div class="field"><label for="tg-' + esc(item.id) + '">Target (' + esc(unitS) + ')</label><input id="tg-' + esc(item.id) + '" data-field="target" value="' + esc(target) + '" inputmode="text" placeholder="e.g. 10–12"></div>' +
      '<div class="field"><label>Actual total</label><output class="out" data-total>' + (function () { const m = M().metrics(entry); return m && m.reps.length ? m.total + ' ' + esc(unitS) : '—'; })() + '</output></div>' +
      '<div class="field"><label>Sets completed</label><output class="out" data-sets>' + doneCount + ' of ' + n + '</output></div>' +
      (ex.loadable ? '<div class="field"><label for="w-' + esc(item.id) + '">Backpack / load (' + WT.weightUnit() + ')</label><input id="w-' + esc(item.id) + '" type="number" inputmode="decimal" min="0" max="' + wl.max + '" step="0.5" data-field="weight" value="' + (entry && entry.weight !== null ? WT.kgToDisplay(entry.weight) : '') + '" placeholder="' + (lastW !== null ? 'last ' + lastW : 'optional') + '">' +
        (lastW !== null && !(entry && entry.weight !== null) ? '<button type="button" class="link-btn" data-use-last="' + lastW + '">Use last (' + lastW + ' ' + WT.weightUnit() + ')</button>' : '') + '</div>' : '') +
      '<div class="field"><label for="d-' + esc(item.id) + '">Difficulty (1–10)</label><select id="d-' + esc(item.id) + '" data-field="difficulty"><option value="">Not rated</option>' +
        Array.from({ length: 10 }, (_, i) => '<option value="' + (i + 1) + '" ' + (entry && entry.difficulty === i + 1 ? 'selected' : '') + '>' + (i + 1) + (i === 0 ? ' — very easy' : i === 4 ? ' — moderate' : i === 7 ? ' — hard' : i === 9 ? ' — maximal' : '') + '</option>').join('') + '</select></div>' +
      '<div class="field span-all"><label for="n-' + esc(item.id) + '">Notes</label><textarea id="n-' + esc(item.id) + '" data-field="notes" rows="2" maxlength="500" placeholder="How did it feel? Technique cues, assistance used…">' + esc(entry ? entry.notes : '') + '</textarea></div>' +
      '</div></div></details>';

    // Technique
    h += '<details class="ex-details" data-key="' + esc(techKey) + '" ' + (openDetails.has(techKey) ? 'open' : '') + '><summary>Technique' + icon('chevD', 'chev') + '</summary><div class="details-body">' +
      (ex.technique.length ? '<h5>Key cues</h5><ul class="bullets">' + ex.technique.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
      (ex.instructions.length ? '<h5>How to</h5><ol class="steps">' + ex.instructions.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ol>' : '') +
      (ex.mistakes && ex.mistakes.length ? '<h5>Avoid</h5><ul class="bullets">' + ex.mistakes.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
      (ex.easier ? '<p class="small"><b>Easier:</b> ' + esc(ex.easier) + '</p>' : '') +
      (ex.harder ? '<p class="small"><b>Harder:</b> ' + esc(ex.harder) + '</p>' : '') +
      '<a class="btn ghost xs" href="#/library/' + esc(item.exId) + '">Open in library</a></div></details>';

    h += '</article>';
    return h;
  }

  function checkinHtml(ses) {
    const c = ses && ses.checkin;
    const key = 'checkin';
    const open = openDetails.has(key) || (!c && D === WT.today());
    let warn = '';
    if (c) {
      if (c.jointPain) warn += '<div class="callout danger small">' + icon('alert') + '<span><b>Joint pain reported' + (c.painArea ? ' (' + esc(c.painArea) + ')' : '') + '.</b> Do not train through joint pain. Skip or swap any movement that hurts, or take a recovery day. Seek professional advice if it persists.</span></div>';
      if ((c.soreness !== null && c.soreness >= 7) || (c.fatigue !== null && c.fatigue >= 8)) warn += '<div class="callout warn small">' + icon('alert') + '<span>High soreness or fatigue. Consider one round per superset, easier variations, or a recovery session — then mark the workout as modified.</span></div>';
      if (c.sleep === 'poor') warn += '<div class="callout info small">' + icon('info') + '<span>Poor sleep — keep the effort easy today.</span></div>';
    }
    const opt = (v, cur) => '<option value="' + v + '" ' + (cur === v ? 'selected' : '') + '>' + v + '</option>';
    return '<section class="card" id="checkin-card"><details class="plain-details" data-key="' + key + '" ' + (open ? 'open' : '') + '><summary class="card-head"><div><h3>Pain &amp; fatigue check-in</h3>' +
      '<p class="small muted">' + (c ? 'Saved ' + esc(WT.fmtTime(c.at)) + ' · soreness ' + (c.soreness === null ? '—' : c.soreness) + '/10 · fatigue ' + (c.fatigue === null ? '—' : c.fatigue) + '/10 · joint pain: ' + (c.jointPain ? 'yes' : 'no') : 'Quick check before you train') + '</p></div>' + icon('chevD', 'chev') + '</summary>' +
      '<form class="checkin-form" data-checkin novalidate>' +
        '<fieldset class="field"><legend>Any joint pain today?</legend><div class="seg">' +
          '<label><input type="radio" name="jp" value="no" ' + (!c || !c.jointPain ? 'checked' : '') + '><span>No</span></label>' +
          '<label><input type="radio" name="jp" value="yes" ' + (c && c.jointPain ? 'checked' : '') + '><span>Yes</span></label></div></fieldset>' +
        '<div class="field"><label for="ci-area">Where? (if yes)</label><input id="ci-area" name="area" maxlength="60" value="' + esc(c ? c.painArea : '') + '" placeholder="e.g. left elbow"></div>' +
        '<div class="row2"><div class="field"><label for="ci-sore">Muscle soreness (0 none – 10 severe)</label><select id="ci-sore" name="soreness"><option value="">—</option>' + Array.from({ length: 11 }, (_, i) => opt(i, c ? c.soreness : null)).join('') + '</select></div>' +
        '<div class="field"><label for="ci-fat">Fatigue (1 fresh – 10 exhausted)</label><select id="ci-fat" name="fatigue"><option value="">—</option>' + Array.from({ length: 10 }, (_, i) => opt(i + 1, c ? c.fatigue : null)).join('') + '</select></div></div>' +
        '<div class="field"><label for="ci-sleep">Sleep last night</label><select id="ci-sleep" name="sleep"><option value="">—</option>' +
          ['good', 'ok', 'poor'].map((v) => '<option value="' + v + '" ' + (c && c.sleep === v ? 'selected' : '') + '>' + v[0].toUpperCase() + v.slice(1) + '</option>').join('') + '</select></div>' +
        '<div class="field"><label for="ci-notes">Notes</label><textarea id="ci-notes" name="notes" rows="2" maxlength="300">' + esc(c ? c.notes : '') + '</textarea></div>' +
        '<button class="btn primary sm" type="submit">Save check-in</button></form></details>' + warn + '</section>';
  }

  function warmHtml(ses, p, kind) {
    const done = ses && ses[kind === 'warm' ? 'warmupDone' : 'cooldownDone'];
    const list = kind === 'warm' ? (WARMUPS[p.type] || WARMUPS.strength) : COOLDOWN;
    const title = kind === 'warm' ? 'Warm-up (about 5 minutes)' : 'Cool-down';
    return '<section class="card warm-card' + (done ? ' done' : '') + '"><div class="card-head"><div><p class="eyebrow">' + (kind === 'warm' ? 'Before you start' : 'When you finish') + '</p><h3>' + title + '</h3></div>' +
      '<label class="check"><input type="checkbox" data-' + kind + ' ' + (done ? 'checked' : '') + '><span class="box">' + icon('check') + '</span><span>' + (done ? 'Done ' + esc(WT.fmtTime(done)) : 'Mark done') + '</span></label></div>' +
      '<ul class="bullets">' + list.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
      (kind === 'cool' && p.cooldownNote ? '<p class="small"><b>' + esc(p.cooldownNote) + '</b></p>' : '') +
      (kind === 'cool' ? '<a class="btn ghost xs" href="#/flexibility">Log stretches in the Flexibility tracker</a>' : '') + '</section>';
  }

  function statusActionsHtml(ses) {
    const skipped = ses && ses.status === 'skipped';
    let h = '<section class="card" id="status-card"><div class="card-head"><h3>Workout status</h3>' + WT.ui.statusChip(M().status(D)) + '</div>';
    if (skipped) {
      h += '<p class="muted">Marked as skipped' + (ses.skipReason ? ': “' + esc(ses.skipReason) + '”' : '') + '. Your progress and streak history are not reset.</p><button class="btn ghost sm" data-unskip>Undo skip</button>';
    } else {
      if (ses && ses.modified) {
        h += '<div class="callout info small">' + icon('edit') + '<span><b>Modified workout.</b> ' + esc(ses.modNote || '') + '</span></div>' +
          '<label class="switch"><input type="checkbox" data-count-done ' + (ses.countAsDone ? 'checked' : '') + '><span class="track"></span><span>Count this modified workout as completed</span></label>';
      }
      h += '<div class="btn-row"><button class="btn ghost sm" data-modify>' + icon('edit') + (ses && ses.modified ? 'Edit modification note' : 'Mark as modified') + '</button>' +
        (ses && ses.modified ? '<button class="btn ghost sm" data-unmodify>Remove “modified”</button>' : '') +
        '<button class="btn ghost sm" data-skip>' + icon('x') + 'Skip this workout</button></div>' +
        '<p class="small muted">Skipping or missing a day never resets your programme or records.</p>';
    }
    return h + '</section>';
  }

  function render(main, params) {
    D = params.date;
    if (!WT.isISODate(D)) { main.innerHTML = WT.ui.emptyState('That date is not valid.', '<a class="btn primary" href="#/today">Go to today</a>'); return; }
    const p = plan();
    const ses = session();
    const t = WT.today();
    const wk = p.week;
    const cfg = p.weekCfg;
    const status = M().status(D);

    let h = '<div class="page workout-page">';
    // Date navigation
    h += '<div class="date-nav">' +
      '<a class="icon-btn" href="#/workout/' + WT.addDays(D, -1) + '" aria-label="Previous day">' + icon('chevL') + '</a>' +
      '<div class="date-center"><b>' + esc(WT.fmtDate(D, { weekday: 'long', day: 'numeric', month: 'short' })) + '</b>' +
      '<span class="small muted">' + (D === t ? 'Today' : D < t ? WT.plural(WT.daysBetween(D, t), 'day') + ' ago' : 'In ' + WT.plural(WT.daysBetween(t, D), 'day')) + ' · Week ' + wk + '</span></div>' +
      '<a class="icon-btn" href="#/workout/' + WT.addDays(D, 1) + '" aria-label="Next day">' + icon('chevR') + '</a></div>' +
      '<div class="date-tools">' + (D !== t ? '<a class="btn ghost xs" href="#/today">Jump to today</a>' : '') +
      '<label class="btn ghost xs date-pick">' + icon('plan') + '<span>Pick date</span><input type="date" data-date-pick value="' + D + '" aria-label="Pick a date"></label></div>';

    h += '<div class="wo-head"><div><p class="eyebrow">' + esc(WT.DAY_NAMES[p.dayKey]) + '</p><h2>' + esc(p.title) + '</h2>' + (p.focus ? '<p class="muted">' + esc(p.focus) + '</p>' : '') + '</div>' +
      '<span id="wo-status">' + WT.ui.statusChip(status) + '</span></div>';

    if (!p.supersets.length) {
      h += WT.ui.emptyState('Rest day — nothing scheduled. Gentle walking and stretching are always fine.', '<a class="btn ghost" href="#/plan/edit/' + p.dayKey + '">Edit this day</a>') + '</div>';
      main.innerHTML = h;
      bindDatePick(main);
      return;
    }

    // Week guidance
    if (p.type === 'recovery') {
      h += '<div class="callout info">' + icon('heart') + '<div><b>Recovery day.</b> Move gently and stretch to mild tension only — never into pain. Log your stretches in the Flexibility tracker if you like.</div></div>';
    } else {
      h += '<div class="callout ' + (M().isReentryWeek(wk) ? 'warn' : 'info') + '">' + icon(M().isReentryWeek(wk) ? 'alert' : 'info') + '<div>' +
        '<b>Week ' + wk + ':</b> ' + esc(WT.plural(cfg.rounds, 'round')) + ' per superset · ' + esc(WT.REP_GUIDES[cfg.repGuide] || '').toLowerCase() + (cfg.rir ? ' · keep ' + esc(cfg.rir) + ' reps in reserve' : '') + '. ' + esc(p.type === 'strength' ? cfg.load || '' : '') +
        (M().isReentryWeek(wk) ? '<br><b>No training to failure during the first two weeks.</b>' : '') + '</div></div>';
    }

    if (ses && D >= t && M().planChanged(D)) {
      h += '<div class="callout info" id="plan-changed">' + icon('info') + '<div>Your schedule or week settings changed after this workout was started. <button class="btn sm primary" data-sync>Update this workout</button><br><span class="small muted">Logged rounds, reps and notes are kept.</span></div></div>';
    }

    h += '<section class="card summary-card"><div id="wo-summary">' + summaryHtml() + '</div>' +
      '<p class="small muted split-note">' + icon('timer') + ' Split it up if you like — e.g. Superset A in the morning, B in the afternoon, C in the evening. Every tick saves instantly.</p></section>';

    if (ses && ses.status === 'skipped') h += statusActionsHtml(ses);

    h += checkinHtml(ses);
    h += warmHtml(ses, p, 'warm');

    p.supersets.forEach((ss) => {
      h += '<section class="card superset" id="ss-' + esc(ss.id) + '"><div class="card-head ss-head" id="ss-head-' + esc(ss.id) + '">' + ssHeadHtml(ss) + '</div>' +
        ss.items.map((it) => exerciseHtml(it, cfg)).join('') + '</section>';
    });

    if (p.dayKey === 'sat' || p.supersets.some((ss) => ss.items.some((i) => i.exId === 'shadowboxing'))) {
      h += '<section class="card"><div class="card-head"><h3>Punching practice log</h3></div><p class="muted small">Record this session’s punches, technique focus and observations. The tracker records practice — it does not measure punching speed.</p>' +
        '<a class="btn ghost sm" href="#/progress/punching">' + icon('glove') + 'Log shadowboxing session</a></section>';
    }

    h += warmHtml(ses, p, 'cool');
    if (!(ses && ses.status === 'skipped')) h += statusActionsHtml(ses);
    h += '</div>';
    main.innerHTML = h;
    bind(main);
  }

  /* ---------------- Partial refreshes (keep focus and scroll) ---------------- */
  function refreshAfterRounds(main, itemId) {
    const p = plan();
    const cfg = p.weekCfg;
    const ss = p.supersets.find((s) => s.items.some((i) => i.id === itemId));
    const item = ss && ss.items.find((i) => i.id === itemId);
    if (!item) { WT.app.rerender(); return; }
    const active = document.activeElement;
    const focusSel = active && active.closest('.ex-card') ? (active.matches('[data-round]') ? '[data-round="' + active.dataset.round + '"]' : active.matches('[data-ex-check]') ? '[data-ex-check]' : null) : null;
    const card = main.querySelector('#ex-' + CSS.escape(itemId));
    if (card) card.outerHTML = exerciseHtml(item, cfg);
    const head = main.querySelector('#ss-head-' + CSS.escape(ss.id));
    if (head) head.innerHTML = ssHeadHtml(ss);
    main.querySelector('#wo-summary').innerHTML = summaryHtml();
    main.querySelector('#wo-status').innerHTML = WT.ui.statusChip(M().status(D));
    const sc = main.querySelector('#status-card .card-head .chip');
    if (sc) sc.outerHTML = WT.ui.statusChip(M().status(D));
    if (focusSel) { const el = main.querySelector('#ex-' + CSS.escape(itemId) + ' ' + focusSel); if (el) el.focus({ preventScroll: true }); }
  }
  function refreshDerived(main, itemId) {
    const ses = session();
    const p = plan();
    const item = M().findItem(p, itemId);
    const card = main.querySelector('#ex-' + CSS.escape(itemId));
    if (!item || !card || !ses) return;
    const entry = ses.entries[itemId];
    card.querySelector('[data-compare]').innerHTML = compareHtml(item, entry);
    const m = M().metrics(entry);
    card.querySelector('[data-total]').textContent = m && m.reps.length ? m.total + ' ' + M().unitShort(item.unit) : '—';
  }

  function bindDatePick(main) {
    const dp = main.querySelector('[data-date-pick]');
    if (dp) dp.addEventListener('change', () => { if (WT.isISODate(dp.value)) location.hash = '#/workout/' + dp.value; });
  }

  function bind(main) {
    bindDatePick(main);
    const A = M().actions;

    // Remember which panels are open
    main.addEventListener('toggle', (e) => {
      const d = e.target;
      if (d.tagName !== 'DETAILS' || !d.dataset.key) return;
      if (d.open) openDetails.add(d.dataset.key); else openDetails.delete(d.dataset.key);
    }, true);

    main.addEventListener('change', (e) => {
      const el = e.target;
      const card = el.closest('.ex-card');
      const itemId = card && card.dataset.item;

      if (el.matches('[data-round]')) {
        const ok = A.setRound(D, itemId, +el.dataset.round, el.checked);
        refreshAfterRounds(main, itemId);
        if (ok !== false && el.checked) {
          const item = M().findItem(plan(), itemId);
          if (WT.store.state.settings.autoRest && item && item.rest > 0) WT.timer.start(item.rest, WT.model.exName(item.exId));
          if (M().status(D) === 'completed') WT.ui.toast('Workout complete — great work! Don’t forget your cool-down.', 'good');
        }
        return;
      }
      if (el.matches('[data-ex-check]')) {
        A.setAllRounds(D, itemId, el.checked);
        refreshAfterRounds(main, itemId);
        if (el.checked && M().status(D) === 'completed') WT.ui.toast('Workout complete — great work! Don’t forget your cool-down.', 'good');
        return;
      }
      if (el.matches('[data-reps]')) {
        const item = M().findItem(plan(), itemId);
        const lim = repLimits(item.unit);
        const v = WT.validateNumber(el.value, { min: 0, max: lim.max, integer: true, label: lim.label });
        if (!v.ok) { WT.setFieldError(el, v.error); return; }
        WT.setFieldError(el, '');
        A.setRoundReps(D, itemId, +el.dataset.reps, v.value);
        refreshDerived(main, itemId);
        return;
      }
      if (el.matches('[data-field]')) {
        const f = el.dataset.field;
        if (f === 'weight') {
          const lim = WT.weightLimits(0, 100);
          const v = WT.validateNumber(el.value, { min: lim.min, max: lim.max, label: 'Load' });
          if (!v.ok) { WT.setFieldError(el, v.error); return; }
          WT.setFieldError(el, '');
          A.setEntryField(D, itemId, 'weight', v.value === null ? null : WT.displayToKg(v.value));
          refreshDerived(main, itemId);
        } else if (f === 'difficulty') {
          A.setEntryField(D, itemId, 'difficulty', el.value === '' ? null : +el.value);
        } else if (f === 'target') {
          const norm = WT.normaliseRange(el.value);
          if (!norm) { WT.setFieldError(el, 'Use a number or range, e.g. 8 or 10–12.'); return; }
          WT.setFieldError(el, '');
          el.value = norm;
          A.setEntryField(D, itemId, 'target', norm);
          refreshAfterRounds(main, itemId);
        } else if (f === 'notes') {
          A.setEntryField(D, itemId, 'notes', el.value.slice(0, 500));
        }
        return;
      }
      if (el.matches('[data-warm]') || el.matches('[data-cool]')) {
        const key = el.matches('[data-warm]') ? 'warmupDone' : 'cooldownDone';
        A.setSession(D, { [key]: el.checked ? Date.now() : null });
        WT.app.rerender();
        return;
      }
      if (el.matches('[data-count-done]')) {
        A.setSession(D, { countAsDone: el.checked });
        WT.app.rerender();
      }
    });

    // Save notes while typing too (phones may close the app without a blur)
    const saveNotes = WT.debounce((el) => {
      const card = el.closest('.ex-card');
      if (card) A.setEntryField(D, card.dataset.item, 'notes', el.value.slice(0, 500));
    }, 700);
    main.addEventListener('input', (e) => { if (e.target.matches('textarea[data-field="notes"]')) saveNotes(e.target); });

    main.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const card = b.closest('.ex-card');
      const itemId = card && card.dataset.item;
      if (b.dataset.rest) {
        const item = M().findItem(plan(), itemId);
        WT.timer.start(+b.dataset.rest, item ? M().exName(item.exId) : '');
        WT.ui.toast('Rest timer started: ' + b.dataset.rest + ' s');
        return;
      }
      if (b.dataset.useLast !== undefined) {
        const input = card.querySelector('[data-field="weight"]');
        input.value = b.dataset.useLast;
        input.dispatchEvent(new Event('change', { bubbles: true }));
        b.remove();
        return;
      }
      if (b.hasAttribute('data-add-round')) { A.addRound(D, itemId); refreshAfterRounds(main, itemId); return; }
      if (b.hasAttribute('data-remove-round')) { A.removeRound(D, itemId); refreshAfterRounds(main, itemId); return; }
      if (b.hasAttribute('data-sync')) { A.syncPlan(D); WT.app.rerender(); WT.ui.toast('Workout updated to the current plan.', 'good'); return; }
      if (b.hasAttribute('data-unskip')) { A.setSession(D, { status: null, skipReason: '' }); WT.app.rerender(); return; }
      if (b.hasAttribute('data-unmodify')) { A.setSession(D, { modified: false, modNote: '', countAsDone: false }); WT.app.rerender(); return; }
      if (b.hasAttribute('data-skip')) { reasonDialog('skip'); return; }
      if (b.hasAttribute('data-modify')) { reasonDialog('modify'); }
    });

    const form = main.querySelector('[data-checkin]');
    if (form) form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const jointPain = fd.get('jp') === 'yes';
      const area = String(fd.get('area') || '').trim().slice(0, 60);
      const areaInput = form.querySelector('#ci-area');
      if (jointPain && !area) { WT.setFieldError(areaInput, 'Say where the pain is so you can track it.'); return; }
      WT.setFieldError(areaInput, '');
      A.setSession(D, {
        checkin: {
          at: Date.now(), jointPain, painArea: jointPain ? area : '',
          soreness: fd.get('soreness') === '' ? null : +fd.get('soreness'),
          fatigue: fd.get('fatigue') === '' ? null : +fd.get('fatigue'),
          sleep: String(fd.get('sleep') || ''),
          notes: String(fd.get('notes') || '').slice(0, 300)
        }
      });
      openDetails.delete('checkin');
      WT.app.rerender();
      WT.ui.toast(jointPain ? 'Check-in saved. Don’t train through joint pain.' : 'Check-in saved.', jointPain ? 'warn' : 'good');
    });
  }

  function reasonDialog(kind) {
    const ses = session();
    const isSkip = kind === 'skip';
    WT.ui.modal({
      title: isSkip ? 'Skip this workout?' : 'Mark as modified',
      content: '<p class="muted">' + (isSkip ? 'Skipping is recorded for this day only. Nothing else is reset.' : 'Note what you changed — e.g. swapped Nordic curls for glute bridges, or did one round because of fatigue.') + '</p>' +
        '<div class="field"><label for="reason">' + (isSkip ? 'Reason (optional)' : 'What changed?') + '</label><textarea id="reason" rows="3" maxlength="200">' + esc(isSkip ? '' : (ses && ses.modNote) || '') + '</textarea></div>' +
        (isSkip ? '' : '<label class="switch"><input type="checkbox" id="count-done" ' + (ses && ses.countAsDone ? 'checked' : '') + '><span class="track"></span><span>Count as completed even if not every round is ticked</span></label>') +
        '<div class="modal-actions"><button class="btn ghost" data-close>Cancel</button><button class="btn ' + (isSkip ? 'danger' : 'primary') + '" data-ok>' + (isSkip ? 'Skip workout' : 'Save') + '</button></div>',
      onMount(root, close) {
        root.querySelector('[data-ok]').addEventListener('click', () => {
          const ta = root.querySelector('#reason');
          const txt = ta.value.trim().slice(0, 200);
          if (!isSkip && !txt) { WT.setFieldError(ta, 'Add a short note about what you changed.'); return; }
          if (isSkip) M().actions.setSession(D, { status: 'skipped', skipReason: txt });
          else M().actions.setSession(D, { modified: true, modNote: txt, countAsDone: root.querySelector('#count-done').checked });
          close();
          WT.app.rerender();
          WT.ui.toast(isSkip ? 'Workout marked as skipped.' : 'Workout marked as modified.');
        });
      }
    });
  }

  WT.views.workout = {
    title: (p) => (p.date === WT.today() ? "Today's Workout" : 'Workout · ' + WT.fmtDate(p.date)),
    render
  };
})();
