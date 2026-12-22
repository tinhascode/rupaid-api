import { z } from 'zod';

export const upsertSalarySchema = z
  .object({
    grossCents: z.number().int().positive(),
    netCents: z.number().int().positive(),
  })
  .refine((data) => data.netCents <= data.grossCents, {
    message: 'netCents cannot exceed grossCents',
    path: ['netCents'],
  });

export type UpsertSalaryInput = z.infer<typeof upsertSalarySchema>;
