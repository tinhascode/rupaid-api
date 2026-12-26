import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../../config/env.schema.js';
import { fetchJson } from './http.js';

export interface CoinGeckoMarket {
  id: string;
  symbol: string;
  name: string;
  image: string | null;
  current_price: number | null;
  market_cap: number | null;
  market_cap_rank: number | null;
  total_volume: number | null;
  high_24h?: number | null;
  low_24h?: number | null;
  price_change_24h?: number | null;
  price_change_percentage_24h: number | null;
  ath?: number | null;
  atl?: number | null;
  last_updated: string | null;
}

interface CoinGeckoSearchResponse {
  coins: Array<{ id: string }>;
}

export interface CoinGeckoMarketChart {
  prices: Array<[number, number]>;
  market_caps: Array<[number, number]>;
  total_volumes: Array<[number, number]>;
}

@Injectable()
export class CoinGeckoClient {
  private readonly baseUrl = 'https://api.coingecko.com/api/v3';

  constructor(private readonly config: ConfigService<Env, true>) {}

  listMarkets(limit: number): Promise<CoinGeckoMarket[]> {
    const params = new URLSearchParams({
      vs_currency: 'brl',
      order: 'market_cap_desc',
      per_page: String(limit),
      page: '1',
      price_change_percentage: '24h',
    });
    return this.get<CoinGeckoMarket[]>(`/coins/markets?${params}`);
  }

  async searchMarkets(
    search: string,
    limit: number,
  ): Promise<CoinGeckoMarket[]> {
    const params = new URLSearchParams({ query: search });
    const result = await this.get<CoinGeckoSearchResponse>(`/search?${params}`);
    const ids = result.coins.slice(0, limit).map((coin) => coin.id);
    if (ids.length === 0) return [];
    return this.marketsByIds(ids);
  }

  async getMarket(id: string): Promise<CoinGeckoMarket | null> {
    const markets = await this.marketsByIds([id]);
    return markets[0] ?? null;
  }

  async getMarketChart(
    id: string,
    days: number,
    interval?: 'daily',
  ): Promise<CoinGeckoMarketChart> {
    const params = new URLSearchParams({
      vs_currency: 'brl',
      days: String(days),
    });
    if (interval) params.set('interval', interval);
    return this.get<CoinGeckoMarketChart>(
      `/coins/${encodeURIComponent(id)}/market_chart?${params}`,
    );
  }

  private marketsByIds(ids: string[]): Promise<CoinGeckoMarket[]> {
    const params = new URLSearchParams({
      vs_currency: 'brl',
      ids: ids.join(','),
      price_change_percentage: '24h',
    });
    return this.get<CoinGeckoMarket[]>(`/coins/markets?${params}`);
  }

  private get<T>(path: string): Promise<T> {
    return fetchJson<T>(`${this.baseUrl}${path}`, {
      headers: {
        accept: 'application/json',
        'x-cg-demo-api-key': this.config.get('API_KEY_COINGECKO', {
          infer: true,
        }),
      },
    });
  }
}
