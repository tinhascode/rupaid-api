import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  TZ: z.string().min(1).default('America/Sao_Paulo'),
  LOG_LEVEL: z.enum(['debug', 'log', 'warn', 'error']).default('log'),
  DATABASE_URL: z.string().min(1),
  DATABASE_SSL: z.stringbool().default(true),
  JWT_SECRET: z.string().min(32),
  JWT_TTL: z.string().min(1).default('7d'),
  JWT_ISSUER: z.string().min(1).default('rupaid-api'),
  JWT_AUDIENCE: z.string().min(1).default('rupaid-client'),
  THROTTLE_TTL_MS: z.coerce.number().int().positive().default(60_000),
  THROTTLE_LIMIT: z.coerce.number().int().positive().default(100),
  CORS_ORIGINS: z.string().default(''),
  API_KEY_COINGECKO: z.string().min(1),
  API_KEY_BRAPIDEV: z.string().min(1),
  EVOLUTION_API_BASE_URL: z.url().default('http://localhost:8081'),
  EVOLUTION_API_KEY: z.string().min(1),
  EVOLUTION_INSTANCE: z.string().default(''),
  MAIL_TRANSPORT: z.enum(['file', 'smtp']).optional(),
  SMTP_URL: z.string().default(''),
  SMTP_STARTTLS: z.preprocess(
    (value) => (value === '' || value === undefined ? undefined : value),
    z.enum(['required', 'opportunistic', 'never']).optional(),
  ),
  MAIL_FROM: z.string().min(1).default('Rupaid <noreply@rupaid.local>'),
  MAIL_DIRECTORY: z.string().min(1).default('var/mail'),
});

export type Env = z.infer<typeof envSchema>;
