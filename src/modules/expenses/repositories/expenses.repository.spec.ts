import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { describe, expect, it, vi } from 'vitest';
import { Expense } from '../entities/expense.entity.js';
import { ExpensesRepository } from './expenses.repository.js';

const userId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const paymentMethodId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

describe('ExpensesRepository', () => {
  it('filters expenses by owner and supports create/update/delete scoped to the user', async () => {
    const andWhere = vi.fn().mockReturnThis();
    const take = vi.fn().mockReturnThis();
    const where = vi.fn().mockReturnThis();
    const qb = {
      leftJoinAndSelect: vi.fn().mockReturnThis(),
      where,
      orderBy: vi.fn().mockReturnThis(),
      addOrderBy: vi.fn().mockReturnThis(),
      take,
      andWhere,
      getMany: vi.fn().mockResolvedValue([]),
    };

    const create = vi.fn((data: unknown) => data);
    const save = vi.fn().mockResolvedValue({ id: 'e1' });
    const findOne = vi
      .fn()
      .mockResolvedValueOnce({ id: 'e1', description: 'Mercado' })
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 'e1', description: 'Editado' });
    const update = vi
      .fn()
      .mockResolvedValueOnce({ affected: 1 })
      .mockResolvedValueOnce({ affected: 0 });
    const del = vi
      .fn()
      .mockResolvedValueOnce({ affected: 1 })
      .mockResolvedValueOnce({ affected: 0 });

    const moduleRef = await Test.createTestingModule({
      providers: [
        ExpensesRepository,
        {
          provide: getRepositoryToken(Expense),
          useValue: {
            createQueryBuilder: vi.fn(() => qb),
            create,
            save,
            findOne,
            update,
            delete: del,
          },
        },
      ],
    }).compile();

    const repo = moduleRef.get(ExpensesRepository);

    await repo.findFiltered(userId, { limit: 50 });
    expect(where).toHaveBeenCalledWith('expense.userId = :userId', { userId });
    expect(take).toHaveBeenCalledWith(50);
    expect(andWhere).not.toHaveBeenCalled();

    qb.getMany.mockResolvedValueOnce([
      {
        id: 'netflix',
        date: '2026-01-13',
        amountCents: 3990,
        recurrence: 'MONTHLY',
        cancelledAt: null,
        createdAt: new Date('2026-01-13T00:00:00Z'),
      },
      {
        id: 'mercado',
        date: '2027-01-10',
        amountCents: 1000,
        recurrence: 'NONE',
        cancelledAt: null,
        createdAt: new Date('2027-01-10T00:00:00Z'),
      },
    ]);

    const monthlyRows = await repo.findFiltered(userId, {
      month: '2027-01',
      categoryId: 'c1',
      limit: 10,
    });
    expect(andWhere).toHaveBeenCalledWith(
      expect.stringContaining("expense.recurrence = 'NONE'"),
      { startDate: '2027-01-01', endDate: '2027-02-01' },
    );
    expect(andWhere).toHaveBeenCalledWith('expense.categoryId = :categoryId', {
      categoryId: 'c1',
    });
    expect(monthlyRows).toEqual([
      expect.objectContaining({
        expense: expect.objectContaining({ id: 'netflix' }),
        impact: { occurrenceDate: '2027-01-13', monthAmountCents: 3990 },
      }),
      expect.objectContaining({
        expense: expect.objectContaining({ id: 'mercado' }),
        impact: { occurrenceDate: '2027-01-10', monthAmountCents: 1000 },
      }),
    ]);

    const created = await repo.createAndSave(userId, {
      description: 'Mercado',
      amountCents: 1000,
      date: '2027-01-10',
      categoryId: 'c1',
      paymentMethodId,
      type: 'VARIABLE',
      recurrence: 'NONE',
    });
    expect(created.id).toBe('e1');
    expect(create).toHaveBeenCalledWith({
      description: 'Mercado',
      amountCents: 1000,
      date: '2027-01-10',
      categoryId: 'c1',
      paymentMethodId,
      type: 'VARIABLE',
      recurrence: 'NONE',
      cancelledAt: null,
      userId,
    });

    const fallbackCreated = await repo.createAndSave(userId, {
      description: 'Fallback',
      amountCents: 1000,
      date: '2027-01-10',
      categoryId: 'c1',
      paymentMethodId,
      type: 'VARIABLE',
      recurrence: 'NONE',
    });
    expect(fallbackCreated.id).toBe('e1');

    expect(await repo.updateById(userId, 'e1', { amountCents: 2000 })).toMatchObject({
      description: 'Editado',
    });
    expect(update).toHaveBeenCalledWith({ id: 'e1', userId }, { amountCents: 2000 });
    expect(await repo.updateById(userId, 'missing', { amountCents: 2000 })).toBeNull();

    expect(await repo.deleteById(userId, 'e1')).toBe(true);
    expect(del).toHaveBeenCalledWith({ id: 'e1', userId });
    expect(await repo.deleteById(userId, 'missing')).toBe(false);
  });
});
