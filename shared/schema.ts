import { pgTable, text, serial, integer, doublePrecision } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("User"), // "User" or "Admin"
});

export const locations = pgTable("locations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  latitude: doublePrecision("latitude").notNull(),
  longitude: doublePrecision("longitude").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull(),
});

export const paths = pgTable("paths", {
  id: serial("id").primaryKey(),
  sourceId: integer("source_id").notNull(),
  targetId: integer("target_id").notNull(),
  distance: doublePrecision("distance").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertLocationSchema = createInsertSchema(locations).omit({ id: true });
export const insertPathSchema = createInsertSchema(paths).omit({ id: true });

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export const safeUserSchema = z.object({
  id: z.number(),
  username: z.string(),
  role: z.string(),
});
export type SafeUser = z.infer<typeof safeUserSchema>;

export type InsertLocation = z.infer<typeof insertLocationSchema>;
export type Location = typeof locations.$inferSelect;

export type InsertPath = z.infer<typeof insertPathSchema>;
export type Path = typeof paths.$inferSelect;

// Request types
export type CreateLocationRequest = InsertLocation;
export type UpdateLocationRequest = Partial<InsertLocation>;

export type CreatePathRequest = InsertPath;
export type UpdatePathRequest = Partial<InsertPath>;
