import { useEffect, useMemo, useRef } from "react";
import maplibregl, { type GeoJSONSource, type LngLatBoundsLike } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Location } from "@shared/schema";
import type {
  CanteenStatus,
  EmergencyResource,
  HeatPoint,
  RouteOption,
  SensorReading,
} from "@shared/smart-campus";
import { smartCampusMapStyle } from "./campus-style";

// This map component turns smart-campus state into rich GeoJSON layers.
// The rendering stays imperative because the WebGL map instance performs best when it stays long-lived.

const DEFAULT_CENTER: [number, number] = [80.214, 12.9128];

interface SmartCampusMapProps {
  locations: Location[];
  routeOptions: RouteOption[];
  activeProfile: string;
  startId?: number;
  endId?: number;
  highlightedIds: number[];
  heatmap: HeatPoint[];
  canteens: CanteenStatus[];
  sensors: SensorReading[];
  emergencyResources: EmergencyResource[];
  showHeatmap: boolean;
  showSensors: boolean;
  showCanteens: boolean;
  showEmergency: boolean;
  onLocationSelect: (id: number) => void;
}

function ensureGeoJsonSource(map: maplibregl.Map, id: string, data: GeoJSON.FeatureCollection) {
  const existing = map.getSource(id) as GeoJSONSource | undefined;
  if (existing) {
    existing.setData(data);
    return;
  }

  map.addSource(id, {
    type: "geojson",
    data,
  });
}

