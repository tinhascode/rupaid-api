import { z } from 'zod';
import { hexColorSchema } from './create-category.dto.js';

export const updateCategoryDtoSchema = z
  .strictObject({
    name: z.string().trim().min(1).max(100).optional(),
    color: hexColorSchema.optional(),
    monthlyLimitCents: z.number().int().positive().nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, 'At least one field must be provided');

export type UpdateCategoryDto = z.infer<typeof updateCategoryDtoSchema>;
