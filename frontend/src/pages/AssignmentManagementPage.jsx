import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, UserPlus } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

export default function AssignmentManagementPage() {
  const { refreshUnreadCount } = useAuth();
  const [unassigned, setUnassigned] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [assignModal, setAssignModal] = useState(null);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [unassRes, assignRes, staffRes] = await Promise.all([
        api.get('/department/complaints/unassigned'),
        api.get('/department/assignments'),
        api.get('/department/staff'),
      ]);
      setUnassigned(unassRes.data || []);
      setAssignments(assignRes.data || []);
      setStaffList(staffRes.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load assignment workspace.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignModal || !selectedStaffId) return;
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      await api.post('/assignments/', {
        complaint_id: assignModal.id,
        staff_id: Number(selectedStaffId),
      });
      setSuccess(
        `Complaint ${assignModal.complaint_number} assigned successfully.`
      );
      setAssignModal(null);
      setSelectedStaffId('');
      await Promise.all([loadData(), refreshUnreadCount()]);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to assign complaint.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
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

      {loading ? (
        <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-10 text-center text-sm text-slate-500">
          Loading unassigned complaints &amp; assignments...
        </div>
      ) : (
        <>
          {/* Ready for Assignment Queue */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-base font-bold text-deep-navy">
                Unassigned Complaints Ready for Dispatch ({unassigned.length})
              </h3>
            </div>

            {unassigned.length === 0 ? (
              <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-8 text-center text-sm text-slate-500">
                All eligible complaints in your department have been assigned.
              </div>
            ) : (
              <div className="space-y-3">
                {unassigned.map((c) => {
                  const canAssign =
                    ['SUBMITTED', 'REOPENED'].includes(c.status) &&
                    !c.duplicate_of_id &&
                    !c.active_assignment_id;

                  return (
                    <div
                      key={c.id}
                      className="bg-white rounded-2xl border border-light-outline-variant/60 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 flex-1 min-w-[260px]">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-mono font-semibold text-royal-blue bg-royal-blue/10 px-2.5 py-0.5 rounded">
                            {c.complaint_number}
                          </span>
                          <PriorityBadge priority={c.priority} />
                          <StatusBadge status={c.status} />
                          {c.duplicate_of_id && (
                            <span className="text-xs px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                              Linked Duplicate (No Separate Assignment)
                            </span>
                          )}
                        </div>
                        <h4 className="font-headline text-base font-bold text-deep-navy">
                          {c.title}
                        </h4>
                        <p className="text-xs text-slate-600 line-clamp-2">
                          {c.description}
                        </p>
                        <p className="text-xs text-slate-400">
                          Category: {c.category_name || '—'} • Citizen:{' '}
                          {c.citizen_name || '—'} • Address: {c.address || '—'}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Link
                          to={`/complaints/${c.id}/track`}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 text-deep-navy hover:bg-slate-50"
                        >
                          <Eye className="w-3.5 h-3.5 text-royal-blue" /> Details
                        </Link>
                        {canAssign && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedStaffId(
                                staffList[0]?.id ? String(staffList[0].id) : ''
                              );
                              setAssignModal(c);
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-royal-blue text-white hover:bg-deep-navy transition"
                          >
                            <UserPlus className="w-3.5 h-3.5" /> Assign Staff
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Existing Assignment Records Table */}
          <section className="bg-white rounded-2xl border border-light-outline-variant/60 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h3 className="font-headline text-base font-bold text-deep-navy">
                Department Assignment Records ({assignments.length})
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Complaint</th>
                    <th className="px-4 py-3">Assigned Staff</th>
                    <th className="px-4 py-3">Assignment Status</th>
                    <th className="px-4 py-3">Complaint Status</th>
                    <th className="px-4 py-3">Assigned At</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {assignments.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-10 text-center text-slate-500"
                      >
                        No assignments created yet.
                      </td>
                    </tr>
                  ) : (
                    assignments.map((a) => (
                      <tr key={a.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <p className="font-mono text-xs font-semibold text-royal-blue">
                            {a.complaint_number}
                          </p>
                          <p className="font-medium text-deep-navy max-w-[240px] truncate">
                            {a.complaint_title}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {a.staff_name}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={a.assignment_status} />
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={a.complaint_status} />
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                          {a.assigned_at
                            ? new Date(a.assigned_at).toLocaleString()
                            : '—'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            to={`/complaints/${a.complaint_id}/track`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-royal-blue hover:underline"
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
          </section>
        </>
      )}

      {/* Assign Staff Modal */}
      {assignModal && (
        <div className="fixed inset-0 z-50 bg-deep-navy/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAssignSubmit}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h2 className="font-headline text-lg font-bold text-deep-navy">
              Assign {assignModal.complaint_number}
            </h2>
            <p className="text-sm text-slate-600">{assignModal.title}</p>

            <div>
              <label className="block text-xs font-semibold text-deep-navy mb-1">
                Select Eligible Staff Member
              </label>
              <select
                required
                value={selectedStaffId}
                onChange={(e) => setSelectedStaffId(e.target.value)}
                className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm"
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
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !selectedStaffId}
                className="px-4 py-2 rounded-xl bg-royal-blue text-white text-sm font-semibold hover:bg-deep-navy disabled:opacity-50"
              >
                {submitting ? 'Assigning...' : 'Confirm Assignment'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
