import { z } from 'zod';

export const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a 6-digit hex code like #3B82F6');

export const categoryIdParamSchema = z.uuid('Invalid category id');

export const createCategoryDtoSchema = z.strictObject({
  name: z.string().trim().min(1).max(100),
  color: hexColorSchema,
  monthlyLimitCents: z.number().int().positive().nullable().optional(),
});

export type CreateCategoryDto = z.infer<typeof createCategoryDtoSchema>;
