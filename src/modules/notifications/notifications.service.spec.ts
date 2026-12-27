import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { Mailer } from '@nestjs/mail';
import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import { UsersRepository } from '../auth/repositories/users.repository.js';
import { DashboardService } from '../dashboard/dashboard.service.js';
import { EvolutionApiError, EvolutionClient } from './clients/evolution.client.js';
import { NotificationsService } from './notifications.service.js';
import { WeeklyExpensesRepository } from './repositories/weekly-expenses.repository.js';
import { BirthdayMail, SummaryMail } from './summary.mail.js';

describe('NotificationsService', () => {
  const dashboard = {
    month: '2026-12',
    salary: { grossCents: 1, netCents: 1, discountsCents: 0 },
    summary: { totalSpentCents: 0, balanceCents: 1, committedPercent: 0 },
    byCategory: [],
    byType: { fixedCents: 0, variableCents: 0, fixedPercent: 0, variablePercent: 0 },
    comparisonWithPreviousMonth: {
      previousMonth: '2026-11',
      previousTotalSpentCents: 0,
      diffCents: 0,
      diffPercent: null,
    },
  };

  async function setup(options: {
    phone?: string | null;
    channel?: 'WHATSAPP' | 'EMAIL' | 'BOTH';
    frequency?: 'WEEKLY' | 'MONTHLY';
    sendText?: ReturnType<typeof vi.fn>;
    sendMail?: ReturnType<typeof vi.fn>;
  }) {
    const sendText = options.sendText ?? vi.fn().mockResolvedValue(undefined);
    const sendMail = options.sendMail ?? vi.fn().mockResolvedValue(undefined);
    const moduleRef = await Test.createTestingModule({
      providers: [
        NotificationsService,
        {
          provide: UsersRepository,
          useValue: {
            findProfileById: vi.fn().mockResolvedValue({
              id: 'u1',
              email: 'me@example.com',
              cpf: null,
              phone: options.phone === undefined ? '5511987654321' : options.phone,
              birthDate: null,
              notifyChannel: options.channel ?? 'WHATSAPP',
              summaryFrequency: options.frequency ?? 'WEEKLY',
            }),
            listProfiles: vi.fn().mockResolvedValue([]),
            listProfilesByFrequency: vi.fn().mockResolvedValue([]),
          },
        },
        {
          provide: DashboardService,
          useValue: { getMonthlyDashboard: vi.fn().mockResolvedValue(dashboard) },
        },
        {
          provide: WeeklyExpensesRepository,
          useValue: { listInRange: vi.fn().mockResolvedValue([]) },
        },
        { provide: EvolutionClient, useValue: { sendText } },
        { provide: Mailer, useValue: { send: sendMail } },
      ],
    }).compile();

    return { service: moduleRef.get(NotificationsService), sendText, sendMail };
  }

  it('sends the weekly summary to the profile phone', async () => {
    const { service, sendText, sendMail } = await setup({});
    await expect(service.sendWeeklySummary('u1')).resolves.toEqual({
      sent: true,
      channel: 'WHATSAPP',
      frequency: 'WEEKLY',
      phone: '5511987654321',
      email: null,
    });
    expect(sendText).toHaveBeenCalledOnce();
    expect(sendText.mock.calls[0][0]).toBe('5511987654321');
    expect(sendText.mock.calls[0][1]).toContain('Resumo semanal');
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('sends email when the profile chooses EMAIL, even without phone', async () => {
    const { service, sendText, sendMail } = await setup({
      phone: null,
      channel: 'EMAIL',
      frequency: 'MONTHLY',
    });
    await expect(service.sendWeeklySummary('u1')).resolves.toMatchObject({
      channel: 'EMAIL',
      frequency: 'MONTHLY',
      email: 'me@example.com',
      phone: null,
    });
    expect(sendMail).toHaveBeenCalledWith(SummaryMail, {
      to: 'me@example.com',
      data: expect.objectContaining({ title: 'Resumo mensal' }),
    });
    expect(sendText).not.toHaveBeenCalled();
  });

  it('sends both channels when the profile chooses BOTH', async () => {
    const { service, sendText, sendMail } = await setup({ channel: 'BOTH' });
    await service.sendWeeklySummary('u1');
    expect(sendMail).toHaveBeenCalledOnce();
    expect(sendText).toHaveBeenCalledOnce();
  });

  it('rejects WhatsApp without phone and maps delivery failures to 503', async () => {
    const missingPhone = await setup({ phone: null });
    await expect(missingPhone.service.sendWeeklySummary('u1')).rejects.toBeInstanceOf(
      BadRequestException,
    );

    const unavailable = await setup({
      sendText: vi.fn().mockRejectedValue(new EvolutionApiError('down', 503)),
    });
    await expect(unavailable.service.sendWeeklySummary('u1')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );

    const mailDown = await setup({
      channel: 'EMAIL',
      sendMail: vi.fn().mockRejectedValue(new Error('smtp down')),
    });
    await expect(mailDown.service.sendWeeklySummary('u1')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('keeps birthday mail class available for the mailer', () => {
    expect(BirthdayMail).toBeDefined();
  });
});
