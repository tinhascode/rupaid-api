import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import { CategoriesService } from './categories.service.js';
import { Category } from './entities/category.entity.js';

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
          provide: getRepositoryToken(Category),
          useValue: {
            find: vi.fn(),
            create: vi.fn((data: unknown) => data),
            save: vi.fn(),
            update: vi.fn(),
            findOneBy: vi.fn(),
            delete: vi.fn(),
            ...repoOverrides,
          },
        },
      ],
    }).compile();

    return moduleRef.get(CategoriesService);
  }

  it('lists categories ordered by name and strips internal timestamps', async () => {
    const find = vi.fn().mockResolvedValue([
      {
        id: 'c1',
        name: 'Alimentacao',
        color: '#EF4444',
        monthlyLimitCents: 100_000,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
    const service = await createService({ find });

    const result = await service.findAll();
    expect(find).toHaveBeenCalledWith({ order: { name: 'ASC' } });
    expect(result).toEqual([
      {
        id: 'c1',
        name: 'Alimentacao',
        color: '#EF4444',
        monthlyLimitCents: 100_000,
      },
    ]);
  });

  it('creates a category defaulting monthlyLimitCents to null when omitted', async () => {
    const save = vi.fn().mockResolvedValue({
      id: 'c1',
      name: 'Lazer',
      color: '#10B981',
      monthlyLimitCents: null,
    });
    const service = await createService({ save });

    const result = await service.create({ name: 'Lazer', color: '#10B981' });
    expect(result).toEqual({
      id: 'c1',
      name: 'Lazer',
      color: '#10B981',
      monthlyLimitCents: null,
    });
  });

  it('throws 409 Conflict when creating a category with a duplicate name', async () => {
    const service = await createService({
      save: vi.fn().mockRejectedValue(pgError('23505')),
    });

    await expect(
      service.create({ name: 'Moradia', color: '#3B82F6' }),
    ).rejects.toThrow(ConflictException);
  });

  it('updates an existing category and maps duplicate name to 409 Conflict', async () => {
    const service = await createService({
      update: vi.fn().mockResolvedValue({ affected: 1 }),
      findOneBy: vi.fn().mockResolvedValue({
        id: 'c1',
        name: 'Casa',
        color: '#3B82F6',
        monthlyLimitCents: 250_000,
      }),
    });

    const updated = await service.update('c1', { name: 'Casa', monthlyLimitCents: 250_000 });
    expect(updated.name).toBe('Casa');
    expect(updated.monthlyLimitCents).toBe(250_000);

    const conflictService = await createService({
      update: vi.fn().mockRejectedValue(pgError('23505')),
    });
    await expect(conflictService.update('c1', { name: 'Duplicado' })).rejects.toThrow(
      ConflictException,
    );
  });

  it('throws 404 NotFound when updating a non-existent category', async () => {
    const service = await createService({
      update: vi.fn().mockResolvedValue({ affected: 0 }),
    });

    await expect(
      service.update('11111111-1111-4111-8111-111111111111', { name: 'Novo' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('deletes a category or throws 404 / 409 when missing or referenced by expenses', async () => {
    const okService = await createService({
      delete: vi.fn().mockResolvedValue({ affected: 1 }),
    });
    await expect(okService.remove('c1')).resolves.toBeUndefined();

    const notFoundService = await createService({
      delete: vi.fn().mockResolvedValue({ affected: 0 }),
    });
    await expect(notFoundService.remove('c1')).rejects.toThrow(NotFoundException);

    const conflictService = await createService({
      delete: vi.fn().mockRejectedValue(pgError('23503')),
    });
    await expect(conflictService.remove('c1')).rejects.toThrow(ConflictException);
  });
});
