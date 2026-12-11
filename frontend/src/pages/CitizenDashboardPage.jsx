import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, MapPin, PlusCircle, Search } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';

export default function CitizenDashboardPage({ view = 'dashboard' }) {
  const [complaints, setComplaints] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    Promise.all([api.get('/complaints/my-complaints'), api.get('/categories')])
      .then(([compRes, catRes]) => {
        setComplaints(compRes.data || []);
        setCategories(catRes.data || []);
      })
      .catch((err) => {
        setError(getErrorMessage(err, 'Failed to load your complaints.'));
      })
      .finally(() => setLoading(false));
  }, []);

  const categoryMap = useMemo(() => {
    const map = {};
    categories.forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, [categories]);

  const filtered = useMemo(() => {
    return complaints.filter((c) => {
      if (statusFilter && c.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hit =
          c.complaint_number?.toLowerCase().includes(q) ||
          c.title?.toLowerCase().includes(q) ||
          c.address?.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [complaints, statusFilter, search]);

  const stats = useMemo(() => {
    const total = complaints.length;
    const active = complaints.filter((c) =>
      ['SUBMITTED', 'ASSIGNED', 'IN_PROGRESS', 'REOPENED'].includes(c.status)
    ).length;
    const resolved = complaints.filter((c) => c.status === 'RESOLVED').length;
    return { total, active, resolved };
  }, [complaints]);

  const sectionHeading =
    view === 'track'
      ? 'Select a Complaint to Track'
      : view === 'complaints'
      ? 'All Submitted Complaints'
      : 'Recent Complaints';

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      {view !== 'track' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-5 shadow-sm">
            <p className="text-xs font-semibold text-light-on-surface-variant uppercase tracking-wide">
              Total Submitted
            </p>
            <p className="mt-1.5 text-3xl font-extrabold font-headline text-deep-navy">
              {stats.total}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-5 shadow-sm">
            <p className="text-xs font-semibold text-light-on-surface-variant uppercase tracking-wide">
              Active / In Progress
            </p>
            <p className="mt-1.5 text-3xl font-extrabold font-headline text-royal-blue">
              {stats.active}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-5 shadow-sm">
            <p className="text-xs font-semibold text-light-on-surface-variant uppercase tracking-wide">
              Resolved
            </p>
            <p className="mt-1.5 text-3xl font-extrabold font-headline text-civic-teal">
              {stats.resolved}
            </p>
          </div>
        </div>
      )}

      {/* Section Header + Search / Status Filter */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-headline text-lg font-bold text-deep-navy">
            {sectionHeading}
          </h2>
          {view !== 'dashboard' && (
            <Link
              to="/citizen/submit"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-deep-navy via-royal-blue to-civic-teal text-white text-xs font-semibold hover:opacity-95 transition shadow-sm"
            >
              <PlusCircle className="w-4 h-4" />
              Report an Issue
            </Link>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-4 flex flex-wrap gap-3 items-center justify-between shadow-sm">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by complaint number, title, or address..."
              className="w-full rounded-xl border border-light-outline-variant pl-9 pr-3 py-2 text-sm focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-light-outline-variant bg-white px-3.5 py-2 text-sm focus:border-royal-blue focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="REOPENED">Reopened</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-[#FFDAD6] border border-[#BA1A1A]/25 px-4 py-3 text-sm text-[#93000A]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-10 text-center text-sm text-light-on-surface-variant">
          Loading complaints...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-12 text-center space-y-3">
          <p className="text-base font-semibold text-deep-navy">No complaints found</p>
          <p className="text-sm text-light-on-surface-variant">
            {complaints.length === 0
              ? 'Report a civic issue in your neighborhood to get started.'
              : 'Try clearing your search or status filter.'}
          </p>
          {complaints.length === 0 && (
            <Link
              to="/citizen/submit"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-deep-navy via-royal-blue to-civic-teal text-white text-sm font-semibold"
            >
              <PlusCircle className="w-4 h-4" /> Submit First Complaint
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((c) => {
            const cat = categoryMap[c.category_id];
            return (
              <div
                key={c.id}
                className="bg-white rounded-2xl border border-light-outline-variant/60 p-5 shadow-sm hover:border-royal-blue/50 transition flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-mono font-semibold text-royal-blue bg-[#DCE9F5] px-2.5 py-1 rounded">
                      {c.complaint_number}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <PriorityBadge priority={c.priority || 'MEDIUM'} />
                      <StatusBadge status={c.status || 'SUBMITTED'} />
                    </div>
                  </div>
                  <h3 className="text-base font-bold text-deep-navy">{c.title}</h3>
                  <p className="text-sm text-light-on-surface-variant line-clamp-2">
                    {c.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-1">
                    <span>
                      Category:{' '}
                      <strong className="text-deep-navy">
                        {cat ? cat.category_name : 'Pending Review'}
                      </strong>
                    </span>
                    {c.duplicate_of_id && (
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-medium">
                        Linked Duplicate
                      </span>
                    )}
                  </div>
                  {c.address && (
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-civic-teal shrink-0" />
                      <span className="truncate">{c.address}</span>
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <span className="text-xs text-slate-400">
                    {c.created_at
                      ? new Date(c.created_at).toLocaleDateString()
                      : ''}
                  </span>
                  <Link
                    to={`/complaints/${c.id}/track`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-deep-navy text-white hover:bg-royal-blue transition"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Track Progress
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
