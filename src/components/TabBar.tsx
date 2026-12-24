import type { Route } from '../lib/router';
import { go } from '../lib/router';
import { ListIcon, PlusIcon, SlidersIcon } from './Icons';

export function TabBar({ route }: { route: Route }) {
  const tabs = [
    { path: '/', label: 'Products', icon: <ListIcon />, active: route.name === 'home' || route.name === 'product' || route.name === 'edit' },
    { path: '/new', label: 'Add', icon: <PlusIcon />, active: route.name === 'new' },
    { path: '/settings', label: 'Settings', icon: <SlidersIcon />, active: route.name === 'settings' },
  ];
  return (
    <nav className="tabbar" aria-label="Main">
      {tabs.map((t) => (
        <button key={t.path} type="button" className={t.active ? 'tab active' : 'tab'} onClick={() => go(t.path)} aria-current={t.active ? 'page' : undefined}>
          {t.icon}
          <span>{t.label}</span>
        </button>
      ))}
    </nav>
  );
}
