import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import { SnapshotCache } from './snapshot-cache.js';

describe('SnapshotCache', () => {
  async function createCache(store = new Map<string, unknown>()) {
    const moduleRef = await Test.createTestingModule({
      providers: [
        SnapshotCache,
        {
          provide: CACHE_MANAGER,
          useValue: {
            get: vi.fn(async (key: string) => store.get(key)),
            set: vi.fn(async (key: string, value: unknown) => {
              store.set(key, value);
            }),
          },
        },
      ],
    }).compile();

    return { cache: moduleRef.get(SnapshotCache), store };
  }

  it('returns a fresh snapshot without calling the loader again', async () => {
    const { cache } = await createCache();
    const loader = vi.fn().mockResolvedValue({ price: 10 });

    await cache.getOrRefresh('quote', 60_000, loader);
    const second = await cache.getOrRefresh('quote', 60_000, loader);

    expect(second).toEqual({ price: 10 });
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('coalesces concurrent refreshes into a single loader call', async () => {
    const { cache } = await createCache();
    let resolveLoader: ((value: string) => void) | undefined;
    const loader = vi.fn(
      () =>
        new Promise<string>((resolve) => {
          resolveLoader = resolve;
        }),
    );

    const first = cache.getOrRefresh('list', 60_000, loader);
    const second = cache.getOrRefresh('list', 60_000, loader);
    await vi.waitFor(() => {
      expect(loader).toHaveBeenCalledTimes(1);
    });
    resolveLoader?.('ok');

    await expect(Promise.all([first, second])).resolves.toEqual(['ok', 'ok']);
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('returns the stale snapshot when the loader fails', async () => {
    const { cache, store } = await createCache();
    store.set('macro', { value: { selic: 12 }, expiresAt: Date.now() - 1 });

    const value = await cache.getOrRefresh('macro', 60_000, async () => {
      throw new Error('bcb down');
    });

    expect(value).toEqual({ selic: 12 });
  });
});
