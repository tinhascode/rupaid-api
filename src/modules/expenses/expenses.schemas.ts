import { z } from 'zod';
import { isoDateSchema, monthParamSchema } from '../../common/utils/month.js';
import { EXPENSE_TYPES, PAYMENT_METHODS } from './entities/expense.entity.js';

export const expenseIdParamSchema = z.uuid('Invalid expense id');

export const listExpensesQuerySchema = z.object({
  month: monthParamSchema.optional(),
  categoryId: z.uuid('Invalid category id').optional(),
});

export type ListExpensesQuery = z.infer<typeof listExpensesQuerySchema>;

export const createExpenseSchema = z.object({
  description: z.string().trim().min(1).max(255),
  amountCents: z.number().int().positive(),
  date: isoDateSchema,
  categoryId: z.uuid('Invalid category id'),
  paymentMethod: z.enum(PAYMENT_METHODS),
  type: z.enum(EXPENSE_TYPES),
});

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;

export const updateExpenseSchema = createExpenseSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, 'At least one field must be provided');

export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>;
