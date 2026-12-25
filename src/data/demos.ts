import type { Variation } from '../shared';

/**
 * Exercises with a moving demo, by name. To add one, describe the movement in tools/figure/moves.js,
 * make its pictures with tools/figure/README.md, and add a line here.
 */
const DEMOS: Record<string, string> = {
  'dumbbell bicep curl': 'curl',
  'goblet squat': 'squat',
  'dumbbell shoulder press': 'press',
  'lateral raise': 'lateral',
  'one-arm dumbbell row': 'row',
  'hammer curl': 'hammer',
  'dumbbell bench press': 'bench',
  'incline dumbbell press': 'incline',
  'dumbbell romanian deadlift': 'rdl',
  'dumbbell lunge': 'lunge',
  'overhead triceps extension': 'triceps',
  'bent-over reverse fly': 'reversefly',
  'bulgarian split squat': 'bulgarian',
};

export function pictureOf({ name, muscle }: Pick<Variation, 'name' | 'muscle'>): { moving?: string; still: string } {
  const demo = DEMOS[name.trim().toLowerCase()];
  if (demo) return { moving: `/demos/${demo}.webp`, still: `/demos/${demo}-still.webp` };
  return { still: `/demos/muscle-${muscle.replace('_', '-')}.webp` };
}
