import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Bell, Check, CheckCheck } from 'lucide-react';
import { formatDistanceToNow, parseISO } from 'date-fns';
import useNotificationStore from '../store/useNotificationStore.js';

const TYPE_STYLES = {
  info:    'bg-indigo-500/10 border-indigo-500/20 text-indigo-400',
  warning: 'bg-amber-500/10 border-amber-500/20 text-amber-400',
  success: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
  urgent:  'bg-red-500/10 border-red-500/20 text-red-400',
};

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const { notifications, unread, markRead, markAllRead } = useNotificationStore();
  const { t } = useTranslation();

  useEffect(() => {
    const h = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2 rounded-lg text-gray-400 hover:text-white hover:bg-[#1a2235] transition-colors"
      >
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 rounded-full text-[9px] text-white flex items-center justify-center font-bold">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-11 w-80 bg-[#0D1526] border border-[#1e2a3b] rounded-2xl shadow-2xl z-50 animate-slide-in overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#1e2a3b]">
            <span className="text-sm font-semibold text-white">{t('notifications.title')}</span>
            {unread > 0 && (
              <button onClick={markAllRead} className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300">
                <CheckCheck size={12} />
                {t('notifications.markAllRead')}
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-gray-500">{t('notifications.empty')}</div>
            ) : (
              notifications.slice(0, 20).map((n) => (
                <div
                  key={n.id}
                  onClick={() => !n.readAt && markRead(n.id)}
                  className={`px-4 py-3 border-b border-[#1e2a3b] cursor-pointer hover:bg-[#111827] transition-colors ${!n.readAt ? 'bg-indigo-500/5' : ''}`}
                >
                  <div className="flex items-start gap-2.5">
                    <span className={`mt-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase border ${TYPE_STYLES[n.type] || TYPE_STYLES.info}`}>
                      {n.type}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs font-medium truncate ${n.readAt ? 'text-gray-400' : 'text-white'}`}>{n.title}</p>
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.message}</p>
                      <p className="text-[10px] text-gray-600 mt-1">
                        {formatDistanceToNow(parseISO(n.createdAt), { addSuffix: true })}
                        {n.sender && ` · ${n.sender.name}`}
                      </p>
                    </div>
                    {!n.readAt && <div className="w-2 h-2 rounded-full bg-indigo-400 shrink-0 mt-1" />}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
