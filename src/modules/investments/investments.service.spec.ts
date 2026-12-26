import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import { SnapshotCache } from './cache/snapshot-cache.js';
import { BcbClient } from './clients/bcb.client.js';
import { BrapiClient } from './clients/brapi.client.js';
import { CoinGeckoClient } from './clients/coingecko.client.js';
import { CvmClient } from './clients/cvm.client.js';
import { InvestmentsService } from './investments.service.js';

describe('InvestmentsService', () => {
  async function createService(overrides: Record<string, unknown> = {}) {
    const cache = {
      getOrRefresh: vi.fn(
        (_key: string, _ttl: number, loader: () => Promise<unknown>) =>
          loader(),
      ),
      peek: vi.fn().mockResolvedValue([
        {
          cnpj: '12345678000190',
          isin: 'BRMXRFCTF008',
          tickerRoot: 'MXRF',
          name: 'Maxi Renda',
          referenceDate: '2026-11-01',
          equityBrl: 1_500_000,
          bookValuePerShareBrl: 98.4,
          shareholders: 1200,
        },
      ]),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        InvestmentsService,
        { provide: SnapshotCache, useValue: cache },
        {
          provide: CoinGeckoClient,
          useValue: {
            listMarkets: vi.fn().mockResolvedValue([
              {
                id: 'bitcoin',
                symbol: 'btc',
                name: 'Bitcoin',
                image: null,
                current_price: 500_000,
                market_cap: 1,
                market_cap_rank: 1,
                total_volume: 2,
                price_change_percentage_24h: 1.2,
                last_updated: '2026-12-26T12:00:00.000Z',
              },
            ]),
            searchMarkets: vi.fn(),
            getMarket: vi.fn().mockResolvedValue(null),
            getMarketChart: vi.fn().mockResolvedValue({
              prices: [
                [1_735_171_200_000, 490_000],
                [1_735_257_600_000, 500_000],
              ],
              market_caps: [],
              total_volumes: [],
            }),
            ...overrides,
          },
        },
        {
          provide: BrapiClient,
          useValue: {
            listAssets: vi.fn().mockResolvedValue({ stocks: [] }),
            getQuote: vi.fn().mockResolvedValue({
              symbol: 'MXRF11',
              longName: 'Maxi Renda Fundo de Investimento Imobiliario Cotas',
              regularMarketPrice: 10.5,
              regularMarketChangePercent: 0.4,
              historicalDataPrice: [
                {
                  date: 1_735_171_200,
                  open: 10.4,
                  high: 10.6,
                  low: 10.3,
                  close: 10.5,
                  volume: 1000,
                  adjustedClose: 10.5,
                },
              ],
            }),
          },
        },
        {
          provide: BcbClient,
          useValue: {
            getMacroSeries: vi.fn().mockResolvedValue({
              selic: [{ date: '2026-12-01', value: 12.25 }],
              ipcaMonth: [{ date: '2026-11-01', value: 0.3 }],
              ipca12m: [{ date: '2026-11-01', value: 4.1 }],
              usdBrl: [{ date: '2026-12-24', value: 5.4 }],
            }),
          },
        },
        { provide: CvmClient, useValue: { loadLatestFiiSnapshots: vi.fn() } },
      ],
    }).compile();

    return moduleRef.get(InvestmentsService);
  }

  it('lists crypto in the app format and joins CVM data on FII detail', async () => {
    const service = await createService();
    const crypto = await service.listCrypto({ limit: 5 });
    expect(crypto[0]).toMatchObject({
      kind: 'crypto',
      symbol: 'BTC',
      priceBrl: 500_000,
    });

    const fii = await service.getAsset('MXRF11');
    expect(fii.fiiFundamentals).toMatchObject({
      equityBrl: 1_500_000,
      source: 'cvm',
    });
    expect(fii.history?.points[0]).toMatchObject({
      closeBrl: 10.5,
    });

    const history = await service.getAssetHistory('MXRF11', { range: '3mo' });
    expect(history.points).toHaveLength(1);
  });

  it('throws 404 when a crypto id is unknown', async () => {
    const service = await createService();
    await expect(service.getCrypto('missing-coin')).rejects.toThrow(
      NotFoundException,
    );
  });
});
