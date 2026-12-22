import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { QueryFailedError } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import { CategoriesService } from './categories.service.js';
import { CategoryResponseDto } from './dto/category-response.dto.js';
import { CategoriesRepository } from './repositories/categories.repository.js';

function pgError(code: string) {
  const driverError = Object.assign(new Error('pg error'), { code });
  return new QueryFailedError('SELECT 1', [], driverError);
}

describe('CategoriesService', () => {
  async function createService(repoOverrides: Record<string, unknown>) {
    const moduleRef = await Test.createTestingModule({
      providers: [
        CategoriesService,
        {
          provide: CategoriesRepository,
          useValue: {
            findAllOrdered: vi.fn(),
            createAndSave: vi.fn(),
            updateById: vi.fn(),
            deleteById: vi.fn(),
            ...repoOverrides,
          },
        },
      ],
    }).compile();

    return moduleRef.get(CategoriesService);
  }

  it('lists categories mapped as CategoryResponseDto', async () => {
    const service = await createService({
      findAllOrdered: vi.fn().mockResolvedValue([
        {
          id: 'c1',
          name: 'Alimentacao',
          color: '#EF4444',
          monthlyLimitCents: 100_000,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]),
    });

    const result = await service.findAll();
    expect(result[0]).toBeInstanceOf(CategoryResponseDto);
    expect(result).toEqual([
      {
        id: 'c1',
        name: 'Alimentacao',
        color: '#EF4444',
        monthlyLimitCents: 100_000,
      },
    ]);
  });

  it('creates a category and maps duplicate name (23505) to 409 Conflict', async () => {
    const okService = await createService({
      createAndSave: vi.fn().mockResolvedValue({
        id: 'c1',
        name: 'Lazer',
        color: '#10B981',
        monthlyLimitCents: null,
      }),
    });

    const created = await okService.create({ name: 'Lazer', color: '#10B981' });
    expect(created).toBeInstanceOf(CategoryResponseDto);
    expect(created.monthlyLimitCents).toBeNull();

    const conflictService = await createService({
      createAndSave: vi.fn().mockRejectedValue(pgError('23505')),
    });
    await expect(
      conflictService.create({ name: 'Moradia', color: '#3B82F6' }),
    ).rejects.toThrow(ConflictException);

    const genericErrorService = await createService({
      createAndSave: vi.fn().mockRejectedValue(new Error('db down')),
    });
    await expect(
      genericErrorService.create({ name: 'Moradia', color: '#3B82F6' }),
    ).rejects.toThrow('db down');
  });

  it('updates a category and maps missing (404) or duplicate name (409)', async () => {
    const okService = await createService({
      updateById: vi.fn().mockResolvedValue({
        id: 'c1',
        name: 'Casa',
        color: '#3B82F6',
        monthlyLimitCents: 250_000,
      }),
    });
    const updated = await okService.update('c1', { name: 'Casa' });
    expect(updated).toBeInstanceOf(CategoryResponseDto);
    expect(updated.name).toBe('Casa');

    const missingService = await createService({
      updateById: vi.fn().mockResolvedValue(null),
    });
    await expect(missingService.update('c1', { name: 'Novo' })).rejects.toThrow(
      NotFoundException,
    );

    const conflictService = await createService({
      updateById: vi.fn().mockRejectedValue(pgError('23505')),
    });
    await expect(conflictService.update('c1', { name: 'Dup' })).rejects.toThrow(
      ConflictException,
    );
  });

  it('deletes a category or throws 404 / 409 when missing or referenced by expenses', async () => {
    const okService = await createService({
      deleteById: vi.fn().mockResolvedValue(true),
    });
    await expect(okService.remove('c1')).resolves.toBeUndefined();

    const notFoundService = await createService({
      deleteById: vi.fn().mockResolvedValue(false),
    });
    await expect(notFoundService.remove('c1')).rejects.toThrow(NotFoundException);

    const conflictService = await createService({
      deleteById: vi.fn().mockRejectedValue(pgError('23503')),
    });
    await expect(conflictService.remove('c1')).rejects.toThrow(ConflictException);
  });
});
