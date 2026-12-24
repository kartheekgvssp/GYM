import { House, ScanLine, SquarePen, UserRound } from 'lucide-react';

export type Tab = 'home' | 'log' | 'scan' | 'profile';

const TABS = [
  { id: 'home', label: 'Home', Icon: House },
  { id: 'log', label: 'Log', Icon: SquarePen },
  { id: 'scan', label: 'Scanner', Icon: ScanLine },
  { id: 'profile', label: 'Profile', Icon: UserRound },
] as const;

export function TabBar({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const index = TABS.findIndex((t) => t.id === tab);
  return (
    <nav className="tabbar" aria-label="Main">
      <span className="tabbar-lens" style={{ transform: `translateX(${index * 100}%)` }} />
      {TABS.map(({ id, label, Icon }) => (
        <button key={id} onClick={() => onTab(id)} aria-current={id === tab ? 'page' : undefined}>
          <Icon size={23} strokeWidth={id === tab ? 2.3 : 1.9} aria-hidden />
          {label}
        </button>
      ))}
    </nav>
  );
}
