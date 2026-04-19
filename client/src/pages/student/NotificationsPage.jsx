import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Bell, CheckCheck } from 'lucide-react';
import { formatDistanceToNow, parseISO } from 'date-fns';
import useNotificationStore from '../../store/useNotificationStore.js';
import Avatar from '../../components/Avatar.jsx';

const TYPE_STYLES = {
  info:    { bg: 'bg-indigo-500/8 border-indigo-500/20',  badge: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/20',  dot: 'bg-indigo-400' },
  warning: { bg: 'bg-amber-500/8 border-amber-500/20',    badge: 'bg-amber-500/15 text-amber-400 border-amber-500/20',    dot: 'bg-amber-400' },
  success: { bg: 'bg-emerald-500/8 border-emerald-500/20',badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20',dot: 'bg-emerald-400' },
  urgent:  { bg: 'bg-red-500/8 border-red-500/20',        badge: 'bg-red-500/15 text-red-400 border-red-500/20',          dot: 'bg-red-400' },
};

export default function NotificationsPage() {
  const { t } = useTranslation();
  const { notifications, unread, fetch, markRead, markAllRead } = useNotificationStore();

  useEffect(() => { fetch(); }, []);

  return (
    <div className="max-w-2xl space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-3xl text-white">{t('notifications.title')}</h1>
          <p className="text-gray-500 text-sm mt-1">{t('notifications.subtitle', { unread })}</p>
        </div>
        {unread > 0 && (
          <button onClick={markAllRead} className="flex items-center gap-2 text-sm text-indigo-400 hover:text-indigo-300 transition-colors">
            <CheckCheck size={15} />{t('notifications.markAllRead')}
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="text-center py-24 bg-[#0D1526] border border-white/5 rounded-2xl">
          <Bell className="mx-auto text-gray-700 mb-3" size={40} />
          <p className="text-gray-500">{t('notifications.empty')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => {
            const style = TYPE_STYLES[n.type] || TYPE_STYLES.info;
            return (
              <div
                key={n.id}
                onClick={() => !n.readAt && markRead(n.id)}
                className={`border rounded-2xl p-4 cursor-pointer transition-all ${!n.readAt ? `${style.bg} shadow-lg` : 'bg-[#0D1526] border-white/5 opacity-70'}`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${!n.readAt ? style.dot : 'bg-gray-700'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-bold uppercase border rounded px-1.5 py-0.5 ${style.badge}`}>{n.type}</span>
                        <h3 className={`text-sm font-semibold ${!n.readAt ? 'text-white' : 'text-gray-400'}`}>{n.title}</h3>
                      </div>
                      <span className="text-[10px] text-gray-600 shrink-0">{formatDistanceToNow(parseISO(n.createdAt), { addSuffix: true })}</span>
                    </div>
                    <p className="text-sm text-gray-400 mt-1 leading-relaxed">{n.message}</p>
                    {n.sender && (
                      <div className="flex items-center gap-2 mt-2">
                        <Avatar name={n.sender.name} color={n.sender.avatarColor} size="xs" />
                        <span className="text-xs text-gray-500">{n.sender.name}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
