import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import { Expense } from './entities/expense.entity.js';
import { ExpensesService } from './expenses.service.js';

function pgError(code: string) {
  const driverError = Object.assign(new Error('pg error'), { code });
  return new QueryFailedError('INSERT', [], driverError);
}

describe('ExpensesService', () => {
  async function createService(repoOverrides: Record<string, unknown>) {
    const moduleRef = await Test.createTestingModule({
      providers: [
        ExpensesService,
        {
          provide: getRepositoryToken(Expense),
          useValue: {
            create: vi.fn((data: unknown) => data),
            save: vi.fn(),
            findOne: vi.fn(),
            update: vi.fn(),
            delete: vi.fn(),
            createQueryBuilder: vi.fn(),
            ...repoOverrides,
          },
        },
      ],
    }).compile();

    return moduleRef.get(ExpensesService);
  }

  it('filters expenses by month range and categoryId', async () => {
    const andWhere = vi.fn().mockReturnThis();
    const qb = {
      leftJoinAndSelect: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      addOrderBy: vi.fn().mockReturnThis(),
      andWhere,
      getMany: vi.fn().mockResolvedValue([
        {
          id: 'e1',
          description: 'Supermercado',
          amountCents: 15_000,
          date: '2027-01-12',
          categoryId: 'c1',
          paymentMethod: 'PIX',
          type: 'VARIABLE',
          category: { id: 'c1', name: 'Alimentacao', color: '#EF4444' },
        },
      ]),
    };

    const service = await createService({
      createQueryBuilder: vi.fn(() => qb),
    });

    const result = await service.findAll({ month: '2027-01', categoryId: 'c1' });

    expect(andWhere).toHaveBeenCalledWith(
      'expense.date >= :startDate AND expense.date < :endDate',
      { startDate: '2027-01-01', endDate: '2027-02-01' },
    );
    expect(andWhere).toHaveBeenCalledWith('expense.categoryId = :categoryId', {
      categoryId: 'c1',
    });
    expect(result).toEqual([
      {
        id: 'e1',
        description: 'Supermercado',
        amountCents: 15_000,
        date: '2027-01-12',
        categoryId: 'c1',
        paymentMethod: 'PIX',
        type: 'VARIABLE',
        category: { id: 'c1', name: 'Alimentacao', color: '#EF4444' },
      },
    ]);
  });

  it('creates an expense and maps unknown categoryId (23503) to 404 NotFound', async () => {
    const okService = await createService({
      save: vi.fn().mockResolvedValue({ id: 'e1' }),
      findOne: vi.fn().mockResolvedValue({
        id: 'e1',
        description: 'Aluguel',
        amountCents: 200_000,
        date: '2027-01-05',
        categoryId: 'c1',
        paymentMethod: 'PIX',
        type: 'FIXED',
        category: { id: 'c1', name: 'Moradia', color: '#3B82F6' },
      }),
    });

    const created = await okService.create({
      description: 'Aluguel',
      amountCents: 200_000,
      date: '2027-01-05',
      categoryId: 'c1',
      paymentMethod: 'PIX',
      type: 'FIXED',
    });
    expect(created.category?.name).toBe('Moradia');

    const failService = await createService({
      save: vi.fn().mockRejectedValue(pgError('23503')),
    });
    await expect(
      failService.create({
        description: 'Mercado',
        amountCents: 4990,
        date: '2027-01-10',
        categoryId: '11111111-1111-4111-8111-111111111111',
        paymentMethod: 'PIX',
        type: 'VARIABLE',
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('updates an expense and handles 404 / invalid category FK', async () => {
    const notFoundService = await createService({
      update: vi.fn().mockResolvedValue({ affected: 0 }),
    });
    await expect(notFoundService.update('e1', { amountCents: 5000 })).rejects.toThrow(
      NotFoundException,
    );

    const fkService = await createService({
      update: vi.fn().mockRejectedValue(pgError('23503')),
    });
    await expect(
      fkService.update('e1', { categoryId: '11111111-1111-4111-8111-111111111111' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('deletes an expense or throws 404 when not found', async () => {
    const okService = await createService({
      delete: vi.fn().mockResolvedValue({ affected: 1 }),
    });
    await expect(okService.remove('e1')).resolves.toBeUndefined();

    const notFoundService = await createService({
      delete: vi.fn().mockResolvedValue({ affected: 0 }),
    });
    await expect(notFoundService.remove('e1')).rejects.toThrow(NotFoundException);
  });
});
