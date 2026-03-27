import type { Location } from "@shared/schema";
import type {
  HeatPoint,
  RealtimeSnapshot,
} from "@shared/smart-campus";
import { smartCampusCache } from "../services/cache";
import {
  buildCanteenStatuses,
  buildDefaultAlerts,
  buildSensorReadings,
} from "../services/demo-campus";

// The crowd engine synthesizes plausible real-time metrics for a hackathon-friendly demo.
// The formulas are deterministic enough to feel stable but dynamic enough to show live change.

function gaussianPeak(value: number, center: number, spread: number) {
  return Math.exp(-((value - center) ** 2) / (2 * spread ** 2));
}

function toLevel(intensity: number): "low" | "medium" | "high" {
  if (intensity >= 0.7) return "high";
  if (intensity >= 0.4) return "medium";
  return "low";
}

export class CrowdSimulationEngine {
  private snapshot: RealtimeSnapshot | null = null;
  private timer: NodeJS.Timeout | null = null;

  async init(locations: Location[]) {
    await smartCampusCache.connect();
    const cached = await smartCampusCache.getJson<RealtimeSnapshot>("smart-campus:realtime");
    this.snapshot = cached ?? this.buildSnapshot(locations);
    await smartCampusCache.setJson("smart-campus:realtime", this.snapshot);
  }

  start(locationsProvider: () => Promise<Location[]>, onTick?: (snapshot: RealtimeSnapshot) => void) {
    if (this.timer) return;

    this.timer = setInterval(async () => {
      const locations = await locationsProvider();
      this.snapshot = this.buildSnapshot(locations);
      await smartCampusCache.setJson("smart-campus:realtime", this.snapshot);
      onTick?.(this.snapshot);
    }, 6000);
  }

  getSnapshot(locations: Location[]) {
    if (!this.snapshot) {
      this.snapshot = this.buildSnapshot(locations);
    }

    return this.snapshot;
  }

  private buildSnapshot(locations: Location[]): RealtimeSnapshot {
    const now = new Date();
    const minutes = now.getHours() * 60 + now.getMinutes();

    const heatmap: HeatPoint[] = locations.flatMap((location) => {
      const lunchPeak = gaussianPeak(minutes, 13 * 60, 55);
      const classChangePeak = gaussianPeak(minutes, 10 * 60 + 30, 40) + gaussianPeak(minutes, 15 * 60 + 15, 45);
      const entryPeak = gaussianPeak(minutes, 9 * 60, 50);
      const categoryText = `${location.name} ${location.category}`.toLowerCase();

      const base =
        /canteen|food|mess/.test(categoryText) ? 0.45 + lunchPeak * 0.42
        : /entry|gate/.test(categoryText) ? 0.22 + entryPeak * 0.48
        : /library/.test(categoryText) ? 0.25 + classChangePeak * 0.18
        : /sports|arena/.test(categoryText) ? 0.18 + gaussianPeak(minutes, 17 * 60, 80) * 0.35
        : 0.28 + classChangePeak * 0.3;

      const wifi = Math.min(1, base + Math.abs(Math.sin(minutes / 31 + location.id)) * 0.18);
      const bluetooth = Math.min(1, base + Math.abs(Math.cos(minutes / 24 + location.id * 2)) * 0.14);
      const shared = Math.min(1, base + Math.abs(Math.sin(minutes / 41 + location.id * 0.7)) * 0.1);
      const sources = [
        { id: `wifi-${location.id}`, source: "wifi" as const, intensity: wifi, dx: 0.00016, dy: -0.00012 },
        { id: `bluetooth-${location.id}`, source: "bluetooth" as const, intensity: bluetooth, dx: -0.00014, dy: 0.00016 },
        { id: `share-${location.id}`, source: "location_share" as const, intensity: shared, dx: 0.0001, dy: 0.00011 },
      ];

      return sources.map((sourcePoint) => ({
        id: sourcePoint.id,
        locationId: location.id,
        latitude: location.latitude + sourcePoint.dy,
        longitude: location.longitude + sourcePoint.dx,
        intensity: Number(sourcePoint.intensity.toFixed(2)),
        level: toLevel(sourcePoint.intensity),
        source: sourcePoint.source,
        label: location.name,
      }));
    });

    const canteens = buildCanteenStatuses(locations, heatmap);
    const sensors = buildSensorReadings(locations);
    const alerts = buildDefaultAlerts(heatmap, sensors);

    return {
      timestamp: now.toISOString(),
      heatmap,
      canteens,
      sensors,
      alerts,
    };
  }
}

export const crowdEngine = new CrowdSimulationEngine();
