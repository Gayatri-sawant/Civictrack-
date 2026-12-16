import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  User as UserIcon,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

function getInitials(fullName) {
  if (!fullName) return 'M';
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getMunicipalPageMeta(pathname) {
  if (pathname === '/municipal/assigned') {
    return { title: 'Assigned Complaints', breadcrumb: 'Municipal Portal' };
  }
  if (pathname === '/department/complaints') {
    return { title: 'Department Complaints', breadcrumb: 'Municipal Portal' };
  }
  if (pathname === '/municipal/manage') {
    return { title: 'Complaint Management', breadcrumb: 'Municipal Portal' };
  }
  if (pathname === '/department/assignments') {
    return { title: 'Assignment Management', breadcrumb: 'Municipal Portal' };
  }
  if (pathname === '/department/staff') {
    return { title: 'Staff Management', breadcrumb: 'Municipal Portal' };
  }
  if (pathname === '/municipal/history') {
    return { title: 'Complaint History', breadcrumb: 'Municipal Portal' };
  }
  if (pathname === '/notifications') {
    return { title: 'Notifications', breadcrumb: 'Municipal Portal' };
  }
  if (pathname === '/municipal/profile') {
    return { title: 'My Profile', breadcrumb: 'Municipal Portal' };
  }
  if (pathname.startsWith('/complaints/') && pathname.endsWith('/track')) {
    return { title: 'Complaint Details', breadcrumb: 'Municipal Portal' };
  }
  return { title: 'Dashboard', breadcrumb: 'Municipal Portal' };
}

export default function MunicipalHeader({ onOpenSidebar }) {
  const { user, unreadCount, refreshUnreadCount, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const { title, breadcrumb } = getMunicipalPageMeta(pathname);

  const [departmentName, setDepartmentName] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const [notifError, setNotifError] = useState('');

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    if (!user?.department_id) return;
    let active = true;
    api
      .get('/departments')
      .then((res) => {
        if (!active) return;
        const match = (res.data || []).find((d) => d.id === user.department_id);
        if (match?.department_name) {
          setDepartmentName(match.department_name);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.department_id]);

  const fetchLatestNotifications = useCallback(async () => {
    setLoadingNotifs(true);
    setNotifError('');
    try {
      const res = await api.get('/notifications/', { params: { limit: 6 } });
      setNotifications(res.data || []);
    } catch (err) {
      setNotifError(getErrorMessage(err, 'Unable to load notifications.'));
    } finally {
      setLoadingNotifs(false);
    }
  }, []);

  useEffect(() => {
    refreshUnreadCount();
  }, [refreshUnreadCount]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleToggleNotif = () => {
    const nextOpen = !notifOpen;
    setProfileOpen(false);
    setNotifOpen(nextOpen);
    if (nextOpen) {
      fetchLatestNotifications();
      refreshUnreadCount();
    }
  };

  const handleToggleProfile = () => {
    setNotifOpen(false);
    setProfileOpen((prev) => !prev);
  };

  const handleMarkAsRead = async (notificationId) => {
    try {
      await api.patch(`/notifications/${notificationId}/read`);
      setNotifications((prev) =>
        prev.map((item) =>
          item.id === notificationId ? { ...item, is_read: true } : item
        )
      );
      await refreshUnreadCount();
    } catch (err) {
      setNotifError(getErrorMessage(err, 'Failed to mark notification as read.'));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) =>
        prev.map((item) => ({ ...item, is_read: true }))
      );
      await refreshUnreadCount();
    } catch (err) {
      setNotifError(getErrorMessage(err, 'Failed to mark all notifications as read.'));
    }
  };

  const handleLogout = () => {
    setProfileOpen(false);
    logout();
    navigate('/login');
  };

  const designationLabel =
    user?.staff_designation === 'DEPARTMENT_HEAD'
      ? 'Department Head'
      : user?.staff_designation === 'STAFF_MEMBER'
      ? 'Staff Member'
      : 'Municipal Staff';

  const subtitleLabel = departmentName
    ? `${designationLabel} • ${departmentName}`
    : designationLabel;

  return (
    <header className="sticky top-0 z-30 bg-white text-deep-navy border-b border-light-outline-variant/60 shadow-sm">
      <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* LEFT SIDE: Mobile Sidebar Toggle + Page Title & Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenSidebar}
            className="lg:hidden p-2 rounded-lg border border-light-outline-variant/70 text-deep-navy hover:bg-auth-surface shrink-0"
            aria-label="Open navigation sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="min-w-0">
            <div className="hidden sm:flex items-center gap-1 text-[11px] font-semibold text-light-on-surface-variant leading-none mb-0.5">
              <span>{breadcrumb}</span>
              <ChevronRight className="w-3 h-3 text-civic-teal shrink-0" />
              <span className="text-royal-blue truncate">{title}</span>
            </div>
            <h1 className="font-headline text-lg sm:text-xl font-bold text-deep-navy truncate leading-tight">
              {title}
            </h1>
          </div>
        </div>

        {/* RIGHT SIDE: Notification Bell + Staff Profile Dropdown */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Notification Bell */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={handleToggleNotif}
              aria-label="Toggle notifications"
              aria-expanded={notifOpen}
              className={`relative w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
                notifOpen
                  ? 'bg-auth-surface border-royal-blue text-royal-blue'
                  : 'bg-white border-light-outline-variant/70 text-deep-navy hover:bg-auth-surface hover:border-royal-blue/50'
              }`}
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span
                  data-testid="municipal-unread-badge"
                  className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-rose-600 text-white text-[11px] font-bold flex items-center justify-center shadow-sm border-2 border-white"
                >
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] sm:w-96 max-w-sm rounded-xl bg-white border border-light-outline-variant/60 shadow-xl z-40 overflow-hidden animate-auth-fade-up">
                <div className="px-4 py-3 border-b border-light-outline-variant/50 flex items-center justify-between bg-auth-surface/60">
                  <div className="flex items-center gap-2">
                    <span className="font-headline text-sm font-bold text-deep-navy">
                      Notifications
                    </span>
                    {unreadCount > 0 && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                        {unreadCount} unread
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-royal-blue hover:text-civic-teal transition-colors"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      Mark all read
                    </button>
                  )}
                </div>

                {notifError && (
                  <div className="px-4 py-2.5 text-xs text-[#93000A] bg-[#FFDAD6]">
                    {notifError}
                  </div>
                )}

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {loadingNotifs ? (
                    <div className="px-4 py-8 text-center text-xs text-light-on-surface-variant">
                      Loading notifications...
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center">
                      <Bell className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-sm font-semibold text-deep-navy">
                        You are all caught up!
                      </p>
                      <p className="text-xs text-light-on-surface-variant mt-0.5">
                        No notifications right now.
                      </p>
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`px-4 py-3 transition-colors ${
                          n.is_read ? 'bg-white' : 'bg-royal-blue/[0.04]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              {!n.is_read && (
                                <span className="w-2 h-2 rounded-full bg-royal-blue shrink-0" />
                              )}
                              <p className="text-xs font-bold text-deep-navy truncate">
                                {n.title}
                              </p>
                            </div>
                            <p className="text-xs text-light-on-surface-variant mt-1 line-clamp-2">
                              {n.message}
                            </p>
                            <p className="text-[11px] font-mono text-slate-400 mt-1">
                              {n.created_at
                                ? new Date(n.created_at).toLocaleString()
                                : ''}
                            </p>
                          </div>

                          {!n.is_read && (
                            <button
                              type="button"
                              onClick={() => handleMarkAsRead(n.id)}
                              title="Mark as Read"
                              className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold bg-white border border-royal-blue/30 text-royal-blue hover:bg-royal-blue hover:text-white transition-colors"
                            >
                              <Check className="w-3 h-3" />
                              Mark read
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="px-4 py-2.5 border-t border-light-outline-variant/50 bg-auth-surface/50 text-center">
                  <Link
                    to="/notifications"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs font-semibold text-royal-blue hover:text-civic-teal transition-colors"
                  >
                    View All Notifications
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Municipal Staff Profile Dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={handleToggleProfile}
              aria-label="Open profile menu"
              aria-expanded={profileOpen}
              className={`inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-xl border transition-colors ${
                profileOpen
                  ? 'bg-auth-surface border-royal-blue'
                  : 'bg-white border-light-outline-variant/70 hover:bg-auth-surface hover:border-royal-blue/50'
              }`}
            >
              <span className="w-8 h-8 rounded-full bg-gradient-to-br from-deep-navy via-royal-blue to-civic-teal text-white text-xs font-bold flex items-center justify-center shrink-0">
                {getInitials(user?.full_name)}
              </span>
              <div className="hidden sm:block text-left max-w-[180px]">
                <p className="text-sm font-semibold text-deep-navy truncate leading-tight">
                  {user?.full_name || 'Municipal Staff'}
                </p>
                <p className="text-[11px] font-medium text-civic-teal truncate leading-tight">
                  {subtitleLabel}
                </p>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-light-on-surface-variant transition-transform duration-150 ${
                  profileOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl bg-white border border-light-outline-variant/60 shadow-xl z-40 overflow-hidden animate-auth-fade-up">
                <div className="px-4 py-3 border-b border-light-outline-variant/50 bg-auth-surface/60">
                  <p className="text-sm font-bold text-deep-navy truncate">
                    {user?.full_name}
                  </p>
                  <p className="text-xs text-light-on-surface-variant truncate">
                    {user?.email}
                  </p>
                  <p className="text-[11px] font-semibold text-civic-teal mt-0.5 truncate">
                    {subtitleLabel}
                  </p>
                </div>

                <div className="p-1.5 space-y-0.5">
                  <Link
                    to="/municipal/profile"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-deep-navy hover:bg-auth-surface hover:text-royal-blue transition-colors"
                  >
                    <UserIcon className="w-4 h-4 text-civic-teal" />
                    <span>My Profile</span>
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-[#BA1A1A] hover:bg-[#FFDAD6]/40 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
