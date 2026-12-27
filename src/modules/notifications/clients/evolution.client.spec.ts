import { ConfigService } from '@nestjs/config';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EvolutionApiError, EvolutionClient } from './evolution.client.js';

describe('EvolutionClient', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function client() {
    return new EvolutionClient({
      get: (key: string) => {
        if (key === 'EVOLUTION_API_BASE_URL') return 'http://localhost:8081';
        if (key === 'EVOLUTION_API_KEY') return 'test-key';
        if (key === 'EVOLUTION_INSTANCE') return 'essarota';
        return undefined;
      },
    } as ConfigService);
  }

  it('sends text to the configured instance', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);

    await client().sendText('5511987654321', 'resumo');

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0][0]).toBe(
      'http://localhost:8081/message/sendText/essarota',
    );
  });

  it('maps network failures to EvolutionApiError', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new TypeError('fetch failed')),
    );

    await expect(client().sendText('5511987654321', 'resumo')).rejects.toBeInstanceOf(
      EvolutionApiError,
    );
  });
});
