export const INVESTMENT_KINDS = [
  'crypto',
  'stock',
  'fii',
  'etf',
  'bdr',
] as const;
export type InvestmentKind = (typeof INVESTMENT_KINDS)[number];

export const ASSET_TYPES = ['stock', 'fii', 'etf', 'bdr'] as const;
export type AssetType = (typeof ASSET_TYPES)[number];

export const CACHE_TTL_MS = {
  quote: 5 * 60_000,
  list: 15 * 60_000,
  macro: 6 * 60 * 60_000,
  cvm: 24 * 60 * 60_000,
} as const;

export const CACHE_KEYS = {
  overview: 'investments:overview',
  macro: 'investments:macro',
  cvm: 'investments:cvm:fii',
  cryptoList: (limit: number, search: string) =>
    `investments:crypto:list:${limit}:${search}`,
  cryptoDetail: (id: string) => `investments:crypto:detail:${id}`,
  assetList: (type: AssetType, limit: number, search: string) =>
    `investments:asset:list:${type}:${limit}:${search}`,
  assetDetail: (ticker: string) => `investments:asset:detail:${ticker}`,
  indexQuote: (ticker: string) => `investments:index:${ticker}`,
} as const;
