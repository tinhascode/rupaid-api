import { FileMailTransport, SmtpTransport, type MailTransport } from '@nestjs/mail';
import { mkdirSync } from 'node:fs';
import type { Env } from '../config/env.schema.js';

export function resolveMailTransport(
  env: Pick<Env, 'MAIL_TRANSPORT' | 'SMTP_URL' | 'SMTP_STARTTLS' | 'MAIL_DIRECTORY'>,
): MailTransport {
  const mode = env.MAIL_TRANSPORT ?? (env.SMTP_URL ? 'smtp' : 'file');

  if (mode === 'smtp') {
    if (!env.SMTP_URL) {
      throw new Error('SMTP_URL is required when MAIL_TRANSPORT is "smtp"');
    }
    return new SmtpTransport({
      url: env.SMTP_URL,
      pool: true,
      ...(env.SMTP_STARTTLS ? { startTls: env.SMTP_STARTTLS } : {}),
    });
  }

  mkdirSync(env.MAIL_DIRECTORY, { recursive: true });
  return new FileMailTransport({ directory: env.MAIL_DIRECTORY });
}
