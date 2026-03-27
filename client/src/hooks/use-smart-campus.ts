import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";
import type {
  GuideRequest,
  GuideResponse,
  RealtimeSnapshot,
  SmartCampusBootstrap,
  SmartRouteRequest,
  RouteOption,
} from "@shared/smart-campus";

// These hooks centralize smart-campus data fetching, websocket syncing, and offline fallbacks.
// Keeping the persistence logic here prevents the UI layer from being cluttered with transport details.

const bootstrapCacheKey = "smart-campus:bootstrap";
const realtimeCacheKey = "smart-campus:realtime";
const routeCachePrefix = "smart-campus:route:";

function readCache<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeCache<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage writes are best effort so the app can keep functioning in restricted browsers.
  }
}

export function useSmartCampusBootstrap() {
  return useQuery<SmartCampusBootstrap>({
    queryKey: [api.smartCampus.bootstrap.path],
    queryFn: async () => {
      try {
        const res = await fetch(api.smartCampus.bootstrap.path);
        if (!res.ok) throw new Error("Failed to fetch smart-campus bootstrap");
        const parsed = api.smartCampus.bootstrap.responses[200].parse(await res.json());
        writeCache(bootstrapCacheKey, parsed);
        return parsed;
      } catch (error) {
        const cached = readCache<SmartCampusBootstrap>(bootstrapCacheKey);
        if (cached) return cached;
        throw error;
      }
    },
  });
}

export function useSmartRoutes(request: SmartRouteRequest | null) {
  return useQuery<RouteOption[]>({
    queryKey: [api.smartCampus.routes.path, request],
    enabled: Boolean(request),
    queryFn: async () => {
      const cacheKey = `${routeCachePrefix}${JSON.stringify(request)}`;
      try {
        const res = await fetch(api.smartCampus.routes.path, {
          method: api.smartCampus.routes.method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(request),
        });
        if (!res.ok) throw new Error("Failed to compute smart routes");
        const parsed = api.smartCampus.routes.responses[200].parse(await res.json());
        writeCache(cacheKey, parsed);
        return parsed;
      } catch (error) {
        const cached = readCache<RouteOption[]>(cacheKey);
        if (cached) return cached;
        throw error;
      }
    },
  });
}

export function useCampusGuide() {
  return useMutation<GuideResponse, Error, GuideRequest>({
    mutationFn: async (payload) => {
      const res = await fetch(api.smartCampus.guide.path, {
        method: api.smartCampus.guide.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Guide request failed");
      return api.smartCampus.guide.responses[200].parse(await res.json());
    },
  });
}

export function useRealtimeCampus() {
  const cached = useMemo(() => readCache<RealtimeSnapshot>(realtimeCacheKey), []);
  const [snapshot, setSnapshot] = useState<RealtimeSnapshot | null>(cached);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(api.smartCampus.realtime.path)
      .then((res) => res.json())
      .then((data) => api.smartCampus.realtime.responses[200].parse(data))
      .then((parsed) => {
        if (cancelled) return;
        setSnapshot(parsed);
        writeCache(realtimeCacheKey, parsed);
      })
      .catch(() => {
        // Cached realtime state is good enough when the user is offline.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const socketUrl = `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}/ws`;
    const socket = new WebSocket(socketUrl);

    socket.onopen = () => setConnected(true);
    socket.onclose = () => setConnected(false);
    socket.onerror = () => setConnected(false);
    socket.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data) as { type?: string; payload?: unknown };
        if (payload.type !== "snapshot" || !payload.payload) return;
        const parsed = api.smartCampus.realtime.responses[200].parse(payload.payload);
        setSnapshot(parsed);
        writeCache(realtimeCacheKey, parsed);
      } catch {
        // Ignore malformed websocket packets so one bad message does not break the stream.
      }
    };

    return () => socket.close();
  }, []);

  return { snapshot, connected };
}
