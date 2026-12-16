import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Building2,
  Camera,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  FilePlus2,
  MapPin,
  Menu,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import homeHeroImg from '../assets/home-hero.jpg';
import { getDefaultRouteForUser, useAuth } from '../context/AuthContext';

const BRAND_LETTERS = 'CivicTrack'.split('');

const NAV_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'how-it-works', label: 'How It Works' },
  { id: 'about', label: 'About Us' },
];

const FEATURES = [
  {
    title: 'Easy Complaint Registration',
    description:
      'Report local civic issues through a structured intake form backed by OTP-verified citizen accounts.',
    icon: FilePlus2,
    accent: 'bg-blue-50 text-[#2563EB] border-blue-100',
  },
  {
    title: 'Complaint Tracking',
    description:
      'Monitor complaint status from submission to resolution with assigned staff details and milestone timestamps.',
    icon: Activity,
    accent: 'bg-teal-50 text-[#0D9488] border-teal-100',
  },
  {
    title: 'Smart Complaint Classification',
    description:
      'Trained TF-IDF and Logistic Regression models assist with category routing, priority prediction, and duplicate checks.',
    icon: Sparkles,
    accent: 'bg-indigo-50 text-[#2563EB] border-indigo-100',
  },
  {
    title: 'Location-Based Reporting',
    description:
      'Capture incident coordinates with browser GPS, OpenStreetMap address search, or a draggable interactive marker.',
    icon: MapPin,
    accent: 'bg-teal-50 text-[#0D9488] border-teal-100',
  },
  {
    title: 'Image Upload',
    description:
      'Attach up to five evidence photographs per complaint with instant previews and secure cloud storage via Cloudinary.',
    icon: Camera,
    accent: 'bg-blue-50 text-[#2563EB] border-blue-100',
  },
  {
    title: 'Transparent Resolution',
    description:
      'Receive real-time in-app notifications, review official resolution remarks, reopen unresolved issues, and submit ratings.',
    icon: ShieldCheck,
    accent: 'bg-teal-50 text-[#0D9488] border-teal-100',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Report an Issue',
    description:
      'Citizens submit a complaint with a clear description, optional category, GPS/map location, and supporting images.',
    icon: FilePlus2,
  },
  {
    step: '02',
    title: 'Review and Assignment',
    description:
      'AI assists with triage while the municipal Department Head reviews the complaint and assigns it to eligible field staff.',
    icon: ClipboardCheck,
  },
  {
    step: '03',
    title: 'Track Resolution',
    description:
      'Field staff update progress through completion while citizens monitor status timelines, notifications, and share feedback.',
    icon: CheckCircle2,
  },
];

const PLATFORM_PILLARS = [
  {
    icon: UserCheck,
    title: 'Four-Role Municipal Accountability',
    text: 'Dedicated workflows for Citizens, Municipal Department Heads, Field Staff Members, and Administrators.',
  },
  {
    icon: Sparkles,
    title: 'Human-in-the-Loop AI Triage',
    text: 'Automated category prediction, urgency scoring, and proximity duplicate linking that preserve citizen selections.',
  },
  {
    icon: Building2,
    title: 'End-to-End Civic Transparency',
    text: 'Immutable complaint history logs, Cloudinary visual evidence, and SQL-aggregated municipal performance analytics.',
  },
];

function useRevealInView() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || visible) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.14 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  return [ref, visible];
}

