import React, { useEffect, useRef, useState, useMemo } from 'react';
import L from 'leaflet';
import { MapPin, Navigation, Calendar, Compass } from 'lucide-react';
import type { Memory } from '../types';
import { formatImageUrl, isVideoMedia, getVideoEmbedDetails } from '../utils/imageUrl';

interface LoveMapProps {
  memories: Memory[];
  onSelectMemory: (memory: Memory) => void;
  isHolidayMode?: boolean;
}

export const LoveMap: React.FC<LoveMapProps> = ({
  memories,
  onSelectMemory,
  isHolidayMode = false,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const prevMemoriesHashRef = useRef<string>('');
  const [selectedMemoryId, setSelectedMemoryId] = useState<string | null>(null);

  // Sort memories chronologically for the love trail path
  const sortedMemories = useMemo(() => {
    return [...memories].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
  }, [memories]);

  // 1. Initialize Leaflet Map lifecycle on the container
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    // Clean up any stale leaflet ID if hot-reloaded or re-mounted
    if ((container as any)._leaflet_id && mapInstanceRef.current) {
      try {
        mapInstanceRef.current.remove();
      } catch {}
      mapInstanceRef.current = null;
    }
    if ((container as any)._leaflet_id) {
      delete (container as any)._leaflet_id;
    }

    if (!mapInstanceRef.current) {
      const map = L.map(container, {
        zoomControl: false,
        attributionControl: false,
        maxZoom: 19,
      });

      // Add zoom control in top right
      L.control.zoom({ position: 'topright' }).addTo(map);

      // 100% Free OpenStreetMap tiles (No API key needed, never prompts for billing or keys)
      const tileLayer = L.tileLayer(
        'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }
      );
      tileLayer.addTo(map);

      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;

    // ResizeObserver ensures map tiles never render blank/grey on resize or tab switch
    const resizeObserver = new ResizeObserver(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    });
    resizeObserver.observe(container);

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      clearTimeout(timer);
      resizeObserver.disconnect();
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
        } catch {}
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // 2. Update markers and love trail when sortedMemories changes (NOT on selection!)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear existing markers and polylines
    map.eachLayer((layer) => {
      if (layer instanceof L.Marker || layer instanceof L.Polyline) {
        map.removeLayer(layer);
      }
    });

    const latLngs: L.LatLngExpression[] = [];

    // Add custom teardrop map pin drop markers
    sortedMemories.forEach((mem, index) => {
      const { lat, lng, name } = mem.location;
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      latLngs.push([lat, lng]);

      const firstPhoto = mem.photos?.[0];
      const isVideo = isVideoMedia(firstPhoto?.url, firstPhoto?.mediaType);
      const ytThumb = firstPhoto?.url ? getVideoEmbedDetails(firstPhoto.url)?.thumbnail : null;
      const photoUrl = ytThumb || formatImageUrl(firstPhoto?.url || 'https://images.unsplash.com/photo-1518199266791-5375a83190b7');

      // Custom Teardrop Pin Drop Marker (with festive Santa hat in December holiday mode!)
      const santaHatHtml = isHolidayMode
        ? `<div style="position: absolute; top: -15px; left: 2px; font-size: 16px; transform: rotate(-14deg); filter: drop-shadow(0 1px 2px rgba(0,0,0,0.3)); pointer-events: none; z-index: 5;">🎅</div>`
        : '';

      const customIcon = L.divIcon({
        className: 'custom-pin-drop',
        html: `
          <div style="position: relative; width: 34px; height: 44px; display: flex; flex-direction: column; align-items: center; cursor: pointer;">
            ${santaHatHtml}
            <!-- Drop Shadow on Map -->
            <div style="position: absolute; bottom: 0px; width: 14px; height: 5px; background: rgba(0,0,0,0.3); border-radius: 50%; filter: blur(1px);"></div>
            
            <!-- Teardrop Pin SVG pointing directly down at coordinate -->
            <svg width="34" height="40" viewBox="0 0 32 38" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 3px 5px rgba(0,0,0,0.25)); transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.15) translateY(-2px)'" onmouseout="this.style.transform='scale(1)'">
              <path d="M16 0C7.16344 0 0 7.16344 0 16C0 26 16 38 16 38C16 38 32 26 32 16C32 7.16344 24.8366 0 16 0Z" fill="url(#pinGrad-${index})" stroke="#ffffff" stroke-width="1.8"/>
              <defs>
                <linearGradient id="pinGrad-${index}" x1="0" y1="0" x2="32" y2="38" gradientUnits="userSpaceOnUse">
                  <stop stop-color="${isHolidayMode ? '#ef4444' : '#fb7185'}"/>
                  <stop offset="1" stop-color="${isHolidayMode ? '#15803d' : '#e11d48'}"/>
                </linearGradient>
              </defs>
              <!-- White Heart inside the pin drop -->
              <path d="M16 11.2C14.8 9.8 12.6 9.8 11.4 11.2C10.1 12.5 10.1 14.6 11.4 15.9L16 20.5L20.6 15.9C21.9 14.6 21.9 12.5 20.6 11.2C19.4 9.8 17.2 9.8 16 11.2Z" fill="#ffffff"/>
            </svg>

            <!-- Number Tag Badge -->
            <span style="position: absolute; top: -6px; right: -4px; background: #ffffff; color: ${isHolidayMode ? '#15803d' : '#e11d48'}; font-size: 9px; font-weight: 800; font-family: system-ui, sans-serif; padding: 1px 5px; border-radius: 999px; border: 1.5px solid ${isHolidayMode ? '#dc2626' : '#f43f5e'}; box-shadow: 0 1px 3px rgba(0,0,0,0.18); line-height: 1;">
              ${index + 1}
            </span>
          </div>
        `,
        iconSize: [34, 44],
        iconAnchor: [17, 40],
      });

      const marker = L.marker([lat, lng], { icon: customIcon }).addTo(map);

      // Popup card
      const popupHtml = `
        <div style="width: 220px; font-family: system-ui, sans-serif; overflow: hidden; border-radius: 12px;">
          <div style="height: 100px; width: 100%; overflow: hidden; position: relative; background: #000;">
            ${isVideo && !ytThumb ? `
              <video src="${photoUrl}" style="width: 100%; height: 100%; object-fit: cover;" muted playsinline></video>
            ` : `
              <img src="${photoUrl}" style="width: 100%; height: 100%; object-fit: cover;" />
            `}
            <div style="position: absolute; bottom: 4px; left: 6px; background: rgba(0,0,0,0.6); color: white; padding: 1px 6px; border-radius: 4px; font-size: 10px;">
              ${mem.date}
            </div>
            ${isVideo ? `<div style="position: absolute; bottom: 4px; right: 6px; background: rgba(0,0,0,0.7); color: #fda4af; padding: 1px 5px; border-radius: 4px; font-size: 9px; font-weight: bold;">🎥 Video</div>` : ''}
          </div>
          <div style="padding: 10px;">
            <div style="font-weight: bold; font-size: 14px; color: #1c1917; margin-bottom: 2px;">
              ${mem.title}
            </div>
            <div style="font-size: 11px; color: #e11d48; margin-bottom: 6px; display: flex; align-items: center; gap: 4px;">
              📍 ${name}${mem.location.city ? ` • ${mem.location.city}` : ''}
            </div>
            <p style="font-size: 11px; color: #57534e; margin: 0 0 8px 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
              ${mem.note}
            </p>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('click', () => {
        setSelectedMemoryId(mem.id);
      });

      // Multi-stop support: plot extra places & draw connecting dashed line between places on this date
      const validExtras = (mem.extraLocations || []).filter(
        (loc) => Number.isFinite(loc.lat) && Number.isFinite(loc.lng)
      );

      if (validExtras.length > 0) {
        const dateRouteCoords: L.LatLngExpression[] = [[lat, lng]];

        validExtras.forEach((extra, extraIdx) => {
          dateRouteCoords.push([extra.lat, extra.lng]);
          latLngs.push([extra.lat, extra.lng]);

          const extraIcon = L.divIcon({
            className: 'custom-pin-drop-extra',
            html: `
              <div style="position: relative; width: 30px; height: 38px; display: flex; flex-direction: column; align-items: center; cursor: pointer;">
                <div style="position: absolute; bottom: 0px; width: 12px; height: 4px; background: rgba(0,0,0,0.25); border-radius: 50%; filter: blur(1px);"></div>
                <svg width="28" height="34" viewBox="0 0 32 38" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 2px 4px rgba(0,0,0,0.25));">
                  <path d="M16 0C7.16344 0 0 7.16344 0 16C0 26 16 38 16 38C16 38 32 26 32 16C32 7.16344 24.8366 0 16 0Z" fill="#f59e0b" stroke="#ffffff" stroke-width="2"/>
                  <circle cx="16" cy="15" r="5" fill="#ffffff"/>
                </svg>
                <span style="position: absolute; top: -6px; right: -6px; background: #ffffff; color: #b45309; font-size: 8px; font-weight: 800; font-family: system-ui, sans-serif; padding: 1px 4px; border-radius: 999px; border: 1.5px solid #f59e0b; box-shadow: 0 1px 2px rgba(0,0,0,0.18); line-height: 1;">
                  ${index + 1}.${extraIdx + 2}
                </span>
              </div>
            `,
            iconSize: [30, 38],
            iconAnchor: [15, 34],
          });

          const extraMarker = L.marker([extra.lat, extra.lng], { icon: extraIcon }).addTo(map);
          extraMarker.bindPopup(`
            <div style="width: 200px; font-family: system-ui, sans-serif; padding: 6px;">
              <div style="font-size: 10px; font-weight: 800; color: #d97706; text-transform: uppercase; letter-spacing: 0.04em;">
                Stop ${extraIdx + 2} • ${mem.date}
              </div>
              <div style="font-weight: bold; font-size: 13px; color: #1c1917; margin-top: 2px;">
                ${extra.name}
              </div>
              ${extra.city ? `<div style="font-size: 11px; color: #78716c; margin-top: 1px;">📍 ${extra.city}</div>` : ''}
              <div style="font-size: 11px; color: #e11d48; margin-top: 4px; font-weight: 600;">
                Part of: ${mem.title}
              </div>
            </div>
          `);
          extraMarker.on('click', () => {
            setSelectedMemoryId(mem.id);
          });
        });

        // Draw connecting dashed line between all places visited on this date
        L.polyline(dateRouteCoords, {
          color: '#f59e0b',
          weight: 3.5,
          opacity: 0.9,
          dashArray: '6, 8',
          lineCap: 'round',
        }).addTo(map);
      }
    });

    // Only auto-fit bounds when memories change, NOT on every click/selection!
    const currentHash = sortedMemories
      .map((m) => `${m.id}:${m.location.lat},${m.location.lng}:${(m.extraLocations || []).length}`)
      .join('|');
    if (currentHash !== prevMemoriesHashRef.current) {
      prevMemoriesHashRef.current = currentHash;
      if (latLngs.length > 0) {
        const bounds = L.latLngBounds(latLngs);
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 13 });
      } else {
        map.setView([39.0997, -94.5786], 11);
      }
    }
  }, [sortedMemories, isHolidayMode]);

  // Fit all stops on the map
  const handleFitAll = () => {
    if (!mapInstanceRef.current || sortedMemories.length === 0) return;
    const latLngs: L.LatLngExpression[] = [];
    sortedMemories.forEach((m) => {
      if (Number.isFinite(m.location.lat) && Number.isFinite(m.location.lng)) {
        latLngs.push([m.location.lat, m.location.lng]);
      }
      (m.extraLocations || []).forEach((ex) => {
        if (Number.isFinite(ex.lat) && Number.isFinite(ex.lng)) {
          latLngs.push([ex.lat, ex.lng]);
        }
      });
    });
    if (latLngs.length > 0) {
      mapInstanceRef.current.fitBounds(L.latLngBounds(latLngs), { padding: [50, 50], maxZoom: 13 });
    }
  };

  const handleFlyTo = (mem: Memory) => {
    setSelectedMemoryId(mem.id);
    if (mapInstanceRef.current) {
      const stops: L.LatLngExpression[] = [];
      if (Number.isFinite(mem.location.lat) && Number.isFinite(mem.location.lng)) {
        stops.push([mem.location.lat, mem.location.lng]);
      }
      (mem.extraLocations || []).forEach((ex) => {
        if (Number.isFinite(ex.lat) && Number.isFinite(ex.lng)) {
          stops.push([ex.lat, ex.lng]);
        }
      });

      if (stops.length > 1) {
        mapInstanceRef.current.fitBounds(L.latLngBounds(stops), { padding: [60, 60], maxZoom: 14 });
      } else if (stops.length === 1) {
        mapInstanceRef.current.flyTo(stops[0], 14, { duration: 1.2 });
      }
    }
    // On mobile screens, scroll the map into view so user sees it fly
    const mapEl = mapContainerRef.current;
    if (mapEl && window.innerWidth < 1024) {
      mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Intro Header */}
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold font-serif text-stone-900 flex items-center gap-2">
            <span>Our Love Trail</span>
            <span className="text-xs bg-rose-100 text-rose-700 px-2.5 py-0.5 rounded-full font-sans font-medium border border-rose-200">
              {sortedMemories.length} Date Locations
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 font-handwriting text-lg">
            Every coffee shop, overlook, and adventure we've shared, connected in time.
          </p>
        </div>

        <div className="text-xs text-stone-400 flex items-center gap-3 flex-wrap">
          <span className="flex items-center gap-1">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-rose-500"></span>
            Date Start Pin
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-500"></span>
            Extra Stops (Connected)
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* The Leaflet Interactive Map View */}
        <div className="lg:col-span-3 h-[520px] rounded-3xl overflow-hidden border border-stone-200/90 shadow-md relative bg-stone-100">
          <div ref={mapContainerRef} className="w-full h-full" />

          {/* Map Top Floating Controls: Fit All Date Stops */}
          <div className="absolute top-3 left-3 z-30 flex items-center gap-2">
            <button
              type="button"
              onClick={handleFitAll}
              className="bg-white/95 hover:bg-white text-stone-700 hover:text-stone-900 px-3 py-1.5 rounded-xl border border-stone-200 shadow-md text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer backdrop-blur-md"
              title="Fit all date spots on map"
            >
              <Compass className="w-3.5 h-3.5 text-rose-500" />
              <span>Fit All Stops</span>
            </button>
          </div>
        </div>

        {/* Sidebar list of Date Spots with Quick Fly-To */}
        <div className="lg:col-span-1 bg-white/90 backdrop-blur-md rounded-3xl p-4 border border-stone-200/90 shadow-sm flex flex-col h-[520px]">
          <h3 className="font-serif font-bold text-stone-800 text-sm mb-3 flex items-center gap-1.5 pb-2 border-b border-stone-100">
            <Navigation className="w-4 h-4 text-rose-500" />
            <span>Date Stops ({sortedMemories.length})</span>
          </h3>

          <div className="overflow-y-auto space-y-2 flex-1 pr-1">
            {sortedMemories.map((mem, index) => {
              const isSelected = selectedMemoryId === mem.id;
              return (
                <div
                  key={mem.id}
                  onClick={() => handleFlyTo(mem)}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-rose-50 border-rose-300 shadow-xs ring-1 ring-rose-400'
                      : 'bg-stone-50/80 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-rose-100 text-rose-600 font-bold text-xs flex items-center justify-center shrink-0 border border-rose-200">
                      #{index + 1}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-bold text-stone-800 truncate flex items-center justify-between gap-1">
                        <span className="truncate">{mem.title}</span>
                        {mem.extraLocations && mem.extraLocations.length > 0 && (
                          <span className="text-[9px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded-full shrink-0">
                            {mem.extraLocations.length + 1} stops
                          </span>
                        )}
                      </h4>
                      <p className="text-[11px] text-stone-500 truncate flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                        <span>{mem.location.name}{mem.location.city ? ` • ${mem.location.city}` : ''}</span>
                      </p>
                      {mem.extraLocations && mem.extraLocations.length > 0 && (
                        <div className="mt-1 space-y-0.5 pl-2 border-l-2 border-amber-300">
                          {mem.extraLocations.map((ex, exIdx) => (
                            <p key={exIdx} className="text-[10px] text-amber-800 font-medium truncate">
                              ↳ {ex.name}
                            </p>
                          ))}
                        </div>
                      )}
                      <div className="text-[10px] text-stone-400 mt-1 flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          <span>{mem.date}</span>
                        </span>
                        {isSelected && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectMemory(mem);
                            }}
                            className="px-2 py-0.5 rounded-full bg-rose-500 hover:bg-rose-600 text-white text-[10px] font-bold shadow-2xs transition-colors cursor-pointer"
                          >
                            Open Card →
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-stone-100 text-center">
            <span className="text-[11px] text-stone-400 font-handwriting text-base">
              Click any stop to fly right to it on the map!
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
