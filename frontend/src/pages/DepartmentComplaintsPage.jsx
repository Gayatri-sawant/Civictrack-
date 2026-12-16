import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, MapPin, SlidersHorizontal } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import {
  MunicipalFilterBar,
  PaginationControls,
} from '../components/MunicipalFilterBar';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'REOPENED', label: 'Reopened' },
  { value: 'REJECTED', label: 'Rejected' },
];

export default function DepartmentComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/department/complaints');
      setComplaints(res.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load department complaints.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  const categories = useMemo(() => {
    const set = new Set(
      complaints.map((c) => c.category_name).filter(Boolean)
    );
    return Array.from(set).sort();
  }, [complaints]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((c) => {
      if (q) {
        const match =
          c.complaint_number?.toLowerCase().includes(q) ||
          c.title?.toLowerCase().includes(q) ||
          c.address?.toLowerCase().includes(q);
        if (!match) return false;
      }
      if (statusFilter && c.status !== statusFilter) return false;
      if (categoryFilter && c.category_name !== categoryFilter) return false;
      if (dateFrom && c.created_at) {
        if (new Date(c.created_at) < new Date(dateFrom)) return false;
      }
      if (dateTo && c.created_at) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        if (new Date(c.created_at) > end) return false;
      }
      return true;
    });
  }, [complaints, search, statusFilter, categoryFilter, dateFrom, dateTo]);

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
        searchPlaceholder="Search complaint ID, title, or address..."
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
          Loading department complaints...
        </div>
      ) : paginated.length === 0 ? (
        <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-12 text-center text-sm text-slate-500">
          No department complaints match your selected filters.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-light-outline-variant/60 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Complaint ID</th>
                  <th className="px-4 py-3">Title &amp; Category</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Priority &amp; Status</th>
                  <th className="px-4 py-3">Assigned Staff</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-mono text-xs font-semibold text-royal-blue">
                        {c.complaint_number}
                      </span>
                      {c.duplicate_of_id && (
                        <span className="block mt-1 w-fit text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                          Duplicate
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 max-w-[260px]">
                      <p className="font-semibold text-deep-navy truncate">{c.title}</p>
                      <p className="text-xs text-slate-500">
                        {c.category_name || 'Uncategorized'} • Citizen: {c.citizen_name || '—'}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 max-w-[190px] truncate">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-civic-teal shrink-0" />
                        <span className="truncate">{c.address || '—'}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <PriorityBadge priority={c.priority} />
                        <StatusBadge status={c.status} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {c.assigned_staff_name || (
                        <span className="text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {c.created_at
                        ? new Date(c.created_at).toLocaleDateString()
                        : '—'}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/complaints/${c.id}/track`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 text-deep-navy hover:bg-slate-50"
                        >
                          <Eye className="w-3.5 h-3.5 text-royal-blue" /> Details
                        </Link>
                        <Link
                          to="/municipal/manage"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-royal-blue hover:bg-royal-blue/10"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" /> Manage
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