export default function HomePage() {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');

  const [featuresRef, featuresVisible] = useRevealInView();
  const [stepsRef, stepsVisible] = useRevealInView();
  const [aboutRef, aboutVisible] = useRevealInView();

  const dashboardRoute = user ? getDefaultRouteForUser(user) : '/login';

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const sectionIds = NAV_LINKS.map((n) => n.id);
    const observers = [];

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setActiveSection(id);
          }
        },
        { rootMargin: '-40% 0px -45% 0px', threshold: 0.01 }
      );
      obs.observe(el);
      observers.push(obs);
    });

    return () => {
      observers.forEach((obs) => obs.disconnect());
    };
  }, []);

  const scrollToSection = (id) => {
    setMobileMenuOpen(false);
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FC] text-[#1A1C1E] flex flex-col">
      {/* Top Transparent-to-Navy Navigation Bar */}
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'bg-[#101D38]/95 backdrop-blur-md border-b border-white/10 shadow-lg'
            : 'bg-gradient-to-b from-[#101D38]/75 to-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('home');
            }}
            className="flex items-center gap-2.5 group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#0D9488] flex items-center justify-center shadow-md shadow-[#2563EB]/25 group-hover:scale-105 transition-transform">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div className="leading-tight">
              <span className="font-headline text-lg font-extrabold tracking-tight text-white">
                CivicTrack
              </span>
              <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-widest text-[#5EEAD4]">
                Smart Civic Platform
              </span>
            </div>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 lg:gap-2">
            {NAV_LINKS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection(item.id);
                  }}
                  className={`relative px-3.5 py-2 text-sm font-semibold rounded-lg transition-colors ${
                    isActive
                      ? 'text-[#5EEAD4]'
                      : 'text-white/85 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute left-3.5 right-3.5 bottom-1 h-0.5 rounded-full bg-gradient-to-r from-[#2563EB] to-[#0D9488]" />
                  )}
                </a>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            {user ? (
              <Link
                to={dashboardRoute}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#2563EB] hover:bg-blue-500 text-white text-sm font-semibold shadow-md shadow-[#2563EB]/30 hover:-translate-y-0.5 transition-all"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-full text-sm font-semibold text-white border border-white/30 hover:bg-white/15 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#2563EB] hover:bg-blue-500 text-white text-sm font-semibold shadow-md shadow-[#2563EB]/30 hover:-translate-y-0.5 transition-all"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-white hover:bg-white/15 transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Dropdown Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#101D38]/95 backdrop-blur-md border-t border-white/10 px-4 py-4 space-y-2 shadow-xl">
            {NAV_LINKS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection(item.id);
                  }}
                  className={`block px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#2563EB]/25 text-[#5EEAD4]'
                      : 'text-white/90 hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
            <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
              {user ? (
                <Link
                  to={dashboardRoute}
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 rounded-full bg-[#2563EB] text-white text-sm font-semibold"
                >
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center py-2.5 rounded-full border border-white/30 text-white text-sm font-semibold"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full text-center py-2.5 rounded-full bg-[#2563EB] text-white text-sm font-semibold"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* HERO SECTION (100vh Smart City Background + Animated CivicTrack Title) */}
      <section
        id="home"
        className="relative min-h-screen flex flex-col justify-between overflow-hidden bg-[#101D38]"
      >
        {/* Sharp Smart City Background Image (no blur, slow gentle zoom) */}
        <img
          src={homeHeroImg}
          alt="Modern smart city boulevard with Municipal Corporation building, public transit, trees, and CivicTrack kiosk"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover object-center animate-civic-kenburns select-none"
        />

        {/* Dark Navy & Blue Gradient Overlays for Contrast without Blurring Image */}
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#101D38]/85 via-[#101D38]/60 to-[#0D9488]/25"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#101D38]/85 via-[#101D38]/25 to-[#101D38]/65"
          aria-hidden="true"
        />

        {/* Subtle Floating Accent Orbs */}
        <div
          className="hidden sm:block absolute top-1/4 -left-16 w-64 h-64 rounded-full bg-[#2563EB]/20 blur-3xl pointer-events-none animate-home-float"
          aria-hidden="true"
        />
        <div
          className="hidden sm:block absolute bottom-1/4 -right-12 w-72 h-72 rounded-full bg-[#0D9488]/20 blur-3xl pointer-events-none animate-home-float"
          style={{ animationDelay: '2.5s' }}
          aria-hidden="true"
        />

        <div className="h-20" aria-hidden="true" />

        {/* Main Centered Hero Content */}
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center flex flex-col items-center">
          {/* Animated Letter-by-Letter Application Name */}
          <div className="animate-home-glow mb-3">
            <div
              className="font-headline text-5xl sm:text-6xl md:text-7xl lg:text-[82px] font-extrabold tracking-tight leading-none select-none"
              aria-label="CivicTrack"
            >
              {BRAND_LETTERS.map((letter, index) => (
                <span
                  key={`${letter}-${index}`}
                  className="inline-block animate-home-letter bg-gradient-to-r from-white via-[#BFDBFE] to-[#5EEAD4] bg-clip-text text-transparent"
                  style={{ animationDelay: `${index * 55}ms` }}
                >
                  {letter}
                </span>
              ))}
            </div>
          </div>

          {/* Subtitle Directly Below Brand Name */}
          <p className="animate-auth-fade-up auth-delay-2 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#5EEAD4] mb-7">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>AI-Powered Civic Grievance Management Portal</span>
          </p>

          {/* Main Hero Headline */}
          <h1 className="animate-auth-fade-up auth-delay-3 font-headline text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-tight max-w-3xl drop-shadow-md">
            Building Better Communities, Together.
          </h1>

          {/* Hero Supporting Copy */}
          <p className="animate-auth-fade-up auth-delay-4 mt-4 text-base sm:text-lg text-slate-100/95 leading-relaxed max-w-2xl drop-shadow-sm">
            Report civic issues, track complaints, and stay connected with your local
            authorities. Together, we can create cleaner, safer, and smarter cities.
          </p>

          {/* Primary & Secondary Action Buttons */}
          <div className="animate-auth-fade-up auth-delay-4 mt-8 flex flex-col sm:flex-row items-center justify-center gap-4 w-full sm:w-auto">
            {user ? (
              <>
                <Link
                  to={dashboardRoute}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-[#2563EB] hover:bg-blue-500 text-white font-semibold text-base shadow-xl shadow-[#2563EB]/35 hover:-translate-y-0.5 active:translate-y-0 transition-all"
                >
                  <span>Go to Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#features"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('features');
                  }}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/35 backdrop-blur-sm font-semibold text-base hover:-translate-y-0.5 transition-all"
                >
                  Explore Features
                </a>
              </>
            ) : (
              <>
                <Link
                  to="/register"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-[#2563EB] hover:bg-blue-500 text-white font-semibold text-base shadow-xl shadow-[#2563EB]/35 hover:-translate-y-0.5 active:translate-y-0 transition-all"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/login"
                  className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/35 backdrop-blur-sm font-semibold text-base hover:-translate-y-0.5 transition-all"
                >
                  Sign In
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Scroll Cue */}
        <div className="relative z-10 pb-6 flex justify-center">
          <a
            href="#features"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('features');
            }}
            className="inline-flex flex-col items-center gap-1 text-xs font-medium text-white/80 hover:text-white transition-colors"
            aria-label="Scroll to Features"
          >
            <span>Explore Features</span>
            <ChevronDown className="w-5 h-5 animate-bounce" />
          </a>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section id="features" className="py-16 sm:py-24 bg-[#F4F7FC]">
        <div
          ref={featuresRef}
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        >
          <div className="max-w-2xl mx-auto text-center mb-12 sm:mb-14">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-teal-50 text-[#0D9488] border border-teal-200/70">
              Platform Capabilities
            </span>
            <h2 className="mt-3 font-headline text-3xl sm:text-4xl font-extrabold text-[#101D38] tracking-tight">
              Smart Tools for Cleaner, Safer Cities
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Every capability inside CivicTrack is built to connect residents and municipal teams
              with speed, accuracy, and transparency.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.title}
                  style={{ transitionDelay: `${index * 75}ms` }}
                  className={`bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-500 ${
                    featuresVisible
                      ? 'opacity-100 translate-y-0'
                      : 'opacity-0 translate-y-6'
                  }`}
                >
                  <div
                    className={`w-12 h-12 rounded-xl border flex items-center justify-center mb-4 ${feature.accent}`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-headline text-lg font-bold text-[#101D38]">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {feature.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS SECTION */}
      <section id="how-it-works" className="py-16 sm:py-24 bg-white border-y border-slate-200/80">
        <div
          ref={stepsRef}
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        >
          <div className="max-w-2xl mx-auto text-center mb-12 sm:mb-16">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-blue-50 text-[#2563EB] border border-blue-200/70">
              Simple 3-Step Workflow
            </span>
            <h2 className="mt-3 font-headline text-3xl sm:text-4xl font-extrabold text-[#101D38] tracking-tight">
              How CivicTrack Works
            </h2>
            <p className="mt-3 text-base text-slate-600">
              From reporting a street-level issue to final resolution, every stage is structured
              and traceable.
            </p>
          </div>

          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Desktop Connector Line */}
            <div
              className="hidden md:block absolute top-11 left-[18%] right-[18%] h-0.5 bg-gradient-to-r from-[#2563EB]/30 via-[#0D9488]/40 to-[#2563EB]/30"
              aria-hidden="true"
            />

            {WORKFLOW_STEPS.map((item, index) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  style={{ transitionDelay: `${index * 110}ms` }}
                  className={`relative bg-[#F4F7FC] rounded-2xl border border-slate-200/80 p-7 text-center flex flex-col items-center transition-all duration-500 ${
                    stepsVisible
                      ? 'opacity-100 translate-y-0'
                      : 'opacity-0 translate-y-6'
                  }`}
                >
                  <div className="relative z-10 w-16 h-16 rounded-2xl bg-gradient-to-br from-[#101D38] via-[#2563EB] to-[#0D9488] text-white flex items-center justify-center shadow-lg shadow-[#2563EB]/20 mb-5">
                    <Icon className="w-7 h-7" />
                    <span className="absolute -top-2 -right-2 px-2 py-0.5 rounded-full text-[11px] font-bold bg-white text-[#101D38] border border-slate-200 shadow-xs">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="font-headline text-xl font-bold text-[#101D38]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-slate-600 leading-relaxed max-w-xs">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ABOUT US SECTION */}
      <section id="about" className="py-16 sm:py-24 bg-[#F4F7FC]">
        <div
          ref={aboutRef}
          className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 transition-all duration-500 ${
            aboutVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
          }`}
        >
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-7 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-4">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-teal-50 text-[#0D9488] border border-teal-200/70">
                About CivicTrack
              </span>
              <h2 className="font-headline text-3xl sm:text-4xl font-extrabold text-[#101D38] tracking-tight">
                Built for Transparent Municipal Governance
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                CivicTrack bridges the communication gap between residents and local municipal
                departments. By combining geolocation reporting, cloud photo evidence, and
                Scikit-learn classification, civic grievances reach the right department faster
                while keeping citizens informed at every milestone.
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                {user ? (
                  <Link
                    to={dashboardRoute}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition-colors"
                  >
                    <span>Open Your Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/register"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition-colors"
                    >
                      <span>Create Citizen Account</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link
                      to="/login"
                      className="inline-flex items-center px-6 py-3 rounded-full border border-slate-300 hover:bg-slate-50 text-[#101D38] text-sm font-semibold transition-colors"
                    >
                      Sign In
                    </Link>
                  </>
                )}
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4">
              {PLATFORM_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="flex items-start gap-4 rounded-2xl bg-[#F4F7FC] border border-slate-200/80 p-4 sm:p-5"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#101D38] text-[#5EEAD4] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-headline text-base font-bold text-[#101D38]">
                        {pillar.title}
                      </h3>
                      <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                        {pillar.text}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#101D38] text-slate-300 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-white/10">
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#0D9488] flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5 text-white" />
                </div>
                <span className="font-headline text-xl font-extrabold text-white">
                  CivicTrack
                </span>
              </div>
              <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
                AI-Powered Civic Grievance Management Portal connecting citizens and local
                authorities for cleaner, safer, and smarter communities.
              </p>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <h4 className="font-headline text-sm font-bold text-white uppercase tracking-wider">
                Navigation
              </h4>
              <ul className="space-y-2 text-sm">
                {NAV_LINKS.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        scrollToSection(item.id);
                      }}
                      className="text-slate-400 hover:text-[#5EEAD4] transition-colors"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-4 space-y-2.5">
              <h4 className="font-headline text-sm font-bold text-white uppercase tracking-wider">
                Portal Access
              </h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link
                    to="/register"
                    className="text-slate-400 hover:text-[#5EEAD4] transition-colors"
                  >
                    Get Started (Create Account)
                  </Link>
                </li>
                <li>
                  <Link
                    to="/login"
                    className="text-slate-400 hover:text-[#5EEAD4] transition-colors"
                  >
                    Sign In to Dashboard
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
            <p>&copy; {new Date().getFullYear()} CivicTrack. All rights reserved.</p>
            <p>AI-Powered Civic Grievance Management Portal</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
