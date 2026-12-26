import type { BcbPoint } from '../clients/bcb.client.js';
import type {
  BrapiHistoryPoint,
  BrapiListItem,
  BrapiQuote,
} from '../clients/brapi.client.js';
import type {
  CoinGeckoMarket,
  CoinGeckoMarketChart,
} from '../clients/coingecko.client.js';
import type { CvmFiiSnapshot } from '../cvm/cvm-parser.js';
import {
  FiiFundamentalsDto,
  InvestmentAssetDetailDto,
  InvestmentAssetDto,
  InvestmentDividendDto,
  InvestmentHistoryDto,
  InvestmentHistoryPointDto,
  InvestmentProfileDto,
  InvestmentStatsDto,
  InvestmentsMacroDto,
  MacroSeriesDto,
} from '../dto/investment-response.dto.js';
import type {
  AssetType,
  HistoryRange,
  InvestmentKind,
} from '../investments.constants.js';

const CRYPTO_HISTORY_DAYS: Record<HistoryRange, number> = {
  '1d': 1,
  '5d': 5,
  '1mo': 30,
  '3mo': 90,
  '6mo': 180,
  '1y': 365,
};

export class InvestmentMapper {
  static fromCrypto(coin: CoinGeckoMarket): InvestmentAssetDto {
    const dto = new InvestmentAssetDto();
    dto.kind = 'crypto';
    dto.id = coin.id;
    dto.symbol = coin.symbol.toUpperCase();
    dto.name = coin.name;
    dto.priceBrl = coin.current_price;
    dto.changePercent = coin.price_change_percentage_24h;
    dto.currency = 'BRL';
    dto.source = 'coingecko';
    dto.asOf = coin.last_updated ?? new Date().toISOString();
    dto.imageUrl = coin.image;
    dto.marketCapBrl = coin.market_cap;
    dto.volume = coin.total_volume;
    return dto;
  }

  static fromCryptoDetail(coin: CoinGeckoMarket): InvestmentAssetDetailDto {
    const dto = Object.assign(
      new InvestmentAssetDetailDto(),
      InvestmentMapper.fromCrypto(coin),
    );
    dto.highBrl = coin.high_24h ?? null;
    dto.lowBrl = coin.low_24h ?? null;
    dto.changeBrl = coin.price_change_24h ?? null;
    dto.fiftyTwoWeekHighBrl = coin.ath ?? null;
    dto.fiftyTwoWeekLowBrl = coin.atl ?? null;
    return dto;
  }

  static fromBrapiListItem(
    item: BrapiListItem,
    kind: AssetType,
  ): InvestmentAssetDto {
    const dto = new InvestmentAssetDto();
    dto.kind = kind;
    dto.symbol = item.stock;
    dto.name = item.name;
    dto.priceBrl = item.close;
    dto.changePercent = item.change;
    dto.currency = 'BRL';
    dto.source = 'brapi';
    dto.asOf = new Date().toISOString();
    dto.imageUrl = item.logo;
    dto.marketCapBrl = item.market_cap;
    dto.volume = item.volume;
    return dto;
  }

  static fromBrapiQuote(
    quote: BrapiQuote,
    kind: InvestmentKind,
  ): InvestmentAssetDetailDto {
    const dto = new InvestmentAssetDetailDto();
    dto.kind = kind;
    dto.symbol = quote.symbol;
    dto.name = quote.longName || quote.shortName || quote.symbol;
    dto.priceBrl = quote.regularMarketPrice ?? null;
    dto.changePercent = quote.regularMarketChangePercent ?? null;
    dto.currency = 'BRL';
    dto.source = 'brapi';
    dto.asOf = quote.regularMarketTime ?? new Date().toISOString();
    dto.imageUrl = quote.logourl ?? null;
    dto.marketCapBrl = quote.marketCap ?? null;
    dto.volume = quote.regularMarketVolume ?? null;
    dto.openBrl = quote.regularMarketOpen ?? null;
    dto.highBrl = quote.regularMarketDayHigh ?? null;
    dto.lowBrl = quote.regularMarketDayLow ?? null;
    dto.previousCloseBrl = quote.regularMarketPreviousClose ?? null;
    dto.changeBrl = quote.regularMarketChange ?? null;
    dto.fiftyTwoWeekHighBrl = quote.fiftyTwoWeekHigh ?? null;
    dto.fiftyTwoWeekLowBrl = quote.fiftyTwoWeekLow ?? null;
    dto.priceEarnings = quote.priceEarnings ?? null;
    dto.earningsPerShareBrl = quote.earningsPerShare ?? null;
    dto.profile = InvestmentMapper.profile(quote);
    dto.stats = InvestmentMapper.stats(quote);
    dto.dividends = InvestmentMapper.dividends(quote);
    return dto;
  }

  static historyFromBrapi(
    quote: BrapiQuote,
    kind: InvestmentKind,
    range: HistoryRange,
  ): InvestmentHistoryDto {
    const dto = new InvestmentHistoryDto();
    dto.kind = kind;
    dto.symbol = quote.symbol;
    dto.currency = 'BRL';
    dto.source = 'brapi';
    dto.range = range;
    dto.interval = '1d';
    dto.points = [...(quote.historicalDataPrice ?? [])]
      .sort((left, right) => left.date - right.date)
      .map((point) => InvestmentMapper.brapiHistoryPoint(point))
      .filter((point) => point.closeBrl != null);
    return dto;
  }

