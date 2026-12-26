import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  EXPENSE_RECURRENCES,
  EXPENSE_TYPES,
  type ExpenseRecurrence,
  type ExpenseType,
} from '../entities/expense.entity.js';

export class ExpenseCategorySummaryDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ example: '#EF4444' })
  color: string;
}

export class ExpensePaymentMethodSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'PIX' })
  code: string;

  @ApiProperty({ example: 'Pix' })
  name: string;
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

  @ApiProperty({ format: 'uuid' })
  paymentMethodId: string;

  @ApiProperty({ enum: EXPENSE_TYPES })
  type: ExpenseType;

  @ApiProperty({ enum: EXPENSE_RECURRENCES })
  recurrence: ExpenseRecurrence;

  @ApiProperty({ example: '2027-03-20', nullable: true })
  cancelledAt: string | null;

  @ApiPropertyOptional({ example: '2027-02-13' })
  occurrenceDate?: string;

  @ApiPropertyOptional({ example: 1000 })
  monthAmountCents?: number;

  @ApiPropertyOptional({ type: ExpenseCategorySummaryDto })
  category?: ExpenseCategorySummaryDto;

  @ApiPropertyOptional({ type: ExpensePaymentMethodSummaryDto })
  paymentMethod?: ExpensePaymentMethodSummaryDto;
}
