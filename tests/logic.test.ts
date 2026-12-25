import { describe, expect, it } from 'vitest';
import { EQUIPMENT, EXERCISES } from '../src/data/library';
import { addDays, weekStart } from '../src/lib/dates';
import { groupSets, lastWeeks, weekStreak, weekSummary } from '../src/lib/stats';
import { isMuscle, parseEntry, parseLook, parseVariations, type Entry } from '../src/shared';

let n = 0;
const entry = (day: string, over: Partial<Entry> = {}): Entry => ({
  id: `entry-${++n}-xx`,
  day,
  exercise: 'Bench press',
  muscle: 'chest',
  secondary: ['triceps'],
  metric: 'reps',
  sets: [{ amount: 10, kg: 40 }, { amount: 8, kg: 50 }],
  createdAt: 1,
  ...over,
});

describe('weeks', () => {
  it('start on Monday, across months and years', () => {
    expect(weekStart('2026-12-24')).toBe('2026-12-21');
    expect(weekStart('2026-12-27')).toBe('2026-12-21');
    expect(weekStart('2027-01-01')).toBe('2026-12-28');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('add up days, sets and weight', () => {
    const list = [entry('2026-12-21'), entry('2026-12-21'), entry('2026-12-24', { metric: 'minutes', sets: [{ amount: 20, kg: 0 }] }), entry('2026-12-20')];
    expect(weekSummary(list, '2026-12-21')).toEqual({ start: '2026-12-21', days: 2, sets: 5, volume: 1600 });
    expect(lastWeeks(list, '2026-12-24', 2).map((w) => w.days)).toEqual([1, 2]);
  });

  it('count a streak that the current week cannot break', () => {
    const list = ['2026-12-07', '2026-12-09', '2026-12-14', '2026-12-15', '2026-12-21'].map((d) => entry(d));
    expect(weekStreak(list, '2026-12-22', 2)).toBe(2);
    expect(weekStreak([...list, entry('2026-12-22')], '2026-12-22', 2)).toBe(3);
    expect(weekStreak([], '2026-12-22', 2)).toBe(0);
    expect(weekStreak(list, '2026-12-22', 0)).toBe(0);
  });
});

it('muscle groups count a set once for each group it worked', () => {
  const list = [entry('2026-12-21', { secondary: ['triceps', 'biceps'] }), entry('2026-12-22', { muscle: 'quads', secondary: ['glutes'], sets: [{ amount: 5, kg: 100 }] })];
  expect(groupSets(list, '2026-12-21')).toEqual([{ group: 'Chest', sets: 2 }, { group: 'Arms', sets: 2 }, { group: 'Legs', sets: 1 }]);
});

describe('parseEntry', () => {
  const good = { day: '2026-12-24', exercise: ' Sled  push ', muscle: 'quads', secondary: ['glutes', 'quads', 'nope'], metric: 'reps', sets: [{ amount: 10, kg: 22.5 }], createdAt: 5 };
  it('cleans a valid entry', () => {
    expect(parseEntry('12345678', good)).toMatchObject({ exercise: 'Sled push', secondary: ['glutes'], sets: [{ amount: 10, kg: 22.5 }] });
  });
  it.each([{ day: '2026-13-40' }, { exercise: ' ' }, { muscle: 'toString' }, { metric: 'miles' }, { sets: [] }, { sets: [{ amount: -1, kg: 0 }] }, { sets: [{ amount: 5, kg: 'x' }] }])('refuses %o', (bad) => {
    expect(parseEntry('12345678', { ...good, ...bad })).toBeNull();
  });
});

describe('scan answers', () => {
  const v = { name: 'Leg press', muscle: 'quads', secondary: ['glutes'], level: 'Beginner', metric: 'reps', suggestion: '3 sets', steps: ['Push'] };
  it('drops unusable variations instead of guessing', () => {
    expect(parseVariations({ about: 'x', variations: [v, v, { name: 'Mystery', muscle: 'wings' }] })?.variations.map((x) => x.name)).toEqual(['Leg press']);
    expect(parseVariations({ about: 'x', variations: [] })).toBeNull();
  });
  it('tells gym equipment from other things', () => {
    expect(parseLook({ isGymEquipment: false, name: 'Coffee mug', listed: 'something else' }, ['Leg press'])).toEqual({ found: false, seen: 'Coffee mug' });
    expect(parseLook({ isGymEquipment: true, name: 'Leg sled', listed: 'Leg press' }, ['Leg press'])).toEqual({ found: true, name: 'Leg sled', listed: 'Leg press' });
    expect(parseLook({ isGymEquipment: true, name: 'Sled', listed: 'something else' }, ['Leg press'])).toMatchObject({ listed: null });
    expect(parseLook({ name: 'Sled' }, [])).toBeNull();
  });
});

it('the exercise list has unique names and complete entries', () => {
  expect(new Set(EXERCISES.map((e) => e.name.toLowerCase())).size).toBe(EXERCISES.length);
  expect(new Set(EQUIPMENT.map((e) => e.name)).size).toBe(EQUIPMENT.length);
  for (const e of EXERCISES) {
    expect(isMuscle(e.muscle) && !e.secondary.includes(e.muscle)).toBe(true);
    expect(e.steps.length).toBeGreaterThan(1);
  }
});
