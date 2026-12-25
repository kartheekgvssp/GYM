import { Plus, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { pictureOf } from '../data/demos';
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

export function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: { id: T; label: string }[]; value: T | null; onChange: (v: T) => void }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button type="button" key={o.id} aria-pressed={o.id === value} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function MuscleLine({ muscle, secondary }: { muscle: Muscle; secondary: Muscle[] }) {
  return (
    <p className="muscle-line">
      <b>{MUSCLES[muscle].label}</b>
      {secondary.length > 0 && ` with ${secondary.map((m) => MUSCLES[m].label.toLowerCase()).join(', ')}`}
    </p>
  );
}

/** The moving demo of an exercise, or a still body with its main muscle lit when there is no demo yet. */
export function Demo({ v }: { v: Pick<Variation, 'name' | 'muscle'> }) {
  const { moving, still } = pictureOf(v);
  return (
    <picture className="demo">
      {moving && <source srcSet={moving} media="(prefers-reduced-motion: no-preference)" />}
      <img src={still} width="440" height="440" loading="lazy" alt="" />
    </picture>
  );
}

function VariationSheet({ v, onLog, onClose }: { v: Variation; onLog: () => void; onClose: () => void }) {
  return (
    <Sheet title={v.name} onClose={onClose}>
      <Demo v={v} />
      <p className="variation-facts">
        {v.level}
        {v.suggestion && ` · ${v.suggestion}`}
      </p>
      <MuscleLine muscle={v.muscle} secondary={v.secondary} />
      <ol className="steps">
        {v.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <button className="button" onClick={onLog}>
        <Plus size={18} aria-hidden /> Log this
      </button>
    </Sheet>
  );
}

export function EquipmentView({ equipment, onLog }: { equipment: Equipment; onLog: (v: Variation) => void }) {
  const muscles = [...new Set(equipment.variations.map((v) => v.muscle))];
  const [open, setOpen] = useState<Variation | null>(null);
  const [only, setOnly] = useState<Muscle | 'all'>('all');
  const shown = equipment.variations.filter((v) => only === 'all' || v.muscle === only);
  return (
    <>
      <p className="lead">{equipment.about}</p>
      {muscles.length > 1 && (
        <div className="chips scroll" role="group" aria-label="Main muscle">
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
      <ul className="demo-grid">
        {shown.map((v) => (
          <li key={v.name}>
            <button onClick={() => setOpen(v)}>
              <Demo v={v} />
              <strong>{v.name}</strong>
              <small>{v.suggestion || MUSCLES[v.muscle].label}</small>
            </button>
          </li>
        ))}
      </ul>
      {open && (
        <VariationSheet
          v={open}
          onClose={() => setOpen(null)}
          onLog={() => {
            setOpen(null);
            onLog(open);
          }}
        />
      )}
    </>
  );
}