  static historyFromCrypto(
    id: string,
    symbol: string,
    range: HistoryRange,
    chart: CoinGeckoMarketChart,
  ): InvestmentHistoryDto {
    const volumes = new Map(chart.total_volumes);
    const dto = new InvestmentHistoryDto();
    dto.kind = 'crypto';
    dto.symbol = symbol;
    dto.currency = 'BRL';
    dto.source = 'coingecko';
    dto.range = range;
    dto.interval = range === '1d' ? '5m' : range === '5d' ? '1h' : '1d';
    dto.points = chart.prices
      .map(([timestamp, price]) => {
        const point = new InvestmentHistoryPointDto();
        const at = new Date(timestamp);
        point.at = at.toISOString();
        point.date = point.at.slice(0, 10);
        point.openBrl = null;
        point.highBrl = null;
        point.lowBrl = null;
        point.closeBrl = price;
        point.adjustedCloseBrl = price;
        point.volume = volumes.get(timestamp) ?? null;
        return point;
      })
      .filter((point) => point.closeBrl != null);
    if (!dto.symbol) dto.symbol = id.toUpperCase();
    return dto;
  }

  static cryptoHistoryDays(range: HistoryRange): number {
    return CRYPTO_HISTORY_DAYS[range];
  }

  static cryptoHistoryInterval(range: HistoryRange): 'daily' | undefined {
    return range === '1d' || range === '5d' ? undefined : 'daily';
  }

  static fiiFundamentals(snapshot: CvmFiiSnapshot): FiiFundamentalsDto {
    const dto = new FiiFundamentalsDto();
    dto.referenceDate = snapshot.referenceDate;
    dto.equityBrl = snapshot.equityBrl;
    dto.bookValuePerShareBrl = snapshot.bookValuePerShareBrl;
    dto.shareholders = snapshot.shareholders;
    dto.source = 'cvm';
    return dto;
  }

  static macroSeries(points: BcbPoint[]): MacroSeriesDto {
    const dto = new MacroSeriesDto();
    dto.series = points;
    dto.latest = points.at(-1) ?? null;
    return dto;
  }

  static macro(input: {
    selic: BcbPoint[];
    ipcaMonth: BcbPoint[];
    ipca12m: BcbPoint[];
    usdBrl: BcbPoint[];
  }): InvestmentsMacroDto {
    const dto = new InvestmentsMacroDto();
    dto.selic = InvestmentMapper.macroSeries(input.selic);
    dto.ipcaMonth = InvestmentMapper.macroSeries(input.ipcaMonth);
    dto.ipca12m = InvestmentMapper.macroSeries(input.ipca12m);
    dto.usdBrl = InvestmentMapper.macroSeries(input.usdBrl);
    return dto;
  }

  static kindFromQuote(
    quote: BrapiQuote,
    listedAsFii = false,
  ): InvestmentKind {
    const subType = (quote.subType ?? '').toLowerCase();
    const type = (quote.type ?? '').toLowerCase();
    if (listedAsFii || subType === 'fii') return 'fii';
    if (subType === 'etf') return 'etf';
    if (subType === 'bdr' || type === 'bdr') return 'bdr';
    if (type === 'fund' && quote.symbol.endsWith('11')) return 'fii';

    const name = normalizeAssetName(
      `${quote.longName ?? ''} ${quote.shortName ?? ''}`,
    );
    if (
      name.includes('fundo de investimento imobili') ||
      /\bfii\b/.test(name)
    ) {
      return 'fii';
    }
    if (name.includes('fundo de indice') || name.includes('classe de indice')) {
      return 'etf';
    }
    if (/^[A-Z]{4}3[2-9]$/.test(quote.symbol)) return 'bdr';
    return 'stock';
  }

  private static profile(quote: BrapiQuote): InvestmentProfileDto | null {
    const profile = quote.summaryProfile;
    if (!profile) return null;
    const dto = new InvestmentProfileDto();
    dto.sector = profile.sector ?? null;
    dto.industry = profile.industry ?? null;
    dto.website = profile.website ?? null;
    dto.summary = profile.longBusinessSummary ?? null;
    dto.employees = profile.fullTimeEmployees ?? null;
    return dto;
  }

  private static stats(quote: BrapiQuote): InvestmentStatsDto | null {
    const stats = quote.defaultKeyStatistics;
    if (!stats && quote.priceEarnings == null) return null;
    const dto = new InvestmentStatsDto();
    dto.priceToBook = stats?.priceToBook ?? null;
    dto.trailingPe = stats?.trailingPE ?? quote.priceEarnings ?? null;
    dto.dividendYield = stats?.dividendYield ?? null;
    dto.bookValueBrl = stats?.bookValue ?? null;
    dto.profitMargin = stats?.profitMargins ?? null;
    return dto;
  }

  private static dividends(quote: BrapiQuote): InvestmentDividendDto[] {
    return (quote.dividendsData?.cashDividends ?? [])
      .slice(0, 12)
      .map((item) => {
        const dto = new InvestmentDividendDto();
        dto.label = item.label || 'PROVENTO';
        dto.rateBrl = item.rate ?? null;
        dto.exDate = isoDate(item.lastDatePrior);
        dto.paymentDate = isoDate(item.paymentDate);
        return dto;
      });
  }

  private static brapiHistoryPoint(
    point: BrapiHistoryPoint,
  ): InvestmentHistoryPointDto {
    const dto = new InvestmentHistoryPointDto();
    const at = new Date(point.date * 1000);
    dto.at = at.toISOString();
    dto.date = dto.at.slice(0, 10);
    dto.openBrl = point.open ?? null;
    dto.highBrl = point.high ?? null;
    dto.lowBrl = point.low ?? null;
    dto.closeBrl = point.close ?? point.adjustedClose ?? null;
    dto.adjustedCloseBrl = point.adjustedClose ?? point.close ?? null;
    dto.volume = point.volume ?? null;
    return dto;
  }
}

function isoDate(value: string | null | undefined): string | null {
  return value ? value.slice(0, 10) : null;
}

function normalizeAssetName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();
}
