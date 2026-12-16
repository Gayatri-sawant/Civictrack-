import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
  ClipboardCheck,
  History,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  SlidersHorizontal,
  User as UserIcon,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function MunicipalSidebar({ mobileOpen, onClose }) {
  const { user, unreadCount, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const isDepartmentHead = user?.staff_designation === 'DEPARTMENT_HEAD';

  const handleLogout = () => {
    onClose?.();
    logout();
    navigate('/login');
  };

  const navGroups = [
    {
      heading: 'Operations',
      items: [
        {
          to: isDepartmentHead ? '/department' : '/staff',
          label: 'Dashboard',
          icon: LayoutDashboard,
          end: true,
        },
        {
          to: '/municipal/assigned',
          label: 'Assigned Complaints',
          icon: ClipboardCheck,
        },
        ...(isDepartmentHead
          ? [
              {
                to: '/department/complaints',
                label: 'Department Complaints',
                icon: Building2,
              },
            ]
          : []),
        {
          to: '/municipal/manage',
          label: 'Complaint Management',
          icon: SlidersHorizontal,
          matchPrefixes: ['/municipal/manage', '/complaints/'],
        },
      ],
    },
    ...(isDepartmentHead
      ? [
          {
            heading: 'Department Controls',
            items: [
              {
                to: '/department/assignments',
                label: 'Assignment Management',
                icon: UserPlus,
              },
              {
                to: '/department/staff',
                label: 'Staff Management',
                icon: Users,
              },
            ],
          },
        ]
      : []),
    {
      heading: 'Records & Account',
      items: [
        {
          to: '/municipal/history',
          label: 'Complaint History',
          icon: History,
        },
        {
          to: '/notifications',
          label: 'Notifications',
          icon: Bell,
          showBadge: true,
        },
        {
          to: '/municipal/profile',
          label: 'My Profile',
          icon: UserIcon,
        },
      ],
    },
  ];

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
              MUNICIPAL PORTAL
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

      {/* Navigation Groups with independent scrolling */}
      <nav
        className="flex-1 px-3 py-4 space-y-5 overflow-y-auto"
        aria-label="Municipal navigation"
      >
        {navGroups.map((group) => (
          <div key={group.heading} className="space-y-1">
            <p className="px-3.5 pb-1 text-[10px] font-semibold tracking-wider uppercase text-slate-400">
              {group.heading}
            </p>
            {group.items.map((item) => {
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
          </div>
        ))}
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
      {/* Desktop Fixed Sidebar (250px) */}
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
