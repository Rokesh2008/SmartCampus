import type { Location } from "@shared/schema";
import type {
  CanteenStatus,
  PredictiveInsight,
  RealtimeSnapshot,
} from "@shared/smart-campus";
import { buildFallbackInsights } from "./demo-campus";

// The prediction service can call an external analytics service, but it always falls back to local heuristics
// so the demo remains self-contained when the optional microservice is not running.

interface PredictionPayload {
  hour: number;
  minute: number;
  canteens: CanteenStatus[];
  heatmap: RealtimeSnapshot["heatmap"];
}

export class PredictionService {
  async getInsights(locations: Location[], snapshot: RealtimeSnapshot) {
    const remote = await this.fetchRemote({
      hour: new Date().getHours(),
      minute: new Date().getMinutes(),
      canteens: snapshot.canteens,
      heatmap: snapshot.heatmap,
    });

    return remote ?? buildFallbackInsights(locations, snapshot.canteens);
  }

  private async fetchRemote(payload: PredictionPayload): Promise<PredictiveInsight[] | null> {
    const serviceUrl = process.env.PREDICTION_SERVICE_URL;
    if (!serviceUrl) return null;

    try {
      const res = await fetch(`${serviceUrl.replace(/\/$/, "")}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { insights?: PredictiveInsight[] };
      return data.insights ?? null;
    } catch {
      return null;
    }
  }
}

export const predictionService = new PredictionService();
