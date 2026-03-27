import type { Location, Path } from "@shared/schema";
import type {
  AssistanceMode,
  Coordinate,
  RealtimeSnapshot,
  RouteOption,
  RouteProfile,
  RouteSegment,
  RouteStep,
  SmartRouteRequest,
} from "@shared/smart-campus";

// This routing engine enriches the existing campus graph with crowd, heat, and accessibility signals.
// A modified Dijkstra search is used so each route profile can optimize a different weighted cost model.

interface GraphEdge {
  targetId: number;
  segment: RouteSegment;
}

function deterministic(seed: number) {
  return Math.abs(Math.sin(seed * 19.91 + 0.37));
}

function average(nums: number[]) {
  return nums.length === 0 ? 0 : nums.reduce((sum, value) => sum + value, 0) / nums.length;
}

function coordinatesForSegment(source: Location, target: Location): Coordinate[] {
  const midpoint: Coordinate = {
    latitude: (source.latitude + target.latitude) / 2 + (target.longitude - source.longitude) * 0.08,
    longitude: (source.longitude + target.longitude) / 2 - (target.latitude - source.latitude) * 0.08,
  };

  return [
    { latitude: source.latitude, longitude: source.longitude },
    midpoint,
    { latitude: target.latitude, longitude: target.longitude },
  ];
}

function deriveSegment(path: Path, source: Location, target: Location, snapshot: RealtimeSnapshot): RouteSegment {
  const crowdPoints = snapshot.heatmap.filter(
    (point) => point.locationId === source.id || point.locationId === target.id,
  );
  const crowdDensity = average(crowdPoints.map((point) => point.intensity)) || deterministic(path.id) * 0.55;
  const shadedScore = Math.max(
    0.15,
    Math.min(
      0.95,
      0.55 + (/(library|student|sports|canteen)/i.test(`${source.name} ${target.name}`) ? 0.15 : 0) - deterministic(path.id + source.id) * 0.22,
    ),
  );
  const slopePercent = Number((deterministic(path.id + target.id) * 8).toFixed(1));
  const stairs = /(lab|hub)/i.test(`${source.name} ${target.name}`) && deterministic(path.id + 8) > 0.64;
  const accessible = !stairs && slopePercent <= 6.5;
  const durationMinutes = Number((path.distance / 78).toFixed(1));

  return {
    pathId: path.id,
    sourceId: source.id,
    targetId: target.id,
    distanceMeters: path.distance,
    durationMinutes,
    crowdDensity: Number(crowdDensity.toFixed(2)),
    heatExposure: Number((1 - shadedScore).toFixed(2)),
    shadedScore: Number(shadedScore.toFixed(2)),
    slopePercent,
    stairs,
    accessible,
    coordinates: coordinatesForSegment(source, target),
  };
}

function buildGraph(locations: Location[], paths: Path[], snapshot: RealtimeSnapshot) {
  const locationMap = new Map(locations.map((location) => [location.id, location]));
  const graph = new Map<number, GraphEdge[]>();

  for (const path of paths) {
    const source = locationMap.get(path.sourceId);
    const target = locationMap.get(path.targetId);
    if (!source || !target) continue;

    const forward = deriveSegment(path, source, target, snapshot);
    const backward: RouteSegment = {
      ...deriveSegment(path, target, source, snapshot),
      sourceId: target.id,
      targetId: source.id,
    };

    graph.set(path.sourceId, [...(graph.get(path.sourceId) ?? []), { targetId: path.targetId, segment: forward }]);
    graph.set(path.targetId, [...(graph.get(path.targetId) ?? []), { targetId: path.sourceId, segment: backward }]);
  }

  return { graph, locationMap };
}

function edgeCost(segment: RouteSegment, profile: RouteProfile, assistanceMode: AssistanceMode, temperatureCelsius: number) {
  const heatPenalty = segment.heatExposure * Math.max(0, (temperatureCelsius - 26) * 0.6);
  const accessiblePenalty = assistanceMode === "wheelchair" || profile === "accessible"
    ? (segment.stairs ? 800 : segment.slopePercent * 18)
    : 0;

  switch (profile) {
    case "least_crowded":
      return segment.distanceMeters + segment.crowdDensity * 220 + accessiblePenalty * 0.3;
    case "accessible":
      return segment.distanceMeters + accessiblePenalty + segment.crowdDensity * 70;
    case "shaded":
      return segment.distanceMeters + heatPenalty * 20 + (1 - segment.shadedScore) * 180 + accessiblePenalty * 0.4;
    case "emergency":
      return segment.distanceMeters * 0.6 + segment.durationMinutes * 18 + segment.crowdDensity * 90 + accessiblePenalty * 0.2;
    case "fastest":
    default:
      return segment.durationMinutes * 55 + segment.crowdDensity * 80 + accessiblePenalty * 0.2;
  }
}

