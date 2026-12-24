import { ChevronLeft, ChevronRight, PencilLine, Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { GROUPS, MUSCLES, type Entry, type Group } from '../shared';
import { EXERCISES } from '../data/library';
import { addDays, dayName, today } from '../lib/dates';
import { EntryRow } from './EntryRow';
import type { Draft, Exercise } from './LogSheet';

interface Props {
  entries: Entry[];
  day: string;
  onDay: (day: string) => void;
  onPick: (d: Draft) => void;
  onEdit: (e: Entry) => void;
}

type Item = Exercise & { equipment?: string };

export function LogTab({ entries, day, onDay, onPick, onEdit }: Props) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<Group | 'recent' | 'all'>('all');
  const now = today();
  const dayEntries = entries.filter((e) => e.day === day).sort((a, b) => a.createdAt - b.createdAt);

  // Exercises this person has used, newest first. Typed and scanned ones become pickable this way.
  const used = useMemo(() => {
    const map = new Map<string, Item>();
    for (const e of [...entries].sort((a, b) => b.day.localeCompare(a.day) || b.createdAt - a.createdAt)) {
      const key = e.exercise.toLowerCase();
      if (!map.has(key)) map.set(key, { name: e.exercise, muscle: e.muscle, secondary: e.secondary, metric: e.metric });
    }
    return map;
  }, [entries]);

  const all = useMemo<Item[]>(() => {
    const names = new Set(EXERCISES.map((e) => e.name.toLowerCase()));
    return [...[...used].filter(([k]) => !names.has(k)).map(([, v]) => v), ...EXERCISES];
  }, [used]);

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const base = group === 'recent' && !words.length ? [...used.values()] : all;
  const shown = base.filter((e) => {
    if (words.length) {
      const text = `${e.name} ${e.equipment ?? ''} ${MUSCLES[e.muscle].label} ${MUSCLES[e.muscle].group}`.toLowerCase();
      return words.every((w) => text.includes(w));
    }
    return group === 'all' || group === 'recent' || MUSCLES[e.muscle].group === group;
  });

  const chips: { id: typeof group; label: string }[] = [
    { id: 'all', label: 'All' },
    ...(used.size ? [{ id: 'recent' as const, label: 'Recent' }] : []),
    ...GROUPS.map((g) => ({ id: g, label: g })),
  ];

  return (
    <>
      <header className="page-top">
        <h1>Log a workout</h1>
      </header>

      <div className="card day-picker">
        <button className="round" onClick={() => onDay(addDays(day, -1))} aria-label="Day before">
          <ChevronLeft size={20} aria-hidden />
        </button>
        <label>
          {dayName(day)}
          <input type="date" value={day} max={now} onChange={(e) => e.target.value && e.target.value <= now && onDay(e.target.value)} aria-label="Pick a day" />
        </label>
        <button className="round" onClick={() => onDay(addDays(day, 1))} disabled={day >= now} aria-label="Day after">
          <ChevronRight size={20} aria-hidden />
        </button>
      </div>

      {dayEntries.length > 0 && (
        <ul className="card rows">
          {dayEntries.map((e) => (
            <EntryRow key={e.id} entry={e} onEdit={onEdit} />
          ))}
        </ul>
      )}

      <section>
        <div className="section-top">
          <h2>Pick an exercise</h2>
          <button className="text-button" onClick={() => onPick({ day })}>
            <PencilLine size={17} aria-hidden /> Type my own
          </button>
        </div>
        <label className="search">
          <Search size={18} aria-hidden />
          <input type="search" placeholder="Exercise, muscle or machine" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search exercises" />
        </label>
        {!words.length && (
          <div className="chips scroll" role="group" aria-label="Muscle group">
            {chips.map((c) => (
              <button key={c.id} aria-pressed={group === c.id} onClick={() => setGroup(c.id)}>
                {c.label}
              </button>
            ))}
          </div>
        )}
        {shown.length ? (
          <ul className="card rows">
            {shown.map((e) => (
              <li key={`${e.name}|${e.equipment ?? ''}`}>
                <button className="entry" onClick={() => onPick({ exercise: e, day })}>
                  <span>
                    <strong>{e.name}</strong>
                    <small>
                      {MUSCLES[e.muscle].label}
                      {e.equipment && ` · ${e.equipment}`}
                    </small>
                  </span>
                  <Plus size={20} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="card empty">
            <p>No exercise matches “{query.trim()}”.</p>
            <button className="button" onClick={() => onPick({ day, name: query.trim() })}>
              Log it as my own
            </button>
          </div>
        )}
      </section>
    </>
  );
}
