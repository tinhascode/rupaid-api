import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { describe, expect, it, vi } from 'vitest';
import { PaymentMethod } from '../entities/payment-method.entity.js';
import { PaymentMethodsRepository } from './payment-methods.repository.js';

describe('PaymentMethodsRepository', () => {
  it('lists payment methods ordered by name', async () => {
    const find = vi.fn().mockResolvedValue([]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        PaymentMethodsRepository,
        {
          provide: getRepositoryToken(PaymentMethod),
          useValue: { find },
        },
      ],
    }).compile();

    const repo = moduleRef.get(PaymentMethodsRepository);

    await repo.findAllOrdered();
    expect(find).toHaveBeenCalledWith({ order: { name: 'ASC' } });
  });
});
