import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Check,
  Landmark,
  Lock,
  Mail,
  Phone,
  User,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import AuthSplitLayout from '../components/AuthSplitLayout';
import { useAuth } from '../context/AuthContext';

const ROLE_OPTIONS = [
  {
    value: 'CITIZEN',
    title: 'Citizen',
    description: 'Report civic issues and track complaints.',
    Icon: User,
  },
  {
    value: 'MUNICIPAL_STAFF',
    title: 'Municipal Staff',
    description: 'Manage and resolve civic complaints.',
    Icon: Landmark,
  },
];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
    role: 'CITIZEN',
    department_id: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get('/departments')
      .then((res) => setDepartments(res.data || []))
      .catch(() => {});
  }, []);

  const handleRoleSelect = (roleValue) => {
    setForm((prev) => ({
      ...prev,
      role: roleValue,
      department_id: roleValue === 'CITIZEN' ? '' : prev.department_id,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.full_name.trim().length < 3) {
      setError('Full name must be at least 3 characters.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (form.password !== form.confirm_password) {
      setError('Passwords do not match.');
      return;
    }
    if (form.role === 'MUNICIPAL_STAFF' && !form.department_id) {
      setError('Municipal staff must select a department.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        full_name: form.full_name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim() || null,
        password: form.password,
        confirm_password: form.confirm_password,
        role: form.role,
        department_id:
          form.role === 'MUNICIPAL_STAFF' ? Number(form.department_id) : null,
      };
      const otpResponse = await register(payload);
      sessionStorage.setItem('civictrack_pending_otp_email', otpResponse.email);
      navigate('/verify-otp', {
        state: {
          email: otpResponse.email,
          expiresIn: otpResponse.expires_in_seconds,
          cooldown: otpResponse.resend_cooldown_seconds,
        },
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      heading="Building Better Cities, Together."
      description="Connect citizens with municipal authorities to report civic issues, track resolutions and build better communities."
    >
      <article className="rounded-xl bg-white border border-light-outline-variant/60 shadow-sm hover:shadow-md transition-shadow duration-300 p-5 sm:p-7 flex flex-col gap-4 animate-auth-fade-up">
        {/* 1 & 2. Heading & Short Description */}
        <header className="flex flex-col gap-0.5">
          <h2 className="font-headline text-2xl font-bold text-deep-navy">
            Create Account
          </h2>
          <p className="text-sm text-light-on-surface-variant">
            Choose your account type and verify your email to get started.
          </p>
        </header>

        {error && (
          <div className="rounded-lg bg-[#FFDAD6] border border-[#BA1A1A]/25 px-3.5 py-2.5 text-sm text-[#93000A]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          {/* 3. Selectable Role Cards */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-light-on-surface">
              Select Account Type
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ROLE_OPTIONS.map(({ value, title, description, Icon }) => {
                const isSelected = form.role === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => handleRoleSelect(value)}
                    aria-pressed={isSelected}
                    className={`relative text-left rounded-xl border p-3.5 transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-royal-blue/25 ${
                      isSelected
                        ? 'border-royal-blue bg-gradient-to-br from-royal-blue/[0.06] to-civic-teal/[0.08] ring-1 ring-royal-blue/30 shadow-sm'
                        : 'border-light-outline-variant/80 bg-auth-surface/50 hover:border-royal-blue/50 hover:bg-white'
                    }`}
                  >
                    {isSelected && (
                      <span
                        className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-gradient-to-r from-royal-blue to-civic-teal text-white flex items-center justify-center shadow-sm"
                        aria-hidden="true"
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}

                    <div className="flex items-start gap-2.5 pr-5">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-royal-blue text-white'
                            : 'bg-white border border-light-outline-variant/70 text-deep-navy'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-deep-navy leading-tight">
                          {title}
                        </p>
                        <p className="text-xs text-light-on-surface-variant mt-0.5 leading-snug">
                          {description}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {form.role === 'MUNICIPAL_STAFF' && (
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-light-on-surface">
                Department
              </span>
              <div className="relative flex items-center">
                <Building2 className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none" />
                <select
                  required
                  value={form.department_id}
                  onChange={(e) =>
                    setForm({ ...form, department_id: e.target.value })
                  }
                  className="w-full h-10 rounded-lg border border-light-outline-variant bg-white pl-9 pr-3 text-sm text-light-on-surface focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none transition-colors"
                >
                  <option value="">Select department...</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.department_name}
                    </option>
                  ))}
                </select>
              </div>
            </label>
          )}

          {/* 4. Full Name */}
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-light-on-surface">
              Full Name
            </span>
            <div className="relative flex items-center">
              <User className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none" />
              <input
                type="text"
                required
                minLength={3}
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder="Your full name"
                className="w-full h-10 rounded-lg border border-light-outline-variant bg-white pl-10 pr-3 text-sm text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none transition-colors"
              />
            </div>
          </label>

          {/* 5. Email Address and Phone Number side by side */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-light-on-surface">
                Email Address
              </span>
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  className="w-full h-10 rounded-lg border border-light-outline-variant bg-white pl-10 pr-3 text-sm text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none transition-colors"
                />
              </div>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-light-on-surface">
                Phone Number (optional)
              </span>
              <div className="relative flex items-center">
                <Phone className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none" />
                <input
                  type="tel"
                  maxLength={15}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="Phone number"
                  className="w-full h-10 rounded-lg border border-light-outline-variant bg-white pl-10 pr-3 text-sm text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none transition-colors"
                />
              </div>
            </label>
          </div>

          {/* 6. Password and Confirm Password side by side */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-light-on-surface">
                Password (min 8 chars)
              </span>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Password"
                  className="w-full h-10 rounded-lg border border-light-outline-variant bg-white pl-10 pr-3 text-sm text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none transition-colors"
                />
              </div>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-light-on-surface">
                Confirm Password
              </span>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-light-on-surface-variant absolute left-3 pointer-events-none" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.confirm_password}
                  onChange={(e) =>
                    setForm({ ...form, confirm_password: e.target.value })
                  }
                  placeholder="Confirm password"
                  className="w-full h-10 rounded-lg border border-light-outline-variant bg-white pl-10 pr-3 text-sm text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none transition-colors"
                />
              </div>
            </label>
          </div>

          {/* 7. Create Account Button */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full h-10 mt-0.5 inline-flex items-center justify-center gap-2 px-6 rounded-lg bg-gradient-to-r from-deep-navy via-royal-blue to-civic-teal text-white font-semibold text-sm hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 disabled:opacity-60 disabled:hover:translate-y-0 transition-all duration-200 shadow-sm"
          >
            <span>
              {submitting ? 'Sending Verification OTP...' : 'Create Account'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* 8. Already registered? Sign In */}
        <p className="text-center text-sm text-light-on-surface-variant pt-1 border-t border-light-outline-variant/50">
          Already registered?{' '}
          <Link
            to="/login"
            className="font-semibold text-royal-blue hover:text-civic-teal transition-colors"
          >
            Sign In
          </Link>
        </p>
      </article>
    </AuthSplitLayout>
  );
}
