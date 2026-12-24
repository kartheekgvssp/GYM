import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Entry, User } from '../shared';
import { addDays, dayName, shortDate, today, toDate, weekDays, weekName, weekStart } from '../lib/dates';
import { formatKg, groupSets, lastWeeks, personalBests, weekStreak, weekSummary, type Week } from '../lib/stats';
import { EntryRow } from './EntryRow';
import { Segmented } from './ui';

interface Props {
  user: User;
  entries: Entry[];
  day: string;
  onDay: (day: string) => void;
  onEdit: (e: Entry) => void;
  onAdd: () => void;
}

export function Home({ user, entries, day, onDay, onEdit, onAdd }: Props) {
  const now = today();
  const start = weekStart(day);
  const isThisWeek = start === weekStart(now);
  const week = weekSummary(entries, start);
  const trained = useMemo(() => new Set(entries.map((e) => e.day)), [entries]);
  const dayEntries = entries.filter((e) => e.day === day).sort((a, b) => a.createdAt - b.createdAt);
  const streak = useMemo(() => weekStreak(entries, now, user.weeklyGoal), [entries, now, user.weeklyGoal]);

  function moveWeek(n: number) {
    const target = addDays(day, n * 7);
    onDay(target > now ? now : target);
  }

  return (
    <>
      <header className="page-top">
        <h1>Hi, {user.name.split(' ')[0]}</h1>
      </header>

      <section className="hero">
        <div className="week-nav">
          <button className="round" onClick={() => moveWeek(-1)} aria-label="Previous week">
            <ChevronLeft size={20} aria-hidden />
          </button>
          <h2>{weekName(start)}</h2>
          <button className="round" onClick={() => moveWeek(1)} disabled={isThisWeek} aria-label="Next week">
            <ChevronRight size={20} aria-hidden />
          </button>
        </div>
        <p className="score">
          <b>{week.days}</b> of {user.weeklyGoal} days
        </p>
        <p className="score-note">
          {week.days >= user.weeklyGoal
            ? 'Goal reached.'
            : isThisWeek
              ? `${user.weeklyGoal - week.days} more to reach your weekly goal.`
              : 'Below your weekly goal.'}
          {streak > 1 && ` ${streak} weeks in a row.`}
        </p>
        <div className="days">
          {weekDays(start).map((d) => (
            <button
              key={d}
              className={trained.has(d) ? 'done' : ''}
              aria-pressed={d === day}
              aria-label={`${dayName(d)}${trained.has(d) ? ', trained' : ''}`}
              disabled={d > now}
              onClick={() => onDay(d)}
            >
              <small>{toDate(d).toLocaleDateString(undefined, { weekday: 'narrow' })}</small>
              <span>{toDate(d).getDate()}</span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <div className="section-top">
          <h2>{dayName(day)}</h2>
          <button className="text-button" onClick={onAdd}>
            <Plus size={18} aria-hidden /> Add workout
          </button>
        </div>
        {dayEntries.length ? (
          <ul className="card rows">
            {dayEntries.map((e) => (
              <EntryRow key={e.id} entry={e} onEdit={onEdit} />
            ))}
          </ul>
        ) : (
          <p className="card empty">{day === now ? 'Nothing logged yet today.' : 'Nothing logged on this day.'}</p>
        )}
      </section>

      <Progress entries={entries} now={now} goal={user.weeklyGoal} />
      <Muscles entries={entries} start={start} />
      <Bests entries={entries} />
    </>
  );
}

const METRICS = {
  days: { label: 'Days', format: (n: number) => `${n} ${n === 1 ? 'day' : 'days'}` },
  sets: { label: 'Sets', format: (n: number) => `${n} ${n === 1 ? 'set' : 'sets'}` },
  volume: { label: 'Weight', format: (n: number) => formatKg(n) },
};
type MetricId = keyof typeof METRICS;

function compare(now: Week, before: Week, metric: MetricId) {
  const diff = now[metric] - before[metric];
  if (!diff) return 'Same as last week.';
  return `${METRICS[metric].format(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'} than last week${diff < 0 ? ' so far' : ''}.`;
}

function Progress({ entries, now, goal }: { entries: Entry[]; now: string; goal: number }) {
  const [metric, setMetric] = useState<MetricId>('days');
  const [picked, setPicked] = useState(7);
  const weeks = useMemo(() => lastWeeks(entries, now, 8), [entries, now]);
  const { format } = METRICS[metric];
  const max = Math.max(...weeks.map((w) => w[metric]), metric === 'days' ? goal : 1);
  const week = weeks[picked];
  return (
    <section>
      <div className="section-top">
        <h2>Your progress</h2>
      </div>
      <div className="card">
        <Segmented label="Show" value={metric} onChange={setMetric} options={(Object.keys(METRICS) as MetricId[]).map((id) => ({ id, label: METRICS[id].label }))} />
        <p className="figure">
          <b>{format(week[metric])}</b>
          <span>
            {weekName(week.start)}
            {picked === 7 && (weeks[6].sets > 0 || weeks[7].sets > 0) && ` · ${compare(weeks[7], weeks[6], metric)}`}
          </span>
        </p>
        <div className="bars">
          {metric === 'days' && (
            <span className="goal" style={{ bottom: `calc(24px + (100% - 24px) * ${goal / max})` }}>
              Goal
            </span>
          )}
          {weeks.map((w, i) => (
            <button key={w.start} aria-pressed={i === picked} aria-label={`${weekName(w.start)}: ${format(w[metric])}`} onClick={() => setPicked(i)} onPointerEnter={(e) => e.pointerType === 'mouse' && setPicked(i)}>
              <span className="track">
                <i style={{ height: `${(w[metric] / max) * 100}%` }} />
              </span>
              <small>{i === 7 ? 'Now' : i % 2 ? shortDate(w.start) : ''}</small>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function Muscles({ entries, start }: { entries: Entry[]; start: string }) {
  const groups = groupSets(entries, start);
  const max = groups[0]?.sets ?? 1;
  return (
    <section>
      <div className="section-top">
        <h2>Muscles trained</h2>
        <span className="muted">{weekName(start)}</span>
      </div>
      {groups.length ? (
        <dl className="card muscle-bars">
          {groups.map((g) => (
            <div key={g.group}>
              <dt>{g.group}</dt>
              <dd>
                <i style={{ width: `${(g.sets / max) * 100}%` }} />
                <span>
                  {g.sets} {g.sets === 1 ? 'set' : 'sets'}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="card empty">Log a workout to see which muscles you trained.</p>
      )}
    </section>
  );
}

function Bests({ entries }: { entries: Entry[] }) {
  const bests = useMemo(() => personalBests(entries).slice(0, 5), [entries]);
  if (!bests.length) return null;
  return (
    <section>
      <div className="section-top">
        <h2>Your heaviest sets</h2>
        <span className="muted">Latest first</span>
      </div>
      <ul className="card rows bests">
        {bests.map((b) => (
          <li key={b.exercise}>
            <span>
              <strong>{b.exercise}</strong>
              <small>{dayName(b.day)}</small>
            </span>
            <b>
              {formatKg(b.kg)}
              <small> × {b.reps}</small>
            </b>
          </li>
        ))}
      </ul>
    </section>
  );
}
