/* End-to-end smoke test (optional, for development).
   Usage:  1) serve the folder:  python3 -m http.server 8765
           2) node tests/e2e.js [http://127.0.0.1:8765/index.html]
   Needs Playwright with Chromium installed (npm i -D playwright && npx playwright install chromium). */
const { chromium, devices } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');

const URL = process.argv[2] || 'http://127.0.0.1:8765/index.html';
let passed = 0, failed = 0;
function check(cond, name) {
  if (cond) { passed++; console.log('  ✓ ' + name); } else { failed++; console.log('  ✗ ' + name); }
}
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
function mondayOf(d) { const x = new Date(d); x.setHours(12); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['Pixel 7'], acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('wt.data')));
  const go = async (hash) => { await page.goto(URL + hash); await page.waitForTimeout(250); };

  const mon = mondayOf(new Date());
  const MON = iso(mon), THU = iso(addDays(mon, 3)), NEXT_MON = iso(addDays(mon, 7));

  console.log('Onboarding');
  await go('');
  await page.click('[data-ob-save]');
  let s = await state();
  check(s.settings.onboarded && s.settings.startDate === MON, 'start date saved as this Monday');

  console.log('Round-by-round completion + persistence');
  await go('#/workout/' + MON);
  check((await page.locator('.superset').count()) === 3, 'Monday shows three superset cards');
  check((await page.locator('#ex-mon-A-1 .round-row').count()) === 2, 'week 1 shows 2 rounds per exercise');
  check(!(await state()).sessions[MON], 'nothing is saved before you interact (no auto-complete)');
  await page.locator('#ex-mon-A-1 [data-round="0"]').check();
  s = await state();
  check(s.sessions[MON].entries['mon-A-1'].rounds[0].done === true, 'ticking round 1 saves immediately');
  check(s.sessions[MON].entries['mon-A-1'].rounds[1].done === false, 'round 2 is not auto-completed');
  await page.fill('#reps-mon-A-1-0', '10');
  await page.locator('#reps-mon-A-1-0').blur();
  await page.fill('#reps-mon-A-1-1', '-3');
  await page.locator('#reps-mon-A-1-1').blur();
  check(await page.locator('#ex-mon-A-1 .field-error').first().isVisible(), 'negative reps show a validation error');
  await page.reload(); await page.waitForTimeout(300);
  check(await page.locator('#ex-mon-A-1 [data-round="0"]').isChecked(), 'round tick survives a reload');
  check((await page.inputValue('#reps-mon-A-1-0')) === '10', 'logged reps survive a reload');
  check((await state()).sessions[MON].entries['mon-A-1'].rounds[1].reps === null, 'invalid reps were not saved');

  console.log('Exercise checkbox + superset completion (split sessions)');
  await page.locator('#ex-mon-A-1 [data-ex-check]').check();
  await page.locator('#ex-mon-A-2 [data-ex-check]').check();
  check(await page.locator('#ss-head-mon-A .st-completed').isVisible(), 'superset A shows Done with a time');
  check((await page.textContent('#wo-summary')).includes('Supersets 1/3'), 'summary shows 1 of 3 supersets');
  s = await state();
  check(!!s.sessions[MON].ssDoneAt['mon-A'] && !s.sessions[MON].completedAt, 'superset A timestamped; workout still open for later');

  console.log('Logging details + previous-workout comparison');
  await page.click('#ex-mon-A-1 summary:has-text("Log details")');
  await page.fill('#w-mon-A-1', '5');
  await page.locator('#w-mon-A-1').blur();
  await page.selectOption('#d-mon-A-1', '6');
  await page.fill('#n-mon-A-1', 'Felt good');
  await page.locator('#n-mon-A-1').blur();
  s = await state();
  const e = s.sessions[MON].entries['mon-A-1'];
  check(e.weight === 5 && e.difficulty === 6 && e.notes === 'Felt good', 'weight, difficulty and notes saved');
  await go('#/workout/' + THU);
  await page.fill('#reps-thu-C-1-0', '12');
  await page.locator('#reps-thu-C-1-0').blur();
  await page.waitForTimeout(100);
  const cmp = await page.textContent('#ex-thu-C-1 [data-compare]');
  check(/Last time/.test(cmp) && /Improved/.test(cmp), 'Thursday curls compare against Monday and show improvement');

  console.log('Skip / modify');
  await page.click('[data-skip]');
  await page.fill('#reason', 'Busy day');
  await page.click('.modal [data-ok]');
  check((await state()).sessions[THU].status === 'skipped', 'workout marked as skipped');
  check((await state()).sessions[MON].entries['mon-A-1'].rounds[0].done, 'skipping one day does not reset other records');
  await page.click('[data-unskip]');
  check((await state()).sessions[THU].status === null, 'skip can be undone');

  console.log('Pain & fatigue check-in');
  await go('#/workout/' + MON);
  if (!(await page.locator('[data-checkin]').isVisible())) await page.click('#checkin-card summary');
  await page.check('input[name=jp][value=yes]');
  await page.click('[data-checkin] button[type=submit]');
  check(await page.locator('#ci-area + .field-error, .field-error:has-text("Say where")').first().isVisible(), 'joint pain requires a location');
  await page.fill('#ci-area', 'left elbow');
  await page.click('[data-checkin] button[type=submit]');
  await page.waitForTimeout(150);
  check(await page.locator('#checkin-card .callout.danger').isVisible(), 'joint pain warning is shown');

  console.log('Rest timer');
  await page.click('#timer-btn');
  await page.click('[data-preset="60"]');
  await page.click('[data-startpause]');
  await page.waitForTimeout(1300);
  const t1 = await page.textContent('[data-time]');
  check(t1 === '0:59' || t1 === '0:58', 'timer counts down from 60 (' + t1 + ')');
  await page.click('[data-startpause]');
  await page.waitForTimeout(1100);
  check((await page.textContent('[data-time]')) === t1, 'pause holds the time');
  await page.click('[data-reset]');
  check((await page.textContent('[data-time]')) === '1:00', 'reset returns to 1:00');
  await page.fill('#timer-custom', 'abc');
  await page.click('[data-custom] button');
  check(await page.locator('[data-custom] .field-error').isVisible(), 'invalid custom time rejected');
  await page.fill('#timer-custom', '0:05');
  await page.click('[data-custom] button');
  check((await page.textContent('[data-time]')) === '0:05', 'custom 0:05 accepted');
  await page.click('[data-startpause]');
  await page.waitForTimeout(5600);
  check((await page.textContent('[data-time]')) === '0:00', 'timer finishes at 0:00');
  check(await page.locator('.toast:has-text("Rest over")').count() > 0, 'finish notification shown');
  await page.click('.sheet [data-close]');

  console.log('Weekly navigation + week configuration');
  await go('#/plan');
  check((await page.locator('.day-card').count()) === 7, 'plan shows 7 day cards');
  await page.click('a[aria-label="Next week"]');
  await page.waitForTimeout(200);
  check((await page.textContent('.week-nav b')).includes('Week 2'), 'next week arrow goes to week 2');
  await page.click('[data-edit-week="2"]');
  await page.fill('#wk-rounds', '0');
  await page.click('[data-week-form] button[type=submit]');
  check(await page.locator('#wk-rounds.invalid').isVisible(), 'rounds = 0 rejected');
  await page.fill('#wk-rounds', '3');
  await page.click('[data-week-form] button[type=submit]');
  await page.waitForTimeout(200);
  await go('#/workout/' + NEXT_MON);
  check((await page.locator('#ex-mon-A-1 .round-row').count()) === 3, 'week 2 workout uses the edited 3 rounds');
  await go('#/plan/week/2');
  await page.click('[data-add-week]');
  await page.waitForTimeout(300);
  await page.keyboard.press('Escape');
  check(!!(await state()).weeks['3'], 'week 3 can be added for future configuration');
  await page.click('a[aria-label="Previous week"]');
  await page.waitForTimeout(200);
  check((await page.textContent('.week-nav b')).includes('Week 2'), 'previous week arrow works');

  console.log('Schedule editor');
  await go('#/plan/edit/mon');
  await page.fill('#it-0-0-t', '8-10');
  await page.fill('#it-0-0-rest', '20');
  await page.click('.sticky-actions button[type=submit]');
  await page.waitForTimeout(200);
  s = await state();
  check(s.schedule.mon.supersets[0].items[0].target === '8–10' && s.schedule.mon.supersets[0].items[0].rest === 20, 'edited target and rest saved');
  check(s.sessions[MON].entries['mon-A-1'].rounds[0].reps === 10, 'editing the plan keeps logged history');

  console.log('Body measurements');
  await go('#/progress/body');
  await page.fill('#m-armL', '500');
  await page.click('[data-measure] button[type=submit]');
  check(await page.locator('#m-armL.invalid').isVisible(), 'unrealistic arm size rejected');
  await page.fill('#m-armL', '33.5');
  await page.fill('#m-bodyWeight', '72');
  await page.click('[data-measure] button[type=submit]');
  await page.waitForTimeout(300);
  check((await state()).measurements.length === 1, 'measurement saved');
  check(await page.locator('#chart-bw svg').count() === 1, 'body-weight chart drawn from the entry');

  console.log('JSON export / reset / import');
  await go('#/settings');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-export]')]);
  const file = path.join(os.tmpdir(), 'wt-backup-test.json');
  await dl.saveAs(file);
  const backup = JSON.parse(fs.readFileSync(file, 'utf8'));
  check(backup.app === 'home-workout-tracker' && backup.data.sessions[MON], 'export contains workouts');
  await page.click('[data-reset-all]');
  check(await page.locator('.modal [data-ok]').isDisabled(), 'erase needs the confirmation word');
  await page.fill('#confirm-text', 'RESET');
  await page.click('.modal [data-ok]');
  await page.waitForTimeout(300);
  check(Object.keys((await state()).sessions).length === 0, 'erase removed data');
  if (await page.locator('[data-ob-save]').isVisible()) await page.click('[data-ob-save]');
  await go('#/settings');
  const bad = path.join(os.tmpdir(), 'wt-bad.json');
  fs.writeFileSync(bad, '{"hello": 1}');
  await page.setInputFiles('[data-import]', bad);
  await page.waitForTimeout(200);
  check(await page.locator('.toast:has-text("Import failed")').count() > 0, 'invalid backup rejected');
  await page.setInputFiles('[data-import]', file);
  await page.waitForTimeout(200);
  await page.click('.modal [data-ok]');
  await page.waitForTimeout(300);
  s = await state();
  check(s.sessions[MON] && s.sessions[MON].entries['mon-A-1'].rounds[0].reps === 10 && s.measurements.length === 1, 'import restored workouts and measurements');
  await page.reload(); await page.waitForTimeout(300);
  check(!!(await state()).sessions[MON], 'restored data survives reload');

  console.log('Other screens');
  for (const r of ['#/dashboard', '#/today', '#/workout/' + MON, '#/plan', '#/plan/edit/tue', '#/progress', '#/progress/strength', '#/progress/body', '#/progress/punching', '#/library', '#/library/nordic-curl', '#/flexibility', '#/settings']) {
    await go(r);
    check((await page.locator('#main .page').count()) === 1, 'renders ' + r);
    const overflow = await page.evaluate((w) => Math.max(document.documentElement.scrollWidth, window.innerWidth) - w, page.viewportSize().width);
    check(overflow <= 0, 'no sideways scrolling on ' + r + (overflow > 0 ? ' (' + overflow + 'px too wide)' : ''));
  }

  check(errors.length === 0, 'no JavaScript errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  console.log('\n' + passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
