import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { describe, expect, it, vi } from 'vitest';
import { Category } from '../categories/entities/category.entity.js';
import { Expense } from '../expenses/entities/expense.entity.js';
import { Salary } from '../salaries/entities/salary.entity.js';
import { calculateDashboardMetrics } from './dashboard.calculator.js';
import { DashboardService } from './dashboard.service.js';

describe('calculateDashboardMetrics', () => {
  it('calculates salary discounts, balance, committed %, category limits, fixed vs variable and previous month diff', () => {
    const result = calculateDashboardMetrics({
      month: '2027-02',
      previousMonth: '2027-01',
      salary: { grossCents: 1_000_000, netCents: 800_000 },
      categories: [
        {
          id: 'cat-food',
          name: 'Alimentacao',
          color: '#EF4444',
          monthlyLimitCents: 100_000,
        },
        {
          id: 'cat-rent',
          name: 'Moradia',
          color: '#3B82F6',
          monthlyLimitCents: 250_000,
        },
        {
          id: 'cat-fun',
          name: 'Lazer',
          color: '#10B981',
          monthlyLimitCents: null,
        },
      ],
      spentByCategory: [
        { categoryId: 'cat-food', totalCents: 120_000 },
        { categoryId: 'cat-rent', totalCents: 200_000 },
      ],
      spentByType: [
        { type: 'FIXED', totalCents: 200_000 },
        { type: 'VARIABLE', totalCents: 120_000 },
      ],
      previousTotalSpentCents: 250_000,
    });

    expect(result.salary).toEqual({
      grossCents: 1_000_000,
      netCents: 800_000,
      discountsCents: 200_000,
    });
    expect(result.summary).toEqual({
      totalSpentCents: 320_000,
      balanceCents: 480_000,
      committedPercent: 40,
    });
    expect(result.byCategory).toEqual([
      {
        categoryId: 'cat-food',
        name: 'Alimentacao',
        color: '#EF4444',
        totalSpentCents: 120_000,
        monthlyLimitCents: 100_000,
        limitUsagePercent: 120,
        exceededCents: 20_000,
      },
      {
        categoryId: 'cat-rent',
        name: 'Moradia',
        color: '#3B82F6',
        totalSpentCents: 200_000,
        monthlyLimitCents: 250_000,
        limitUsagePercent: 80,
        exceededCents: 0,
      },
      {
        categoryId: 'cat-fun',
        name: 'Lazer',
        color: '#10B981',
        totalSpentCents: 0,
        monthlyLimitCents: null,
        limitUsagePercent: null,
        exceededCents: null,
      },
    ]);
    expect(result.byType).toEqual({
      fixedCents: 200_000,
      variableCents: 120_000,
      fixedPercent: 62.5,
      variablePercent: 37.5,
    });
    expect(result.comparisonWithPreviousMonth).toEqual({
      previousMonth: '2027-01',
      previousTotalSpentCents: 250_000,
      diffCents: 70_000,
      diffPercent: 28,
    });
  });

  it('handles overspending (negative balance, >100% committed) and reduction vs previous month', () => {
    const result = calculateDashboardMetrics({
      month: '2027-03',
      previousMonth: '2027-02',
      salary: { grossCents: 500_000, netCents: 400_000 },
      categories: [
        {
          id: 'c1',
          name: 'Contas',
          color: '#F59E0B',
          monthlyLimitCents: 500_000,
        },
      ],
      spentByCategory: [{ categoryId: 'c1', totalCents: 500_000 }],
      spentByType: [{ type: 'FIXED', totalCents: 500_000 }],
      previousTotalSpentCents: 1_000_000,
    });

    expect(result.summary).toEqual({
      totalSpentCents: 500_000,
      balanceCents: -100_000,
      committedPercent: 125,
    });
    expect(result.byCategory[0]).toMatchObject({
      limitUsagePercent: 100,
      exceededCents: 0,
    });
    expect(result.byType).toEqual({
      fixedCents: 500_000,
      variableCents: 0,
      fixedPercent: 100,
      variablePercent: 0,
    });
    expect(result.comparisonWithPreviousMonth).toEqual({
      previousMonth: '2027-02',
      previousTotalSpentCents: 1_000_000,
      diffCents: -500_000,
      diffPercent: -50,
    });
  });

  it('handles month without salary and zero expenses without division by zero', () => {
    const result = calculateDashboardMetrics({
      month: '2027-01',
      previousMonth: '2026-12',
      salary: null,
      categories: [],
      spentByCategory: [],
      spentByType: [],
      previousTotalSpentCents: 0,
    });

    expect(result.salary).toBeNull();
    expect(result.summary).toEqual({
      totalSpentCents: 0,
      balanceCents: null,
      committedPercent: null,
    });
    expect(result.byType).toEqual({
      fixedCents: 0,
      variableCents: 0,
      fixedPercent: 0,
      variablePercent: 0,
    });
    expect(result.comparisonWithPreviousMonth).toEqual({
      previousMonth: '2026-12',
      previousTotalSpentCents: 0,
      diffCents: 0,
      diffPercent: null,
    });
  });
});

describe('DashboardService', () => {
  it('queries aggregated repositories and maps PostgreSQL string sums to numbers', async () => {
    const categoryQb = {
      select: vi.fn().mockReturnThis(),
      addSelect: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      groupBy: vi.fn().mockReturnThis(),
      getRawMany: vi.fn().mockResolvedValue([{ categoryId: 'c1', totalCents: '4990' }]),
    };
    const typeQb = {
      select: vi.fn().mockReturnThis(),
      addSelect: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      groupBy: vi.fn().mockReturnThis(),
      getRawMany: vi.fn().mockResolvedValue([{ type: 'VARIABLE', totalCents: '4990' }]),
    };
    const prevQb = {
      select: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      getRawOne: vi.fn().mockResolvedValue({ totalCents: '10000' }),
    };

    const createQueryBuilder = vi
      .fn()
      .mockReturnValueOnce(categoryQb)
      .mockReturnValueOnce(typeQb)
      .mockReturnValueOnce(prevQb);

    const moduleRef = await Test.createTestingModule({
      providers: [
        DashboardService,
        {
          provide: getRepositoryToken(Salary),
          useValue: {
            findOneBy: vi.fn().mockResolvedValue({
              id: 's1',
              month: '2027-01-01',
              grossCents: 500_000,
              netCents: 400_000,
            }),
          },
        },
        {
          provide: getRepositoryToken(Category),
          useValue: {
            find: vi.fn().mockResolvedValue([
              {
                id: 'c1',
                name: 'Mercado',
                color: '#22C55E',
                monthlyLimitCents: 50_000,
              },
            ]),
          },
        },
        {
          provide: getRepositoryToken(Expense),
          useValue: { createQueryBuilder },
        },
      ],
    }).compile();

    const service = moduleRef.get(DashboardService);
    const dashboard = await service.getMonthlyDashboard('2027-01');

    expect(dashboard.month).toBe('2027-01');
    expect(dashboard.summary.totalSpentCents).toBe(4990);
    expect(dashboard.summary.balanceCents).toBe(395_010);
    expect(dashboard.comparisonWithPreviousMonth.previousMonth).toBe('2026-12');
    expect(dashboard.comparisonWithPreviousMonth.diffCents).toBe(-5010);
  });
});
