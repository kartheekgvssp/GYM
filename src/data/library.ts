import type { Equipment, Level, Metric, Muscle, Variation } from '../shared';

type Row = [name: string, level: 1 | 2 | 3, muscle: Muscle, secondary: Muscle[], suggestion: string, steps: string[], metric?: Metric];

const levels: Level[] = ['Beginner', 'Intermediate', 'Advanced'];

function kit(name: string, about: string, rows: Row[]): Equipment {
  return {
    name,
    about,
    variations: rows.map(([n, level, muscle, secondary, suggestion, steps, metric = 'reps']): Variation => ({
      name: n,
      level: levels[level - 1],
      muscle,
      secondary,
      metric,
      suggestion,
      steps,
    })),
  };
}

export const EQUIPMENT: Equipment[] = [
  kit('Dumbbells', 'A pair of free weights. They work almost every muscle and train each side on its own.', [
    ['Dumbbell bicep curl', 1, 'biceps', ['forearms'], '3 sets of 10 to 12', ['Stand tall with your elbows at your sides.', 'Curl up while turning your palms to face you.', 'Lower slowly, without swinging your back.']],
    ['Goblet squat', 1, 'quads', ['glutes', 'abs'], '3 sets of 10 to 12', ['Hold one dumbbell upright against your chest.', 'Sit down between your hips with your chest up.', 'Push through your whole foot to stand.']],
    ['Dumbbell shoulder press', 1, 'front_delts', ['side_delts', 'triceps'], '3 sets of 8 to 12', ['Start with the weights at ear height.', 'Press up until your arms are almost straight.', 'Keep your ribs down so your lower back does not arch.']],
    ['Lateral raise', 1, 'side_delts', [], '3 sets of 12 to 15', ['Hold light weights at your sides.', 'Raise your arms out to shoulder height, elbows slightly bent.', 'Lower slowly.']],
    ['One-arm dumbbell row', 1, 'lats', ['upper_back', 'biceps'], '3 sets of 10 per side', ['Rest one hand and knee on a bench, back flat.', 'Pull the weight towards your hip.', 'Lower until your arm is straight.']],
    ['Hammer curl', 1, 'biceps', ['forearms'], '3 sets of 10 to 12', ['Hold the weights with your palms facing each other.', 'Curl up with your elbows still.', 'Lower under control.']],
    ['Dumbbell bench press', 2, 'chest', ['front_delts', 'triceps'], '4 sets of 8 to 10', ['Lie flat with your shoulder blades squeezed together.', 'Lower the weights to the sides of your chest.', 'Press up and slightly in.']],
    ['Incline dumbbell press', 2, 'chest', ['front_delts', 'triceps'], '3 sets of 8 to 10', ['Set the bench to about 30 degrees.', 'Lower to your upper chest with elbows at 45 degrees.', 'Press up without banging the weights together.']],
    ['Dumbbell Romanian deadlift', 2, 'hamstrings', ['glutes', 'lower_back'], '3 sets of 8 to 10', ['Stand with soft knees and the weights by your thighs.', 'Push your hips back until your hamstrings stretch.', 'Squeeze your glutes to stand up, back flat throughout.']],
    ['Dumbbell lunge', 2, 'quads', ['glutes', 'hamstrings'], '3 sets of 10 per leg', ['Take a long step and lower your back knee.', 'Keep your front heel down.', 'Push back up to standing.']],
    ['Overhead triceps extension', 2, 'triceps', [], '3 sets of 10 to 12', ['Hold one dumbbell overhead with both hands.', 'Bend your elbows to lower it behind your head.', 'Straighten your arms, elbows pointing forward.']],
    ['Bent-over reverse fly', 2, 'rear_delts', ['upper_back'], '3 sets of 12 to 15', ['Hinge forward with a flat back.', 'Open your arms out to the sides.', 'Squeeze your shoulder blades, then lower slowly.']],
    ['Bulgarian split squat', 3, 'quads', ['glutes', 'hamstrings'], '3 sets of 8 per leg', ['Rest your back foot on a bench.', 'Lower straight down until your front thigh is level.', 'Drive up through your front heel.']],
  ]),
  kit('Barbell and rack', 'A long bar with plates. Best for the big lifts where you can add weight over time.', [
    ['Barbell back squat', 2, 'quads', ['glutes', 'hamstrings', 'lower_back'], '4 sets of 6 to 8', ['Rest the bar across your upper back, not your neck.', 'Sit down and back to at least level thighs.', 'Drive up. Set the safety bars just below your lowest point.']],
    ['Barbell bench press', 2, 'chest', ['front_delts', 'triceps'], '4 sets of 6 to 8', ['Squeeze your shoulder blades and plant your feet.', 'Lower the bar to your lower chest.', 'Press up. Use a spotter or safety bars when it gets heavy.']],
    ['Incline barbell bench press', 2, 'chest', ['front_delts', 'triceps'], '3 sets of 8 to 10', ['Set the bench to about 30 degrees.', 'Lower the bar to your upper chest.', 'Press straight up.']],
    ['Barbell row', 2, 'upper_back', ['lats', 'biceps', 'lower_back'], '4 sets of 8 to 10', ['Hinge forward with a flat back.', 'Pull the bar to your belly button.', 'Lower without rounding your back.']],
    ['Barbell curl', 1, 'biceps', ['forearms'], '3 sets of 8 to 10', ['Stand tall with a shoulder-width grip.', 'Curl the bar with your elbows still.', 'Lower slowly.']],
    ['Overhead press', 2, 'front_delts', ['side_delts', 'triceps', 'abs'], '4 sets of 6 to 8', ['Start with the bar at your collarbone.', 'Press up, moving your head through at the top.', 'Keep your glutes tight and ribs down.']],
    ['Hip thrust', 2, 'glutes', ['hamstrings'], '3 sets of 8 to 12', ['Rest your upper back on a bench with the bar over your hips.', 'Drive your hips up until your body is level.', 'Squeeze for a second, then lower.']],
    ['Deadlift', 3, 'hamstrings', ['glutes', 'lower_back', 'upper_back', 'forearms'], '3 sets of 5', ['Stand with the bar over the middle of your feet.', 'Take the slack out, back flat.', 'Push the floor away and stand tall. Stop the set if your back rounds.']],
    ['Front squat', 3, 'quads', ['glutes', 'abs'], '3 sets of 6 to 8', ['Rest the bar on the front of your shoulders, elbows high.', 'Sit straight down.', 'Drive up while keeping your elbows high.']],
    ['Close-grip bench press', 2, 'triceps', ['chest', 'front_delts'], '3 sets of 8 to 10', ['Grip the bar at shoulder width.', 'Lower it with your elbows close to your sides.', 'Press up until your arms are straight.']],
  ]),
  kit('Cable machine', 'Adjustable pulleys that keep steady tension on the muscle through the whole movement.', [
    ['Triceps pushdown', 1, 'triceps', [], '3 sets of 10 to 15', ['Set the pulley high and pin your elbows to your sides.', 'Push down until your arms are straight.', 'Let it up slowly.']],
    ['Cable curl', 1, 'biceps', ['forearms'], '3 sets of 10 to 15', ['Set the pulley low.', 'Curl up with your elbows still.', 'Lower slowly.']],
    ['Face pull', 1, 'rear_delts', ['upper_back'], '3 sets of 12 to 15', ['Set a rope at face height.', 'Pull it towards your face with elbows high.', 'Turn your knuckles back at the end.']],
    ['Cable chest fly', 2, 'chest', ['front_delts'], '3 sets of 12 to 15', ['Set both pulleys at shoulder height.', 'Bring your hands together in a wide hug.', 'Open slowly until your chest stretches.']],
    ['Low-to-high cable fly', 2, 'chest', ['front_delts'], '3 sets of 12 to 15', ['Set both pulleys low.', 'Sweep your hands up and together to chin height.', 'Lower slowly. This one targets the upper chest.']],
    ['Cable lateral raise', 2, 'side_delts', [], '3 sets of 12 per side', ['Stand side-on to a low pulley.', 'Raise your far arm out to shoulder height.', 'Lower slowly.']],
    ['Straight-arm pulldown', 2, 'lats', ['triceps', 'abs'], '3 sets of 12 to 15', ['Stand back from a high pulley with straight arms.', 'Pull the bar down to your thighs.', 'Let it rise until your lats stretch.']],
    ['Cable crunch', 2, 'abs', ['obliques'], '3 sets of 12 to 15', ['Kneel and hold a rope beside your head.', 'Curl your ribs towards your hips.', 'Move from your waist, not your arms.']],
    ['Cable woodchop', 2, 'obliques', ['abs'], '3 sets of 10 per side', ['Set the pulley high and stand side-on.', 'Pull down and across your body.', 'Turn your hips and shoulders together.']],
    ['Cable kickback', 2, 'glutes', ['hamstrings'], '3 sets of 12 per leg', ['Clip the ankle strap to a low pulley.', 'Push your leg straight back.', 'Stop before your lower back arches.']],
  ]),
  kit('Lat pulldown machine', 'A seated pull from above. It builds the width of your back and helps you towards pull-ups.', [
    ['Wide-grip lat pulldown', 1, 'lats', ['upper_back', 'biceps'], '3 sets of 10 to 12', ['Lock your thighs under the pads.', 'Pull the bar to your upper chest, elbows down.', 'Let it up until your arms are straight.']],
    ['Close-grip pulldown', 1, 'lats', ['biceps', 'upper_back'], '3 sets of 10 to 12', ['Use the V handle.', 'Pull it to your upper chest.', 'Keep your torso almost upright.']],
    ['Underhand pulldown', 2, 'lats', ['biceps'], '3 sets of 8 to 12', ['Grip the bar with palms facing you, shoulder width.', 'Pull to your upper chest.', 'Keep your elbows close to your body.']],
    ['One-arm pulldown', 2, 'lats', ['biceps', 'obliques'], '3 sets of 10 per side', ['Use a single handle.', 'Pull your elbow down to your hip.', 'Stay upright instead of leaning.']],
  ]),
  kit('Seated row machine', 'A seated pull towards your body for the middle of your back and your posture.', [
    ['Seated cable row', 1, 'upper_back', ['lats', 'biceps'], '3 sets of 10 to 12', ['Sit tall with soft knees.', 'Pull the handle to your stomach.', 'Squeeze your shoulder blades, then reach forward.']],
    ['Wide-grip seated row', 2, 'upper_back', ['rear_delts', 'biceps'], '3 sets of 10 to 12', ['Use a wide bar.', 'Pull to your lower chest with elbows out.', 'Return slowly.']],
    ['One-arm seated row', 2, 'lats', ['upper_back', 'biceps'], '3 sets of 10 per side', ['Use a single handle.', 'Pull your elbow past your side.', 'Do not twist your body.']],
  ]),
  kit('Chest press machine', 'A guided push that is safe to do without a spotter.', [
    ['Machine chest press', 1, 'chest', ['front_delts', 'triceps'], '3 sets of 10 to 12', ['Set the seat so the handles are at mid-chest.', 'Push until your arms are almost straight.', 'Return slowly without letting the weights touch.']],
    ['Narrow-grip machine press', 2, 'triceps', ['chest', 'front_delts'], '3 sets of 10 to 12', ['Use the closer handles.', 'Keep your elbows near your sides.', 'Push and return slowly.']],
    ['One-arm machine press', 2, 'chest', ['triceps', 'abs'], '3 sets of 10 per side', ['Push one handle at a time.', 'Keep both shoulders against the pad.', 'Brace your stomach so you do not twist.']],
  ]),
  kit('Pec deck', 'A seated machine where your arms sweep together, or apart when you face the other way.', [
    ['Pec deck fly', 1, 'chest', ['front_delts'], '3 sets of 12 to 15', ['Set the handles level with your chest.', 'Bring your arms together and squeeze.', 'Open slowly, not past your shoulders.']],
    ['Reverse pec deck', 1, 'rear_delts', ['upper_back'], '3 sets of 12 to 15', ['Sit facing the pad.', 'Open your arms out to the sides.', 'Keep your chest on the pad.']],
  ]),
  kit('Shoulder press machine', 'A guided overhead push for your shoulders.', [
    ['Machine shoulder press', 1, 'front_delts', ['side_delts', 'triceps'], '3 sets of 10 to 12', ['Set the handles at ear height.', 'Press up until your arms are almost straight.', 'Lower slowly with your back on the pad.']],
    ['Neutral-grip shoulder press', 1, 'front_delts', ['triceps'], '3 sets of 10 to 12', ['Use the handles that face each other.', 'Press up.', 'This grip is often kinder to sore shoulders.']],
  ]),
  kit('Leg press', 'A heavy leg push with your back supported.', [
    ['Leg press', 1, 'quads', ['glutes', 'hamstrings'], '3 sets of 10 to 12', ['Place your feet shoulder width in the middle.', 'Lower until your knees are at about 90 degrees.', 'Push without locking your knees or lifting your hips.']],
    ['High-foot leg press', 2, 'glutes', ['hamstrings', 'quads'], '3 sets of 10 to 12', ['Place your feet high on the plate.', 'Lower slowly.', 'Push through your heels.']],
    ['Low-foot leg press', 2, 'quads', ['glutes'], '3 sets of 10 to 12', ['Place your feet low on the plate.', 'Lower only as far as your heels stay down.', 'Push evenly.']],
    ['Leg press calf raise', 1, 'calves', [], '3 sets of 12 to 15', ['Put the balls of your feet on the bottom edge.', 'Keep the safety catches on and your knees nearly straight.', 'Push through your toes, then stretch.']],
    ['One-leg press', 3, 'quads', ['glutes', 'hamstrings'], '3 sets of 8 per leg', ['Use less than half your normal weight.', 'Press with one foot in the middle.', 'Keep your hips level.']],
  ]),
  kit('Leg extension machine', 'Works the front of your thighs on their own.', [
    ['Leg extension', 1, 'quads', [], '3 sets of 12 to 15', ['Line your knees up with the pivot of the machine.', 'Straighten your legs and squeeze.', 'Lower slowly.']],
    ['One-leg extension', 2, 'quads', [], '3 sets of 10 per leg', ['Use a light weight.', 'Straighten one leg and hold for a second.', 'Lower slowly.']],
  ]),
  kit('Leg curl machine', 'Works the back of your thighs on their own.', [
    ['Leg curl', 1, 'hamstrings', ['calves'], '3 sets of 10 to 12', ['Set the roller just above your heels.', 'Curl your heels towards you.', 'Lower slowly with your hips still.']],
    ['One-leg curl', 2, 'hamstrings', ['calves'], '3 sets of 10 per leg', ['Use a light weight.', 'Curl one leg at a time.', 'Take three seconds to lower.']],
  ]),
  kit('Smith machine', 'A barbell on rails. The fixed path helps you learn lifts and train alone.', [
    ['Smith machine squat', 1, 'quads', ['glutes', 'hamstrings'], '3 sets of 8 to 12', ['Put your feet slightly in front of the bar.', 'Sit down to level thighs.', 'Stand up, then turn the bar to lock it.']],
    ['Smith machine bench press', 1, 'chest', ['front_delts', 'triceps'], '3 sets of 8 to 12', ['Line the bar up with your lower chest.', 'Lower it slowly.', 'Press up. Set the stoppers above your chest.']],
    ['Smith machine lunge', 2, 'quads', ['glutes', 'hamstrings'], '3 sets of 10 per leg', ['Stand in a split stance under the bar.', 'Lower your back knee.', 'Push through your front heel.']],
    ['Smith machine calf raise', 1, 'calves', [], '3 sets of 15', ['Stand with your toes on a step.', 'Rise as high as you can.', 'Lower until your calves stretch.']],
  ]),
  kit('Pull-up and dip station', 'Uses your own body weight. Many stations have a counterweight to make it easier.', [
    ['Assisted pull-up', 1, 'lats', ['biceps', 'upper_back'], '3 sets of 8 to 10', ['Choose a counterweight. More weight makes it easier.', 'Pull your chest towards the bar.', 'Lower until your arms are straight.']],
    ['Pull-up', 3, 'lats', ['upper_back', 'biceps', 'forearms'], '3 sets of 5 to 10', ['Hang with your palms facing away.', 'Pull your chin over the bar.', 'Lower fully without swinging.']],
    ['Chin-up', 2, 'lats', ['biceps', 'upper_back'], '3 sets of 5 to 10', ['Hang with your palms facing you.', 'Pull your chin over the bar.', 'Lower slowly.']],
    ['Dip', 3, 'triceps', ['chest', 'front_delts'], '3 sets of 6 to 12', ['Support yourself on straight arms.', 'Lower until your elbows are at 90 degrees.', 'Push up. Lean forward to use more chest.']],
    ['Hanging knee raise', 1, 'abs', ['forearms'], '3 sets of 10 to 15', ['Hang or rest on the arm pads.', 'Bring your knees up to your chest.', 'Lower without swinging.']],
    ['Hanging leg raise', 3, 'abs', ['obliques', 'forearms'], '3 sets of 8 to 12', ['Hang with straight legs.', 'Raise them to hip height or higher.', 'Lower slowly.']],
  ]),
  kit('Kettlebell', 'A weight with a handle on top, good for strength and fast full-body work.', [
    ['Kettlebell deadlift', 1, 'glutes', ['hamstrings', 'lower_back'], '3 sets of 10', ['Stand over the kettlebell.', 'Push your hips back and grip it.', 'Stand tall with a flat back.']],
    ['Kettlebell swing', 2, 'glutes', ['hamstrings', 'lower_back', 'abs'], '4 sets of 12 to 15', ['Hike the kettlebell back between your legs.', 'Snap your hips forward so it floats up.', 'Your hips do the work, not your arms.']],
    ['Kettlebell clean and press', 3, 'front_delts', ['glutes', 'triceps', 'abs'], '3 sets of 6 per side', ['Swing the kettlebell up to your shoulder.', 'Press it overhead.', 'Lower it under control.']],
  ]),
  kit('Body weight and mat', 'No equipment needed. Good for home days and warm-ups.', [
    ['Push-up', 1, 'chest', ['triceps', 'front_delts', 'abs'], '3 sets of 8 to 15', ['Place your hands just wider than your shoulders.', 'Lower your chest with your body in a straight line.', 'Push up. Use your knees to make it easier.']],
    ['Body weight squat', 1, 'quads', ['glutes'], '3 sets of 15', ['Stand at shoulder width.', 'Sit down and back.', 'Stand up through your whole foot.']],
    ['Glute bridge', 1, 'glutes', ['hamstrings'], '3 sets of 15', ['Lie on your back with your knees bent.', 'Lift your hips and squeeze.', 'Lower slowly.']],
    ['Crunch', 1, 'abs', [], '3 sets of 15 to 20', ['Lie on your back with your knees bent.', 'Lift your shoulders off the floor.', 'Lower slowly without pulling your neck.']],
    ['Russian twist', 2, 'obliques', ['abs'], '3 sets of 20', ['Sit leaning back slightly.', 'Turn your shoulders from side to side.', 'Lift your feet to make it harder.']],
    ['Plank', 1, 'abs', ['obliques', 'lower_back'], '3 holds of 30 to 60 seconds', ['Rest on your forearms and toes.', 'Keep a straight line from head to heels.', 'Stop when your hips drop.'], 'seconds'],
    ['Back extension', 1, 'lower_back', ['glutes', 'hamstrings'], '3 sets of 12 to 15', ['Lie face down, or use the back extension bench.', 'Lift your chest until your body is straight.', 'Lower slowly and do not over-arch.']],
  ]),
  kit('Cardio machines', 'Treadmills, bikes, rowers and stairs for your heart, stamina and warm-ups.', [
    ['Treadmill walk', 1, 'cardio', ['calves', 'glutes'], '20 to 30 minutes', ['Start slow and clip on the safety key.', 'Raise the incline to work harder.', 'Let go of the handrails when you feel steady.'], 'minutes'],
    ['Treadmill run', 2, 'cardio', ['quads', 'hamstrings', 'calves'], '15 to 30 minutes', ['Warm up for five minutes.', 'Run at a pace you can hold.', 'Slow down before you step off.'], 'minutes'],
    ['Exercise bike', 1, 'cardio', ['quads', 'hamstrings'], '20 to 30 minutes', ['Set the seat so your knee stays slightly bent at the bottom.', 'Keep a smooth, quick pedal.', 'Add resistance to work harder.'], 'minutes'],
    ['Rowing machine', 2, 'cardio', ['upper_back', 'lats', 'quads'], '10 to 20 minutes', ['Push with your legs first.', 'Lean back slightly, then pull to your ribs.', 'Return in the opposite order.'], 'minutes'],
    ['Elliptical trainer', 1, 'cardio', ['quads', 'glutes'], '20 to 30 minutes', ['Stand tall and keep your heels down.', 'Push and pull the handles.', 'Add resistance to work harder.'], 'minutes'],
    ['Stair climber', 2, 'cardio', ['glutes', 'quads', 'calves'], '10 to 20 minutes', ['Step with your whole foot.', 'Stay upright and hold the rails lightly.', 'Start slower than you think.'], 'minutes'],
  ]),
];

export const EXERCISES = EQUIPMENT.flatMap((e) => e.variations.map((v) => ({ ...v, equipment: e.name })));
export type LibraryExercise = (typeof EXERCISES)[number];
