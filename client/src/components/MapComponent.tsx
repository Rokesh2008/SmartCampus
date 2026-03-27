import React, { useEffect, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Location } from '@shared/schema';

const createNeonIcon = (color: string) => L.divIcon({
  className: 'custom-neon-icon',
  html: `<div class="w-6 h-6 rounded-full border-2 bg-black flex items-center justify-center radar-marker" style="border-color:${color};box-shadow:0 0 12px ${color},0 0 24px ${color}40">
          <div class="w-2 h-2 rounded-full" style="background-color:${color};box-shadow:0 0 6px ${color}"></div>
         </div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

function createStepIcon(step: number, color: string) {
  return L.divIcon({
    className: '',
    html: `<div style="width:20px;height:20px;border-radius:50%;background:${color}22;border:2px solid ${color};box-shadow:0 0 8px ${color};display:flex;align-items:center;justify-content:center;font-family:'Orbitron',sans-serif;font-size:9px;font-weight:700;color:${color};line-height:1;">${step}</div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
}

function createArrowIcon(bearing: number) {
  return L.divIcon({
    className: '',
    html: `<div style="width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-bottom:10px solid #00f0ff;filter:drop-shadow(0 0 5px #00f0ff);transform:rotate(${bearing}deg);transform-origin:center;opacity:0.9;"></div>`,
    iconSize: [10, 10],
    iconAnchor: [5, 5],
  });
}

function getBearing(p1: [number, number], p2: [number, number]): number {
  return (Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) * 180) / Math.PI;
}

function getArcPoints(p1: [number, number], p2: [number, number], steps = 40): [number, number][] {
  const dLat = p2[0] - p1[0], dLng = p2[1] - p1[1];
  const dist = Math.sqrt(dLat * dLat + dLng * dLng);
  if (dist === 0) return [p1, p2];
  const midLat = (p1[0] + p2[0]) / 2, midLng = (p1[1] + p2[1]) / 2;
  const c = dist * 0.22;
  const cpLat = midLat - (dLng / dist) * c, cpLng = midLng + (dLat / dist) * c;
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push([
      (1-t)**2*p1[0] + 2*(1-t)*t*cpLat + t**2*p2[0],
      (1-t)**2*p1[1] + 2*(1-t)*t*cpLng + t**2*p2[1],
    ]);
  }
  return pts;
}

const DEFAULT_CENTER: [number, number] = [37.7749, -122.4194];

interface MapComponentProps {
  locations: Location[];
  path: Location[] | null;
  startId?: number;
  endId?: number;
  onLocationSelect?: (id: number) => void;
}

function MapController({ positions }: { positions: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (positions.length > 0) {
      map.fitBounds(L.latLngBounds(positions), { padding: [100, 100], maxZoom: 18 });
    }
  }, [positions, map]);
  return null;
}

function TravelingDot({ arcPositions }: { arcPositions: [number, number][] }) {
  const map = useMap();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const idxRef = useRef(0);

  useEffect(() => {
    if (arcPositions.length < 2) return;
    const dotIcon = L.divIcon({
      className: '',
      html: `<div style="width:12px;height:12px;border-radius:50%;background:#ffffff;box-shadow:0 0 6px #00f0ff,0 0 14px #00f0ff,0 0 28px #00f0ff;border:2px solid #00f0ff;"></div>`,
      iconSize: [12, 12],
      iconAnchor: [6, 6],
    });
    const marker = L.marker(arcPositions[0], { icon: dotIcon, interactive: false, zIndexOffset: 1000 }).addTo(map);
    markerRef.current = marker;
    idxRef.current = 0;
    const step = () => {
      idxRef.current = (idxRef.current + 1) % arcPositions.length;
      marker.setLatLng(arcPositions[idxRef.current]);
      timerRef.current = setTimeout(step, 30);
    };
    timerRef.current = setTimeout(step, 30);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      marker.remove();
    };
  }, [arcPositions, map]);

  return null;
}

export function MapComponent({ locations, path, startId, endId, onLocationSelect }: MapComponentProps) {
  const primaryIcon = createNeonIcon('#00f0ff');
  const startIcon = createNeonIcon('#b026ff');
  const endIcon = createNeonIcon('#39ff14');

  const rawPositions: [number, number][] = useMemo(
    () => (path ? path.map((l) => [l.latitude, l.longitude]) : []),
    [path]
  );

  const routePositions: [number, number][] = useMemo(() => {
    if (rawPositions.length < 2) return rawPositions;

    return rawPositions.slice(0, -1).flatMap((pos, i) => {
      const segment = getArcPoints(pos, rawPositions[i + 1]);
      return i === 0 ? segment : segment.slice(1);
    });
  }, [rawPositions]);

  const arrowMarkers = (() => {
    if (routePositions.length < 4) return [];
    const step = Math.floor(routePositions.length / 4);
    return Array.from({ length: 3 }, (_, k) => {
      const i = step * (k + 1);
      return { pos: routePositions[i], bearing: getBearing(routePositions[i], routePositions[i + 1]) };
    });
  })();

  const mapCenter = locations.length > 0 ? [locations[0].latitude, locations[0].longitude] as [number, number] : DEFAULT_CENTER;

  return (
    <MapContainer center={mapCenter} zoom={15} className="w-full h-full z-0" zoomControl={false}>
      <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png" attribution='&copy; <a href="https://carto.com/">Carto</a>' />

      <MapController positions={routePositions.length > 0 ? routePositions : rawPositions} />

      {locations.map(loc => {
        let icon = primaryIcon;
        if (loc.id === startId) icon = startIcon;
        if (loc.id === endId) icon = endIcon;
        return (
          <Marker key={loc.id} position={[loc.latitude, loc.longitude]} icon={icon} eventHandlers={{ click: () => onLocationSelect?.(loc.id) }}>
            <Popup className="futuristic-popup">
              <div className="font-display">
                <h3 className="text-primary font-bold text-lg">{loc.name}</h3>
                <p className="text-xs text-muted-foreground uppercase">{loc.category}</p>
                <p className="mt-2 text-sm text-foreground">{loc.description}</p>
              </div>
            </Popup>
          </Marker>
        );
      })}

      {routePositions.length > 0 && (
        <>
          <Polyline positions={routePositions} pathOptions={{ color: '#00f0ff', weight: 20, opacity: 0.05 }} />
          <Polyline positions={routePositions} pathOptions={{ color: '#00f0ff', weight: 10, opacity: 0.12 }} />
          <Polyline positions={routePositions} pathOptions={{ color: '#00f0ff', weight: 4, opacity: 0.35 }} />
          <Polyline positions={routePositions} pathOptions={{ color: '#00f0ff', weight: 2, opacity: 1, className: 'route-flow' }} />
        </>
      )}

      {arrowMarkers.map((a, i) => (
        <Marker key={`arrow-${i}`} position={a.pos} icon={createArrowIcon(a.bearing)} interactive={false} />
      ))}

      {path && path.map((loc, i) => {
        if (i === 0 || i === path.length - 1) return null;
        return <Marker key={`step-${loc.id}`} position={[loc.latitude, loc.longitude]} icon={createStepIcon(i + 1, '#00f0ff')} interactive={false} />;
      })}

      {routePositions.length > 1 && <TravelingDot arcPositions={routePositions} />}
    </MapContainer>
  );
}
