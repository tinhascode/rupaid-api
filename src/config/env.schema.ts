import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1),
  DATABASE_SSL: z.stringbool().default(true),
  JWT_SECRET: z.string().min(32),
  JWT_TTL: z.string().min(1).default('7d'),
  CORS_ORIGINS: z.string().default(''),
});

export type Env = z.infer<typeof envSchema>;
