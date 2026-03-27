import { createClient, type RedisClientType } from "redis";

// This cache service prefers Redis when configured and falls back to in-memory storage.
// The fallback keeps the demo portable while preserving the same async interface.

class SmartCampusCache {
  private client: RedisClientType | null = null;
  private memory = new Map<string, string>();
  private ready = false;

  constructor() {
    const redisUrl = process.env.REDIS_URL;
    if (!redisUrl) return;

    this.client = createClient({ url: redisUrl });
    this.client.on("error", (error) => {
      console.warn("[cache] Redis unavailable, using in-memory cache.", error.message);
      this.ready = false;
    });
  }

  async connect() {
    if (!this.client || this.ready) return;
    try {
      await this.client.connect();
      this.ready = true;
    } catch (error) {
      console.warn("[cache] Failed to connect to Redis, using in-memory cache.", error);
      this.ready = false;
    }
  }

  async getJson<T>(key: string): Promise<T | null> {
    if (this.client && this.ready) {
      const value = await this.client.get(key);
      return value ? (JSON.parse(value) as T) : null;
    }

    const value = this.memory.get(key);
    return value ? (JSON.parse(value) as T) : null;
  }

  async setJson<T>(key: string, value: T) {
    const encoded = JSON.stringify(value);
    if (this.client && this.ready) {
      await this.client.set(key, encoded);
      return;
    }

    this.memory.set(key, encoded);
  }
}

export const smartCampusCache = new SmartCampusCache();
