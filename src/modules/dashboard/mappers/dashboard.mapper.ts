import type { ExpenseType } from '../../expenses/entities/expense.entity.js';
import {
  DashboardByTypeDto,
  DashboardCategoryItemDto,
  DashboardComparisonDto,
  DashboardResponseDto,
  DashboardSalaryDto,
  DashboardSummaryDto,
} from '../dto/dashboard-response.dto.js';

export interface DashboardSnapshot {
  month: string;
  previousMonth: string;
  salary: { grossCents: number; netCents: number } | null;
  categories: Array<{
    id: string;
    name: string;
    color: string;
    monthlyLimitCents: number | null;
  }>;
  spentByCategory: Array<{ categoryId: string; totalCents: number }>;
  spentByType: Array<{ type: ExpenseType; totalCents: number }>;
  previousTotalSpentCents: number;
}

function roundPercent(part: number, total: number): number {
  return Math.round((part / total) * 10000) / 100;
}

export class DashboardMapper {
  static toResponseDto(input: DashboardSnapshot): DashboardResponseDto {
    const categoryTotals = new Map<string, number>();
    for (const row of input.spentByCategory) {
      categoryTotals.set(row.categoryId, row.totalCents);
    }

    let fixedCents = 0;
    let variableCents = 0;
    for (const row of input.spentByType) {
      if (row.type === 'FIXED') fixedCents = row.totalCents;
      if (row.type === 'VARIABLE') variableCents = row.totalCents;
    }

    const totalSpentCents = fixedCents + variableCents;

    let salaryDto: DashboardSalaryDto | null = null;
    if (input.salary) {
      salaryDto = new DashboardSalaryDto();
      salaryDto.grossCents = input.salary.grossCents;
      salaryDto.netCents = input.salary.netCents;
      salaryDto.discountsCents = input.salary.grossCents - input.salary.netCents;
    }

    const summaryDto = new DashboardSummaryDto();
    summaryDto.totalSpentCents = totalSpentCents;
    summaryDto.balanceCents = salaryDto ? salaryDto.netCents - totalSpentCents : null;
    summaryDto.committedPercent =
      salaryDto && salaryDto.netCents > 0
        ? roundPercent(totalSpentCents, salaryDto.netCents)
        : null;

    const byCategory = input.categories.map((category) => {
      const spent = categoryTotals.get(category.id) ?? 0;
      const limit = category.monthlyLimitCents;

      const item = new DashboardCategoryItemDto();
      item.categoryId = category.id;
      item.name = category.name;
      item.color = category.color;
      item.totalSpentCents = spent;
      item.monthlyLimitCents = limit;
      item.limitUsagePercent = limit ? roundPercent(spent, limit) : null;
      item.exceededCents = limit !== null ? Math.max(0, spent - limit) : null;
      return item;
    });

    const byTypeDto = new DashboardByTypeDto();
    byTypeDto.fixedCents = fixedCents;
    byTypeDto.variableCents = variableCents;
    byTypeDto.fixedPercent =
      totalSpentCents > 0 ? roundPercent(fixedCents, totalSpentCents) : 0;
    byTypeDto.variablePercent =
      totalSpentCents > 0 ? roundPercent(variableCents, totalSpentCents) : 0;

    const diffCents = totalSpentCents - input.previousTotalSpentCents;
    const comparisonDto = new DashboardComparisonDto();
    comparisonDto.previousMonth = input.previousMonth;
    comparisonDto.previousTotalSpentCents = input.previousTotalSpentCents;
    comparisonDto.diffCents = diffCents;
    comparisonDto.diffPercent =
      input.previousTotalSpentCents > 0
        ? roundPercent(diffCents, input.previousTotalSpentCents)
        : null;

    const dto = new DashboardResponseDto();
    dto.month = input.month;
    dto.salary = salaryDto;
    dto.summary = summaryDto;
    dto.byCategory = byCategory;
    dto.byType = byTypeDto;
    dto.comparisonWithPreviousMonth = comparisonDto;
    return dto;
  }
}
