import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, MapPin, SlidersHorizontal, UserCheck } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import {
  MunicipalFilterBar,
  PaginationControls,
} from '../components/MunicipalFilterBar';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

const PAGE_SIZE = 8;

const STATUS_OPTIONS = [
  { value: 'ASSIGNED', label: 'Assignment: Assigned' },
  { value: 'ACCEPTED', label: 'Assignment: Accepted' },
  { value: 'COMPLETED', label: 'Assignment: Completed' },
  { value: 'CANCELLED', label: 'Assignment: Cancelled' },
];

export default function MunicipalAssignedPage() {
  const { user } = useAuth();
  const isDepartmentHead = user?.staff_designation === 'DEPARTMENT_HEAD';

  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const endpoint = isDepartmentHead
        ? '/department/assignments'
        : '/staff/assignments';
      const res = await api.get(endpoint);
      setAssignments(res.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load assigned complaints.'));
    } finally {
      setLoading(false);
    }
  }, [isDepartmentHead]);

  useEffect(() => {
    loadAssignments();
  }, [loadAssignments]);

  const categories = useMemo(() => {
    const set = new Set(
      assignments.map((a) => a.category_name).filter(Boolean)
    );
    return Array.from(set).sort();
  }, [assignments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assignments.filter((a) => {
      if (q) {
        const matches =
          a.complaint_number?.toLowerCase().includes(q) ||
          a.complaint_title?.toLowerCase().includes(q) ||
          a.staff_name?.toLowerCase().includes(q);
        if (!matches) return false;
      }
      if (statusFilter && a.assignment_status !== statusFilter) return false;
      if (categoryFilter && a.category_name !== categoryFilter) return false;

      if (dateFrom && a.assigned_at) {
        if (new Date(a.assigned_at) < new Date(dateFrom)) return false;
      }
      if (dateTo && a.assigned_at) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        if (new Date(a.assigned_at) > end) return false;
      }
      return true;
    });
  }, [assignments, search, statusFilter, categoryFilter, dateFrom, dateTo]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, categoryFilter, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-5">
      <MunicipalFilterBar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder={
          isDepartmentHead
            ? 'Search complaint ID, title, or staff name...'
            : 'Search complaint ID or title...'
        }
        statusFilter={statusFilter}
        onStatusChange={setStatusFilter}
        statusOptions={STATUS_OPTIONS}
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

      {loading ? (
        <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-10 text-center text-sm text-slate-500">
          Loading assigned complaints...
        </div>
      ) : paginated.length === 0 ? (
        <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-12 text-center text-sm text-slate-500">
          No assigned complaints match your current filters.
        </div>
      ) : (
        <div className="space-y-3.5">
          {paginated.map((a) => (
            <div
              key={a.id}
              className="bg-white rounded-2xl border border-light-outline-variant/60 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1.5 flex-1 min-w-[260px]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono font-semibold text-royal-blue bg-royal-blue/10 px-2.5 py-0.5 rounded">
                    {a.complaint_number}
                  </span>
                  {a.category_name && (
                    <span className="text-xs font-medium px-2.5 py-0.5 rounded bg-slate-100 text-slate-700">
                      {a.category_name}
                    </span>
                  )}
                  <PriorityBadge priority={a.complaint_priority} />
                  <StatusBadge status={a.complaint_status} />
                  <StatusBadge status={a.assignment_status} />
                </div>

                <h3 className="font-headline text-base font-bold text-deep-navy">
                  {a.complaint_title}
                </h3>
                <p className="text-xs text-slate-600 line-clamp-2">
                  {a.complaint_description}
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-0.5">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-civic-teal" />
                    {a.address || 'No address provided'}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5 text-royal-blue" />
                    {isDepartmentHead
                      ? `Assigned to ${a.staff_name}`
                      : `Assigned by ${a.assigned_by_name}`}
                  </span>
                  {a.assigned_at && (
                    <span>Assigned: {new Date(a.assigned_at).toLocaleString()}</span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link
                  to={`/complaints/${a.complaint_id}/track`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 text-deep-navy hover:bg-slate-50 transition"
                >
                  <Eye className="w-3.5 h-3.5 text-royal-blue" />
                  View Details
                </Link>
                {!isDepartmentHead && (
                  <Link
                    to="/municipal/manage"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-royal-blue text-white hover:bg-deep-navy transition"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    Update Work
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <PaginationControls
        page={page}
        totalPages={totalPages}
        totalItems={filtered.length}
        onPageChange={setPage}
      />
    </div>
  );
}
