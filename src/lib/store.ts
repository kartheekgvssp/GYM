// The signed-in user and their log. Changes show at once, are kept on the phone, and are sent to the
// server in order, so logging works in a gym with no signal.

import { useSyncExternalStore } from 'react';
import type { Build, Entry, Sex, User, Weight } from '../shared';
import { ApiError, api } from './api';
import { addDays, today, weekStart } from './dates';
import { deriveKey } from './password';

type Change = { id: string; entry: Entry | null }; // null means deleted

interface Saved {
  user: User;
  entries: Entry[];
  pending: Change[];
  weights?: Weight[];
}

interface State {
  status: 'loading' | 'signed-out' | 'signed-in';
  user: User | null;
  entries: Entry[];
  pending: number;
  weights: Weight[];
}

const KEY = 'aurafit:v1';
const WEEKS_KEPT = 53;

let saved: Saved | null = null;
let state: State = { status: 'loading', user: null, entries: [], pending: 0, weights: [] };
const listeners = new Set<() => void>();

function publish(status: State['status']) {
  state = { status, user: saved?.user ?? null, entries: saved?.entries ?? [], pending: saved?.pending.length ?? 0, weights: saved?.weights ?? [] };
  try {
    if (saved) localStorage.setItem(KEY, JSON.stringify(saved));
    else localStorage.removeItem(KEY);
  } catch {
    // Storage is full or blocked. The app still works online.
  }
  listeners.forEach((l) => l());
}

const apply = (entries: Entry[], c: Change) => {
  const rest = entries.filter((e) => e.id !== c.id);
  return c.entry ? [...rest, c.entry] : rest;
};

export function useStore() {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => state,
  );
}

/** Keeps changes that were never sent, so they survive an expired session until the same user returns. */
function signedOut() {
  saved = saved?.pending.length ? { ...saved, entries: [] } : null;
  publish('signed-out');
}

let syncing: Promise<void> | null = null;

/** Sends waiting changes, then loads the latest log. */
export function sync(): Promise<void> {
  syncing ??= runSync().then((done) => {
    syncing = null;
    // Something was logged while the last request was on its way.
    if (done && saved?.pending.length) return sync();
  });
  return syncing;
}

/** Returns true when it finished without an error. */
async function runSync(): Promise<boolean> {
  try {
    while (saved?.pending.length) {
      const change = saved.pending[0];
      try {
        if (change.entry) await api('PUT', `/entries/${change.id}`, change.entry);
        else await api('DELETE', `/entries/${change.id}`);
      } catch (err) {
        // A change the server will never accept must not block the ones after it.
        if (!(err instanceof ApiError) || err.status !== 400) throw err;
      }
      if (!saved) return false;
      saved = { ...saved, pending: saved.pending.filter((c) => c !== change) };
      publish('signed-in');
    }
    const { user } = await api<{ user: User }>('GET', '/me');
    const from = addDays(weekStart(today()), -7 * WEEKS_KEPT);
    const [{ entries }, { weights }] = await Promise.all([
      api<{ entries: Entry[] }>('GET', `/entries?from=${from}`),
      api<{ weights: Weight[] }>('GET', `/weights?from=${from}`),
    ]);
    // A different account signed in on this device, or changes were made while loading.
    const pending: Change[] = saved && saved.user.id === user.id ? saved.pending : [];
    saved = { user, entries: pending.reduce(apply, entries), pending, weights };
    publish('signed-in');
    return true;
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) signedOut();
    else publish(saved ? 'signed-in' : 'signed-out');
    return false;
  }
}

export function start() {
  try {
    saved = JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch {
    saved = null;
  }
  if (saved) publish('signed-in');
  void sync();
  window.addEventListener('online', () => void sync());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && saved) void sync();
  });
}

async function enter(user: User) {
  const pending = saved?.user.id === user.id ? saved.pending : [];
  saved = { user, entries: pending.reduce(apply, []), pending };
  publish('signed-in');
  await sync();
}

export async function signUp(name: string, username: string, password: string, body: { sex: Sex; build: Build }) {
  const { user } = await api<{ user: User }>('POST', '/signup', { name, username, ...body, key: await deriveKey(username, password) });
  await enter(user);
}

export async function signIn(username: string, password: string) {
  const { user } = await api<{ user: User }>('POST', '/login', { username, key: await deriveKey(username, password) });
  await enter(user);
}

export async function signOut() {
  await sync();
  if (saved?.pending.length) throw new ApiError(0, 'Some workouts are not saved online yet. Connect to the internet, then sign out.');
  await api('POST', '/logout');
  signedOut();
}

export async function changePassword(current: string, next: string) {
  const username = saved!.user.username;
  await api('POST', '/password', { key: await deriveKey(username, current), newKey: await deriveKey(username, next) });
}

export async function updateMe(patch: { name?: string; weeklyGoal?: number; sex?: Sex; build?: Build }) {
  const { user } = await api<{ user: User }>('PATCH', '/me', patch);
  if (!saved) return;
  saved = { ...saved, user };
  publish('signed-in');
}

function setWeights(day: string, add: Weight[]) {
  if (!saved) return;
  const rest = (saved.weights ?? []).filter((w) => w.day !== day);
  saved = { ...saved, weights: [...rest, ...add].sort((a, b) => a.day.localeCompare(b.day)) };
  publish('signed-in');
}

export async function saveWeight(day: string, kg: number) {
  const { weight } = await api<{ weight: Weight }>('PUT', `/weights/${day}`, { kg });
  setWeights(day, [weight]);
}

export async function deleteWeight(day: string) {
  await api('DELETE', `/weights/${day}`);
  setWeights(day, []);
}

function change(c: Change) {
  if (!saved) return;
  saved = { ...saved, entries: apply(saved.entries, c), pending: [...saved.pending, c] };
  publish('signed-in');
  void sync();
}

export const saveEntry = (entry: Entry) => change({ id: entry.id, entry });
export const deleteEntry = (id: string) => change({ id, entry: null });
