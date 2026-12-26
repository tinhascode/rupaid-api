import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { Cache } from 'cache-manager';

interface Snapshot<T> {
  value: T;
  expiresAt: number;
}

@Injectable()
export class SnapshotCache {
  private readonly logger = new Logger(SnapshotCache.name);
  private readonly inflight = new Map<string, Promise<unknown>>();

  constructor(@Inject(CACHE_MANAGER) private readonly cache: Cache) {}

  async getOrRefresh<T>(
    key: string,
    ttlMs: number,
    loader: () => Promise<T>,
  ): Promise<T> {
    const pending = this.inflight.get(key) as Promise<T> | undefined;
    if (pending) return pending;

    const refresh = this.load(key, ttlMs, loader);
    this.inflight.set(key, refresh);

    try {
      return await refresh;
    } finally {
      this.inflight.delete(key);
    }
  }

  async peek<T>(key: string): Promise<T | undefined> {
    const cached = await this.cache.get<Snapshot<T>>(key);
    return cached?.value;
  }

  private async load<T>(
    key: string,
    ttlMs: number,
    loader: () => Promise<T>,
  ): Promise<T> {
    const cached = await this.cache.get<Snapshot<T>>(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    return this.refresh(key, ttlMs, loader, cached);
  }

  private async refresh<T>(
    key: string,
    ttlMs: number,
    loader: () => Promise<T>,
    cached: Snapshot<T> | undefined,
  ): Promise<T> {
    try {
      const value = await loader();
      await this.cache.set(
        key,
        { value, expiresAt: Date.now() + ttlMs } satisfies Snapshot<T>,
        0,
      );
      return value;
    } catch (error) {
      if (cached) {
        this.logger.warn('Serving stale investment snapshot', {
          key,
          error: error instanceof Error ? error.message : 'unknown',
        });
        return cached.value;
      }
      throw error;
    }
  }
}
