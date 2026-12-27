import { FileMailTransport, SmtpTransport } from '@nestjs/mail';
import { describe, expect, it } from 'vitest';
import { resolveMailTransport } from './mail.transport.js';

describe('resolveMailTransport', () => {
  it('uses file transport when SMTP is unset', () => {
    const transport = resolveMailTransport({
      MAIL_DIRECTORY: 'var/mail-test',
      SMTP_URL: '',
    });
    expect(transport).toBeInstanceOf(FileMailTransport);
  });

  it('uses SMTP when a URL is present', () => {
    const transport = resolveMailTransport({
      MAIL_DIRECTORY: 'var/mail-test',
      SMTP_URL: 'smtp://user:pass@localhost:587',
    });
    expect(transport).toBeInstanceOf(SmtpTransport);
  });

  it('accepts Mailpit without STARTTLS', () => {
    const transport = resolveMailTransport({
      MAIL_TRANSPORT: 'smtp',
      MAIL_DIRECTORY: 'var/mail-test',
      SMTP_URL: 'smtp://mail:1025',
      SMTP_STARTTLS: 'never',
    });
    expect(transport).toBeInstanceOf(SmtpTransport);
  });

  it('requires SMTP_URL when MAIL_TRANSPORT is smtp', () => {
    expect(() =>
      resolveMailTransport({
        MAIL_TRANSPORT: 'smtp',
        MAIL_DIRECTORY: 'var/mail-test',
        SMTP_URL: '',
      }),
    ).toThrow('SMTP_URL is required');
  });
});