export function SmartCampusMap({
  locations,
  routeOptions,
  activeProfile,
  startId,
  endId,
  highlightedIds,
  heatmap,
  canteens,
  sensors,
  emergencyResources,
  showHeatmap,
  showSensors,
  showCanteens,
  showEmergency,
  onLocationSelect,
}: SmartCampusMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const onLocationSelectRef = useRef(onLocationSelect);

  useEffect(() => {
    onLocationSelectRef.current = onLocationSelect;
  }, [onLocationSelect]);

  const center = useMemo<[number, number]>(() => {
    if (locations[0]) return [locations[0].longitude, locations[0].latitude];
    return DEFAULT_CENTER;
  }, [locations]);

  const nodeCollection = useMemo<GeoJSON.FeatureCollection>(() => ({
    type: "FeatureCollection",
    features: locations.map((location) => ({
      type: "Feature",
      properties: {
        id: location.id,
        name: location.name,
        category: location.category,
        isStart: location.id === startId ? 1 : 0,
        isEnd: location.id === endId ? 1 : 0,
        highlighted: highlightedIds.includes(location.id) ? 1 : 0,
      },
      geometry: {
        type: "Point",
        coordinates: [location.longitude, location.latitude],
      },
    })),
  }), [locations, startId, endId, highlightedIds]);

  const heatCollection = useMemo<GeoJSON.FeatureCollection>(() => ({
    type: "FeatureCollection",
    features: heatmap.map((point) => ({
      type: "Feature",
      properties: {
        intensity: point.intensity,
        label: point.label,
      },
      geometry: {
        type: "Point",
        coordinates: [point.longitude, point.latitude],
      },
    })),
  }), [heatmap]);

  const routeCollection = useMemo<GeoJSON.FeatureCollection>(() => ({
    type: "FeatureCollection",
    features: routeOptions.map((route) => ({
      type: "Feature",
      properties: {
        profile: route.profile,
        active: route.profile === activeProfile ? 1 : 0,
      },
      geometry: {
        type: "LineString",
        coordinates: route.coordinates.map((coordinate) => [coordinate.longitude, coordinate.latitude]),
      },
    })),
  }), [routeOptions, activeProfile]);

  const canteenCollection = useMemo<GeoJSON.FeatureCollection>(() => ({
    type: "FeatureCollection",
    features: canteens.map((canteen) => ({
      type: "Feature",
      properties: {
        name: canteen.name,
        crowd: canteen.crowdLevel,
        wait: canteen.waitingTimeMinutes,
      },
      geometry: {
        type: "Point",
        coordinates: [
          locations.find((location) => location.id === canteen.locationId)?.longitude ?? DEFAULT_CENTER[0],
          locations.find((location) => location.id === canteen.locationId)?.latitude ?? DEFAULT_CENTER[1],
        ],
      },
    })),
  }), [canteens, locations]);

  const sensorCollection = useMemo<GeoJSON.FeatureCollection>(() => ({
    type: "FeatureCollection",
    features: sensors.map((sensor) => ({
      type: "Feature",
      properties: {
        name: sensor.name,
        type: sensor.type,
        status: sensor.status,
        value: sensor.value,
        unit: sensor.unit,
        severity: sensor.severity,
      },
      geometry: {
        type: "Point",
        coordinates: [sensor.longitude, sensor.latitude],
      },
    })),
  }), [sensors]);

  const emergencyCollection = useMemo<GeoJSON.FeatureCollection>(() => ({
    type: "FeatureCollection",
    features: emergencyResources.map((resource) => ({
      type: "Feature",
      properties: {
        name: resource.name,
        type: resource.type,
      },
      geometry: {
        type: "Point",
        coordinates: [resource.longitude, resource.latitude],
      },
    })),
  }), [emergencyResources]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: smartCampusMapStyle,
      center,
      zoom: 16.2,
      pitch: 52,
      bearing: -12,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), "bottom-right");
    mapRef.current = map;

    map.on("load", () => {
      ensureGeoJsonSource(map, "nodes", nodeCollection);
      ensureGeoJsonSource(map, "heatmap", heatCollection);
      ensureGeoJsonSource(map, "routes", routeCollection);
      ensureGeoJsonSource(map, "canteens", canteenCollection);
      ensureGeoJsonSource(map, "sensors", sensorCollection);
      ensureGeoJsonSource(map, "emergency", emergencyCollection);

      map.addLayer({
        id: "heatmap-layer",
        type: "heatmap",
        source: "heatmap",
        paint: {
          "heatmap-weight": ["get", "intensity"],
          "heatmap-intensity": 1.2,
          "heatmap-radius": 30,
          "heatmap-opacity": showHeatmap ? 0.9 : 0,
          "heatmap-color": [
            "interpolate",
            ["linear"],
            ["heatmap-density"],
            0,
            "rgba(64, 255, 159, 0.0)",
            0.25,
            "rgba(80, 255, 120, 0.4)",
            0.5,
            "rgba(255, 204, 51, 0.7)",
            0.8,
            "rgba(255, 92, 92, 0.9)",
            1,
            "rgba(255, 0, 102, 1)",
          ],
        },
      });

      map.addLayer({
        id: "route-glow",
        type: "line",
        source: "routes",
        paint: {
          "line-color": [
            "match",
            ["get", "profile"],
            "fastest",
            "#00f0ff",
            "least_crowded",
            "#7CFF7C",
            "accessible",
            "#FFD166",
            "shaded",
            "#45C2FF",
            "#ff6bcb",
          ],
          "line-width": ["case", ["==", ["get", "active"], 1], 12, 5],
          "line-opacity": ["case", ["==", ["get", "active"], 1], 0.3, 0.1],
          "line-blur": ["case", ["==", ["get", "active"], 1], 1.2, 0.4],
        },
      });

      map.addLayer({
        id: "route-lines",
        type: "line",
        source: "routes",
        paint: {
          "line-color": [
            "match",
            ["get", "profile"],
            "fastest",
            "#00f0ff",
            "least_crowded",
            "#7CFF7C",
            "accessible",
            "#FFD166",
            "shaded",
            "#45C2FF",
            "#ff6bcb",
          ],
          "line-width": ["case", ["==", ["get", "active"], 1], 5, 2.5],
          "line-opacity": ["case", ["==", ["get", "active"], 1], 1, 0.42],
        },
      });

      map.addLayer({
        id: "nodes",
        type: "circle",
        source: "nodes",
        paint: {
          "circle-radius": [
            "case",
            ["==", ["get", "isStart"], 1],
            11,
            ["==", ["get", "isEnd"], 1],
            11,
            ["==", ["get", "highlighted"], 1],
            9,
            7,
          ],
          "circle-color": [
            "case",
            ["==", ["get", "isStart"], 1],
            "#b026ff",
            ["==", ["get", "isEnd"], 1],
            "#39ff14",
            ["==", ["get", "highlighted"], 1],
            "#ffd166",
            "#00f0ff",
          ],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#07111f",
          "circle-blur": 0.1,
        },
      });

      map.addLayer({
        id: "node-labels",
        type: "symbol",
        source: "nodes",
        layout: {
          "text-field": ["get", "name"],
          "text-size": 12,
          "text-offset": [0, 1.25],
        },
        paint: {
          "text-color": "#e6fcff",
          "text-halo-color": "#031018",
          "text-halo-width": 1.4,
        },
      });

      map.addLayer({
        id: "canteens",
        type: "circle",
        source: "canteens",
        layout: { visibility: showCanteens ? "visible" : "none" },
        paint: {
          "circle-radius": 8,
          "circle-color": [
            "match",
            ["get", "crowd"],
            "low",
            "#6EF3A5",
            "medium",
            "#FFD166",
            "#FF6B6B",
          ],
          "circle-stroke-color": "#0a1020",
          "circle-stroke-width": 2,
        },
      });

      map.addLayer({
        id: "sensors",
        type: "circle",
        source: "sensors",
        layout: { visibility: showSensors ? "visible" : "none" },
        paint: {
          "circle-radius": 6,
          "circle-color": [
            "match",
            ["get", "type"],
            "parking",
            "#7CFF7C",
            "air_quality",
            "#45C2FF",
            "#FF6BCB",
          ],
          "circle-stroke-color": "#08131d",
          "circle-stroke-width": 1.5,
        },
      });

      map.addLayer({
        id: "emergency",
        type: "circle",
        source: "emergency",
        layout: { visibility: showEmergency ? "visible" : "none" },
        paint: {
          "circle-radius": 9,
          "circle-color": [
            "match",
            ["get", "type"],
            "exit",
            "#ff6b6b",
            "safe_zone",
            "#7CFF7C",
            "medical",
            "#45C2FF",
            "#ffd166",
          ],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#0a1020",
        },
      });

      map.addLayer({
        id: "emergency-labels",
        type: "symbol",
        source: "emergency",
        layout: {
          visibility: showEmergency ? "visible" : "none",
          "text-field": ["get", "name"],
          "text-size": 11,
          "text-offset": [0, 1.2],
        },
        paint: {
          "text-color": "#ffd7d7",
          "text-halo-color": "#07111f",
          "text-halo-width": 1,
        },
      });

      const interactiveLayers = ["nodes", "canteens", "sensors", "emergency"] as const;
      interactiveLayers.forEach((layerId) => {
        map.on("mouseenter", layerId, () => {
          map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", layerId, () => {
          map.getCanvas().style.cursor = "";
        });
      });

      map.on("click", "nodes", (event) => {
        const feature = event.features?.[0];
        if (!feature || feature.geometry.type !== "Point") return;
        const id = Number(feature.properties?.id);
        if (!Number.isNaN(id)) onLocationSelectRef.current(id);
        popupRef.current?.remove();
        popupRef.current = new maplibregl.Popup({ offset: 14 })
          .setLngLat(feature.geometry.coordinates as [number, number])
          .setHTML(`<div class="map-popup"><strong>${feature.properties?.name}</strong><br/><span>${feature.properties?.category}</span></div>`)
          .addTo(map);
      });

      map.on("click", "canteens", (event) => {
        const feature = event.features?.[0];
        if (!feature || feature.geometry.type !== "Point") return;
        popupRef.current?.remove();
        popupRef.current = new maplibregl.Popup({ offset: 14 })
          .setLngLat(feature.geometry.coordinates as [number, number])
          .setHTML(`<div class="map-popup"><strong>${feature.properties?.name}</strong><br/><span>Crowd: ${feature.properties?.crowd}</span><br/><span>Wait: ${feature.properties?.wait} min</span></div>`)
          .addTo(map);
      });
    });

    return () => {
      popupRef.current?.remove();
      map.remove();
      mapRef.current = null;
    };
  }, [center]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;

    ensureGeoJsonSource(map, "nodes", nodeCollection);
    ensureGeoJsonSource(map, "heatmap", heatCollection);
    ensureGeoJsonSource(map, "routes", routeCollection);
    ensureGeoJsonSource(map, "canteens", canteenCollection);
    ensureGeoJsonSource(map, "sensors", sensorCollection);
    ensureGeoJsonSource(map, "emergency", emergencyCollection);

    if (map.getLayer("heatmap-layer")) {
      map.setPaintProperty("heatmap-layer", "heatmap-opacity", showHeatmap ? 0.9 : 0);
    }
    if (map.getLayer("canteens")) {
      map.setLayoutProperty("canteens", "visibility", showCanteens ? "visible" : "none");
    }
    if (map.getLayer("sensors")) {
      map.setLayoutProperty("sensors", "visibility", showSensors ? "visible" : "none");
    }
    if (map.getLayer("emergency")) {
      map.setLayoutProperty("emergency", "visibility", showEmergency ? "visible" : "none");
    }
    if (map.getLayer("emergency-labels")) {
      map.setLayoutProperty("emergency-labels", "visibility", showEmergency ? "visible" : "none");
    }
  }, [nodeCollection, heatCollection, routeCollection, canteenCollection, sensorCollection, emergencyCollection, showHeatmap, showCanteens, showSensors, showEmergency]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || routeOptions.length === 0) return;

    const points = routeOptions.flatMap((route) =>
      route.coordinates.map((coordinate) => [coordinate.longitude, coordinate.latitude] as [number, number]),
    );
    if (points.length < 2) return;

    const bounds = points.reduce(
      (acc, [lng, lat]) => {
        acc.minLng = Math.min(acc.minLng, lng);
        acc.maxLng = Math.max(acc.maxLng, lng);
        acc.minLat = Math.min(acc.minLat, lat);
        acc.maxLat = Math.max(acc.maxLat, lat);
        return acc;
      },
      { minLng: Infinity, maxLng: -Infinity, minLat: Infinity, maxLat: -Infinity },
    );

    map.fitBounds([[bounds.minLng, bounds.minLat], [bounds.maxLng, bounds.maxLat]] as LngLatBoundsLike, {
      padding: 90,
      duration: 900,
      pitch: 55,
      maxZoom: 17.8,
    });
  }, [routeOptions]);

  return <div ref={containerRef} className="h-full w-full rounded-[28px] overflow-hidden border border-white/10 shadow-[0_0_80px_rgba(0,240,255,0.08)]" />;
}
