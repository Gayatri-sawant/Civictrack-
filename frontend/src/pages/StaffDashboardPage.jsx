import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Eye, MessageSquarePlus, Play, ThumbsUp } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';

export default function StaffDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [modal, setModal] = useState(null); // { action: 'accept'|'start'|'progress'|'resolve', assignment }
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, listRes] = await Promise.all([
        api.get('/staff/dashboard'),
        api.get('/staff/assignments', {
          params: statusFilter ? { status_filter: statusFilter } : {},
        }),
      ]);
      setDashboard(dashRes.data);
      setAssignments(listRes.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load staff assignments.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleActionSubmit = async (e) => {
    e.preventDefault();
    if (!modal) return;
    if (
      (modal.action === 'progress' || modal.action === 'resolve') &&
      remarks.trim().length < 3
    ) {
      setError('Please enter remarks (at least 3 characters).');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const endpoint = `/staff/assignments/${modal.assignment.id}/${modal.action}`;
      const body = remarks.trim() ? { remarks: remarks.trim() } : {};
      await api.post(endpoint, body);
      setSuccess(`Updated ${modal.assignment.complaint_number} (${modal.action}).`);
      setModal(null);
      setRemarks('');
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to update assignment.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Municipal Staff Workspace
        </h1>
        <p className="text-sm text-slate-500">
          {dashboard?.department_name || 'Department'} — Accept assignments, log field progress, and resolve complaints.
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
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Total Assigned</p>
            <p className="text-2xl font-bold text-slate-900">{dashboard.total_assignments}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Pending Accept</p>
            <p className="text-2xl font-bold text-blue-600">{dashboard.pending_acceptance}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Accepted</p>
            <p className="text-2xl font-bold text-indigo-600">{dashboard.accepted_assignments}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className="text-xs text-slate-500">In Progress</p>
            <p className="text-2xl font-bold text-amber-600">{dashboard.in_progress_complaints}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Completed</p>
            <p className="text-2xl font-bold text-emerald-600">{dashboard.completed_assignments}</p>
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
        >
          <option value="">All Assignments</option>
          <option value="ASSIGNED">Pending Acceptance</option>
          <option value="ACCEPTED">Accepted</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Loading your assignments...
        </div>
      ) : assignments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
          No assignments match the selected filter.
        </div>
      ) : (
        <div className="space-y-4">
          {assignments.map((a) => (
            <div
              key={a.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm"
            >
              <div className="space-y-1.5 flex-1 min-w-[260px]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono font-semibold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded">
                    {a.complaint_number}
                  </span>
                  {a.complaint_priority && (
                    <PriorityBadge priority={a.complaint_priority} />
                  )}
                  <StatusBadge status={a.complaint_status} />
                  <StatusBadge status={a.assignment_status} />
                </div>
                <h3 className="font-semibold text-slate-900">{a.complaint_title}</h3>
                <p className="text-xs text-slate-600 line-clamp-2">
                  {a.complaint_description}
                </p>
                <p className="text-xs text-slate-400">
                  Citizen: {a.citizen_name || '—'} • Address: {a.address || '—'} • Assigned by{' '}
                  {a.assigned_by_name}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/complaints/${a.complaint_id}/track`}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50"
                >
                  <Eye className="w-3.5 h-3.5" /> Details
                </Link>

                {a.assignment_status === 'ASSIGNED' && (
                  <button
                    type="button"
                    onClick={() => {
                      setRemarks('');
                      setModal({ action: 'accept', assignment: a });
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
                  >
                    <ThumbsUp className="w-3.5 h-3.5" /> Accept
                  </button>
                )}

                {['ASSIGNED', 'ACCEPTED'].includes(a.assignment_status) &&
                  a.complaint_status === 'ASSIGNED' && (
                    <button
                      type="button"
                      onClick={() => {
                        setRemarks('');
                        setModal({ action: 'start', assignment: a });
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700"
                    >
                      <Play className="w-3.5 h-3.5" /> Start Work
                    </button>
                  )}

                {['ASSIGNED', 'ACCEPTED'].includes(a.assignment_status) && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setRemarks('');
                        setModal({ action: 'progress', assignment: a });
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50"
                    >
                      <MessageSquarePlus className="w-3.5 h-3.5" /> Add Remark
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRemarks('');
                        setModal({ action: 'resolve', assignment: a });
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Resolve
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleActionSubmit}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h2 className="text-lg font-bold text-slate-900 capitalize">
              {modal.action} — {modal.assignment.complaint_number}
            </h2>
            <p className="text-sm text-slate-600">{modal.assignment.complaint_title}</p>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Remarks{' '}
                {modal.action === 'progress' || modal.action === 'resolve'
                  ? '(required)'
                  : '(optional)'}
              </label>
              <textarea
                rows={3}
                required={modal.action === 'progress' || modal.action === 'resolve'}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Describe action taken or field findings..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold"
              >
                {submitting ? 'Updating...' : 'Submit'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
