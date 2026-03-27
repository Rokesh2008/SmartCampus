import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { Location, Path, InsertLocation, InsertPath } from "@shared/schema";

async function getErrorMessage(res: Response, fallback: string) {
  try {
    const err = await res.json();
    return err.message || fallback;
  } catch {
    return fallback;
  }
}

export function useLocations() {
  return useQuery<Location[]>({
    queryKey: [api.locations.list.path],
    queryFn: async () => {
      const res = await fetch(api.locations.list.path);
      if (!res.ok) throw new Error("Failed to fetch locations");
      return api.locations.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateLocation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertLocation) => {
      const res = await fetch(api.locations.create.path, {
        method: api.locations.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error(await getErrorMessage(res, "Failed to create location"));
      return api.locations.create.responses[201].parse(await res.json());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.locations.list.path] }),
  });
}

export function useDeleteLocation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.locations.delete.path, { id });
      const res = await fetch(url, {
        method: api.locations.delete.method,
        credentials: "include",
      });
      if (!res.ok) throw new Error(await getErrorMessage(res, "Failed to delete location"));
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.locations.list.path] }),
  });
}

export function usePaths() {
  return useQuery<Path[]>({
    queryKey: [api.paths.list.path],
    queryFn: async () => {
      const res = await fetch(api.paths.list.path);
      if (!res.ok) throw new Error("Failed to fetch paths");
      return api.paths.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreatePath() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertPath) => {
      const res = await fetch(api.paths.create.path, {
        method: api.paths.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error(await getErrorMessage(res, "Failed to create path"));
      return api.paths.create.responses[201].parse(await res.json());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.paths.list.path] }),
  });
}

export function useDeletePath() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.paths.delete.path, { id });
      const res = await fetch(url, {
        method: api.paths.delete.method,
        credentials: "include",
      });
      if (!res.ok) throw new Error(await getErrorMessage(res, "Failed to delete path"));
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.paths.list.path] }),
  });
}
