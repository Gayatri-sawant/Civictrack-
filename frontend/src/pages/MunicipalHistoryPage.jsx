import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Eye, History } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

export default function MunicipalHistoryPage() {
  const { user } = useAuth();
  const isDepartmentHead = user?.staff_designation === 'DEPARTMENT_HEAD';

  const [items, setItems] = useState([]);
  const [selectedComplaintId, setSelectedComplaintId] = useState('');
  const [history, setHistory] = useState([]);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [error, setError] = useState('');

  const loadComplaints = useCallback(async () => {
    setLoadingList(true);
    setError('');
    try {
      if (isDepartmentHead) {
        const res = await api.get('/department/complaints');
        const list = (res.data || []).map((c) => ({
          complaintId: c.id,
          complaintNumber: c.complaint_number,
          title: c.title,
          status: c.status,
          priority: c.priority,
        }));
        setItems(list);
        if (list.length > 0) {
          setSelectedComplaintId(String(list[0].complaintId));
        }
      } else {
        const res = await api.get('/staff/assignments');
        const seen = new Set();
        const list = [];
        (res.data || []).forEach((a) => {
          if (!seen.has(a.complaint_id)) {
            seen.add(a.complaint_id);
            list.push({
              complaintId: a.complaint_id,
              complaintNumber: a.complaint_number,
              title: a.complaint_title,
              status: a.complaint_status,
              priority: a.complaint_priority,
            });
          }
        });
        setItems(list);
        if (list.length > 0) {
          setSelectedComplaintId(String(list[0].complaintId));
        }
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load complaint records.'));
    } finally {
      setLoadingList(false);
    }
  }, [isDepartmentHead]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  useEffect(() => {
    if (!selectedComplaintId) {
      setHistory([]);
      setSelectedDetail(null);
      return;
    }
    let active = true;
    setLoadingHistory(true);
    setError('');

    const req = isDepartmentHead
      ? api.get(`/department/complaints/${selectedComplaintId}/progress`)
      : api.get(`/complaints/${selectedComplaintId}/track`);

    req
      .then((res) => {
        if (!active) return;
        if (isDepartmentHead) {
          setSelectedDetail(res.data?.complaint || null);
          setHistory(res.data?.history || []);
        } else {
          setSelectedDetail(res.data || null);
          setHistory(res.data?.history || []);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(getErrorMessage(err, 'Failed to fetch complaint history.'));
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });

    return () => {
      active = false;
    };
  }, [selectedComplaintId, isDepartmentHead]);

  return (
    <div className="space-y-5">
      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loadingList ? (
        <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-10 text-center text-sm text-slate-500">
          Loading complaint list...
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-light-outline-variant/60 p-12 text-center text-sm text-slate-500">
          No complaint records available to display history.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Complaint Selector Sidebar */}
          <section className="lg:col-span-5 bg-white rounded-2xl border border-light-outline-variant/60 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h3 className="font-headline text-base font-bold text-deep-navy flex items-center gap-2">
                <History className="w-4 h-4 text-civic-teal" />
                Select Complaint ({items.length})
              </h3>
            </div>
            <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
              {items.map((item) => {
                const active = String(item.complaintId) === selectedComplaintId;
                return (
                  <button
                    key={item.complaintId}
                    type="button"
                    onClick={() => setSelectedComplaintId(String(item.complaintId))}
                    className={`w-full text-left px-4 py-3.5 transition-colors space-y-1.5 ${
                      active
                        ? 'bg-royal-blue/[0.06] border-l-4 border-royal-blue'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-royal-blue">
                        {item.complaintNumber}
                      </span>
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="text-sm font-semibold text-deep-navy line-clamp-1">
                      {item.title}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Chronological Timeline Panel */}
          <section className="lg:col-span-7 bg-white rounded-2xl border border-light-outline-variant/60 p-5 sm:p-6 shadow-sm space-y-5">
            {selectedDetail && (
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-royal-blue bg-royal-blue/10 px-2.5 py-0.5 rounded">
                      {selectedDetail.complaint_number}
                    </span>
                    <PriorityBadge priority={selectedDetail.priority} />
                    <StatusBadge status={selectedDetail.status} />
                  </div>
                  <h3 className="font-headline text-lg font-bold text-deep-navy">
                    {selectedDetail.title}
                  </h3>
                </div>
                <Link
                  to={`/complaints/${selectedComplaintId}/track`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 text-deep-navy hover:bg-slate-50"
                >
                  <Eye className="w-3.5 h-3.5 text-royal-blue" /> Full Tracking View
                </Link>
              </div>
            )}

            {loadingHistory ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Loading activity history...
              </div>
            ) : history.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                No history entries recorded for this complaint.
              </div>
            ) : (
              <ol className="relative border-l-2 border-slate-200 ml-3 space-y-5 pl-6">
                {history.map((entry) => (
                  <li key={entry.id} className="relative">
                    <span className="w-3 h-3 rounded-full bg-civic-teal ring-4 ring-white absolute -left-[31px] top-1.5" />
                    <div className="rounded-xl bg-auth-surface/70 border border-slate-200/80 p-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold">
                          {entry.old_status && (
                            <>
                              <StatusBadge status={entry.old_status} />
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                            </>
                          )}
                          <StatusBadge status={entry.new_status} />
                        </div>
                        <span className="text-[11px] font-mono text-slate-500 inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {entry.created_at
                            ? new Date(entry.created_at).toLocaleString()
                            : '—'}
                        </span>
                      </div>

                      {entry.remarks && (
                        <p className="text-sm text-slate-700 leading-relaxed">
                          {entry.remarks}
                        </p>
                      )}

                      <p className="text-xs text-slate-500">
                        Updated by:{' '}
                        <strong className="text-deep-navy">
                          {entry.updated_by_name || `User #${entry.updated_by}`}
                        </strong>
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
