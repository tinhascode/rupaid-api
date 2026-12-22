import { ApiProperty } from '@nestjs/swagger';

export class DashboardSalaryDto {
  @ApiProperty()
  grossCents: number;

  @ApiProperty()
  netCents: number;

  @ApiProperty()
  discountsCents: number;
}

export class DashboardSummaryDto {
  @ApiProperty()
  totalSpentCents: number;

  @ApiProperty({ nullable: true, type: Number })
  balanceCents: number | null;

  @ApiProperty({ nullable: true, type: Number })
  committedPercent: number | null;
}

export class DashboardCategoryItemDto {
  @ApiProperty({ format: 'uuid' })
  categoryId: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ example: '#EF4444' })
  color: string;

  @ApiProperty()
  totalSpentCents: number;

  @ApiProperty({ nullable: true, type: Number })
  monthlyLimitCents: number | null;

  @ApiProperty({ nullable: true, type: Number })
  limitUsagePercent: number | null;

  @ApiProperty({ nullable: true, type: Number })
  exceededCents: number | null;
}

export class DashboardByTypeDto {
  @ApiProperty()
  fixedCents: number;

  @ApiProperty()
  variableCents: number;

  @ApiProperty()
  fixedPercent: number;

  @ApiProperty()
  variablePercent: number;
}

export class DashboardComparisonDto {
  @ApiProperty({ example: '2026-12' })
  previousMonth: string;

  @ApiProperty()
  previousTotalSpentCents: number;

  @ApiProperty()
  diffCents: number;

  @ApiProperty({ nullable: true, type: Number })
  diffPercent: number | null;
}

export class DashboardResponseDto {
  @ApiProperty({ example: '2027-01' })
  month: string;

  @ApiProperty({ nullable: true, type: DashboardSalaryDto })
  salary: DashboardSalaryDto | null;

  @ApiProperty({ type: DashboardSummaryDto })
  summary: DashboardSummaryDto;

  @ApiProperty({ type: DashboardCategoryItemDto, isArray: true })
  byCategory: DashboardCategoryItemDto[];

  @ApiProperty({ type: DashboardByTypeDto })
  byType: DashboardByTypeDto;

  @ApiProperty({ type: DashboardComparisonDto })
  comparisonWithPreviousMonth: DashboardComparisonDto;
}
