import { z } from "zod";

// Shared smart-campus contracts keep the frontend, backend, and optional analytics service aligned.
// They are intentionally framework-agnostic so the platform can grow without changing core shapes.

export const coordinateSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
});

export const routeProfileSchema = z.enum([
  "fastest",
  "least_crowded",
  "accessible",
  "shaded",
  "emergency",
]);

export const assistanceModeSchema = z.enum([
  "standard",
  "wheelchair",
  "visual",
]);

export const crowdLevelSchema = z.enum(["low", "medium", "high"]);

export const routeSegmentSchema = z.object({
  pathId: z.number(),
  sourceId: z.number(),
  targetId: z.number(),
  distanceMeters: z.number(),
  durationMinutes: z.number(),
  crowdDensity: z.number().min(0).max(1),
  heatExposure: z.number().min(0).max(1),
  shadedScore: z.number().min(0).max(1),
  slopePercent: z.number(),
  stairs: z.boolean(),
  accessible: z.boolean(),
  coordinates: z.array(coordinateSchema).min(2),
});

export const routeStepSchema = z.object({
  order: z.number(),
  title: z.string(),
  instruction: z.string(),
  distanceMeters: z.number(),
  locationId: z.number().optional(),
});

export const routeOptionSchema = z.object({
  profile: routeProfileSchema,
  summary: z.string(),
  distanceMeters: z.number(),
  durationMinutes: z.number(),
  crowdScore: z.number().min(0).max(1),
  shadedScore: z.number().min(0).max(1),
  accessible: z.boolean(),
  nodeIds: z.array(z.number()),
  coordinates: z.array(coordinateSchema),
  segments: z.array(routeSegmentSchema),
  steps: z.array(routeStepSchema),
});

export const heatPointSchema = z.object({
  id: z.string(),
  locationId: z.number().optional(),
  latitude: z.number(),
  longitude: z.number(),
  intensity: z.number().min(0).max(1),
  level: crowdLevelSchema,
  source: z.enum(["location_share", "bluetooth", "wifi"]),
  label: z.string(),
});

export const canteenItemSchema = z.object({
  name: z.string(),
  price: z.string(),
  available: z.boolean(),
});

export const canteenStatusSchema = z.object({
  id: z.string(),
  locationId: z.number(),
  name: z.string(),
  crowdLevel: crowdLevelSchema,
  waitingTimeMinutes: z.number(),
  open: z.boolean(),
  menu: z.array(canteenItemSchema),
});

export const sensorTypeSchema = z.enum(["parking", "air_quality", "noise"]);

export const sensorReadingSchema = z.object({
  id: z.string(),
  locationId: z.number().optional(),
  name: z.string(),
  type: sensorTypeSchema,
  latitude: z.number(),
  longitude: z.number(),
  value: z.number(),
  unit: z.string(),
  status: z.string(),
  severity: crowdLevelSchema,
});

export const predictiveInsightSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  confidence: z.number().min(0).max(1),
  timeframe: z.string(),
});

export const emergencyResourceSchema = z.object({
  id: z.string(),
  type: z.enum(["exit", "safe_zone", "medical", "security"]),
  name: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  locationId: z.number().optional(),
});

export const campusAlertSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  level: crowdLevelSchema,
});

export const realtimeSnapshotSchema = z.object({
  timestamp: z.string(),
  heatmap: z.array(heatPointSchema),
  canteens: z.array(canteenStatusSchema),
  sensors: z.array(sensorReadingSchema),
  alerts: z.array(campusAlertSchema),
});

export const smartCampusBootstrapSchema = z.object({
  recommendedStartId: z.number().optional(),
  suggestedDestinations: z.array(z.number()),
  heatmap: z.array(heatPointSchema),
  canteens: z.array(canteenStatusSchema),
  sensors: z.array(sensorReadingSchema),
  emergencyResources: z.array(emergencyResourceSchema),
  insights: z.array(predictiveInsightSchema),
  alerts: z.array(campusAlertSchema),
});

export const smartRouteRequestSchema = z.object({
  startId: z.number(),
  endId: z.number(),
  assistanceMode: assistanceModeSchema.default("standard"),
  temperatureCelsius: z.number().default(32),
});

export const guideRouteIntentSchema = z.object({
  startId: z.number().optional(),
  endId: z.number().optional(),
  profile: routeProfileSchema.optional(),
  assistanceMode: assistanceModeSchema.optional(),
});

export const guideRequestSchema = z.object({
  message: z.string().min(1),
  startId: z.number().optional(),
  endId: z.number().optional(),
});

export const guideResponseSchema = z.object({
  answer: z.string(),
  speak: z.string(),
  highlightedLocationIds: z.array(z.number()),
  routeIntent: guideRouteIntentSchema.optional(),
});

export type Coordinate = z.infer<typeof coordinateSchema>;
export type RouteProfile = z.infer<typeof routeProfileSchema>;
export type AssistanceMode = z.infer<typeof assistanceModeSchema>;
export type CrowdLevel = z.infer<typeof crowdLevelSchema>;
export type RouteSegment = z.infer<typeof routeSegmentSchema>;
export type RouteStep = z.infer<typeof routeStepSchema>;
export type RouteOption = z.infer<typeof routeOptionSchema>;
export type HeatPoint = z.infer<typeof heatPointSchema>;
export type CanteenStatus = z.infer<typeof canteenStatusSchema>;
export type SensorReading = z.infer<typeof sensorReadingSchema>;
export type PredictiveInsight = z.infer<typeof predictiveInsightSchema>;
export type EmergencyResource = z.infer<typeof emergencyResourceSchema>;
export type CampusAlert = z.infer<typeof campusAlertSchema>;
export type RealtimeSnapshot = z.infer<typeof realtimeSnapshotSchema>;
export type SmartCampusBootstrap = z.infer<typeof smartCampusBootstrapSchema>;
export type SmartRouteRequest = z.infer<typeof smartRouteRequestSchema>;
export type GuideRequest = z.infer<typeof guideRequestSchema>;
export type GuideResponse = z.infer<typeof guideResponseSchema>;
