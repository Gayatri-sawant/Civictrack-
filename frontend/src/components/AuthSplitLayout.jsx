import React from 'react';
import { Camera, Radar, ShieldCheck, Users } from 'lucide-react';
import civicHeroImg from '../assets/civic-hero.jpg';

const HIGHLIGHTS = [
  {
    label: 'Report Civic Issues',
    Icon: Camera,
    iconBg: 'bg-royal-blue/35',
    delayClass: 'auth-delay-2',
  },
  {
    label: 'Track Complaints',
    Icon: Radar,
    iconBg: 'bg-civic-teal/40',
    delayClass: 'auth-delay-3',
  },
  {
    label: 'Build Better Communities',
    Icon: Users,
    iconBg: 'bg-royal-blue/35',
    delayClass: 'auth-delay-4',
  },
];

export default function AuthSplitLayout({
  children,
  heading = 'Building Better Cities, Together.',
  description = 'Connect citizens with municipal authorities to report civic issues, track resolutions and build better communities.',
}) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-[39%_61%] bg-auth-surface overflow-x-hidden">
      {/* Left Section: Civic Image + Dark Navy/Teal Gradient Overlay (~39% on desktop) */}
      <aside className="relative overflow-hidden bg-deep-navy text-white flex flex-col justify-between p-5 sm:p-7 lg:p-8 min-h-[250px] lg:min-h-screen">
        {/* Background Smart-City Civic Image with subtle slow zoom */}
        <img
          src={civicHeroImg}
          alt="Smart city avenue with streetlights, transit, and green urban infrastructure"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover object-center animate-civic-kenburns select-none"
        />

        {/* Softer Dark Navy / Blue / Teal Gradient Overlays so civic image shows clearly */}
        <div
          className="absolute inset-0 bg-gradient-to-br from-deep-navy/55 via-[#12354E]/40 to-civic-teal/35"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-deep-navy/75 via-transparent to-deep-navy/40"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 civic-grid-bg opacity-20"
          aria-hidden="true"
        />

        {/* TOP: CivicTrack Logo & Branding */}
        <div className="relative z-10 flex items-center gap-2.5 animate-auth-fade-in">
          <div className="w-9 h-9 rounded-lg bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shadow-sm">
            <ShieldCheck className="w-4 h-4 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="font-headline text-base font-bold tracking-tight text-white">
              CivicTrack
            </span>
            <span className="text-[10px] font-semibold tracking-wider uppercase text-light-on-primary-container">
              AI Civic Platform
            </span>
          </div>
        </div>

        {/* MIDDLE: Main Heading & Supporting Copy */}
        <div className="relative z-10 flex flex-col gap-4 my-5 lg:my-auto max-w-sm">
          <div className="space-y-1.5">
            <h1 className="font-headline text-2xl sm:text-[28px] lg:text-[32px] lg:leading-[38px] font-extrabold tracking-tight text-white drop-shadow-sm animate-auth-fade-up">
              {heading}
            </h1>
            <p className="text-sm text-white/90 leading-relaxed max-w-[36ch] drop-shadow-sm animate-auth-fade-up auth-delay-1">
              {description}
            </p>
          </div>

          {/* BOTTOM: Three Compact Feature Highlights */}
          <ul
            className="hidden sm:flex flex-col gap-2"
            aria-label="Platform highlights"
          >
            {HIGHLIGHTS.map(({ label, Icon, iconBg, delayClass }) => (
              <li
                key={label}
                className={`flex items-center gap-3 rounded-lg bg-deep-navy/45 backdrop-blur-md border border-white/15 px-3.5 py-2 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/15 hover:border-civic-cyan/40 animate-auth-fade-up ${delayClass}`}
              >
                <span
                  className={`w-7 h-7 rounded-md ${iconBg} border border-civic-cyan/30 flex items-center justify-center shrink-0`}
                >
                  <Icon className="w-3.5 h-3.5 text-white" />
                </span>
                <span className="text-sm font-semibold text-white">{label}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Subtle Compact Footer */}
        <div className="relative z-10 hidden lg:flex items-center justify-between text-light-on-primary-container pt-3 border-t border-white/15 text-xs animate-auth-fade-in">
          <span>Municipal Operations &amp; Citizen Portal</span>
          <span className="font-mono">JWT • OpenStreetMap</span>
        </div>
      </aside>

      {/* Right Section: Form Surface (~61% on desktop) */}
      <main className="bg-auth-surface flex flex-col justify-center items-center px-4 sm:px-8 py-6 lg:py-8">
        <div className="w-full max-w-lg flex flex-col gap-3.5">
          {children}
          <footer className="text-center space-y-0.5 text-xs text-light-on-surface-variant">
            <p>
              Role-based access routes Citizens, Admins, Department Heads, and Staff automatically.
            </p>
            <p>CivicTrack &copy; 2026 &bull; Secure Municipal Authentication</p>
          </footer>
        </div>
      </main>
    </div>
  );
}
