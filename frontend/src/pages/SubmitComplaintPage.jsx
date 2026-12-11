import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  FileText,
  ImagePlus,
  Send,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import LocationPickerMap from '../components/LocationPickerMap';
import { PriorityBadge } from '../components/StatusBadge';

export default function SubmitComplaintPage() {
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [location, setLocation] = useState({
    latitude: null,
    longitude: null,
    address: '',
  });
  const [locationConfirmed, setLocationConfirmed] = useState(false);
  const [images, setImages] = useState([]);
  const [previewML, setPreviewML] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [imagePreviews, setImagePreviews] = useState([]);

  useEffect(() => {
    const previews = images.map((file) => ({
      name: file.name,
      size: file.size,
      url: URL.createObjectURL(file),
    }));
    setImagePreviews(previews);
    return () => {
      previews.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [images]);

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
  }, []);

  const handleImageSelect = (e) => {
    const selected = Array.from(e.target.files || []);
    const combined = [...images, ...selected];
    if (combined.length > 5) {
      setError('Maximum 5 images are allowed.');
      return;
    }
    for (const file of selected) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        setError('Only JPEG, PNG, and WebP images are allowed.');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError('Each image must be smaller than 5 MB.');
        return;
      }
    }
    setError('');
    setImages(combined);
  };

  const removeImage = (index) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRunAIPreview = async () => {
    setError('');
    if (title.trim().length < 5 || description.trim().length < 10) {
      setError('Enter a title (5+ chars) and description (10+ chars) to run AI analysis.');
      return;
    }
    setPreviewLoading(true);
    try {
      const res = await api.post('/ml/predict-preview', {
        title: title.trim(),
        description: description.trim(),
        category_id: categoryId ? Number(categoryId) : null,
        latitude: location.latitude,
        longitude: location.longitude,
      });
      setPreviewML(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to run AI preview.'));
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (title.trim().length < 5) {
      setError('Title must be at least 5 characters.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Description must be at least 10 characters.');
      return;
    }
    if (
      (location.latitude != null && location.longitude == null) ||
      (location.latitude == null && location.longitude != null)
    ) {
      setError('Latitude and longitude must be provided together.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      if (categoryId) {
        formData.append('category_id', categoryId);
      }
      if (location.latitude != null && location.longitude != null) {
        formData.append('latitude', String(location.latitude));
        formData.append('longitude', String(location.longitude));
      }
      if (location.address?.trim()) {
        formData.append('address', location.address.trim());
      }
      images.forEach((img) => {
        formData.append('images', img);
      });

      const res = await api.post('/complaints/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      navigate(`/complaints/${res.data.id}/track`);
    } catch (err) {
      setError(getErrorMessage(err, 'Complaint submission failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-7 space-y-7"
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-7 lg:gap-8 items-start">
          {/* LEFT COLUMN: Complaint Details */}
          <section className="space-y-5">
            <div className="flex items-start gap-3 pb-3 border-b border-slate-100">
              <div className="w-9 h-9 rounded-xl bg-civic-teal/10 text-civic-teal flex items-center justify-center shrink-0 mt-0.5">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-headline text-base font-bold text-deep-navy">
                  Complaint Details
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Describe the issue clearly so AI routing and field teams can respond fast.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-deep-navy mb-1.5">
                Complaint Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                minLength={5}
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Deep pothole blocking main junction"
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/15"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-deep-navy mb-1.5">
                Complaint Category{' '}
                <span className="text-xs font-normal text-slate-400">(Optional)</span>
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/15"
              >
                <option value="">Auto-detect with AI</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.category_name} ({c.department_name})
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-400 mt-1">
                Leave blank for automatic AI category prediction and department routing.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-deep-navy mb-1.5">
                Complaint Description <span className="text-rose-500">*</span>
              </label>
              <textarea
                required
                minLength={10}
                rows={7}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the issue clearly, including impact, severity, and nearby landmarks..."
                className="w-full min-h-[176px] rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/15"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-3">
              <p className="text-xs text-slate-600">
                Preview AI-predicted category, priority level, and nearby duplicates.
              </p>
              <button
                type="button"
                onClick={handleRunAIPreview}
                disabled={previewLoading}
                className="h-10 inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-civic-teal/10 text-civic-teal border border-civic-teal/30 text-xs sm:text-sm font-semibold hover:bg-civic-teal/15 disabled:opacity-60 transition shrink-0"
              >
                <Sparkles className="w-4 h-4" />
                {previewLoading ? 'Analyzing...' : 'Preview AI Analysis'}
              </button>
            </div>

            {previewML && (
              <div className="rounded-xl border border-royal-blue/25 bg-blue-50/50 p-4 space-y-2.5 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-deep-navy flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-royal-blue" />
                    AI Classification &amp; Duplicate Check
                  </span>
                  <PriorityBadge priority={previewML.predicted_priority} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                  <p>
                    Predicted Category:{' '}
                    <strong>{previewML.predicted_category_name || 'Unknown'}</strong> (
                    {Math.round((previewML.category_confidence || 0) * 100)}% confidence)
                  </p>
                  <p>
                    Predicted Priority: <strong>{previewML.predicted_priority}</strong>
                  </p>
                </div>
                {previewML.needs_manual_review && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
                    Low-confidence prediction — selecting a category manually is recommended.
                  </p>
                )}
                {previewML.potential_duplicate_number && (
                  <div className="text-xs text-amber-900 bg-amber-100/80 border border-amber-300 rounded-lg px-3 py-2 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>
                      Possible duplicate of existing complaint{' '}
                      <strong>{previewML.potential_duplicate_number}</strong> (similarity{' '}
                      {Math.round((previewML.duplicate_similarity || 0) * 100)}%
                      {previewML.distance_meters != null
                        ? `, ${previewML.distance_meters}m away`
                        : ''}
                      ). If submitted, your record will be preserved and linked for unified tracking.
                    </span>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* RIGHT COLUMN: Location and Attachments */}
          <div className="space-y-6 lg:border-l lg:border-slate-100 lg:pl-8">
            <LocationPickerMap
              embedded
              latitude={location.latitude}
              longitude={location.longitude}
              address={location.address}
              confirmed={locationConfirmed}
              onLocationChange={setLocation}
              onConfirmChange={setLocationConfirmed}
            />

            <section className="pt-5 border-t border-slate-100 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-civic-teal/10 text-civic-teal flex items-center justify-center shrink-0 mt-0.5">
                    <ImagePlus className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-headline text-base font-bold text-deep-navy">
                      Upload Images
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Optional — up to 5 photos (JPEG, PNG, WebP, max 5 MB each).
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 shrink-0">
                  {images.length} / 5
                </span>
              </div>

              <label className="cursor-pointer flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl border-2 border-dashed border-slate-300 hover:border-civic-teal/70 bg-slate-50/70 hover:bg-slate-50 px-4 py-3.5 transition">
                <div className="flex items-center gap-3 text-center sm:text-left">
                  <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-civic-teal shrink-0 shadow-xs">
                    <UploadCloud className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-deep-navy">
                      Select evidence photos
                    </p>
                    <p className="text-xs text-slate-500">
                      Stored securely via Cloudinary
                    </p>
                  </div>
                </div>
                <span className="h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition shrink-0">
                  <ImagePlus className="w-3.5 h-3.5" />
                  Add Images
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageSelect}
                  className="hidden"
                />
              </label>

              {imagePreviews.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                  {imagePreviews.map((item, idx) => (
                    <div
                      key={`${item.name}-${idx}`}
                      className="rounded-xl border border-slate-200 p-2 bg-slate-50/80 flex flex-col gap-1.5"
                    >
                      <img
                        src={item.url}
                        alt={item.name}
                        className="w-full h-24 object-cover rounded-lg border border-slate-200 bg-white"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-slate-700">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {(item.size / 1024).toFixed(0)} KB
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="mt-auto inline-flex items-center justify-center gap-1 w-full py-1 rounded-lg text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 transition"
                      >
                        <Trash2 className="w-3 h-3" />
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>

        {/* Full-Width Form Footer */}
        <div className="border-t border-slate-200 pt-5 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Fields marked with <span className="text-rose-500 font-semibold">*</span> are required before submission.
          </p>
          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/citizen')}
              className="h-11 px-5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-11 inline-flex items-center justify-center gap-2 px-7 rounded-xl bg-royal-blue hover:bg-deep-navy text-white text-sm font-semibold disabled:opacity-60 shadow-sm transition"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Submitting...' : 'Submit Complaint'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
