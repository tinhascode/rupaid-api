import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  HISTORY_RANGES,
  INVESTMENT_KINDS,
  type HistoryRange,
  type InvestmentKind,
} from '../investments.constants.js';

export class InvestmentAssetDto {
  @ApiProperty({ enum: INVESTMENT_KINDS })
  kind: InvestmentKind;

  @ApiPropertyOptional({ example: 'bitcoin' })
  id?: string | null;

  @ApiProperty({ example: 'PETR4' })
  symbol: string;

  @ApiProperty({ example: 'Petrobras' })
  name: string;

  @ApiProperty({ example: 36.65, nullable: true })
  priceBrl: number | null;

  @ApiProperty({ example: -0.95, nullable: true })
  changePercent: number | null;

  @ApiProperty({ example: 'BRL' })
  currency: 'BRL';

  @ApiProperty({ example: 'brapi' })
  source: string;

  @ApiProperty({ example: '2026-12-26T16:00:00.000Z' })
  asOf: string;

  @ApiPropertyOptional({ example: 'https://icons.brapi.dev/icons/PETR4.svg' })
  imageUrl?: string | null;

  @ApiPropertyOptional({ example: 1_200_000_000, nullable: true })
  marketCapBrl?: number | null;

  @ApiPropertyOptional({ example: 27_000_000, nullable: true })
  volume?: number | null;
}

export class FiiFundamentalsDto {
  @ApiProperty({ example: '2026-11-01' })
  referenceDate: string;

  @ApiProperty({ example: 1_500_000_000, nullable: true })
  equityBrl: number | null;

  @ApiProperty({ example: 98.4, nullable: true })
  bookValuePerShareBrl: number | null;

  @ApiProperty({ example: 120_000, nullable: true })
  shareholders: number | null;

  @ApiProperty({ example: 'cvm' })
  source: 'cvm';
}

export class InvestmentHistoryPointDto {
  @ApiProperty({ example: '2026-12-26T13:00:00.000Z' })
  at: string;

  @ApiProperty({ example: '2026-12-26' })
  date: string;

  @ApiProperty({ example: 41.06, nullable: true })
  openBrl: number | null;

  @ApiProperty({ example: 41.53, nullable: true })
  highBrl: number | null;

  @ApiProperty({ example: 40.82, nullable: true })
  lowBrl: number | null;

  @ApiProperty({ example: 41.18, nullable: true })
  closeBrl: number | null;

  @ApiProperty({ example: 41.18, nullable: true })
  adjustedCloseBrl: number | null;

  @ApiProperty({ example: 34_081_000, nullable: true })
  volume: number | null;
}

export class InvestmentHistoryDto {
  @ApiProperty({ enum: INVESTMENT_KINDS })
  kind: InvestmentKind;

  @ApiProperty({ example: 'PETR4' })
  symbol: string;

  @ApiProperty({ example: 'BRL' })
  currency: 'BRL';

  @ApiProperty({ example: 'brapi' })
  source: string;

  @ApiProperty({ enum: HISTORY_RANGES, example: '3mo' })
  range: HistoryRange;

  @ApiProperty({ example: '1d' })
  interval: string;

  @ApiProperty({ type: [InvestmentHistoryPointDto] })
  points: InvestmentHistoryPointDto[];
}

export class InvestmentProfileDto {
  @ApiProperty({ example: 'Energia', nullable: true })
  sector: string | null;

  @ApiProperty({ example: 'Petróleo e Gás Integrado', nullable: true })
  industry: string | null;

  @ApiProperty({ example: 'https://petrobras.com.br', nullable: true })
  website: string | null;

  @ApiProperty({ nullable: true })
  summary: string | null;

  @ApiProperty({ example: 45000, nullable: true })
  employees: number | null;
}

export class InvestmentStatsDto {
  @ApiProperty({ example: 1.05, nullable: true })
  priceToBook: number | null;

