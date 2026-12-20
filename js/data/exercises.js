/* Default exercise library. Equipment is limited to: pull-up bar, backpack loaded
   with books, water bottles, sturdy chair, floor space and bodyweight.
   mediaUrl is intentionally empty: add your own verified demo link in the app. */
(function () {
  'use strict';
  const WT = (window.WT = window.WT || {});

  // ex(id, name, category, fields)
  const ex = (id, name, category, f) => Object.assign({
    id, name, category,
    description: '', primary: [], secondary: [], equipment: [],
    instructions: [], technique: [], mistakes: [],
    easier: '', harder: '', safety: '',
    loadable: false, flexArea: '', mediaUrl: '', custom: false
  }, f);

  WT.DEFAULT_EXERCISES = [
    /* ---------------- Arms ---------------- */
    ex('backpack-curl', 'Backpack biceps curls', 'Arms', {
      description: 'Curl a loaded backpack to build the biceps.',
      primary: ['Biceps'], secondary: ['Brachialis', 'Forearm flexors'],
      equipment: ['Backpack loaded with books'], loadable: true,
      instructions: [
        'Stand tall, feet hip-width apart, holding the backpack by its top handle (or both shoulder straps), palms facing up, arms straight.',
        'Keep your elbows pinned to your sides and curl the bag up towards your chest.',
        'Squeeze the biceps at the top for a moment.',
        'Lower slowly over 2–3 seconds to full arm extension.'
      ],
      technique: ['Elbows stay still at your sides', 'Lower slowly (2–3 s)', 'No swinging or leaning back', 'Breathe out as you curl up'],
      mistakes: ['Swinging the torso to lift the bag', 'Elbows drifting forwards', 'Rushing the lowering phase', 'Using a bag too heavy for clean reps'],
      easier: 'Lighter backpack, or curl one water bottle in each hand.',
      harder: 'Add books, or slow the lowering phase to 3–4 seconds.'
    }),
    ex('hammer-curl', 'Backpack hammer curls', 'Arms', {
      description: 'Neutral-grip (thumbs-up) curl for arm thickness, forearms and grip.',
      primary: ['Brachialis', 'Brachioradialis'], secondary: ['Biceps', 'Grip'],
      equipment: ['Backpack loaded with books'], loadable: true,
      instructions: [
        'Hold one shoulder strap in each hand with palms facing each other (thumbs up). Alternatively hold one strap and work one arm at a time.',
        'Keep your elbows at your sides and curl the bag up, keeping your palms facing in.',
        'Squeeze at the top.',
        'Lower slowly to full extension.'
      ],
      technique: ['Thumbs up throughout', 'Elbows pinned to your sides', 'Squeeze the straps hard for grip', '2–3 s lowering'],
      mistakes: ['Rotating the wrists', 'Swinging the bag', 'Cutting the range short'],
      easier: 'Lighter backpack, or water bottles.',
      harder: 'More books, or pause for 1 second half-way up.'
    }),
    ex('diamond-pushup', 'Diamond push-ups', 'Arms', {
      description: 'Close-hand push-up that emphasises the triceps. Use an incline if needed.',
      primary: ['Triceps'], secondary: ['Chest', 'Front deltoids', 'Core'],
      equipment: ['Floor space', 'Sturdy chair (incline option)'],
      instructions: [
        'Place your hands under your chest with thumbs and index fingers forming a diamond.',
        'Step back into a straight-body plank, or put your hands on the chair seat for the easier incline version.',
        'Lower your chest towards your hands, keeping elbows close to your body.',
        'Press back up to straight arms without letting your hips sag.'
      ],
      technique: ['Body in one straight line', 'Elbows track back, not flared', 'Brace abs and squeeze glutes', 'Stop with reps in reserve — no failure'],
      mistakes: ['Hips sagging or piking up', 'Elbows flaring wide', 'Half reps', 'Pushing through wrist pain'],
      easier: 'Incline diamond push-ups with hands on a sturdy chair or wall, or from the knees.',
      harder: 'Slow 3-second lowering, or feet raised on the chair.',
      safety: 'Stop if you feel wrist or elbow pain and switch to the incline version or a slightly wider hand position.'
    }),
    ex('triceps-kickback', 'Backpack triceps kickbacks', 'Arms', {
      description: 'Straighten the arm backwards against resistance to isolate the triceps.',
      primary: ['Triceps'], secondary: ['Rear deltoids'],
      equipment: ['Backpack loaded with books', 'Sturdy chair'], loadable: true,
      instructions: [
        'Put one hand and the same-side knee on the chair seat, back flat.',
        'Hold the backpack by its top handle in the other hand, upper arm parallel to the floor and elbow bent at 90°.',
        'Straighten the elbow, pushing the bag back until your arm is straight. Squeeze.',
        'Return slowly. Complete all reps, then switch arms.'
      ],
      technique: ['Upper arm stays still and parallel to the floor', 'Squeeze the triceps at full extension', 'Flat back', 'Slow return'],
      mistakes: ['Swinging the upper arm', 'Rounding the back', 'Using momentum'],
      easier: 'Use a water bottle instead of the backpack.',
      harder: 'Heavier load, or hold the squeeze for 1–2 seconds.'
    }),
    ex('close-grip-wall-pushup', 'Close-grip wall push-ups', 'Arms', {
      description: 'Standing push-up against a wall with a narrow hand position for the triceps.',
      primary: ['Triceps'], secondary: ['Chest', 'Front deltoids'],
      equipment: ['Wall'],
      instructions: [
        'Stand an arm’s length from a wall, hands at chest height, shoulder-width or slightly narrower.',
        'Step back so your body leans in a straight line.',
        'Bend your elbows, keeping them close to your sides, until your nose nearly touches the wall.',
        'Press back to straight arms.'
      ],
      technique: ['Elbows brush your ribs', 'Straight line from head to heels', 'Controlled tempo', 'Squeeze the triceps at the top'],
      mistakes: ['Elbows flaring out', 'Hips sticking out', 'Standing too close (too easy)'],
      easier: 'Stand closer to the wall.',
      harder: 'Hands on the chair seat (lower incline) or move feet further back.'
    }),

    /* ---------------- Shoulders ---------------- */
    ex('pike-pushup', 'Pike push-ups', 'Shoulders', {
      description: 'Hips-high push-up that shifts the work onto your shoulders.',
      primary: ['Front deltoids', 'Side deltoids'], secondary: ['Triceps', 'Upper chest', 'Upper trapezius'],
      equipment: ['Floor space', 'Sturdy chair (optional)'],
      instructions: [
        'Start in a push-up position, then walk your feet in and lift your hips high into an upside-down V.',
        'Hands slightly wider than shoulders, head between your arms.',
        'Bend your elbows to lower the top of your head towards the floor just in front of your hands.',
        'Press back up until your arms are straight.'
      ],
      technique: ['Hips stay high throughout', 'Head travels slightly in front of the hands (a triangle)', 'Elbows about 45°, not flared', 'Controlled lowering'],
      mistakes: ['Hips dropping into a normal push-up', 'Lowering straight onto the crown of the head', 'Rushing', 'Going to failure'],
      easier: 'Hands on the chair seat (incline pike), or a smaller range.',
      harder: 'Feet raised on the chair (elevated pike push-up).',
      safety: 'Lower with control — never drop onto your head. Stop if you feel shoulder pinching.'
    }),
    ex('lateral-raise', 'Water-bottle lateral raises', 'Shoulders', {
      description: 'Raise water bottles out to the sides to build shoulder width.',
      primary: ['Side deltoids'], secondary: ['Upper trapezius', 'Supraspinatus'],
      equipment: ['Two water bottles'], loadable: true,
      instructions: [
        'Stand tall holding a filled water bottle in each hand at your sides.',
        'With a slight bend in your elbows, raise your arms out to the sides.',
        'Stop at shoulder height, leading with the elbows.',
        'Lower slowly over 2–3 seconds.'
      ],
      technique: ['Lead with the elbows, not the hands', 'Stop at shoulder height', 'Shoulders down, away from your ears', 'No swinging'],
      mistakes: ['Shrugging', 'Swinging the body', 'Lifting above shoulder height with pain', 'Bending the elbows too much'],
      easier: 'Smaller or half-filled bottles, or one arm at a time.',
      harder: 'Larger bottles, slower tempo, or a 1-second pause at the top.'
    }),
    ex('reverse-fly', 'Backpack reverse fly', 'Shoulders', {
      description: 'Bent-over raise for the rear shoulders and upper back — key for posture and punching balance.',
      primary: ['Rear deltoids'], secondary: ['Rhomboids', 'Middle trapezius'],
      equipment: ['Backpack loaded with books (or two water bottles)', 'Sturdy chair'], loadable: true,
      instructions: [
        'Hinge forwards with a flat back. For the single-arm version, rest your free hand on the chair seat.',
        'Hold the backpack by its top handle (or a water bottle in each hand), arm hanging with a slight bend in the elbow.',
        'Raise the arm out to the side until it is level with your torso, squeezing the shoulder blades together.',
        'Lower slowly. If working one arm at a time, complete all reps then switch.'
      ],
      technique: ['Flat back, neck neutral', 'Lead with the elbow', 'Squeeze the shoulder blades together', 'Slow lowering'],
      mistakes: ['Shrugging towards the ears', 'Swinging the load', 'Rounding the back'],
      easier: 'Use water bottles or a lighter bag.',
      harder: 'Heavier bag, or pause for 1 second at the top.'
    }),

    /* ---------------- Back ---------------- */
    ex('assisted-pullup', 'Assisted pull-ups', 'Back', {
      description: 'Pull-up with your feet on a chair to remove some bodyweight.',
      primary: ['Latissimus dorsi'], secondary: ['Biceps', 'Rear deltoids', 'Rhomboids', 'Grip', 'Core'],
      equipment: ['Pull-up bar', 'Sturdy chair'],
      instructions: [
        'Place the chair under or just behind the bar. Grip the bar overhand, slightly wider than shoulders.',
        'Put one or both feet on the chair and use your legs only as much as needed.',
        'Pull your chest towards the bar, driving your elbows down towards your ribs.',
        'Lower slowly (2–3 s) to straight arms.'
      ],
      technique: ['Set your shoulders down and back before pulling', 'Drive the elbows to your ribs', 'Use the least leg help that keeps good form', 'Full, controlled lowering'],
      mistakes: ['Kicking or jerking', 'Craning the neck over the bar', 'Half reps', 'Dropping quickly'],
      easier: 'More leg assistance, slow negatives (step up, lower over 3–5 s), or scapular pulls.',
      harder: 'Less foot assistance; eventually unassisted reps.',
      safety: 'Check the bar is securely fitted before every session and that the chair cannot slide.'
    }),
    ex('assisted-chinup', 'Assisted chin-ups', 'Back', {
      description: 'Underhand-grip assisted pull-up that works the lats and biceps together.',
      primary: ['Latissimus dorsi', 'Biceps'], secondary: ['Brachialis', 'Rear deltoids', 'Grip', 'Core'],
      equipment: ['Pull-up bar', 'Sturdy chair'],
      instructions: [
        'Grip the bar underhand (palms facing you), hands about shoulder-width apart.',
        'Put one or both feet on the chair to assist as needed.',
        'Pull until your chin clears the bar, keeping your chest up.',
        'Lower slowly to straight arms.'
      ],
      technique: ['Shoulders down before pulling', 'Chest towards the bar', 'Squeeze the biceps at the top', 'Slow, full lowering'],
      mistakes: ['Kipping', 'Reaching with the chin', 'Dropping quickly', 'Shrugging at the top'],
      easier: 'More leg assistance, or slow negatives.',
      harder: 'Less foot assistance; eventually unassisted reps.',
      safety: 'Check the bar is secure and the chair is stable. Step down — do not drop off the bar.'
    }),
    ex('bent-over-row', 'Backpack bent-over rows', 'Back', {
      description: 'Hinged row with a backpack for a thick, strong upper back.',
      primary: ['Latissimus dorsi', 'Rhomboids', 'Middle trapezius'], secondary: ['Rear deltoids', 'Biceps', 'Grip', 'Lower back'],
      equipment: ['Backpack loaded with books'], loadable: true,
      instructions: [
        'Hold the backpack by its straps or top handle and hinge forwards to about 45° with a flat back and soft knees.',
        'Let the bag hang at arm’s length.',
        'Row the bag towards your belly button, squeezing your shoulder blades together.',
        'Lower slowly.'
      ],
      technique: ['Flat back', 'Pull the elbows back, not up to your ears', 'Squeeze the shoulder blades', 'Torso stays still'],
      mistakes: ['Rounding the back', 'Jerking the bag', 'Standing up as you row'],
      easier: 'One-arm row with your free hand on the chair.',
      harder: 'Heavier bag, or pause for 1 second at the top.'
    }),

    /* ---------------- Legs ---------------- */
    ex('backpack-squat', 'Backpack squats', 'Legs', {
      description: 'Squat with a loaded backpack for strong, athletic legs.',
      primary: ['Quadriceps', 'Glutes'], secondary: ['Adductors', 'Core', 'Lower back'],
      equipment: ['Backpack loaded with books'], loadable: true,
      instructions: [
        'Wear the backpack on both shoulders with the straps tight, or hug it to your chest.',
        'Feet shoulder-width apart, toes turned slightly out.',
        'Sit your hips back and down, knees tracking over your toes, chest up.',
        'Go as deep as you can with a neutral back, then drive up through the whole foot.'
      ],
      technique: ['Knees follow the toes', 'Heels stay down', 'Chest up, neutral spine', 'Controlled descent, strong drive up'],
      mistakes: ['Knees caving inwards', 'Heels lifting', 'Rounding the lower back', 'Bouncing at the bottom'],
      easier: 'Bodyweight squats, or squat down to touch the chair seat.',
      harder: 'Heavier backpack, a 3-second descent, or a pause at the bottom.'
    }),
    ex('bodyweight-squat', 'Bodyweight squats', 'Legs', {
      description: 'Unloaded squat for leg conditioning and movement quality.',
      primary: ['Quadriceps', 'Glutes'], secondary: ['Adductors', 'Core'],
      equipment: ['Bodyweight'],
      instructions: [
        'Feet shoulder-width apart, arms forward for balance.',
        'Sit your hips back and down, knees tracking over toes.',
        'Lower until thighs are about parallel (or as deep as comfortable).',
        'Stand up tall.'
      ],
      technique: ['Heels down', 'Knees follow toes', 'Chest up', 'Smooth rhythm'],
      mistakes: ['Knees caving in', 'Rising onto toes', 'Rounding the back'],
      easier: 'Squat to the chair seat.',
      harder: 'Slower tempo or a pause at the bottom.'
    }),
    ex('glute-bridge', 'Glute bridges', 'Legs', {
      description: 'Hip extension lying on your back to strengthen the glutes.',
      primary: ['Glutes'], secondary: ['Hamstrings', 'Core'],
      equipment: ['Floor space', 'Backpack (optional, on hips)'], loadable: true,
      instructions: [
        'Lie on your back, knees bent, feet flat and hip-width apart near your glutes.',
        'Brace your abs and drive through your heels to lift your hips.',
        'Squeeze your glutes at the top so shoulders, hips and knees form a straight line.',
        'Lower slowly.'
      ],
      technique: ['Push through your heels', 'Squeeze the glutes for 1 s at the top', 'Ribs down — do not arch the lower back', 'Controlled lowering'],
      mistakes: ['Over-arching the lower back', 'Pushing through the toes', 'Rushing'],
      easier: 'Smaller range of motion.',
      harder: 'Backpack resting on your hips, or single-leg glute bridges.'
    }),
    ex('backpack-rdl', 'Backpack Romanian deadlifts', 'Legs', {
      description: 'Hip hinge with a backpack for hamstrings, glutes and a strong back.',
      primary: ['Hamstrings', 'Glutes'], secondary: ['Lower back (erectors)', 'Grip', 'Upper back'],
      equipment: ['Backpack loaded with books'], loadable: true,
      instructions: [
        'Stand holding the backpack by its straps in front of your thighs, feet hip-width, knees soft.',
        'Push your hips back, sliding the bag down close to your legs, keeping your back flat.',
        'Lower until you feel a strong hamstring stretch (often around mid-shin) without rounding.',
        'Drive your hips forwards to stand tall, squeezing your glutes.'
      ],
      technique: ['Hips move back, not down', 'Flat back, neck neutral', 'Bag stays close to the legs', 'Slight knee bend stays fixed'],
      mistakes: ['Rounding the back', 'Turning it into a squat', 'Bag drifting away from the body', 'Leaning back at the top'],
      easier: 'Bodyweight hinge with hands on hips, or a shorter range.',
      harder: 'Heavier bag, or single-leg Romanian deadlifts holding the chair.'
    }),
    ex('nordic-curl', 'Assisted Nordic hamstring curls', 'Legs', {
      description: 'Slow, assisted lowering that strengthens the hamstrings. Only with a genuinely secure anchor.',
      primary: ['Hamstrings'], secondary: ['Glutes', 'Calves', 'Core'],
      equipment: ['Genuinely secure ankle anchor (partner or heavy, tested furniture)', 'Folded towel or mat for the knees', 'Floor space'],
      instructions: [
        'Kneel on padding with your ankles held by a partner or hooked under a heavy, stable anchor you have tested.',
        'Keep a straight line from knees to head (hips extended), hands up in front of your chest.',
        'Lean forwards slowly from the knees, resisting with your hamstrings, only as far as you can control.',
        'Catch yourself with your hands (push-up style) and push back to the start — use your hands to assist the return.'
      ],
      technique: ['Hips stay extended — straight line from knees to head', 'Slow, controlled lowering (3–5 s)', 'Hands ready to catch you on every rep', 'Push back up with your hands — do not yank with the hamstrings'],
      mistakes: ['Using an anchor that can move', 'Bending at the hips', 'Dropping quickly', 'Going too far too soon'],
      easier: 'Lean only 20–30°, or substitute extra glute bridges or Romanian deadlifts.',
      harder: 'More range and slower lowering — only after several weeks of pain-free practice.',
      safety: 'SAFETY: Only do Nordic curls with a genuinely secure anchor — a partner firmly holding your ankles, or a heavy, stable piece of furniture you have tested will not lift or slide. Never hook your feet under a light chair, a door or anything that can move. Pad your knees and use your hands to assist and catch yourself on every rep. Stop immediately if you feel sharp pain, cramping or a pulling sensation in the hamstring or behind the knee. In weeks 1–2 lower only a short distance.'
    }),
    ex('calf-raise', 'Standing calf raises', 'Legs', {
      description: 'Rise onto the balls of your feet to build calves and ankle strength.',
      primary: ['Calves (gastrocnemius)'], secondary: ['Soleus', 'Ankle stabilisers'],
      equipment: ['Floor space or a step', 'Chair or wall for balance', 'Backpack (optional)'], loadable: true,
      instructions: [
        'Stand tall, feet hip-width apart, lightly holding a chair or wall for balance.',
        'Rise onto the balls of your feet as high as possible.',
        'Pause for 1 second at the top.',
        'Lower slowly until your heels touch the floor.'
      ],
      technique: ['Full height at the top', '1-second pause', 'Slow lowering', 'Weight over the big toe'],
      mistakes: ['Bouncing', 'Rolling onto the outside of the foot', 'Partial range'],
      easier: 'Smaller range of motion.',
      harder: 'Single-leg raises, wearing the backpack, or heels off the edge of a step.'
    }),
    ex('single-leg-balance', 'Supported single-leg balance', 'Legs', {
      description: 'Balance on one leg with light fingertip support for ankle stability and coordination.',
      primary: ['Ankle and foot stabilisers'], secondary: ['Glute medius', 'Core'],
      equipment: ['Chair or wall for support'],
      instructions: [
        'Stand beside a chair with your fingertips lightly on the backrest.',
        'Lift one foot off the floor.',
        'Hold for the target time with hips level and a soft standing knee.',
        'Switch legs.'
      ],
      technique: ['Fingertip support only', 'Hips level', 'Soft standing knee', 'Eyes on a fixed point'],
      mistakes: ['Gripping the chair hard', 'Hip dropping on one side', 'Locking the knee'],
      easier: 'Let the toes of the lifted foot lightly touch the floor.',
      harder: 'Remove hand support, or close your eyes with the chair right beside you.'
    }),

    /* ---------------- Core ---------------- */
    ex('reverse-crunch', 'Reverse crunches', 'Core', {
      description: 'Curl your hips towards your ribs to work the lower abs.',
      primary: ['Rectus abdominis (lower)'], secondary: ['Obliques', 'Hip flexors'],
      equipment: ['Floor space'],
      instructions: [
        'Lie on your back, hands by your sides, knees bent at 90° with thighs vertical.',
        'Brace your abs and curl your hips off the floor, bringing your knees towards your chest.',
        'Pause briefly.',
        'Lower your hips slowly without letting your back arch.'
      ],
      technique: ['Move with the abs, not momentum', 'Lower back stays down as you lower', 'Breathe out as you curl', 'Slow lowering'],
      mistakes: ['Swinging the legs', 'Pushing hard with the hands', 'Arching the lower back'],
      easier: 'Smaller range, tapping the feet to the floor between reps.',
      harder: 'Slower tempo, or straighter legs.'
    }),
    ex('hanging-knee-raise', 'Hanging knee raises', 'Core', {
      description: 'Hang from the bar and raise your knees — trains abs and grip together.',
      primary: ['Rectus abdominis (lower)', 'Hip flexors'], secondary: ['Obliques', 'Grip and forearms', 'Lats'],
      equipment: ['Pull-up bar'],
      instructions: [
        'Hang from the bar with an overhand grip and active shoulders (pulled slightly down).',
        'Brace your abs and raise your knees towards your chest.',
        'Curl your pelvis slightly at the top.',
        'Lower slowly without swinging.'
      ],
      technique: ['Active shoulders — not hanging loose', 'No swinging; pause at the bottom', 'Curl the pelvis up', 'Controlled lowering'],
      mistakes: ['Swinging or kipping', 'Only lifting the legs with the hip flexors', 'Dropping off the bar'],
      easier: 'Smaller knee raise, or lying knee tucks on the floor.',
      harder: 'Raise the knees higher, or straight-leg raises.',
      safety: 'Check the pull-up bar is secure before every session. Step down onto the chair — do not drop.'
    }),
    ex('russian-twist', 'Russian twists', 'Core', {
      description: 'Seated rotation to train the obliques.',
      primary: ['Obliques'], secondary: ['Rectus abdominis', 'Hip flexors'],
      equipment: ['Floor space', 'Water bottle (optional)'], loadable: true,
      instructions: [
        'Sit with knees bent, heels on the floor, and lean back slightly with a long spine.',
        'Hold your hands together (or a water bottle) in front of your chest.',
        'Rotate your torso to one side, then the other.',
        'Each side counts as one rep.'
      ],
      technique: ['Rotate from the ribs, not just the arms', 'Long spine', 'Heels down in the early weeks', 'Controlled pace'],
      mistakes: ['Rounding the back', 'Only moving the arms', 'Going too fast'],
      easier: 'Sit more upright with feet down.',
      harder: 'Hold a water bottle, or lift the feet.'
    }),
    ex('windshield-wiper', 'Bent-knee windshield wipers', 'Core', {
      description: 'Lying knee rotation for oblique strength and trunk control.',
      primary: ['Obliques'], secondary: ['Rectus abdominis', 'Hip mobility'],
      equipment: ['Floor space'],
      instructions: [
        'Lie on your back, arms out wide, knees bent and lifted to 90° (tabletop).',
        'Keeping both shoulders on the floor, slowly lower your knees to one side as far as you can control.',
        'Use your obliques to bring them back to the centre.',
        'Repeat to the other side.'
      ],
      technique: ['Shoulders stay on the floor', 'Knees together', 'Move slowly', 'Only go as far as you control'],
      mistakes: ['Shoulders lifting', 'Dropping the knees quickly', 'Pushing through lower-back pain'],
      easier: 'Feet on the floor (lying knee drops).',
      harder: 'Straighter legs.'
    }),
    ex('dead-bug', 'Dead bugs', 'Core', {
      description: 'Opposite arm and leg reach while bracing — builds deep core control.',
      primary: ['Transverse abdominis', 'Rectus abdominis'], secondary: ['Hip flexors', 'Obliques'],
      equipment: ['Floor space'],
      instructions: [
        'Lie on your back, arms pointing to the ceiling, knees bent at 90° over your hips.',
        'Gently press your lower back into the floor and brace.',
        'Slowly extend one arm overhead and the opposite leg towards the floor.',
        'Return and switch sides.'
      ],
      technique: ['Lower back stays in contact with the floor', 'Move slowly', 'Breathe out as you extend', 'Opposite arm and leg'],
      mistakes: ['Back arching off the floor', 'Moving too fast', 'Holding your breath'],
      easier: 'Move only the legs, or only tap the heel down.',
      harder: 'Slower tempo, or hold a water bottle in the hands.'
    }),
    ex('bird-dog', 'Bird dogs', 'Core', {
      description: 'Opposite arm and leg reach on all fours for back strength, balance and coordination.',
      primary: ['Lower back (erectors)', 'Glutes', 'Deep core'], secondary: ['Shoulders', 'Coordination'],
      equipment: ['Floor space'],
      instructions: [
        'Start on all fours, hands under shoulders, knees under hips.',
        'Brace your core and reach one arm forwards and the opposite leg back.',
        'Hold for 1–2 seconds with hips level.',
        'Return with control and switch sides.'
      ],
      technique: ['Hips stay level', 'Reach long, not high', 'Neck neutral', 'Slow and controlled'],
      mistakes: ['Arching the back', 'Rotating the hips', 'Rushing'],
      easier: 'Move only the arm or only the leg.',
      harder: 'Hold each rep for 3–5 seconds.'
    }),
    ex('cross-body-knee-drive', 'Standing cross-body knee drives', 'Core', {
      description: 'Drive the knee across the body while rotating — trains obliques and coordination.',
      primary: ['Obliques', 'Hip flexors'], secondary: ['Coordination', 'Balance'],
      equipment: ['Floor space'],
      instructions: [
        'Stand tall with your hands up by your head.',
        'Drive one knee up and across your body while rotating the opposite elbow towards it.',
        'Return to standing with control.',
        'Complete the reps on one side, then switch (or alternate).'
      ],
      technique: ['Stand tall between reps', 'Rotate through the trunk', 'Controlled, balanced landing', 'Breathe out on the drive'],
      mistakes: ['Hunching forwards', 'Losing balance', 'Moving too fast'],
      easier: 'Hold the chair with one hand for balance.',
      harder: 'Faster tempo while staying balanced.'
    }),

    /* ---------------- Forearms ---------------- */
    ex('wrist-curl', 'Backpack wrist curls', 'Forearms', {
      description: 'Curl the wrists to build the inner forearms and grip.',
      primary: ['Wrist flexors'], secondary: ['Grip'],
      equipment: ['Backpack loaded with books', 'Sturdy chair'], loadable: true,
      instructions: [
        'Sit on the chair with your forearms on your thighs, wrists just past the knees, palms facing up.',
        'Hold the backpack by its handle or straps.',
        'Let your wrists extend down slowly.',
        'Curl your wrists up as high as possible, squeeze, then lower slowly.'
      ],
      technique: ['Forearms stay on the thighs', 'Full range of motion', 'Slow lowering', 'Squeeze at the top'],
      mistakes: ['Lifting the forearms', 'Bouncing', 'Too much weight'],
      easier: 'Lighter bag, or water bottles.',
      harder: 'Heavier load, or pause at the top.'
    }),
    ex('reverse-wrist-curl', 'Backpack reverse wrist curls', 'Forearms', {
      description: 'Palms-down wrist curl for the outer forearms and elbow health.',
      primary: ['Wrist extensors'], secondary: ['Brachioradialis'],
      equipment: ['Backpack loaded with books', 'Sturdy chair'], loadable: true,
      instructions: [
        'Sit with forearms on your thighs, palms facing down, wrists just past the knees.',
        'Hold the backpack by its handle.',
        'Lift the back of your hands up as high as possible.',
        'Lower slowly.'
      ],
      technique: ['Forearms stay down', 'Slow and controlled', 'Use less load than wrist curls', 'Full range'],
      mistakes: ['Using momentum', 'Load too heavy', 'Lifting the forearms off the thighs'],
      easier: 'Lighter load (a water bottle).',
      harder: 'Slower lowering, or a slightly heavier bag.'
    }),

    /* ---------------- Conditioning & punching ---------------- */
    ex('shadowboxing', 'Relaxed shadowboxing (straight punches)', 'Conditioning', {
      description: 'Controlled straight punches in the air. Focus on balance, relaxed shoulders, controlled extension and fast retraction. No weights, no impacts.',
      primary: ['Shoulders', 'Core (rotation)'], secondary: ['Triceps', 'Calves', 'Coordination'],
      equipment: ['Floor space'],
      instructions: [
        'Stand in a fighting stance: feet shoulder-width, lead foot forwards, knees soft, hands guarding your chin.',
        'Throw a straight punch, turning the hips and shoulder, extending to about 90% — never snap the elbow into lockout.',
        'Bring the hand straight back to your guard along the same line.',
        'Alternate jab and cross, staying balanced after every punch.'
      ],
      technique: ['Relaxed shoulders — tension only at the end of the punch', 'Pivot the rear foot on the cross', 'Do not fully lock the elbow', 'Chin tucked, other hand guarding', 'Balanced stance after every punch'],
      mistakes: ['Snapping the elbow straight', 'Holding weights', 'Dropping the guard', 'Leaning over the front foot', 'Tense, raised shoulders'],
      easier: 'Slower pace, focusing only on form.',
      harder: 'Add a step (step-jab) or simple combinations — still no weights.',
      safety: 'Never punch holding weights (including water bottles), and do not hit hard objects. Avoid snapping the elbow into full lockout.'
    }),
    ex('hand-retraction', 'Fast hand retraction drill', 'Conditioning', {
      description: 'Extend a relaxed jab, then return the hand to your guard as fast as possible.',
      primary: ['Rear deltoids', 'Triceps'], secondary: ['Shoulder stabilisers', 'Coordination'],
      equipment: ['Floor space'],
      instructions: [
        'Fighting stance with your hands up.',
        'Extend a relaxed jab at moderate speed to about 90% of full reach.',
        'Retract the hand to your chin as quickly as possible along the same line.',
        'Reset and repeat. Complete the reps on one arm, then the other.'
      ],
      technique: ['Speed on the return, not the punch', 'Stay relaxed', 'Same line out and back', 'Elbow never locks'],
      mistakes: ['Looping the hand back low', 'Tensing the shoulder', 'Locking the elbow'],
      easier: 'Slower, focusing on the return path.',
      harder: 'Add a step, or pair with a cross.'
    }),
    ex('high-knee-march', 'High-knee marching', 'Conditioning', {
      description: 'Marching in place with high knees for coordination and conditioning.',
      primary: ['Hip flexors', 'Calves'], secondary: ['Core', 'Coordination'],
      equipment: ['Floor space'],
      instructions: [
        'Stand tall.',
        'March in place, driving one knee up to hip height while the opposite arm swings.',
        'Land softly on the ball of the foot.',
        'Alternate legs and count every step.'
      ],
      technique: ['Tall posture', 'Opposite arm to leg', 'Soft landings', 'Steady rhythm'],
      mistakes: ['Leaning back', 'Heavy landings', 'Knees too low'],
      easier: 'Lower knee height.',
      harder: 'Faster tempo, or progress to high-knee jogging.'
    }),

    /* ---------------- Mobility & recovery ---------------- */
    ex('hip-flexor-stretch', 'Half-kneeling hip-flexor stretch', 'Mobility', {
      description: 'Opens the front of the hip — important after sitting.',
      primary: ['Hip flexors (iliopsoas)'], secondary: ['Quadriceps (rectus femoris)'],
      equipment: ['Floor space', 'Folded towel for the knee'], flexArea: 'hipFlexors',
      instructions: [
        'Kneel on one knee (on padding) with the other foot flat in front.',
        'Tuck your pelvis under and squeeze the glute of the kneeling leg.',
        'Shift forwards gently until you feel a stretch at the front of the hip.',
        'Hold, breathing slowly, then switch sides.'
      ],
      technique: ['Tuck the pelvis — do not arch the back', 'Squeeze the back glute', 'Gentle stretch, never pain', 'Slow breathing'],
      mistakes: ['Arching the lower back', 'Lunging too far forwards', 'Holding your breath'],
      easier: 'Smaller forward shift.',
      harder: 'Raise the arm on the kneeling side overhead.'
    }),
    ex('hamstring-stretch', 'Hamstring stretch', 'Mobility', {
      description: 'Lengthens the back of the thigh.',
      primary: ['Hamstrings'], secondary: ['Calves'],
      equipment: ['Sturdy chair or floor'], flexArea: 'hamstrings',
      instructions: [
        'Place one heel on the chair seat (or sit with one leg straight on the floor).',
        'Keep your back long and hinge forwards from the hips.',
        'Stop when you feel a gentle stretch at the back of the thigh.',
        'Hold, then switch sides.'
      ],
      technique: ['Hinge from the hips', 'Long spine', 'Knee straight but not locked', 'Gentle — never bounce'],
      mistakes: ['Rounding the back to reach further', 'Bouncing', 'Forcing the range'],
      easier: 'Bend the knee slightly.',
      harder: 'Pull the toes towards you.'
    }),
    ex('quad-stretch', 'Standing quad stretch', 'Mobility', {
      description: 'Stretches the front of the thigh.',
      primary: ['Quadriceps'], secondary: ['Hip flexors'],
      equipment: ['Chair or wall for balance'], flexArea: 'quads',
      instructions: [
        'Hold the chair for balance.',
        'Bend one knee and hold the ankle behind you.',
        'Keep knees together and tuck the pelvis slightly.',
        'Hold, then switch.'
      ],
      technique: ['Knees together', 'Stand tall', 'Tuck the pelvis', 'Gentle pull'],
      mistakes: ['Arching the back', 'Knee drifting forwards or out'],
      easier: 'Lie on your side to do the stretch.',
      harder: 'Tuck the pelvis further.'
    }),
    ex('calf-stretch', 'Wall calf stretch', 'Mobility', {
      description: 'Stretches the calves and Achilles area.',
      primary: ['Calves (gastrocnemius)'], secondary: ['Soleus'],
      equipment: ['Wall'], flexArea: 'calves',
      instructions: [
        'Hands on the wall, one foot back with the heel down and knee straight.',
        'Lean forwards until you feel a stretch in the back calf.',
        'Hold, then bend the back knee slightly to target the lower calf.',
        'Switch sides.'
      ],
      technique: ['Back heel stays down', 'Toes point forwards', 'Gentle lean'],
      mistakes: ['Heel lifting', 'Foot turned out'],
      easier: 'Shorter stance.',
      harder: 'Longer stance.'
    }),
    ex('shoulder-mobility', 'Shoulder mobility (arm circles + wall slides)', 'Mobility', {
      description: 'Gentle shoulder circles and wall slides to keep the shoulders moving freely.',
      primary: ['Shoulders (deltoids, rotator cuff)'], secondary: ['Upper back', 'Serratus anterior'],
      equipment: ['Wall', 'Floor space'], flexArea: 'shoulders',
      instructions: [
        'Do slow arm circles forwards and backwards, small to large.',
        'Stand with your back to a wall, arms in a “W” with elbows and wrists touching the wall if possible.',
        'Slide your arms up into a “Y” and back down to the “W”.',
        'Count each slide as one rep.'
      ],
      technique: ['Slow and smooth', 'Ribs down', 'Only move within a pain-free range'],
      mistakes: ['Arching the back to reach', 'Shrugging', 'Forcing the range'],
      easier: 'Step slightly away from the wall.',
      harder: 'Keep wrists and elbows on the wall the whole time.'
    }),
    ex('cross-body-shoulder-stretch', 'Cross-body shoulder stretch', 'Mobility', {
      description: 'Stretches the back of the shoulder.',
      primary: ['Rear deltoids'], secondary: ['Upper back'],
      equipment: ['Bodyweight'], flexArea: 'shoulders',
      instructions: ['Bring one arm across your chest.', 'Hold it gently with the other arm above the elbow.', 'Keep the shoulder down.', 'Hold, then switch.'],
      technique: ['Shoulder down, away from the ear', 'Gentle pressure'],
      mistakes: ['Shrugging', 'Twisting the torso'],
      easier: 'Less pressure.', harder: 'Hold a little longer.'
    }),
    ex('chest-stretch', 'Doorway chest stretch', 'Mobility', {
      description: 'Opens the chest and the front of the shoulders.',
      primary: ['Chest (pectorals)'], secondary: ['Front deltoids'],
      equipment: ['Doorway or wall'], flexArea: 'chest',
      instructions: ['Place your forearm on a door frame, elbow at shoulder height.', 'Step forwards gently until you feel a chest stretch.', 'Keep your ribs down.', 'Hold, then switch.'],
      technique: ['Elbow at or below shoulder height', 'Gentle step', 'Ribs down'],
      mistakes: ['Elbow too high', 'Arching the back', 'Forcing the stretch'],
      easier: 'Smaller step.', harder: 'Slightly larger step.'
    }),
    ex('cat-cow', 'Cat-cow', 'Mobility', {
      description: 'Flowing spinal flexion and extension on all fours.',
      primary: ['Spine (erectors)', 'Upper back'], secondary: ['Core', 'Neck'],
      equipment: ['Floor space'], flexArea: 'upperBack',
      instructions: [
        'Start on all fours, hands under shoulders, knees under hips.',
        'Breathe in: let your belly drop and lift your chest (cow).',
        'Breathe out: round your back and tuck your chin (cat).',
        'Move slowly — each cat + cow is one rep.'
      ],
      technique: ['Move with the breath', 'Segment the spine', 'Pain-free range'],
      mistakes: ['Rushing', 'Only moving the neck'],
      easier: 'Smaller range.', harder: 'Add a pause at each end.'
    }),
    ex('thread-the-needle', 'Thread-the-needle stretch', 'Mobility', {
      description: 'Rotational stretch for the upper back and rear shoulder.',
      primary: ['Upper back (thoracic spine)'], secondary: ['Rear deltoids'],
      equipment: ['Floor space'], flexArea: 'upperBack',
      instructions: ['Start on all fours.', 'Slide one arm under your body, lowering that shoulder to the floor.', 'Hold and breathe.', 'Return and switch.'],
      technique: ['Hips stay over the knees', 'Slow breathing', 'Gentle rotation'],
      mistakes: ['Sitting back onto the heels', 'Forcing the rotation'],
      easier: 'Smaller reach.', harder: 'Reach the top arm to the ceiling first.'
    }),
    ex('gentle-walk', 'Gentle walking', 'Mobility', {
      description: 'Easy-paced walk to promote recovery and blood flow.',
      primary: ['Whole body (recovery)'], secondary: ['Calves', 'Hips'],
      equipment: ['None'],
      instructions: ['Walk at an easy, conversational pace.', 'Relax your shoulders and swing your arms naturally.', 'Indoors or outdoors.', 'Log the minutes you walked.'],
      technique: ['Easy pace — you can hold a conversation', 'Relaxed shoulders', 'Natural arm swing'],
      mistakes: ['Turning it into a hard workout'],
      easier: 'Shorter walk.', harder: 'Longer walk (still easy pace).'
    })
  ];

  /* Flexibility areas tracked in the Flexibility section */
  WT.FLEX_AREAS = [
    { id: 'hamstrings', name: 'Hamstrings', stretches: ['hamstring-stretch'] },
    { id: 'hipFlexors', name: 'Hip flexors', stretches: ['hip-flexor-stretch'] },
    { id: 'quads', name: 'Quadriceps', stretches: ['quad-stretch'] },
    { id: 'calves', name: 'Calves', stretches: ['calf-stretch'] },
    { id: 'shoulders', name: 'Shoulders', stretches: ['shoulder-mobility', 'cross-body-shoulder-stretch'] },
    { id: 'chest', name: 'Chest', stretches: ['chest-stretch'] },
    { id: 'upperBack', name: 'Upper back', stretches: ['cat-cow', 'thread-the-needle'] }
  ];

  WT.EXERCISE_CATEGORIES = ['Arms', 'Shoulders', 'Back', 'Legs', 'Core', 'Forearms', 'Conditioning', 'Mobility'];
})();
