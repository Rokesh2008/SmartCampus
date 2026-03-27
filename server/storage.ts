import { db } from "./db";
import {
  users, locations, paths,
  type User, type InsertUser,
  type Location, type InsertLocation, type UpdateLocationRequest,
  type Path, type InsertPath, type UpdatePathRequest
} from "@shared/schema";
import { eq } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

const PostgresStore = connectPg(session);

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  getLocations(): Promise<Location[]>;
  getLocation(id: number): Promise<Location | undefined>;
  createLocation(location: InsertLocation): Promise<Location>;
  updateLocation(id: number, updates: UpdateLocationRequest): Promise<Location>;
  deleteLocation(id: number): Promise<void>;

  getPaths(): Promise<Path[]>;
  getPath(id: number): Promise<Path | undefined>;
  createPath(path: InsertPath): Promise<Path>;
  updatePath(id: number, updates: UpdatePathRequest): Promise<Path>;
  deletePath(id: number): Promise<void>;
  
  sessionStore: session.Store;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;

  constructor() {
    this.sessionStore = new PostgresStore({
      pool,
      createTableIfMissing: true,
    });
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getLocations(): Promise<Location[]> {
    return await db.select().from(locations);
  }

  async getLocation(id: number): Promise<Location | undefined> {
    const [loc] = await db.select().from(locations).where(eq(locations.id, id));
    return loc;
  }

  async createLocation(location: InsertLocation): Promise<Location> {
    const [loc] = await db.insert(locations).values(location).returning();
    return loc;
  }

  async updateLocation(id: number, updates: UpdateLocationRequest): Promise<Location> {
    const [loc] = await db.update(locations)
      .set(updates)
      .where(eq(locations.id, id))
      .returning();
    return loc;
  }

  async deleteLocation(id: number): Promise<void> {
    await db.delete(locations).where(eq(locations.id, id));
  }

  async getPaths(): Promise<Path[]> {
    return await db.select().from(paths);
  }

  async getPath(id: number): Promise<Path | undefined> {
    const [p] = await db.select().from(paths).where(eq(paths.id, id));
    return p;
  }

  async createPath(path: InsertPath): Promise<Path> {
    const [p] = await db.insert(paths).values(path).returning();
    return p;
  }

  async updatePath(id: number, updates: UpdatePathRequest): Promise<Path> {
    const [p] = await db.update(paths)
      .set(updates)
      .where(eq(paths.id, id))
      .returning();
    return p;
  }

  async deletePath(id: number): Promise<void> {
    await db.delete(paths).where(eq(paths.id, id));
  }
}

export const storage = new DatabaseStorage();