import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { describe, expect, it, vi } from 'vitest';
import { Category } from '../entities/category.entity.js';
import { CategoriesRepository } from './categories.repository.js';

describe('CategoriesRepository', () => {
  it('lists ordered, creates, updates, and deletes categories via TypeORM repository', async () => {
    const find = vi.fn().mockResolvedValue([]);
    const create = vi.fn((data: unknown) => data);
    const save = vi.fn().mockResolvedValue({
      id: 'c1',
      name: 'Lazer',
      color: '#10B981',
      monthlyLimitCents: null,
    });
    const update = vi
      .fn()
      .mockResolvedValueOnce({ affected: 1 })
      .mockResolvedValueOnce({ affected: 0 });
    const findOneBy = vi.fn().mockResolvedValue({
      id: 'c1',
      name: 'Casa',
      color: '#3B82F6',
      monthlyLimitCents: 100_000,
    });
    const del = vi
      .fn()
      .mockResolvedValueOnce({ affected: 1 })
      .mockResolvedValueOnce({ affected: 0 });

    const moduleRef = await Test.createTestingModule({
      providers: [
        CategoriesRepository,
        {
          provide: getRepositoryToken(Category),
          useValue: { find, create, save, update, findOneBy, delete: del },
        },
      ],
    }).compile();

    const repo = moduleRef.get(CategoriesRepository);

    await repo.findAllOrdered();
    expect(find).toHaveBeenCalledWith({ order: { name: 'ASC' } });

    await repo.createAndSave({ name: 'Lazer', color: '#10B981' });
    expect(create).toHaveBeenCalledWith({
      name: 'Lazer',
      color: '#10B981',
      monthlyLimitCents: null,
    });

    expect(await repo.updateById('c1', { name: 'Casa' })).toMatchObject({ name: 'Casa' });
    expect(await repo.updateById('missing', { name: 'Casa' })).toBeNull();

    expect(await repo.deleteById('c1')).toBe(true);
    expect(await repo.deleteById('missing')).toBe(false);
  });
});
