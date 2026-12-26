import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { describe, expect, it, vi } from 'vitest';
import { Category } from '../../categories/entities/category.entity.js';
import { Expense } from '../../expenses/entities/expense.entity.js';
import { Salary } from '../../salaries/entities/salary.entity.js';
import { DashboardRepository } from './dashboard.repository.js';

const userId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

describe('DashboardRepository', () => {
  it('aggregates salary, categories, category/type sums and previous month total for the user', async () => {
    const expenseQb = {
      where: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      getMany: vi.fn().mockResolvedValue([
        {
          categoryId: 'c1',
          type: 'VARIABLE',
          amountCents: 4990,
          date: '2027-01-12',
          recurrence: 'NONE',
          cancelledAt: null,
        },
        {
          categoryId: 'c1',
          type: 'FIXED',
          amountCents: 12_000,
          date: '2026-01-13',
          recurrence: 'YEARLY',
          cancelledAt: null,
        },
        {
          categoryId: 'c2',
          type: 'FIXED',
          amountCents: 10_000,
          date: '2026-12-05',
          recurrence: 'NONE',
          cancelledAt: null,
        },
      ]),
    };

    const findOne = vi.fn().mockResolvedValue({
      id: 's1',
      month: '2027-01-01',
      grossCents: 500_000,
      netCents: 400_000,
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        DashboardRepository,
        {
          provide: getRepositoryToken(Salary),
          useValue: { findOne },
        },
        {
          provide: getRepositoryToken(Category),
          useValue: {
            find: vi.fn().mockResolvedValue([
              {
                id: 'c1',
                name: 'Mercado',
                color: '#22C55E',
              },
            ]),
          },
        },
        {
          provide: getRepositoryToken(Expense),
          useValue: { createQueryBuilder: vi.fn(() => expenseQb) },
        },
      ],
    }).compile();

    const repo = moduleRef.get(DashboardRepository);
    const snapshot = await repo.getMonthlySnapshot(userId, '2027-01');

    expect(findOne).toHaveBeenCalledWith({
      where: { userId, month: expect.anything() },
      order: { month: 'DESC' },
    });
    expect(snapshot).toEqual({
      month: '2027-01',
      previousMonth: '2026-12',
      salary: { grossCents: 500_000, netCents: 400_000 },
      categories: [
        {
          id: 'c1',
          name: 'Mercado',
          color: '#22C55E',
          monthlyLimitCents: null,
        },
      ],
      spentByCategory: [{ categoryId: 'c1', totalCents: 5990 }],
      spentByType: [
        { type: 'VARIABLE', totalCents: 4990 },
        { type: 'FIXED', totalCents: 1000 },
      ],
      previousTotalSpentCents: 11_000,
    });
  });

  it('handles null salary and empty raw totals cleanly', async () => {
    const emptyQb = {
      where: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      getMany: vi.fn().mockResolvedValue([]),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        DashboardRepository,
        {
          provide: getRepositoryToken(Salary),
          useValue: { findOne: vi.fn().mockResolvedValue(null) },
        },
        {
          provide: getRepositoryToken(Category),
          useValue: { find: vi.fn().mockResolvedValue([]) },
        },
        {
          provide: getRepositoryToken(Expense),
          useValue: { createQueryBuilder: vi.fn(() => emptyQb) },
        },
      ],
    }).compile();

    const repo = moduleRef.get(DashboardRepository);
    const snapshot = await repo.getMonthlySnapshot(userId, '2027-01');

    expect(snapshot.salary).toBeNull();
    expect(snapshot.previousTotalSpentCents).toBe(0);
  });
});
