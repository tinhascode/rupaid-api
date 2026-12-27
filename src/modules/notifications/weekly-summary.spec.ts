import { describe, expect, it } from 'vitest';
import type { DashboardResponseDto } from '../dashboard/dto/dashboard-response.dto.js';
import { buildSummaryMessage, buildWeeklySummaryMessage } from './weekly-summary.js';

const dashboard = {
  month: '2026-12',
  salary: { grossCents: 610_000, netCents: 510_000, discountsCents: 100_000 },
  summary: {
    totalSpentCents: 2799,
    balanceCents: 507_201,
    committedPercent: 0.55,
  },
  byCategory: [],
  byType: { fixedCents: 0, variableCents: 0, fixedPercent: 0, variablePercent: 0 },
  comparisonWithPreviousMonth: {
    previousMonth: '2026-11',
    previousTotalSpentCents: 0,
    diffCents: 0,
    diffPercent: null,
  },
} as DashboardResponseDto;

describe('buildWeeklySummaryMessage', () => {
  it('matches the profile preview layout used by the front', () => {
    const text = buildWeeklySummaryMessage({
      start: '2026-12-21',
      end: '2026-12-27',
      birthDate: '1995-12-25',
      dashboard,
      expenses: [
        {
          description: 'HBO Max',
          categoryName: 'Assinaturas',
          occurrenceDate: '2026-12-25',
          amountCents: 2799,
        },
      ],
    });

    expect(text).toContain('*Rupaid*');
    expect(text).toContain('_Resumo semanal · 21/12 a 27/12_');
    expect(text).toContain('Gastos da semana');
    expect(text).toContain('Gastos do mês');
    expect(text).toContain('Salário líquido');
    expect(text).toContain('Saldo do mês');
    expect(text).toContain('*Por categoria*');
    expect(text).toContain('Assinaturas');
    expect(text).toContain('*Lançamentos*');
    expect(text).toContain('25/12 · HBO Max');
    expect(text).toContain('Feliz aniversário');
    expect(text).not.toContain('Periodo:');
    expect(text).not.toContain('52998224725');
  });

  it('builds a monthly WhatsApp summary', () => {
    const text = buildSummaryMessage({
      frequency: 'MONTHLY',
      start: '2026-12-01',
      end: '2026-12-31',
      birthDate: null,
      dashboard,
      expenses: [],
    });

    expect(text).toContain('_Resumo mensal · dezembro de 2026_');
    expect(text).toContain('Gastos do mês');
    expect(text).toContain('Nenhum gasto neste mês.');
  });
});

