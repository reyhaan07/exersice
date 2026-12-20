/* Dashboard: today's workout, week, completion, streak, next workout, safety reminders. */
(function () {
  'use strict';
  const WT = (window.WT = window.WT || {});
  WT.views = WT.views || {};
  const { esc } = WT;
  const icon = (n, c) => WT.ui.icon(n, c);

  function statTile(label, value, sub, extraCls) {
    return '<div class="stat ' + (extraCls || '') + '"><span class="stat-label">' + esc(label) + '</span><b class="stat-value">' + esc(value) + '</b>' +
      (sub ? '<span class="stat-sub">' + esc(sub) + '</span>' : '') + '</div>';
  }

  function render(main) {
    const M = WT.model;
    const t = WT.today();
    const plan = M.planFor(t);
    const st = M.stats(t);
    const status = M.status(t);
    const raw = M.rawWeek(t);
    const wk = M.weekOf(t);
    const cfg = M.weekConfig(wk);
    const wc = M.weekCompletion(WT.mondayOf(t));
    const streak = M.streaks();
    const total = M.totalCompleted();
    const next = M.nextWorkout(t);
    const ses = M.getSession(t);

    const phase = M.isReentryWeek(wk) ? 'Re-entry phase' : 'Training phase';
    let html = '<div class="page">';
    html += '<div class="hello"><p class="eyebrow">' + esc(WT.fmtDate(t, { weekday: 'long', day: 'numeric', month: 'long' })) + '</p>' +
      '<h2>Week ' + wk + ' <span class="muted">· ' + phase + '</span></h2></div>';

    if (raw < 1) {
      html += '<div class="callout info">' + icon('info') + '<div>Your programme starts on <b>' + esc(WT.fmtDate(M.startMonday(), { weekday: 'long', day: 'numeric', month: 'long' })) +
        '</b>. You can still log today — it uses Week 1 settings. Change the start date in <a href="#/settings">Settings</a>.</div></div>';
    }

    // Hero: today's workout
    const isRest = status === 'rest';
    const btnLabel = status === 'completed' ? 'Review workout' : st.roundsDone > 0 ? 'Continue workout' : 'Start workout';
    html += '<section class="card hero">' +
      '<div class="hero-ring">' + WT.ui.ring(isRest ? 0 : st.pct, 116, isRest ? '—' : st.pct + '%', isRest ? 'rest' : st.roundsDone + '/' + st.roundsTotal + ' rounds') + '</div>' +
      '<div class="hero-body"><p class="eyebrow">Today · ' + esc(WT.DAY_NAMES[plan.dayKey]) + '</p>' +
      '<h3 class="hero-title">' + esc(plan.title) + '</h3>' +
      (plan.focus ? '<p class="muted">' + esc(plan.focus) + '</p>' : '') +
      '<div class="chip-row">' + WT.ui.statusChip(status) +
        (isRest ? '' : '<span class="chip">Supersets ' + st.ssDone + '/' + st.ssTotal + '</span><span class="chip">Exercises ' + st.exDone + '/' + st.exTotal + '</span>') + '</div>' +
      (ses && ses.startedAt && status !== 'completed' ? '<p class="small muted">Last activity ' + esc(WT.relTime(ses.updatedAt)) + '. Split sessions are fine — pick up where you left off.</p>' : '') +
      (isRest ? '' : '<a class="btn primary" href="#/today">' + icon('play') + '<span>' + btnLabel + '</span></a>') +
      '</div></section>';

    // Stat tiles
    html += '<div class="stats-grid">' +
      statTile('Weekly completion', wc.pct + '%', wc.days + ' of ' + wc.daysPlanned + ' days completed') +
      statTile('Current streak', WT.plural(streak.current, 'day'), 'Best ' + WT.plural(streak.best, 'day')) +
      statTile('Workouts completed', String(total), 'All time') +
      statTile('Training week', 'Week ' + wk, cfg.rounds + ' rounds · ' + (cfg.rir ? cfg.rir + ' reps in reserve' : 'RIR not set')) +
      '</div>';

    // This week strip
    const mon = WT.mondayOf(t);
    html += '<section class="card"><div class="card-head"><h3>This week</h3><a class="btn ghost sm" href="#/plan">Weekly plan</a></div><div class="week-strip">';
    for (let i = 0; i < 7; i++) {
      const d = WT.addDays(mon, i);
      const s = M.status(d);
      const p = M.planFor(d);
      html += '<a class="day-pill st-' + s + (d === t ? ' is-today' : '') + '" href="#/workout/' + d + '" aria-label="' + esc(WT.fmtDate(d, { weekday: 'long' }) + ': ' + p.title + ', ' + M.STATUS_LABEL[s]) + '">' +
        '<span class="dp-day">' + esc(WT.fmtDate(d, { weekday: 'narrow' })) + '</span><span class="dp-dot">' + (s === 'completed' ? icon('check') : '') + '</span>' +
        '<span class="dp-date">' + esc(WT.fmtDate(d, { day: 'numeric' })) + '</span></a>';
    }
    html += '</div><div class="bar-wrap">' + WT.ui.bar(wc.pct) + '<span class="small muted">' + wc.done + ' of ' + wc.total + ' planned rounds this week</span></div></section>';

    html += '<div class="grid-2">';
    // Next workout
    html += '<section class="card"><div class="card-head"><h3>Next scheduled workout</h3></div>';
    if (next) {
      html += '<p class="eyebrow">' + esc(WT.fmtDate(next.date, { weekday: 'long', day: 'numeric', month: 'short' })) + '</p>' +
        '<h4 class="next-title">' + esc(next.plan.title) + '</h4><ul class="plain-list">' +
        next.plan.supersets.map((ss) => '<li><b>' + esc(ss.label) + '</b> ' + esc(ss.items.map((i) => i.name).join(' + ')) + '</li>').join('') + '</ul>' +
        '<a class="btn ghost sm" href="#/workout/' + next.date + '">Preview</a>';
    } else html += WT.ui.emptyState('No workout scheduled in the next 7 days.');
    html += '</section>';

    // Safety & recovery reminders
    const warmDone = ses && ses.warmupDone, coolDone = ses && ses.cooldownDone;
    html += '<section class="card"><div class="card-head"><h3>Safety &amp; recovery</h3></div><ul class="check-list">' +
      '<li class="' + (warmDone ? 'ok' : '') + '">' + icon(warmDone ? 'check' : 'flame') + '<span><b>Warm up first</b> — 5 minutes of easy movement before your first superset.' + (warmDone ? ' Done today.' : '') + '</span></li>' +
      '<li class="' + (coolDone ? 'ok' : '') + '">' + icon(coolDone ? 'check' : 'heart') + '<span><b>Cool down after</b> — easy walking and gentle stretches.' + (coolDone ? ' Done today.' : '') + '</span></li>' +
      (M.isReentryWeek(wk) ? '<li class="warn">' + icon('alert') + '<span><b>No training to failure</b> in weeks 1–2. Keep ' + esc(cfg.rir || '2–4') + ' reps in reserve.</span></li>' : '') +
      '<li class="warn">' + icon('alert') + '<span><b>Never train through joint pain.</b> Skip or modify the movement, and log it in the check-in.</span></li>' +
      '<li>' + icon('info') + '<span>Missed a day? Nothing resets — just carry on with today’s plan.</span></li>' +
      '</ul>' + (ses && ses.checkin ? '' : (isRest ? '' : '<a class="btn ghost sm" href="#/today">Do today’s pain &amp; fatigue check-in</a>')) + '</section>';
    html += '</div>';

    // Quick actions
    html += '<section class="card"><div class="card-head"><h3>Quick log</h3></div><div class="quick-grid">' +
      '<a class="quick" href="#/progress/body">' + icon('ruler') + '<span>Body measurements</span></a>' +
      '<a class="quick" href="#/flexibility">' + icon('flex') + '<span>Stretching session</span></a>' +
      '<a class="quick" href="#/progress/punching">' + icon('glove') + '<span>Shadowboxing session</span></a>' +
      '<button class="quick" type="button" data-open-timer>' + icon('timer') + '<span>Rest timer</span></button>' +
      '</div></section>';

    html += '</div>';
    main.innerHTML = html;
    main.querySelector('[data-open-timer]').addEventListener('click', () => WT.timer.open());
  }

  WT.views.dashboard = { title: 'Dashboard', render };
})();
