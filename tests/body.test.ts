import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EXERCISES } from '../src/data/library';
import { pictureOf } from '../src/data/demos';
import { subdivide, topology } from '../src/figure/subdivide';
import { bodyNews, bodyOn } from '../src/lib/body';
import { addDays } from '../src/lib/dates';
import { MUSCLE_IDS, type Entry, type Muscle } from '../src/shared';

const START = '2026-09-07'; // a Monday
const log = (day: string, muscle: Muscle = 'chest', secondary: Muscle[] = []): Entry => ({
  id: `${day}-${muscle}`, day, exercise: 'x', muscle, secondary, metric: 'reps', sets: [{ amount: 10, kg: 10 }], createdAt: 1,
});
/** Monday, Wednesday and Friday for some weeks. */
const plan = (weeks: number, ...m: Muscle[]) => Array.from({ length: weeks }, (_, w) => [0, 2, 4].map((d) => log(addDays(START, w * 7 + d), m[0], m.slice(1)))).flat();
const on = (entries: Entry[], day: string) => bodyOn(entries, day, addDays(day, -6), 'average');

describe('the body on Home', () => {
  it('stays at day 1 until something is logged', () => {
    const b = on([], START);
    expect(b.shape).toBe(0);
    expect(b.daysOff).toBeNull();
    expect(bodyNews(b)).toMatch(/first workout/);
  });

  it('is fully built after about 12 weeks of 3 days', () => {
    const b = on(plan(12, 'chest'), addDays(START, 82));
    expect(b.shape).toBeCloseTo(1, 1);
    expect(b.size.chest).toBeCloseTo(1, 1);
    expect(b.size.quads).toBeLessThan(0.3);
  });

  it('holds for 4 days off, then shrinks, and is thin after about 6 weeks', () => {
    const entries = plan(4, 'chest');
    const last = addDays(START, 25);
    const peak = on(entries, last).shape;
    expect(on(entries, addDays(last, 4)).shape).toBe(peak);
    expect(on(entries, addDays(last, 5)).shape).toBeLessThan(peak);
    expect(on([log(START)], addDays(START, 42)).shape).toBeCloseTo(-1, 1);
    expect(bodyNews(on(entries, addDays(last, 9)))).toMatch(/No workout for 9 days/);
  });

  it('shrinks a muscle that is skipped while the rest keeps growing', () => {
    const legs = [0, 2, 4, 7].map((d) => log(addDays(START, d), 'quads'));
    const day = addDays(START, 25);
    const b = on([...legs, ...plan(4, 'chest')], day);
    expect(b.size.quads!).toBeLessThan(on(legs, addDays(START, 8)).size.quads!);
    expect(b.fading).toEqual({ group: 'Legs', days: 18 });
    expect(bodyNews(b)).toBe('Chest is growing. Legs are fading after 18 days without training.');
  });

  it('lights helping muscles less, and only for the chosen week', () => {
    const b = on([log(START, 'chest', ['triceps']), log(addDays(START, -20), 'calves')], START);
    expect(b.glow.chest).toBe(1);
    expect(b.glow.triceps).toBeCloseTo(0.725);
    expect(b.glow.calves).toBeUndefined();
  });

  it('ignores workouts after the chosen day', () => {
    expect(on(plan(4, 'chest'), addDays(START, 1)).shape).toBeCloseTo(1 / 36);
  });
});

describe('pictures', () => {
  it('has a file for every exercise and muscle', () => {
    const wanted = [...EXERCISES, ...MUSCLE_IDS.map((muscle) => ({ name: 'something new', muscle }))].map(pictureOf).flatMap((p) => [p.still, ...(p.moving ? [p.moving] : [])]);
    expect([...new Set(wanted)].filter((p) => !existsSync(`public${p}`))).toEqual([]);
  });

  it('moves for every dumbbell exercise', () => {
    expect(EXERCISES.filter((e) => e.equipment === 'Dumbbells' && !pictureOf(e).moving)).toEqual([]);
  });
});

describe('the body files', () => {
  const read = (n: string) => gunzipSync(readFileSync(`public/body/${n}.bin`));
  it('fit together', () => {
    const m = read('mesh');
    const t = topology(new Uint16Array(m.buffer.slice(m.byteOffset, m.byteOffset + m.length)));
    for (const sex of ['male', 'female']) {
      expect(read(sex).length).toBe(t.total * 12);
      for (const build of ['slim', 'average', 'bulky']) expect(read(`${sex}-${build}`).length).toBe(6 * t.points * 3 * 2);
    }
  });

  it('smooths a cube into something rounder', () => {
    const cube = Float32Array.from([0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]));
    const t = topology(Uint16Array.from([0, 2, 3, 1, 4, 5, 7, 6, 0, 1, 5, 4, 2, 6, 7, 3, 0, 4, 6, 2, 1, 3, 7, 5]));
    const p = subdivide(t, cube);
    expect(t.total).toBe(26);
    expect(Math.abs(p[0])).toBeCloseTo(5 / 9, 4);
  });
});
