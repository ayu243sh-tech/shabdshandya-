import React from 'react';
import { Bell, CheckCheck, Heart, MessageSquare, Trophy, UserPlus, X } from 'lucide-react';
import { AppNotification } from '../types/poetry';

interface NotificationsPanelProps {
  open: boolean;
  notifications: AppNotification[];
  onClose: () => void;
  onSelectNotification: (n: AppNotification) => void;
  onMarkAllRead: () => void;
}

function getNotificationIcon(type: AppNotification['type']) {
  switch (type) {
    case 'like':
      return <Heart className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />;
    case 'critique':
      return <MessageSquare className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />;
    case 'follow':
      return <UserPlus className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />;
    case 'mushaira_vote':
      return <Trophy className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />;
    default:
      return <Bell className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />;
  }
}

export const NotificationsPanel: React.FC<NotificationsPanelProps> = ({
  open,
  notifications,
  onClose,
  onSelectNotification,
  onMarkAllRead,
}) => {
  if (!open) return null;

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1C1917]/50 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="सामुदायिक सूचनाएँ"
    >
      <div className="w-full max-w-lg bg-[#FBF7F0] border border-[#DDD3C2] rounded-2xl shadow-xl overflow-hidden max-h-[85vh] flex flex-col">
        <div className="px-6 py-4 border-b border-[#DDD3C2] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#9A3412]" aria-hidden="true" />
            <h2 className="font-display-hi text-xl text-[#1C1917]">सूचनाएँ व गतिविधियाँ</h2>
            {unreadCount > 0 && (
              <span className="text-xs font-ui-hi text-[#9A3412] tabular-nums">
                ({unreadCount} नई)
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-ui-hi text-[#9A3412] hover:bg-[#EFE6D6] rounded-md"
              >
                <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>सभी पढ़ी गईं</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#57534E] hover:text-[#1C1917] hover:bg-[#EFE6D6]"
              aria-label="बंद करें"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto flex-1 divide-y divide-[#DDD3C2]">
          {notifications.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="font-prose-hi text-lg text-[#57534E]">
                अभी कोई नई सूचना नहीं है।
              </p>
              <p className="text-xs font-ui-hi text-[#78716C]">
                जब कोई पाठक आपकी कविता पर ‘वाह’, समीक्षा या मुशायरा मत देगा तो यहाँ दिखेगा।
              </p>
            </div>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => onSelectNotification(n)}
                className={`w-full text-left py-3.5 px-3 rounded-lg transition-colors flex items-start gap-3 ${
                  n.read ? 'hover:bg-[#F5EFE4]' : 'bg-[#EFE6D6]/70 hover:bg-[#EFE6D6]'
                }`}
              >
                <div className="mt-0.5 shrink-0">{getNotificationIcon(n.type)}</div>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-sm font-ui-hi text-[#1C1917] leading-snug">
                    <span className="font-semibold">{n.senderName}</span> {n.message}
                  </p>
                  {n.targetTitle && (
                    <p className="text-xs font-prose-hi text-[#9A3412] truncate">
                      “{n.targetTitle}”
                    </p>
                  )}
                </div>
                {!n.read && (
                  <span
                    className="w-2 h-2 rounded-full bg-[#9A3412] mt-2 shrink-0"
                    aria-label="अपठित"
                  />
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
