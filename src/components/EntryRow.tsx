import { ChevronRight } from 'lucide-react';
import { MUSCLES, type Entry } from '../shared';
import { formatSet } from '../lib/stats';

export function EntryRow({ entry, onEdit }: { entry: Entry; onEdit: (e: Entry) => void }) {
  return (
    <li>
      <button className="entry" onClick={() => onEdit(entry)}>
        <span>
          <strong>{entry.exercise}</strong>
          <small>{[entry.muscle, ...entry.secondary.slice(0, 2)].map((m) => MUSCLES[m].label).join(', ')}</small>
          <span className="sets">
            {entry.sets.map((_, i) => (
              <span key={i}>{formatSet(entry, i)}</span>
            ))}
          </span>
        </span>
        <ChevronRight size={18} aria-hidden />
      </button>
    </li>
  );
}
