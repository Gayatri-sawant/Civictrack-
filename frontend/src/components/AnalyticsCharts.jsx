import React from 'react';

const PALETTE = [
  '#101D3A',
  '#2563EB',
  '#0D9488',
  '#06B6D4',
  '#15803D',
  '#B45309',
  '#BA1A1A',
];

export function HorizontalBarCard({ title, items }) {
  const maxVal = Math.max(1, ...items.map((i) => i.count));

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-800 mb-4">{title}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-slate-400 py-8 text-center">No data available</p>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => {
            const pct = Math.round((item.count / maxVal) * 100);
            return (
              <div key={item.label} className="space-y-1">
                <div className="flex justify-between text-xs font-medium text-slate-700">
                  <span className="truncate pr-2">{item.label.replace('_', ' ')}</span>
                  <span className="font-semibold text-slate-900">{item.count}</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: PALETTE[idx % PALETTE.length],
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function DonutBreakdownCard({ title, items }) {
  const total = items.reduce((acc, item) => acc + item.count, 0);
  let cumulative = 0;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-800 mb-4">{title}</h3>
      {total === 0 ? (
        <p className="text-sm text-slate-400 py-8 text-center">No complaints in range</p>
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="relative w-36 h-36 shrink-0">
            <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
              {items.map((item, idx) => {
                if (item.count === 0) return null;
                const frac = item.count / total;
                const dash = frac * circumference;
                const offset = -cumulative * circumference;
                cumulative += frac;
                return (
                  <circle
                    key={item.label}
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="transparent"
                    stroke={PALETTE[idx % PALETTE.length]}
                    strokeWidth="20"
                    strokeDasharray={`${dash} ${circumference}`}
                    strokeDashoffset={offset}
                  />
                );
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-bold text-slate-900">{total}</span>
              <span className="text-[11px] text-slate-500">Total</span>
            </div>
          </div>
          <div className="flex-1 w-full space-y-2">
            {items.map((item, idx) => (
              <div
                key={item.label}
                className="flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: PALETTE[idx % PALETTE.length] }}
                  />
                  <span className="text-slate-700 font-medium">
                    {item.label.replace('_', ' ')}
                  </span>
                </div>
                <span className="font-semibold text-slate-900">
                  {item.count} ({Math.round((item.count / total) * 100)}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function MonthlyTrendCard({ title, trends }) {
  const maxVal = Math.max(
    1,
    ...trends.flatMap((t) => [t.submitted_count, t.resolved_count])
  );

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-royal-blue" /> Submitted
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-civic-teal" /> Resolved
          </span>
        </div>
      </div>
      {trends.length === 0 ? (
        <p className="text-sm text-slate-400 py-8 text-center">No monthly trend data yet</p>
      ) : (
        <div className="flex items-end gap-4 h-48 overflow-x-auto pt-4 pb-2 px-1">
          {trends.map((t) => {
            const subH = Math.max(6, Math.round((t.submitted_count / maxVal) * 140));
            const resH = Math.max(6, Math.round((t.resolved_count / maxVal) * 140));
            return (
              <div
                key={t.month}
                className="flex flex-col items-center min-w-[64px] gap-1.5"
              >
                <div className="flex items-end gap-1.5 h-36">
                  <div
                    className="w-5 rounded-t bg-royal-blue transition-all"
                    style={{ height: `${subH}px` }}
                    title={`Submitted: ${t.submitted_count}`}
                  />
                  <div
                    className="w-5 rounded-t bg-civic-teal transition-all"
                    style={{ height: `${resH}px` }}
                    title={`Resolved: ${t.resolved_count}`}
                  />
                </div>
                <span className="text-[11px] font-medium text-slate-600">
                  {t.month}
                </span>
                <span className="text-[10px] text-slate-400">
                  {t.submitted_count}/{t.resolved_count}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
