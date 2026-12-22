import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { QueryFailedError } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import { ExpenseResponseDto } from './dto/expense-response.dto.js';
import { ExpensesService } from './expenses.service.js';
import { ExpensesRepository } from './repositories/expenses.repository.js';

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
          provide: ExpensesRepository,
          useValue: {
            findFiltered: vi.fn(),
            createAndSave: vi.fn(),
            updateById: vi.fn(),
            deleteById: vi.fn(),
            ...repoOverrides,
          },
        },
      ],
    }).compile();

    return moduleRef.get(ExpensesService);
  }

  it('lists filtered expenses mapped as ExpenseResponseDto', async () => {
    const findFiltered = vi.fn().mockResolvedValue([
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

    const service = await createService({ findFiltered });
    const result = await service.findAll({ month: '2027-01', categoryId: 'c1', limit: 20 });

    expect(findFiltered).toHaveBeenCalledWith({
      month: '2027-01',
      categoryId: 'c1',
      limit: 20,
    });
    expect(result[0]).toBeInstanceOf(ExpenseResponseDto);
    expect(result[0].category?.name).toBe('Alimentacao');
  });

  it('creates an expense and maps unknown categoryId (23503) to 404 NotFound', async () => {
    const okService = await createService({
      createAndSave: vi.fn().mockResolvedValue({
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
    expect(created).toBeInstanceOf(ExpenseResponseDto);
    expect(created.category?.name).toBe('Moradia');

    const failService = await createService({
      createAndSave: vi.fn().mockRejectedValue(pgError('23503')),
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

    const genericErrorService = await createService({
      createAndSave: vi.fn().mockRejectedValue(new Error('db down')),
    });
    await expect(
      genericErrorService.create({
        description: 'Mercado',
        amountCents: 4990,
        date: '2027-01-10',
        categoryId: '11111111-1111-4111-8111-111111111111',
        paymentMethod: 'PIX',
        type: 'VARIABLE',
      }),
    ).rejects.toThrow('db down');
  });

  it('updates an expense and handles 404 / invalid category FK', async () => {
    const okService = await createService({
      updateById: vi.fn().mockResolvedValue({
        id: 'e1',
        description: 'Editado',
        amountCents: 5000,
        date: '2027-01-10',
        categoryId: 'c1',
        paymentMethod: 'PIX',
        type: 'VARIABLE',
      }),
    });
    const updated = await okService.update('e1', { amountCents: 5000 });
    expect(updated).toBeInstanceOf(ExpenseResponseDto);
    expect(updated.category).toBeUndefined();

    const notFoundService = await createService({
      updateById: vi.fn().mockResolvedValue(null),
    });
    await expect(notFoundService.update('e1', { amountCents: 5000 })).rejects.toThrow(
      NotFoundException,
    );

    const fkService = await createService({
      updateById: vi.fn().mockRejectedValue(pgError('23503')),
    });
    await expect(
      fkService.update('e1', { categoryId: '11111111-1111-4111-8111-111111111111' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('deletes an expense or throws 404 when not found', async () => {
    const okService = await createService({
      deleteById: vi.fn().mockResolvedValue(true),
    });
    await expect(okService.remove('e1')).resolves.toBeUndefined();

    const notFoundService = await createService({
      deleteById: vi.fn().mockResolvedValue(false),
    });
    await expect(notFoundService.remove('e1')).rejects.toThrow(NotFoundException);
  });
});
