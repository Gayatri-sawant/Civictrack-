import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, SlidersHorizontal, UserPlus, Users, XCircle } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';

export default function DepartmentDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [tab, setTab] = useState('unassigned');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [assignModal, setAssignModal] = useState(null);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [actionModal, setActionModal] = useState(null); // { type: 'reject' | 'priority', complaint }
  const [remarks, setRemarks] = useState('');
  const [newPriority, setNewPriority] = useState('HIGH');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, compRes, unassRes, staffRes, assignRes] = await Promise.all([
        api.get('/department/dashboard'),
        api.get('/department/complaints'),
        api.get('/department/complaints/unassigned'),
        api.get('/department/staff'),
        api.get('/department/assignments'),
      ]);
      setDashboard(dashRes.data);
      setComplaints({
        all: compRes.data || [],
        unassigned: unassRes.data || [],
      });
      setStaffList(staffRes.data || []);
      setAssignments(assignRes.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load department workspace.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedStaffId || !assignModal) return;
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      await api.post('/assignments/', {
        complaint_id: assignModal.id,
        staff_id: Number(selectedStaffId),
      });
      setSuccess(`Complaint ${assignModal.complaint_number} assigned successfully.`);
      setAssignModal(null);
      setSelectedStaffId('');
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to assign complaint.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleActionSubmit = async (e) => {
    e.preventDefault();
    if (!actionModal) return;
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      if (actionModal.type === 'reject') {
        await api.post(`/complaints/${actionModal.complaint.id}/reject`, {
          remarks: remarks.trim(),
        });
        setSuccess(`Complaint ${actionModal.complaint.complaint_number} rejected.`);
      } else {
        await api.patch(`/ml/complaints/${actionModal.complaint.id}/priority`, {
          priority: newPriority,
          remarks: remarks.trim(),
        });
        setSuccess(
          `Priority updated to ${newPriority} for ${actionModal.complaint.complaint_number}.`
        );
      }
      setActionModal(null);
      setRemarks('');
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Action failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  const shownComplaints =
    tab === 'unassigned' ? complaints.unassigned || [] : complaints.all || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          {dashboard?.department_name || 'Department Head'} Console
        </h1>
        <p className="text-sm text-slate-500">
          Assign incoming department complaints, monitor field staff workload, and track resolution progress.
        </p>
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

      {dashboard && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Total</p>
            <p className="text-2xl font-bold text-slate-900">{dashboard.total_complaints}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Unassigned</p>
            <p className="text-2xl font-bold text-indigo-600">{dashboard.unassigned_complaints}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Assigned</p>
            <p className="text-2xl font-bold text-blue-600">{dashboard.assigned_complaints}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className="text-xs text-slate-500">In Progress</p>
            <p className="text-2xl font-bold text-amber-600">{dashboard.in_progress_complaints}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Resolved</p>
            <p className="text-2xl font-bold text-emerald-600">{dashboard.resolved_complaints}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Eligible Staff</p>
            <p className="text-2xl font-bold text-slate-900">{dashboard.eligible_staff_count}</p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: 'unassigned', label: `Unassigned (${complaints.unassigned?.length || 0})` },
          { key: 'all', label: `All Department Complaints (${complaints.all?.length || 0})` },
          { key: 'assignments', label: `Assignments (${assignments.length})` },
          { key: 'staff', label: `Department Staff (${staffList.length})` },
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

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Loading department data...
        </div>
      ) : tab === 'staff' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {staffList.length === 0 ? (
            <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              No approved staff members found in your department. Ask Admin to approve &amp; designate staff members.
            </div>
          ) : (
            staffList.map((s) => (
              <div
                key={s.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                    <Users className="w-4 h-4 text-indigo-600" />
                    {s.full_name}
                  </h3>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                    {s.active_assignments_count} active
                  </span>
                </div>
                <p className="text-xs text-slate-500">{s.email}</p>
                {s.phone && <p className="text-xs text-slate-500">{s.phone}</p>}
              </div>
            ))
          )}
        </div>
      ) : tab === 'assignments' ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Complaint</th>
                <th className="px-4 py-3">Assigned Staff</th>
                <th className="px-4 py-3">Assignment</th>
                <th className="px-4 py-3">Complaint Status</th>
                <th className="px-4 py-3">Assigned At</th>
                <th className="px-4 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {assignments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    No assignments created yet.
                  </td>
                </tr>
              ) : (
                assignments.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-semibold text-indigo-600">
                        {a.complaint_number}
                      </p>
                      <p className="font-medium text-slate-800">{a.complaint_title}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{a.staff_name}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={a.assignment_status} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={a.complaint_status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {a.assigned_at ? new Date(a.assigned_at).toLocaleString() : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/complaints/${a.complaint_id}/track`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        <Eye className="w-3.5 h-3.5" /> Track
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-3">
          {shownComplaints.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              No complaints in this view.
            </div>
          ) : (
            shownComplaints.map((c) => {
              const canAssign =
                ['SUBMITTED', 'REOPENED'].includes(c.status) &&
                !c.duplicate_of_id &&
                !c.active_assignment_id;
              return (
                <div
                  key={c.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 flex-1 min-w-[260px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded">
                        {c.complaint_number}
                      </span>
                      <PriorityBadge priority={c.priority} />
                      <StatusBadge status={c.status} />
                      {c.duplicate_of_id && (
                        <span className="text-xs px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-medium">
                          Duplicate
                        </span>
                      )}
                    </div>
                    <h3 className="font-semibold text-slate-900">{c.title}</h3>
                    <p className="text-xs text-slate-600 line-clamp-2">{c.description}</p>
                    <p className="text-xs text-slate-400">
                      Citizen: {c.citizen_name || '—'} • Address: {c.address || '—'}
                      {c.assigned_staff_name ? ` • Assigned to ${c.assigned_staff_name}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/complaints/${c.id}/track`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50"
                    >
                      <Eye className="w-3.5 h-3.5" /> Progress
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        setNewPriority(c.priority);
                        setRemarks('');
                        setActionModal({ type: 'priority', complaint: c });
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" /> Priority
                    </button>

                    {['SUBMITTED', 'ASSIGNED', 'IN_PROGRESS', 'REOPENED'].includes(c.status) && (
                      <button
                        type="button"
                        onClick={() => {
                          setRemarks('');
                          setActionModal({ type: 'reject', complaint: c });
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-rose-200 text-rose-700 hover:bg-rose-50"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    )}

                    {canAssign && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedStaffId(staffList[0]?.id ? String(staffList[0].id) : '');
                          setAssignModal(c);
                        }}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
                      >
                        <UserPlus className="w-3.5 h-3.5" /> Assign
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Assign Modal */}
      {assignModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleAssignSubmit}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h2 className="text-lg font-bold text-slate-900">
              Assign {assignModal.complaint_number}
            </h2>
            <p className="text-sm text-slate-600">{assignModal.title}</p>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Select Staff Member
              </label>
              <select
                required
                value={selectedStaffId}
                onChange={(e) => setSelectedStaffId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">Choose staff member...</option>
                {staffList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name} ({s.active_assignments_count} active)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAssignModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !selectedStaffId}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50"
              >
                {submitting ? 'Assigning...' : 'Confirm Assignment'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reject / Priority Modal */}
      {actionModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleActionSubmit}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h2 className="text-lg font-bold text-slate-900">
              {actionModal.type === 'reject'
                ? `Reject ${actionModal.complaint.complaint_number}`
                : `Override Priority — ${actionModal.complaint.complaint_number}`}
            </h2>
            {actionModal.type === 'priority' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  New Priority
                </label>
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="HIGH">HIGH</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="LOW">LOW</option>
                </select>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Remarks
              </label>
              <textarea
                required
                minLength={3}
                rows={3}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Enter justification remarks..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold"
              >
                {submitting ? 'Saving...' : 'Confirm'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
