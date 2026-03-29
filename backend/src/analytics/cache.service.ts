import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

/**
 * Thin wrapper around Redis for query result caching.
 *
 * Design decision: Redis is OPTIONAL. If it's not reachable, every
 * cache call is a no-op and the app falls back to querying Postgres
 * directly. This makes local development simpler and avoids a hard
 * dependency for a demo project.
 *
 * TTL strategy:
 *  - overview (today metrics): 30s  → recent enough to feel real-time
 *  - weekly/monthly aggregates: 5m  → changes slowly, expensive to compute
 *  - top-products: 2m               → middle ground
 *  - recent-activity: 10s           → needs to feel live
 */
@Injectable()
export class CacheService implements OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name);
  private client: Redis | null = null;

  constructor() {
    const host = process.env.REDIS_HOST;
    const port = parseInt(process.env.REDIS_PORT || '6379', 10);

    if (host) {
      this.client = new Redis({ host, port, lazyConnect: true });
      this.client.connect().catch(() => {
        this.logger.warn('Redis not available — caching disabled');
        this.client = null;
      });
    }
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.client) return null;
    try {
      const val = await this.client.get(key);
      return val ? (JSON.parse(val) as T) : null;
    } catch {
      return null;
    }
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    if (!this.client) return;
    try {
      await this.client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    } catch {
      // cache failures are non-fatal
    }
  }

  async del(pattern: string): Promise<void> {
    if (!this.client) return;
    try {
      const keys = await this.client.keys(pattern);
      if (keys.length) await this.client.del(...keys);
    } catch {
      return;
    }
  }

  async onModuleDestroy() {
    await this.client?.quit();
  }
}
