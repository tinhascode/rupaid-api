import { Controller, Get, Logger, Param, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  cryptoIdParamSchema,
  type HistoryQueryDto,
  historyQuerySchema,
  type ListAssetsQueryDto,
  listAssetsQuerySchema,
  type ListInvestmentsQueryDto,
  listInvestmentsQuerySchema,
  tickerParamSchema,
} from './dto/investment-query.dto.js';
import {
  InvestmentAssetDetailDto,
  InvestmentAssetDto,
  InvestmentHistoryDto,
  InvestmentsMacroDto,
  InvestmentsOverviewDto,
} from './dto/investment-response.dto.js';
import { InvestmentsService } from './investments.service.js';

@ApiTags('investments')
@ApiBearerAuth()
@Controller('investments')
export class InvestmentsController {
  private readonly logger = new Logger(InvestmentsController.name);

  constructor(private readonly investmentsService: InvestmentsService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Visao geral da aba de investimentos' })
  @ApiOkResponse({ type: InvestmentsOverviewDto })
  getOverview(): Promise<InvestmentsOverviewDto> {
    this.logger.debug('Handling GET /investments/overview');
    return this.investmentsService.getOverview();
  }

  @Get('macro')
  @ApiOperation({ summary: 'Selic, IPCA e dolar PTAX' })
  @ApiOkResponse({ type: InvestmentsMacroDto })
  getMacro(): Promise<InvestmentsMacroDto> {
    this.logger.debug('Handling GET /investments/macro');
    return this.investmentsService.getMacro();
  }

  @Get('crypto')
  @ApiOperation({ summary: 'Top criptos ou busca em BRL' })
  @ApiOkResponse({ type: InvestmentAssetDto, isArray: true })
  listCrypto(
    @Query({ schema: listInvestmentsQuerySchema })
    query: ListInvestmentsQueryDto,
  ): Promise<InvestmentAssetDto[]> {
    this.logger.debug('Handling GET /investments/crypto', {
      limit: query.limit,
      search: query.search ?? null,
    });
    return this.investmentsService.listCrypto(query);
  }

  @Get('crypto/:id/history')
  @ApiOperation({ summary: 'Serie historica de uma cripto para grafico' })
  @ApiOkResponse({ type: InvestmentHistoryDto })
  getCryptoHistory(
    @Param('id', { schema: cryptoIdParamSchema }) id: string,
    @Query({ schema: historyQuerySchema }) query: HistoryQueryDto,
  ): Promise<InvestmentHistoryDto> {
    this.logger.debug('Handling GET /investments/crypto/:id/history', {
      id,
      range: query.range,
    });
    return this.investmentsService.getCryptoHistory(id, query);
  }

  @Get('crypto/:id')
  @ApiOperation({ summary: 'Detalhe de uma cripto' })
  @ApiOkResponse({ type: InvestmentAssetDetailDto })
  getCrypto(
    @Param('id', { schema: cryptoIdParamSchema }) id: string,
  ): Promise<InvestmentAssetDetailDto> {
    this.logger.debug('Handling GET /investments/crypto/:id', { id });
    return this.investmentsService.getCrypto(id);
  }

  @Get('assets')
  @ApiOperation({ summary: 'Top ou busca de acoes, FIIs, ETFs e BDRs' })
  @ApiOkResponse({ type: InvestmentAssetDto, isArray: true })
  listAssets(
    @Query({ schema: listAssetsQuerySchema }) query: ListAssetsQueryDto,
  ): Promise<InvestmentAssetDto[]> {
    this.logger.debug('Handling GET /investments/assets', {
      type: query.type,
      limit: query.limit,
      search: query.search ?? null,
    });
    return this.investmentsService.listAssets(query);
  }

  @Get('assets/:ticker/history')
  @ApiOperation({ summary: 'Serie historica de um ativo da B3 para grafico' })
  @ApiOkResponse({ type: InvestmentHistoryDto })
  getAssetHistory(
    @Param('ticker', { schema: tickerParamSchema }) ticker: string,
    @Query({ schema: historyQuerySchema }) query: HistoryQueryDto,
  ): Promise<InvestmentHistoryDto> {
    this.logger.debug('Handling GET /investments/assets/:ticker/history', {
      ticker,
      range: query.range,
    });
    return this.investmentsService.getAssetHistory(ticker, query);
  }

  @Get('assets/:ticker')
  @ApiOperation({ summary: 'Detalhe de um ativo da B3' })
  @ApiOkResponse({ type: InvestmentAssetDetailDto })
  getAsset(
    @Param('ticker', { schema: tickerParamSchema }) ticker: string,
  ): Promise<InvestmentAssetDetailDto> {
    this.logger.debug('Handling GET /investments/assets/:ticker', { ticker });
    return this.investmentsService.getAsset(ticker);
  }
}
