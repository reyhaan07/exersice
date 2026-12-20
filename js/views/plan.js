/* Weekly plan: week navigation, week settings (rounds, reps, RIR), day cards,
   and the schedule editor (exercises, reps, sets/rounds, rest). */
(function () {
  'use strict';
  const WT = (window.WT = window.WT || {});
  WT.views = WT.views || {};
  const { esc } = WT;
  const icon = (n, c) => WT.ui.icon(n, c);
  const M = () => WT.model;

  /* ================= Weekly plan overview ================= */
  function renderPlan(main, params) {
    const t = WT.today();
    const curWeek = M().weekOf(t);
    const week = params.week && params.week >= 1 ? params.week : curWeek;
    const mon = M().mondayOfWeek(week);
    const cfg = M().weekConfig(week);
    const configured = M().configuredWeeks();
    const wc = M().weekCompletion(mon);

    let h = '<div class="page">';
    h += '<div class="week-nav">' +
      (week > 1 ? '<a class="icon-btn" href="#/plan/week/' + (week - 1) + '" aria-label="Previous week">' + icon('chevL') + '</a>' : '<span class="icon-btn disabled" aria-hidden="true">' + icon('chevL') + '</span>') +
      '<div class="date-center"><b>Week ' + week + (week === curWeek ? ' · this week' : '') + '</b><span class="small muted">' +
        esc(WT.fmtDate(mon, { day: 'numeric', month: 'short' })) + ' – ' + esc(WT.fmtDate(WT.addDays(mon, 6), { day: 'numeric', month: 'short', year: 'numeric' })) + '</span></div>' +
      '<a class="icon-btn" href="#/plan/week/' + (week + 1) + '" aria-label="Next week">' + icon('chevR') + '</a></div>' +
      (week !== curWeek ? '<div class="center"><a class="btn ghost xs" href="#/plan/week/' + curWeek + '">Back to this week</a></div>' : '');

    // Week settings
    h += '<section class="card week-card"><div class="card-head"><div><p class="eyebrow">Week ' + week + ' settings</p><h3>' +
      (M().isReentryWeek(week) ? 'Re-entry phase' : 'Training week') + '</h3></div>' +
      '<button class="btn ghost sm" data-edit-week="' + week + '">' + icon('edit') + (cfg.inherited ? 'Configure week ' + week : 'Edit') + '</button></div>';
    if (cfg.inherited) h += '<p class="callout info small">' + icon('info') + '<span>Week ' + week + ' isn’t configured yet, so it uses Week ' + cfg.from + '’s settings. Configure it to set your own rounds, reps and resistance.</span></p>';
    h += '<dl class="kv">' +
      '<div><dt>Rounds per superset</dt><dd>' + cfg.rounds + '</dd></div>' +
      '<div><dt>Repetitions</dt><dd>' + esc(WT.REP_GUIDES[cfg.repGuide] || '') + '</dd></div>' +
      '<div><dt>Reps in reserve</dt><dd>' + esc(cfg.rir || '—') + '</dd></div>' +
      '<div><dt>Resistance</dt><dd>' + esc(cfg.load || '—') + '</dd></div>' +
      (cfg.notes ? '<div class="span-all"><dt>Notes</dt><dd>' + esc(cfg.notes) + '</dd></div>' : '') +
      '</dl>' + WT.ui.bar(wc.pct) + '<p class="small muted">' + wc.pct + '% complete · ' + wc.days + ' of ' + wc.daysPlanned + ' days done</p>';
    h += '<div class="week-chips"><span class="small muted">Configured weeks:</span>' + configured.map((n) =>
      '<a class="chip' + (n === week ? ' active' : '') + '" href="#/plan/week/' + n + '">W' + n + '</a>').join('') +
      '<button class="btn ghost xs" data-add-week>' + icon('plus') + 'Add week ' + (configured[configured.length - 1] + 1) + '</button></div></section>';

    // Day cards
    h += '<div class="day-grid">';
    for (let i = 0; i < 7; i++) {
      const d = WT.addDays(mon, i);
      const p = M().planFor(d);
      const s = M().status(d);
      const st = M().stats(d);
      h += '<article class="card day-card' + (d === t ? ' is-today' : '') + '">' +
        '<div class="card-head"><div><p class="eyebrow">' + esc(WT.fmtDate(d, { weekday: 'long', day: 'numeric', month: 'short' })) + (d === t ? ' · Today' : '') + '</p>' +
        '<h3>' + esc(p.title) + '</h3></div>' + WT.ui.statusChip(s) + '</div>';
      if (p.supersets.length) {
        h += '<ul class="ss-list">' + p.supersets.map((ss) =>
          '<li><span class="ss-badge">' + esc(ss.label) + '</span><div>' + ss.items.map((it) =>
            '<span class="ss-ex">' + esc(it.name) + ' <small class="muted">' + esc(M().targetText(it)) + (p.type === 'recovery' ? '' : ' × ' + it.rounds) + '</small></span>').join('') + '</div></li>').join('') + '</ul>';
        if (st.roundsDone) h += WT.ui.bar(st.pct);
      } else h += '<p class="muted">Rest day</p>';
      h += '<div class="btn-row"><a class="btn ' + (d === t ? 'primary' : 'ghost') + ' sm" href="#/workout/' + d + '">' + (d <= t ? 'Open / log' : 'Preview') + '</a>' +
        '<a class="btn ghost sm" href="#/plan/edit/' + p.dayKey + '">' + icon('edit') + 'Edit ' + esc(WT.DAY_NAMES[p.dayKey]) + '</a></div></article>';
    }
    h += '</div>';
    h += '<p class="small muted center">Editing a day changes that weekday in every week. Workouts you have already logged keep their records.</p></div>';
    main.innerHTML = h;

    main.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.editWeek) weekDialog(+b.dataset.editWeek);
      if (b.hasAttribute('data-add-week')) {
        const last = configured[configured.length - 1];
        const n = last + 1;
        WT.store.update((s) => { s.weeks[n] = WT.clone(s.weeks[last]); s.weeks[n].notes = ''; });
        WT.ui.toast('Week ' + n + ' added (copied from week ' + last + '). Adjust it below.', 'good');
        location.hash = '#/plan/week/' + n;
        setTimeout(() => weekDialog(n), 50);
      }
    });
  }

  function weekDialog(n) {
    const cfg = M().weekConfig(n);
    const configured = M().configuredWeeks();
    WT.ui.modal({
      title: 'Week ' + n + ' settings',
      content:
        '<form data-week-form novalidate>' +
        '<div class="row2"><div class="field"><label for="wk-rounds">Rounds per superset</label><input id="wk-rounds" type="number" inputmode="numeric" min="1" max="10" step="1" value="' + cfg.rounds + '"></div>' +
        '<div class="field"><label for="wk-rir">Reps in reserve</label><input id="wk-rir" maxlength="10" value="' + esc(cfg.rir) + '" placeholder="e.g. 2–3"></div></div>' +
        '<div class="field"><label for="wk-guide">Repetitions</label><select id="wk-guide">' + Object.keys(WT.REP_GUIDES).map((k) => '<option value="' + k + '" ' + (cfg.repGuide === k ? 'selected' : '') + '>' + esc(WT.REP_GUIDES[k]) + '</option>').join('') + '</select></div>' +
        '<div class="field"><label for="wk-load">Resistance guidance</label><input id="wk-load" maxlength="200" value="' + esc(cfg.load) + '" placeholder="e.g. Add 1 book if all reps felt easy"></div>' +
        '<div class="field"><label for="wk-notes">Notes</label><textarea id="wk-notes" rows="2" maxlength="400">' + esc(cfg.inherited ? '' : cfg.notes) + '</textarea></div>' +
        (n <= 2 ? '<p class="callout warn small">' + icon('alert') + '<span>Weeks 1–2 are the re-entry phase: keep reps in reserve and avoid failure training.</span></p>' : '') +
        '<div class="modal-actions">' + (!cfg.inherited && configured.length > 1 ? '<button type="button" class="btn ghost danger-text" data-del>Remove week ' + n + ' settings</button>' : '') +
        '<button type="button" class="btn ghost" data-close>Cancel</button><button class="btn primary" type="submit">Save week ' + n + '</button></div></form>',
      onMount(root, close) {
        const form = root.querySelector('[data-week-form]');
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const rIn = root.querySelector('#wk-rounds'), rirIn = root.querySelector('#wk-rir');
          const r = WT.validateNumber(rIn.value, { min: 1, max: 10, integer: true, required: true, label: 'Rounds' });
          WT.setFieldError(rIn, r.ok ? '' : r.error);
          const rir = rirIn.value.trim();
          const rirOk = rir === '' || !!WT.normaliseRange(rir);
          WT.setFieldError(rirIn, rirOk ? '' : 'Use a number or range, e.g. 2 or 2–3.');
          if (!r.ok || !rirOk) return;
          WT.store.update((s) => {
            s.weeks[n] = {
              rounds: r.value,
              repGuide: root.querySelector('#wk-guide').value,
              rir: rir ? WT.normaliseRange(rir) : '',
              load: root.querySelector('#wk-load').value.trim().slice(0, 200),
              notes: root.querySelector('#wk-notes').value.trim().slice(0, 400)
            };
          });
          close();
          WT.app.rerender();
          WT.ui.toast('Week ' + n + ' saved. Workouts already started that week can be updated from their page.', 'good');
        });
        const del = root.querySelector('[data-del]');
        if (del) del.addEventListener('click', async () => {
          close();
          const ok = await WT.ui.confirmDialog({ title: 'Remove week ' + n + ' settings?', message: 'Week ' + n + ' will use the previous configured week’s settings instead. No workout records are deleted.', confirmText: 'Remove', danger: true });
          if (!ok) return;
          WT.store.update((s) => { delete s.weeks[n]; });
          WT.app.rerender();
        });
      }
    });
  }

  /* ================= Schedule editor ================= */
  let draft = null, draftDay = null;

  function exerciseOptions(selected) {
    const ex = WT.store.state.exercises;
    const cats = {};
    Object.keys(ex).forEach((id) => { const c = ex[id].category || 'Other'; (cats[c] = cats[c] || []).push(ex[id]); });
    return Object.keys(cats).sort().map((c) => '<optgroup label="' + esc(c) + '">' +
      cats[c].sort((a, b) => a.name.localeCompare(b.name)).map((e) => '<option value="' + esc(e.id) + '" ' + (e.id === selected ? 'selected' : '') + '>' + esc(e.name) + '</option>').join('') + '</optgroup>').join('');
  }

  function itemEditor(it, si, ii, count) {
    const p = 'it-' + si + '-' + ii;
    return '<div class="edit-item" data-si="' + si + '" data-ii="' + ii + '">' +
      '<div class="edit-item-head"><span class="ss-badge sm">' + (ii + 1) + '</span>' +
      '<div class="field grow"><label for="' + p + '-ex">Exercise</label><select id="' + p + '-ex" data-f="exId">' + exerciseOptions(it.exId) + '</select></div>' +
      '<div class="mini-tools">' +
        '<button type="button" class="icon-btn sm" data-move-item="-1" ' + (ii === 0 ? 'disabled' : '') + ' aria-label="Move exercise up">' + icon('up') + '</button>' +
        '<button type="button" class="icon-btn sm" data-move-item="1" ' + (ii === count - 1 ? 'disabled' : '') + ' aria-label="Move exercise down">' + icon('down') + '</button>' +
        '<button type="button" class="icon-btn sm danger-text" data-del-item aria-label="Remove exercise">' + icon('trash') + '</button></div></div>' +
      '<div class="edit-grid">' +
        '<div class="field"><label for="' + p + '-t">Target</label><input id="' + p + '-t" data-f="target" value="' + esc(it.target) + '" placeholder="10–12"></div>' +
        '<div class="field"><label for="' + p + '-u">Unit</label><select id="' + p + '-u" data-f="unit">' + Object.keys(WT.UNITS).map((u) => '<option value="' + u + '" ' + (it.unit === u ? 'selected' : '') + '>' + esc(WT.UNITS[u].label) + '</option>').join('') + '</select></div>' +
        '<div class="field"><label for="' + p + '-r">Rounds / sets</label><input id="' + p + '-r" data-f="rounds" type="number" inputmode="numeric" min="1" max="10" value="' + (it.rounds || '') + '" placeholder="week default"></div>' +
        '<div class="field"><label for="' + p + '-rest">Rest (s)</label><input id="' + p + '-rest" data-f="rest" type="number" inputmode="numeric" min="0" max="900" step="5" value="' + it.rest + '"></div>' +
        '<div class="field"><label for="' + p + '-ps">Per side?</label><select id="' + p + '-ps" data-f="perSide"><option value="">No</option>' +
          ['side', 'arm', 'leg'].map((s) => '<option value="' + s + '" ' + (it.perSide && it.sideLabel === s ? 'selected' : '') + '>Per ' + s + '</option>').join('') + '</select></div>' +
        '<div class="field span-2"><label for="' + p + '-n">Note</label><input id="' + p + '-n" data-f="note" maxlength="300" value="' + esc(it.note) + '" placeholder="optional"></div>' +
      '</div></div>';
  }

  function editorHtml() {
    const d = draft;
    let h = '<form class="page plan-editor" data-editor novalidate>';
    h += '<div class="page-head"><a class="btn ghost sm" href="#/plan">' + icon('chevL') + 'Weekly plan</a></div>';
    h += '<section class="card"><div class="card-head"><h3>' + esc(WT.DAY_NAMES[draftDay]) + '</h3></div>' +
      '<div class="row2"><div class="field"><label for="day-title">Title</label><input id="day-title" data-d="title" maxlength="60" value="' + esc(d.title) + '" required></div>' +
      '<div class="field"><label for="day-type">Day type</label><select id="day-type" data-d="type">' +
        [['strength', 'Strength'], ['conditioning', 'Conditioning / technique'], ['recovery', 'Recovery'], ['rest', 'Rest day (nothing scheduled)']].map((o) => '<option value="' + o[0] + '" ' + (d.type === o[0] ? 'selected' : '') + '>' + o[1] + '</option>').join('') + '</select></div></div>' +
      '<div class="field"><label for="day-focus">Focus</label><input id="day-focus" data-d="focus" maxlength="120" value="' + esc(d.focus) + '"></div>' +
      '<div class="field"><label for="day-cool">Cool-down / session note</label><input id="day-cool" data-d="cooldownNote" maxlength="300" value="' + esc(d.cooldownNote) + '"></div></section>';

    if (d.type === 'strength' && d.supersets.length !== 3) {
      h += '<p class="callout warn small">' + icon('alert') + '<span>Strength days are designed around exactly three supersets. This day currently has ' + d.supersets.length + '.</span></p>';
    }
    if (d.type !== 'rest') {
      d.supersets.forEach((ss, si) => {
        h += '<section class="card edit-ss" data-si="' + si + '"><div class="card-head">' +
          '<div class="row2 grow"><div class="field narrow"><label for="ss-' + si + '-l">Label</label><input id="ss-' + si + '-l" data-s="label" maxlength="4" value="' + esc(ss.label) + '"></div>' +
          '<div class="field grow"><label for="ss-' + si + '-n">Superset name</label><input id="ss-' + si + '-n" data-s="name" maxlength="60" value="' + esc(ss.name) + '"></div></div>' +
          '<div class="mini-tools"><button type="button" class="icon-btn sm" data-move-ss="-1" ' + (si === 0 ? 'disabled' : '') + ' aria-label="Move superset up">' + icon('up') + '</button>' +
          '<button type="button" class="icon-btn sm" data-move-ss="1" ' + (si === d.supersets.length - 1 ? 'disabled' : '') + ' aria-label="Move superset down">' + icon('down') + '</button>' +
          '<button type="button" class="icon-btn sm danger-text" data-del-ss aria-label="Remove superset">' + icon('trash') + '</button></div></div>' +
          ss.items.map((it, ii) => itemEditor(it, si, ii, ss.items.length)).join('') +
          '<button type="button" class="btn ghost sm" data-add-item>' + icon('plus') + 'Add exercise</button></section>';
      });
      h += '<button type="button" class="btn ghost" data-add-ss>' + icon('plus') + 'Add superset</button>';
    }
    h += '<div class="sticky-actions"><button type="button" class="btn ghost" data-reset-day>Reset to default</button>' +
      '<a class="btn ghost" href="#/plan">Cancel</a><button class="btn primary" type="submit">Save ' + esc(WT.DAY_NAMES[draftDay]) + '</button></div>';
    return h + '</form>';
  }

  function renderEditor(main, params) {
    // Always start from the saved schedule; unsaved edits are discarded on leaving.
    draftDay = params.day;
    draft = WT.clone(WT.store.state.schedule[params.day]);
    const paint = () => { main.innerHTML = editorHtml(); };
    paint();

    // Keep the draft in sync with every field (no re-render while typing)
    main.addEventListener('input', onField);
    main.addEventListener('change', (e) => { onField(e); if (e.target.matches('[data-d="type"]')) paint(); });
    function onField(e) {
      const el = e.target;
      if (el.dataset.d) { draft[el.dataset.d] = el.value; return; }
      const ssEl = el.closest('[data-si]');
      if (!ssEl) return;
      const ss = draft.supersets[+ssEl.dataset.si];
      if (el.dataset.s) { ss[el.dataset.s] = el.value; return; }
      const itEl = el.closest('.edit-item');
      if (!itEl || !el.dataset.f) return;
      const it = ss.items[+itEl.dataset.ii];
      const f = el.dataset.f;
      if (f === 'perSide') { it.perSide = !!el.value; it.sideLabel = el.value || 'side'; }
      else if (f === 'rounds') it.rounds = el.value === '' ? null : el.value;
      else if (f === 'rest') it.rest = el.value;
      else it[f] = el.value;
    }

    main.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const ssEl = b.closest('[data-si]');
      const si = ssEl ? +ssEl.dataset.si : -1;
      const ss = si >= 0 ? draft.supersets[si] : null;
      if (b.hasAttribute('data-add-ss')) {
        const label = String.fromCharCode(65 + Math.min(25, draft.supersets.length));
        draft.supersets.push({ id: draftDay + '-' + WT.uid('ss'), label, name: '', items: [newItem()] });
      } else if (b.hasAttribute('data-del-ss')) {
        if (!(await WT.ui.confirmDialog({ title: 'Remove superset ' + ss.label + '?', message: 'This removes it from the ' + WT.DAY_NAMES[draftDay] + ' template (after you save). Logged workouts are not affected.', confirmText: 'Remove', danger: true }))) return;
        draft.supersets.splice(si, 1);
      } else if (b.dataset.moveSs) {
        const j = si + +b.dataset.moveSs;
        if (j < 0 || j >= draft.supersets.length) return;
        draft.supersets.splice(j, 0, draft.supersets.splice(si, 1)[0]);
      } else if (b.hasAttribute('data-add-item')) {
        ss.items.push(newItem());
      } else if (b.hasAttribute('data-del-item')) {
        const ii = +b.closest('.edit-item').dataset.ii;
        if (ss.items.length === 1) { WT.ui.toast('A superset needs at least one exercise. Remove the superset instead.', 'warn'); return; }
        ss.items.splice(ii, 1);
      } else if (b.dataset.moveItem) {
        const ii = +b.closest('.edit-item').dataset.ii, j = ii + +b.dataset.moveItem;
        if (j < 0 || j >= ss.items.length) return;
        ss.items.splice(j, 0, ss.items.splice(ii, 1)[0]);
      } else if (b.hasAttribute('data-reset-day')) {
        if (!(await WT.ui.confirmDialog({ title: 'Reset ' + WT.DAY_NAMES[draftDay] + '?', message: 'Load the original programme for this day into the editor. Nothing is saved until you press Save.', confirmText: 'Load default' }))) return;
        draft = WT.clone(WT.DEFAULT_SCHEDULE[draftDay]);
      } else return;
      const y = window.scrollY;
      paint();
      window.scrollTo(0, y);
    });

    main.addEventListener('submit', (e) => {
      e.preventDefault();
      const errors = validateDraft(main);
      if (errors) { WT.ui.toast('Please fix the highlighted fields.', 'error'); const first = main.querySelector('.invalid'); if (first) first.focus(); return; }
      const clean = cleanDraft();
      WT.store.update((s) => { s.schedule[draftDay] = clean; });
      const name = WT.DAY_NAMES[draftDay];
      draft = null; draftDay = null;
      WT.ui.toast(name + ' saved. Upcoming workouts use the new plan.', 'good');
      location.hash = '#/plan';
    });
  }

  function newItem() {
    return { id: draftDay + '-' + WT.uid('it'), exId: 'backpack-curl', target: '10', unit: 'reps', perSide: false, sideLabel: 'side', rounds: null, rest: 60, note: '' };
  }

  function validateDraft(main) {
    let bad = 0;
    const check = (sel, fn) => main.querySelectorAll(sel).forEach((el) => { const msg = fn(el); WT.setFieldError(el, msg || ''); if (msg) bad++; });
    check('[data-d="title"]', (el) => (el.value.trim() ? '' : 'Title is required.'));
    check('[data-s="label"]', (el) => (el.value.trim() ? '' : 'Required.'));
    check('[data-f="target"]', (el) => (WT.normaliseRange(el.value) ? '' : 'Number or range, e.g. 10–12.'));
    check('[data-f="rounds"]', (el) => { const v = WT.validateNumber(el.value, { min: 1, max: 10, integer: true, label: 'Rounds' }); return v.ok ? '' : v.error; });
    check('[data-f="rest"]', (el) => { const v = WT.validateNumber(el.value, { min: 0, max: 900, integer: true, required: true, label: 'Rest' }); return v.ok ? '' : v.error; });
    if (draft.type !== 'rest' && !draft.supersets.length) { WT.ui.toast('Add at least one superset, or set the day type to Rest.', 'error'); bad++; }
    return bad;
  }

  function cleanDraft() {
    return {
      title: draft.title.trim().slice(0, 60),
      focus: (draft.focus || '').trim().slice(0, 120),
      type: draft.type,
      cooldownNote: (draft.cooldownNote || '').trim().slice(0, 300),
      supersets: draft.supersets.map((ss) => ({
        id: ss.id, label: ss.label.trim().slice(0, 4), name: (ss.name || '').trim().slice(0, 60),
        items: ss.items.map((it) => ({
          id: it.id, exId: it.exId,
          target: WT.normaliseRange(it.target), unit: it.unit,
          perSide: !!it.perSide, sideLabel: it.sideLabel || 'side',
          rounds: it.rounds === null || it.rounds === '' ? null : parseInt(it.rounds, 10),
          rest: parseInt(it.rest, 10),
          note: (it.note || '').trim().slice(0, 300)
        }))
      }))
    };
  }

  WT.views.plan = { title: 'Weekly Plan', render: renderPlan };
  WT.views.planEdit = { title: (p) => 'Edit ' + WT.DAY_NAMES[p.day], render: renderEditor };
})();
