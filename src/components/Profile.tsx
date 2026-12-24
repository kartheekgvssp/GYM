import { useState, type FormEvent } from 'react';
import type { Entry, User } from '../shared';
import { shortDate, toDay } from '../lib/dates';
import { changePassword, signOut, updateMe } from '../lib/store';
import { Sheet } from './ui';

const standalone = matchMedia('(display-mode: standalone)').matches;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);

export function Profile({ user, entries, pending }: { user: User; entries: Entry[]; pending: number }) {
  const [error, setError] = useState('');
  const [sheet, setSheet] = useState<'name' | 'password' | null>(null);
  const [notice, setNotice] = useState('');

  async function run(task: () => Promise<unknown>) {
    setError('');
    try {
      await task();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const joined = new Date(user.createdAt);
  const days = new Set(entries.map((e) => e.day)).size;
  const sets = entries.reduce((n, e) => n + e.sets.length, 0);

  return (
    <>
      <header className="profile-top">
        <span className="avatar" aria-hidden>
          {user.name[0].toUpperCase()}
        </span>
        <h1>{user.name}</h1>
        <p className="muted">
          @{user.username} · Joined {shortDate(toDay(joined))} {joined.getFullYear()}
        </p>
      </header>

      <dl className="card totals">
        <div>
          <dd>{days}</dd>
          <dt>Days trained</dt>
        </div>
        <div>
          <dd>{entries.length}</dd>
          <dt>Exercises</dt>
        </div>
        <div>
          <dd>{sets}</dd>
          <dt>Sets</dt>
        </div>
      </dl>
      <p className="hint center">Last 12 months</p>

      <section>
        <div className="section-top">
          <h2>Weekly goal</h2>
          <span className="muted">
            {user.weeklyGoal} {user.weeklyGoal === 1 ? 'day' : 'days'}
          </span>
        </div>
        <div className="card goal-picker" role="group" aria-label="Days per week">
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <button key={n} aria-pressed={n === user.weeklyGoal} onClick={() => run(() => updateMe({ weeklyGoal: n }))}>
              {n}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <p className="card error" role="alert">
          {error}
        </p>
      )}
      {notice && <p className="card empty">{notice}</p>}
      {pending > 0 && (
        <p className="card empty">
          {pending} {pending === 1 ? 'change is' : 'changes are'} saved on this phone and will upload when you are online.
        </p>
      )}

      <section>
        <ul className="card rows">
          <li>
            <button className="entry" onClick={() => setSheet('name')}>
              <strong>Change name</strong>
            </button>
          </li>
          <li>
            <button className="entry" onClick={() => setSheet('password')}>
              <strong>Change password</strong>
            </button>
          </li>
          <li>
            <button className="entry danger" onClick={() => run(signOut)}>
              <strong>Sign out</strong>
            </button>
          </li>
        </ul>
        {!standalone && isIOS && <p className="hint center">To use AuraFit like an app, tap Share in Safari, then Add to Home Screen.</p>}
      </section>

      {sheet === 'name' && <NameSheet name={user.name} onClose={() => setSheet(null)} />}
      {sheet === 'password' && (
        <PasswordSheet
          onClose={() => setSheet(null)}
          onDone={() => {
            setSheet(null);
            setNotice('Password changed. Other devices have been signed out.');
          }}
        />
      )}
    </>
  );
}

function useSubmit(task: () => Promise<void>) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await task();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }
  return { error, busy, onSubmit };
}

function NameSheet({ name, onClose }: { name: string; onClose: () => void }) {
  const [value, setValue] = useState(name);
  const { error, busy, onSubmit } = useSubmit(async () => {
    await updateMe({ name: value });
    onClose();
  });
  return (
    <Sheet title="Change name" onClose={onClose}>
      <form onSubmit={onSubmit}>
        <label>
          Name
          <input value={value} onChange={(e) => setValue(e.target.value)} maxLength={40} required />
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="button" disabled={busy}>
          Save
        </button>
      </form>
    </Sheet>
  );
}

function PasswordSheet({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const { error, busy, onSubmit } = useSubmit(async () => {
    if (next.length < 8) throw new Error('Use at least 8 characters for the new password.');
    await changePassword(current, next);
    onDone();
  });
  return (
    <Sheet title="Change password" onClose={onClose}>
      <form onSubmit={onSubmit}>
        <label>
          Current password
          <input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" required />
        </label>
        <label>
          New password
          <input type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" required />
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="button" disabled={busy}>
          {busy ? 'One moment…' : 'Change password'}
        </button>
      </form>
    </Sheet>
  );
}
