import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { CheckCircle2, Crosshair, MapPin, Search } from 'lucide-react';

const DEFAULT_CENTER = [18.5204, 73.8567]; // Pune default fallback

function createPinIcon() {
  return L.divIcon({
    className: 'civictrack-map-pin',
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:#4f46e5;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(15,23,42,0.35);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:9999px;background:#ffffff;"></div></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

export default function LocationPickerMap({
  latitude,
  longitude,
  address,
  confirmed,
  onLocationChange,
  onConfirmChange,
  embedded = false,
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState('');

  const reverseGeocode = async (lat, lon) => {
    try {
      const resp = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&addressdetails=1`,
        { headers: { Accept: 'application/json' } }
      );
      if (!resp.ok) return null;
      const data = await resp.json();
      return data?.display_name || null;
    } catch {
      return null;
    }
  };

  const updatePoint = async (lat, lon, explicitAddress = null) => {
    const roundedLat = Number(lat.toFixed(6));
    const roundedLon = Number(lon.toFixed(6));

    if (markerRef.current) {
      markerRef.current.setLatLng([roundedLat, roundedLon]);
    }
    if (mapRef.current) {
      mapRef.current.setView([roundedLat, roundedLon], Math.max(mapRef.current.getZoom(), 15));
    }

    onLocationChange({
      latitude: roundedLat,
      longitude: roundedLon,
      address: explicitAddress ?? address ?? '',
    });

    if (!explicitAddress) {
      const resolved = await reverseGeocode(roundedLat, roundedLon);
      if (resolved) {
        onLocationChange({
          latitude: roundedLat,
          longitude: roundedLon,
          address: resolved,
        });
      }
    }
  };

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const initialLat = latitude ?? DEFAULT_CENTER[0];
    const initialLon = longitude ?? DEFAULT_CENTER[1];

    const map = L.map(mapContainerRef.current).setView([initialLat, initialLon], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([initialLat, initialLon], {
      draggable: true,
      icon: createPinIcon(),
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      onConfirmChange(false);
      updatePoint(pos.lat, pos.lng);
    });

    map.on('click', (e) => {
      onConfirmChange(false);
      updatePoint(e.latlng.lat, e.latlng.lng);
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoMessage('Browser geolocation is unavailable. Click or drag the marker on the map.');
      return;
    }
    setLocating(true);
    setGeoMessage('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setLocating(false);
        onConfirmChange(false);
        await updatePoint(pos.coords.latitude, pos.coords.longitude);
        setGeoMessage('GPS location detected. Adjust marker if needed and confirm below.');
      },
      () => {
        setLocating(false);
        setGeoMessage(
          'Location permission denied or unavailable. Please search an address or drag the pin manually.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleAddressSearch = async (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    setGeoMessage('');
    try {
      const resp = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(q)}`,
        { headers: { Accept: 'application/json' } }
      );
      const results = await resp.json();
      setSearchResults(Array.isArray(results) ? results : []);
      if (!results || results.length === 0) {
        setGeoMessage('No matching places found. Try a broader locality name or click on the map.');
      }
    } catch {
      setGeoMessage('Address search failed. Please drag the marker manually on the map.');
    } finally {
      setSearching(false);
    }
  };

  const handleSelectResult = async (item) => {
    setSearchResults([]);
    onConfirmChange(false);
    await updatePoint(parseFloat(item.lat), parseFloat(item.lon), item.display_name);
  };

  const wrapperClass = embedded
    ? 'space-y-4'
    : 'bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5';

  return (
    <section className={wrapperClass}>
      <div
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          embedded ? 'pb-3 border-b border-slate-100' : 'pb-4 border-b border-slate-100'
        }`}
      >
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-civic-teal/10 text-civic-teal flex items-center justify-center shrink-0 mt-0.5">
            <MapPin className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-headline text-base font-bold text-deep-navy">
              Location &amp; Map
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter address, search an area or landmark, or pin the exact spot on the map.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={locating}
          className="h-10 inline-flex items-center justify-center gap-2 px-3.5 rounded-xl text-xs font-semibold bg-civic-teal text-white hover:bg-[#00737C] disabled:opacity-60 transition shrink-0 shadow-xs"
        >
          <Crosshair className="w-3.5 h-3.5" />
          {locating ? 'Detecting GPS...' : 'Use GPS'}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
        <div>
          <label className="block text-sm font-medium text-deep-navy mb-1.5">
            Location Address
          </label>
          <input
            type="text"
            value={address || ''}
            onChange={(e) => {
              onConfirmChange(false);
              onLocationChange({
                latitude,
                longitude,
                address: e.target.value,
              });
            }}
            placeholder="Street address or landmark..."
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/15"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-deep-navy mb-1.5">
            Area / Landmark Search
          </label>
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleAddressSearch(e);
                  }
                }}
                placeholder="Search area or street..."
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/15"
              />
              {searchResults.length > 0 && (
                <ul className="absolute left-0 right-0 top-full mt-1.5 z-30 max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg divide-y divide-slate-100">
                  {searchResults.map((item) => (
                    <li key={item.place_id}>
                      <button
                        type="button"
                        onClick={() => handleSelectResult(item)}
                        className="w-full text-left px-3.5 py-2.5 text-xs text-slate-700 hover:bg-slate-50 transition"
                      >
                        {item.display_name}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <button
              type="button"
              onClick={handleAddressSearch}
              disabled={searching}
              className="h-11 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl text-sm font-semibold bg-slate-100 border border-slate-300 text-slate-700 hover:bg-slate-200 disabled:opacity-60 transition shrink-0"
              aria-label="Search area or landmark"
            >
              <Search className="w-4 h-4" />
              <span className="hidden sm:inline">{searching ? '...' : 'Go'}</span>
            </button>
          </div>
        </div>
      </div>

      {geoMessage && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
          {geoMessage}
        </p>
      )}

      <div>
        <label className="block text-sm font-medium text-deep-navy mb-1.5">
          Map Location
        </label>
        <div
          ref={mapContainerRef}
          className={`relative z-0 isolate w-full ${
            embedded ? 'h-64 sm:h-[276px]' : 'h-64 sm:h-72'
          } rounded-xl border border-slate-200 overflow-hidden bg-slate-100`}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">
            Latitude
          </label>
          <input
            type="number"
            step="any"
            value={latitude ?? ''}
            onChange={(e) => {
              onConfirmChange(false);
              onLocationChange({
                latitude: e.target.value === '' ? null : parseFloat(e.target.value),
                longitude,
                address,
              });
            }}
            placeholder="e.g. 18.5204"
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/15"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">
            Longitude
          </label>
          <input
            type="number"
            step="any"
            value={longitude ?? ''}
            onChange={(e) => {
              onConfirmChange(false);
              onLocationChange({
                latitude,
                longitude: e.target.value === '' ? null : parseFloat(e.target.value),
                address,
              });
            }}
            placeholder="e.g. 73.8567"
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-royal-blue focus:outline-none focus:ring-2 focus:ring-royal-blue/15"
          />
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
        <span className="text-xs text-slate-500">
          {latitude != null && longitude != null
            ? `Coordinates: ${latitude}, ${longitude}`
            : 'Click or drag pin on map to set coordinates.'}
        </span>
        <button
          type="button"
          onClick={() => onConfirmChange(!confirmed)}
          disabled={latitude == null || longitude == null}
          className={`h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold transition disabled:opacity-40 shrink-0 ${
            confirmed
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-deep-navy text-white hover:bg-slate-800'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          {confirmed ? 'Location Confirmed' : 'Confirm Location'}
        </button>
      </div>
    </section>
  );
}
