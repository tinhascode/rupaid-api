import type { SummaryFrequency } from '../auth/entities/user.entity.js';
import type { DashboardResponseDto } from '../dashboard/dto/dashboard-response.dto.js';
import {
  birthdayFallsInRange,
  formatBrlFromCents,
  formatDayMonth,
  formatPercent,
  monthFromIsoDate,
  monthLabelPt,
} from './week.js';

export interface WeeklyExpenseItem {
  description: string;
  categoryName: string;
  occurrenceDate: string;
  amountCents: number;
}

export interface SummaryInput {
  frequency: SummaryFrequency;
  start: string;
  end: string;
  birthDate: string | null;
  dashboard: DashboardResponseDto;
  expenses: WeeklyExpenseItem[];
}

export interface WeeklySummaryInput {
  start: string;
  end: string;
  birthDate: string | null;
  dashboard: DashboardResponseDto;
  expenses: WeeklyExpenseItem[];
}

export interface SummaryView {
  title: string;
  periodLabel: string;
  periodTotalLabel: string;
  periodTotal: string;
  monthSpent: string | null;
  salaryNet: string | null;
  balance: string | null;
  committedLabel: string | null;
  categories: { name: string; total: string }[];
  expenses: { day: string; description: string; amount: string }[];
  extraExpensesLabel: string | null;
  emptyLabel: string;
  birthdayMessage: string | null;
  hasCategories: boolean;
  hasExpenses: boolean;
}

const PREVIEW_EXPENSE_LIMIT = 5;

export function buildSummaryView(input: SummaryInput): SummaryView {
  const monthly = input.frequency === 'MONTHLY';
  const periodTotal = input.expenses.reduce((sum, item) => sum + item.amountCents, 0);
  const byCategory = new Map<string, number>();
  for (const item of input.expenses) {
    byCategory.set(
      item.categoryName,
      (byCategory.get(item.categoryName) ?? 0) + item.amountCents,
    );
  }

  const extra = input.expenses.length - PREVIEW_EXPENSE_LIMIT;
  const birthday = birthdayFallsInRange(input.birthDate, input.start, input.end);

  return {
    title: monthly ? 'Resumo mensal' : 'Resumo semanal',
    periodLabel: monthly
      ? monthLabelPt(monthFromIsoDate(input.start))
      : `${formatDayMonth(input.start)} a ${formatDayMonth(input.end)}`,
    periodTotalLabel: monthly ? 'Gastos do mês' : 'Gastos da semana',
    periodTotal: formatBrlFromCents(monthly ? input.dashboard.summary.totalSpentCents : periodTotal),
    monthSpent: monthly ? null : formatBrlFromCents(input.dashboard.summary.totalSpentCents),
    salaryNet: input.dashboard.salary
      ? formatBrlFromCents(input.dashboard.salary.netCents)
      : null,
    balance:
      input.dashboard.summary.balanceCents !== null
        ? formatBrlFromCents(input.dashboard.summary.balanceCents)
        : null,
    committedLabel:
      input.dashboard.summary.committedPercent !== null
        ? `${formatPercent(input.dashboard.summary.committedPercent)} do líquido comprometido`
        : null,
    categories: [...byCategory.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name, total]) => ({ name, total: formatBrlFromCents(total) })),
    expenses: input.expenses.slice(0, PREVIEW_EXPENSE_LIMIT).map((item) => ({
      day: formatDayMonth(item.occurrenceDate),
      description: item.description,
      amount: formatBrlFromCents(item.amountCents),
    })),
    extraExpensesLabel:
      extra > 0
        ? `e mais ${extra} gastos ${monthly ? 'neste mês' : 'nesta semana'}`
        : null,
    emptyLabel: monthly ? 'Nenhum gasto neste mês.' : 'Nenhum gasto nesta semana.',
    hasCategories: byCategory.size > 0,
    hasExpenses: input.expenses.length > 0,
    birthdayMessage: birthday
      ? monthly
        ? 'Feliz aniversário! Que o mês feche no azul.'
        : 'Feliz aniversário! Que a semana seja leve e o mês feche no azul.'
      : null,
  };
}

export function buildSummaryMessage(input: SummaryInput): string {
  const view = buildSummaryView(input);
  const lines = [
    '*Rupaid*',
    `_${view.title} · ${view.periodLabel}_`,
    '',
    view.periodTotalLabel,
    `*${view.periodTotal}*`,
    '',
  ];
  if (view.monthSpent) lines.push(`Gastos do mês · ${view.monthSpent}`);

  if (view.salaryNet) lines.push(`Salário líquido · ${view.salaryNet}`);
  if (view.balance) lines.push(`Saldo do mês · ${view.balance}`);
  if (view.committedLabel) lines.push(view.committedLabel);

  if (view.categories.length > 0) {
    lines.push('', '*Por categoria*');
    for (const item of view.categories) {
      lines.push(`${item.name} · ${item.total}`);
    }
  }

  if (view.expenses.length > 0) {
    lines.push('', '*Lançamentos*');
    for (const item of view.expenses) {
      lines.push(`${item.day} · ${item.description} · ${item.amount}`);
    }
    if (view.extraExpensesLabel) lines.push(`_${view.extraExpensesLabel}_`);
  } else {
    lines.push('', `_${view.emptyLabel}_`);
  }

  if (view.birthdayMessage) lines.push('', view.birthdayMessage);

  return lines.join('\n');
}

export function buildWeeklySummaryMessage(input: WeeklySummaryInput): string {
  return buildSummaryMessage({ ...input, frequency: 'WEEKLY' });
}

export function buildBirthdayMessage(): string {
  return '*Rupaid*\nFeliz aniversário! Que o novo ciclo venha com as contas em dia.';
}
