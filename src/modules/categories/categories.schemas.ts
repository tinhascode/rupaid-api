import { z } from 'zod';

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a 6-digit hex code like #3B82F6');

export const categoryIdParamSchema = z.uuid('Invalid category id');

export const createCategorySchema = z.object({
  name: z.string().trim().min(1).max(100),
  color: hexColorSchema,
  monthlyLimitCents: z.number().int().positive().nullable().optional(),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;

export const updateCategorySchema = createCategorySchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, 'At least one field must be provided');

export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