  @ApiProperty({ example: 6.09, nullable: true })
  trailingPe: number | null;

  @ApiProperty({ example: 0.1245, nullable: true })
  dividendYield: number | null;

  @ApiProperty({ example: 39.16, nullable: true })
  bookValueBrl: number | null;

  @ApiProperty({ example: 0.238, nullable: true })
  profitMargin: number | null;
}

export class InvestmentDividendDto {
  @ApiProperty({ example: 'DIVIDENDO' })
  label: string;

  @ApiProperty({ example: 0.36, nullable: true })
  rateBrl: number | null;

  @ApiProperty({ example: '2026-12-21', nullable: true })
  exDate: string | null;

  @ApiProperty({ example: '2027-03-22', nullable: true })
  paymentDate: string | null;
}

export class InvestmentAssetDetailDto extends InvestmentAssetDto {
  @ApiPropertyOptional({ example: 37.21, nullable: true })
  openBrl?: number | null;

  @ApiPropertyOptional({ example: 37.27, nullable: true })
  highBrl?: number | null;

  @ApiPropertyOptional({ example: 36.45, nullable: true })
  lowBrl?: number | null;

  @ApiPropertyOptional({ example: 36.7, nullable: true })
  previousCloseBrl?: number | null;

  @ApiPropertyOptional({ example: -0.35, nullable: true })
  changeBrl?: number | null;

  @ApiPropertyOptional({ example: 38.66, nullable: true })
  fiftyTwoWeekHighBrl?: number | null;

  @ApiPropertyOptional({ example: 28.86, nullable: true })
  fiftyTwoWeekLowBrl?: number | null;

  @ApiPropertyOptional({ example: 6.09, nullable: true })
  priceEarnings?: number | null;

  @ApiPropertyOptional({ example: 6.01, nullable: true })
  earningsPerShareBrl?: number | null;

  @ApiPropertyOptional({ type: InvestmentProfileDto, nullable: true })
  profile?: InvestmentProfileDto | null;

  @ApiPropertyOptional({ type: InvestmentStatsDto, nullable: true })
  stats?: InvestmentStatsDto | null;

  @ApiPropertyOptional({ type: [InvestmentDividendDto] })
  dividends?: InvestmentDividendDto[];

  @ApiPropertyOptional({ type: InvestmentHistoryDto })
  history?: InvestmentHistoryDto;

  @ApiPropertyOptional({ type: FiiFundamentalsDto, nullable: true })
  fiiFundamentals?: FiiFundamentalsDto | null;
}

export class MacroPointDto {
  @ApiProperty({ example: '2026-12-01' })
  date: string;

  @ApiProperty({ example: 12.25 })
  value: number;
}

export class MacroSeriesDto {
  @ApiProperty({ type: MacroPointDto, nullable: true })
  latest: MacroPointDto | null;

  @ApiProperty({ type: [MacroPointDto] })
  series: MacroPointDto[];
}

export class InvestmentsMacroDto {
  @ApiProperty({ type: MacroSeriesDto })
  selic: MacroSeriesDto;

  @ApiProperty({ type: MacroSeriesDto })
  ipcaMonth: MacroSeriesDto;

  @ApiProperty({ type: MacroSeriesDto })
  ipca12m: MacroSeriesDto;

  @ApiProperty({ type: MacroSeriesDto })
  usdBrl: MacroSeriesDto;
}

export class InvestmentsOverviewDto {
  @ApiProperty({ type: InvestmentsMacroDto })
  macro: InvestmentsMacroDto;

  @ApiProperty({ type: [InvestmentAssetDto] })
  indexes: InvestmentAssetDto[];

  @ApiProperty({ type: [InvestmentAssetDto] })
  crypto: InvestmentAssetDto[];

  @ApiProperty({ type: [InvestmentAssetDto] })
  stocks: InvestmentAssetDto[];

  @ApiProperty({ type: [InvestmentAssetDto] })
  fiis: InvestmentAssetDto[];
}
