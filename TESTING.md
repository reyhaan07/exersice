# Manual testing checklist

Run through this on a phone (or a desktop browser with a narrow window) after any change. Tick each item.

## First run
- [ ] Opening the app for the first time shows the welcome dialog. "Start this week" sets week 1 to this Monday, and the Dashboard shows **Week 1**.
- [ ] Choosing lb / inches in the dialog changes the units shown on the Log and Body screens.

## Today's workout
- [ ] Ticking **Round 1** of an exercise saves it at once: reload the page and it is still ticked, with its time.
- [ ] Entering reps for a round and reloading keeps the number. Letters and negative numbers are rejected with a message.
- [ ] Ticking the exercise checkbox ticks all of its rounds. Unticking it clears them.
- [ ] Finishing both exercises of a superset marks the superset done and updates "Supersets x/y" on the Dashboard.
- [ ] Ticking one superset in the morning and another later (after closing the app) gives the correct combined progress: split sessions work.
- [ ] **Log details** saves actual reps, sets, load, difficulty (1–10 only) and notes. A second session of the same exercise shows "vs last time".
- [ ] **Add round** and **Remove extra round** work. A planned round can't be removed.
- [ ] Check-in: choosing joint pain asks where it hurts and shows the "don't train through it" warning.
- [ ] **Skip** (with a reason) and **Undo** work. The day shows as Skipped on the Weekly Plan.
- [ ] Sunday shows the recovery session, with no backpack or reps-in-reserve guidance.
- [ ] No exercise is ever ticked automatically.

## Rest timer
- [ ] The 60 / 90 / 120 presets and a custom time (`45`, `2:30`) start the countdown. Invalid input (`0`, `abc`, over 60 min) shows an error.
- [ ] Pause, resume and reset work. The top-bar button shows the time left.
- [ ] Lock the phone for 30 s during a countdown: the time is still correct when you unlock.
- [ ] At zero it beeps and vibrates (if those are on in Settings) and shows a toast.
- [ ] The **Rest** chip on an exercise starts its own rest time.

## Weekly plan
- [ ] The ‹ › arrows move between weeks, and "Back to this week" returns to the current week.
- [ ] **Edit** a week: change rounds to 3, and the next workout in that week shows 3 rounds.
- [ ] **Add week**, then configure it. Earlier weeks are unchanged.
- [ ] **Edit Monday**: change a target, move an exercise, add or delete a superset, then save. Empty or invalid fields are highlighted, and Cancel discards the changes.
- [ ] A workout already started before the edit keeps its old plan and offers **Update this workout**.

## Progress, flexibility and library
- [ ] Progress → Body: save a body weight. The chart appears after two entries, and the table view toggle works.
- [ ] Progress → Strength: pick an exercise you have logged. Its chart and table match what you entered.
- [ ] Progress → Punching: log a session. The screen never claims to measure punching speed.
- [ ] Flexibility: log a 30 s hamstring stretch. The card, heat grid and 7-day total update.
- [ ] Library: search, filter, and open an exercise. **Edit** with a non-https link is rejected. Add a custom exercise, then delete it.
- [ ] Charts with no data show an empty state, not made-up numbers.

## Data
- [ ] Settings → **Export JSON backup** downloads a `.json` file.
- [ ] **Erase all data** needs `RESET` typed. Afterwards the app is empty and shows the welcome dialog again.
- [ ] **Import JSON backup** with that file asks for confirmation, then restores every workout and log.
- [ ] Importing a random JSON or text file is refused with a clear message, and nothing changes.
- [ ] **Safety copies → Restore** brings back the data from before the last import or reset.
- [ ] Changing the start date renumbers the weeks but keeps every logged workout.

## Phone / PWA (served over https)
- [ ] Add to Home Screen. The app opens full-screen with its icon.
- [ ] Turn on airplane mode and open the app. Every screen still works, and new ticks are saved.
- [ ] No screen scrolls sideways, and the bottom nav never hides a button you need.
