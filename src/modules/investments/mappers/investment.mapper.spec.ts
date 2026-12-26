import { describe, expect, it } from 'vitest';
import { InvestmentMapper } from './investment.mapper.js';

describe('InvestmentMapper', () => {
  it('formats crypto and brapi quotes for the app', () => {
    expect(
      InvestmentMapper.fromCrypto({
        id: 'bitcoin',
        symbol: 'btc',
        name: 'Bitcoin',
        image: 'https://example.com/btc.png',
        current_price: 500_000,
        market_cap: 10,
        market_cap_rank: 1,
        total_volume: 20,
        price_change_percentage_24h: 1.5,
        last_updated: '2026-12-26T12:00:00.000Z',
      }),
    ).toMatchObject({
      kind: 'crypto',
      symbol: 'BTC',
      priceBrl: 500_000,
      changePercent: 1.5,
      currency: 'BRL',
      source: 'coingecko',
    });

    expect(
      InvestmentMapper.fromBrapiListItem(
        {
          stock: 'PETR4',
          name: 'PETR4',
          close: 36.65,
          change: -0.95,
          volume: 100,
          market_cap: 200,
          sector: 'Energy',
          type: 'stock',
          subType: 'stock',
          logo: null,
        },
        'stock',
      ),
    ).toMatchObject({
      kind: 'stock',
      symbol: 'PETR4',
      priceBrl: 36.65,
      source: 'brapi',
    });
  });

  it('classifies B3 quotes when brapi omits type and subType', () => {
    expect(
      InvestmentMapper.kindFromQuote({
        symbol: 'MXRF11',
        longName: 'Maxi Renda Fundo de Investimento Imobiliario Cotas',
      }),
    ).toBe('fii');
    expect(
      InvestmentMapper.kindFromQuote({
        symbol: 'BOVA11',
        longName: 'iShares Ibovespa Fundo de Indice',
      }),
    ).toBe('etf');
    expect(
      InvestmentMapper.kindFromQuote({
        symbol: 'NVDC34',
        longName: 'NVDC34',
      }),
    ).toBe('bdr');
    expect(InvestmentMapper.kindFromQuote({ symbol: 'MXRF11' }, true)).toBe(
      'fii',
    );
  });

  it('maps brapi history into chronological chart points', () => {
    const history = InvestmentMapper.historyFromBrapi(
      {
        symbol: 'PETR4',
        historicalDataPrice: [
          {
            date: 1_735_257_600,
            open: 41.2,
            high: 41.5,
            low: 40.9,
            close: 41.1,
            volume: 10,
            adjustedClose: 40.8,
          },
          {
            date: 1_735_171_200,
            open: 40.5,
            high: 41.0,
            low: 40.2,
            close: 40.7,
            volume: 8,
            adjustedClose: 40.4,
          },
        ],
      },
      'stock',
      '3mo',
    );

    expect(history.points.map((point) => point.closeBrl)).toEqual([40.7, 41.1]);
    expect(history.points[0]?.adjustedCloseBrl).toBe(40.4);
  });
});
