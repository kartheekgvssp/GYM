import { Check, Minus, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { GROUPS, METRICS, MUSCLES, MUSCLE_IDS, type Entry, type Metric, type Muscle } from '../shared';
import { EXERCISES } from '../data/library';
import { dayName } from '../lib/dates';
import { formatSet } from '../lib/stats';
import { deleteEntry, saveEntry } from '../lib/store';
import { Segmented, Sheet } from './ui';

export interface Exercise {
  name: string;
  muscle: Muscle;
  secondary: Muscle[];
  metric: Metric;
}

/** What the sheet opens with: an entry to edit, a chosen exercise, or neither to type one. */
export interface Draft {
  day: string;
  entry?: Entry;
  exercise?: Exercise;
  name?: string;
}

interface Row {
  amount: string;
  kg: string;
}

const UNIT = { reps: 'Reps', seconds: 'Seconds', minutes: 'Minutes' };
const START = { reps: '10', seconds: '30', minutes: '20' };
const STEP = { reps: 1, seconds: 5, minutes: 1 };

const EMPTY: Row = { amount: '', kg: '' };

const toRows = (e: Entry): Row[] => e.sets.map((s) => ({ amount: String(s.amount), kg: s.kg ? String(s.kg) : '' }));
const toNumber = (v: string) => Number(v.trim().replace(',', '.') || 0);

export function LogSheet({ draft, entries, onClose, onDone }: { draft: Draft; entries: Entry[]; onClose: () => void; onDone: (message: string) => void }) {
  const { entry, day } = draft;
  const fixed = entry ? { name: entry.exercise, muscle: entry.muscle, secondary: entry.secondary, metric: entry.metric } : draft.exercise;

  const [name, setName] = useState(draft.name ?? '');
  const [muscle, setMuscle] = useState<Muscle | ''>('');
  const [metric, setMetric] = useState<Metric>(fixed?.metric ?? 'reps');
  const exerciseName = (fixed?.name ?? name).trim();

  const last = entries
    .filter((e) => e.id !== entry?.id && e.exercise.toLowerCase() === exerciseName.toLowerCase() && e.metric === metric && e.day <= day)
    .sort((a, b) => b.day.localeCompare(a.day) || b.createdAt - a.createdAt)[0];

  const [rows, setRows] = useState<Row[]>(() => (entry ? toRows(entry) : [EMPTY]));
  const untouched = rows.every((r) => !r.amount && !r.kg);

  // Muscles offered as buttons: this exercise's own, plus any already saved on the entry.
  const listed = EXERCISES.find((e) => e.name.toLowerCase() === exerciseName.toLowerCase());
  const choices = fixed ? [...new Set([fixed.muscle, ...fixed.secondary, ...(listed ? [listed.muscle, ...listed.secondary] : [])])] : [];
  const [worked, setWorked] = useState<Muscle[]>(entry ? [entry.muscle, ...entry.secondary] : fixed ? [fixed.muscle] : []);

  const toggleMuscle = (m: Muscle) => setWorked(worked.includes(m) ? worked.filter((x) => x !== m) : choices.filter((x) => x === m || worked.includes(x)));
  const [error, setError] = useState('');

  const update = (i: number, patch: Partial<Row>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  function bump(i: number, field: keyof Row, by: number) {
    // The first tap on an empty box starts at a usual amount instead of 1.
    if (field === 'amount' && !rows[i].amount) return update(i, { amount: START[metric] });
    const next = Math.max(field === 'amount' ? 1 : 0, toNumber(rows[i][field]) + by);
    update(i, { [field]: next ? String(next) : '' });
  }

  function save() {
    const [m, ...others] = fixed ? worked : [muscle];
    if (!exerciseName) return setError('Enter the name of the exercise.');
    if (!m) return setError(fixed ? 'Tap at least one muscle you worked.' : 'Choose the main muscle it works.');
    const blank = rows.findIndex((r) => !r.amount);
    if (blank >= 0) return setError(`Enter the ${UNIT[metric].toLowerCase()} for set ${blank + 1}.`);
    const sets = rows.map((r) => ({ amount: Math.round(toNumber(r.amount)), kg: metric === 'reps' ? toNumber(r.kg) : 0 }));
    if (sets.some((s) => !(s.amount >= 1 && s.amount <= 10000) || !(s.kg >= 0 && s.kg <= 2000))) return setError('Check the numbers in your sets.');
    saveEntry({
      id: entry?.id ?? crypto.randomUUID(),
      day,
      exercise: exerciseName,
      muscle: m,
      secondary: others as Muscle[],
      metric,
      sets,
      createdAt: entry?.createdAt ?? Date.now(),
    });
    navigator.vibrate?.(20);
    onDone(entry ? 'Changes saved' : `${exerciseName} logged`);
    onClose();
  }

  return (
    <Sheet title={entry ? 'Edit workout' : fixed ? 'Log workout' : 'Type my own'} onClose={onClose}>
      <div className="sheet-scroll" onChange={() => setError('')}>
        {fixed ? (
          <>
            <h3>{fixed.name}</h3>
            <div className="muscle-pick" role="group" aria-label="Muscles you worked">
              <p className="hint">{choices.length > 1 ? 'Muscles you worked. Tap to add or remove.' : 'Muscle you worked'}</p>
              <div className="chips">
                {choices.map((m) => (
                  <button key={m} aria-pressed={worked.includes(m)} onClick={() => (setError(''), toggleMuscle(m))}>
                    {worked.includes(m) && <Check size={16} aria-hidden />}
                    {MUSCLES[m].label}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <>
            <label>
              Exercise
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="For example, sled push" />
            </label>
            <label>
              Main muscle
              <select value={muscle} onChange={(e) => setMuscle(e.target.value as Muscle)}>
                <option value="" disabled>
                  Choose one
                </option>
                {GROUPS.map((g) => (
                  <optgroup key={g} label={g}>
                    {MUSCLE_IDS.filter((m) => MUSCLES[m].group === g).map((m) => (
                      <option key={m} value={m}>
                        {MUSCLES[m].label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <Segmented
              label="Count in"
              value={metric}
              onChange={(m) => {
                setMetric(m);
                setRows([EMPTY]);
              }}
              options={METRICS.map((id) => ({ id, label: UNIT[id] }))}
            />
          </>
        )}

        <p className="hint">Day: {dayName(day)}</p>
        {last && !entry && untouched && (
          <div className="last-time">
            <p>
              <b>{dayName(last.day)}</b>
              {last.sets.map((_, i) => formatSet(last, i)).join(', ')}
            </p>
            <button className="text-button" onClick={() => setRows(toRows(last))}>
              Use these
            </button>
          </div>
        )}

        <ol className="set-rows">
          {rows.map((r, i) => (
            <li key={i}>
              <span className="set-number">Set {i + 1}</span>
              <Stepper label={UNIT[metric]} set={i + 1} value={r.amount} placeholder="0" onChange={(amount) => update(i, { amount })} onBump={(d) => bump(i, 'amount', d * STEP[metric])} />
              {metric === 'reps' && <Stepper label="kg" set={i + 1} value={r.kg} placeholder="0" onChange={(kg) => update(i, { kg })} onBump={(d) => bump(i, 'kg', d * 2.5)} />}
              <button className="remove" onClick={() => setRows(rows.filter((_, j) => j !== i))} disabled={rows.length === 1} aria-label={`Remove set ${i + 1}`}>
                <X size={18} aria-hidden />
              </button>
            </li>
          ))}
        </ol>
        <button className="button quiet" onClick={() => setRows([...rows, { ...rows[rows.length - 1] }])} disabled={rows.length >= 30}>
          <Plus size={18} aria-hidden /> Add set
        </button>
      </div>
      <footer>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="button" onClick={save}>
          {entry ? 'Save changes' : 'Save workout'}
        </button>
        {entry && (
          <button
            className="button danger"
            onClick={() => {
              deleteEntry(entry.id);
              onDone('Workout deleted');
              onClose();
            }}
          >
            <Trash2 size={18} aria-hidden /> Delete
          </button>
        )}
      </footer>
    </Sheet>
  );
}

function Stepper({ label, set, value, placeholder, onChange, onBump }: { label: string; set: number; value: string; placeholder?: string; onChange: (v: string) => void; onBump: (direction: 1 | -1) => void }) {
  return (
    <div className="stepper">
      <button onClick={() => onBump(-1)} aria-label={`Less ${label}, set ${set}`}>
        <Minus size={18} aria-hidden />
      </button>
      <label>
        <input inputMode="decimal" value={value} placeholder={placeholder} onFocus={(e) => e.target.select()} onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, '').slice(0, 7))} aria-label={`${label}, set ${set}`} />
        <small>{label}</small>
      </label>
      <button onClick={() => onBump(1)} aria-label={`More ${label}, set ${set}`}>
        <Plus size={18} aria-hidden />
      </button>
    </div>
  );
}
