import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../../config/env.schema.js';
import type { AssetType } from '../investments.constants.js';
import { ExternalApiError, fetchJson } from './http.js';

export interface BrapiListItem {
  stock: string;
  name: string;
  close: number | null;
  change: number | null;
  volume: number | null;
  market_cap: number | null;
  sector: string | null;
  type: string | null;
  subType: string | null;
  logo: string | null;
}

export interface BrapiListResponse {
  indexes?: Array<{ stock: string; name: string }>;
  stocks: BrapiListItem[];
}

export interface BrapiHistoryPoint {
  date: number;
  open?: number | null;
  high?: number | null;
  low?: number | null;
  close?: number | null;
  volume?: number | null;
  adjustedClose?: number | null;
}

export interface BrapiQuote {
  symbol: string;
  shortName?: string | null;
  longName?: string | null;
  currency?: string | null;
  regularMarketPrice?: number | null;
  regularMarketChange?: number | null;
  regularMarketChangePercent?: number | null;
  regularMarketVolume?: number | null;
  regularMarketDayHigh?: number | null;
  regularMarketDayLow?: number | null;
  regularMarketOpen?: number | null;
  regularMarketPreviousClose?: number | null;
  fiftyTwoWeekHigh?: number | null;
  fiftyTwoWeekLow?: number | null;
  priceEarnings?: number | null;
  earningsPerShare?: number | null;
  marketCap?: number | null;
  logourl?: string | null;
  regularMarketTime?: string | null;
  type?: string | null;
  subType?: string | null;
  historicalDataPrice?: BrapiHistoryPoint[];
  summaryProfile?: BrapiSummaryProfile | null;
  defaultKeyStatistics?: BrapiKeyStatistics | null;
  dividendsData?: BrapiDividendsData | null;
}

export interface BrapiSummaryProfile {
  sector?: string | null;
  industry?: string | null;
  website?: string | null;
  longBusinessSummary?: string | null;
  fullTimeEmployees?: number | null;
}

export interface BrapiKeyStatistics {
  priceToBook?: number | null;
  trailingPE?: number | null;
  dividendYield?: number | null;
  bookValue?: number | null;
  profitMargins?: number | null;
  sharesOutstanding?: number | null;
}

export interface BrapiCashDividend {
  label?: string | null;
  rate?: number | null;
  paymentDate?: string | null;
  lastDatePrior?: string | null;
  approvedOn?: string | null;
}

export interface BrapiDividendsData {
  cashDividends?: BrapiCashDividend[];
}

export interface BrapiQuoteOptions {
  range?: string;
  interval?: string;
  dividends?: boolean;
  modules?: string;
}

interface BrapiQuoteResponse {
  results?: BrapiQuote[];
}

const LIST_FILTERS: Record<AssetType, { type: string; subType?: string }> = {
  stock: { type: 'stock' },
  fii: { type: 'fund', subType: 'fii' },
  etf: { type: 'fund', subType: 'etf' },
  bdr: { type: 'bdr' },
};

@Injectable()
export class BrapiClient {
  private readonly baseUrl = 'https://brapi.dev/api';
  private queue: Promise<void> = Promise.resolve();

  constructor(private readonly config: ConfigService<Env, true>) {}

  listAssets(
    type: AssetType,
    limit: number,
    search?: string,
  ): Promise<BrapiListResponse> {
    const filter = LIST_FILTERS[type];
    const params = new URLSearchParams({
      type: filter.type,
      limit: String(limit),
      page: '1',
      sortBy: 'volume',
      sortOrder: 'desc',
    });
    if (filter.subType) params.set('subType', filter.subType);
    if (search) params.set('search', search);
    return this.get<BrapiListResponse>(`/quote/list?${params}`);
  }

  async getQuote(
    ticker: string,
    options: BrapiQuoteOptions = {},
  ): Promise<BrapiQuote | null> {
    const params = new URLSearchParams();
    if (options.range) params.set('range', options.range);
    if (options.interval) params.set('interval', options.interval);
    if (options.dividends) params.set('dividends', 'true');
    if (options.modules) params.set('modules', options.modules);
    const query = params.size > 0 ? `?${params}` : '';

    try {
      const payload = await this.get<BrapiQuoteResponse>(
        `/quote/${encodeURIComponent(ticker)}${query}`,
      );
      return payload.results?.[0] ?? null;
    } catch (error) {
      if (error instanceof ExternalApiError && error.status === 404) {
        return null;
      }
      throw error;
    }
  }

  private get<T>(path: string): Promise<T> {
    const run = this.queue.then(() =>
      fetchJson<T>(`${this.baseUrl}${path}`, {
        headers: {
          accept: 'application/json',
          authorization: `Bearer ${this.config.get('API_KEY_BRAPIDEV', { infer: true })}`,
        },
      }),
    );
    this.queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }
}
