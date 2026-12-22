import { z } from 'zod';

export const loginDtoSchema = z.strictObject({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(1),
});

export type LoginDto = z.infer<typeof loginDtoSchema>;
