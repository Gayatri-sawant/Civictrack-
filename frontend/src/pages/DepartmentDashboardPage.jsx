import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  MapPin,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';

export default function DepartmentDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, compRes, assignRes] = await Promise.all([
        api.get('/department/dashboard'),
        api.get('/department/complaints'),
        api.get('/department/assignments'),
      ]);
      setDashboard(dashRes.data);
      setComplaints(compRes.data || []);
      setAssignments(assignRes.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load department dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const recentComplaints = useMemo(() => complaints.slice(0, 5), [complaints]);
  const recentAssignments = useMemo(() => assignments.slice(0, 5), [assignments]);

  const recentActivities = useMemo(() => {
    const items = [];
    assignments.slice(0, 12).forEach((a) => {
      if (a.completed_at) {
        items.push({
          id: `comp-${a.id}`,
          title: `${a.complaint_number} marked completed`,
          detail: `Resolved by ${a.staff_name}`,
          status: a.complaint_status,
          timestamp: a.completed_at,
          complaintId: a.complaint_id,
        });
      } else if (a.accepted_at) {
        items.push({
          id: `acc-${a.id}`,
          title: `${a.complaint_number} accepted by staff`,
          detail: `${a.staff_name} accepted assignment`,
          status: a.complaint_status,
          timestamp: a.accepted_at,
          complaintId: a.complaint_id,
        });
      } else if (a.assigned_at) {
        items.push({
          id: `asg-${a.id}`,
          title: `${a.complaint_number} assigned`,
          detail: `Assigned to ${a.staff_name}`,
          status: a.complaint_status,
          timestamp: a.assigned_at,
          complaintId: a.complaint_id,
        });
      }
    });
    return items
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 6);
  }, [assignments]);

  const statusBreakdown = useMemo(() => {
    if (!dashboard) return [];
    const total = Math.max(dashboard.total_complaints || 0, 1);
    return [
      {
        label: 'Submitted / Pending',
        count: dashboard.unassigned_complaints,
        color: 'bg-royal-blue',
        pct: Math.round((dashboard.unassigned_complaints / total) * 100),
      },
      {
        label: 'Assigned',
        count: dashboard.assigned_complaints,
        color: 'bg-indigo-500',
        pct: Math.round((dashboard.assigned_complaints / total) * 100),
      },
      {
        label: 'In Progress',
        count: dashboard.in_progress_complaints,
        color: 'bg-amber-500',
        pct: Math.round((dashboard.in_progress_complaints / total) * 100),
      },
      {
        label: 'Resolved',
        count: dashboard.resolved_complaints,
        color: 'bg-civic-teal',
        pct: Math.round((dashboard.resolved_complaints / total) * 100),
      },
    ];
  }, [dashboard]);

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-10 text-center text-sm text-slate-500">
          Loading municipal department dashboard...
        </div>
      ) : (
        <>
          {/* Department Summary Banner Row */}
          {dashboard && (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-light-outline-variant/60 px-5 py-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-royal-blue/10 text-royal-blue flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-civic-teal">
                    Active Department
                  </p>
                  <h2 className="font-headline text-lg font-bold text-deep-navy">
                    {dashboard.department_name}
                  </h2>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  to="/department/assignments"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-royal-blue text-white text-xs sm:text-sm font-semibold hover:bg-deep-navy transition"
                >
                  <UserPlus className="w-4 h-4" />
                  Assign Complaints ({dashboard.unassigned_complaints})
                </Link>
                <Link
                  to="/department/staff"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-deep-navy text-xs sm:text-sm font-semibold hover:bg-slate-50 transition"
                >
                  <Users className="w-4 h-4 text-civic-teal" />
                  Team ({dashboard.eligible_staff_count})
                </Link>
              </div>
            </div>
          )}

          {/* Statistics Cards */}
          {dashboard && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-4 shadow-sm">
                <p className="text-xs font-semibold text-slate-500">Total Complaints</p>
                <p className="mt-1 font-headline text-2xl font-extrabold text-deep-navy">
                  {dashboard.total_complaints}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-4 shadow-sm">
                <p className="text-xs font-semibold text-slate-500">Pending Assignment</p>
                <p className="mt-1 font-headline text-2xl font-extrabold text-royal-blue">
                  {dashboard.unassigned_complaints}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-4 shadow-sm">
                <p className="text-xs font-semibold text-slate-500">Assigned</p>
                <p className="mt-1 font-headline text-2xl font-extrabold text-indigo-600">
                  {dashboard.assigned_complaints}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-4 shadow-sm">
                <p className="text-xs font-semibold text-slate-500">In Progress</p>
                <p className="mt-1 font-headline text-2xl font-extrabold text-amber-600">
                  {dashboard.in_progress_complaints}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-4 shadow-sm col-span-2 sm:col-span-1">
                <p className="text-xs font-semibold text-slate-500">Resolved</p>
                <p className="mt-1 font-headline text-2xl font-extrabold text-civic-teal">
                  {dashboard.resolved_complaints}
                </p>
              </div>
            </div>
          )}

          {/* Status Overview + Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 bg-white rounded-2xl border border-light-outline-variant/60 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-base font-bold text-deep-navy flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-civic-teal" />
                  Complaint Status Overview
                </h3>
                <Link
                  to="/department/complaints"
                  className="text-xs font-semibold text-royal-blue hover:text-civic-teal inline-flex items-center gap-1"
                >
                  View All <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="space-y-3.5">
                {statusBreakdown.map((item) => (
                  <div key={item.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">{item.label}</span>
                      <span className="font-mono text-slate-500">
                        {item.count} ({item.pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${item.color} transition-all duration-300`}
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="lg:col-span-7 bg-white rounded-2xl border border-light-outline-variant/60 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-base font-bold text-deep-navy flex items-center gap-2">
                  <Activity className="w-4 h-4 text-royal-blue" />
                  Recent Activity
                </h3>
                <Link
                  to="/municipal/history"
                  className="text-xs font-semibold text-royal-blue hover:text-civic-teal inline-flex items-center gap-1"
                >
                  Full History <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              {recentActivities.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  No assignment or resolution activity recorded yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {recentActivities.map((act) => (
                    <div
                      key={act.id}
                      className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-deep-navy truncate">
                          {act.title}
                        </p>
                        <p className="text-xs text-slate-500 flex items-center gap-1.5">
                          <span>{act.detail}</span>
                          <span>&bull;</span>
                          <span className="font-mono">
                            {new Date(act.timestamp).toLocaleString()}
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <StatusBadge status={act.status} />
                        <Link
                          to={`/complaints/${act.complaintId}/track`}
                          className="text-xs font-semibold text-royal-blue hover:underline"
                        >
                          View
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Recent Complaints */}
          <section className="bg-white rounded-2xl border border-light-outline-variant/60 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-headline text-base font-bold text-deep-navy">
                Recent Department Complaints
              </h3>
              <Link
                to="/department/complaints"
                className="text-xs font-semibold text-royal-blue hover:text-civic-teal inline-flex items-center gap-1"
              >
                Explore All Complaints <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Complaint ID</th>
                    <th className="px-4 py-3">Title &amp; Category</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Submitted</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentComplaints.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                        No complaints found in your department.
                      </td>
                    </tr>
                  ) : (
                    recentComplaints.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-royal-blue whitespace-nowrap">
                          {c.complaint_number}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-deep-navy line-clamp-1">
                            {c.title}
                          </p>
                          <p className="text-xs text-slate-500">
                            {c.category_name || 'Uncategorized'}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 max-w-[200px] truncate">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-civic-teal shrink-0" />
                            <span className="truncate">{c.address || '—'}</span>
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <PriorityBadge priority={c.priority} />
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={c.status} />
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                          {c.created_at
                            ? new Date(c.created_at).toLocaleDateString()
                            : '—'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            to={`/complaints/${c.id}/track`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-royal-blue hover:underline"
                          >
                            <Eye className="w-3.5 h-3.5" /> View
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Recent Assignments */}
          <section className="bg-white rounded-2xl border border-light-outline-variant/60 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-headline text-base font-bold text-deep-navy flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-civic-teal" />
                Recent Assignments
              </h3>
              <Link
                to="/department/assignments"
                className="text-xs font-semibold text-royal-blue hover:text-civic-teal inline-flex items-center gap-1"
              >
                Manage Assignments <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Complaint ID</th>
                    <th className="px-4 py-3">Title</th>
                    <th className="px-4 py-3">Assigned Staff</th>
                    <th className="px-4 py-3">Assignment Date</th>
                    <th className="px-4 py-3">Current Status</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentAssignments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                        No assignments created yet.
                      </td>
                    </tr>
                  ) : (
                    recentAssignments.map((a) => (
                      <tr key={a.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-royal-blue whitespace-nowrap">
                          {a.complaint_number}
                        </td>
                        <td className="px-4 py-3 font-medium text-deep-navy max-w-[240px] truncate">
                          {a.complaint_title}
                        </td>
                        <td className="px-4 py-3 text-slate-700">{a.staff_name}</td>
                        <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            {a.assigned_at
                              ? new Date(a.assigned_at).toLocaleString()
                              : '—'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <StatusBadge status={a.complaint_status} />
                            <StatusBadge status={a.assignment_status} />
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            to={`/complaints/${a.complaint_id}/track`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-royal-blue hover:underline"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Track
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
