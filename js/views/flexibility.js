/* Flexibility tracker: stretch logs per area, duration, consistency and milestones. */
(function () {
  'use strict';
  const WT = (window.WT = window.WT || {});
  WT.views = WT.views || {};
  const { esc } = WT;
  const icon = (n, c) => WT.ui.icon(n, c);

  function areaName(id) { const a = WT.FLEX_AREAS.find((x) => x.id === id); return a ? a.name : id; }
  function totalSec(l) { return l.seconds * (l.sides || 1); }
  function fmtDur(sec) { return sec >= 60 ? Math.round(sec / 6) / 10 + ' min' : sec + ' s'; }

  function render(main) {
    const st = WT.store.state;
    const t = WT.today();
    const logs = st.flexLogs.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.at || 0) - (a.at || 0)));
    const since = (n) => WT.addDays(t, -n + 1);

    let h = '<div class="page">';
    h += '<p class="muted">Track stretching for the seven key areas. Hold stretches at mild tension — never pain. Consistency matters more than intensity.</p>';

    // Area cards
    h += '<div class="area-grid">' + WT.FLEX_AREAS.map((a) => {
      const al = logs.filter((l) => l.area === a.id);
      const wk = al.filter((l) => l.date >= since(7));
      const days28 = new Set(al.filter((l) => l.date >= since(28)).map((l) => l.date)).size;
      return '<article class="card area-card"><h3>' + esc(a.name) + '</h3>' +
        '<p class="big-num">' + fmtDur(wk.reduce((s, l) => s + totalSec(l), 0)) + ' <small>last 7 days</small></p>' +
        WT.ui.bar(Math.round((days28 / 28) * 100)) +
        '<p class="small muted">' + days28 + ' of 28 days · ' + (al.length ? 'last ' + esc(WT.fmtDate(al[0].date)) : 'not logged yet') + '</p>' +
        '<button class="btn ghost xs area-log" data-log-area="' + a.id + '" aria-label="Log a ' + esc(a.name.toLowerCase()) + ' stretch">' + icon('plus') + 'Log</button></article>';
    }).join('') + '</div>';

    // Consistency grid: last 28 days
    h += '<section class="card"><div class="card-head"><div><h3>Consistency</h3><p class="small muted">Stretching minutes per day, last 4 weeks</p></div><button class="btn primary sm" data-log-area="">' + icon('plus') + 'Log stretch</button></div>';
    const start = WT.addDays(WT.mondayOf(t), -21);
    const perDay = {};
    logs.forEach((l) => { perDay[l.date] = (perDay[l.date] || 0) + totalSec(l); });
    h += '<div class="heat" role="table" aria-label="Stretching minutes per day">' +
      '<div class="heat-row heat-head" role="row">' + ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d) => '<span role="columnheader">' + d + '</span>').join('') + '</div>';
    for (let w = 0; w < 4; w++) {
      h += '<div class="heat-row" role="row">';
      for (let i = 0; i < 7; i++) {
        const d = WT.addDays(start, w * 7 + i);
        const sec = perDay[d] || 0;
        const lvl = d > t ? 'future' : sec === 0 ? 0 : sec < 120 ? 1 : sec < 300 ? 2 : sec < 600 ? 3 : 4;
        h += '<span role="cell" class="heat-cell l' + lvl + (d === t ? ' today' : '') + '" title="' + esc(WT.fmtDate(d) + ': ' + (sec ? fmtDur(sec) : 'none')) + '" aria-label="' + esc(WT.fmtDate(d) + ': ' + (sec ? fmtDur(sec) : 'no stretching')) + '"></span>';
      }
      h += '</div>';
    }
    h += '</div><div class="heat-legend small muted">Less <span class="heat-cell l0"></span><span class="heat-cell l1"></span><span class="heat-cell l2"></span><span class="heat-cell l3"></span><span class="heat-cell l4"></span> More</div></section>';

    // Minutes per area chart
    const per = WT.FLEX_AREAS.map((a) => ({ label: a.name.split(' ')[0].slice(0, 6), title: a.name, value: Math.round(logs.filter((l) => l.area === a.id && l.date >= since(28)).reduce((s, l) => s + totalSec(l), 0) / 6) / 10 }));
    h += WT.charts.card('chart-flex', 'Minutes per area', 'Last 28 days', WT.charts.table(['Area', 'Minutes (28 days)'], per.map((p) => [p.title, p.value])));

    // Milestones
    h += '<section class="card"><div class="card-head"><div><h3>Flexibility milestones</h3><p class="small muted">Record real achievements, e.g. “Touched my toes with straight legs”.</p></div></div>' +
      '<form class="form-grid" data-milestone novalidate>' +
      '<div class="field"><label for="ms-date">Date</label><input id="ms-date" type="date" value="' + t + '" max="' + t + '"></div>' +
      '<div class="field"><label for="ms-area">Area</label><select id="ms-area">' + WT.FLEX_AREAS.map((a) => '<option value="' + a.id + '">' + esc(a.name) + '</option>').join('') + '</select></div>' +
      '<div class="field span-all"><label for="ms-text">Milestone</label><input id="ms-text" maxlength="160" placeholder="What did you achieve?"></div>' +
      '<div class="span-all"><button class="btn ghost sm" type="submit">' + icon('plus') + 'Add milestone</button></div></form>';
    const ms = st.flexMilestones.slice().sort((a, b) => (a.date < b.date ? 1 : -1));
    h += ms.length ? '<ul class="list">' + ms.map((m) => '<li class="log-item"><div><b>' + esc(m.text) + '</b><span class="small muted">' + esc(areaName(m.area)) + ' · ' + esc(WT.fmtDate(m.date)) + '</span></div>' +
      '<button class="icon-btn sm danger-text" data-del-ms="' + esc(m.id) + '" aria-label="Delete milestone">' + icon('trash') + '</button></li>').join('') + '</ul>' : WT.ui.emptyState('No milestones yet.');
    h += '</section>';

    // History
    h += '<section class="card"><div class="card-head"><h3>Stretch log</h3></div>';
    h += logs.length ? '<ul class="list">' + logs.slice(0, 60).map((l) => '<li class="log-item"><div><b>' + esc(areaName(l.area)) + '</b> <span class="muted">· ' + esc(l.stretch || '') + '</span>' +
      '<span class="small muted">' + esc(WT.fmtDate(l.date)) + ' · ' + l.seconds + ' s' + (l.sides === 2 ? ' per side' : '') + ' = ' + fmtDur(totalSec(l)) + (l.notes ? ' · ' + esc(l.notes) : '') + '</span></div>' +
      '<button class="icon-btn sm danger-text" data-del-fl="' + esc(l.id) + '" aria-label="Delete stretch entry">' + icon('trash') + '</button></li>').join('') + '</ul>' : WT.ui.emptyState('No stretches logged yet.');
    h += '</section></div>';
    main.innerHTML = h;

    WT.charts.bindTableToggles(main);
    if (logs.some((l) => l.date >= since(28))) WT.charts.bars(main.querySelector('#chart-flex'), { bars: per, unit: 'min', valueName: 'minutes', label: 'Minutes per area' });
    else main.querySelector('#chart-flex').innerHTML = WT.ui.emptyState('Log stretches to see time per area.');

    main.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.logArea !== undefined) { logDialog(b.dataset.logArea); return; }
      if (b.dataset.delFl) {
        if (!(await WT.ui.confirmDialog({ title: 'Delete this stretch entry?', message: 'It will be removed permanently.', confirmText: 'Delete', danger: true }))) return;
        WT.store.update((s) => { s.flexLogs = s.flexLogs.filter((x) => x.id !== b.dataset.delFl); });
        WT.app.rerender();
      }
      if (b.dataset.delMs) {
        if (!(await WT.ui.confirmDialog({ title: 'Delete this milestone?', message: 'It will be removed permanently.', confirmText: 'Delete', danger: true }))) return;
        WT.store.update((s) => { s.flexMilestones = s.flexMilestones.filter((x) => x.id !== b.dataset.delMs); });
        WT.app.rerender();
      }
    });
    main.querySelector('[data-milestone]').addEventListener('submit', (e) => {
      e.preventDefault();
      const dIn = main.querySelector('#ms-date'), tIn = main.querySelector('#ms-text');
      let bad = 0;
      if (!WT.isISODate(dIn.value) || dIn.value > t) { WT.setFieldError(dIn, 'Choose a date that is not in the future.'); bad++; } else WT.setFieldError(dIn, '');
      if (!tIn.value.trim()) { WT.setFieldError(tIn, 'Describe the milestone.'); bad++; } else WT.setFieldError(tIn, '');
      if (bad) return;
      WT.store.update((s) => { s.flexMilestones.push({ id: WT.uid('ms'), date: dIn.value, area: main.querySelector('#ms-area').value, text: tIn.value.trim().slice(0, 160) }); });
      WT.ui.toast('Milestone saved.', 'good');
      WT.app.rerender();
    });
  }

  function logDialog(areaId) {
    const t = WT.today();
    const exs = WT.store.state.exercises;
    const area = areaId || WT.FLEX_AREAS[0].id;
    const stretchOpts = (a) => {
      const ids = (WT.FLEX_AREAS.find((x) => x.id === a) || { stretches: [] }).stretches.filter((id) => exs[id]);
      return ids.map((id) => '<option value="' + esc(exs[id].name) + '">' + esc(exs[id].name) + '</option>').join('') + '<option value="Other stretch">Other stretch</option>';
    };
    WT.ui.modal({
      title: 'Log a stretch',
      content: '<form data-flex-form novalidate>' +
        '<div class="row2"><div class="field"><label for="f-date">Date</label><input id="f-date" type="date" value="' + t + '" max="' + t + '"></div>' +
        '<div class="field"><label for="f-area">Area</label><select id="f-area">' + WT.FLEX_AREAS.map((a) => '<option value="' + a.id + '" ' + (a.id === area ? 'selected' : '') + '>' + esc(a.name) + '</option>').join('') + '</select></div></div>' +
        '<div class="field"><label for="f-stretch">Stretch</label><select id="f-stretch">' + stretchOpts(area) + '</select></div>' +
        '<div class="row2"><div class="field"><label for="f-sec">Hold (seconds)</label><input id="f-sec" type="number" inputmode="numeric" min="5" max="1800" step="5" value="30"></div>' +
        '<div class="field"><label for="f-sides">Sides</label><select id="f-sides"><option value="2">Both sides (per side)</option><option value="1">One / centre</option></select></div></div>' +
        '<div class="field"><label for="f-notes">Notes</label><input id="f-notes" maxlength="200" placeholder="e.g. hamstrings tight today"></div>' +
        '<div class="modal-actions"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn primary" type="submit">Save</button></div></form>',
      onMount(root, close) {
        root.querySelector('#f-area').addEventListener('change', (e) => { root.querySelector('#f-stretch').innerHTML = stretchOpts(e.target.value); });
        root.querySelector('[data-flex-form]').addEventListener('submit', (e) => {
          e.preventDefault();
          const dIn = root.querySelector('#f-date'), sIn = root.querySelector('#f-sec');
          let bad = 0;
          if (!WT.isISODate(dIn.value) || dIn.value > t) { WT.setFieldError(dIn, 'Choose a date that is not in the future.'); bad++; } else WT.setFieldError(dIn, '');
          const v = WT.validateNumber(sIn.value, { min: 5, max: 1800, integer: true, required: true, label: 'Hold time' });
          WT.setFieldError(sIn, v.ok ? '' : v.error); if (!v.ok) bad++;
          if (bad) return;
          WT.store.update((s) => {
            s.flexLogs.push({ id: WT.uid('fl'), at: Date.now(), date: dIn.value, area: root.querySelector('#f-area').value, stretch: root.querySelector('#f-stretch').value, seconds: v.value, sides: +root.querySelector('#f-sides').value, notes: root.querySelector('#f-notes').value.trim().slice(0, 200) });
          });
          close();
          WT.ui.toast('Stretch logged.', 'good');
          WT.app.rerender();
        });
      }
    });
  }

  WT.views.flexibility = { title: 'Flexibility', render };
})();
