import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export default function ComplaintMapPreview({ latitude, longitude, address }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);

  useEffect(() => {
    if (
      latitude == null ||
      longitude == null ||
      (Number(latitude) === 0 && Number(longitude) === 0) ||
      !containerRef.current
    ) {
      return;
    }

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const lat = Number(latitude);
    const lon = Number(longitude);

    const map = L.map(containerRef.current).setView([lat, lon], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const pin = L.divIcon({
      className: 'civictrack-preview-pin',
      html: `<div style="width:26px;height:26px;border-radius:9999px;background:#4f46e5;border:3px solid #ffffff;box-shadow:0 4px 10px rgba(15,23,42,0.35);"></div>`,
      iconSize: [26, 26],
      iconAnchor: [13, 13],
    });

    const marker = L.marker([lat, lon], { icon: pin }).addTo(map);
    if (address) {
      marker.bindPopup(address).openPopup();
    }

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [latitude, longitude, address]);

  if (
    latitude == null ||
    longitude == null ||
    (Number(latitude) === 0 && Number(longitude) === 0)
  ) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500">
        No GPS coordinates recorded for this complaint.
        {address ? <p className="mt-1 font-medium text-slate-700">{address}</p> : null}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div
        ref={containerRef}
        className="w-full h-56 rounded-xl border border-slate-200 overflow-hidden"
      />
      <p className="text-xs text-slate-500">
        Coordinates: {latitude}, {longitude}
        {address ? ` — ${address}` : ''}
      </p>
    </div>
  );
}
