import { useCallback, useEffect, useState } from 'react';
import type { Entry, User, Weight } from './shared';
import { Auth } from './components/Auth';
import { Home } from './components/Home';
import { LogSheet, type Draft } from './components/LogSheet';
import { LogTab } from './components/LogTab';
import { Profile } from './components/Profile';
import { Scanner } from './components/Scanner';
import { TabBar, type Tab } from './components/TabBar';
import { Toast } from './components/ui';
import { today } from './lib/dates';
import { useStore } from './lib/store';

export default function App() {
  const { status, user, entries, pending, weights } = useStore();
  if (status === 'loading') return <div className="splash" aria-label="Loading" />;
  if (status === 'signed-out' || !user) return <Auth />;
  // Signing in always lands on Home with nothing left over from another account.
  return <SignedIn key={user.id} user={user} entries={entries} pending={pending} weights={weights} />;
}

function SignedIn({ user, entries, pending, weights }: { user: User; entries: Entry[]; pending: number; weights: Weight[] }) {
  const [tab, setTab] = useState<Tab>('home');
  const [day, setDay] = useState(today);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [toast, setToast] = useState('');
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  const hideToast = useCallback(() => setToast(''), []);

  function go(next: Tab) {
    // The scanner always logs to today. Opening Log from the footer starts at today too.
    if (next !== tab) setDay(today());
    setTab(next);
    window.scrollTo(0, 0);
  }

  const edit = (entry: Entry) => setDraft({ entry, day: entry.day });

  return (
    <div className="app">
      <main key={tab}>
        {tab === 'home' && (
          <Home
            user={user}
            entries={entries}
            day={day}
            onDay={setDay}
            onEdit={edit}
            onAdd={() => {
              setTab('log');
              window.scrollTo(0, 0);
            }}
          />
        )}
        {tab === 'log' && <LogTab entries={entries} day={day} onDay={setDay} onPick={setDraft} onEdit={edit} />}
        {tab === 'scan' && <Scanner onPick={(exercise) => setDraft({ exercise, day: today() })} />}
        {tab === 'profile' && <Profile user={user} weights={weights} pending={pending} />}
      </main>
      <TabBar tab={tab} onTab={go} />
      {draft && <LogSheet draft={draft} entries={entries} onClose={() => setDraft(null)} onDone={setToast} />}
      <Toast text={toast} onDone={hideToast} />
    </div>
  );
}
