/* Default weekly programme and the two-week re-entry phase.
   Everything here is copied into LocalStorage on first run and is editable in the app. */
(function () {
  'use strict';
  const WT = (window.WT = window.WT || {});

  // item(day, ss, idx, exId, target, unit, options)
  function item(day, ss, idx, exId, target, unit, o = {}) {
    return {
      id: day + '-' + ss + '-' + idx,
      exId, target, unit,
      perSide: !!o.perSide,
      sideLabel: o.sideLabel || 'side',
      rounds: o.rounds === undefined ? null : o.rounds, // null = use the week's rounds
      rest: o.rest === undefined ? 60 : o.rest,       // seconds of rest after this exercise
      note: o.note || ''
    };
  }
  const superset = (day, label, name, items) => ({ id: day + '-' + label, label, name, items });

  WT.UNITS = {
    reps: { short: 'reps', label: 'Reps' },
    sec: { short: 's', label: 'Seconds' },
    min: { short: 'min', label: 'Minutes' },
    steps: { short: 'steps', label: 'Steps' },
    punches: { short: 'punches', label: 'Punches' }
  };

  WT.DEFAULT_SCHEDULE = {
    mon: {
      title: 'Arms + Shoulders', focus: 'Biceps, triceps and shoulder width', type: 'strength', cooldownNote: '',
      supersets: [
        superset('mon', 'A', 'Biceps + Triceps', [
          item('mon', 'A', 1, 'backpack-curl', '10–12', 'reps', { rest: 15 }),
          item('mon', 'A', 2, 'diamond-pushup', '5–8', 'reps', { rest: 90, note: 'Use an incline variation (hands on the chair) if necessary.' })
        ]),
        superset('mon', 'B', 'Shoulders', [
          item('mon', 'B', 1, 'pike-pushup', '5–8', 'reps', { rest: 15 }),
          item('mon', 'B', 2, 'lateral-raise', '12–15', 'reps', { rest: 90 })
        ]),
        superset('mon', 'C', 'Arms', [
          item('mon', 'C', 1, 'hammer-curl', '10', 'reps', { rest: 15 }),
          item('mon', 'C', 2, 'triceps-kickback', '10–12', 'reps', { rest: 90, perSide: true, sideLabel: 'arm' })
        ])
      ]
    },
    tue: {
      title: 'Legs + Flexibility', focus: 'Strong, athletic legs and hamstring health', type: 'strength',
      cooldownNote: 'Finish with hamstring, quadriceps and hip-flexor stretches (about 30 seconds per side each).',
      supersets: [
        superset('tue', 'A', 'Squat + Glutes', [
          item('tue', 'A', 1, 'backpack-squat', '10–12', 'reps', { rest: 15 }),
          item('tue', 'A', 2, 'glute-bridge', '12–15', 'reps', { rest: 90 })
        ]),
        superset('tue', 'B', 'Hinge + Hamstrings', [
          item('tue', 'B', 1, 'backpack-rdl', '10–12', 'reps', { rest: 30 }),
          item('tue', 'B', 2, 'nordic-curl', '3–5', 'reps', { rest: 120, note: 'Assisted only, with a genuinely secure anchor. Read the safety warning first.' })
        ]),
        superset('tue', 'C', 'Calves + Balance', [
          item('tue', 'C', 1, 'calf-raise', '15', 'reps', { rest: 15 }),
          item('tue', 'C', 2, 'single-leg-balance', '20', 'sec', { rest: 60, perSide: true, sideLabel: 'leg' })
        ])
      ]
    },
    wed: {
      title: 'Abs + Forearms', focus: 'Defined abs, obliques, bigger forearms and grip', type: 'strength', cooldownNote: '',
      supersets: [
        superset('wed', 'A', 'Lower abs', [
          item('wed', 'A', 1, 'reverse-crunch', '12', 'reps', { rest: 15 }),
          item('wed', 'A', 2, 'hanging-knee-raise', '5–8', 'reps', { rest: 90 })
        ]),
        superset('wed', 'B', 'Obliques', [
          item('wed', 'B', 1, 'russian-twist', '12', 'reps', { rest: 15, perSide: true }),
          item('wed', 'B', 2, 'windshield-wiper', '8', 'reps', { rest: 90, perSide: true })
        ]),
        superset('wed', 'C', 'Forearms', [
          item('wed', 'C', 1, 'wrist-curl', '12–15', 'reps', { rest: 15 }),
          item('wed', 'C', 2, 'reverse-wrist-curl', '10–12', 'reps', { rest: 60 })
        ])
      ]
    },
    thu: {
      title: 'Back + Biceps', focus: 'Strong back, pull-up strength and biceps', type: 'strength', cooldownNote: '',
      supersets: [
        superset('thu', 'A', 'Vertical + horizontal pull', [
          item('thu', 'A', 1, 'assisted-pullup', '3–5', 'reps', { rest: 30 }),
          item('thu', 'A', 2, 'bent-over-row', '10–12', 'reps', { rest: 90 })
        ]),
        superset('thu', 'B', 'Chin-ups + Rear delts', [
          item('thu', 'B', 1, 'assisted-chinup', '3–5', 'reps', { rest: 30 }),
          item('thu', 'B', 2, 'reverse-fly', '10–12', 'reps', { rest: 90 })
        ]),
        superset('thu', 'C', 'Biceps', [
          item('thu', 'C', 1, 'backpack-curl', '10–12', 'reps', { rest: 15 }),
          item('thu', 'C', 2, 'hammer-curl', '10', 'reps', { rest: 60 })
        ])
      ]
    },
    fri: {
      title: 'Shoulders + Triceps + Abs', focus: 'Shoulder width, triceps and core control', type: 'strength', cooldownNote: '',
      supersets: [
        superset('fri', 'A', 'Shoulders', [
          item('fri', 'A', 1, 'pike-pushup', '5–8', 'reps', { rest: 15 }),
          item('fri', 'A', 2, 'lateral-raise', '12–15', 'reps', { rest: 90 })
        ]),
        superset('fri', 'B', 'Triceps', [
          item('fri', 'B', 1, 'triceps-kickback', '10–12', 'reps', { rest: 15, perSide: true, sideLabel: 'arm' }),
          item('fri', 'B', 2, 'close-grip-wall-pushup', '10–12', 'reps', { rest: 90 })
        ]),
        superset('fri', 'C', 'Core', [
          item('fri', 'C', 1, 'dead-bug', '10', 'reps', { rest: 15, perSide: true }),
          item('fri', 'C', 2, 'reverse-crunch', '12', 'reps', { rest: 60 })
        ])
      ]
    },
    sat: {
      title: 'Punching Speed + Conditioning', focus: 'Balance, relaxed shoulders, coordination, fast retraction', type: 'conditioning',
      cooldownNote: 'Technique session: no weighted punches and no hard impacts.',
      supersets: [
        superset('sat', 'A', 'Punch technique', [
          item('sat', 'A', 1, 'shadowboxing', '20', 'punches', { rest: 30, note: 'Controlled straight punches. Relaxed shoulders, balanced stance.' }),
          item('sat', 'A', 2, 'hand-retraction', '10', 'reps', { rest: 60, perSide: true, sideLabel: 'arm' })
        ]),
        superset('sat', 'B', 'Conditioning', [
          item('sat', 'B', 1, 'high-knee-march', '30', 'steps', { rest: 15 }),
          item('sat', 'B', 2, 'bodyweight-squat', '10', 'reps', { rest: 60 })
        ]),
        superset('sat', 'C', 'Coordination', [
          item('sat', 'C', 1, 'bird-dog', '10', 'reps', { rest: 15, perSide: true }),
          item('sat', 'C', 2, 'cross-body-knee-drive', '10', 'reps', { rest: 60, perSide: true })
        ])
      ]
    },
    sun: {
      title: 'Recovery', focus: 'Mobility, flexibility and easy movement', type: 'recovery',
      cooldownNote: 'Keep everything gentle. Stretch to mild tension, never pain.',
      supersets: [
        superset('sun', 'R', 'Recovery flow', [
          item('sun', 'R', 1, 'hip-flexor-stretch', '30', 'sec', { rounds: 1, rest: 0, perSide: true }),
          item('sun', 'R', 2, 'hamstring-stretch', '30', 'sec', { rounds: 1, rest: 0, perSide: true }),
          item('sun', 'R', 3, 'shoulder-mobility', '10', 'reps', { rounds: 1, rest: 0 }),
          item('sun', 'R', 4, 'cat-cow', '10', 'reps', { rounds: 1, rest: 0 }),
          item('sun', 'R', 5, 'gentle-walk', '10–20', 'min', { rounds: 1, rest: 0 })
        ])
      ]
    }
  };

  /* Rep guidance options for a training week */
  WT.REP_GUIDES = {
    low: 'Lower end of each rep range',
    build: 'Gradually increase reps within the range',
    high: 'Upper end of each rep range',
    full: 'Full rep range'
  };

  WT.DEFAULT_WEEKS = {
    1: {
      rounds: 2, repGuide: 'low', rir: '3–4',
      load: 'Light backpack resistance.',
      notes: 'Re-entry week after a long break. Lower end of each rep range. No training to failure.'
    },
    2: {
      rounds: 2, repGuide: 'build', rir: '2–3',
      load: 'Increase resistance only when technique is good.',
      notes: 'Gradually increase repetitions. Still no failure training.'
    }
  };
})();
