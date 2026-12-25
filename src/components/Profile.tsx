import { useState, type FormEvent, type PointerEvent } from 'react';
import type { User, Weight } from '../shared';
import { addDays, dayName, shortDate, toDate, toDay, today } from '../lib/dates';
import { changePassword, deleteWeight, saveWeight, signOut, updateMe } from '../lib/store';
import { BodyChoice } from './Body';
import { Sheet } from './ui';

const standalone = matchMedia('(display-mode: standalone)').matches;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);

export function Profile({ user, weights, pending }: { user: User; weights: Weight[]; pending: number }) {
  const [error, setError] = useState('');
  const [sheet, setSheet] = useState<'name' | 'password' | 'weight' | null>(null);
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

      <BodyWeight weights={weights} onAdd={() => setSheet('weight')} />

      <section>
        <div className="section-top">
          <h2>Weekly goal</h2>
          <span className="muted">{user.weeklyGoal ? `${user.weeklyGoal} ${user.weeklyGoal === 1 ? 'day' : 'days'} a week` : 'Not set'}</span>
        </div>
        <div className="card">
          <p className="hint">How many days a week do you want to train? Tap your choice again to clear it.</p>
          <div className="goal-picker" role="group" aria-label="Days a week">
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <button key={n} aria-pressed={n === user.weeklyGoal} onClick={() => run(() => updateMe({ weeklyGoal: n === user.weeklyGoal ? 0 : n }))}>
                {n}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className="section-top">
          <h2>Your starting body</h2>
        </div>
        <div className="card">
          <p className="hint">Home shows this body and changes it as you train.</p>
          <BodyChoice sex={user.sex ?? null} build={user.build ?? null} onSex={(sex) => run(() => updateMe({ sex }))} onBuild={(build) => run(() => updateMe({ build }))} />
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

      {sheet === 'weight' && <WeightSheet weights={weights} onClose={() => setSheet(null)} />}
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

const kg = (n: number) => `${n.toLocaleString(undefined, { maximumFractionDigits: 1 })} kg`;

function BodyWeight({ weights, onAdd }: { weights: Weight[]; onAdd: () => void }) {
  const last = weights[weights.length - 1];
  const recent = weights.filter((w) => w.day >= addDays(today(), -90));
  const first = recent[0];
  const change = last && first ? Math.round((last.kg - first.kg) * 10) / 10 : 0;
  return (
    <section>
      <div className="section-top">
        <h2>Body weight</h2>
        <button className="text-button" onClick={onAdd}>
          {last ? 'Update' : 'Add'}
        </button>
      </div>
      <div className="card">
        {last ? (
          <>
            <p className="figure">
              <b>{kg(last.kg)}</b>
              <span>
                {dayName(last.day)}
                {recent.length > 1 && ` · ${change ? `${kg(Math.abs(change))} ${change > 0 ? 'up' : 'down'}` : 'No change'} since ${shortDate(first.day)}`}
              </span>
            </p>
            {recent.length > 1 && <WeightChart weights={recent} />}
          </>
        ) : (
          <p className="muted">Add your weight now and then to see how it changes as you train.</p>
        )}
      </div>
    </section>
  );
}

function WeightChart({ weights }: { weights: Weight[] }) {
  const [picked, setPicked] = useState<number | null>(null);
  const time = (w: Weight) => toDate(w.day).getTime();
  const from = time(weights[0]);
  const span = time(weights[weights.length - 1]) - from || 1;
  const low = Math.min(...weights.map((w) => w.kg));
  const high = Math.max(...weights.map((w) => w.kg));
  // At least 2 kg of height, so a small wobble does not look like a big change.
  const pad = Math.max(0, 2 - (high - low)) / 2;
  const points = weights.map((w) => ({ x: ((time(w) - from) / span) * 100, y: 100 - ((w.kg - low + pad) / (high - low + pad * 2)) * 100 }));
  const shown = picked !== null ? weights[picked] : null;

  function pick(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 100;
    setPicked(points.reduce((best, p, i) => (Math.abs(p.x - x) < Math.abs(points[best].x - x) ? i : best), 0));
  }

  return (
    <>
      <div className="line-chart" role="img" aria-label={weights.map((w) => `${shortDate(w.day)}: ${kg(w.kg)}`).join(', ')} onPointerDown={pick} onPointerMove={pick} onPointerLeave={() => setPicked(null)}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <polyline points={points.map((p) => `${p.x},${p.y}`).join(' ')} vectorEffect="non-scaling-stroke" />
        </svg>
        <i style={{ left: `${points[picked ?? points.length - 1].x}%`, top: `${points[picked ?? points.length - 1].y}%` }} />
      </div>
      <p className="chart-ends">
        <span>{shown ? `${shortDate(shown.day)}: ${kg(shown.kg)}` : shortDate(weights[0].day)}</span>
        {!shown && <span>{shortDate(weights[weights.length - 1].day)}</span>}
      </p>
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

function WeightSheet({ weights, onClose }: { weights: Weight[]; onClose: () => void }) {
  const now = today();
  const [day, setDay] = useState(now);
  const existing = weights.find((w) => w.day === day);
  const [value, setValue] = useState(existing ? String(existing.kg) : '');
  const { error, busy, onSubmit } = useSubmit(async () => {
    const n = Number(value.trim().replace(',', '.'));
    if (!(n >= 20 && n <= 400)) throw new Error('Enter a weight from 20 to 400 kg.');
    await saveWeight(day, n);
    onClose();
  });
  const remove = useSubmit(async () => {
    await deleteWeight(day);
    onClose();
  });
  return (
    <Sheet title="Body weight" onClose={onClose}>
      <form onSubmit={onSubmit}>
        <label>
          Weight in kg
          <input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} placeholder="For example, 72.5" required />
        </label>
        <label>
          Day
          <input
            type="date"
            value={day}
            max={now}
            onChange={(e) => {
              if (!e.target.value || e.target.value > now) return;
              setDay(e.target.value);
              const saved = weights.find((w) => w.day === e.target.value);
              if (saved) setValue(String(saved.kg));
            }}
          />
        </label>
        {(error || remove.error) && (
          <p className="error" role="alert">
            {error || remove.error}
          </p>
        )}
        <button className="button" disabled={busy}>
          Save
        </button>
        {existing && (
          <button type="button" className="button danger" onClick={remove.onSubmit} disabled={remove.busy}>
            Delete this weight
          </button>
        )}
      </form>
    </Sheet>
  );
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
