import type { ExpenseType } from '../expenses/entities/expense.entity.js';

export interface DashboardCategoryItem {
  categoryId: string;
  name: string;
  color: string;
  totalSpentCents: number;
  monthlyLimitCents: number | null;
  limitUsagePercent: number | null;
  exceededCents: number | null;
}

export interface DashboardResponse {
  month: string;
  salary: {
    grossCents: number;
    netCents: number;
    discountsCents: number;
  } | null;
  summary: {
    totalSpentCents: number;
    balanceCents: number | null;
    committedPercent: number | null;
  };
  byCategory: DashboardCategoryItem[];
  byType: {
    fixedCents: number;
    variableCents: number;
    fixedPercent: number;
    variablePercent: number;
  };
  comparisonWithPreviousMonth: {
    previousMonth: string;
    previousTotalSpentCents: number;
    diffCents: number;
    diffPercent: number | null;
  };
}

export interface DashboardCalculationInput {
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

export function calculateDashboardMetrics(
  input: DashboardCalculationInput,
): DashboardResponse {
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

  const salary = input.salary
    ? {
        grossCents: input.salary.grossCents,
        netCents: input.salary.netCents,
        discountsCents: input.salary.grossCents - input.salary.netCents,
      }
    : null;

  const balanceCents = salary ? salary.netCents - totalSpentCents : null;
  const committedPercent =
    salary && salary.netCents > 0
      ? roundPercent(totalSpentCents, salary.netCents)
      : null;

  const byCategory: DashboardCategoryItem[] = input.categories.map((category) => {
    const spent = categoryTotals.get(category.id) ?? 0;
    const limit = category.monthlyLimitCents;
    const limitUsagePercent = limit ? roundPercent(spent, limit) : null;
    const exceededCents = limit !== null ? Math.max(0, spent - limit) : null;

    return {
      categoryId: category.id,
      name: category.name,
      color: category.color,
      totalSpentCents: spent,
      monthlyLimitCents: limit,
      limitUsagePercent,
      exceededCents,
    };
  });

  const fixedPercent =
    totalSpentCents > 0 ? roundPercent(fixedCents, totalSpentCents) : 0;
  const variablePercent =
    totalSpentCents > 0 ? roundPercent(variableCents, totalSpentCents) : 0;

  const diffCents = totalSpentCents - input.previousTotalSpentCents;
  const diffPercent =
    input.previousTotalSpentCents > 0
      ? roundPercent(diffCents, input.previousTotalSpentCents)
      : null;

  return {
    month: input.month,
    salary,
    summary: {
      totalSpentCents,
      balanceCents,
      committedPercent,
    },
    byCategory,
    byType: {
      fixedCents,
      variableCents,
      fixedPercent,
      variablePercent,
    },
    comparisonWithPreviousMonth: {
      previousMonth: input.previousMonth,
      previousTotalSpentCents: input.previousTotalSpentCents,
      diffCents,
      diffPercent,
    },
  };
}
