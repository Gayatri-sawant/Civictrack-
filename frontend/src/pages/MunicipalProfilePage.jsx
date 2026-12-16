import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { getDefaultRouteForUser, useAuth } from '../context/AuthContext';

export default function MunicipalProfilePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(user);
  const [departmentName, setDepartmentName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.get('/auth/me'), api.get('/departments')])
      .then(([meRes, deptRes]) => {
        setProfile(meRes.data);
        const match = (deptRes.data || []).find(
          (d) => d.id === meRes.data?.department_id
        );
        if (match?.department_name) {
          setDepartmentName(match.department_name);
        }
      })
      .catch((err) =>
        setError(getErrorMessage(err, 'Unable to load staff profile details.'))
      )
      .finally(() => setLoading(false));
  }, []);

  const designationLabel =
    profile?.staff_designation === 'DEPARTMENT_HEAD'
      ? 'Department Head'
      : profile?.staff_designation === 'STAFF_MEMBER'
      ? 'Staff Member'
      : 'Unassigned';

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <Link
          to={getDefaultRouteForUser(user)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-royal-blue hover:text-civic-teal transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>
      </div>

      {error && (
        <div className="rounded-xl bg-[#FFDAD6] border border-[#BA1A1A]/25 px-4 py-3 text-sm text-[#93000A]">
          {error}
        </div>
      )}

      {loading && !profile ? (
        <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-10 text-center text-sm text-light-on-surface-variant">
          Loading profile...
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-light-outline-variant/60 shadow-sm overflow-hidden">
          <div className="bg-gradient-to-r from-deep-navy via-[#12354E] to-civic-teal px-6 py-6 text-white flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-white/15 backdrop-blur border border-white/25 flex items-center justify-center">
                <User className="w-7 h-7 text-white" />
              </div>
              <div>
                <h2 className="font-headline text-xl font-bold">
                  {profile?.full_name}
                </h2>
                <p className="text-xs font-mono text-light-on-primary-container">
                  Account ID #{profile?.id} &bull; {designationLabel}
                </p>
              </div>
            </div>
            {profile?.verification_status && (
              <StatusBadge status={profile.verification_status} />
            )}
          </div>

          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
            <div className="rounded-xl bg-auth-surface/70 border border-light-outline-variant/50 p-4 space-y-1">
              <p className="text-xs font-semibold text-light-on-surface-variant flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-civic-teal" /> Department
              </p>
              <p className="font-semibold text-deep-navy">
                {departmentName ||
                  (profile?.department_id
                    ? `Department #${profile.department_id}`
                    : 'Not assigned')}
              </p>
            </div>

            <div className="rounded-xl bg-auth-surface/70 border border-light-outline-variant/50 p-4 space-y-1">
              <p className="text-xs font-semibold text-light-on-surface-variant flex items-center gap-1.5">
                <BadgeCheck className="w-3.5 h-3.5 text-royal-blue" /> Staff Designation
              </p>
              <p className="font-semibold text-deep-navy">{designationLabel}</p>
            </div>

            <div className="rounded-xl bg-auth-surface/70 border border-light-outline-variant/50 p-4 space-y-1">
              <p className="text-xs font-semibold text-light-on-surface-variant flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-royal-blue" /> Email Address
              </p>
              <p className="font-semibold text-deep-navy">{profile?.email}</p>
            </div>

            <div className="rounded-xl bg-auth-surface/70 border border-light-outline-variant/50 p-4 space-y-1">
              <p className="text-xs font-semibold text-light-on-surface-variant flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-civic-teal" /> Phone Number
              </p>
              <p className="font-semibold text-deep-navy">
                {profile?.phone || 'Not provided'}
              </p>
            </div>

            <div className="rounded-xl bg-auth-surface/70 border border-light-outline-variant/50 p-4 space-y-1">
              <p className="text-xs font-semibold text-light-on-surface-variant flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-royal-blue" /> Account Status
              </p>
              <p className="font-semibold text-deep-navy">
                {profile?.is_active ? 'Active & Verified' : 'Inactive'}
              </p>
            </div>

            <div className="rounded-xl bg-auth-surface/70 border border-light-outline-variant/50 p-4 space-y-1">
              <p className="text-xs font-semibold text-light-on-surface-variant">
                System Role
              </p>
              <p className="font-semibold text-deep-navy">{profile?.role}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
