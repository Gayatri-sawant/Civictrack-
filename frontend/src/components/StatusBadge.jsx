import React from 'react';

const STATUS_STYLES = {
  SUBMITTED: 'bg-[#DCE9F5] text-[#001F34] border-[#AACAE9]',
  ASSIGNED: 'bg-blue-50 text-[#2563EB] border-blue-200',
  IN_PROGRESS: 'bg-[#FEF3C7] text-[#78350F] border-amber-300',
  RESOLVED: 'bg-[#DCFCE7] text-[#14532D] border-emerald-300',
  REJECTED: 'bg-[#FFDAD6] text-[#93000A] border-rose-300',
  REOPENED: 'bg-purple-50 text-purple-800 border-purple-200',
  ACCEPTED: 'bg-[#CCFBF1] text-[#004D46] border-teal-300',
  COMPLETED: 'bg-[#DCFCE7] text-[#14532D] border-emerald-300',
  CANCELLED: 'bg-[#FFDAD6] text-[#93000A] border-rose-300',
  APPROVED: 'bg-[#DCFCE7] text-[#14532D] border-emerald-300',
  PENDING: 'bg-[#FEF3C7] text-[#78350F] border-amber-300',
};

const PRIORITY_STYLES = {
  HIGH: 'bg-[#FFDAD6] text-[#93000A] border-rose-300',
  MEDIUM: 'bg-[#FEF3C7] text-[#78350F] border-amber-300',
  LOW: 'bg-[#CCFBF1] text-[#004D46] border-teal-300',
};

export function StatusBadge({ status }) {
  const cls =
    STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide border ${cls}`}
    >
      {String(status || '').replace('_', ' ')}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const cls =
    PRIORITY_STYLES[priority] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide border ${cls}`}
    >
      {priority}
    </span>
  );
}
