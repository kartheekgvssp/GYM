import { RotateCw } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Build, Entry, Sex, User } from '../shared';
import type { Look } from '../figure/figure';
import { bodyNews, bodyOn } from '../lib/body';
import { addDays, today, weekName, weekStart } from '../lib/dates';
import { updateMe } from '../lib/store';
import { Segmented } from './ui';

const SEX_OPTIONS: { id: Sex; label: string }[] = [
  { id: 'male', label: 'Male' },
  { id: 'female', label: 'Female' },
];
const BUILD_OPTIONS: { id: Build; label: string }[] = [
  { id: 'slim', label: 'Slim' },
  { id: 'average', label: 'Average' },
  { id: 'bulky', label: 'Bulky' },
];

interface Choice {
  sex: Sex | null;
  build: Build | null;
  onSex: (v: Sex) => void;
  onBuild: (v: Build) => void;
}

export function BodyChoice({ sex, build, onSex, onBuild }: Choice) {
  return (
    <>
      <div className="choice">
        <span>Body</span>
        <Segmented label="Body" options={SEX_OPTIONS} value={sex} onChange={onSex} />
      </div>
      <div className="choice">
        <span>Starting body</span>
        <Segmented label="Starting body" options={BUILD_OPTIONS} value={build} onChange={onBuild} />
      </div>
    </>
  );
}

export function BodyCard({ user, entries, start }: { user: User; entries: Entry[]; start: string }) {
  const [when, setWhen] = useState<'now' | 'first'>('now');
  const now = today();
  const isThisWeek = start === weekStart(now);
  const end = isThisWeek ? now : addDays(start, 6);
  const { sex, build } = user;
  const state = useMemo(() => (build ? bodyOn(entries, end, start, build) : null), [entries, end, start, build]);
  const look = useMemo<Look | null>(() => {
    if (!sex || !build || !state) return null;
    const { shape, size, glow } = when === 'now' ? state : bodyOn([], end, start, build);
    return { sex, build, shape, size, glow };
  }, [sex, build, state, when, end, start]);

  return (
    <section>
      <div className="section-top">
        <h2>Your body</h2>
        <span className="muted">{weekName(start)}</span>
      </div>
      <div className={look ? 'card body-card' : 'card'}>
        {look && state ? (
          <>
            <Segmented
              label="Compare"
              value={when}
              onChange={setWhen}
              options={[
                { id: 'first', label: 'Day 1' },
                { id: 'now', label: isThisWeek ? 'Now' : 'That week' },
              ]}
            />
            <BodyPicture look={look} label={when === 'now' ? bodyNews(state) : 'Your body on day 1'} />
            <p className="body-news">{when === 'now' ? bodyNews(state) : 'This is where you started.'}</p>
            <p className="hint center">Orange shows what you trained that week. This follows your workouts, not your real body.</p>
          </>
        ) : (
          <ChooseBody user={user} />
        )}
      </div>
    </section>
  );
}

function ChooseBody({ user }: { user: User }) {
  const [sex, setSex] = useState<Sex | null>(user.sex ?? null);
  const [build, setBuild] = useState<Build | null>(user.build ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    if (!sex || !build) return setError('Choose one from each row.');
    setBusy(true);
    setError('');
    try {
      await updateMe({ sex, build });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <p className="muted">Pick the body closest to yours. It builds muscle as you train, and loses it when you stop.</p>
      <BodyChoice sex={sex} build={build} onSex={setSex} onBuild={setBuild} />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="button" onClick={save} disabled={busy}>
        Show my body
      </button>
    </div>
  );
}

type Figure = ReturnType<(typeof import('../figure/figure'))['getFigure']>;

function BodyPicture({ look, label }: { look: Look; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [figure, setFigure] = useState<Figure | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [tries, setTries] = useState(0);
  const angle = useRef(0.3);
  const drag = useRef<number | null>(null);

  // Put the shared canvas in this box, and keep it the same size.
  useEffect(() => {
    let left = false;
    let watch: ResizeObserver | undefined;
    let shown: Figure | undefined;
    import('../figure/figure')
      .then(({ getFigure }) => {
        if (left || !box.current) return;
        const f = getFigure();
        shown = f;
        const el = box.current;
        el.prepend(f.canvas);
        f.turnTo(angle.current);
        watch = new ResizeObserver(() => el.clientWidth && f.resize(el.clientWidth, el.clientHeight));
        watch.observe(el);
        setFigure(f);
      })
      .catch(() => !left && setStatus('failed'));
    return () => {
      left = true;
      watch?.disconnect();
      shown?.canvas.remove();
    };
  }, [tries]);

  useEffect(() => {
    if (!figure) return;
    let left = false;
    figure
      .show(look)
      .then((done) => done && !left && setStatus('ready'))
      .catch(() => !left && setStatus('failed'));
    return () => {
      left = true;
    };
  }, [figure, look, tries]);

  function turn(by: number) {
    angle.current += by;
    figure?.turnTo(angle.current);
  }

  return (
    <div
      ref={box}
      className={status === 'ready' ? 'body-picture ready' : 'body-picture'}
      role="img"
      aria-label={label}
      onPointerDown={(e) => {
        drag.current = e.clientX;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (drag.current === null) return;
        turn((e.clientX - drag.current) * 0.012);
        drag.current = e.clientX;
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
    >
      {status === 'loading' && (
        <span className="center-note">
          <span className="spinner" /> Drawing your body…
        </span>
      )}
      {status === 'failed' && (
        <span className="center-note">
          Your body could not be drawn.
          <button
            className="text-button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => {
              setStatus('loading');
              setTries(tries + 1);
            }}
          >
            Try again
          </button>
        </span>
      )}
      {status === 'ready' && (
        <button className="round" onPointerDown={(e) => e.stopPropagation()} onClick={() => turn(Math.PI)} aria-label="Turn around">
          <RotateCw size={20} aria-hidden />
        </button>
      )}
    </div>
  );
}
