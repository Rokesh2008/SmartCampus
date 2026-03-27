import type { Location } from "@shared/schema";
import type { AssistanceMode, RouteOption, RouteProfile } from "@shared/smart-campus";
import { GlassCard, CyberButton } from "@/components/FuturisticUI";
import { CloudSun, Route, Shield, ThermometerSun, Waves, Zap } from "lucide-react";

// The route control panel concentrates navigation decisions so users can compare route strategies quickly.

interface RouteControlPanelProps {
  locations: Location[];
  startId?: number;
  endId?: number;
  setStartId: (value: number) => void;
  setEndId: (value: number) => void;
  assistanceMode: AssistanceMode;
  setAssistanceMode: (value: AssistanceMode) => void;
  temperature: number;
  setTemperature: (value: number) => void;
  activeProfile: RouteProfile;
  setActiveProfile: (value: RouteProfile) => void;
  routeOptions: RouteOption[];
  emergencyMode: boolean;
  setEmergencyMode: (value: boolean) => void;
  showHeatmap: boolean;
  setShowHeatmap: (value: boolean) => void;
  showSensors: boolean;
  setShowSensors: (value: boolean) => void;
  showCanteens: boolean;
  setShowCanteens: (value: boolean) => void;
  showEmergency: boolean;
  setShowEmergency: (value: boolean) => void;
}

const profileIcons: Record<RouteProfile, JSX.Element> = {
  fastest: <Zap className="h-4 w-4" />,
  least_crowded: <Waves className="h-4 w-4" />,
  accessible: <Shield className="h-4 w-4" />,
  shaded: <CloudSun className="h-4 w-4" />,
  emergency: <Route className="h-4 w-4" />,
};

export function RouteControlPanel(props: RouteControlPanelProps) {
  const {
    locations,
    startId,
    endId,
    setStartId,
    setEndId,
    assistanceMode,
    setAssistanceMode,
    temperature,
    setTemperature,
    activeProfile,
    setActiveProfile,
    routeOptions,
    emergencyMode,
    setEmergencyMode,
    showHeatmap,
    setShowHeatmap,
    showSensors,
    setShowSensors,
    showCanteens,
    setShowCanteens,
    showEmergency,
    setShowEmergency,
  } = props;

  return (
    <div className="space-y-4">
      <GlassCard className="space-y-4 !p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-primary/70">Smart Navigation</p>
            <h2 className="mt-2 text-xl">Adaptive Route Console</h2>
          </div>
          <CyberButton
            variant={emergencyMode ? "danger" : "ghost"}
            className="!px-3 !py-2 text-[11px]"
            onClick={() => {
              const next = !emergencyMode;
              setEmergencyMode(next);
              setShowEmergency(next);
              if (next) setActiveProfile("emergency");
              else if (activeProfile === "emergency") setActiveProfile("fastest");
            }}
          >
            Emergency
          </CyberButton>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <label className="space-y-2 text-sm">
            <span className="text-xs uppercase tracking-[0.25em] text-secondary/80">Origin</span>
            <select
              className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-foreground outline-none transition focus:border-primary"
              value={startId ?? ""}
              onChange={(event) => setStartId(Number(event.target.value))}
            >
              <option value="" disabled>Select origin</option>
              {locations.map((location) => (
                <option key={`origin-${location.id}`} value={location.id}>
                  {location.name}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-2 text-sm">
            <span className="text-xs uppercase tracking-[0.25em] text-accent/80">Destination</span>
            <select
              className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-foreground outline-none transition focus:border-accent"
              value={endId ?? ""}
              onChange={(event) => setEndId(Number(event.target.value))}
            >
              <option value="" disabled>Select destination</option>
              {locations.map((location) => (
                <option key={`destination-${location.id}`} value={location.id}>
                  {location.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid gap-3 md:grid-cols-[1fr_1.25fr]">
          <div className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs uppercase tracking-[0.25em] text-primary/70">Accessibility</p>
            <div className="grid gap-2">
              {(["standard", "wheelchair", "visual"] as AssistanceMode[]).map((mode) => (
                <button
                  key={mode}
                  className={`rounded-xl border px-3 py-2 text-left text-sm transition ${
                    assistanceMode === mode
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-white/10 bg-black/20 text-foreground/80 hover:border-primary/40"
                  }`}
                  onClick={() => setAssistanceMode(mode)}
                >
                  {mode === "standard" ? "Standard routing" : mode === "wheelchair" ? "Wheelchair friendly" : "Visually guided"}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-primary/70">
              <ThermometerSun className="h-4 w-4" />
              Weather Bias
            </div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-4xl font-bold text-foreground">{temperature}°C</p>
                <p className="text-sm text-muted-foreground">Shaded routing gets stronger as heat rises.</p>
              </div>
            </div>
            <input
              type="range"
              min={22}
              max={42}
              value={temperature}
              onChange={(event) => setTemperature(Number(event.target.value))}
              className="w-full accent-primary"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { label: "Heatmap", value: showHeatmap, setter: setShowHeatmap },
            { label: "Sensors", value: showSensors, setter: setShowSensors },
            { label: "Canteens", value: showCanteens, setter: setShowCanteens },
            { label: "Emergency Layer", value: showEmergency, setter: setShowEmergency },
          ].map((toggle) => (
            <button
              key={toggle.label}
              className={`rounded-full border px-3 py-1.5 text-xs uppercase tracking-[0.25em] transition ${
                toggle.value
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-white/10 bg-white/5 text-muted-foreground"
              }`}
              onClick={() => toggle.setter(!toggle.value)}
            >
              {toggle.label}
            </button>
          ))}
        </div>
      </GlassCard>

      <GlassCard className="!p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-primary/70">Route Options</p>
            <h3 className="mt-2 text-lg">Multi-objective Suggestions</h3>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {routeOptions.map((route) => (
            <button
              key={route.profile}
              className={`w-full rounded-2xl border p-4 text-left transition ${
                activeProfile === route.profile
                  ? "border-primary bg-primary/10 shadow-[0_0_24px_rgba(0,240,255,0.12)]"
                  : "border-white/10 bg-black/20 hover:border-primary/30"
              }`}
              onClick={() => setActiveProfile(route.profile)}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    {profileIcons[route.profile]}
                    <p className="font-display text-sm uppercase tracking-[0.25em] text-foreground">
                      {route.profile.replace("_", " ")}
                    </p>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{route.summary}</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold text-foreground">{route.durationMinutes.toFixed(1)} min</p>
                  <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{Math.round(route.distanceMeters)} m</p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                <div className="rounded-xl bg-white/5 px-3 py-2">Crowd {Math.round(route.crowdScore * 100)}%</div>
                <div className="rounded-xl bg-white/5 px-3 py-2">Shade {Math.round(route.shadedScore * 100)}%</div>
                <div className="rounded-xl bg-white/5 px-3 py-2">{route.accessible ? "Accessible" : "Mixed access"}</div>
              </div>
            </button>
          ))}
          {routeOptions.length === 0 && (
            <div className="rounded-2xl border border-dashed border-white/10 bg-black/20 p-5 text-sm text-muted-foreground">
              Pick an origin and destination to generate intelligent route options.
            </div>
          )}
        </div>
      </GlassCard>
    </div>
  );
}
