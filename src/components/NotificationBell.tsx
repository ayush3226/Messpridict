import { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { NotificationItem } from '../lib/types';
import { timeAgo } from '../lib/utils';

interface NotificationBellProps {
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
}

export function NotificationBell({ notifications, onMarkAllRead }: NotificationBellProps) {
  const { lang, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const sorted = [...notifications].sort(
    (a, b) => new Date(b.sent_at).getTime() - new Date(a.sent_at).getTime()
  );
  const unreadCount = sorted.filter((n) => !n.read).length;

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t('Notifications', 'सूचनाएं')}
        className="relative min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 cursor-pointer"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50/70">
            <span className="text-sm font-semibold text-slate-900">
              {t('Notifications', 'सूचनाएं')}
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700 whitespace-nowrap cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                {t('Mark all read', 'सभी पढ़े गए चिह्नित करें')}
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {sorted.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-slate-500">
                {t('No notifications yet', 'कोई सूचना नहीं है')}
              </div>
            ) : (
              sorted.map((item) => {
                const displayMsg =
                  lang === 'hi' && item.message_hi ? item.message_hi : item.message;
                return (
                  <div
                    key={item.id}
                    className={`px-4 py-3 transition-colors ${
                      item.read ? 'bg-white' : 'bg-indigo-50/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p
                        className={`text-sm leading-snug ${
                          item.read ? 'text-slate-600' : 'text-slate-900 font-medium'
                        }`}
                      >
                        {displayMsg}
                      </p>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-400">
                      <span>{timeAgo(item.sent_at, lang)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.read ? t('Read', 'पढ़ा गया') : t('Unread', 'नया')}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
