import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  ShieldCheck,
  X,
} from 'lucide-react';
import { getDefaultRouteForUser, useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, unreadCount, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [];
  if (user?.role === 'CITIZEN') {
    navItems.push(
      { to: '/citizen', label: 'My Complaints', icon: ClipboardList },
      { to: '/citizen/submit', label: 'Submit Complaint', icon: PlusCircle }
    );
  } else if (
    user?.role === 'MUNICIPAL_STAFF' &&
    user?.staff_designation === 'DEPARTMENT_HEAD'
  ) {
    navItems.push({
      to: '/department',
      label: 'Department Console',
      icon: Building2,
    });
  } else if (
    user?.role === 'MUNICIPAL_STAFF' &&
    user?.staff_designation === 'STAFF_MEMBER'
  ) {
    navItems.push({
      to: '/staff',
      label: 'My Assignments',
      icon: ClipboardList,
    });
  } else if (user?.role === 'ADMIN') {
    navItems.push({
      to: '/admin',
      label: 'Admin Analytics',
      icon: LayoutDashboard,
    });
  }

  const roleDisplay =
    user?.role === 'MUNICIPAL_STAFF'
      ? user?.staff_designation?.replace('_', ' ') || 'MUNICIPAL STAFF'
      : user?.role;

  return (
    <header className="sticky top-0 z-30 bg-deep-navy text-white border-b border-white/10 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link
            to={getDefaultRouteForUser(user)}
            className="flex items-center gap-2.5"
          >
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-royal-blue to-civic-teal text-white flex items-center justify-center border border-white/20 shadow-sm">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="font-headline font-bold text-white text-lg tracking-tight">
                CivicTrack
              </span>
              <span className="hidden sm:inline-block ml-2 text-[11px] font-semibold text-light-on-primary-container bg-white/10 border border-white/15 px-2 py-0.5 rounded-full">
                AI Civic Portal
              </span>
            </div>
          </Link>

          {user && (
            <nav className="hidden md:flex items-center gap-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end
                    className={({ isActive }) =>
                      `inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition ${
                        isActive
                          ? 'bg-gradient-to-r from-royal-blue to-civic-teal text-white shadow-sm'
                          : 'text-light-on-primary-container hover:bg-white/10 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </NavLink>
                );
              })}

              <NavLink
                to="/notifications"
                className={({ isActive }) =>
                  `relative inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition ${
                    isActive
                      ? 'bg-gradient-to-r from-royal-blue to-civic-teal text-white shadow-sm'
                      : 'text-light-on-primary-container hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Bell className="w-4 h-4" />
                <span>Alerts</span>
                {unreadCount > 0 && (
                  <span className="ml-0.5 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-bold bg-civic-cyan text-deep-navy rounded-full">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </NavLink>
            </nav>
          )}

          {user && (
            <div className="hidden md:flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-semibold text-white leading-tight">
                  {user.full_name}
                </p>
                <p className="text-[11px] font-mono text-civic-cyan uppercase tracking-wide">
                  {roleDisplay}
                </p>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 border border-white/15 text-white hover:bg-white/20 transition"
                title="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          )}

          {user && (
            <button
              onClick={() => setOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg text-light-on-primary-container hover:bg-white/10"
              aria-label="Toggle menu"
            >
              {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}
        </div>
      </div>

      {user && open && (
        <div className="md:hidden border-t border-white/10 bg-deep-navy px-4 py-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold ${
                    isActive
                      ? 'bg-gradient-to-r from-royal-blue to-civic-teal text-white'
                      : 'text-light-on-primary-container hover:bg-white/10'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </NavLink>
            );
          })}
          <NavLink
            to="/notifications"
            onClick={() => setOpen(false)}
            className="flex items-center justify-between px-3 py-2 rounded-lg text-sm font-semibold text-light-on-primary-container hover:bg-white/10"
          >
            <span className="flex items-center gap-2">
              <Bell className="w-4 h-4" /> Notifications
            </span>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 text-xs font-bold bg-civic-cyan text-deep-navy rounded-full">
                {unreadCount}
              </span>
            )}
          </NavLink>
          <div className="pt-2 border-t border-white/10 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-white">{user.full_name}</p>
              <p className="text-xs font-mono text-civic-cyan">{roleDisplay}</p>
            </div>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 text-white"
            >
              <LogOut className="w-3.5 h-3.5" /> Logout
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
