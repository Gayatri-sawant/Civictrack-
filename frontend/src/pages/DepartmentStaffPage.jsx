import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, Search, UserCheck, Users } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';

export default function DepartmentStaffPage() {
  const [staffList, setStaffList] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [staffRes, assignRes] = await Promise.all([
        api.get('/department/staff'),
        api.get('/department/assignments'),
      ]);
      setStaffList(staffRes.data || []);
      setAssignments(assignRes.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load department staff team.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return staffList;
    return staffList.filter(
      (s) =>
        s.full_name?.toLowerCase().includes(q) ||
        s.email?.toLowerCase().includes(q)
    );
  }, [staffList, search]);

  const activeByStaff = useMemo(() => {
    const map = {};
    assignments.forEach((a) => {
      if (['ASSIGNED', 'ACCEPTED'].includes(a.assignment_status)) {
        if (!map[a.staff_id]) map[a.staff_id] = [];
        map[a.staff_id].push(a);
      }
    });
    return map;
  }, [assignments]);

  const totalActiveTasks = useMemo(
    () =>
      staffList.reduce(
        (sum, s) => sum + (s.active_assignments_count || 0),
        0
      ),
    [staffList]
  );

  const availableCount = useMemo(
    () =>
      staffList.filter((s) => (s.active_assignments_count || 0) === 0).length,
    [staffList]
  );

  return (
    <div className="space-y-5">
      {/* Team Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">
            Eligible Staff Members
          </p>
          <p className="mt-1 font-headline text-2xl font-extrabold text-deep-navy">
            {staffList.length}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">
            Active Field Tasks
          </p>
          <p className="mt-1 font-headline text-2xl font-extrabold text-royal-blue">
            {totalActiveTasks}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">
            Available (0 Active)
          </p>
          <p className="mt-1 font-headline text-2xl font-extrabold text-civic-teal">
            {availableCount}
          </p>
        </div>
      </div>

      {/* Search Bar & Permissions Note */}
      <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search staff by name or email..."
            className="h-10 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm text-deep-navy placeholder:text-slate-400 focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/15"
          />
        </div>
        <p className="text-xs text-slate-500">
          Account approvals and staff designations are managed by the Admin console.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-10 text-center text-sm text-slate-500">
          Loading department staff...
        </div>
      ) : filteredStaff.length === 0 ? (
        <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-12 text-center text-sm text-slate-500">
          No approved staff members found in your department matching your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredStaff.map((s) => {
            const staffActive = activeByStaff[s.id] || [];
            return (
              <div
                key={s.id}
                className="bg-white rounded-2xl border border-light-outline-variant/60 p-5 shadow-sm flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-deep-navy to-civic-teal text-white font-bold text-sm flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-headline font-bold text-deep-navy truncate">
                        {s.full_name}
                      </h3>
                      <p className="text-[11px] font-semibold text-civic-teal uppercase tracking-wider">
                        Staff Member
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-royal-blue/10 text-royal-blue shrink-0">
                    <UserCheck className="w-3.5 h-3.5" />
                    {s.active_assignments_count} active
                  </span>
                </div>

                <div className="space-y-1 text-xs text-slate-600 border-t border-slate-100 pt-3">
                  <p className="flex items-center gap-2 truncate">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{s.email}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{s.phone || 'Not provided'}</span>
                  </p>
                </div>

                {staffActive.length > 0 && (
                  <div className="border-t border-slate-100 pt-3 space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Current Assignments
                    </p>
                    <div className="space-y-1.5">
                      {staffActive.slice(0, 3).map((a) => (
                        <div
                          key={a.id}
                          className="flex items-center justify-between gap-2 text-xs bg-slate-50 rounded-lg px-2.5 py-1.5"
                        >
                          <Link
                            to={`/complaints/${a.complaint_id}/track`}
                            className="font-mono font-semibold text-royal-blue hover:underline truncate"
                          >
                            {a.complaint_number}
                          </Link>
                          <StatusBadge status={a.complaint_status} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
