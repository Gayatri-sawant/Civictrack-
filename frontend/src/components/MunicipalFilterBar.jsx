import React from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';

export function MunicipalFilterBar({
  search,
  onSearchChange,
  searchPlaceholder = 'Search complaint ID or title...',
  statusFilter,
  onStatusChange,
  statusOptions = [],
  categoryFilter,
  onCategoryChange,
  categories = [],
  dateFrom,
  onDateFromChange,
  dateTo,
  onDateToChange,
  onReset,
}) {
  const hasFilters = Boolean(
    search || statusFilter || categoryFilter || dateFrom || dateTo
  );

  return (
    <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-4 shadow-sm space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        <div className="lg:col-span-4 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-10 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm text-deep-navy placeholder:text-slate-400 focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/15"
          />
        </div>

        {statusOptions.length > 0 && (
          <div className="lg:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => onStatusChange(e.target.value)}
              aria-label="Filter by status"
              className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-deep-navy focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/15"
            >
              <option value="">All Statuses</option>
              {statusOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {onCategoryChange && (
          <div className="lg:col-span-2">
            <select
              value={categoryFilter}
              onChange={(e) => onCategoryChange(e.target.value)}
              aria-label="Filter by category"
              className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-deep-navy focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/15"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        )}

        {onDateFromChange && (
          <div className="lg:col-span-2">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => onDateFromChange(e.target.value)}
              aria-label="From date"
              title="From date"
              className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-deep-navy focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/15"
            />
          </div>
        )}

        {onDateToChange && (
          <div className="lg:col-span-2 flex items-center gap-2">
            <input
              type="date"
              value={dateTo}
              onChange={(e) => onDateToChange(e.target.value)}
              aria-label="To date"
              title="To date"
              className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-deep-navy focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/15"
            />
            {hasFilters && onReset && (
              <button
                type="button"
                onClick={onReset}
                title="Clear filters"
                className="h-10 px-2.5 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-100 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function PaginationControls({ page, totalPages, totalItems, onPageChange }) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-light-outline-variant/60 px-4 py-3 text-xs text-slate-600">
      <span>
        Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({totalItems} items)
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold hover:bg-slate-50 disabled:opacity-40"
        >
          <ChevronLeft className="w-3.5 h-3.5" /> Prev
        </button>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold hover:bg-slate-50 disabled:opacity-40"
        >
          Next <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
