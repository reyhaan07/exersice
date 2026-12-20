/* Persistence layer: one JSON document in LocalStorage.
   Every change is written immediately (no "save" button needed). */
(function () {
  'use strict';
  const WT = (window.WT = window.WT || {});

  const KEY = 'wt.data';
  const BACKUP_KEYS = { preimport: 'wt.backup.preimport', prereset: 'wt.backup.prereset' };
  const APP_ID = 'home-workout-tracker';
  const SCHEMA = 1;
  const listeners = new Set();

  let storageOk = true;
  try {
    const k = '__wt_test__';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
  } catch (e) {
    storageOk = false;
  }

  function defaultExercises() {
    const map = {};
    WT.DEFAULT_EXERCISES.forEach((e) => { map[e.id] = WT.clone(e); });
    return map;
  }

  function defaultState() {
    return {
      app: APP_ID,
      schema: SCHEMA,
      createdAt: Date.now(),
      settings: {
        onboarded: false,
        startDate: WT.mondayOf(WT.today()),
        weightUnit: 'kg',
        lengthUnit: 'cm',
        defaultRest: 90,
        sound: true,
        vibrate: true,
        autoRest: false,
        accent: 'lime'
      },
      exercises: defaultExercises(),
      schedule: WT.clone(WT.DEFAULT_SCHEDULE),
      weeks: WT.clone(WT.DEFAULT_WEEKS),
      sessions: {},
      measurements: [],
      flexLogs: [],
      flexMilestones: [],
      punchLogs: []
    };
  }

  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

  /**
   * Bring any loaded/imported document into the current shape.
   * Unknown keys are dropped; missing keys are filled from defaults.
   * Returns { state, warnings }.
   */
  function normalise(raw) {
    const warnings = [];
    const def = defaultState();
    const s = def;
    if (!isObj(raw)) throw new Error('The data is not a JSON object.');

    if (isObj(raw.settings)) {
      const r = raw.settings;
      if (typeof r.onboarded === 'boolean') s.settings.onboarded = r.onboarded;
      if (WT.isISODate(r.startDate)) s.settings.startDate = r.startDate;
      if (r.weightUnit === 'kg' || r.weightUnit === 'lb') s.settings.weightUnit = r.weightUnit;
      if (r.lengthUnit === 'cm' || r.lengthUnit === 'in') s.settings.lengthUnit = r.lengthUnit;
      if (Number.isInteger(r.defaultRest) && r.defaultRest >= 5 && r.defaultRest <= 900) s.settings.defaultRest = r.defaultRest;
      ['sound', 'vibrate', 'autoRest'].forEach((k) => { if (typeof r[k] === 'boolean') s.settings[k] = r[k]; });
      if (typeof r.accent === 'string' && /^[a-z]{2,12}$/.test(r.accent)) s.settings.accent = r.accent;
    }

    if (isObj(raw.exercises)) {
      Object.keys(raw.exercises).forEach((id) => {
        const e = raw.exercises[id];
        if (!isObj(e) || typeof e.name !== 'string' || !e.name.trim()) { warnings.push('Skipped an invalid exercise (' + id + ').'); return; }
        const base = s.exercises[id] || { id, custom: true };
        const strArr = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string') : []);
        s.exercises[id] = Object.assign({}, base, {
          id,
          name: e.name.slice(0, 120),
          category: typeof e.category === 'string' ? e.category : (base.category || 'Other'),
          description: typeof e.description === 'string' ? e.description : '',
          primary: strArr(e.primary), secondary: strArr(e.secondary), equipment: strArr(e.equipment),
          instructions: strArr(e.instructions), technique: strArr(e.technique), mistakes: strArr(e.mistakes),
          easier: typeof e.easier === 'string' ? e.easier : '',
          harder: typeof e.harder === 'string' ? e.harder : '',
          safety: typeof e.safety === 'string' ? e.safety : '',
          loadable: !!e.loadable,
          flexArea: typeof e.flexArea === 'string' ? e.flexArea : '',
          mediaUrl: typeof e.mediaUrl === 'string' && (e.mediaUrl === '' || WT.isHttpUrl(e.mediaUrl)) ? e.mediaUrl : '',
          custom: !!e.custom
        });
      });
    }

    if (isObj(raw.schedule)) {
      WT.WEEK_ORDER.forEach((day) => {
        const d = raw.schedule[day];
        if (!isObj(d) || !Array.isArray(d.supersets)) return; // keep default for this day
        const supersets = d.supersets.filter(isObj).map((ss, si) => ({
          id: typeof ss.id === 'string' ? ss.id : day + '-' + si + '-' + WT.uid('ss'),
          label: typeof ss.label === 'string' ? ss.label.slice(0, 4) : String.fromCharCode(65 + si),
          name: typeof ss.name === 'string' ? ss.name.slice(0, 60) : '',
          items: (Array.isArray(ss.items) ? ss.items : []).filter((it) => isObj(it) && typeof it.exId === 'string' && s.exercises[it.exId]).map((it) => ({
            id: typeof it.id === 'string' ? it.id : WT.uid('it'),
            exId: it.exId,
            target: WT.normaliseRange(it.target) || '10',
            unit: WT.UNITS[it.unit] ? it.unit : 'reps',
            perSide: !!it.perSide,
            sideLabel: ['side', 'arm', 'leg'].includes(it.sideLabel) ? it.sideLabel : 'side',
            rounds: Number.isInteger(it.rounds) && it.rounds >= 1 && it.rounds <= 10 ? it.rounds : null,
            rest: Number.isInteger(it.rest) && it.rest >= 0 && it.rest <= 900 ? it.rest : 60,
            note: typeof it.note === 'string' ? it.note.slice(0, 300) : ''
          }))
        }));
        s.schedule[day] = {
          title: typeof d.title === 'string' && d.title.trim() ? d.title.slice(0, 60) : s.schedule[day].title,
          focus: typeof d.focus === 'string' ? d.focus.slice(0, 120) : '',
          type: ['strength', 'conditioning', 'recovery', 'rest'].includes(d.type) ? d.type : 'strength',
          cooldownNote: typeof d.cooldownNote === 'string' ? d.cooldownNote.slice(0, 300) : '',
          supersets
        };
      });
    }

    if (isObj(raw.weeks)) {
      const weeks = {};
      Object.keys(raw.weeks).forEach((k) => {
        const n = Number(k), w = raw.weeks[k];
        if (!Number.isInteger(n) || n < 1 || n > 520 || !isObj(w)) return;
        weeks[n] = {
          rounds: Number.isInteger(w.rounds) && w.rounds >= 1 && w.rounds <= 10 ? w.rounds : 2,
          repGuide: WT.REP_GUIDES[w.repGuide] ? w.repGuide : 'full',
          rir: typeof w.rir === 'string' ? w.rir.slice(0, 10) : '',
          load: typeof w.load === 'string' ? w.load.slice(0, 200) : '',
          notes: typeof w.notes === 'string' ? w.notes.slice(0, 400) : ''
        };
      });
      if (Object.keys(weeks).length) s.weeks = weeks;
    }

    if (isObj(raw.sessions)) {
      let bad = 0;
      Object.keys(raw.sessions).forEach((date) => {
        const ses = raw.sessions[date];
        if (!WT.isISODate(date) || !isObj(ses) || !isObj(ses.plan) || !Array.isArray(ses.plan.supersets) || !isObj(ses.entries)) { bad++; return; }
        s.sessions[date] = ses;
      });
      if (bad) warnings.push(bad + ' invalid workout record(s) were skipped.');
    }

    const arr = (key, check) => {
      if (!Array.isArray(raw[key])) return;
      const good = raw[key].filter((x) => isObj(x) && WT.isISODate(x.date) && check(x));
      if (good.length < raw[key].length) warnings.push((raw[key].length - good.length) + ' invalid ' + key + ' entr(ies) were skipped.');
      s[key] = good.map((x) => Object.assign({ id: typeof x.id === 'string' ? x.id : WT.uid(key) }, x));
    };
    arr('measurements', () => true);
    arr('flexLogs', (x) => typeof x.area === 'string' && typeof x.seconds === 'number');
    arr('flexMilestones', (x) => typeof x.text === 'string');
    arr('punchLogs', () => true);

    if (typeof raw.createdAt === 'number') s.createdAt = raw.createdAt;
    return { state: s, warnings };
  }

  function readKey(key) {
    if (!storageOk) return null;
    try { const t = localStorage.getItem(key); return t ? JSON.parse(t) : null; } catch (e) { return null; }
  }

  function load() {
    if (!storageOk) return defaultState();
    let text = null;
    try { text = localStorage.getItem(KEY); } catch (e) { /* ignore */ }
    if (!text) return defaultState();
    try {
      return normalise(JSON.parse(text)).state;
    } catch (e) {
      // Keep the unreadable copy so nothing is silently lost.
      try { localStorage.setItem('wt.corrupt.' + Date.now(), text); } catch (e2) { /* ignore */ }
      WT._loadWarning = 'Saved data could not be read. A copy was kept and the app started fresh.';
      return defaultState();
    }
  }

  const store = {
    KEY, APP_ID,
    state: load(),
    get storageOk() { return storageOk; },

    save() {
      if (!storageOk) return false;
      try {
        localStorage.setItem(KEY, JSON.stringify(store.state));
        return true;
      } catch (e) {
        if (WT.ui) WT.ui.toast('Could not save — device storage may be full. Export a backup.', 'error');
        return false;
      }
    },

    /** Mutate state through fn, persist immediately, notify listeners. */
    update(fn, meta) {
      fn(store.state);
      const ok = store.save();
      listeners.forEach((l) => l(meta || {}));
      return ok;
    },

    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },

    exportData() {
      return JSON.stringify({
        app: APP_ID,
        schema: SCHEMA,
        exportedAt: new Date().toISOString(),
        data: store.state
      }, null, 2);
    },

    /** Validate a JSON backup. Does not change anything. */
    parseImport(text) {
      let parsed;
      try { parsed = JSON.parse(text); } catch (e) { return { ok: false, error: 'This file is not valid JSON.' }; }
      if (!isObj(parsed)) return { ok: false, error: 'This file does not contain a backup object.' };
      const raw = isObj(parsed.data) ? parsed.data : parsed;
      if (parsed.app && parsed.app !== APP_ID) return { ok: false, error: 'This backup belongs to a different app.' };
      if (!isObj(raw.settings) && !isObj(raw.sessions) && !isObj(raw.schedule)) {
        return { ok: false, error: 'This file does not look like a workout tracker backup.' };
      }
      try {
        const res = normalise(raw);
        return {
          ok: true, state: res.state, warnings: res.warnings,
          summary: {
            sessions: Object.keys(res.state.sessions).length,
            measurements: res.state.measurements.length,
            flexLogs: res.state.flexLogs.length,
            punchLogs: res.state.punchLogs.length,
            exportedAt: parsed.exportedAt || null
          }
        };
      } catch (e) {
        return { ok: false, error: e.message };
      }
    },

    /** Replace all data with a parsed import, keeping a safety copy of current data. */
    applyImport(newState) {
      store.keepBackup('preimport');
      newState.settings.onboarded = true;
      store.state = newState;
      store.save();
      listeners.forEach((l) => l({ type: 'replace' }));
    },

    keepBackup(kind) {
      if (!storageOk) return;
      try { localStorage.setItem(BACKUP_KEYS[kind], JSON.stringify({ at: Date.now(), data: store.state })); } catch (e) { /* ignore */ }
    },

    listBackups() {
      return Object.keys(BACKUP_KEYS).map((kind) => {
        const b = readKey(BACKUP_KEYS[kind]);
        return b && b.data ? { kind, at: b.at } : null;
      }).filter(Boolean);
    },

    restoreBackup(kind) {
      const b = readKey(BACKUP_KEYS[kind]);
      if (!b || !b.data) return false;
      store.state = normalise(b.data).state;
      store.save();
      listeners.forEach((l) => l({ type: 'replace' }));
      return true;
    },

    /** Erase everything (a safety copy is kept until the next reset). */
    resetAll() {
      store.keepBackup('prereset');
      store.state = defaultState();
      store.save();
      try { localStorage.removeItem('wt.timer'); } catch (e) { /* ignore */ }
      listeners.forEach((l) => l({ type: 'replace' }));
    },

    /** Restore default schedule + week settings only; workout history is kept. */
    resetPlan() {
      store.update((s) => {
        s.schedule = WT.clone(WT.DEFAULT_SCHEDULE);
        s.weeks = WT.clone(WT.DEFAULT_WEEKS);
        WT.DEFAULT_EXERCISES.forEach((e) => { if (!s.exercises[e.id]) s.exercises[e.id] = WT.clone(e); });
      });
    },

    bytesUsed() {
      try { return (localStorage.getItem(KEY) || '').length * 2; } catch (e) { return 0; }
    },

    defaultState, normalise
  };

  // Keep several open tabs in sync.
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY || !e.newValue) return;
    try {
      store.state = normalise(JSON.parse(e.newValue)).state;
      listeners.forEach((l) => l({ type: 'external' }));
    } catch (err) { /* ignore */ }
  });

  WT.store = store;
})();
