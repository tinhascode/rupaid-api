import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  EXPENSE_TYPES,
  type ExpenseType,
  PAYMENT_METHODS,
  type PaymentMethod,
} from '../entities/expense.entity.js';

export class ExpenseCategorySummaryDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ example: '#EF4444' })
  color: string;
}

export class ExpenseResponseDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  description: string;

  @ApiProperty()
  amountCents: number;

  @ApiProperty({ example: '2027-01-15' })
  date: string;

  @ApiProperty({ format: 'uuid' })
  categoryId: string;

  @ApiProperty({ enum: PAYMENT_METHODS })
  paymentMethod: PaymentMethod;

  @ApiProperty({ enum: EXPENSE_TYPES })
  type: ExpenseType;

  @ApiPropertyOptional({ type: ExpenseCategorySummaryDto })
  category?: ExpenseCategorySummaryDto;
}
