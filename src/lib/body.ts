// Turns the workout log into the body on Home. It shows training, not anyone's real body.

import { GROUPS, MUSCLES, MUSCLE_IDS, type Build, type Entry, type Group, type Muscle } from '../shared';
import { addDays } from './dates';

const FULL_DAYS = 36; // training days to a fully built body: 3 a week for 12 weeks
const WEEK_LIMIT = 4; // more training days than this in 7 days don't speed it up
const MUSCLE_DAYS = 18; // days of training one muscle until it is fully built
export const REST_DAYS = 4; // days off before the whole body starts to shrink
const MUSCLE_REST = 10; // days off before one muscle starts to shrink
const LOSS_DAYS = 38; // days of shrinking that undo a fully built body, so about 6 weeks off in all

/** How much muscle shows on day 1. */
const START: Record<Build, number> = { slim: 0.1, average: 0.22, bulky: 0 };

export interface BodyState {
  shape: number; // -1 after a long time off, 0 on day 1, 1 when fully built
  size: Partial<Record<Muscle, number>>;
  glow: Partial<Record<Muscle, number>>;
  daysOff: number | null; // since the last workout, or null when nothing is logged
  growing: Group[]; // muscle groups trained in the last 7 days
  fading: { group: Group; days: number } | null;
}

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

/** The body at the end of `day`. Muscles trained from `litFrom` to `day` are lit. */
export function bodyOn(entries: Entry[], day: string, litFrom: string, build: Build): BodyState {
  const byDay = new Map<string, Entry[]>();
  for (const e of entries) if (e.day <= day) byDay.set(e.day, [...(byDay.get(e.day) ?? []), e]);
  const trained = [...byDay.keys()].sort();

  let shape = 0;
  const built = new Map<Muscle, number>();
  const lastDay = new Map<Muscle, string>();
  const sets = new Map<Muscle, number>();
  let last = '';
  const recent: string[] = [];

  if (trained.length) {
    for (let d = trained[0]; d <= day; d = addDays(d, 1)) {
      const list = byDay.get(d);
      if (list) {
        while (recent.length && daysBetween(recent[0], d) >= 7) recent.shift();
        if (recent.length < WEEK_LIMIT) {
          recent.push(d);
          shape += 1 / FULL_DAYS;
        }
        last = d;
        const worked = new Map<Muscle, number>();
        for (const e of list) {
          for (const m of [e.muscle, ...e.secondary]) {
            worked.set(m, Math.max(worked.get(m) ?? 0, m === e.muscle ? 1 : 0.5));
            if (d >= litFrom) sets.set(m, (sets.get(m) ?? 0) + e.sets.length * (m === e.muscle ? 1 : 0.5));
          }
        }
        for (const [m, share] of worked) {
          built.set(m, Math.min(1, (built.get(m) ?? 0) + share / MUSCLE_DAYS));
          lastDay.set(m, d);
        }
      } else if (daysBetween(last, d) > REST_DAYS) shape -= 1 / LOSS_DAYS;
      shape = clamp(shape, -1, 1);
      for (const [m, v] of built) if (daysBetween(lastDay.get(m)!, d) > MUSCLE_REST) built.set(m, Math.max(0, v - 1 / LOSS_DAYS));
    }
  }

  const size: BodyState['size'] = {};
  const glow: BodyState['glow'] = {};
  const most = Math.max(...sets.values(), 1);
  for (const m of MUSCLE_IDS) {
    const start = START[build] * Math.min(1, 1 + shape);
    size[m] = start + (1 - start) * (built.get(m) ?? 0);
    if (sets.has(m)) glow[m] = 0.45 + 0.55 * (sets.get(m)! / most);
  }

  const groupLast = (g: Group): number | null => {
    const days = MUSCLE_IDS.filter((m) => MUSCLES[m].group === g && lastDay.has(m)).map((m) => lastDay.get(m)!);
    return days.length ? daysBetween(days.sort().at(-1)!, day) : null;
  };
  const rested = GROUPS.flatMap((group) => {
    const days = group === 'Cardio' ? null : groupLast(group);
    return days === null ? [] : [{ group, days }];
  });
  return {
    shape,
    size,
    glow,
    daysOff: last ? daysBetween(last, day) : null,
    growing: rested.filter((g) => g.days < 7).map((g) => g.group),
    fading: rested.filter((g) => g.days > MUSCLE_REST).sort((a, b) => b.days - a.days)[0] ?? null,
  };
}

const PLURAL: Group[] = ['Shoulders', 'Arms', 'Legs'];

/** One or two short sentences that say why the body looks the way it does. */
export function bodyNews({ daysOff, growing, fading }: BodyState): string {
  if (daysOff === null) return 'Log your first workout and this body starts to change.';
  if (daysOff > REST_DAYS) return `No workout for ${daysOff} days, so your body is losing shape. One workout starts turning it around.`;
  const names = growing.slice(0, 3);
  const list = names.map((n, i) => (i ? n.toLowerCase() : n)).join(', ').replace(/, ([^,]*)$/, ' and $1');
  const good = names.length ? `${list} ${names.length > 1 || PLURAL.includes(names[0]) ? 'are' : 'is'} growing.` : 'Your body is holding its shape.';
  if (!fading) return good;
  return `${good} ${fading.group} ${PLURAL.includes(fading.group) ? 'are' : 'is'} fading after ${fading.days} days without training.`;
}
