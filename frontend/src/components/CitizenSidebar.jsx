import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  MapPin,
  PlusCircle,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const SIDEBAR_LINKS = [
  { to: '/citizen', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/citizen/complaints', label: 'My Complaints', icon: ClipboardList },
  { to: '/citizen/submit', label: 'Submit Complaint', icon: PlusCircle },
  {
    to: '/citizen/track',
    label: 'Track Complaints',
    icon: MapPin,
    matchPrefixes: ['/citizen/track', '/complaints/'],
  },
  { to: '/notifications', label: 'Notifications', icon: Bell, showBadge: true },
  { to: '/citizen/profile', label: 'My Profile', icon: UserIcon },
];

export default function CitizenSidebar({ mobileOpen, onClose }) {
  const { unreadCount, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    onClose?.();
    logout();
    navigate('/login');
  };

  const navContent = (
    <div className="flex flex-col h-full bg-deep-navy text-white select-none">
      {/* Top Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-royal-blue to-civic-teal text-white flex items-center justify-center border border-white/20 shadow-sm">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-headline font-bold text-base tracking-tight text-white leading-tight">
              CivicTrack
            </span>
            <span className="text-[10px] font-semibold tracking-wider uppercase text-light-on-primary-container">
              Citizen Portal
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links with independent scrolling when viewport is short */}
      <nav
        className="flex-1 px-3 py-4 space-y-1 overflow-y-auto"
        aria-label="Citizen navigation"
      >
        {SIDEBAR_LINKS.map((item) => {
          const Icon = item.icon;
          const customActive = item.matchPrefixes
            ? item.matchPrefixes.some((p) => pathname.startsWith(p))
            : null;

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={Boolean(item.end)}
              onClick={() => onClose?.()}
              className={({ isActive }) => {
                const active = customActive !== null ? customActive : isActive;
                return `group flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                  active
                    ? 'bg-gradient-to-r from-royal-blue to-civic-teal text-white shadow-sm'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`;
              }}
            >
              {({ isActive }) => {
                const active = customActive !== null ? customActive : isActive;
                return (
                  <>
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                          active
                            ? 'text-white'
                            : 'text-slate-400 group-hover:text-civic-cyan'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.showBadge && unreadCount > 0 && (
                      <span className="ml-2 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[11px] font-bold rounded-full bg-rose-600 text-white">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </>
                );
              }}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Logout */}
      <div className="p-3 border-t border-white/10 shrink-0">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-rose-500/15 hover:text-rose-200 transition-colors"
        >
          <LogOut className="w-[18px] h-[18px] shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar (250px, immune to ancestor overflow) */}
      <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-[250px] lg:z-40 border-r border-white/10">
        {navContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-deep-navy/60 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative w-[255px] max-w-[82vw] h-full shadow-2xl z-10">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
