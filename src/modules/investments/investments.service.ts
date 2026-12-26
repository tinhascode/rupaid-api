import {
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { SnapshotCache } from './cache/snapshot-cache.js';
import { BcbClient } from './clients/bcb.client.js';
import { BrapiClient } from './clients/brapi.client.js';
import { CoinGeckoClient } from './clients/coingecko.client.js';
import { CvmClient } from './clients/cvm.client.js';
import type { CvmFiiSnapshot } from './cvm/cvm-parser.js';
import { findFiiSnapshot } from './cvm/cvm-parser.js';
import type {
  HistoryQueryDto,
  ListAssetsQueryDto,
  ListInvestmentsQueryDto,
} from './dto/investment-query.dto.js';
import type {
  InvestmentAssetDetailDto,
  InvestmentAssetDto,
  InvestmentHistoryDto,
  InvestmentsMacroDto,
  InvestmentsOverviewDto,
} from './dto/investment-response.dto.js';
import { InvestmentsOverviewDto as OverviewDto } from './dto/investment-response.dto.js';
import {
  CACHE_KEYS,
  CACHE_TTL_MS,
  DEFAULT_HISTORY_RANGE,
} from './investments.constants.js';
import { InvestmentMapper } from './mappers/investment.mapper.js';

@Injectable()
export class InvestmentsService {
  private readonly logger = new Logger(InvestmentsService.name);

  constructor(
    private readonly cache: SnapshotCache,
    private readonly coinGecko: CoinGeckoClient,
    private readonly brapi: BrapiClient,
    private readonly bcb: BcbClient,
    private readonly cvm: CvmClient,
  ) {}

  async getOverview(): Promise<InvestmentsOverviewDto> {
    return this.cache.getOrRefresh(
      CACHE_KEYS.overview,
      CACHE_TTL_MS.list,
      async () => {
        const [macro, crypto, stocks, fiis, ibov, ifix] = await Promise.all([
          this.getMacro(),
          this.listCrypto({ limit: 5 }),
          this.listAssets({ type: 'stock', limit: 5 }),
          this.listAssets({ type: 'fii', limit: 5 }),
          this.getIndexQuote('^BVSP', 'IBOVESPA'),
          this.getIndexQuote('IFIX.SA', 'IFIX'),
        ]);

        const dto = new OverviewDto();
        dto.macro = macro;
        dto.indexes = [ibov, ifix].filter(
          (item): item is InvestmentAssetDto => item !== null,
        );
        dto.crypto = crypto;
        dto.stocks = stocks;
        dto.fiis = fiis;
        return dto;
      },
    );
  }

  async getMacro(): Promise<InvestmentsMacroDto> {
    return this.wrapProvider('macro', () =>
      this.cache.getOrRefresh(CACHE_KEYS.macro, CACHE_TTL_MS.macro, async () =>
        InvestmentMapper.macro(await this.bcb.getMacroSeries()),
      ),
    );
  }

  async listCrypto(
    query: ListInvestmentsQueryDto,
  ): Promise<InvestmentAssetDto[]> {
    const search = query.search ?? '';
    return this.wrapProvider('crypto-list', () =>
      this.cache.getOrRefresh(
        CACHE_KEYS.cryptoList(query.limit, search),
        CACHE_TTL_MS.list,
        async () => {
          const markets = search
            ? await this.coinGecko.searchMarkets(search, query.limit)
            : await this.coinGecko.listMarkets(query.limit);
          return markets.map((coin) => InvestmentMapper.fromCrypto(coin));
        },
      ),
    );
  }

  async getCrypto(id: string): Promise<InvestmentAssetDetailDto> {
    const asset = await this.wrapProvider('crypto-detail', () =>
      this.cache.getOrRefresh(
        CACHE_KEYS.cryptoDetail(id),
        CACHE_TTL_MS.quote,
        async () => {
          const market = await this.coinGecko.getMarket(id);
          if (!market) return null;
          const dto = InvestmentMapper.fromCryptoDetail(market);
          dto.history = await this.loadCryptoHistory(id, market.symbol, {
            range: DEFAULT_HISTORY_RANGE,
          });
          return dto;
        },
      ),
    );

    if (!asset) throw new NotFoundException('Crypto asset not found');
    return asset;
  }

  async listAssets(query: ListAssetsQueryDto): Promise<InvestmentAssetDto[]> {
    const search = query.search ?? '';
    return this.wrapProvider('asset-list', () =>
      this.cache.getOrRefresh(
        CACHE_KEYS.assetList(query.type, query.limit, search),
        CACHE_TTL_MS.list,
        async () => {
          const payload = await this.brapi.listAssets(
            query.type,
            query.limit,
            query.search,
          );
          return payload.stocks.map((item) =>
            InvestmentMapper.fromBrapiListItem(item, query.type),
          );
        },
      ),
    );
  }

  async getAsset(ticker: string): Promise<InvestmentAssetDetailDto> {
    const detail = await this.wrapProvider('asset-detail', () =>
      this.cache.getOrRefresh(
        CACHE_KEYS.assetDetail(ticker),
        CACHE_TTL_MS.quote,
        async () => {
          const quote = await this.brapi.getQuote(ticker, {
            range: DEFAULT_HISTORY_RANGE,
            interval: '1d',
            dividends: true,
            modules: 'summaryProfile,defaultKeyStatistics',
          });
          if (!quote) return null;

          const cvmMatch = await this.findCachedFii(
            ticker,
            quote.longName || quote.shortName || ticker,
          );
          const kind = InvestmentMapper.kindFromQuote(quote, Boolean(cvmMatch));
          const dto = InvestmentMapper.fromBrapiQuote(quote, kind);
          dto.history = InvestmentMapper.historyFromBrapi(
            quote,
            kind,
            DEFAULT_HISTORY_RANGE,
          );
          if (kind === 'fii') {
            dto.fiiFundamentals = cvmMatch
              ? InvestmentMapper.fiiFundamentals(cvmMatch)
              : null;
          }
          return dto;
        },
      ),
    );

    if (!detail) throw new NotFoundException('Asset not found');
    return detail;
  }

  async getCryptoHistory(
    id: string,
    query: HistoryQueryDto,
  ): Promise<InvestmentHistoryDto> {
    const history = await this.wrapProvider('crypto-history', () =>
      this.cache.getOrRefresh(
        CACHE_KEYS.cryptoHistory(id, query.range),
        CACHE_TTL_MS.history,
        async () => {
          const market = await this.coinGecko.getMarket(id);
          if (!market) return null;
          return this.loadCryptoHistory(id, market.symbol, query);
        },
      ),
    );

    if (!history) throw new NotFoundException('Crypto asset not found');
    return history;
  }

  async getAssetHistory(
    ticker: string,
    query: HistoryQueryDto,
  ): Promise<InvestmentHistoryDto> {
    const history = await this.wrapProvider('asset-history', () =>
      this.cache.getOrRefresh(
        CACHE_KEYS.assetHistory(ticker, query.range),
        CACHE_TTL_MS.history,
        async () => {
          const quote = await this.brapi.getQuote(ticker, {
            range: query.range,
            interval: '1d',
          });
          if (!quote) return null;
          const kind = InvestmentMapper.kindFromQuote(quote);
          return InvestmentMapper.historyFromBrapi(quote, kind, query.range);
        },
      ),
    );

    if (!history) throw new NotFoundException('Asset not found');
    return history;
  }

  async refreshHotSnapshots(): Promise<void> {
    const steps = [
      () => this.refreshCvm(),
      () => this.getMacro(),
      () => this.listCrypto({ limit: 20 }),
      () => this.listAssets({ type: 'stock', limit: 20 }),
      () => this.listAssets({ type: 'fii', limit: 20 }),
      () => this.getOverview(),
    ];

    for (const step of steps) {
      try {
        await step();
      } catch (error) {
        this.logger.warn('Investment snapshot warmup step failed', {
          error: error instanceof Error ? error.message : 'unknown',
        });
      }
    }
  }

  async refreshCvm(): Promise<CvmFiiSnapshot[]> {
    return this.cache.getOrRefresh(CACHE_KEYS.cvm, CACHE_TTL_MS.cvm, () =>
      this.cvm.loadLatestFiiSnapshots(),
    );
  }

  private async loadCryptoHistory(
    id: string,
    symbol: string,
    query: HistoryQueryDto,
  ): Promise<InvestmentHistoryDto> {
    const chart = await this.coinGecko.getMarketChart(
      id,
      InvestmentMapper.cryptoHistoryDays(query.range),
      InvestmentMapper.cryptoHistoryInterval(query.range),
    );
    return InvestmentMapper.historyFromCrypto(
      id,
      symbol.toUpperCase(),
      query.range,
      chart,
    );
  }

  private async findCachedFii(ticker: string, name: string) {
    const snapshots = await this.cache.peek<CvmFiiSnapshot[]>(CACHE_KEYS.cvm);
    if (!snapshots) return null;
    return findFiiSnapshot(snapshots, ticker, name);
  }

  private async getIndexQuote(
    ticker: string,
    fallbackName: string,
  ): Promise<InvestmentAssetDto | null> {
    try {
      return await this.cache.getOrRefresh(
        CACHE_KEYS.indexQuote(ticker),
        CACHE_TTL_MS.quote,
        async () => {
          const quote = await this.brapi.getQuote(ticker);
          if (!quote) return null;
          const dto = InvestmentMapper.fromBrapiQuote(quote, 'stock');
          dto.name = quote.longName || quote.shortName || fallbackName;
          return dto;
        },
      );
    } catch (error) {
      this.logger.warn('Index quote unavailable', {
        ticker,
        error: error instanceof Error ? error.message : 'unknown',
      });
      return null;
    }
  }

  private async wrapProvider<T>(
    label: string,
    loader: () => Promise<T>,
  ): Promise<T> {
    try {
      return await loader();
    } catch (error) {
      this.logger.error('Investment provider failed', {
        label,
        error: error instanceof Error ? error.message : 'unknown',
      });
      throw new ServiceUnavailableException(
        'Investment data source unavailable',
      );
    }
  }
}
