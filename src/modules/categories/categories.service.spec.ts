import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import { CategoriesService } from './categories.service.js';
import { CategoryResponseDto } from './dto/category-response.dto.js';
import { CategoriesRepository } from './repositories/categories.repository.js';

describe('CategoriesService', () => {
  it('lists the catalog mapped as CategoryResponseDto', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        CategoriesService,
        {
          provide: CategoriesRepository,
          useValue: {
            findAllOrdered: vi.fn().mockResolvedValue([
              {
                id: 'c1',
                name: 'Alimentacao',
                color: '#EF4444',
                createdAt: new Date(),
                updatedAt: new Date(),
              },
            ]),
          },
        },
      ],
    }).compile();

    const service = moduleRef.get(CategoriesService);
    const result = await service.findAll();
    expect(result[0]).toBeInstanceOf(CategoryResponseDto);
    expect(result).toEqual([
      {
        id: 'c1',
        name: 'Alimentacao',
        color: '#EF4444',
      },
    ]);
  });
});
