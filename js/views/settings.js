/* Settings: programme start, units, timer behaviour, accent, install on phone,
   JSON export/import, safety copies and resets (all with confirmation). */
(function () {
  'use strict';
  const WT = (window.WT = window.WT || {});
  WT.views = WT.views || {};
  const { esc } = WT;
  const icon = (n, c) => WT.ui.icon(n, c);
  const VERSION = '1.0.0';

  let installPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; });
  window.addEventListener('appinstalled', () => { installPrompt = null; WT.ui.toast('App installed.', 'good'); });

  const ACCENTS = [
    { id: 'lime', label: 'Volt' }, { id: 'cyan', label: 'Ice' }, { id: 'amber', label: 'Amber' }, { id: 'violet', label: 'Violet' }
  ];

  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  }

  function backupFilename() { return 'workout-backup-' + WT.today() + '.json'; }

  function render(main) {
    const s = WT.store.state.settings;
    const wk = WT.model.weekOf(WT.today());
    const backups = WT.store.listBackups();
    const kb = Math.round(WT.store.bytesUsed() / 102.4) / 10;
    const sw = (id, on, label, sub) => '<label class="switch"><input type="checkbox" data-setting="' + id + '" ' + (on ? 'checked' : '') + '><span class="track"></span><span>' + esc(label) + (sub ? '<small class="muted">' + esc(sub) + '</small>' : '') + '</span></label>';

    main.innerHTML = '<div class="page settings">' +
      '<section class="card"><div class="card-head"><h3>Programme</h3></div>' +
        '<form class="form-grid" data-start novalidate><div class="field"><label for="s-start">Week 1 starts on</label><input id="s-start" type="date" value="' + esc(s.startDate) + '"></div>' +
        '<div class="field"><label>&nbsp;</label><button class="btn ghost" type="submit">Update start date</button></div></form>' +
        '<p class="small muted">Today is in <b>week ' + wk + '</b>. Weeks start on Monday. Changing this re-numbers weeks; logged workouts keep their records.</p>' +
        '<div class="form-grid"><div class="field"><label for="s-wu">Weight unit</label><select id="s-wu" data-setting="weightUnit"><option value="kg" ' + (s.weightUnit === 'kg' ? 'selected' : '') + '>Kilograms (kg)</option><option value="lb" ' + (s.weightUnit === 'lb' ? 'selected' : '') + '>Pounds (lb)</option></select></div>' +
        '<div class="field"><label for="s-lu">Measurement unit</label><select id="s-lu" data-setting="lengthUnit"><option value="cm" ' + (s.lengthUnit === 'cm' ? 'selected' : '') + '>Centimetres</option><option value="in" ' + (s.lengthUnit === 'in' ? 'selected' : '') + '>Inches</option></select></div></div>' +
        '<p class="small muted">Week rounds, rep targets and resistance are set per week in the <a href="#/plan">Weekly Plan</a>.</p></section>' +

      '<section class="card"><div class="card-head"><h3>Rest timer</h3></div>' +
        sw('sound', s.sound, 'Beep when rest is over') +
        sw('vibrate', s.vibrate, 'Vibrate when rest is over', 'Supported on most Android phones') +
        sw('autoRest', s.autoRest, 'Start the rest timer automatically when I tick a round', 'Uses that exercise’s rest period') +
        '<button class="btn ghost sm" data-test-timer>' + icon('timer') + 'Open timer</button></section>' +

      '<section class="card"><div class="card-head"><h3>Accent colour</h3></div><div class="accent-row" role="radiogroup" aria-label="Accent colour">' +
        ACCENTS.map((a) => '<label class="accent-opt"><input type="radio" name="accent" value="' + a.id + '" ' + (s.accent === a.id ? 'checked' : '') + '><span class="swatch sw-' + a.id + '"></span>' + esc(a.label) + '</label>').join('') + '</div></section>' +

      '<section class="card"><div class="card-head"><h3>Install on your phone</h3>' + (isStandalone() ? '<span class="chip st-completed">' + icon('check') + 'Installed</span>' : '') + '</div>' +
        (installPrompt ? '<button class="btn primary" data-install>' + icon('download') + 'Install app</button>' : '') +
        '<ol class="steps small"><li><b>iPhone (Safari):</b> open the app’s web address, tap <b>Share</b> → <b>Add to Home Screen</b>.</li>' +
        '<li><b>Android (Chrome):</b> open the address, tap the <b>⋮</b> menu → <b>Install and create shortcut</b> (older versions: <b>Install app</b> or <b>Add to Home screen</b>), then choose <b>Install</b>.</li></ol>' +
        '<p class="small muted">Once installed it opens full-screen and works offline. Your data stays in this browser on this phone — export a backup now and then.</p></section>' +

      '<section class="card"><div class="card-head"><h3>Backup &amp; restore</h3><span class="small muted">' + kb + ' KB used</span></div>' +
        '<p class="small muted">All data is stored in this browser’s LocalStorage and survives refreshes and restarts. Clearing browser data or uninstalling removes it, so keep a JSON backup.</p>' +
        '<div class="btn-row"><button class="btn primary" data-export>' + icon('download') + 'Export JSON backup</button>' +
        (navigator.canShare ? '<button class="btn ghost" data-share>' + icon('share') + 'Share backup</button>' : '') +
        '<label class="btn ghost file-btn">' + icon('upload') + '<span>Import JSON backup</span><input type="file" accept="application/json,.json" data-import></label></div>' +
        (backups.length ? '<div class="restore-box"><p class="small"><b>Safety copies</b> (made automatically before an import or reset):</p>' + backups.map((b) =>
          '<div class="restore-row"><span class="small">' + (b.kind === 'preimport' ? 'Before last import' : 'Before last reset') + ' · ' + esc(new Date(b.at).toLocaleString()) + '</span><button class="btn ghost xs" data-restore="' + b.kind + '">Restore</button></div>').join('') + '</div>' : '') +
      '</section>' +

      '<section class="card danger-zone"><div class="card-head"><h3>Reset</h3></div>' +
        '<div class="restore-row"><div><b>Reset plan to defaults</b><p class="small muted">Restores the original weekly schedule and week 1–2 settings. Workout history, measurements and logs are kept.</p></div><button class="btn ghost sm" data-reset-plan>Reset plan</button></div>' +
        '<div class="restore-row"><div><b>Erase all data</b><p class="small muted">Deletes every workout, measurement and log on this device. A safety copy is kept until the next reset.</p></div><button class="btn danger sm" data-reset-all>Erase all</button></div>' +
      '</section>' +

      '<p class="small muted center">Workout Tracker ' + VERSION + ' · No account, no server, no tracking.</p></div>';

    bind(main);
  }

  function bind(main) {
    main.addEventListener('change', async (e) => {
      const el = e.target;
      if (el.dataset.setting) {
        const key = el.dataset.setting;
        const val = el.type === 'checkbox' ? el.checked : el.value;
        WT.store.update((s) => { s.settings[key] = val; }, { type: 'settings' });
        WT.ui.toast('Saved.');
        if (key === 'weightUnit' || key === 'lengthUnit') WT.app.rerender();
        return;
      }
      if (el.name === 'accent') {
        WT.store.update((s) => { s.settings.accent = el.value; }, { type: 'settings' });
        return;
      }
      if (el.matches('[data-import]')) {
        const file = el.files && el.files[0];
        el.value = '';
        if (!file) return;
        if (file.size > 20 * 1024 * 1024) { WT.ui.toast('That file is too large to be a backup.', 'error'); return; }
        const text = await file.text();
        const res = WT.store.parseImport(text);
        if (!res.ok) { WT.ui.toast('Import failed: ' + res.error, 'error'); return; }
        const sm = res.summary;
        const ok = await WT.ui.confirmDialog({
          title: 'Replace your data with this backup?',
          message: 'The backup' + (sm.exportedAt ? ' from ' + new Date(sm.exportedAt).toLocaleString() : '') + ' contains ' + sm.sessions + ' workout day(s), ' + sm.measurements + ' measurement(s), ' + sm.flexLogs + ' stretch log(s) and ' + sm.punchLogs + ' shadowboxing session(s). ' +
            'Your current data will be replaced, but a safety copy is kept so you can undo this.' + (res.warnings.length ? ' Note: ' + res.warnings.join(' ') : ''),
          confirmText: 'Import and replace'
        });
        if (!ok) return;
        WT.store.applyImport(res.state);
        WT.ui.toast('Backup imported.', 'good');
      }
    });

    main.querySelector('[data-start]').addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = main.querySelector('#s-start');
      if (!WT.isISODate(input.value)) { WT.setFieldError(input, 'Choose a valid date.'); return; }
      WT.setFieldError(input, '');
      const mon = WT.mondayOf(input.value);
      const ok = await WT.ui.confirmDialog({ title: 'Change programme start?', message: 'Week 1 will start on ' + WT.fmtDate(mon, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '. Workouts you already logged keep their records.', confirmText: 'Update' });
      if (!ok) return;
      WT.store.update((s) => { s.settings.startDate = input.value; });
      WT.app.rerender();
      WT.ui.toast('Start date updated.', 'good');
    });

    main.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-test-timer')) WT.timer.open();
      if (b.hasAttribute('data-install') && installPrompt) {
        installPrompt.prompt();
        try { await installPrompt.userChoice; } catch (err) { /* ignore */ }
        installPrompt = null; WT.app.rerender();
      }
      if (b.hasAttribute('data-export')) {
        if (WT.ui.downloadText(backupFilename(), WT.store.exportData())) WT.ui.toast('Backup downloaded.', 'good');
        else WT.ui.toast('Download blocked by the browser. Try “Share backup”.', 'error');
      }
      if (b.hasAttribute('data-share')) {
        try {
          const file = new File([WT.store.exportData()], backupFilename(), { type: 'application/json' });
          if (navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: 'Workout backup' });
          else WT.ui.toast('Sharing files is not supported here — use Export.', 'warn');
        } catch (err) { if (err && err.name !== 'AbortError') WT.ui.toast('Could not share the backup.', 'error'); }
      }
      if (b.dataset.restore) {
        const ok = await WT.ui.confirmDialog({ title: 'Restore safety copy?', message: 'Your current data will be replaced by the safety copy.', confirmText: 'Restore' });
        if (!ok) return;
        if (WT.store.restoreBackup(b.dataset.restore)) WT.ui.toast('Safety copy restored.', 'good');
      }
      if (b.hasAttribute('data-reset-plan')) {
        const ok = await WT.ui.confirmDialog({ title: 'Reset plan to defaults?', message: 'Your custom schedule and week settings will be replaced by the original programme. Workout history is kept.', confirmText: 'Reset plan', danger: true });
        if (!ok) return;
        WT.store.resetPlan();
        WT.app.rerender();
        WT.ui.toast('Plan reset to defaults.', 'good');
      }
      if (b.hasAttribute('data-reset-all')) {
        const ok = await WT.ui.confirmDialog({ title: 'Erase all data?', message: 'This deletes every workout, measurement, stretch and shadowboxing log on this device. Export a backup first if you might want it back.', confirmText: 'Erase everything', danger: true, requireText: 'RESET' });
        if (!ok) return;
        WT.store.resetAll();
        WT.ui.toast('All data erased.', 'good');
      }
    });
  }

  WT.views.settings = { title: 'Settings', render };
})();
