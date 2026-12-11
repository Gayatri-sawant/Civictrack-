import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { getErrorMessage } from '../api/client';
import AuthSplitLayout from '../components/AuthSplitLayout';
import { getDefaultRouteForUser, useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const me = await login(email.trim(), password);
      navigate(getDefaultRouteForUser(me), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to sign in.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      heading="Welcome Back to CivicTrack."
      description="Stay connected with your community. Track civic issues and monitor their resolution."
    >
      <article className="rounded-xl bg-white border border-light-outline-variant/60 shadow-sm hover:shadow-md transition-shadow duration-300 p-6 sm:p-8 flex flex-col gap-5 animate-auth-fade-up">
        <header className="flex flex-col gap-1">
          <h2 className="font-headline text-2xl sm:text-[28px] font-bold text-deep-navy">
            Sign In
          </h2>
          <p className="text-sm text-light-on-surface-variant">
            Enter your credentials to access your CivicTrack dashboard.
          </p>
        </header>

        {error && (
          <div className="rounded-lg bg-[#FFDAD6] border border-[#BA1A1A]/25 px-4 py-3 text-sm text-[#93000A]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-light-on-surface">
              Email Address
            </span>
            <div className="relative flex items-center">
              <Mail className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-10 rounded-lg border border-light-outline-variant bg-white pl-10 pr-3 text-sm text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none transition-all duration-200"
              />
            </div>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-light-on-surface">
              Password
            </span>
            <div className="relative flex items-center">
              <Lock className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full h-10 rounded-lg border border-light-outline-variant bg-white pl-10 pr-10 text-sm text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none transition-all duration-200"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 p-1 text-light-on-surface-variant hover:text-deep-navy rounded transition-colors"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-10 mt-1 inline-flex items-center justify-center gap-2 px-6 rounded-lg bg-gradient-to-r from-deep-navy via-royal-blue to-civic-teal text-white font-semibold text-sm hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 disabled:opacity-60 disabled:hover:translate-y-0 transition-all duration-200 shadow-sm"
          >
            <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="relative flex items-center py-0.5">
          <div className="flex-grow border-t border-light-outline-variant/60" />
          <span className="px-3 text-xs text-light-on-surface-variant">
            New to CivicTrack?
          </span>
          <div className="flex-grow border-t border-light-outline-variant/60" />
        </div>

        <Link
          to="/register"
          className="w-full h-10 inline-flex items-center justify-center px-6 rounded-lg border border-light-outline-variant bg-white text-deep-navy font-semibold text-sm hover:bg-auth-surface hover:border-royal-blue/50 transition-all duration-200"
        >
          Register Now
        </Link>
      </article>
    </AuthSplitLayout>
  );
}
