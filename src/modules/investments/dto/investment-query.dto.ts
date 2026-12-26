import { z } from 'zod';
import { ASSET_TYPES } from '../investments.constants.js';

export const listInvestmentsQuerySchema = z.strictObject({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  search: z.string().trim().min(1).max(80).optional(),
});

export const listAssetsQuerySchema = listInvestmentsQuerySchema.extend({
  type: z.enum(ASSET_TYPES),
});

export const cryptoIdParamSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9-]+$/, 'Invalid crypto id');

export const tickerParamSchema = z
  .string()
  .trim()
  .min(1)
  .max(20)
  .regex(/^[A-Za-z0-9.^]+$/, 'Invalid ticker')
  .transform((value) => value.toUpperCase());

export type ListInvestmentsQueryDto = z.infer<
  typeof listInvestmentsQuerySchema
>;
export type ListAssetsQueryDto = z.infer<typeof listAssetsQuerySchema>;
