import { z } from 'zod';
import { monthParamSchema } from '../../../common/utils/month.js';

export const listExpensesQueryDtoSchema = z.strictObject({
  month: monthParamSchema.optional(),
  categoryId: z.uuid('Invalid category id').optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export type ListExpensesQueryDto = z.infer<typeof listExpensesQueryDtoSchema>;
