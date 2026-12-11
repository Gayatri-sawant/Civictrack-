import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Eye, Filter, ShieldAlert, X } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import {
  DonutBreakdownCard,
  HorizontalBarCard,
  MonthlyTrendCard,
} from '../components/AnalyticsCharts';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';

export default function AdminDashboardPage() {
  const [tab, setTab] = useState('analytics');
  const [departments, setDepartments] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [pendingUsers, setPendingUsers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [complaints, setComplaints] = useState([]);

  const [filters, setFilters] = useState({
    start_date: '',
    end_date: '',
    department_id: '',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadAnalytics = useCallback(async () => {
    const params = {};
    if (filters.start_date) params.start_date = filters.start_date;
    if (filters.end_date) params.end_date = filters.end_date;
    if (filters.department_id) params.department_id = filters.department_id;
    const res = await api.get('/admin/analytics', { params });
    setAnalytics(res.data);
  }, [filters]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [deptRes, pendingRes, usersRes, compRes] = await Promise.all([
        api.get('/departments'),
        api.get('/admin/pending-users'),
        api.get('/admin/users'),
        api.get('/admin/complaints'),
      ]);
      setDepartments(deptRes.data || []);
      setPendingUsers(pendingRes.data || []);
      setAllUsers(usersRes.data || []);
      setComplaints(compRes.data || []);
      await loadAnalytics();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load admin console.'));
    } finally {
      setLoading(false);
    }
  }, [loadAnalytics]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleApproval = async (userId, decision) => {
    setError('');
    setSuccess('');
    try {
      await api.patch(`/admin/users/${userId}/${decision}`);
      setSuccess(`User #${userId} ${decision}d successfully.`);
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err, `Failed to ${decision} user.`));
    }
  };

  const handleDesignation = async (userId, staff_designation) => {
    if (!staff_designation) return;
    setError('');
    setSuccess('');
    try {
      await api.patch(`/admin/users/${userId}/designation`, { staff_designation });
      setSuccess(`Updated staff designation for user #${userId}.`);
      await loadAll();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to update designation.'));
    }
  };

  const deptNameById = Object.fromEntries(
    departments.map((d) => [d.id, d.department_name])
  );
  const summary = analytics?.summary;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Admin Command &amp; Analytics
          </h1>
          <p className="text-sm text-slate-500">
            SQL-aggregated platform metrics, user approvals, staff designations, and complaint oversight.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { key: 'analytics', label: 'Analytics & Charts' },
            { key: 'approvals', label: `Pending Approvals (${pendingUsers.length})` },
            { key: 'users', label: `All Users (${allUsers.length})` },
            { key: 'complaints', label: `All Complaints (${complaints.length})` },
          ].map((item) => (
            <button
              key={item.key}
              onClick={() => setTab(item.key)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                tab === item.key
                  ? 'bg-gradient-to-r from-deep-navy via-royal-blue to-light-secondary text-white shadow-sm'
                  : 'bg-white border border-light-outline-variant/70 text-deep-navy hover:bg-auth-surface'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">
          {success}
        </div>
      )}

      {loading && !analytics ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
          Loading admin dashboard...
        </div>
      ) : tab === 'analytics' && analytics ? (
        <div className="space-y-6">
          {/* Filters */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-end gap-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 mr-2 py-2">
              <Filter className="w-4 h-4 text-indigo-600" /> Filters
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                From Date
              </label>
              <input
                type="date"
                value={filters.start_date}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, start_date: e.target.value }))
                }
                className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                To Date
              </label>
              <input
                type="date"
                value={filters.end_date}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, end_date: e.target.value }))
                }
                className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Department
              </label>
              <select
                value={filters.department_id}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, department_id: e.target.value }))
                }
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm"
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.department_name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() =>
                setFilters({ start_date: '', end_date: '', department_id: '' })
              }
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Reset
            </button>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: 'Total Users', val: summary.total_users },
              { label: 'Citizens', val: summary.total_citizens },
              { label: 'Municipal Staff', val: summary.total_municipal_staff },
              { label: 'Pending Approvals', val: summary.pending_approvals, tone: 'text-amber-600' },
              { label: 'Total Complaints', val: summary.total_complaints },
              { label: 'High Priority', val: summary.high_priority_complaints, tone: 'text-rose-600' },
              { label: 'Submitted', val: summary.submitted_complaints },
              { label: 'Assigned', val: summary.assigned_complaints, tone: 'text-blue-600' },
              { label: 'In Progress', val: summary.in_progress_complaints, tone: 'text-amber-600' },
              { label: 'Resolved', val: summary.resolved_complaints, tone: 'text-emerald-600' },
              { label: 'Rejected', val: summary.rejected_complaints, tone: 'text-rose-600' },
              {
                label: 'Avg Resolution (hrs)',
                val: summary.average_resolution_hours ?? '—',
                tone: 'text-indigo-600',
              },
            ].map((k) => (
              <div
                key={k.label}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm"
              >
                <p className="text-xs text-slate-500">{k.label}</p>
                <p className={`text-2xl font-bold mt-1 ${k.tone || 'text-slate-900'}`}>
                  {k.val}
                </p>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <DonutBreakdownCard
              title="Complaints by Status"
              items={analytics.complaints_by_status}
            />
            <DonutBreakdownCard
              title="Complaints by Priority"
              items={analytics.complaints_by_priority}
            />
            <HorizontalBarCard
              title="Complaints by Category"
              items={analytics.complaints_by_category}
            />
            <HorizontalBarCard
              title="Complaints by Department"
              items={analytics.complaints_by_department}
            />
          </div>

          <MonthlyTrendCard
            title="Monthly Submissions vs Resolutions"
            trends={analytics.monthly_trends}
          />

          {/* Department Performance Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
            <div className="px-5 py-4 border-b border-slate-200">
              <h3 className="text-sm font-semibold text-slate-800">
                Department Performance &amp; Average Resolution Time
              </h3>
            </div>
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Department</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Resolved</th>
                  <th className="px-5 py-3">Pending</th>
                  <th className="px-5 py-3">Resolution Rate</th>
                  <th className="px-5 py-3">Avg Resolution (hrs)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analytics.department_performance.map((d) => (
                  <tr key={d.department_id}>
                    <td className="px-5 py-3 font-medium text-slate-900">
                      {d.department_name}
                    </td>
                    <td className="px-5 py-3">{d.total_complaints}</td>
                    <td className="px-5 py-3 text-emerald-700 font-semibold">
                      {d.resolved_complaints}
                    </td>
                    <td className="px-5 py-3 text-amber-700">{d.pending_complaints}</td>
                    <td className="px-5 py-3">{d.resolution_rate_percent}%</td>
                    <td className="px-5 py-3">
                      {d.avg_resolution_hours != null ? `${d.avg_resolution_hours}h` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === 'approvals' ? (
        <div className="space-y-3">
          {pendingUsers.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
              No pending registration requests.
            </div>
          ) : (
            pendingUsers.map((u) => (
              <div
                key={u.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-slate-900">{u.full_name}</h3>
                    <StatusBadge status={u.verification_status} />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {u.email} • Role: <strong>{u.role}</strong>
                    {u.department_id
                      ? ` • Dept: ${deptNameById[u.department_id] || u.department_id}`
                      : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleApproval(u.id, 'approve')}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                  >
                    <Check className="w-3.5 h-3.5" /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApproval(u.id, 'reject')}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100"
                  >
                    <X className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : tab === 'users' ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Staff Designation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allUsers.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{u.full_name}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                    {u.role}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {u.department_id ? deptNameById[u.department_id] || u.department_id : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={u.verification_status} />
                  </td>
                  <td className="px-4 py-3">
                    {u.role === 'MUNICIPAL_STAFF' ? (
                      <div className="flex items-center gap-2">
                        <select
                          value={u.staff_designation || ''}
                          onChange={(e) => handleDesignation(u.id, e.target.value)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                        >
                          <option value="">Unassigned...</option>
                          <option value="DEPARTMENT_HEAD">DEPARTMENT_HEAD</option>
                          <option value="STAFF_MEMBER">STAFF_MEMBER</option>
                        </select>
                        {!u.staff_designation && (
                          <ShieldAlert
                            className="w-4 h-4 text-amber-500"
                            title="Needs designation"
                          />
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">N/A</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Complaint</th>
                <th className="px-4 py-3">Citizen</th>
                <th className="px-4 py-3">Department / Category</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Assigned Staff</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {complaints.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3">
                    <p className="font-mono text-xs font-semibold text-indigo-600">
                      {c.complaint_number}
                    </p>
                    <p className="font-medium text-slate-900">{c.title}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {c.citizen_name || '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {c.department_name || '—'} / {c.category_name || 'Pending'}
                  </td>
                  <td className="px-4 py-3">
                    <PriorityBadge priority={c.priority} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {c.assigned_staff_name || '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      to={`/complaints/${c.id}/track`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      <Eye className="w-3.5 h-3.5" /> Track
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
