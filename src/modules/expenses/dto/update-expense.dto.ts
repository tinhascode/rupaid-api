import { z } from 'zod';
import { isoDateSchema } from '../../../common/utils/month.js';
import { EXPENSE_RECURRENCES, EXPENSE_TYPES } from '../entities/expense.entity.js';

export const updateExpenseDtoSchema = z
  .strictObject({
    description: z.string().trim().min(1).max(255).optional(),
    amountCents: z.number().int().positive().optional(),
    date: isoDateSchema.optional(),
    categoryId: z.uuid('Invalid category id').optional(),
    paymentMethodId: z.uuid('Invalid payment method id').optional(),
    type: z.enum(EXPENSE_TYPES).optional(),
    recurrence: z.enum(EXPENSE_RECURRENCES).optional(),
    cancelledAt: isoDateSchema.nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, 'At least one field must be provided');

export type UpdateExpenseDto = z.infer<typeof updateExpenseDtoSchema>;
