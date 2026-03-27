import { Activity, AlertTriangle, Accessibility, Cpu, Salad, ShieldAlert, Wifi } from "lucide-react";
import { GlassCard } from "@/components/FuturisticUI";
import type {
  AssistanceMode,
  CampusAlert,
  CanteenStatus,
  PredictiveInsight,
  RouteOption,
  SensorReading,
} from "@shared/smart-campus";

// The operations rail gives the dashboard its “control room” feel by surfacing live campus intelligence.

interface OperationsRailProps {
  connected: boolean;
  online: boolean;
  assistanceMode: AssistanceMode;
  activeRoute: RouteOption | null;
  canteens: CanteenStatus[];
  sensors: SensorReading[];
  insights: PredictiveInsight[];
  alerts: CampusAlert[];
}

export function OperationsRail({
  connected,
  online,
  assistanceMode,
  activeRoute,
  canteens,
  sensors,
  insights,
  alerts,
}: OperationsRailProps) {
  return (
    <div className="space-y-4">
      <GlassCard className="!p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-primary/70">Realtime Mesh</p>
            <h3 className="mt-2 text-lg">Campus Systems</h3>
          </div>
          <div className={`rounded-full px-3 py-1 text-xs uppercase tracking-[0.25em] ${connected ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"}`}>
            {connected ? "Live WS" : online ? "Polling" : "Offline"}
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
            <Wifi className="h-4 w-4 text-primary" />
            <p className="mt-3 text-sm text-muted-foreground">Connectivity</p>
            <p className="text-lg font-bold">{online ? "Online" : "Offline-ready"}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
            <Accessibility className="h-4 w-4 text-accent" />
            <p className="mt-3 text-sm text-muted-foreground">Assist Mode</p>
            <p className="text-lg font-bold capitalize">{assistanceMode}</p>
          </div>
        </div>
      </GlassCard>

      <GlassCard className="!p-5">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-destructive" />
          <h3 className="text-lg">Alerts & Evacuation</h3>
        </div>
        <div className="mt-4 space-y-3">
          {alerts.map((alert) => (
            <div key={alert.id} className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <div className="flex items-center gap-2 text-sm">
                <AlertTriangle className={`h-4 w-4 ${alert.level === "high" ? "text-destructive" : alert.level === "medium" ? "text-yellow-400" : "text-primary"}`} />
                <span className="font-medium">{alert.title}</span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{alert.description}</p>
            </div>
          ))}
          {activeRoute && (
            <div className="rounded-2xl border border-primary/20 bg-primary/10 p-4">
              <p className="text-xs uppercase tracking-[0.25em] text-primary/80">Guidance</p>
              <p className="mt-2 text-sm text-foreground">
                {activeRoute.steps[0]?.instruction ?? "Select a route to begin step-by-step guidance."}
              </p>
            </div>
          )}
        </div>
      </GlassCard>

      <GlassCard className="!p-5">
        <div className="flex items-center gap-2">
          <Salad className="h-5 w-5 text-accent" />
          <h3 className="text-lg">Smart Canteen</h3>
        </div>
        <div className="mt-4 space-y-3">
          {canteens.map((canteen) => (
            <div key={canteen.id} className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-medium text-foreground">{canteen.name}</p>
                  <p className="text-sm text-muted-foreground">Wait time {canteen.waitingTimeMinutes} min</p>
                </div>
                <span className={`rounded-full px-2 py-1 text-xs uppercase tracking-[0.2em] ${
                  canteen.crowdLevel === "high"
                    ? "bg-destructive/10 text-destructive"
                    : canteen.crowdLevel === "medium"
                    ? "bg-yellow-500/10 text-yellow-300"
                    : "bg-primary/10 text-primary"
                }`}>
                  {canteen.crowdLevel}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {canteen.menu.map((item) => (
                  <span key={item.name} className={`rounded-full border px-2 py-1 text-xs ${item.available ? "border-primary/20 text-primary" : "border-white/10 text-muted-foreground"}`}>
                    {item.name} {item.price}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      <GlassCard className="!p-5">
        <div className="flex items-center gap-2">
          <Cpu className="h-5 w-5 text-secondary" />
          <h3 className="text-lg">IoT + Predictive Insights</h3>
        </div>
        <div className="mt-4 space-y-3">
          {sensors.slice(0, 4).map((sensor) => (
            <div key={sensor.id} className="rounded-2xl border border-white/10 bg-black/20 p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium">{sensor.name}</p>
                  <p className="text-sm text-muted-foreground">{sensor.status}</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold">{sensor.value}</p>
                  <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{sensor.unit}</p>
                </div>
              </div>
            </div>
          ))}

          {insights.map((insight) => (
            <div key={insight.id} className="rounded-2xl border border-secondary/20 bg-secondary/10 p-4">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-secondary" />
                <p className="font-medium">{insight.title}</p>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{insight.description}</p>
              <p className="mt-2 text-xs uppercase tracking-[0.2em] text-secondary/80">
                {Math.round(insight.confidence * 100)}% confidence • {insight.timeframe}
              </p>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}
