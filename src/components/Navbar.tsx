import { Link, useLocation } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { User } from '../lib/types';
import { BackButton } from './BackButton';
import { LanguageSwitcher } from './LanguageSwitcher';
import { MessChatbot } from './MessChatbot';
import { NotificationBell } from './NotificationBell';

interface NavbarProps {
  user: User;
  onMarkAllRead: () => void;
  onLogout: () => void;
}

export function Navbar({ user, onMarkAllRead, onLogout }: NavbarProps) {
  const location = useLocation();
  const { t } = useLanguage();
  const base = `/m/${user.mess_id}`;
  const isHome = location.pathname === base;

  const links = [
    { to: base, label: t('Plan', 'प्लान'), exact: true },
    { to: `${base}/entry`, label: t('Daily Entry', 'आज का हिसाब') },
    { to: `${base}/dashboard`, label: t('Dashboard', 'डैशबोर्ड') },
    { to: `${base}/insights`, label: t('Patterns', 'पैटर्न') },
    { to: `${base}/history`, label: t('History', 'इतिहास') },
  ];

  const isActive = (to: string, exact?: boolean) => {
    if (exact) return location.pathname === to;
    return location.pathname.startsWith(to);
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-6">
          <div className="flex items-center gap-2 min-w-0">
            <BackButton fallbackTo={isHome ? '/' : base} />
            <Link
              to={base}
              className="text-sm sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap truncate max-w-[130px] sm:max-w-[220px]"
            >
              {user.mess_name}
            </Link>
          </div>

          <nav className="hidden md:flex items-center gap-5 text-sm font-medium">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  isActive(l.to, l.exact)
                    ? 'border-indigo-600 text-indigo-700 font-semibold'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden lg:inline text-xs font-mono-num text-slate-500 whitespace-nowrap">
              {t('Code', 'कोड')}: {user.mess_id}
            </span>
            <LanguageSwitcher />
            <NotificationBell
              notifications={user.notifications}
              onMarkAllRead={onMarkAllRead}
            />
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('Logout', 'लॉगआउट')}</span>
            </button>
          </div>
        </div>
      </header>
      <MessChatbot messId={user.mess_id} messName={user.mess_name} />
    </>
  );
}
