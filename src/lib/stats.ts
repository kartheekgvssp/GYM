import { GROUPS, MUSCLES, type Entry, type Group } from '../shared';
import { addDays, weekStart } from './dates';

export interface Week {
  start: string;
  days: number;
  sets: number;
  volume: number; // kg lifted: reps x weight
}

export const entryVolume = (e: Entry) => (e.metric === 'reps' ? e.sets.reduce((sum, s) => sum + s.amount * s.kg, 0) : 0);

const inWeek = (entries: Entry[], start: string) => {
  const end = addDays(start, 6);
  return entries.filter((e) => e.day >= start && e.day <= end);
};

export function weekSummary(entries: Entry[], start: string): Week {
  const list = inWeek(entries, start);
  return {
    start,
    days: new Set(list.map((e) => e.day)).size,
    sets: list.reduce((n, e) => n + e.sets.length, 0),
    volume: Math.round(list.reduce((n, e) => n + entryVolume(e), 0)),
  };
}

/** `count` weeks, oldest first, ending with the week that contains `day`. */
export const lastWeeks = (entries: Entry[], day: string, count: number) =>
  Array.from({ length: count }, (_, i) => weekSummary(entries, addDays(weekStart(day), (i - count + 1) * 7)));

/** Weeks in a row that met the goal. The current week adds to the streak but can't break it. */
export function weekStreak(entries: Entry[], day: string, goal: number) {
  let start = weekStart(day);
  let streak = weekSummary(entries, start).days >= goal ? 1 : 0;
  for (;;) {
    start = addDays(start, -7);
    if (weekSummary(entries, start).days < goal) return streak;
    streak++;
  }
}

/** Sets per muscle group. A set counts once, for the main muscle. */
export function groupSets(entries: Entry[], start: string): { group: Group; sets: number }[] {
  const totals = new Map<Group, number>();
  for (const e of inWeek(entries, start)) {
    const g = MUSCLES[e.muscle].group;
    totals.set(g, (totals.get(g) ?? 0) + e.sets.length);
  }
  return GROUPS.map((group) => ({ group, sets: totals.get(group) ?? 0 }))
    .filter((g) => g.sets > 0)
    .sort((a, b) => b.sets - a.sets);
}

export interface Best {
  exercise: string;
  kg: number;
  reps: number;
  day: string;
}

/** Heaviest set per exercise, most recently achieved first. */
export function personalBests(entries: Entry[]): Best[] {
  const best = new Map<string, Best>();
  for (const e of [...entries].sort((a, b) => a.day.localeCompare(b.day))) {
    if (e.metric !== 'reps') continue;
    const key = e.exercise.toLowerCase();
    for (const s of e.sets) {
      const old = best.get(key);
      if (s.kg > 0 && (!old || s.kg > old.kg || (s.kg === old.kg && s.amount > old.reps))) {
        best.set(key, { exercise: e.exercise, kg: s.kg, reps: s.amount, day: e.day });
      }
    }
  }
  return [...best.values()].sort((a, b) => b.day.localeCompare(a.day));
}

const num = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 });

export const formatKg = (kg: number) => (kg >= 10000 ? `${num(Math.round(kg / 100) / 10)} t` : `${num(kg)} kg`);

export function formatSet(e: Entry, i: number) {
  const { amount, kg } = e.sets[i];
  const unit = e.metric === 'reps' ? (amount === 1 ? 'rep' : 'reps') : e.metric === 'seconds' ? 'sec' : 'min';
  return kg > 0 ? `${amount} ${unit} × ${num(kg)} kg` : `${amount} ${unit}`;
}
