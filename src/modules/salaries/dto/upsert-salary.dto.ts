import { z } from 'zod';

export const upsertSalaryDtoSchema = z
  .strictObject({
    grossCents: z.number().int().positive(),
    netCents: z.number().int().positive(),
  })
  .refine((data) => data.netCents <= data.grossCents, {
    message: 'netCents cannot exceed grossCents',
    path: ['netCents'],
  });

export type UpsertSalaryDto = z.infer<typeof upsertSalaryDtoSchema>;
