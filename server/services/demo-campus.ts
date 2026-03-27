import type { Location, Path } from "@shared/schema";
import type {
  CampusAlert,
  CanteenStatus,
  CrowdLevel,
  EmergencyResource,
  HeatPoint,
  PredictiveInsight,
  SensorReading,
} from "@shared/smart-campus";

// These helpers build rich demo entities from the existing location/path graph.
// They let the platform feel feature-complete without forcing a breaking schema migration.

function crowdLevelFromIntensity(intensity: number): CrowdLevel {
  if (intensity >= 0.7) return "high";
  if (intensity >= 0.4) return "medium";
  return "low";
}

function deterministicValue(seed: number) {
  return Math.abs(Math.sin(seed * 91.113 + 7.17));
}

export function buildCanteenStatuses(locations: Location[], heatmap: HeatPoint[]): CanteenStatus[] {
  const named = locations.filter((location) =>
    /canteen|cafe|food|mess/i.test(`${location.name} ${location.category}`),
  );
  const fallback = named.length > 0 ? named : locations.slice(0, Math.min(3, locations.length));
  const menuTemplates = [
    [
      { name: "Masala Dosa", price: "₹45", available: true },
      { name: "Cold Brew", price: "₹70", available: true },
      { name: "Veg Wrap", price: "₹90", available: true },
    ],
    [
      { name: "Rice Bowl", price: "₹110", available: true },
      { name: "Fruit Cup", price: "₹55", available: true },
      { name: "Lemon Soda", price: "₹35", available: false },
    ],
    [
      { name: "Pasta Station", price: "₹120", available: true },
      { name: "Soup Combo", price: "₹80", available: true },
      { name: "Iced Tea", price: "₹30", available: true },
    ],
  ];

  return fallback.map((location, index) => {
    const nearby = heatmap.find((point) => point.locationId === location.id);
    const intensity = nearby?.intensity ?? deterministicValue(location.id);
    const level = crowdLevelFromIntensity(intensity);

    return {
      id: `canteen-${location.id}`,
      locationId: location.id,
      name: named.includes(location) ? location.name : `${location.name} Food Hub`,
      crowdLevel: level,
      waitingTimeMinutes: Math.round(4 + intensity * 14),
      open: true,
      menu: menuTemplates[index % menuTemplates.length],
    };
  });
}

export function buildSensorReadings(locations: Location[]): SensorReading[] {
  if (locations.length === 0) return [];

  return locations.slice(0, Math.min(6, locations.length)).flatMap((location, index) => {
    const spread = 0.00035 + index * 0.00003;
    const parkingValue = Math.round(18 + deterministicValue(location.id) * 42);
    const airValue = Math.round(35 + deterministicValue(location.id + 2) * 35);
    const noiseValue = Math.round(45 + deterministicValue(location.id + 5) * 38);

    return [
      {
        id: `parking-${location.id}`,
        locationId: location.id,
        name: `${location.name} Parking`,
        type: "parking",
        latitude: location.latitude + spread,
        longitude: location.longitude - spread,
        value: parkingValue,
        unit: "spots",
        status: parkingValue > 20 ? "Available" : "Limited",
        severity: parkingValue > 20 ? "low" : "medium",
      },
      {
        id: `air-${location.id}`,
        locationId: location.id,
        name: `${location.name} Air Quality`,
        type: "air_quality",
        latitude: location.latitude - spread,
        longitude: location.longitude + spread,
        value: airValue,
        unit: "AQI",
        status: airValue < 50 ? "Good" : "Moderate",
        severity: airValue < 50 ? "low" : "medium",
      },
      {
        id: `noise-${location.id}`,
        locationId: location.id,
        name: `${location.name} Noise`,
        type: "noise",
        latitude: location.latitude + spread,
        longitude: location.longitude + spread,
        value: noiseValue,
        unit: "dB",
        status: noiseValue > 75 ? "High" : "Normal",
        severity: noiseValue > 75 ? "high" : noiseValue > 60 ? "medium" : "low",
      },
    ];
  });
}

