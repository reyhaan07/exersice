/* Progress: weekly completion, strength progression, body measurements, punching tracker.
   Charts only ever show data you entered. */
(function () {
  'use strict';
  const WT = (window.WT = window.WT || {});
  WT.views = WT.views || {};
  const { esc } = WT;
  const icon = (n, c) => WT.ui.icon(n, c);
  const M = () => WT.model;
  const C = () => WT.charts;

  const TABS = [
    { id: 'overview', label: 'Overview' },
    { id: 'strength', label: 'Strength' },
    { id: 'body', label: 'Body' },
    { id: 'punching', label: 'Punching' }
  ];
  let selectedEx = null;

  function render(main, params) {
    const tab = params.tab;
    main.innerHTML = '<div class="page">' + WT.ui.tabs(TABS, tab, 'Progress sections') + '<div id="tab-body"></div></div>';
    main.querySelector('.tabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-tab]');
      if (b) location.hash = '#/progress/' + b.dataset.tab;
    });
    const body = main.querySelector('#tab-body');
    ({ overview, strength, body: bodyTab, punching })[tab](body);
  }

  /* ---------------- Overview ---------------- */
  function overview(el) {
    const t = WT.today();
    const curWeek = M().weekOf(t);
    const streak = M().streaks();
    let rounds = 0;
    M().sessionDates().forEach((d) => { const s = WT.store.state.sessions[d]; Object.keys(s.entries).forEach((k) => { rounds += s.entries[k].rounds.filter((r) => r.done).length; }); });

    const first = Math.max(1, curWeek - 11);
    const weeks = [];
    for (let n = first; n <= curWeek; n++) {
      const mon = M().mondayOfWeek(n);
      const wc = M().weekCompletion(mon);
      weeks.push({ n, mon, wc });
    }
    const recent = M().sessionDates().reverse().slice(0, 10);
    const flex7 = WT.store.state.flexLogs.filter((l) => l.date > WT.addDays(t, -7) && l.date <= t).reduce((a, l) => a + l.seconds * (l.sides || 1), 0);
    const ms = WT.store.state.flexMilestones.slice().sort((a, b) => (a.date < b.date ? 1 : -1))[0];

    let h = '<div class="stats-grid">' +
      tile('Workouts completed', M().totalCompleted(), 'All time') +
      tile('Current streak', WT.plural(streak.current, 'day'), 'Best ' + WT.plural(streak.best, 'day')) +
      tile('Rounds completed', rounds, 'Across all workouts') +
      tile('Training week', 'Week ' + curWeek, 'Started ' + WT.fmtDate(M().startMonday())) + '</div>';

    h += C().card('chart-weekly', 'Weekly completion', 'Share of planned rounds completed in each training week', C().table(['Week', 'Starts', 'Completion', 'Days done'], weeks.map((w) => ['Week ' + w.n, WT.fmtDate(w.mon), w.wc.pct + '%', w.wc.days + '/' + w.wc.daysPlanned])));

    h += '<div class="grid-2"><section class="card"><div class="card-head"><h3>Recent workouts</h3></div>';
    if (recent.length) {
      h += '<ul class="list">' + recent.map((d) => {
        const p = M().planFor(d), st = M().stats(d), s = M().status(d);
        return '<li><a class="list-link" href="#/workout/' + d + '"><div><b>' + esc(p.title) + '</b><span class="small muted">' + esc(WT.fmtDate(d)) + ' · ' + st.pct + '% of rounds</span></div>' + WT.ui.statusChip(s) + '</a></li>';
      }).join('') + '</ul>';
    } else h += WT.ui.emptyState('No workouts logged yet. Tick your first round on Today’s Workout.', '<a class="btn primary sm" href="#/today">Go to today</a>');
    h += '</section>';
    h += '<section class="card"><div class="card-head"><h3>Flexibility</h3><a class="btn ghost sm" href="#/flexibility">Open</a></div>' +
      '<p class="big-num">' + Math.round(flex7 / 60) + ' <small>min stretched in the last 7 days</small></p>' +
      (ms ? '<p class="small"><b>Latest milestone:</b> ' + esc(ms.text) + ' <span class="muted">(' + esc(WT.fmtDate(ms.date)) + ')</span></p>' : '<p class="small muted">No flexibility milestones recorded yet.</p>') + '</section></div>';
    el.innerHTML = h;
    C().bindTableToggles(el);
    if (weeks.some((w) => w.wc.done > 0)) {
      C().bars(el.querySelector('#chart-weekly'), { bars: weeks.map((w) => ({ label: 'W' + w.n, value: w.wc.pct, title: 'Week ' + w.n + ' · from ' + WT.fmtDate(w.mon) })), unit: '%', max: 100, valueName: 'of planned rounds', label: 'Weekly completion' });
    } else el.querySelector('#chart-weekly').innerHTML = WT.ui.emptyState('Complete some rounds to see weekly completion.');
  }

  function tile(label, value, sub) {
    return '<div class="stat"><span class="stat-label">' + esc(label) + '</span><b class="stat-value">' + esc(String(value)) + '</b>' + (sub ? '<span class="stat-sub">' + esc(sub) + '</span>' : '') + '</div>';
  }

  /* ---------------- Strength ---------------- */
  function seriesTable(names, seriesList, unit) {
    const dates = Array.from(new Set([].concat.apply([], seriesList.map((s) => s.map((p) => p.x))))).sort();
    return C().table(['Date'].concat(names), dates.map((d) => [WT.fmtDate(d)].concat(seriesList.map((s) => { const p = s.find((q) => q.x === d); return p ? p.y + (unit ? ' ' + unit : '') : null; }))));
  }

  function strength(el) {
    const logged = M().loggedExerciseIds().filter((id) => M().exerciseSeries(id).length);
    const exs = WT.store.state.exercises;
    logged.sort((a, b) => M().exName(a).localeCompare(M().exName(b)));
    if (!selectedEx || !logged.includes(selectedEx)) selectedEx = logged[0] || null;

    let h = '';
    // Exercise progression
    h += '<section class="card"><div class="card-head"><div><h3>Exercise progression</h3><p class="muted small">Total reps (all rounds) per workout, and the load you used</p></div></div>';
    if (logged.length) {
      h += '<div class="field"><label for="ex-pick">Exercise</label><select id="ex-pick">' + logged.map((id) => '<option value="' + esc(id) + '" ' + (id === selectedEx ? 'selected' : '') + '>' + esc(M().exName(id)) + '</option>').join('') + '</select></div>' +
        '<div id="ex-prog"></div>';
    } else h += WT.ui.emptyState('Log reps in a workout to see your progression here.');
    h += '</section>';

    const pull = M().exerciseSeries('assisted-pullup').filter((p) => p.total !== null).map((p) => ({ x: p.date, y: p.total }));
    const chin = M().exerciseSeries('assisted-chinup').filter((p) => p.total !== null).map((p) => ({ x: p.date, y: p.total }));
    h += C().card('chart-pull', 'Pull-up & chin-up progression', 'Total reps per workout (assisted)', pull.length || chin.length ? seriesTable(['Pull-ups', 'Chin-ups'], [pull, chin], 'reps') : '');

    const pushIds = ['diamond-pushup', 'pike-pushup', 'close-grip-wall-pushup'];
    const push = pushIds.map((id) => M().exerciseSeries(id).filter((p) => p.total !== null).map((p) => ({ x: p.date, y: p.total })));
    h += C().card('chart-push', 'Push-up progression', 'Total reps per workout', push.some((s) => s.length) ? seriesTable(['Diamond', 'Pike', 'Close-grip wall'], push, 'reps') : '');

    // Backpack resistance
    const loadIds = Object.keys(exs).filter((id) => exs[id].loadable);
    const byDate = {};
    const perEx = [];
    loadIds.forEach((id) => {
      const s = M().exerciseSeries(id).filter((p) => p.weight !== null);
      if (!s.length) return;
      s.forEach((p) => { byDate[p.date] = Math.max(byDate[p.date] || 0, p.weight); });
      perEx.push([M().exName(id), WT.kgToDisplay(s[0].weight) + ' ' + WT.weightUnit(), WT.kgToDisplay(s[s.length - 1].weight) + ' ' + WT.weightUnit(),
        (function () { const d = WT.round1(WT.kgToDisplay(s[s.length - 1].weight) - WT.kgToDisplay(s[0].weight)); return (d > 0 ? '+' : '') + d + ' ' + WT.weightUnit(); })(), WT.fmtDate(s[s.length - 1].date)]);
    });
    const loadSeries = Object.keys(byDate).sort().map((d) => ({ x: d, y: WT.kgToDisplay(byDate[d]) }));
    h += '<section class="card chart-card"><div class="card-head"><div><h3>Backpack resistance progression</h3><p class="muted small">Heaviest load used per workout (' + WT.weightUnit() + ')</p></div></div><div class="chart-host" id="chart-load"></div>' +
      (perEx.length ? '<h4 class="sub-h">By exercise</h4><div class="table-wrap">' + C().table(['Exercise', 'First', 'Latest', 'Change', 'Last used'], perEx) + '</div>' : '') + '</section>';

    el.innerHTML = h;
    C().bindTableToggles(el);

    const exHost = el.querySelector('#ex-prog');
    const drawEx = () => {
      const s = M().exerciseSeries(selectedEx);
      const unit = M().unitShort((function () { for (const d of M().sessionDates()) { const p = WT.store.state.sessions[d].plan; for (const ss of p.supersets) for (const it of ss.items) if (it.exId === selectedEx) return it.unit; } return 'reps'; })());
      const reps = s.filter((p) => p.total !== null).map((p) => ({ x: p.date, y: p.total }));
      const w = s.filter((p) => p.weight !== null).map((p) => ({ x: p.date, y: WT.kgToDisplay(p.weight) }));
      exHost.innerHTML = '<p class="small muted chart-sub">Total ' + esc(unit) + ' per workout</p><div class="chart-host" id="ex-reps"></div>' +
        (w.length ? '<p class="small muted chart-sub">Load (' + WT.weightUnit() + ')</p><div class="chart-host" id="ex-load"></div>' : '') +
        '<details class="plain-details"><summary class="small">Table</summary><div class="table-wrap">' +
        C().table(['Date', 'Total ' + unit, 'Best round', 'Load'], s.map((p) => [WT.fmtDate(p.date), p.total, p.best, p.weight !== null ? WT.kgToDisplay(p.weight) + ' ' + WT.weightUnit() : null])) + '</div></details>';
      if (reps.length) C().line(exHost.querySelector('#ex-reps'), { series: [{ name: M().exName(selectedEx), points: reps }], unit, label: 'Reps progression' });
      else exHost.querySelector('#ex-reps').innerHTML = WT.ui.emptyState('No reps logged for this exercise yet (only load).');
      if (w.length) C().line(exHost.querySelector('#ex-load'), { series: [{ name: 'Load', points: w }], unit: WT.weightUnit(), label: 'Load progression', fitMin: true });
    };
    if (exHost) {
      drawEx();
      el.querySelector('#ex-pick').addEventListener('change', (e) => { selectedEx = e.target.value; drawEx(); });
    }
    if (pull.length || chin.length) C().line(el.querySelector('#chart-pull'), { series: [{ name: 'Pull-ups', points: pull }, { name: 'Chin-ups', points: chin }], unit: 'reps', label: 'Pull-up and chin-up reps' });
    else el.querySelector('#chart-pull').innerHTML = WT.ui.emptyState('Log assisted pull-ups or chin-ups (Thursday) to see this chart.');
    if (push.some((s) => s.length)) C().line(el.querySelector('#chart-push'), { series: [{ name: 'Diamond', points: push[0] }, { name: 'Pike', points: push[1] }, { name: 'Close-grip wall', points: push[2] }], unit: 'reps', label: 'Push-up reps' });
    else el.querySelector('#chart-push').innerHTML = WT.ui.emptyState('Log diamond, pike or wall push-ups to see this chart.');
    if (loadSeries.length) C().line(el.querySelector('#chart-load'), { series: [{ name: 'Heaviest load', points: loadSeries }], unit: WT.weightUnit(), label: 'Backpack load', fitMin: true });
    else el.querySelector('#chart-load').innerHTML = WT.ui.emptyState('Enter the backpack weight in an exercise’s “Log details” to track resistance.');
  }

  /* ---------------- Body measurements ---------------- */
  const BODY_FIELDS = [
    { k: 'bodyWeight', label: 'Body weight', type: 'w', min: 25, max: 350 },
    { k: 'armL', label: 'Upper arm — left', type: 'l', min: 10, max: 80 },
    { k: 'armR', label: 'Upper arm — right', type: 'l', min: 10, max: 80 },
    { k: 'forearmL', label: 'Forearm — left', type: 'l', min: 10, max: 60 },
    { k: 'forearmR', label: 'Forearm — right', type: 'l', min: 10, max: 60 },
    { k: 'waist', label: 'Waist (optional)', type: 'l', min: 40, max: 200 }
  ];

  function bodyTab(el) {
    const list = WT.store.state.measurements.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    const wu = WT.weightUnit(), lu = WT.lengthUnit();
    const disp = (f, v) => (v === null || v === undefined ? null : f.type === 'w' ? WT.kgToDisplay(v) : WT.cmToDisplay(v));
    let h = '<section class="card"><div class="card-head"><div><h3>Log measurements</h3><p class="muted small">Enter only what you measured. Measure at the same time of day, the same way each time (e.g. arms flexed).</p></div></div>' +
      '<form data-measure novalidate><div class="form-grid">' +
      '<div class="field"><label for="m-date">Date</label><input id="m-date" type="date" value="' + WT.today() + '" max="' + WT.today() + '" required></div>' +
      BODY_FIELDS.map((f) => '<div class="field"><label for="m-' + f.k + '">' + esc(f.label) + ' (' + (f.type === 'w' ? wu : lu) + ')</label><input id="m-' + f.k + '" data-k="' + f.k + '" type="number" inputmode="decimal" step="0.1"></div>').join('') +
      '<div class="field span-all"><label for="m-notes">Notes</label><input id="m-notes" maxlength="200" placeholder="e.g. measured flexed, morning"></div>' +
      '</div><button class="btn primary" type="submit">Save measurements</button></form></section>';

    h += '<div class="grid-2">' +
      C().card('chart-bw', 'Body weight', wu, '') +
      C().card('chart-arm', 'Upper arms', 'Left and right (' + lu + ')', '') +
      C().card('chart-fore', 'Forearms', 'Left and right (' + lu + ')', '') + '</div>';

    h += '<section class="card"><div class="card-head"><h3>History</h3></div>';
    if (list.length) {
      h += '<div class="table-wrap"><table class="data-table"><thead><tr><th>Date</th><th>Weight</th><th>Arm L</th><th>Arm R</th><th>Forearm L</th><th>Forearm R</th><th>Waist</th><th>Notes</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>' +
        list.slice().reverse().map((m) => '<tr><td>' + esc(WT.fmtDate(m.date)) + '</td>' + BODY_FIELDS.map((f) => '<td>' + esc(disp(f, m[f.k]) === null ? '—' : disp(f, m[f.k])) + '</td>').join('') +
          '<td>' + esc(m.notes || '') + '</td><td><button class="icon-btn sm danger-text" data-del-m="' + esc(m.id) + '" aria-label="Delete measurement from ' + esc(WT.fmtDate(m.date)) + '">' + icon('trash') + '</button></td></tr>').join('') + '</tbody></table></div>';
    } else h += WT.ui.emptyState('No measurements yet. Nothing is pre-filled — your charts start with your first entry.');
    h += '</section>';
    el.innerHTML = h;

    const pts = (k, f) => list.filter((m) => m[k] !== null && m[k] !== undefined).map((m) => ({ x: m.date, y: disp(f, m[k]) }));
    const F = (k) => BODY_FIELDS.find((f) => f.k === k);
    const bw = pts('bodyWeight', F('bodyWeight'));
    if (bw.length) C().line(el.querySelector('#chart-bw'), { series: [{ name: 'Body weight', points: bw }], unit: wu, fitMin: true, label: 'Body weight' });
    else el.querySelector('#chart-bw').innerHTML = WT.ui.emptyState('No body weight entries yet.');
    const aL = pts('armL', F('armL')), aR = pts('armR', F('armR'));
    if (aL.length || aR.length) C().line(el.querySelector('#chart-arm'), { series: [{ name: 'Left', points: aL }, { name: 'Right', points: aR }], unit: lu, fitMin: true, label: 'Upper arm size' });
    else el.querySelector('#chart-arm').innerHTML = WT.ui.emptyState('No arm measurements yet.');
    const fL = pts('forearmL', F('forearmL')), fR = pts('forearmR', F('forearmR'));
    if (fL.length || fR.length) C().line(el.querySelector('#chart-fore'), { series: [{ name: 'Left', points: fL }, { name: 'Right', points: fR }], unit: lu, fitMin: true, label: 'Forearm size' });
    else el.querySelector('#chart-fore').innerHTML = WT.ui.emptyState('No forearm measurements yet.');

    el.querySelector('[data-measure]').addEventListener('submit', (e) => {
      e.preventDefault();
      const form = e.target;
      const dateIn = form.querySelector('#m-date');
      let bad = 0;
      if (!WT.isISODate(dateIn.value) || dateIn.value > WT.today()) { WT.setFieldError(dateIn, 'Choose a date that is not in the future.'); bad++; } else WT.setFieldError(dateIn, '');
      const rec = { id: WT.uid('m'), date: dateIn.value, notes: form.querySelector('#m-notes').value.trim().slice(0, 200) };
      let any = 0;
      BODY_FIELDS.forEach((f) => {
        const input = form.querySelector('#m-' + f.k);
        const lim = f.type === 'w' ? WT.weightLimits(f.min, f.max) : WT.lengthLimits(f.min, f.max);
        const v = WT.validateNumber(input.value, { min: lim.min, max: lim.max, label: f.label.replace(' (optional)', '') });
        if (!v.ok) { WT.setFieldError(input, v.error); bad++; return; }
        WT.setFieldError(input, '');
        rec[f.k] = v.value === null ? null : f.type === 'w' ? WT.displayToKg(v.value) : WT.displayToCm(v.value);
        if (v.value !== null) any++;
      });
      if (bad) return;
      if (!any) { WT.ui.toast('Enter at least one measurement.', 'error'); return; }
      WT.store.update((s) => { s.measurements.push(rec); });
      WT.ui.toast('Measurements saved.', 'good');
      WT.app.rerender();
    });
    el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-del-m]');
      if (!b) return;
      if (!(await WT.ui.confirmDialog({ title: 'Delete this measurement?', message: 'This entry will be removed permanently.', confirmText: 'Delete', danger: true }))) return;
      WT.store.update((s) => { s.measurements = s.measurements.filter((m) => m.id !== b.dataset.delM); });
      WT.app.rerender();
    });
  }

  /* ---------------- Punching tracker ---------------- */
  const TECH = ['Balance after every punch', 'Relaxed shoulders', 'Controlled extension (no elbow snap)', 'Fast retraction to guard', 'Guard up, chin tucked', 'Hip and foot rotation'];
  const DRILLS = ['Fast hand retraction drill', 'Cross-body knee drives', 'Bird dogs', 'High-knee marching', 'Footwork / stepping'];

  function punching(el) {
    const logs = WT.store.state.punchLogs.slice().sort((a, b) => (a.date < b.date ? 1 : -1));
    const t = WT.today();
    const totalPunches = logs.reduce((a, l) => a + (l.punches || 0), 0);
    const last28 = logs.filter((l) => l.date > WT.addDays(t, -28)).length;
    const techCount = {};
    logs.forEach((l) => (l.technique || []).forEach((x) => { techCount[x] = (techCount[x] || 0) + 1; }));

    let h = '<div class="callout info">' + icon('info') + '<div>This tracker records your practice: sessions, punch counts, technique focus and observations. <b>It does not measure punching speed</b> — that would need sensors or timed video analysis.</div></div>';
    h += '<div class="stats-grid">' + tile('Sessions logged', logs.length, 'All time') + tile('Punches practised', totalPunches.toLocaleString(), 'All time') +
      tile('Last 28 days', WT.plural(last28, 'session'), '') + tile('Most practised focus', (Object.keys(techCount).sort((a, b) => techCount[b] - techCount[a])[0] || '—'), '') + '</div>';

    h += '<section class="card"><div class="card-head"><h3>Log a shadowboxing session</h3></div><form data-punch novalidate><div class="form-grid">' +
      '<div class="field"><label for="p-date">Date</label><input id="p-date" type="date" value="' + t + '" max="' + t + '"></div>' +
      '<div class="field"><label for="p-min">Duration (min)</label><input id="p-min" type="number" inputmode="numeric" min="1" max="180" placeholder="optional"></div>' +
      '<div class="field"><label for="p-count">Number of punches</label><input id="p-count" type="number" inputmode="numeric" min="0" max="10000" placeholder="e.g. 40"></div>' +
      '</div><fieldset class="field"><legend>Technique practice completed</legend><div class="check-grid">' +
      TECH.map((x, i) => '<label class="check"><input type="checkbox" name="tech" value="' + esc(x) + '" id="tech-' + i + '"><span class="box">' + icon('check') + '</span><span>' + esc(x) + '</span></label>').join('') + '</div></fieldset>' +
      '<fieldset class="field"><legend>Coordination drills</legend><div class="check-grid">' +
      DRILLS.map((x, i) => '<label class="check"><input type="checkbox" name="drill" value="' + esc(x) + '" id="drill-' + i + '"><span class="box">' + icon('check') + '</span><span>' + esc(x) + '</span></label>').join('') + '</div></fieldset>' +
      '<div class="field"><label for="p-obs">Personal observations</label><textarea id="p-obs" rows="3" maxlength="600" placeholder="Balance, tension, what felt smooth, what to work on next…"></textarea></div>' +
      '<button class="btn primary" type="submit">Save session</button></form></section>';

    h += C().card('chart-punch', 'Punches per week', 'Last 8 weeks (from your logged sessions)', '');

    h += '<section class="card"><div class="card-head"><h3>Session history</h3></div>';
    if (logs.length) {
      h += '<ul class="list">' + logs.map((l) => '<li class="log-item"><div><b>' + esc(WT.fmtDate(l.date)) + '</b>' +
        '<span class="small muted">' + [l.punches !== null && l.punches !== undefined ? l.punches + ' punches' : null, l.minutes ? l.minutes + ' min' : null].filter(Boolean).join(' · ') + '</span>' +
        ((l.technique || []).length ? '<div class="tag-row">' + l.technique.map((x) => '<span class="tag">' + esc(x) + '</span>').join('') + '</div>' : '') +
        ((l.drills || []).length ? '<div class="tag-row">' + l.drills.map((x) => '<span class="tag alt">' + esc(x) + '</span>').join('') + '</div>' : '') +
        (l.observations ? '<p class="small">' + esc(l.observations) + '</p>' : '') + '</div>' +
        '<button class="icon-btn sm danger-text" data-del-p="' + esc(l.id) + '" aria-label="Delete session">' + icon('trash') + '</button></li>').join('') + '</ul>';
    } else h += WT.ui.emptyState('No shadowboxing sessions logged yet.');
    h += '</section>';
    el.innerHTML = h;

    const mon = WT.mondayOf(t);
    const weeks = [];
    for (let i = 7; i >= 0; i--) {
      const ws = WT.addDays(mon, -7 * i), we = WT.addDays(ws, 6);
      weeks.push({ label: WT.fmtDate(ws, { day: 'numeric', month: 'short' }), value: logs.filter((l) => l.date >= ws && l.date <= we).reduce((a, l) => a + (l.punches || 0), 0), title: 'Week of ' + WT.fmtDate(ws) });
    }
    if (logs.length) C().bars(el.querySelector('#chart-punch'), { bars: weeks, unit: 'punches', valueName: 'punches', label: 'Punches per week' });
    else el.querySelector('#chart-punch').innerHTML = WT.ui.emptyState('Log a session to see weekly practice volume.');

    el.querySelector('[data-punch]').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target;
      const dIn = f.querySelector('#p-date'), mIn = f.querySelector('#p-min'), cIn = f.querySelector('#p-count');
      let bad = 0;
      if (!WT.isISODate(dIn.value) || dIn.value > t) { WT.setFieldError(dIn, 'Choose a date that is not in the future.'); bad++; } else WT.setFieldError(dIn, '');
      const mv = WT.validateNumber(mIn.value, { min: 1, max: 180, integer: true, label: 'Duration' });
      WT.setFieldError(mIn, mv.ok ? '' : mv.error); if (!mv.ok) bad++;
      const cv = WT.validateNumber(cIn.value, { min: 0, max: 10000, integer: true, label: 'Punches' });
      WT.setFieldError(cIn, cv.ok ? '' : cv.error); if (!cv.ok) bad++;
      if (bad) return;
      const tech = Array.from(f.querySelectorAll('input[name=tech]:checked')).map((x) => x.value);
      const drills = Array.from(f.querySelectorAll('input[name=drill]:checked')).map((x) => x.value);
      const obs = f.querySelector('#p-obs').value.trim().slice(0, 600);
      if (mv.value === null && cv.value === null && !tech.length && !drills.length && !obs) { WT.ui.toast('Add at least one detail about the session.', 'error'); return; }
      WT.store.update((s) => { s.punchLogs.push({ id: WT.uid('p'), date: dIn.value, minutes: mv.value, punches: cv.value, technique: tech, drills, observations: obs }); });
      WT.ui.toast('Shadowboxing session saved.', 'good');
      WT.app.rerender();
    });
    el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-del-p]');
      if (!b) return;
      if (!(await WT.ui.confirmDialog({ title: 'Delete this session?', message: 'This shadowboxing log will be removed permanently.', confirmText: 'Delete', danger: true }))) return;
      WT.store.update((s) => { s.punchLogs = s.punchLogs.filter((x) => x.id !== b.dataset.delP); });
      WT.app.rerender();
    });
  }

  WT.views.progress = { title: 'Progress', render };
})();
