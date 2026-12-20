/* Domain logic: training weeks, daily plans, workout sessions, statistics.
   Views call these functions; they never touch LocalStorage directly. */
(function () {
  'use strict';
  const WT = (window.WT = window.WT || {});
  const S = () => WT.store.state;

  /* ---------------- Weeks ---------------- */
  function startMonday() { return WT.mondayOf(S().settings.startDate); }

  /** Raw week number; 0 or negative before the programme starts. */
  function rawWeek(date) { return Math.floor(WT.daysBetween(startMonday(), WT.mondayOf(date)) / 7) + 1; }
  function weekOf(date) { return Math.max(1, rawWeek(date)); }
  function mondayOfWeek(n) { return WT.addDays(startMonday(), (n - 1) * 7); }

  function configuredWeeks() {
    return Object.keys(S().weeks).map(Number).filter(Number.isInteger).sort((a, b) => a - b);
  }

  /** Settings for week n. Unconfigured weeks inherit from the closest earlier configured week. */
  function weekConfig(n) {
    const weeks = S().weeks;
    if (weeks[n]) return Object.assign({ n, inherited: false, from: n }, weeks[n]);
    const keys = configuredWeeks();
    const earlier = keys.filter((k) => k < n);
    const from = earlier.length ? earlier[earlier.length - 1] : keys[0];
    const base = weeks[from] || { rounds: 2, repGuide: 'full', rir: '2–3', load: '', notes: '' };
    return Object.assign({ n, inherited: true, from }, base);
  }

  function isReentryWeek(n) { return n <= 2; }

  /* ---------------- Plans ---------------- */
  function exName(exId) { const e = S().exercises[exId]; return e ? e.name : 'Removed exercise'; }

  /** A concrete plan for a date: day template + that week's rounds. */
  function buildPlan(date) {
    const dayKey = WT.dayKeyOf(date);
    const day = S().schedule[dayKey];
    const week = weekOf(date);
    const cfg = weekConfig(week);
    return {
      dayKey, week,
      title: day.title, focus: day.focus || '', type: day.type, cooldownNote: day.cooldownNote || '',
      weekCfg: { rounds: cfg.rounds, repGuide: cfg.repGuide, rir: cfg.rir, load: cfg.load, notes: cfg.notes },
      supersets: day.type === 'rest' ? [] : day.supersets.map((ss) => ({
        id: ss.id, label: ss.label, name: ss.name,
        items: ss.items.map((it) => Object.assign({}, it, {
          name: exName(it.exId),
          rounds: it.rounds || cfg.rounds
        }))
      }))
    };
  }

  function getSession(date) { return S().sessions[date] || null; }
  function planFor(date) { const s = getSession(date); return s ? s.plan : buildPlan(date); }

  function comparablePlan(p) {
    return JSON.stringify({
      t: p.title, type: p.type,
      ss: p.supersets.map((ss) => [ss.id, ss.label, ss.name, ss.items.map((i) => [i.id, i.exId, i.target, i.unit, i.perSide, i.sideLabel, i.rounds, i.rest, i.note])])
    });
  }
  /** True when the saved session no longer matches the current schedule/week settings. */
  function planChanged(date) {
    const s = getSession(date);
    if (!s) return false;
    return comparablePlan(s.plan) !== comparablePlan(buildPlan(date));
  }

  /* ---------------- Sessions ---------------- */
  function newSession(date) {
    return {
      date, createdAt: Date.now(), updatedAt: Date.now(),
      plan: buildPlan(date),
      entries: {}, ssDoneAt: {},
      startedAt: null, completedAt: null,
      warmupDone: null, cooldownDone: null,
      checkin: null,
      status: null, skipReason: '',
      modified: false, modNote: '', countAsDone: false
    };
  }
  function ensureSession(state, date) {
    if (!state.sessions[date]) state.sessions[date] = newSession(date);
    return state.sessions[date];
  }
  function blankRound() { return { done: false, reps: null, at: null }; }
  function roundCount(item, entry) { return Math.max(item.rounds, entry ? entry.rounds.length : 0); }
  function ensureEntry(session, item) {
    let e = session.entries[item.id];
    if (!e) {
      e = session.entries[item.id] = {
        exId: item.exId, target: item.target,
        rounds: Array.from({ length: item.rounds }, blankRound),
        weight: null, difficulty: null, notes: ''
      };
    }
    while (e.rounds.length < item.rounds) e.rounds.push(blankRound());
    return e;
  }
  function findItem(plan, itemId) {
    for (const ss of plan.supersets) for (const it of ss.items) if (it.id === itemId) return it;
    return null;
  }

  /** Recompute superset/session completion timestamps after any round change. */
  function refreshCompletion(session) {
    let allDone = true, anyDone = false;
    session.plan.supersets.forEach((ss) => {
      const ssDone = ss.items.length > 0 && ss.items.every((it) => {
        const e = session.entries[it.id];
        const n = roundCount(it, e);
        const done = e ? e.rounds.filter((r) => r.done).length : 0;
        if (done > 0) anyDone = true;
        return done >= n;
      });
      if (ssDone) { if (!session.ssDoneAt[ss.id]) session.ssDoneAt[ss.id] = Date.now(); }
      else { delete session.ssDoneAt[ss.id]; allDone = false; }
    });
    if (anyDone && !session.startedAt) session.startedAt = Date.now();
    if (allDone && session.plan.supersets.length) { if (!session.completedAt) session.completedAt = Date.now(); }
    else session.completedAt = null;
    session.updatedAt = Date.now();
  }

  const actions = {
    setRound(date, itemId, idx, done) {
      return WT.store.update((st) => {
        const s = ensureSession(st, date);
        const it = findItem(s.plan, itemId); if (!it) return;
        const e = ensureEntry(s, it);
        if (!e.rounds[idx]) return;
        e.rounds[idx].done = !!done;
        e.rounds[idx].at = done ? Date.now() : null;
        refreshCompletion(s);
      }, { type: 'round', date, itemId });
    },
    setAllRounds(date, itemId, done) {
      return WT.store.update((st) => {
        const s = ensureSession(st, date);
        const it = findItem(s.plan, itemId); if (!it) return;
        const e = ensureEntry(s, it);
        e.rounds.forEach((r) => { if (r.done !== !!done) { r.done = !!done; r.at = done ? Date.now() : null; } });
        refreshCompletion(s);
      }, { type: 'round', date, itemId });
    },
    setRoundReps(date, itemId, idx, reps) {
      return WT.store.update((st) => {
        const s = ensureSession(st, date);
        const it = findItem(s.plan, itemId); if (!it) return;
        const e = ensureEntry(s, it);
        if (e.rounds[idx]) e.rounds[idx].reps = reps;
        s.updatedAt = Date.now();
      }, { type: 'entry', date, itemId });
    },
    setEntryField(date, itemId, field, value) {
      if (!['weight', 'difficulty', 'notes', 'target'].includes(field)) return false;
      return WT.store.update((st) => {
        const s = ensureSession(st, date);
        const it = findItem(s.plan, itemId); if (!it) return;
        const e = ensureEntry(s, it);
        e[field] = value;
        s.updatedAt = Date.now();
      }, { type: 'entry', date, itemId });
    },
    /** Add or remove an extra round (set) for one exercise in one session. */
    addRound(date, itemId) {
      return WT.store.update((st) => {
        const s = ensureSession(st, date);
        const it = findItem(s.plan, itemId); if (!it) return;
        const e = ensureEntry(s, it);
        if (e.rounds.length < 10) e.rounds.push(blankRound());
        refreshCompletion(s);
      }, { type: 'round', date, itemId });
    },
    removeRound(date, itemId) {
      return WT.store.update((st) => {
        const s = ensureSession(st, date);
        const it = findItem(s.plan, itemId); if (!it) return;
        const e = ensureEntry(s, it);
        const last = e.rounds[e.rounds.length - 1];
        if (e.rounds.length > it.rounds && last && !last.done && last.reps === null) e.rounds.pop();
        refreshCompletion(s);
      }, { type: 'round', date, itemId });
    },
    setSession(date, patch) {
      return WT.store.update((st) => {
        const s = ensureSession(st, date);
        Object.assign(s, patch);
        s.updatedAt = Date.now();
      }, { type: 'session', date });
    },
    /** Re-apply the current schedule to a saved session, keeping every logged value. */
    syncPlan(date) {
      return WT.store.update((st) => {
        const s = st.sessions[date]; if (!s) return;
        s.plan = buildPlan(date);
        s.plan.supersets.forEach((ss) => ss.items.forEach((it) => {
          const e = s.entries[it.id];
          if (!e) return;
          while (e.rounds.length < it.rounds) e.rounds.push(blankRound());
          while (e.rounds.length > it.rounds) {
            const last = e.rounds[e.rounds.length - 1];
            if (last.done || last.reps !== null) break; // never drop logged data
            e.rounds.pop();
          }
        }));
        refreshCompletion(s);
      }, { type: 'session', date });
    }
  };

  /* ---------------- Stats ---------------- */
  function hasData(entry) {
    return !!entry && (entry.rounds.some((r) => r.done || r.reps !== null) || entry.weight !== null || entry.difficulty !== null || !!entry.notes);
  }

  function stats(date) {
    const ses = getSession(date);
    const plan = ses ? ses.plan : buildPlan(date);
    const r = { roundsDone: 0, roundsTotal: 0, exDone: 0, exTotal: 0, ssDone: 0, ssTotal: 0, pct: 0 };
    plan.supersets.forEach((ss) => {
      let all = ss.items.length > 0;
      ss.items.forEach((it) => {
        const e = ses && ses.entries[it.id];
        const n = roundCount(it, e);
        const d = e ? e.rounds.filter((x) => x.done).length : 0;
        r.roundsDone += Math.min(d, n); r.roundsTotal += n; r.exTotal++;
        if (d >= n) r.exDone++; else all = false;
      });
      r.ssTotal++; if (all) r.ssDone++;
    });
    r.pct = r.roundsTotal ? Math.round((r.roundsDone / r.roundsTotal) * 100) : 0;
    return r;
  }

  /**
   * completed | skipped | rest | in-progress | partial | not-started | missed | upcoming
   */
  function status(date) {
    const ses = getSession(date);
    if (ses && ses.status === 'skipped') return 'skipped';
    const plan = ses ? ses.plan : buildPlan(date);
    if (!plan.supersets.length || plan.type === 'rest') return 'rest';
    const st = stats(date);
    if (st.roundsTotal > 0 && st.roundsDone >= st.roundsTotal) return 'completed';
    if (ses && ses.modified && ses.countAsDone) return 'completed';
    const t = WT.today();
    if (st.roundsDone > 0) return date < t ? 'partial' : 'in-progress';
    if (date > t) return 'upcoming';
    if (date === t) return 'not-started';
    return 'missed';
  }
  const STATUS_LABEL = {
    completed: 'Completed', skipped: 'Skipped', rest: 'Rest day', 'in-progress': 'In progress',
    partial: 'Partly done', 'not-started': 'Not started', missed: 'Missed', upcoming: 'Upcoming'
  };

  function isCompleted(date) { return status(date) === 'completed'; }

  function weekCompletion(monday) {
    let done = 0, total = 0, days = 0, daysPlanned = 0;
    for (let i = 0; i < 7; i++) {
      const d = WT.addDays(monday, i);
      const st = status(d);
      if (st === 'rest') continue;
      const s = stats(d);
      daysPlanned++;
      total += s.roundsTotal;
      if (st === 'completed') { days++; done += s.roundsTotal; }
      else if (st !== 'skipped') done += s.roundsDone;
    }
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0, days, daysPlanned };
  }

  function sessionDates() { return Object.keys(S().sessions).sort(); }

  function streaks() {
    const dates = sessionDates();
    if (!dates.length) return { current: 0, best: 0 };
    const first = dates[0], t = WT.today();
    // Current: consecutive completed days ending today (or yesterday if today isn't done yet).
    let cur = 0;
    let d = isCompleted(t) ? t : WT.addDays(t, -1);
    while (d >= first) {
      const st = status(d);
      if (st === 'completed') cur++;
      else if (st !== 'rest') break;
      d = WT.addDays(d, -1);
    }
    let best = 0, run = 0;
    for (let x = first; x <= t; x = WT.addDays(x, 1)) {
      const st = status(x);
      if (st === 'completed') { run++; best = Math.max(best, run); }
      else if (st !== 'rest' && !(x === t && st !== 'skipped')) run = 0;
    }
    return { current: cur, best: Math.max(best, cur) };
  }

  function totalCompleted() { return sessionDates().filter(isCompleted).length; }

  function nextWorkout(after) {
    for (let i = 1; i <= 7; i++) {
      const d = WT.addDays(after, i);
      const p = planFor(d);
      if (p.supersets.length && p.type !== 'rest' && status(d) !== 'skipped') return { date: d, plan: p };
    }
    return null;
  }

  /* ---------------- Logging comparisons ---------------- */
  function metrics(entry) {
    if (!entry) return null;
    const reps = entry.rounds.map((r) => r.reps).filter((v) => v !== null && v !== undefined);
    return {
      reps,
      total: reps.reduce((a, b) => a + b, 0),
      best: reps.length ? Math.max.apply(null, reps) : null,
      weight: entry.weight,
      doneRounds: entry.rounds.filter((r) => r.done).length,
      difficulty: entry.difficulty
    };
  }

  /** Most recent earlier session where this exercise has logged data. */
  function previousEntry(date, exId) {
    const dates = sessionDates().filter((d) => d < date).reverse();
    for (const d of dates) {
      const s = S().sessions[d];
      for (const ss of s.plan.supersets) for (const it of ss.items) {
        if (it.exId !== exId) continue;
        const e = s.entries[it.id];
        if (e && (metrics(e).reps.length || e.weight !== null)) return { date: d, item: it, entry: e };
      }
    }
    return null;
  }

  /** Compare current vs previous logged entry. Returns { dir: up|down|same|mixed|none, parts: [] }. */
  function compare(cur, prev) {
    const a = metrics(cur), b = metrics(prev);
    if (!a || !b) return { dir: 'none', parts: [] };
    const parts = []; let up = 0, down = 0;
    if (a.reps.length && b.reps.length) {
      const diff = a.total - b.total;
      parts.push({ label: (diff > 0 ? '+' : '') + diff + ' total', dir: diff > 0 ? 'up' : diff < 0 ? 'down' : 'same' });
      if (diff > 0) up++; else if (diff < 0) down++;
    }
    if (a.weight !== null && b.weight !== null) {
      const diff = WT.round1(WT.kgToDisplay(a.weight) - WT.kgToDisplay(b.weight));
      parts.push({ label: (diff > 0 ? '+' : '') + diff + ' ' + WT.weightUnit(), dir: diff > 0 ? 'up' : diff < 0 ? 'down' : 'same' });
      if (diff > 0) up++; else if (diff < 0) down++;
    }
    if (!parts.length) return { dir: 'none', parts };
    return { dir: up && down ? 'mixed' : up ? 'up' : down ? 'down' : 'same', parts };
  }

  /* ---------------- Text helpers ---------------- */
  function unitShort(unit) { return (WT.UNITS[unit] || WT.UNITS.reps).short; }
  function targetText(item, target) {
    const t = target || item.target;
    const u = unitShort(item.unit);
    return t + (u === 's' ? ' s' : ' ' + u) + (item.perSide ? ' per ' + (item.sideLabel || 'side') : '');
  }
  /** Week-specific aim within a rep range, e.g. week 1 -> lower end. */
  function aimText(item, repGuide, target) {
    const r = WT.parseRange(target || item.target);
    if (!r) return '';
    if (r.lo === r.hi) return String(r.lo);
    switch (repGuide) {
      case 'low': return String(r.lo);
      case 'high': return String(r.hi);
      case 'build': return r.lo + '–' + r.hi;
      default: return r.lo + '–' + r.hi;
    }
  }

  /* ---------------- Series for charts ---------------- */
  /** One point per session date for an exercise: total reps, best set and load. */
  function exerciseSeries(exId) {
    const out = [];
    sessionDates().forEach((d) => {
      const s = S().sessions[d];
      let total = 0, hasReps = false, weight = null, best = null;
      s.plan.supersets.forEach((ss) => ss.items.forEach((it) => {
        if (it.exId !== exId) return;
        const m = metrics(s.entries[it.id]);
        if (!m) return;
        if (m.reps.length) { hasReps = true; total += m.total; best = Math.max(best || 0, m.best); }
        if (m.weight !== null) weight = Math.max(weight || 0, m.weight);
      }));
      if (hasReps || weight !== null) out.push({ date: d, total: hasReps ? total : null, best, weight });
    });
    return out;
  }
  function loggedExerciseIds() {
    const ids = new Set();
    sessionDates().forEach((d) => {
      const s = S().sessions[d];
      Object.keys(s.entries).forEach((k) => { const e = s.entries[k]; if (hasData(e)) ids.add(e.exId); });
    });
    return Array.from(ids);
  }

  WT.model = {
    startMonday, rawWeek, weekOf, mondayOfWeek, configuredWeeks, weekConfig, isReentryWeek,
    exName, buildPlan, getSession, planFor, planChanged, roundCount, findItem,
    actions, hasData, stats, status, STATUS_LABEL, isCompleted, weekCompletion, streaks,
    totalCompleted, nextWorkout, metrics, previousEntry, compare, unitShort, targetText, aimText,
    exerciseSeries, loggedExerciseIds, sessionDates
  };
})();
