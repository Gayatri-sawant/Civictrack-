import React, { useCallback, useEffect, useState } from 'react';
import { Bell, Check, CheckCheck } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function NotificationsPage() {
  const { user, refreshUnreadCount } = useAuth();
  const hasPortalShell =
    user?.role === 'CITIZEN' ||
    (user?.role === 'MUNICIPAL_STAFF' &&
      ['DEPARTMENT_HEAD', 'STAFF_MEMBER'].includes(user?.staff_designation));
  const [notifications, setNotifications] = useState([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/notifications/', {
        params: { unread_only: unreadOnly },
      });
      setNotifications(res.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load notifications.'));
    } finally {
      setLoading(false);
    }
  }, [unreadOnly]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
      await refreshUnreadCount();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to update notification.'));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      await refreshUnreadCount();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to mark notifications read.'));
    }
  };

  return (
    <div className={hasPortalShell ? 'space-y-6' : 'max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6'}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        {!hasPortalShell ? (
          <div>
            <h2 className="font-headline text-2xl font-bold text-deep-navy flex items-center gap-2">
              <Bell className="w-6 h-6 text-royal-blue" />
              Notifications
            </h2>
            <p className="text-sm text-light-on-surface-variant">
              Real-time updates on approvals, assignments, and complaint progress.
            </p>
          </div>
        ) : (
          <h2 className="font-headline text-lg font-bold text-deep-navy">
            All Notifications
          </h2>
        )}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setUnreadOnly((v) => !v)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
              unreadOnly
                ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {unreadOnly ? 'Showing Unread Only' : 'Show Unread Only'}
          </button>
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition"
          >
            <CheckCheck className="w-4 h-4" />
            Mark All Read
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Loading notifications...
        </div>
      ) : notifications.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Bell className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-700">No notifications to show</p>
          <p className="text-xs text-slate-400 mt-1">
            You&apos;re all caught up.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`rounded-2xl border p-4 transition flex items-start justify-between gap-4 ${
                n.is_read
                  ? 'bg-white border-slate-200'
                  : 'bg-indigo-50/50 border-indigo-200 shadow-sm'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!n.is_read && (
                    <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0" />
                  )}
                  <h3 className="text-sm font-semibold text-slate-900">{n.title}</h3>
                </div>
                <p className="text-sm text-slate-600">{n.message}</p>
                <p className="text-xs text-slate-400">
                  {n.created_at ? new Date(n.created_at).toLocaleString() : ''}
                </p>
              </div>
              {!n.is_read && (
                <button
                  type="button"
                  onClick={() => handleMarkRead(n.id)}
                  className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
