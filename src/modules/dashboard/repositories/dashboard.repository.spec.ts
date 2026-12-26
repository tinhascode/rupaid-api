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
    const categoryQb = {
      select: vi.fn().mockReturnThis(),
      addSelect: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      groupBy: vi.fn().mockReturnThis(),
      getRawMany: vi.fn().mockResolvedValue([{ categoryId: 'c1', totalCents: '4990' }]),
    };
    const typeQb = {
      select: vi.fn().mockReturnThis(),
      addSelect: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      groupBy: vi.fn().mockReturnThis(),
      getRawMany: vi.fn().mockResolvedValue([{ type: 'VARIABLE', totalCents: '4990' }]),
    };
    const prevQb = {
      select: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      getRawOne: vi.fn().mockResolvedValue({ totalCents: '10000' }),
    };

    const createQueryBuilder = vi
      .fn()
      .mockReturnValueOnce(categoryQb)
      .mockReturnValueOnce(typeQb)
      .mockReturnValueOnce(prevQb);

    const findOneBy = vi.fn().mockResolvedValue({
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
          useValue: { findOneBy },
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
          useValue: { createQueryBuilder },
        },
      ],
    }).compile();

    const repo = moduleRef.get(DashboardRepository);
    const snapshot = await repo.getMonthlySnapshot(userId, '2027-01');

    expect(findOneBy).toHaveBeenCalledWith({ userId, month: '2027-01-01' });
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
      spentByCategory: [{ categoryId: 'c1', totalCents: 4990 }],
      spentByType: [{ type: 'VARIABLE', totalCents: 4990 }],
      previousTotalSpentCents: 10_000,
    });
  });

  it('handles null salary and empty raw totals cleanly', async () => {
    const emptyQb = {
      select: vi.fn().mockReturnThis(),
      addSelect: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      andWhere: vi.fn().mockReturnThis(),
      groupBy: vi.fn().mockReturnThis(),
      getRawMany: vi.fn().mockResolvedValue([]),
      getRawOne: vi.fn().mockResolvedValue(undefined),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        DashboardRepository,
        {
          provide: getRepositoryToken(Salary),
          useValue: { findOneBy: vi.fn().mockResolvedValue(null) },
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
