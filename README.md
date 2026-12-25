# Home Workout & Progress Tracker

A personal workout tracker for a home programme that uses only a pull-up bar, a backpack loaded with books, water bottles, a sturdy chair, the floor and your bodyweight.

It is a plain HTML, CSS and JavaScript app. There is no backend, no account and no paid API. Your data stays in your browser's LocalStorage on your own device. You can install it on your phone's home screen, and it works offline after the first visit.

## Run it

### On a computer

Open `index.html` in a browser (double-click it). Everything works, apart from offline caching and "Install app", which browsers only allow over `http(s)`.

For the full experience, serve the folder:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

### On your phone

The app has to be served over HTTPS for a phone to install it. The simplest free option is GitHub Pages (Settings → Pages in this repository), which serves it at `https://<user>.github.io/<repo>/`. Any static host works (Netlify, Cloudflare Pages, and so on), since the app is only static files.

Then open that address on your phone:

- **iPhone (Safari):** Share button → **Add to Home Screen**.
- **Android (Chrome):** ⋮ menu → scroll to **Install and create shortcut** (older versions: **Install app** or **Add to Home screen**), then choose **Install**.

It then opens full-screen like a normal app and works without a connection. **Data is stored per device and per browser.** To move it to another phone, use **Settings → Export JSON backup**, then **Import JSON backup** on the other device.

When a new version is published, the app shows a "new version is ready" banner. Tap **Update** to load it. Your data is not touched.

## Features

| Area | What it does |
|---|---|
| **Dashboard** | Today's workout and its progress ring, current programme week, completed supersets and exercises, weekly completion %, current and best streak, total workouts, next workout, and safety reminders. |
| **Today's Workout** | Superset cards with each exercise's description, target, rounds, rest and technique cues. Tick individual rounds (with reps), whole exercises or whole supersets. Every tick is saved immediately, so you can split a session across the day. Browse any date with the arrows or the date picker. |
| **Logging** | Per exercise: target, actual reps per round, sets completed, backpack/bottle load, difficulty 1–10 and notes. Shows how this compares with the previous time you did the exercise. Rounds can be added or removed. |
| **Rest timer** | 60 / 90 / 120 s presets or a custom time (for example `45` or `2:30`), with start, pause and reset. It keeps accurate time while the phone is locked, then beeps and vibrates (if enabled). A rest button on each exercise starts its own rest time. |
| **Safety** | Warm-up and cool-down checklists, a pain and fatigue check-in (joint pain asks where, and warns you not to train through it), skip a workout or mark it as modified with a reason. Week 1–2 guidance keeps 2–4 reps in reserve, so there's no training to failure. A missed day never resets your programme week. The Nordic curl carries a secure-anchor warning, and shadowboxing carries a no-weights, no-impact warning. |
| **Weekly Plan** | Week navigation, each day's status, and per-week settings (rounds, rep-range guidance, reps in reserve, load guidance, notes). Weeks 1–2 are preconfigured, and later weeks can be added and edited. Each day's schedule is fully editable: supersets, exercises, target, unit, rounds, rest and per-side. |
| **Progress** | Charts: weekly completion, any exercise's reps and load over time, pull-ups and chin-ups, push-ups, backpack resistance, arm and forearm measurements, body weight, and punching volume. Every chart has a table view. Charts only show what you logged: nothing is invented. |
| **Punching tracker** | Shadowboxing sessions: minutes, punches (if you counted), technique focus, coordination drills and observations. It does not claim to measure punching speed. |
| **Flexibility** | Stretch log for hamstrings, hip flexors, quads, calves, shoulders, chest and upper back. Shows 7-day time, 28-day consistency, a 4-week heat grid, minutes per area and milestones. |
| **Exercise Library** | About 40 exercises with muscles, equipment, instructions, cues, common mistakes, easier and harder variations, and safety notes. The media slot is a placeholder until you add your own verified link: no fake links. You can add custom exercises. |
| **Settings** | Programme start date, kg/lb and cm/in, timer sound, vibration and auto-start, accent colour, install help, export/share/import JSON backup, restore a safety copy, reset the plan, and erase all data (you have to type `RESET`). |

## Data storage

Everything is saved in your browser's **LocalStorage** under these keys:

| Key | Contents |
|---|---|
| `wt.data` | The whole app state: settings, weekly schedule, week configs, exercise library edits, workout sessions (by date), measurements, stretch logs, punching sessions and flexibility milestones. |
| `wt.timer` | The running rest timer, so it survives a reload. |
| `wt.backup.preimport` | Automatic copy taken just before an import. |
| `wt.backup.prereset` | Automatic copy taken just before "Erase all data". |

How the data is kept safe:

- Every change is written straight away. Other open tabs pick up the change.
- Each workout keeps a snapshot of the plan it was done with, so editing the plan later never rewrites past records. A banner offers to update a workout you've already started if the plan changes.
- Starting a new week or changing the start date only renumbers the weeks. Logged workouts keep their records.
- Data is stored in metric units. kg/lb and cm/in are a display choice only.
- Imports are validated (they must be a backup from this app) and you confirm them before anything is replaced. A safety copy is kept.
- Clearing your browser's site data deletes LocalStorage. **Export a backup regularly** (Settings → Export JSON backup).

The backup file is JSON: `{ "app": "home-workout-tracker", "schema": 1, "exportedAt": "…", "data": { … } }`.

## Project structure

```
index.html              App shell: navigation, top bar, script includes
manifest.webmanifest    PWA manifest (name, icons, colours)
sw.js                   Service worker: offline cache (no user data in it)
css/styles.css          Dark theme, layout, components
icons/                  App icons (SVG sources + PNG renders)
js/
  core/utils.js         DOM, date, number, validation and unit helpers
  core/store.js         LocalStorage persistence, import/export, backups
  core/model.js         Programme weeks, sessions, stats, streaks, progress series
  data/exercises.js     Default exercise library + flexibility areas
  data/program.js       Default weekly schedule + week 1–2 progression
  ui/components.js      Icons, toasts, modals, confirm dialogs, rings, bars
  ui/charts.js          Small SVG line/bar charts with tooltips and table view
  ui/timer.js           Rest timer
  views/*.js            One file per screen
  app.js                Hash router, navigation, onboarding, service worker
tests/e2e.js            Optional automated smoke test (Playwright)
TESTING.md              Manual testing checklist
```

The scripts are classic (non-module) scripts that share one `window.WT` namespace, which is why `index.html` also works when opened straight from disk.

## Customising

- **Programme:** in the app, Weekly Plan → **Edit Monday** (or any day). To change the built-in defaults, edit `js/data/program.js`.
- **Future weeks:** Weekly Plan → **Add week**, then **Edit** (or **Configure week N**). A week without its own settings uses the settings of the most recent configured week.
- **Exercises:** Library → **Add exercise**, or edit `js/data/exercises.js`.
- **Releasing changes to installed phones:** bump `CACHE` in `sw.js` so the "Update" banner appears.

## Automated test (optional)

```bash
python3 -m http.server 8765
```

```bash
node tests/e2e.js
```

This needs Playwright with Chromium. It runs on a Pixel 7 profile and covers onboarding, round, superset and exercise completion, persistence across reloads, logging and comparison, skip/undo, the check-in, the rest timer, week navigation and week settings, the schedule editor, measurements, export → erase → import, and a no-sideways-scroll check on every screen.

## Safety note

This app helps you follow and record a programme. It is not medical advice. Stop any exercise that causes joint pain, and get professional advice if pain persists.
