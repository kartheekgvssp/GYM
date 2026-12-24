// Types and rules used by both the app and the Worker.

export const MUSCLES = {
  chest: { label: 'Chest', group: 'Chest' },
  lats: { label: 'Lats', group: 'Back' },
  upper_back: { label: 'Upper back', group: 'Back' },
  lower_back: { label: 'Lower back', group: 'Back' },
  front_delts: { label: 'Front shoulders', group: 'Shoulders' },
  side_delts: { label: 'Side shoulders', group: 'Shoulders' },
  rear_delts: { label: 'Rear shoulders', group: 'Shoulders' },
  biceps: { label: 'Biceps', group: 'Arms' },
  triceps: { label: 'Triceps', group: 'Arms' },
  forearms: { label: 'Forearms', group: 'Arms' },
  abs: { label: 'Abs', group: 'Core' },
  obliques: { label: 'Obliques', group: 'Core' },
  quads: { label: 'Quads', group: 'Legs' },
  hamstrings: { label: 'Hamstrings', group: 'Legs' },
  glutes: { label: 'Glutes', group: 'Legs' },
  calves: { label: 'Calves', group: 'Legs' },
  cardio: { label: 'Heart and lungs', group: 'Cardio' },
} as const;

export type Muscle = keyof typeof MUSCLES;
export const MUSCLE_IDS = Object.keys(MUSCLES) as Muscle[];

export const GROUPS = ['Chest', 'Back', 'Shoulders', 'Arms', 'Core', 'Legs', 'Cardio'] as const;
export type Group = (typeof GROUPS)[number];

export type Metric = 'reps' | 'seconds' | 'minutes';
export const METRICS: Metric[] = ['reps', 'seconds', 'minutes'];

export interface SetLog {
  amount: number;
  kg: number;
}

export interface Entry {
  id: string;
  day: string; // YYYY-MM-DD in the user's own time zone
  exercise: string;
  muscle: Muscle;
  secondary: Muscle[];
  metric: Metric;
  sets: SetLog[];
  createdAt: number;
}

export interface User {
  id: string;
  username: string;
  name: string;
  weeklyGoal: number;
  createdAt: number;
}

export type Level = 'Beginner' | 'Intermediate' | 'Advanced';
export const LEVELS: Level[] = ['Beginner', 'Intermediate', 'Advanced'];

export interface Variation {
  name: string;
  level: Level;
  muscle: Muscle;
  secondary: Muscle[];
  metric: Metric;
  suggestion: string; // e.g. "3 sets of 10 to 12"
  steps: string[];
}

export interface Equipment {
  name: string;
  about: string;
  variations: Variation[];
}

export type ScanResult = { found: true; equipment: Equipment } | { found: false; seen: string };

export const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,29}$/;

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isDay(v: unknown): v is string {
  return typeof v === 'string' && DAY_RE.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
}

export const isMuscle = (v: unknown): v is Muscle => typeof v === 'string' && Object.hasOwn(MUSCLES, v);

function cleanMuscles(v: unknown, primary: Muscle): Muscle[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter(isMuscle))].filter((m) => m !== primary).slice(0, 6);
}

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');

/** Returns a clean entry, or null when the input can't be a valid one. */
export function parseEntry(id: string, v: any): Entry | null {
  if (!/^[A-Za-z0-9-]{8,64}$/.test(id) || !v || typeof v !== 'object') return null;
  const exercise = text(v.exercise, 80);
  if (!exercise || !isDay(v.day) || !isMuscle(v.muscle) || !METRICS.includes(v.metric)) return null;
  if (!Array.isArray(v.sets) || v.sets.length < 1 || v.sets.length > 30) return null;
  const sets: SetLog[] = [];
  for (const s of v.sets) {
    const amount = Number(s?.amount);
    const kg = Number(s?.kg);
    if (!(amount > 0 && amount <= 10000) || !(kg >= 0 && kg <= 2000)) return null;
    sets.push({ amount: Math.round(amount), kg: Math.round(kg * 100) / 100 });
  }
  const createdAt = Number(v.createdAt);
  return {
    id,
    day: v.day,
    exercise,
    muscle: v.muscle,
    secondary: cleanMuscles(v.secondary, v.muscle),
    metric: v.metric,
    sets,
    createdAt: createdAt > 0 ? Math.floor(createdAt) : Date.now(),
  };
}

/** Checks the AI's answer. Returns null when it is unusable, so the caller can try again. */
export function parseScan(v: any): ScanResult | null {
  if (!v || typeof v !== 'object') return null;
  if (v.isGymEquipment === false) return { found: false, seen: text(v.name, 60) || 'something else' };
  const name = text(v.name, 80);
  if (!name || !Array.isArray(v.variations)) return null;
  const variations: Variation[] = [];
  const seen = new Set<string>();
  for (const x of v.variations) {
    const n = text(x?.name, 80);
    if (!n || seen.has(n.toLowerCase()) || !isMuscle(x.muscle)) continue;
    seen.add(n.toLowerCase());
    variations.push({
      name: n,
      level: LEVELS.includes(x.level) ? x.level : 'Beginner',
      muscle: x.muscle,
      secondary: cleanMuscles(x.secondary, x.muscle),
      metric: METRICS.includes(x.metric) ? x.metric : 'reps',
      suggestion: text(x.suggestion, 60),
      steps: (Array.isArray(x.steps) ? x.steps : []).map((s: unknown) => text(s, 240)).filter(Boolean).slice(0, 6),
    });
  }
  if (!variations.length) return null;
  return { found: true, equipment: { name, about: text(v.about, 300), variations: variations.slice(0, 12) } };
}
