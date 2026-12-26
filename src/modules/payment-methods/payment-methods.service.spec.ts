import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import { PaymentMethodResponseDto } from './dto/payment-method-response.dto.js';
import { PaymentMethodsService } from './payment-methods.service.js';
import { PaymentMethodsRepository } from './repositories/payment-methods.repository.js';

describe('PaymentMethodsService', () => {
  it('lists the catalog mapped as PaymentMethodResponseDto', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        PaymentMethodsService,
        {
          provide: PaymentMethodsRepository,
          useValue: {
            findAllOrdered: vi.fn().mockResolvedValue([
              {
                id: 'pm1',
                code: 'PIX',
                name: 'Pix',
                createdAt: new Date(),
                updatedAt: new Date(),
              },
            ]),
          },
        },
      ],
    }).compile();

    const service = moduleRef.get(PaymentMethodsService);
    const result = await service.findAll();
    expect(result[0]).toBeInstanceOf(PaymentMethodResponseDto);
    expect(result).toEqual([{ id: 'pm1', code: 'PIX', name: 'Pix' }]);
  });
});
