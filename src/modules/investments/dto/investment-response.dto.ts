import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  INVESTMENT_KINDS,
  type InvestmentKind,
} from '../investments.constants.js';

export class InvestmentAssetDto {
  @ApiProperty({ enum: INVESTMENT_KINDS })
  kind: InvestmentKind;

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

export class InvestmentAssetDetailDto extends InvestmentAssetDto {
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