export function buildEmergencyResources(locations: Location[]): EmergencyResource[] {
  if (locations.length === 0) return [];

  const mainGate = locations.find((location) => /main gate|gate|entry/i.test(location.name)) ?? locations[0];
  const library = locations.find((location) => /library/i.test(location.name)) ?? locations[1] ?? locations[0];
  const lab = locations.find((location) => /lab/i.test(location.name)) ?? locations[2] ?? locations[0];
  const anchor = locations[3] ?? locations[0];

  return [
    {
      id: "exit-main",
      type: "exit",
      name: "Primary Evacuation Exit",
      latitude: mainGate.latitude,
      longitude: mainGate.longitude,
      locationId: mainGate.id,
    },
    {
      id: "safe-quad",
      type: "safe_zone",
      name: "Assembly Lawn",
      latitude: anchor.latitude + 0.0006,
      longitude: anchor.longitude + 0.0004,
    },
    {
      id: "medical-bay",
      type: "medical",
      name: "Medical Response Room",
      latitude: library.latitude - 0.00025,
      longitude: library.longitude + 0.0002,
      locationId: library.id,
    },
    {
      id: "security-hq",
      type: "security",
      name: "Campus Security Office",
      latitude: lab.latitude + 0.00025,
      longitude: lab.longitude - 0.00015,
      locationId: lab.id,
    },
  ];
}

export function buildSuggestedDestinations(locations: Location[]) {
  return locations.slice(0, Math.min(5, locations.length)).map((location) => location.id);
}

export function buildDefaultAlerts(heatmap: HeatPoint[], sensors: SensorReading[]): CampusAlert[] {
  const alerts: CampusAlert[] = [];
  const hottest = heatmap.find((point) => point.level === "high");
  const noisy = sensors.find((sensor) => sensor.type === "noise" && sensor.severity === "high");

  if (hottest) {
    alerts.push({
      id: "crowd-alert",
      title: "Peak footfall detected",
      description: `${hottest.label} is currently the busiest zone on campus.`,
      level: "high",
    });
  }

  if (noisy) {
    alerts.push({
      id: "noise-alert",
      title: "Noise threshold exceeded",
      description: `${noisy.name} is reporting an elevated sound level.`,
      level: noisy.severity,
    });
  }

  if (alerts.length === 0) {
    alerts.push({
      id: "steady-campus",
      title: "Campus flow stable",
      description: "No abnormal crowd or sensor spikes are being reported.",
      level: "low",
    });
  }

  return alerts;
}

export function buildFallbackInsights(locations: Location[], canteens: CanteenStatus[]): PredictiveInsight[] {
  const lunchSpot = canteens[0];
  const library = locations.find((location) => /library/i.test(location.name)) ?? locations[0];

  return [
    {
      id: "lunch-peak",
      title: "Canteen rush prediction",
      description: `${lunchSpot?.name ?? "Central canteen"} is likely to be busiest between 12:45 PM and 1:30 PM.`,
      confidence: 0.82,
      timeframe: "Today 12:45 PM - 1:30 PM",
    },
    {
      id: "study-window",
      title: "Quiet study window",
      description: `${library?.name ?? "Library"} is expected to be less crowded after 3:30 PM.`,
      confidence: 0.74,
      timeframe: "Today after 3:30 PM",
    },
  ];
}

export function buildCampusSeedLocations(existing: Location[]) {
  if (existing.length > 3) return [];

  return [
    {
      name: "Innovation Hub",
      latitude: 12.91335,
      longitude: 80.21435,
      category: "Academic",
      description: "Engineering and robotics collaboration studios",
    },
    {
      name: "Student Center",
      latitude: 12.91255,
      longitude: 80.2139,
      category: "Student Life",
      description: "Clubs, support desk, and lounge spaces",
    },
    {
      name: "North Canteen",
      latitude: 12.9134,
      longitude: 80.2137,
      category: "Food",
      description: "High-capacity canteen and quick snacks",
    },
    {
      name: "Medical Bay",
      latitude: 12.91265,
      longitude: 80.2148,
      category: "Safety",
      description: "Emergency support and first aid",
    },
    {
      name: "Sports Arena",
      latitude: 12.91195,
      longitude: 80.2141,
      category: "Recreation",
      description: "Indoor courts and fitness zone",
    },
  ];
}

export function buildCampusSeedPaths(locationByName: Map<string, Location>, existingPaths: Path[]) {
  if (existingPaths.length > 3) return [];

  const namedPairs: Array<[string, string, number]> = [
    ["Main Gate", "Student Center", 160],
    ["Student Center", "Library", 110],
    ["Student Center", "North Canteen", 150],
    ["Library", "Innovation Hub", 95],
    ["Innovation Hub", "Computer Lab", 90],
    ["Library", "Medical Bay", 130],
    ["Student Center", "Sports Arena", 210],
    ["North Canteen", "Innovation Hub", 100],
  ];

  return namedPairs.flatMap(([sourceName, targetName, distance]) => {
    const source = locationByName.get(sourceName);
    const target = locationByName.get(targetName);
    if (!source || !target) return [];
    return [{ sourceId: source.id, targetId: target.id, distance }];
  });
}
