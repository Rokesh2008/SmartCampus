import React, { startTransition, useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { ShieldAlert, LogOut, LogIn, Loader2, Sparkles, Radar } from "lucide-react";
import type { AssistanceMode, RouteProfile } from "@shared/smart-campus";
import { useUser, useLogout } from "@/hooks/use-auth";
import {
  useCampusGuide,
  useRealtimeCampus,
  useSmartCampusBootstrap,
  useSmartRoutes,
} from "@/hooks/use-smart-campus";
import { SmartCampusMap } from "@/map/SmartCampusMap";
import { RouteControlPanel } from "@/components/smart-campus/RouteControlPanel";
import {
  CampusGuidePanel,
  type GuideMessage,
} from "@/components/smart-campus/CampusGuidePanel";
import { MapRuntimeGuard } from "@/components/smart-campus/MapRuntimeGuard";
import { OperationsRail } from "@/components/smart-campus/OperationsRail";
import { ARNavigationOverlay } from "@/components/smart-campus/ARNavigationOverlay";
import { CyberButton } from "@/components/FuturisticUI";
import { useLocations, usePaths } from "@/hooks/use-campus";

// This page composes the full smart-campus experience on top of the existing app.
// It keeps the data model compatible with the old navigation flow while adding richer realtime controls.

export default function Home() {
  const { data: locations, isLoading: locLoading } = useLocations();
  const { data: paths, isLoading: pathsLoading } = usePaths();
  const { data: bootstrap } = useSmartCampusBootstrap();
  const { snapshot, connected } = useRealtimeCampus();
  const guide = useCampusGuide();
  const { data: user } = useUser();
  const { mutate: logout } = useLogout();

  const [startId, setStartId] = useState<number>();
  const [endId, setEndId] = useState<number>();
  const [temperature, setTemperature] = useState(32);
  const [assistanceMode, setAssistanceMode] = useState<AssistanceMode>("standard");
  const [activeProfile, setActiveProfile] = useState<RouteProfile>("fastest");
  const [highlightedIds, setHighlightedIds] = useState<number[]>([]);
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showSensors, setShowSensors] = useState(true);
  const [showCanteens, setShowCanteens] = useState(true);
  const [showEmergency, setShowEmergency] = useState(false);
  const [emergencyMode, setEmergencyMode] = useState(false);
  const [arMode, setArMode] = useState(false);
  const [online, setOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);
  const [messages, setMessages] = useState<GuideMessage[]>([
    {
      id: "guide-welcome",
      role: "guide",
      text: "Smart Campus online. Ask for a destination, route preference, canteen status, or emergency exit.",
    },
  ]);

  useEffect(() => {
    if (!bootstrap?.recommendedStartId || startId !== undefined) return;
    setStartId(bootstrap.recommendedStartId);
  }, [bootstrap?.recommendedStartId, startId]);

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  const routeRequest = useMemo(
    () => (startId && endId ? { startId, endId, assistanceMode, temperatureCelsius: temperature } : null),
    [startId, endId, assistanceMode, temperature],
  );
  const { data: routeOptions = [] } = useSmartRoutes(routeRequest);

  useEffect(() => {
    if (routeOptions.length === 0) return;
    if (!routeOptions.some((route) => route.profile === activeProfile)) {
      setActiveProfile(routeOptions[0].profile);
    }
  }, [routeOptions, activeProfile]);

  const activeRoute = useMemo(
    () => routeOptions.find((route) => route.profile === activeProfile) ?? routeOptions[0] ?? null,
    [routeOptions, activeProfile],
  );

  const canteens = snapshot?.canteens ?? bootstrap?.canteens ?? [];
  const sensors = snapshot?.sensors ?? bootstrap?.sensors ?? [];
  const heatmap = snapshot?.heatmap ?? bootstrap?.heatmap ?? [];
  const alerts = snapshot?.alerts ?? bootstrap?.alerts ?? [];
  const insights = bootstrap?.insights ?? [];
  const emergencyResources = bootstrap?.emergencyResources ?? [];

  const handleLocationSelect = (id: number) => {
    if (startId === undefined) {
      setStartId(id);
      return;
    }
    if (id === startId) return;
    setEndId(id);
    setHighlightedIds([id]);
  };

  const handleGuideSend = async (message: string, speak: (text: string) => void) => {
    const userMessage: GuideMessage = { id: `user-${Date.now()}`, role: "user", text: message };
    setMessages((current) => [...current, userMessage]);

    try {
      const response = await guide.mutateAsync({ message, startId, endId });
      startTransition(() => {
        setMessages((current) => [
          ...current,
          { id: `guide-${Date.now()}`, role: "guide", text: response.answer },
        ]);
        setHighlightedIds(response.highlightedLocationIds);
        if (response.routeIntent?.startId) setStartId(response.routeIntent.startId);
        if (response.routeIntent?.endId) setEndId(response.routeIntent.endId);
        if (response.routeIntent?.profile) {
          setActiveProfile(response.routeIntent.profile);
          setEmergencyMode(response.routeIntent.profile === "emergency");
          setShowEmergency(response.routeIntent.profile === "emergency");
        }
        if (response.routeIntent?.assistanceMode) setAssistanceMode(response.routeIntent.assistanceMode);
      });
      speak(response.speak);
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          id: `guide-error-${Date.now()}`,
          role: "guide",
          text: "I could not process that request right now, but the live route controls are still available.",
        },
      ]);
    }
  };

  if (locLoading || pathsLoading || !locations || !paths) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-background text-primary">
        <Loader2 className="mb-4 h-12 w-12 animate-spin" />
        <h2 className="font-display tracking-widest animate-pulse">Initializing Smart Campus Grid...</h2>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#04070c]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(0,240,255,0.14),transparent_30%),radial-gradient(circle_at_bottom_right,rgba(176,38,255,0.14),transparent_30%)]" />

      <div className="absolute left-6 right-6 top-5 z-[1100] flex flex-wrap items-center justify-between gap-4">
        <div className="rounded-full border border-white/10 bg-black/35 px-5 py-3 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="rounded-full border border-primary/20 bg-primary/10 p-2 text-primary">
              <Radar className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-primary/80">Smart Campus Platform</p>
              <p className="text-sm text-muted-foreground">Realtime routing, guidance, AR, accessibility, IoT, and offline readiness</p>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <CyberButton variant={arMode ? "secondary" : "ghost"} className="!px-4 !py-2 text-xs" onClick={() => setArMode(true)}>
            <Sparkles className="mr-2 inline h-4 w-4" />
            AR Mode
          </CyberButton>
          {user ? (
            <>
              {user.role === "Admin" && (
                <Link href="/admin" className="block">
                  <CyberButton variant="secondary" className="!px-4 !py-2 text-xs">
                    <ShieldAlert className="mr-2 inline h-4 w-4" />
                    Admin
                  </CyberButton>
                </Link>
              )}
              <CyberButton variant="ghost" className="!px-4 !py-2 text-xs border border-muted" onClick={() => logout()}>
                <LogOut className="mr-2 inline h-4 w-4" />
                Logout
              </CyberButton>
            </>
          ) : (
            <Link href="/login" className="block">
              <CyberButton variant="primary" className="!px-4 !py-2 text-xs">
                <LogIn className="mr-2 inline h-4 w-4" />
                Login
              </CyberButton>
            </Link>
          )}
        </div>
      </div>

      <div className="relative z-10 grid min-h-screen gap-5 px-6 pb-6 pt-28 xl:grid-cols-[390px_minmax(0,1fr)_360px]">
        <RouteControlPanel
          locations={locations}
          startId={startId}
          endId={endId}
          setStartId={setStartId}
          setEndId={setEndId}
          assistanceMode={assistanceMode}
          setAssistanceMode={setAssistanceMode}
          temperature={temperature}
          setTemperature={setTemperature}
          activeProfile={activeProfile}
          setActiveProfile={setActiveProfile}
          routeOptions={routeOptions}
          emergencyMode={emergencyMode}
          setEmergencyMode={setEmergencyMode}
          showHeatmap={showHeatmap}
          setShowHeatmap={setShowHeatmap}
          showSensors={showSensors}
          setShowSensors={setShowSensors}
          showCanteens={showCanteens}
          setShowCanteens={setShowCanteens}
          showEmergency={showEmergency}
          setShowEmergency={setShowEmergency}
        />

        <div className="flex min-h-[72vh] flex-col gap-5">
          <div className="grid gap-4 md:grid-cols-[1fr_320px]">
            <div className="rounded-[32px] border border-white/10 bg-black/25 p-3 backdrop-blur-xl">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-3 pt-2">
                <div>
                  <p className="text-xs uppercase tracking-[0.3em] text-primary/75">Mapbox Command View</p>
                  <h2 className="mt-2 text-xl">Live Campus Intelligence Map</h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  {routeOptions.map((route) => (
                    <button
                      key={`chip-${route.profile}`}
                      className={`rounded-full border px-3 py-1.5 text-xs uppercase tracking-[0.25em] transition ${
                        route.profile === activeProfile
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-white/10 bg-white/5 text-muted-foreground"
                      }`}
                      onClick={() => setActiveProfile(route.profile)}
                    >
                      {route.profile.replace("_", " ")}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-[62vh]">
                <MapRuntimeGuard>
                  <SmartCampusMap
                    locations={locations}
                    routeOptions={routeOptions}
                    activeProfile={activeProfile}
                    startId={startId}
                    endId={endId}
                    highlightedIds={highlightedIds}
                    heatmap={heatmap}
                    canteens={canteens}
                    sensors={sensors}
                    emergencyResources={emergencyResources}
                    showHeatmap={showHeatmap}
                    showSensors={showSensors}
                    showCanteens={showCanteens}
                    showEmergency={showEmergency}
                    onLocationSelect={handleLocationSelect}
                  />
                </MapRuntimeGuard>
              </div>
            </div>

            <CampusGuidePanel
              messages={messages}
              busy={guide.isPending}
              onSend={handleGuideSend}
            />
          </div>

          <div className="rounded-[28px] border border-white/10 bg-black/25 p-5 backdrop-blur-xl">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-primary/75">Accessibility Guidance</p>
                <h3 className="mt-2 text-lg">Turn-by-turn travel support</h3>
              </div>
              <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.25em] text-muted-foreground">
                {assistanceMode === "visual" ? "Voice-first" : assistanceMode === "wheelchair" ? "Barrier-aware" : "Standard guidance"}
              </div>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {(activeRoute?.steps ?? []).slice(0, 3).map((step) => (
                <div key={step.order} className="rounded-2xl border border-white/10 bg-black/20 p-4">
                  <p className="text-xs uppercase tracking-[0.25em] text-primary/75">Step {step.order}</p>
                  <p className="mt-2 font-medium text-foreground">{step.title}</p>
                  <p className="mt-2 text-sm text-muted-foreground">{step.instruction}</p>
                </div>
              ))}
              {!activeRoute && (
                <div className="rounded-2xl border border-dashed border-white/10 bg-black/20 p-4 text-sm text-muted-foreground md:col-span-3">
                  Select a route to unlock voice-friendly, wheelchair-aware, or emergency-aware guidance.
                </div>
              )}
            </div>
          </div>
        </div>

        <OperationsRail
          connected={connected}
          online={online}
          assistanceMode={assistanceMode}
          activeRoute={activeRoute}
          canteens={canteens}
          sensors={sensors}
          insights={insights}
          alerts={alerts}
        />
      </div>

      <div className="pointer-events-none absolute inset-0 z-[5] shadow-[inset_0_0_140px_rgba(0,0,0,0.82)]" />

      <ARNavigationOverlay open={arMode} route={activeRoute} onClose={() => setArMode(false)} />
    </div>
  );
}
