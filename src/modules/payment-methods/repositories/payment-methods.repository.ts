import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaymentMethod } from '../entities/payment-method.entity.js';

@Injectable()
export class PaymentMethodsRepository {
  private readonly logger = new Logger(PaymentMethodsRepository.name);

  constructor(
    @InjectRepository(PaymentMethod)
    private readonly paymentMethods: Repository<PaymentMethod>,
  ) {}

  findAllOrdered(): Promise<PaymentMethod[]> {
    this.logger.debug('Querying all payment methods ordered by name');
    return this.paymentMethods.find({ order: { name: 'ASC' } });
  }
}
