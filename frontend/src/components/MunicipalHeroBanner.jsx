import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, ClipboardCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import municipalDashboardImg from '../assets/municipal-dashboard.jpg';
import assignedHeroImg from '../assets/hero-complaints.jpg';
import departmentHeroImg from '../assets/home-hero.jpg';
import manageHeroImg from '../assets/hero-track.jpg';
import assignmentHeroImg from '../assets/municipal-assignments.jpg';
import staffHeroImg from '../assets/municipal-staff.jpg';
import historyHeroImg from '../assets/municipal-history.jpg';
import notificationsHeroImg from '../assets/hero-notifications.jpg';
import profileHeroImg from '../assets/hero-profile.jpg';

function getMunicipalHeroMeta(pathname, isDepartmentHead) {
  if (pathname === '/municipal/assigned') {
    return {
      badge: 'Assigned Queue',
      heading: 'Manage Assigned Complaints',
      subtitle: 'Review and handle civic issues assigned to you.',
      image: assignedHeroImg,
      ctaTo: '/municipal/manage',
      ctaLabel: 'Open Management',
      CtaIcon: ClipboardCheck,
    };
  }
  if (pathname === '/department/complaints') {
    return {
      badge: 'Department Records',
      heading: 'Department Complaint Overview',
      subtitle: 'Monitor complaints reported within your department.',
      image: departmentHeroImg,
      ctaTo: '/department/assignments',
      ctaLabel: 'Manage Assignments',
      CtaIcon: UserPlus,
    };
  }
  if (
    pathname === '/municipal/manage' ||
    (pathname.startsWith('/complaints/') && pathname.endsWith('/track'))
  ) {
    return {
      badge: 'Field Operations',
      heading: 'Complaint Management',
      subtitle: 'Update complaint progress and coordinate issue resolution.',
      image: manageHeroImg,
      ctaTo: null,
      ctaLabel: null,
      CtaIcon: null,
    };
  }
  if (pathname === '/department/assignments') {
    return {
      badge: 'Dispatch Control',
      heading: 'Manage Complaint Assignments',
      subtitle: 'Assign civic complaints to the appropriate municipal staff.',
      image: assignmentHeroImg,
      ctaTo: '/department/staff',
      ctaLabel: 'View Staff Team',
      CtaIcon: ArrowRight,
    };
  }
  if (pathname === '/department/staff') {
    return {
      badge: 'Team Directory',
      heading: 'Department Staff Management',
      subtitle: 'View and coordinate your department team.',
      image: staffHeroImg,
      ctaTo: '/department/assignments',
      ctaLabel: 'Assign Complaints',
      CtaIcon: UserPlus,
    };
  }
  if (pathname === '/municipal/history') {
    return {
      badge: 'Audit Trail',
      heading: 'Complaint Activity History',
      subtitle: 'Review complaint updates and previous actions.',
      image: historyHeroImg,
      ctaTo: '/municipal/manage',
      ctaLabel: 'Manage Complaints',
      CtaIcon: ClipboardCheck,
    };
  }
  if (pathname === '/notifications') {
    return {
      badge: 'Alerts & Updates',
      heading: 'Municipal Notifications',
      subtitle: 'Stay informed about assignments and important updates.',
      image: notificationsHeroImg,
      ctaTo: isDepartmentHead ? '/department' : '/staff',
      ctaLabel: 'Back to Dashboard',
      CtaIcon: ArrowRight,
    };
  }
  if (pathname === '/municipal/profile') {
    return {
      badge: 'Staff Account',
      heading: 'Municipal Staff Profile',
      subtitle: 'Manage your account and professional information.',
      image: profileHeroImg,
      ctaTo: isDepartmentHead ? '/department' : '/staff',
      ctaLabel: 'Back to Dashboard',
      CtaIcon: ArrowRight,
    };
  }
  return {
    badge: isDepartmentHead ? 'Department Head Portal' : 'Municipal Staff Portal',
    heading: 'Municipal Operations Dashboard',
    subtitle: 'Monitor civic complaints, department activities, and resolution progress.',
    image: municipalDashboardImg,
    ctaTo: isDepartmentHead ? '/department/assignments' : '/municipal/assigned',
    ctaLabel: isDepartmentHead ? 'Assign Complaints' : 'View Assigned',
    CtaIcon: isDepartmentHead ? UserPlus : ClipboardCheck,
  };
}

export default function MunicipalHeroBanner() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const isDepartmentHead = user?.staff_designation === 'DEPARTMENT_HEAD';

  const { badge, heading, subtitle, image, ctaTo, ctaLabel, CtaIcon } =
    getMunicipalHeroMeta(pathname, isDepartmentHead);

  return (
    <section
      aria-label="CivicTrack Municipal Hero Banner"
      className="relative rounded-2xl overflow-hidden shadow-md border border-light-outline-variant/40 min-h-[175px] sm:min-h-[205px] flex items-center animate-auth-fade-up"
      style={{
        backgroundImage: `url(${image})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Sharp hero image with semi-transparent navy/blue gradient overlay (no image blur) */}
      <div
        className="absolute inset-0 bg-gradient-to-r from-deep-navy/85 via-[#10324A]/65 to-civic-teal/35"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-deep-navy/55 via-transparent to-deep-navy/20"
        aria-hidden="true"
      />

      {/* Content */}
      <div className="relative z-10 w-full px-5 py-6 sm:px-8 sm:py-7 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div className="max-w-2xl space-y-2">
          <span className="inline-flex items-center px-3 py-0.5 rounded-full text-[11px] font-semibold tracking-wider uppercase bg-white/15 text-light-on-primary-container border border-white/20 backdrop-blur-md">
            {badge}
          </span>
          <h2 className="font-headline text-2xl sm:text-3xl font-extrabold text-white tracking-tight drop-shadow-sm">
            {heading}
          </h2>
          <p className="text-sm sm:text-[15px] text-white/90 leading-relaxed max-w-xl drop-shadow-sm">
            {subtitle}
          </p>
        </div>

        {ctaTo && ctaLabel && CtaIcon && (
          <div className="shrink-0">
            <Link
              to={ctaTo}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-royal-blue to-civic-teal text-white font-semibold text-sm shadow-lg hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 transition-all duration-200 border border-white/20"
            >
              <CtaIcon className="w-4 h-4" />
              <span>{ctaLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
