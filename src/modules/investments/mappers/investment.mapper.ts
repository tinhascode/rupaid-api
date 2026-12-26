import type { BcbPoint } from '../clients/bcb.client.js';
import type { BrapiListItem, BrapiQuote } from '../clients/brapi.client.js';
import type { CoinGeckoMarket } from '../clients/coingecko.client.js';
import type { CvmFiiSnapshot } from '../cvm/cvm-parser.js';
import {
  FiiFundamentalsDto,
  InvestmentAssetDetailDto,
  InvestmentAssetDto,
  InvestmentsMacroDto,
  MacroSeriesDto,
} from '../dto/investment-response.dto.js';
import type { AssetType, InvestmentKind } from '../investments.constants.js';

export class InvestmentMapper {
  static fromCrypto(coin: CoinGeckoMarket): InvestmentAssetDto {
    const dto = new InvestmentAssetDto();
    dto.kind = 'crypto';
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
    return dto;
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
}

function normalizeAssetName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();
}
