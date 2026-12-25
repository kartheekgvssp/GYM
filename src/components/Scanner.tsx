import { ChevronRight, ImageUp, Plus, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Equipment, Look, Variation } from '../shared';
import { EQUIPMENT } from '../data/library';
import { api } from '../lib/api';
import { shrink } from '../lib/photo';
import { EquipmentView } from './ui';

const RECENT_KEY = 'aurafit:scans';

function readRecent(): Equipment[] {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function Scanner({ onPick }: { onPick: (v: Variation) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [camera, setCamera] = useState<'starting' | 'on' | 'off'>('starting');
  const [photo, setPhoto] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<{ title: string; text: string } | null>(null);
  const [finding, setFinding] = useState(false);
  const [findError, setFindError] = useState('');
  const [open, setOpen] = useState<Equipment | null>(null);
  const [recent, setRecent] = useState(readRecent);

  const live = !photo && !open;
  // Answers that arrive after the person has moved on are dropped.
  const turn = useRef(0);

  useEffect(() => {
    if (!live) return;
    let stream: MediaStream | undefined;
    let left = false;
    setCamera('starting');
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false });
        if (left || !video.current) return stream.getTracks().forEach((t) => t.stop());
        video.current.srcObject = stream;
        await video.current.play();
        setCamera('on');
      } catch {
        if (!left) setCamera('off');
      }
    })();
    return () => {
      left = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [live]);

  function remember(e: Equipment) {
    setRecent((old) => {
      const next = [e, ...old.filter((x) => x.name.toLowerCase() !== e.name.toLowerCase())].slice(0, 12);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // Storage is full. The result still shows.
      }
      return next;
    });
  }

  function show(e: Equipment) {
    turn.current++;
    setFinding(false);
    setFindError('');
    setOpen(e);
    window.scrollTo(0, 0);
  }

  async function scan(image: string) {
    const mine = ++turn.current;
    setPhoto(image);
    setProblem(null);
    setBusy(true);
    try {
      const look = await api<Look>('POST', '/scan', { image }, 35_000);
      if (mine !== turn.current) return;
      if (!look.found) {
        setProblem({ title: 'Not gym equipment', text: `This looks like: ${look.seen}. Point the camera at a machine or weights and try again.` });
        return;
      }
      const listed = EQUIPMENT.find((e) => e.name === look.listed);
      if (listed) {
        remember(listed);
        show(listed);
      } else {
        const found = { name: look.name, about: '', variations: [] };
        show(found);
        void findMore(found);
      }
    } catch (err) {
      if (mine === turn.current) setProblem({ title: 'The scan did not work', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  /** Asks for exercises that are not on the page yet. */
  async function findMore(e: Equipment) {
    const mine = turn.current;
    setFinding(true);
    setFindError('');
    try {
      const more = await api<{ about: string; variations: Variation[] }>('POST', '/variations', { name: e.name, known: e.variations.map((v) => v.name) }, 80_000);
      if (mine !== turn.current) return;
      const names = new Set(e.variations.map((v) => v.name.toLowerCase()));
      const added = more.variations.filter((v) => !names.has(v.name.toLowerCase()));
      const next = { name: e.name, about: e.about || more.about, variations: [...e.variations, ...added] };
      setOpen(next);
      remember(next);
      if (!added.length) setFindError('No more exercises found for this equipment.');
    } catch (err) {
      if (mine === turn.current) setFindError((err as Error).message);
    } finally {
      if (mine === turn.current) setFinding(false);
    }
  }

  async function pickFile(f?: File) {
    if (!f) return;
    try {
      await scan(shrink(await createImageBitmap(f)));
    } catch {
      setProblem({ title: 'That photo could not be opened', text: 'Try another one.' });
    }
  }

  function reset() {
    turn.current++;
    setOpen(null);
    setPhoto('');
    setProblem(null);
    setBusy(false);
    window.scrollTo(0, 0);
  }

  const picker = (
    <input
      ref={file}
      type="file"
      accept="image/*"
      hidden
      onChange={(e) => {
        void pickFile(e.target.files?.[0]);
        e.target.value = '';
      }}
    />
  );

  if (open) {
    return (
      <>
        <header className="page-top">
          <h1>{open.name}</h1>
        </header>
        {photo && <img className="result-photo" src={photo} alt="Your photo" />}
        <button className="text-button" onClick={reset}>
          <RotateCcw size={17} aria-hidden /> {photo ? 'Not right? Scan again' : 'Back to scanner'}
        </button>
        {open.variations.length > 0 && <EquipmentView equipment={open} onLog={onPick} />}
        {finding && (
          <p className="card finding" role="status">
            <span className="spinner" /> Finding {open.variations.length ? 'more ' : ''}exercises…
          </p>
        )}
        {findError && (
          <p className="card error" role="alert">
            {findError}
          </p>
        )}
        {!finding && (
          <button className="button quiet" onClick={() => findMore(open)}>
            <Plus size={18} aria-hidden /> {open.variations.length ? 'Find more exercises' : 'Try again'}
          </button>
        )}
      </>
    );
  }

  return (
    <>
      <header className="page-top">
        <h1>Scan equipment</h1>
      </header>

      <div className={busy ? 'viewfinder busy' : 'viewfinder'}>
        {photo ? <img src={photo} alt="Your photo" /> : <video ref={video} playsInline muted />}
        {!photo && camera !== 'on' && (
          <p>{camera === 'starting' ? 'Starting the camera…' : 'The camera is off or not allowed. Choose a photo instead, or allow the camera in your browser settings.'}</p>
        )}
        <span className="corners" />
        {busy && <span className="beam" />}
        {problem && (
          <div className="scan-problem" role="alert">
            <h2>{problem.title}</h2>
            <p>{problem.text}</p>
            <button className="button" onClick={reset}>
              <RotateCcw size={18} aria-hidden /> Try again
            </button>
          </div>
        )}
        {!photo && (
          <div className="shutter-row">
            <button className="round big" onClick={() => file.current?.click()} aria-label="Choose a photo">
              <ImageUp size={22} aria-hidden />
            </button>
            <button className="shutter" onClick={() => video.current && scan(shrink(video.current))} disabled={camera !== 'on'} aria-label="Scan" />
            <span className="round big ghost" />
          </div>
        )}
      </div>

      <p className="scan-hint" role="status">
        {busy ? 'Checking your photo…' : photo ? '' : 'Fit the whole machine in the frame.'}
      </p>

      {picker}

      {recent.length > 0 && <EquipmentList title="Your scans" items={recent} onOpen={show} />}
      <EquipmentList title="Find it without scanning" items={EQUIPMENT} onOpen={show} />
    </>
  );
}

function EquipmentList({ title, items, onOpen }: { title: string; items: Equipment[]; onOpen: (e: Equipment) => void }) {
  return (
    <section>
      <div className="section-top">
        <h2>{title}</h2>
      </div>
      <ul className="card rows">
        {items.map((e) => (
          <li key={e.name}>
            <button
              className="entry"
              onClick={() => {
                onOpen(e);
                window.scrollTo(0, 0);
              }}
            >
              <span>
                <strong>{e.name}</strong>
                <small>{e.variations.length} exercises</small>
              </span>
              <ChevronRight size={18} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
