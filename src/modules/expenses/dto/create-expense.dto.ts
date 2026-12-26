import { z } from 'zod';
import { isoDateSchema } from '../../../common/utils/month.js';
import { EXPENSE_RECURRENCES, EXPENSE_TYPES } from '../entities/expense.entity.js';

export const expenseIdParamSchema = z.uuid('Invalid expense id');

export const createExpenseDtoSchema = z.strictObject({
  description: z.string().trim().min(1).max(255),
  amountCents: z.number().int().positive(),
  date: isoDateSchema,
  categoryId: z.uuid('Invalid category id'),
  paymentMethodId: z.uuid('Invalid payment method id'),
  type: z.enum(EXPENSE_TYPES),
  recurrence: z.enum(EXPENSE_RECURRENCES).default('NONE'),
});

export type CreateExpenseDto = z.infer<typeof createExpenseDtoSchema>;
