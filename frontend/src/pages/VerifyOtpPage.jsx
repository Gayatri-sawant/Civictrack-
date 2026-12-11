import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  MailCheck,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { getErrorMessage } from '../api/client';
import AuthSplitLayout from '../components/AuthSplitLayout';
import { useAuth } from '../context/AuthContext';

export default function VerifyOtpPage() {
  const { verifyRegistrationOtp, resendRegistrationOtp } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const initialEmail =
    location.state?.email ||
    sessionStorage.getItem('civictrack_pending_otp_email') ||
    '';

  const [email, setEmail] = useState(initialEmail);
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [cooldown, setCooldown] = useState(location.state?.cooldown ?? 60);
  const [expiresLeft, setExpiresLeft] = useState(
    location.state?.expiresIn ?? 300
  );
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [verifiedUser, setVerifiedUser] = useState(null);

  const inputRefs = useRef([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  useEffect(() => {
    if (expiresLeft <= 0 || verifiedUser) return;
    const timer = setInterval(() => {
      setExpiresLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [expiresLeft, verifiedUser]);

  const handleDigitChange = (index, value) => {
    const clean = value.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }

    if (clean.length > 1) {
      const chars = clean.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      chars.forEach((ch, idx) => {
        next[idx] = ch;
      });
      setDigits(next);
      const focusIdx = Math.min(chars.length, 5);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (digits[index]) {
        const next = [...digits];
        next[index] = '';
        setDigits(next);
      } else if (index > 0) {
        const next = [...digits];
        next[index - 1] = '';
        setDigits(next);
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = (e.clipboardData.getData('text') || '')
      .replace(/\D/g, '')
      .slice(0, 6);
    if (!pasted) return;
    const next = ['', '', '', '', '', ''];
    pasted.split('').forEach((ch, idx) => {
      next[idx] = ch;
    });
    setDigits(next);
    const focusIdx = Math.min(pasted.length - 1, 5);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) {
      setError('Email address is required.');
      return;
    }

    const otp = digits.join('');
    if (otp.length !== 6) {
      setError('Please enter all 6 digits of your verification OTP.');
      return;
    }

    setVerifying(true);
    try {
      const user = await verifyRegistrationOtp(trimmedEmail, otp);
      sessionStorage.removeItem('civictrack_pending_otp_email');
      setVerifiedUser(user);
    } catch (err) {
      setError(getErrorMessage(err, 'OTP verification failed.'));
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || cooldown > 0) return;

    setError('');
    setInfo('');
    setResending(true);
    try {
      const res = await resendRegistrationOtp(trimmedEmail);
      setCooldown(res.resend_cooldown_seconds ?? 60);
      setExpiresLeft(res.expires_in_seconds ?? 300);
      setDigits(['', '', '', '', '', '']);
      setInfo('A fresh 6-digit OTP has been generated. Check the FastAPI terminal.');
      inputRefs.current[0]?.focus();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to resend OTP.'));
    } finally {
      setResending(false);
    }
  };

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <AuthSplitLayout>
      <article className="rounded-xl bg-white border border-light-outline-variant/60 shadow-sm p-6 sm:p-8 flex flex-col gap-5">
        {verifiedUser ? (
          <div className="space-y-4 text-center py-2">
            <div className="w-14 h-14 rounded-full bg-[#DCFCE7] text-[#15803D] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="font-headline text-2xl font-bold text-deep-navy">
              Email Verified &amp; Account Created!
            </h2>
            <p className="text-sm text-light-on-surface-variant">
              Welcome, <strong className="text-deep-navy">{verifiedUser.full_name}</strong>. Your{' '}
              <strong>{verifiedUser.role.replace('_', ' ')}</strong> account is registered and awaiting administrator approval before you can sign in.
            </p>
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-6 rounded bg-gradient-to-r from-deep-navy via-royal-blue to-light-secondary text-white font-semibold text-sm hover:opacity-95 transition shadow-sm"
            >
              <ShieldCheck className="w-4 h-4" />
              Go to Sign In
            </Link>
          </div>
        ) : (
          <>
            <header className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-light-secondary-container text-civic-teal flex items-center justify-center shrink-0">
                <MailCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-headline text-2xl font-bold text-deep-navy">
                  Verify Your Email
                </h2>
                <p className="text-sm text-light-on-surface-variant">
                  Enter the 6-digit code printed in the FastAPI terminal.
                </p>
              </div>
            </header>

            <div className="flex items-center justify-between gap-2 rounded bg-auth-surface border border-light-outline-variant/70 px-3.5 py-2.5">
              {initialEmail ? (
                <span className="text-sm font-semibold text-deep-navy truncate">
                  {email}
                </span>
              ) : (
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your registration email"
                  className="w-full bg-transparent text-sm font-medium text-deep-navy focus:outline-none"
                />
              )}
              <button
                type="button"
                onClick={() => {
                  sessionStorage.removeItem('civictrack_pending_otp_email');
                  navigate('/register');
                }}
                className="shrink-0 text-xs font-semibold text-royal-blue hover:text-civic-teal transition-colors"
              >
                Change Email
              </button>
            </div>

            <div className="flex items-center justify-between text-xs text-light-on-surface-variant">
              <span className="inline-flex items-center gap-1 font-mono">
                <Clock className="w-3.5 h-3.5 text-civic-teal" />
                {expiresLeft > 0
                  ? `Expires in ${formatTimer(expiresLeft)}`
                  : 'OTP expired — please resend'}
              </span>
              <span className="font-mono">Dev Mode</span>
            </div>

            {error && (
              <div className="rounded-lg bg-[#FFDAD6] border border-[#BA1A1A]/25 px-4 py-3 text-sm text-[#93000A]">
                {error}
              </div>
            )}

            {info && (
              <div className="rounded-lg bg-light-secondary-container border border-civic-teal/30 px-4 py-3 text-sm text-light-on-secondary-container">
                {info}
              </div>
            )}

            <form onSubmit={handleVerify} className="space-y-4">
              <div className="grid grid-cols-6 gap-2" onPaste={handlePaste}>
                {digits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      inputRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(idx, e)}
                    aria-label={`OTP digit ${idx + 1}`}
                    className="h-12 sm:h-14 w-full text-center font-mono text-lg sm:text-xl font-bold rounded border border-light-outline-variant bg-white text-deep-navy focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none transition-colors"
                  />
                ))}
              </div>

              <button
                type="submit"
                disabled={verifying}
                className="w-full py-2.5 px-6 rounded bg-gradient-to-r from-deep-navy via-royal-blue to-light-secondary text-white font-semibold text-sm hover:opacity-95 disabled:opacity-60 transition shadow-sm"
              >
                {verifying
                  ? 'Verifying OTP...'
                  : 'Verify OTP & Complete Registration'}
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-light-outline-variant/60 text-xs">
              <button
                type="button"
                onClick={handleResend}
                disabled={cooldown > 0 || resending || !email.trim()}
                className="inline-flex items-center gap-1.5 font-semibold text-royal-blue hover:text-civic-teal disabled:text-slate-400 disabled:cursor-not-allowed transition-colors"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`}
                />
                {resending
                  ? 'Resending...'
                  : cooldown > 0
                  ? `Resend OTP in ${cooldown}s`
                  : 'Resend OTP'}
              </button>

              <Link
                to="/register"
                className="inline-flex items-center gap-1 text-light-on-surface-variant hover:text-deep-navy"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Registration
              </Link>
            </div>
          </>
        )}
      </article>
    </AuthSplitLayout>
  );
}
