import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { describe, expect, it, vi } from 'vitest';
import { Category } from '../entities/category.entity.js';
import { CategoriesRepository } from './categories.repository.js';

describe('CategoriesRepository', () => {
  it('lists categories ordered by name', async () => {
    const find = vi.fn().mockResolvedValue([]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        CategoriesRepository,
        {
          provide: getRepositoryToken(Category),
          useValue: { find },
        },
      ],
    }).compile();

    const repo = moduleRef.get(CategoriesRepository);

    await repo.findAllOrdered();
    expect(find).toHaveBeenCalledWith({ order: { name: 'ASC' } });
  });
});
