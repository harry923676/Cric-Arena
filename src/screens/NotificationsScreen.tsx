import { doc, updateDoc } from 'firebase/firestore';
import { Bell, CheckCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db } from '../lib/firebase';
import type { ScreenId } from '../types';

export function NotificationsScreen() {
  const { user, notifications, navigate, showToast } = useApp();

  const handleMarkRead = async (id: string) => {
    await updateDoc(doc(db, 'notifications', id), { isRead: true });
  };

  const handleMarkAll = async () => {
    const unread = notifications.filter((n) => !n.isRead);
    await Promise.all(unread.map((n) => updateDoc(doc(db, 'notifications', n.id), { isRead: true })));
    showToast('All notifications marked read.', 'success');
  };

  const requestPush = async () => {
    if (!('Notification' in window)) {
      showToast('Browser push notifications are not supported here.', 'info');
      return;
    }
    const perm = await Notification.requestPermission();
    showToast(perm === 'granted' ? 'Notifications enabled!' : 'Notification permission declined.', perm === 'granted' ? 'success' : 'info');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Notifications</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Stay updated on match starts, wickets, milestones, and tournament fixtures.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={requestPush}
            className="glass-control rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            Enable Push Alerts
          </button>
          {notifications.some((n) => !n.isRead) && (
            <button
              type="button"
              onClick={handleMarkAll}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white"
            >
              <CheckCheck className="h-3.5 w-3.5" /> Mark all read
            </button>
          )}
        </div>
      </div>

      {!user ? (
        <div className="glass-panel rounded-[22px] p-12 text-center">
          <Bell className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 font-display text-lg font-bold">Sign in to view notifications</p>
          <button type="button" onClick={() => navigate('login')} className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white">
            Sign In
          </button>
        </div>
      ) : notifications.length === 0 ? (
        <div className="glass-panel rounded-[22px] p-12 text-center">
          <Bell className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 font-display text-base font-semibold">You are all caught up</p>
          <p className="mt-1 text-xs text-slate-500">Live match alerts and milestone notifications appear here automatically.</p>
        </div>
      ) : (
        <div className="glass-panel divide-y divide-slate-900/6 overflow-hidden rounded-[22px] dark:divide-white/8">
          {notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => {
                if (!n.isRead) void handleMarkRead(n.id);
                if (n.linkScreen) navigate(n.linkScreen as ScreenId, { matchId: n.linkId });
              }}
              className={`cursor-pointer p-4 transition hover:bg-slate-50 dark:hover:bg-white/5 ${
                !n.isRead ? 'bg-blue-50/40 dark:bg-blue-500/5' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-semibold capitalize text-blue-600 dark:text-[#39FF88]">{n.category}</span>
                {!n.isRead && <span className="font-semibold">Unread</span>}
              </div>
              <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{n.title}</p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{n.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