function reconstructRoute(
  previous: Map<number, { from: number; segment: RouteSegment }>,
  startId: number,
  endId: number,
  locationMap: Map<number, Location>,
  profile: RouteProfile,
): RouteOption | null {
  const nodeIds: number[] = [];
  const segments: RouteSegment[] = [];
  let current = endId;

  while (current !== startId) {
    const prev = previous.get(current);
    if (!prev) return null;
    nodeIds.unshift(current);
    segments.unshift(prev.segment);
    current = prev.from;
  }

  nodeIds.unshift(startId);

  const coordinates = segments.flatMap((segment, index) =>
    index === 0 ? segment.coordinates : segment.coordinates.slice(1),
  );
  const distanceMeters = segments.reduce((sum, segment) => sum + segment.distanceMeters, 0);
  const durationMinutes = Number(segments.reduce((sum, segment) => sum + segment.durationMinutes, 0).toFixed(1));
  const crowdScore = Number(average(segments.map((segment) => segment.crowdDensity)).toFixed(2));
  const shadedScore = Number(average(segments.map((segment) => segment.shadedScore)).toFixed(2));
  const accessible = segments.every((segment) => segment.accessible);
  const steps: RouteStep[] = segments.map((segment, index) => {
    const from = locationMap.get(segment.sourceId);
    const to = locationMap.get(segment.targetId);
    return {
      order: index + 1,
      title: `${from?.name ?? "Current location"} to ${to?.name ?? "destination"}`,
      instruction: index === segments.length - 1
        ? `Proceed to ${to?.name}. You have reached the final approach.`
        : `Move from ${from?.name} toward ${to?.name} for about ${Math.round(segment.distanceMeters)} meters.`,
      distanceMeters: segment.distanceMeters,
      locationId: to?.id,
    };
  });

  return {
    profile,
    summary:
      profile === "least_crowded" ? "Balances travel time with live crowd avoidance."
      : profile === "accessible" ? "Avoids stairs and higher slopes for mobility support."
      : profile === "shaded" ? "Prefers cooler and covered paths for hot weather."
      : profile === "emergency" ? "Prioritizes rapid evacuation toward a safe exit."
      : "Prioritizes the quickest estimated travel time.",
    distanceMeters,
    durationMinutes,
    crowdScore,
    shadedScore,
    accessible,
    nodeIds,
    coordinates,
    segments,
    steps,
  };
}

function dijkstra(
  locations: Location[],
  paths: Path[],
  snapshot: RealtimeSnapshot,
  request: SmartRouteRequest,
  profile: RouteProfile,
  forcedEndId?: number,
) {
  const { graph, locationMap } = buildGraph(locations, paths, snapshot);
  const startId = request.startId;
  const endId = forcedEndId ?? request.endId;
  const distances = new Map<number, number>();
  const previous = new Map<number, { from: number; segment: RouteSegment }>();
  const unvisited = new Set(locations.map((location) => location.id));

  for (const location of locations) {
    distances.set(location.id, Infinity);
  }
  distances.set(startId, 0);

  while (unvisited.size > 0) {
    let currentNode: number | null = null;
    let minDistance = Infinity;

    for (const nodeId of Array.from(unvisited)) {
      const candidate = distances.get(nodeId) ?? Infinity;
      if (candidate < minDistance) {
        minDistance = candidate;
        currentNode = nodeId;
      }
    }

    if (currentNode === null || minDistance === Infinity) break;
    if (currentNode === endId) break;
    unvisited.delete(currentNode);

    const edges = graph.get(currentNode) ?? [];
    for (const edge of edges) {
      if (!unvisited.has(edge.targetId)) continue;

      const candidate = minDistance + edgeCost(edge.segment, profile, request.assistanceMode, request.temperatureCelsius);
      if (candidate < (distances.get(edge.targetId) ?? Infinity)) {
        distances.set(edge.targetId, candidate);
        previous.set(edge.targetId, { from: currentNode, segment: edge.segment });
      }
    }
  }

  return reconstructRoute(previous, startId, endId, locationMap, profile);
}

export function computeRouteOptions(
  locations: Location[],
  paths: Path[],
  snapshot: RealtimeSnapshot,
  request: SmartRouteRequest,
  emergencyExitId?: number,
) {
  const profiles: RouteProfile[] = ["fastest", "least_crowded", "accessible", "shaded"];
  const routeOptions = profiles
    .map((profile) => dijkstra(locations, paths, snapshot, request, profile))
    .filter((route): route is RouteOption => Boolean(route));

  if (emergencyExitId) {
    const emergencyRoute = dijkstra(locations, paths, snapshot, request, "emergency", emergencyExitId);
    if (emergencyRoute) routeOptions.push(emergencyRoute);
  }

  return routeOptions;
}
