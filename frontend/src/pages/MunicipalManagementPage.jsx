import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Eye,
  MessageSquarePlus,
  Play,
  SlidersHorizontal,
  ThumbsUp,
  UserPlus,
  XCircle,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import {
  MunicipalFilterBar,
  PaginationControls,
} from '../components/MunicipalFilterBar';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

const PAGE_SIZE = 8;

const HEAD_STATUS_OPTIONS = [
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'REOPENED', label: 'Reopened' },
  { value: 'REJECTED', label: 'Rejected' },
];

const STAFF_STATUS_OPTIONS = [
  { value: 'ASSIGNED', label: 'Pending Acceptance' },
  { value: 'ACCEPTED', label: 'Accepted' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export default function MunicipalManagementPage() {
  const { user, refreshUnreadCount } = useAuth();
  const isDepartmentHead = user?.staff_designation === 'DEPARTMENT_HEAD';

  const [records, setRecords] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  // Staff modal: { action: 'accept'|'start'|'progress'|'resolve', item }
  const [staffModal, setStaffModal] = useState(null);
  // Head action modal: { type: 'reject'|'priority', item }
  const [headModal, setHeadModal] = useState(null);
  // Head assign modal
  const [assignModal, setAssignModal] = useState(null);
  const [selectedStaffId, setSelectedStaffId] = useState('');

  const [remarks, setRemarks] = useState('');
  const [newPriority, setNewPriority] = useState('HIGH');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (isDepartmentHead) {
        const [compRes, staffRes] = await Promise.all([
          api.get('/department/complaints'),
          api.get('/department/staff'),
        ]);
        setRecords(compRes.data || []);
        setStaffList(staffRes.data || []);
      } else {
        const res = await api.get('/staff/assignments');
        setRecords(res.data || []);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load complaint management queue.'));
    } finally {
      setLoading(false);
    }
  }, [isDepartmentHead]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const categories = useMemo(() => {
    const set = new Set(records.map((r) => r.category_name).filter(Boolean));
    return Array.from(set).sort();
  }, [records]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((item) => {
      const title = isDepartmentHead ? item.title : item.complaint_title;
      const status = isDepartmentHead ? item.status : item.assignment_status;
      const dateVal = isDepartmentHead ? item.created_at : item.assigned_at;

      if (q) {
        const match =
          item.complaint_number?.toLowerCase().includes(q) ||
          title?.toLowerCase().includes(q);
        if (!match) return false;
      }
      if (statusFilter && status !== statusFilter) return false;
      if (categoryFilter && item.category_name !== categoryFilter) return false;

      if (dateFrom && dateVal && new Date(dateVal) < new Date(dateFrom)) {
        return false;
      }
      if (dateTo && dateVal) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        if (new Date(dateVal) > end) return false;
      }
      return true;
    });
  }, [records, isDepartmentHead, search, statusFilter, categoryFilter, dateFrom, dateTo]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, categoryFilter, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleStaffActionSubmit = async (e) => {
    e.preventDefault();
    if (!staffModal) return;
    if (
      (staffModal.action === 'progress' || staffModal.action === 'resolve') &&
      remarks.trim().length < 3
    ) {
      setError('Please enter remarks (at least 3 characters).');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const endpoint = `/staff/assignments/${staffModal.item.id}/${staffModal.action}`;
      const body = remarks.trim() ? { remarks: remarks.trim() } : {};
      await api.post(endpoint, body);
      setSuccess(
        `Updated ${staffModal.item.complaint_number} (${staffModal.action}).`
      );
      setStaffModal(null);
      setRemarks('');
      await Promise.all([loadData(), refreshUnreadCount()]);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to update complaint progress.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleHeadActionSubmit = async (e) => {
    e.preventDefault();
    if (!headModal) return;
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      if (headModal.type === 'reject') {
        await api.post(`/complaints/${headModal.item.id}/reject`, {
          remarks: remarks.trim(),
        });
        setSuccess(`Complaint ${headModal.item.complaint_number} rejected.`);
      } else {
        await api.patch(`/ml/complaints/${headModal.item.id}/priority`, {
          priority: newPriority,
          remarks: remarks.trim(),
        });
        setSuccess(
          `Priority updated to ${newPriority} for ${headModal.item.complaint_number}.`
        );
      }
      setHeadModal(null);
      setRemarks('');
      await Promise.all([loadData(), refreshUnreadCount()]);
    } catch (err) {
      setError(getErrorMessage(err, 'Action failed.'));
    } finally {
      setSubmitting(false);
    }
  };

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
      setSuccess(`Assigned ${assignModal.complaint_number} successfully.`);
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
    <div className="space-y-5">
      <MunicipalFilterBar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search complaint ID or title..."
        statusFilter={statusFilter}
        onStatusChange={setStatusFilter}
        statusOptions={isDepartmentHead ? HEAD_STATUS_OPTIONS : STAFF_STATUS_OPTIONS}
        categoryFilter={categoryFilter}
        onCategoryChange={setCategoryFilter}
        categories={categories}
        dateFrom={dateFrom}
        onDateFromChange={setDateFrom}
        dateTo={dateTo}
        onDateToChange={setDateTo}
        onReset={() => {
          setSearch('');
          setStatusFilter('');
          setCategoryFilter('');
          setDateFrom('');
          setDateTo('');
        }}
      />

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
          Loading complaints...
        </div>
      ) : paginated.length === 0 ? (
        <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-12 text-center text-sm text-slate-500">
          No complaints match your filters.
        </div>
      ) : (
        <div className="space-y-3.5">
          {paginated.map((item) => {
            if (isDepartmentHead) {
              const canAssign =
                ['SUBMITTED', 'REOPENED'].includes(item.status) &&
                !item.duplicate_of_id &&
                !item.active_assignment_id;

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-light-outline-variant/60 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 flex-1 min-w-[260px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-royal-blue bg-royal-blue/10 px-2.5 py-0.5 rounded">
                        {item.complaint_number}
                      </span>
                      <PriorityBadge priority={item.priority} />
                      <StatusBadge status={item.status} />
                      {item.duplicate_of_id && (
                        <span className="text-xs px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-medium">
                          Duplicate
                        </span>
                      )}
                    </div>
                    <h3 className="font-headline text-base font-bold text-deep-navy">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 line-clamp-2">
                      {item.description}
                    </p>
                    <p className="text-xs text-slate-400">
                      Citizen: {item.citizen_name || '—'} • Address:{' '}
                      {item.address || '—'}
                      {item.assigned_staff_name
                        ? ` • Assigned to ${item.assigned_staff_name}`
                        : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/complaints/${item.id}/track`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 text-deep-navy hover:bg-slate-50"
                    >
                      <Eye className="w-3.5 h-3.5 text-royal-blue" /> Details
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        setNewPriority(item.priority);
                        setRemarks('');
                        setHeadModal({ type: 'priority', item });
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 text-deep-navy hover:bg-slate-50"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-civic-teal" /> Priority
                    </button>

                    {['SUBMITTED', 'ASSIGNED', 'IN_PROGRESS', 'REOPENED'].includes(
                      item.status
                    ) && (
                      <button
                        type="button"
                        onClick={() => {
                          setRemarks('');
                          setHeadModal({ type: 'reject', item });
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border border-rose-200 text-rose-700 hover:bg-rose-50"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    )}

                    {canAssign && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedStaffId(
                            staffList[0]?.id ? String(staffList[0].id) : ''
                          );
                          setAssignModal(item);
                        }}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-royal-blue text-white hover:bg-deep-navy transition"
                      >
                        <UserPlus className="w-3.5 h-3.5" /> Assign
                      </button>
                    )}
                  </div>
                </div>
              );
            }

            // STAFF MEMBER card with strict allowed actions
            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-light-outline-variant/60 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1 min-w-[260px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-semibold text-royal-blue bg-royal-blue/10 px-2.5 py-0.5 rounded">
                      {item.complaint_number}
                    </span>
                    {item.complaint_priority && (
                      <PriorityBadge priority={item.complaint_priority} />
                    )}
                    <StatusBadge status={item.complaint_status} />
                    <StatusBadge status={item.assignment_status} />
                  </div>
                  <h3 className="font-headline text-base font-bold text-deep-navy">
                    {item.complaint_title}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {item.complaint_description}
                  </p>
                  <p className="text-xs text-slate-400">
                    Citizen: {item.citizen_name || '—'} • Address:{' '}
                    {item.address || '—'} • Assigned by {item.assigned_by_name}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/complaints/${item.complaint_id}/track`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 text-deep-navy hover:bg-slate-50"
                  >
                    <Eye className="w-3.5 h-3.5 text-royal-blue" /> Details
                  </Link>

                  {item.assignment_status === 'ASSIGNED' && (
                    <button
                      type="button"
                      onClick={() => {
                        setRemarks('');
                        setStaffModal({ action: 'accept', item });
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-royal-blue text-white hover:bg-deep-navy"
                    >
                      <ThumbsUp className="w-3.5 h-3.5" /> Accept
                    </button>
                  )}

                  {['ASSIGNED', 'ACCEPTED'].includes(item.assignment_status) &&
                    item.complaint_status === 'ASSIGNED' && (
                      <button
                        type="button"
                        onClick={() => {
                          setRemarks('');
                          setStaffModal({ action: 'start', item });
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700"
                      >
                        <Play className="w-3.5 h-3.5" /> Start Work
                      </button>
                    )}

                  {['ASSIGNED', 'ACCEPTED'].includes(item.assignment_status) && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setRemarks('');
                          setStaffModal({ action: 'progress', item });
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 text-deep-navy hover:bg-slate-50"
                      >
                        <MessageSquarePlus className="w-3.5 h-3.5 text-civic-teal" />{' '}
                        Add Remark
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRemarks('');
                          setStaffModal({ action: 'resolve', item });
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-civic-teal text-white hover:bg-[#00737C]"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Resolve
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <PaginationControls
        page={page}
        totalPages={totalPages}
        totalItems={filtered.length}
        onPageChange={setPage}
      />

      {/* Staff Work Modal */}
      {staffModal && (
        <div className="fixed inset-0 z-50 bg-deep-navy/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleStaffActionSubmit}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h2 className="font-headline text-lg font-bold text-deep-navy capitalize">
              {staffModal.action} — {staffModal.item.complaint_number}
            </h2>
            <p className="text-sm text-slate-600">
              {staffModal.item.complaint_title}
            </p>
            <div>
              <label className="block text-xs font-semibold text-deep-navy mb-1">
                Remarks{' '}
                {staffModal.action === 'progress' ||
                staffModal.action === 'resolve'
                  ? '(required)'
                  : '(optional)'}
              </label>
              <textarea
                rows={3}
                required={
                  staffModal.action === 'progress' ||
                  staffModal.action === 'resolve'
                }
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Describe action taken or field findings..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-royal-blue focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setStaffModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-royal-blue text-white text-sm font-semibold hover:bg-deep-navy disabled:opacity-50"
              >
                {submitting ? 'Updating...' : 'Submit'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Department Head Assign Modal */}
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
                Select Staff Member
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

      {/* Department Head Reject / Priority Modal */}
      {headModal && (
        <div className="fixed inset-0 z-50 bg-deep-navy/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleHeadActionSubmit}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h2 className="font-headline text-lg font-bold text-deep-navy">
              {headModal.type === 'reject'
                ? `Reject ${headModal.item.complaint_number}`
                : `Override Priority — ${headModal.item.complaint_number}`}
            </h2>
            {headModal.type === 'priority' && (
              <div>
                <label className="block text-xs font-semibold text-deep-navy mb-1">
                  New Priority
                </label>
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm"
                >
                  <option value="HIGH">HIGH</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="LOW">LOW</option>
                </select>
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-deep-navy mb-1">
                Remarks (required)
              </label>
              <textarea
                required
                minLength={3}
                rows={3}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Enter justification remarks..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-royal-blue focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setHeadModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-deep-navy text-white text-sm font-semibold hover:bg-slate-800"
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
