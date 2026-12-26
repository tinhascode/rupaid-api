import { Injectable, Logger } from '@nestjs/common';
import type { PaymentMethodResponseDto } from './dto/payment-method-response.dto.js';
import { PaymentMethodMapper } from './mappers/payment-method.mapper.js';
import { PaymentMethodsRepository } from './repositories/payment-methods.repository.js';

@Injectable()
export class PaymentMethodsService {
  private readonly logger = new Logger(PaymentMethodsService.name);

  constructor(private readonly paymentMethodsRepository: PaymentMethodsRepository) {}

  async findAll(): Promise<PaymentMethodResponseDto[]> {
    const rows = await this.paymentMethodsRepository.findAllOrdered();
    this.logger.debug('Listed payment methods', { count: rows.length });
    return PaymentMethodMapper.toResponseDtoList(rows);
  }
}
