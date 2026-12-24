import { ChevronDown, Plus, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { MUSCLES, type Equipment, type Muscle, type Variation } from '../shared';

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
      el.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="sheet-body">
        <header>
          <h2>{title}</h2>
          <button className="round" onClick={onClose} aria-label="Close">
            <X size={20} aria-hidden />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

export function Toast({ text, onDone }: { text: string; onDone: () => void }) {
  useEffect(() => {
    if (!text) return;
    const t = setTimeout(onDone, 2500);
    return () => clearTimeout(t);
  }, [text, onDone]);
  return (
    <div role="status" className={text ? 'toast show' : 'toast'}>
      {text}
    </div>
  );
}

export function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} aria-pressed={o.id === value} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function MuscleTags({ muscle, secondary }: { muscle: Muscle; secondary: Muscle[] }) {
  return (
    <p className="tags">
      <span className="tag main">{MUSCLES[muscle].label}</span>
      {secondary.map((m) => (
        <span className="tag" key={m}>
          {MUSCLES[m].label}
        </span>
      ))}
    </p>
  );
}

function VariationCard({ v, onLog }: { v: Variation; onLog: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="card variation">
      <button className="variation-top" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>
          <strong>{v.name}</strong>
          <small>
            {v.level}
            {v.suggestion && ` · ${v.suggestion}`}
          </small>
        </span>
        <ChevronDown size={20} className={open ? 'turned' : ''} aria-hidden />
      </button>
      <MuscleTags muscle={v.muscle} secondary={v.secondary} />
      {open && (
        <ol>
          {v.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      )}
      <button className="button quiet" onClick={onLog}>
        <Plus size={18} aria-hidden /> Log this
      </button>
    </li>
  );
}

export function EquipmentView({ equipment, onLog }: { equipment: Equipment; onLog: (v: Variation) => void }) {
  const muscles = [...new Set(equipment.variations.map((v) => v.muscle))];
  const [only, setOnly] = useState<Muscle | 'all'>('all');
  const shown = equipment.variations.filter((v) => only === 'all' || v.muscle === only);
  return (
    <>
      <p className="lead">{equipment.about}</p>
      {muscles.length > 1 && (
        <div className="chips" role="group" aria-label="Main muscle">
          <button aria-pressed={only === 'all'} onClick={() => setOnly('all')}>
            All {equipment.variations.length}
          </button>
          {muscles.map((m) => (
            <button key={m} aria-pressed={only === m} onClick={() => setOnly(m)}>
              {MUSCLES[m].label}
            </button>
          ))}
        </div>
      )}
      <ul className="stack">
        {shown.map((v) => (
          <VariationCard key={v.name} v={v} onLog={() => onLog(v)} />
        ))}
      </ul>
    </>
  );
}
