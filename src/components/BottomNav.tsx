import { Link, useLocation } from 'react-router-dom';
import { Home, PlusSquare, BarChart3, Sparkles, History } from 'lucide-react';
import { useLanguage } from '../lib/i18n';

interface BottomNavProps {
  messId: string;
}

export function BottomNav({ messId }: BottomNavProps) {
  const location = useLocation();
  const { t } = useLanguage();
  const base = `/m/${messId}`;

  const tabs = [
    { to: base, label: t('Home', 'होम'), icon: Home, exact: true },
    { to: `${base}/entry`, label: t('Entry', 'हिसाब'), icon: PlusSquare },
    { to: `${base}/dashboard`, label: t('Stats', 'आँकड़े'), icon: BarChart3 },
    { to: `${base}/insights`, label: t('Patterns', 'पैटर्न'), icon: Sparkles },
    { to: `${base}/history`, label: t('History', 'इतिहास'), icon: History },
  ];

  const isActive = (to: string, exact?: boolean) =>
    exact ? location.pathname === to : location.pathname.startsWith(to);

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200"
    >
      <div className="grid grid-cols-5 h-14">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = isActive(tab.to, tab.exact);
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                active ? 'text-indigo-700' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
              <span className="whitespace-nowrap">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
