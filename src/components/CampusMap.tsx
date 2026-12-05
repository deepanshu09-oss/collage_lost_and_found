"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Crosshair,
  MapPin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  CAMPUS_ZONES,
  CampusAlert,
  CampusItem,
  DEFAULT_CAMPUS_CENTER,
  findNearestZone,
} from "@/types/campusfind";

interface GoogleLatLng {
  lat: () => number;
  lng: () => number;
}

interface GoogleMapInstance {
  addListener: (
    event: string,
    handler: (e: { latLng?: GoogleLatLng }) => void
  ) => void;
  panTo: (pos: { lat: number; lng: number }) => void;
}

interface GoogleMarkerInstance {
  setMap: (map: GoogleMapInstance | null) => void;
  addListener: (event: string, handler: () => void) => void;
}

interface GoogleNamespace {
  maps: {
    Map: new (
      el: HTMLElement,
      opts: Record<string, unknown>
    ) => GoogleMapInstance;
    Marker: new (opts: Record<string, unknown>) => GoogleMarkerInstance;
    SymbolPath: {
      CIRCLE: number;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleNamespace;
    __campusFindMapsPromise?: Promise<void>;
  }
}

function loadGoogleMapsScript(apiKey: string): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.google?.maps) return Promise.resolve();
  if (window.__campusFindMapsPromise) return window.__campusFindMapsPromise;

  window.__campusFindMapsPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey
    )}`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google Maps API"));
    document.head.appendChild(script);
  });

  return window.__campusFindMapsPromise;
}

interface CampusMapProps {
  items: CampusItem[];
  alerts?: CampusAlert[];
  mode?: "discover" | "picker";
  selectedPin?: { lat: number; lng: number } | null;
  onSelectPin?: (coords: { lat: number; lng: number; zone: string }) => void;
  onSelectItem?: (item: CampusItem) => void;
  heightClass?: string;
}

export function CampusMap({
  items,
  alerts = [],
  mode = "discover",
  selectedPin = null,
  onSelectPin,
  onSelectItem,
  heightClass = "h-[460px]",
}: CampusMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<GoogleMapInstance | null>(null);
  const markersRef = useRef<GoogleMarkerInstance[]>([]);
  const onSelectPinRef = useRef(onSelectPin);
  onSelectPinRef.current = onSelectPin;
  const [mapsError, setMapsError] = useState<string | null>(null);
  const [mapsLoaded, setMapsLoaded] = useState(false);

  const apiKey = process.env.NEXT_PUBLIC_MAP_API_KEY;
  const hasRealKey =
    Boolean(apiKey) && !apiKey?.includes("your-google-maps");

  useEffect(() => {
    if (!hasRealKey || !apiKey || !mapContainerRef.current) return;

    let cancelled = false;
    loadGoogleMapsScript(apiKey)
      .then(() => {
        if (cancelled || !mapContainerRef.current || !window.google?.maps) return;
        if (!mapInstanceRef.current) {
          mapInstanceRef.current = new window.google.maps.Map(
            mapContainerRef.current,
            {
              center: DEFAULT_CAMPUS_CENTER,
              zoom: 17,
              mapTypeControl: false,
              streetViewControl: false,
              fullscreenControl: true,
              styles: [
                {
                  featureType: "poi.business",
                  stylers: [{ visibility: "off" }],
                },
              ],
            }
          );

          mapInstanceRef.current.addListener("click", (e) => {
            if (!e.latLng || !onSelectPinRef.current) return;
            const lat = Number(e.latLng.lat().toFixed(6));
            const lng = Number(e.latLng.lng().toFixed(6));
            onSelectPinRef.current({ lat, lng, zone: findNearestZone(lat, lng) });
          });
        }
        setMapsLoaded(true);
      })
      .catch(() => {
        if (!cancelled) {
          setMapsError("Could not initialize Google Maps. Check NEXT_PUBLIC_MAP_API_KEY.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [apiKey, hasRealKey]);

  useEffect(() => {
    if (!mapsLoaded || !mapInstanceRef.current || !window.google?.maps) return;

    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];

    const googleMaps = window.google.maps;
    const map = mapInstanceRef.current;

    // 1. Incharge Drop-off Desk Marker (Main Block)
    const deskMarker = new googleMaps.Marker({
      position: DEFAULT_CAMPUS_CENTER,
      map,
      title: "Incharge Drop-off Desk (Main Block)",
      icon: {
        path: googleMaps.SymbolPath.CIRCLE,
        scale: 11,
        fillColor: "#4F46E5",
        fillOpacity: 1,
        strokeColor: "#FFFFFF",
        strokeWeight: 3,
      },
    });
    markersRef.current.push(deskMarker);

    // 2. Urgent Alert Markers
    if (mode === "discover") {
      alerts.forEach((alert) => {
        if (alert.lat == null || alert.lng == null) return;
        const marker = new googleMaps.Marker({
          position: { lat: alert.lat, lng: alert.lng },
          map,
          title: `ALERT: ${alert.title}`,
          icon: {
            path: googleMaps.SymbolPath.CIRCLE,
            scale: 12,
            fillColor: "#F59E0B",
            fillOpacity: 0.95,
            strokeColor: "#FEF3C7",
            strokeWeight: 4,
          },
        });
        markersRef.current.push(marker);
      });

      // 3. Item Pins
      items.forEach((item) => {
        const fillColor =
          item.status === "returned"
            ? "#64748B"
            : item.type === "lost"
              ? "#F43F5E"
              : "#10B981";
        const marker = new googleMaps.Marker({
          position: { lat: item.lat, lng: item.lng },
          map,
          title: `${item.type.toUpperCase()}: ${item.title} (${item.campus_zone})`,
          icon: {
            path: googleMaps.SymbolPath.CIRCLE,
            scale: 9,
            fillColor,
            fillOpacity: 0.95,
            strokeColor: "#FFFFFF",
            strokeWeight: 2.5,
          },
        });
        marker.addListener("click", () => {
          onSelectItem?.(item);
        });
        markersRef.current.push(marker);
      });
    }

    // 4. Picker Selected Pin
    if (selectedPin) {
      const pinMarker = new googleMaps.Marker({
        position: selectedPin,
        map,
        title: "Selected Item Pin",
        icon: {
          path: googleMaps.SymbolPath.CIRCLE,
          scale: 11,
          fillColor: "#6366F1",
          fillOpacity: 1,
          strokeColor: "#FFFFFF",
          strokeWeight: 3,
        },
      });
      markersRef.current.push(pinMarker);
      map.panTo(selectedPin);
    }
  }, [alerts, items, mapsLoaded, mode, onSelectItem, selectedPin]);

  // Interactive Blueprint Fallback when Google Maps API key is not configured yet
  if (!hasRealKey || mapsError) {
    return (
      <div
        className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-slate-100 via-indigo-50/40 to-emerald-50/40 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/30 select-none`}
      >
        {/* Tactical Campus Grid */}
        <div
          className="absolute inset-0 opacity-35 dark:opacity-20"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(99,102,241,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(99,102,241,0.18) 1px, transparent 1px)",
            backgroundSize: "36px 36px",
          }}
        />

        {/* Clickable Surface for Pin Placement */}
        <div
          onClick={(e) => {
            if (!onSelectPin) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const xRatio = (e.clientX - rect.left) / rect.width;
            const yRatio = (e.clientY - rect.top) / rect.height;
            const lat = Number(
              (DEFAULT_CAMPUS_CENTER.lat + (0.5 - yRatio) * 0.004).toFixed(6)
            );
            const lng = Number(
              (DEFAULT_CAMPUS_CENTER.lng + (xRatio - 0.5) * 0.005).toFixed(6)
            );
            onSelectPin({ lat, lng, zone: findNearestZone(lat, lng) });
          }}
          className={`relative w-full h-full ${
            onSelectPin ? "cursor-crosshair" : ""
          }`}
        >
          {/* Campus Zone Nodes */}
          {CAMPUS_ZONES.map((zone) => (
            <button
              key={zone.name}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (!onSelectPin) return;
                onSelectPin({
                  lat: Number(
                    (DEFAULT_CAMPUS_CENTER.lat + zone.offsetLat).toFixed(6)
                  ),
                  lng: Number(
                    (DEFAULT_CAMPUS_CENTER.lng + zone.offsetLng).toFixed(6)
                  ),
                  zone: zone.name,
                });
              }}
              style={{ left: `${zone.gridX}%`, top: `${zone.gridY}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 shadow-sm hover:border-indigo-400 transition text-[11px] font-semibold text-slate-700 dark:text-slate-200"
            >
              {zone.name}
            </button>
          ))}

          {/* Incharge Drop-off Desk */}
          <div
            style={{ left: "50%", top: "51%" }}
            className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex items-center gap-1 px-2 py-1 rounded-full bg-indigo-600 text-white text-[10px] font-bold shadow-lg ring-4 ring-indigo-500/20"
            title="Incharge Drop-off Desk"
          >
            <ShieldCheck className="w-3 h-3" />
            Incharge Desk
          </div>

          {/* Pulsing Alert Pins */}
          {mode === "discover" &&
            alerts.map((alert) => {
              const zone =
                CAMPUS_ZONES.find((z) => z.name === alert.campus_zone) ??
                CAMPUS_ZONES[0];
              return (
                <div
                  key={alert.id}
                  style={{ left: `${zone.gridX}%`, top: `${zone.gridY - 7}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
                  title={alert.title}
                >
                  <span className="absolute inset-0 rounded-full bg-amber-400 animate-pulse-ring" />
                  <span className="relative flex items-center justify-center w-6 h-6 rounded-full bg-amber-500 text-white shadow-md border-2 border-white">
                    <AlertTriangle className="w-3 h-3" />
                  </span>
                </div>
              );
            })}

          {/* Live Item Pins */}
          {mode === "discover" &&
            items.map((item, idx) => {
              const zone =
                CAMPUS_ZONES.find((z) => z.name === item.campus_zone) ??
                CAMPUS_ZONES[0];
              const jitterX = ((idx % 3) - 1) * 4;
              const jitterY = (Math.floor(idx / 3) % 2 === 0 ? 1 : -1) * 5;
              const pinColor =
                item.status === "returned"
                  ? "bg-slate-500"
                  : item.type === "lost"
                    ? "bg-rose-500"
                    : "bg-emerald-500";

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectItem?.(item);
                  }}
                  style={{
                    left: `${Math.min(92, Math.max(8, zone.gridX + jitterX))}%`,
                    top: `${Math.min(88, Math.max(12, zone.gridY + jitterY))}%`,
                  }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-20 group cursor-pointer"
                  title={`${item.type.toUpperCase()}: ${item.title}`}
                >
                  <span
                    className={`flex items-center justify-center w-7 h-7 rounded-full ${pinColor} text-white shadow-lg border-2 border-white dark:border-slate-900 group-hover:scale-110 transition`}
                  >
                    <MapPin className="w-3.5 h-3.5" />
                  </span>
                  <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition absolute left-1/2 -translate-x-1/2 bottom-full mb-1.5 whitespace-nowrap px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-medium shadow-md">
                    {item.title}
                  </span>
                </button>
              );
            })}

          {/* Selected Pin in Picker Mode */}
          {selectedPin && (
            <div
              style={{
                left: `${Math.min(
                  92,
                  Math.max(
                    8,
                    ((selectedPin.lng - DEFAULT_CAMPUS_CENTER.lng) / 0.005 + 0.5) *
                      100
                  )
                )}%`,
                top: `${Math.min(
                  88,
                  Math.max(
                    12,
                    (0.5 - (selectedPin.lat - DEFAULT_CAMPUS_CENTER.lat) / 0.004) *
                      100
                  )
                )}%`,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-30 flex items-center justify-center w-8 h-8 rounded-full bg-indigo-600 text-white shadow-xl border-2 border-white"
            >
              <Crosshair className="w-4 h-4" />
            </div>
          )}
        </div>

        {/* Map Legend & Google Maps Setup Hint */}
        <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto flex flex-wrap items-center gap-3 px-3 py-1.5 rounded-xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-700 text-[11px] font-medium shadow-sm">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Lost
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Found
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Urgent Alert
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" /> Incharge Desk
            </span>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-200 backdrop-blur-md text-[11px] font-medium">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            {mapsError
              ? mapsError
              : "Campus Blueprint Mode — Add NEXT_PUBLIC_MAP_API_KEY in .env.local for live Google Maps"}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm`}>
      <div ref={mapContainerRef} className="w-full h-full" />
      <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-3 px-3 py-1.5 rounded-xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-700 text-[11px] font-medium shadow-sm">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Lost
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Found
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Urgent Alert
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" /> Incharge Desk
        </span>
      </div>
    </div>
  );
}
