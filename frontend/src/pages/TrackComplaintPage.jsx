import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Link2,
  RotateCcw,
  Star,
  UserCheck,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import ComplaintMapPreview from '../components/ComplaintMapPreview';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';
import { getDefaultRouteForUser, useAuth } from '../context/AuthContext';

export default function TrackComplaintPage() {
  const { complaintId } = useParams();
  const { user, refreshUnreadCount } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [rating, setRating] = useState(5);
  const [comments, setComments] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const [reopenOpen, setReopenOpen] = useState(false);
  const [reopenRemarks, setReopenRemarks] = useState('');
  const [submittingReopen, setSubmittingReopen] = useState(false);
  const [actionMessage, setActionMessage] = useState('');

  const loadTracking = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/complaints/${complaintId}/track`);
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load complaint tracking details.'));
    } finally {
      setLoading(false);
    }
  }, [complaintId]);

  useEffect(() => {
    loadTracking();
  }, [loadTracking]);

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setActionMessage('');
    setSubmittingFeedback(true);
    try {
      await api.post(`/complaints/${complaintId}/feedback`, {
        rating: Number(rating),
        comments: comments.trim() || null,
      });
      setActionMessage('Thank you! Your feedback has been submitted.');
      await loadTracking();
      await refreshUnreadCount();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to submit feedback.'));
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const handleReopen = async (e) => {
    e.preventDefault();
    if (reopenRemarks.trim().length < 3) {
      setError('Please provide a brief reason to reopen this complaint.');
      return;
    }
    setError('');
    setActionMessage('');
    setSubmittingReopen(true);
    try {
      await api.post(`/complaints/${complaintId}/reopen`, {
        remarks: reopenRemarks.trim(),
      });
      setReopenOpen(false);
      setReopenRemarks('');
      setActionMessage('Complaint has been reopened for further action.');
      await loadTracking();
      await refreshUnreadCount();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to reopen complaint.'));
    } finally {
      setSubmittingReopen(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 text-center text-sm text-slate-500">
        Loading complaint tracking details...
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 space-y-4">
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
        <Link
          to={getDefaultRouteForUser(user)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>
      </div>
    );
  }

  const fmt = (val) => (val ? new Date(val).toLocaleString() : '—');
  const activeHistory = data.original_complaint?.history?.length
    ? data.original_complaint.history
    : data.history || [];

  const isOwnerCitizen =
    user?.role === 'CITIZEN' && user?.id === data.citizen_id;

  const hasPortalShell =
    user?.role === 'CITIZEN' ||
    (user?.role === 'MUNICIPAL_STAFF' &&
      ['DEPARTMENT_HEAD', 'STAFF_MEMBER'].includes(user?.staff_designation));

  return (
    <div className={hasPortalShell ? 'space-y-6' : 'max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6'}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={getDefaultRouteForUser(user)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>
        <div className="flex items-center gap-2">
          <PriorityBadge priority={data.priority} />
          <StatusBadge status={data.status} />
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
      {actionMessage && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">
          {actionMessage}
        </div>
      )}

      {data.duplicate_of_id && data.original_complaint && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-amber-900 flex items-center gap-2">
              <Link2 className="w-4 h-4" />
              Linked Duplicate Complaint — Tracking Original Incident{' '}
              {data.original_complaint.complaint_number}
            </h2>
            <StatusBadge status={data.original_complaint.status} />
          </div>
          <p className="text-sm text-amber-800">
            Your complaint record is preserved and linked to{' '}
            <strong>{data.original_complaint.complaint_number}</strong> (
            {data.original_complaint.title}) so municipal teams resolve the issue without duplicate dispatch.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-amber-900 pt-1">
            <span>
              Department: <strong>{data.original_complaint.department_name || '—'}</strong>
            </span>
            <span>
              Assigned Staff:{' '}
              <strong>{data.original_complaint.assigned_staff_name || 'Pending'}</strong>
            </span>
            <span>
              Resolved At: <strong>{fmt(data.original_complaint.resolved_at)}</strong>
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-lg">
                {data.complaint_number}
              </span>
              {data.predicted_category_name && (
                <span className="text-xs text-slate-500">
                  AI Prediction: <strong>{data.predicted_category_name}</strong> (
                  {Math.round((data.category_confidence || 0) * 100)}%)
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold text-slate-900">{data.title}</h1>
            <p className="text-sm text-slate-700 whitespace-pre-line">
              {data.description}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-sm">
              <div>
                <p className="text-xs text-slate-500">Category</p>
                <p className="font-semibold text-slate-800">
                  {data.category_name || 'Pending Classification'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Department</p>
                <p className="font-semibold text-slate-800">
                  {data.department_name || 'Unassigned'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Assigned Municipal Staff</p>
                <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-indigo-600" />
                  {data.assigned_staff_name || 'Not assigned yet'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Resolution Remarks</p>
                <p className="font-semibold text-slate-800">
                  {data.resolution_remarks ||
                    data.original_complaint?.resolution_remarks ||
                    '—'}
                </p>
              </div>
            </div>

            {data.images?.length > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <h3 className="text-xs font-semibold text-slate-500 uppercase">
                  Uploaded Evidence Photos
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {data.images.map((img) => (
                    <a
                      key={img.id}
                      href={img.image_url}
                      target="_blank"
                      rel="noreferrer"
                      className="block rounded-xl overflow-hidden border border-slate-200 hover:opacity-90"
                    >
                      <img
                        src={img.image_url}
                        alt="Complaint evidence"
                        className="w-full h-36 object-cover"
                      />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h2 className="text-base font-semibold text-slate-900">
              Location Map
            </h2>
            <ComplaintMapPreview
              latitude={data.latitude}
              longitude={data.longitude}
              address={data.address}
            />
          </div>

          {/* Visual Timeline */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-600" />
              {data.original_complaint
                ? `Resolution Timeline (Original: ${data.original_complaint.complaint_number})`
                : 'Complete Complaint History Timeline'}
            </h2>
            {activeHistory.length === 0 ? (
              <p className="text-sm text-slate-500">No history events recorded yet.</p>
            ) : (
              <ol className="relative border-l-2 border-indigo-200 ml-3 space-y-5">
                {activeHistory.map((item) => (
                  <li key={item.id} className="pl-6 relative">
                    <span className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-indigo-600 border-2 border-white shadow" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {item.old_status && item.old_status !== item.new_status ? (
                          <span className="text-xs font-semibold text-slate-500">
                            {item.old_status} &rarr;
                          </span>
                        ) : null}
                        <StatusBadge status={item.new_status} />
                      </div>
                      <span className="text-xs text-slate-400">
                        {fmt(item.created_at)}
                      </span>
                    </div>
                    {item.remarks && (
                      <p className="mt-1.5 text-sm text-slate-700">{item.remarks}</p>
                    )}
                    {item.updated_by_name && (
                      <p className="mt-0.5 text-xs text-slate-400">
                        Updated by {item.updated_by_name} (
                        {item.updated_by_role?.replace('_', ' ')})
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>

        {/* Right Sidebar: Key Milestones, Reopen & Citizen Feedback */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-indigo-600" />
              Key Dates &amp; Milestones
            </h2>
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Submitted</dt>
                <dd className="font-medium text-slate-800 text-right">
                  {fmt(data.submission_date)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Assigned</dt>
                <dd className="font-medium text-slate-800 text-right">
                  {fmt(data.assignment_date)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Work Accepted</dt>
                <dd className="font-medium text-slate-800 text-right">
                  {fmt(data.work_acceptance_date)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Resolved</dt>
                <dd className="font-medium text-slate-800 text-right">
                  {fmt(data.resolution_date)}
                </dd>
              </div>
            </dl>
          </div>

          {isOwnerCitizen && data.status === 'RESOLVED' && !data.duplicate_of_id && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Issue Still Unresolved?
              </h2>
              {!reopenOpen ? (
                <button
                  type="button"
                  onClick={() => setReopenOpen(true)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-purple-200 bg-purple-50 text-purple-700 text-xs font-semibold hover:bg-purple-100"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reopen Complaint
                </button>
              ) : (
                <form onSubmit={handleReopen} className="space-y-3">
                  <textarea
                    required
                    minLength={3}
                    rows={3}
                    value={reopenRemarks}
                    onChange={(e) => setReopenRemarks(e.target.value)}
                    placeholder="Explain why the issue needs further work..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={submittingReopen}
                      className="flex-1 py-2 rounded-xl bg-purple-600 text-white text-xs font-semibold hover:bg-purple-700"
                    >
                      {submittingReopen ? 'Reopening...' : 'Confirm Reopen'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setReopenOpen(false)}
                      className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Citizen Feedback */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <Star className="w-4 h-4 text-amber-500" />
              Citizen Feedback
            </h2>

            {data.feedback ? (
              <div className="space-y-2 rounded-xl bg-emerald-50/70 border border-emerald-200 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-800 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" /> Submitted
                  </span>
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`w-4 h-4 ${
                          n <= data.feedback.rating ? 'fill-amber-400' : 'text-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                {data.feedback.comments && (
                  <p className="text-xs text-slate-700">{data.feedback.comments}</p>
                )}
              </div>
            ) : isOwnerCitizen && data.status === 'RESOLVED' ? (
              <form onSubmit={handleFeedbackSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Rating
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRating(n)}
                        className="p-1"
                      >
                        <Star
                          className={`w-6 h-6 transition ${
                            n <= rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Comments (optional)
                  </label>
                  <textarea
                    rows={3}
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    placeholder="Share your experience with the resolution..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingFeedback}
                  className="w-full py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-60"
                >
                  {submittingFeedback ? 'Submitting...' : 'Submit Feedback'}
                </button>
              </form>
            ) : (
              <p className="text-xs text-slate-500">
                Feedback can be submitted by the complaint owner once the complaint is resolved.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
