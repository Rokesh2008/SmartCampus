import React from "react";

// This guard prevents a map-only crash from taking down the full dashboard.
// It is especially useful while evolving WebGL map integrations during development.

interface MapRuntimeGuardProps {
  children: React.ReactNode;
}

interface MapRuntimeGuardState {
  hasError: boolean;
}

export class MapRuntimeGuard extends React.Component<MapRuntimeGuardProps, MapRuntimeGuardState> {
  state: MapRuntimeGuardState = {
    hasError: false,
  };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error("[MapRuntimeGuard] Map rendering failed:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full min-h-[62vh] items-center justify-center rounded-[28px] border border-destructive/20 bg-black/40 p-8 text-center">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-destructive/80">Map Unavailable</p>
            <h3 className="mt-3 text-xl">The campus map failed to render</h3>
            <p className="mt-3 text-sm text-muted-foreground">
              The rest of the smart-campus dashboard is still running. Refresh once after the dev cache reset completes.
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
