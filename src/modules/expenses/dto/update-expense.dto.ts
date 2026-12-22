import { z } from 'zod';
import { isoDateSchema } from '../../../common/utils/month.js';
import { EXPENSE_TYPES, PAYMENT_METHODS } from '../entities/expense.entity.js';

export const updateExpenseDtoSchema = z
  .strictObject({
    description: z.string().trim().min(1).max(255).optional(),
    amountCents: z.number().int().positive().optional(),
    date: isoDateSchema.optional(),
    categoryId: z.uuid('Invalid category id').optional(),
    paymentMethod: z.enum(PAYMENT_METHODS).optional(),
    type: z.enum(EXPENSE_TYPES).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, 'At least one field must be provided');

export type UpdateExpenseDto = z.infer<typeof updateExpenseDtoSchema>;
