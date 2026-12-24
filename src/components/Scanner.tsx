import { ChevronRight, ImageUp, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Equipment, ScanResult, Variation } from '../shared';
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
  const [problem, setProblem] = useState('');
  const [open, setOpen] = useState<Equipment | null>(null);
  const [recent, setRecent] = useState(readRecent);

  const live = !photo && !open;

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

  async function scan(image: string) {
    setPhoto(image);
    setProblem('');
    setBusy(true);
    try {
      const result = await api<ScanResult>('POST', '/scan', { image }, 130_000);
      if (result.found) {
        const next = [result.equipment, ...recent.filter((r) => r.name.toLowerCase() !== result.equipment.name.toLowerCase())].slice(0, 12);
        setRecent(next);
        try {
          localStorage.setItem(RECENT_KEY, JSON.stringify(next));
        } catch {
          // Storage is full. The result still shows.
        }
        setOpen(result.equipment);
        window.scrollTo(0, 0);
      } else {
        setProblem(`That looks like ${result.seen}, not gym equipment. Try again with the whole machine in view.`);
      }
    } catch (err) {
      setProblem((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function pickFile(f?: File) {
    if (!f) return;
    try {
      await scan(shrink(await createImageBitmap(f)));
    } catch {
      setProblem('That photo could not be opened. Try another one.');
    }
  }

  function reset() {
    setOpen(null);
    setPhoto('');
    setProblem('');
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
        <EquipmentView equipment={open} onLog={onPick} />
        <button className="button quiet again" onClick={reset}>
          <RotateCcw size={18} aria-hidden /> Back to scanner
        </button>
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

      {problem && (
        <p className="card error" role="alert">
          {problem}
        </p>
      )}
      <p className="scan-hint" role="status">
        {busy ? 'Finding exercises for this equipment…' : photo ? '' : 'Fit the whole machine in the frame.'}
      </p>

      {photo && !busy && (
        <button className="button" onClick={reset}>
          <RotateCcw size={18} aria-hidden /> Try again
        </button>
      )}
      {picker}

      {recent.length > 0 && <EquipmentList title="Your scans" items={recent} onOpen={setOpen} />}
      <EquipmentList title="Find it without scanning" items={EQUIPMENT} onOpen={setOpen} />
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
