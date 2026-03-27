import type { Location, Path } from "@shared/schema";
import type {
  GuideRequest,
  SmartCampusBootstrap,
  SmartRouteRequest,
} from "@shared/smart-campus";
import { crowdEngine } from "../crowd-engine/simulation";
import { computeRouteOptions } from "../routing-engine/smart-routing";
import { answerCampusGuide } from "./guide-service";
import {
  buildEmergencyResources,
  buildSuggestedDestinations,
} from "./demo-campus";
import { predictionService } from "./prediction-service";

// The smart campus service orchestrates simulation, routing, and guidance behind one interface.

export class SmartCampusService {
  async getBootstrap(locations: Location[]): Promise<SmartCampusBootstrap> {
    const snapshot = crowdEngine.getSnapshot(locations);
    const insights = await predictionService.getInsights(locations, snapshot);

    return {
      recommendedStartId: locations.find((location) => /main gate|gate/i.test(location.name))?.id ?? locations[0]?.id,
      suggestedDestinations: buildSuggestedDestinations(locations),
      heatmap: snapshot.heatmap,
      canteens: snapshot.canteens,
      sensors: snapshot.sensors,
      emergencyResources: buildEmergencyResources(locations),
      insights,
      alerts: snapshot.alerts,
    };
  }

  async getRoutes(locations: Location[], paths: Path[], request: SmartRouteRequest) {
    const snapshot = crowdEngine.getSnapshot(locations);
    const emergencyExitId =
      locations.find((location) => /main gate|gate|exit/i.test(location.name))?.id ?? locations[0]?.id;

    return computeRouteOptions(locations, paths, snapshot, request, emergencyExitId);
  }

  getRealtime(locations: Location[]) {
    return crowdEngine.getSnapshot(locations);
  }

  answerGuide(request: GuideRequest, locations: Location[]) {
    return answerCampusGuide(request, locations);
  }
}

export const smartCampusService = new SmartCampusService();
