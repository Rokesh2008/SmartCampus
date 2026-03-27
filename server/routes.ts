import type { Express, Request, Response, NextFunction } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { setupAuth } from "./auth";
import { db } from "./db";
import { users } from "@shared/schema";
import passport from "passport";
import { crowdEngine } from "./crowd-engine/simulation";
import { realtimeHub } from "./services/realtime-hub";
import { smartCampusService } from "./services/smart-campus";
import { buildCampusSeedLocations, buildCampusSeedPaths } from "./services/demo-campus";

function serializeUser(user: { id: number; username: string; role: string }) {
  return {
    id: user.id,
    username: user.username,
    role: user.role,
  };
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ message: "Unauthorized" });
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.isAuthenticated() && req.user?.role === "Admin") {
    return next();
  }
  res.status(401).json({ message: "Unauthorized or not an admin" });
}

async function seedDatabase(hashPassword: (p: string) => Promise<string>) {
  const adminUsername = process.env.SEED_ADMIN_USERNAME?.trim();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD?.trim();

  if (adminUsername || adminPassword) {
    if (!adminUsername || !adminPassword) {
      console.warn(
        "[seed] Skipping admin bootstrap because both SEED_ADMIN_USERNAME and SEED_ADMIN_PASSWORD are required.",
      );
    } else {
      const existingAdmin = await storage.getUserByUsername(adminUsername);
      if (!existingAdmin) {
        const pw = await hashPassword(adminPassword);
        await db.insert(users).values({
          username: adminUsername,
          password: pw,
          role: "Admin"
        });
      }
    }
  }

  const existingLocs = await storage.getLocations();
  if (existingLocs.length === 0) {
    const l1 = await storage.createLocation({
      name: "Main Gate",
      latitude: 12.91234,
      longitude: 80.21345,
      category: "Entry",
      description: "University Main Entrance"
    });
    const l2 = await storage.createLocation({
      name: "Computer Lab",
      latitude: 12.91300,
      longitude: 80.21400,
      category: "Academic",
      description: "CS Department Labs"
    });
    const l3 = await storage.createLocation({
      name: "Library",
      latitude: 12.91280,
      longitude: 80.21450,
      category: "Academic",
      description: "Central Library Building"
    });

    await storage.createPath({ sourceId: l1.id, targetId: l2.id, distance: 420 });
    await storage.createPath({ sourceId: l2.id, targetId: l3.id, distance: 150 });
    await storage.createPath({ sourceId: l1.id, targetId: l3.id, distance: 500 });
  }

  const campusLocations = await storage.getLocations();
  if (campusLocations.length <= 3) {
    for (const seedLocation of buildCampusSeedLocations(campusLocations)) {
      await storage.createLocation(seedLocation);
    }

    const refreshedLocations = await storage.getLocations();
    const locationByName = new Map(refreshedLocations.map((location) => [location.name, location]));
    const refreshedPaths = await storage.getPaths();
    for (const seedPath of buildCampusSeedPaths(locationByName, refreshedPaths)) {
      await storage.createPath(seedPath);
    }
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  const { hashPassword } = setupAuth(app);
  
  // Seed initial data
  await seedDatabase(hashPassword).catch(console.error);

  let latestLocations = await storage.getLocations();
  await crowdEngine.init(latestLocations);
  crowdEngine.start(async () => {
    latestLocations = await storage.getLocations();
    return latestLocations;
  }, (snapshot) => realtimeHub.broadcast(snapshot));
  realtimeHub.attach(httpServer, () => crowdEngine.getSnapshot(latestLocations));

  // Auth Routes
  app.post(api.auth.register.path, async (req, res, next) => {
    try {
      const input = api.auth.register.input.parse(req.body);
      const existing = await storage.getUserByUsername(input.username);
      if (existing) {
        return res.status(400).json({ message: "Username already exists" });
      }
      
      const hashedPassword = await hashPassword(input.password);
      
      const user = await storage.createUser({
        ...input,
        password: hashedPassword,
      });

      req.login(user, (err) => {
        if (err) return next(err);
        res.status(201).json(serializeUser(user));
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      next(err);
    }
  });

  app.post(api.auth.login.path, (req, res, next) => {
    passport.authenticate("local", (err: any, user: any, info: any) => {
      if (err) return next(err);
      if (!user) return res.status(401).json({ message: info?.message || "Login failed" });
      req.login(user, (err: any) => {
        if (err) return next(err);
        res.status(200).json(serializeUser(user));
      });
    })(req, res, next);
  });

  app.post(api.auth.logout.path, (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.status(200).json({ message: "Logged out" });
    });
  });

  app.get(api.auth.me.path, (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Not logged in" });
    }
    res.status(200).json(serializeUser(req.user));
  });

  // Location Routes
  app.get(api.locations.list.path, async (req, res) => {
    const locations = await storage.getLocations();
    res.status(200).json(locations);
  });

  app.post(api.locations.create.path, requireAdmin, async (req, res) => {
    try {
      const input = api.locations.create.input.parse(req.body);
      const loc = await storage.createLocation(input);
      res.status(201).json(loc);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.put(api.locations.update.path, requireAdmin, async (req, res) => {
    try {
      const input = api.locations.update.input.parse(req.body);
      const loc = await storage.updateLocation(Number(req.params.id), input);
      if (!loc) return res.status(404).json({ message: "Location not found" });
      res.status(200).json(loc);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Internal error" });
    }
  });

  app.delete(api.locations.delete.path, requireAdmin, async (req, res) => {
    await storage.deleteLocation(Number(req.params.id));
    res.status(204).end();
  });

  // Path Routes
  app.get(api.paths.list.path, async (req, res) => {
    const paths = await storage.getPaths();
    res.status(200).json(paths);
  });

  app.post(api.paths.create.path, requireAdmin, async (req, res) => {
    try {
      const input = api.paths.create.input.parse(req.body);
      const p = await storage.createPath(input);
      res.status(201).json(p);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Internal error" });
    }
  });

  app.put(api.paths.update.path, requireAdmin, async (req, res) => {
    try {
      const input = api.paths.update.input.parse(req.body);
      const p = await storage.updatePath(Number(req.params.id), input);
      if (!p) return res.status(404).json({ message: "Path not found" });
      res.status(200).json(p);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Internal error" });
    }
  });

  app.delete(api.paths.delete.path, requireAdmin, async (req, res) => {
    await storage.deletePath(Number(req.params.id));
    res.status(204).end();
  });

  // Smart Campus APIs
  app.get(api.smartCampus.bootstrap.path, async (_req, res) => {
    const locations = await storage.getLocations();
    res.status(200).json(await smartCampusService.getBootstrap(locations));
  });

  app.post(api.smartCampus.routes.path, async (req, res) => {
    try {
      const input = api.smartCampus.routes.input.parse(req.body);
      const locations = await storage.getLocations();
      const paths = await storage.getPaths();
      res.status(200).json(await smartCampusService.getRoutes(locations, paths, input));
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Internal error" });
    }
  });

  app.post(api.smartCampus.guide.path, async (req, res) => {
    try {
      const input = api.smartCampus.guide.input.parse(req.body);
      const locations = await storage.getLocations();
      res.status(200).json(smartCampusService.answerGuide(input, locations));
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Internal error" });
    }
  });

  app.get(api.smartCampus.realtime.path, async (_req, res) => {
    const locations = await storage.getLocations();
    res.status(200).json(smartCampusService.getRealtime(locations));
  });

  return httpServer;
}
