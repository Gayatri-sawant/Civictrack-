import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, PlusCircle } from 'lucide-react';
import civicHeroImg from '../assets/civic-hero.jpg';
import complaintsHeroImg from '../assets/hero-complaints.jpg';
import submitHeroImg from '../assets/hero-submit.jpg';
import trackHeroImg from '../assets/hero-track.jpg';
import notificationsHeroImg from '../assets/hero-notifications.jpg';
import profileHeroImg from '../assets/hero-profile.jpg';

function getHeroMeta(pathname) {
  if (pathname === '/citizen/complaints') {
    return {
      badge: 'Complaint Records',
      heading: 'Manage Your Complaints',
      subtitle: 'View your submitted complaints and monitor their progress.',
      image: complaintsHeroImg,
      showCta: true,
    };
  }
  if (pathname === '/citizen/submit') {
    return {
      badge: 'New Civic Report',
      heading: 'Report a Civic Issue',
      subtitle: 'Help improve your community by reporting local problems.',
      image: submitHeroImg,
      showCta: false,
    };
  }
  if (
    pathname === '/citizen/track' ||
    (pathname.startsWith('/complaints/') && pathname.endsWith('/track'))
  ) {
    return {
      badge: 'Live Resolution Tracking',
      heading: 'Track Your Complaints',
      subtitle: 'Stay informed about complaint status and resolution progress.',
      image: trackHeroImg,
      showCta: true,
    };
  }
  if (pathname === '/notifications') {
    return {
      badge: 'Alerts & Activity',
      heading: 'Stay Updated',
      subtitle: 'Get important updates about your complaints and civic services.',
      image: notificationsHeroImg,
      showCta: true,
    };
  }
  if (pathname === '/citizen/profile') {
    return {
      badge: 'Account Details',
      heading: 'Your Citizen Profile',
      subtitle: 'Manage your personal information and account details.',
      image: profileHeroImg,
      showCta: true,
    };
  }
  return {
    badge: 'Civic Action Portal',
    heading: 'Welcome to CivicTrack',
    subtitle: 'Your voice matters. Help build a better and smarter community.',
    image: civicHeroImg,
    showCta: true,
  };
}

export default function CitizenHeroBanner() {
  const { pathname } = useLocation();
  const { badge, heading, subtitle, image, showCta } = getHeroMeta(pathname);

  return (
    <section
      aria-label="CivicTrack Hero Banner"
      className="relative rounded-2xl overflow-hidden shadow-md border border-light-outline-variant/40 min-h-[175px] sm:min-h-[205px] flex items-center animate-auth-fade-up"
      style={{
        backgroundImage: `url(${image})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Sharp hero image with semi-transparent navy/blue gradient overlay */}
      <div
        className="absolute inset-0 bg-gradient-to-r from-deep-navy/80 via-[#10324A]/60 to-civic-teal/35"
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

        {showCta && (
          <div className="shrink-0">
            <Link
              to="/citizen/submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-royal-blue to-civic-teal text-white font-semibold text-sm shadow-lg hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0 transition-all duration-200 border border-white/20"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Report an Issue</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
