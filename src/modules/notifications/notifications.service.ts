import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Mailer } from '@nestjs/mail';
import type {
  NotifyChannel,
  SummaryFrequency,
} from '../auth/entities/user.entity.js';
import { UsersRepository } from '../auth/repositories/users.repository.js';
import type { UserProfile } from '../users/mappers/profile.mapper.js';
import { DashboardService } from '../dashboard/dashboard.service.js';
import { EvolutionApiError, EvolutionClient } from './clients/evolution.client.js';
import { WeeklyExpensesRepository } from './repositories/weekly-expenses.repository.js';
import { BirthdayMail, SummaryMail } from './summary.mail.js';
import {
  currentMonthRange,
  currentWeekRange,
  isBirthdayOn,
  monthFromIsoDate,
  todayIso,
} from './week.js';
import {
  buildBirthdayMessage,
  buildSummaryMessage,
  buildSummaryView,
} from './weekly-summary.js';

export interface SummarySendResult {
  sent: true;
  channel: NotifyChannel;
  frequency: SummaryFrequency;
  phone: string | null;
  email: string | null;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly dashboardService: DashboardService,
    private readonly weeklyExpenses: WeeklyExpensesRepository,
    private readonly evolution: EvolutionClient,
    private readonly mailer: Mailer,
  ) {}

  async sendWeeklySummary(userId: string): Promise<SummarySendResult> {
    return this.sendSummary(userId);
  }

  async sendSummary(userId: string): Promise<SummarySendResult> {
    const user = await this.requireProfile(userId);
    this.assertChannelReady(user);

    const frequency = user.summaryFrequency;
    const range =
      frequency === 'MONTHLY' ? currentMonthRange() : currentWeekRange();
    const month = monthFromIsoDate(todayIso());
    const [dashboard, expenses] = await Promise.all([
      this.dashboardService.getMonthlyDashboard(userId, month),
      this.weeklyExpenses.listInRange(userId, range.start, range.end),
    ]);

    const input = {
      frequency,
      start: range.start,
      end: range.end,
      birthDate: user.birthDate,
      dashboard,
      expenses,
    };

    await this.deliver(user, {
      whatsapp: buildSummaryMessage(input),
      mail: { kind: 'summary', view: buildSummaryView(input) },
    });

    this.logger.log('Summary sent', {
      userId,
      channel: user.notifyChannel,
      frequency,
    });

    return this.toResult(user);
  }

  async sendWeeklySummaries(): Promise<void> {
    await this.sendScheduledSummaries('WEEKLY');
  }

  async sendMonthlySummaries(): Promise<void> {
    await this.sendScheduledSummaries('MONTHLY');
  }

  async sendBirthdayGreetings(): Promise<void> {
    const today = todayIso();
    const users = await this.usersRepository.listProfiles();

    for (const user of users) {
      if (!isBirthdayOn(user.birthDate, today)) continue;
      try {
        this.assertChannelReady(user);
        await this.deliver(user, {
          whatsapp: buildBirthdayMessage(),
          mail: { kind: 'birthday' },
        });
        this.logger.log('Birthday greeting sent', {
          userId: user.id,
          channel: user.notifyChannel,
        });
      } catch (error) {
        this.logger.warn('Birthday greeting failed', {
          userId: user.id,
          error: error instanceof Error ? error.message : 'unknown',
        });
      }
    }
  }

  private async sendScheduledSummaries(frequency: SummaryFrequency): Promise<void> {
    const users = await this.usersRepository.listProfilesByFrequency(frequency);
    for (const user of users) {
      try {
        await this.sendSummary(user.id);
      } catch (error) {
        this.logger.warn('Scheduled summary failed', {
          userId: user.id,
          frequency,
          error: error instanceof Error ? error.message : 'unknown',
        });
      }
    }
  }

  private async requireProfile(userId: string): Promise<UserProfile> {
    const user = await this.usersRepository.findProfileById(userId);
    if (!user) {
      throw new BadRequestException('Perfil nao encontrado');
    }
    return user;
  }

  private assertChannelReady(user: UserProfile): void {
    if (this.wantsWhatsApp(user.notifyChannel) && !user.phone) {
      throw new BadRequestException(
        'Cadastre um telefone no perfil para receber o resumo no WhatsApp',
      );
    }
  }

  private wantsWhatsApp(channel: NotifyChannel): boolean {
    return channel === 'WHATSAPP' || channel === 'BOTH';
  }

  private wantsEmail(channel: NotifyChannel): boolean {
    return channel === 'EMAIL' || channel === 'BOTH';
  }

  private toResult(user: UserProfile): SummarySendResult {
    return {
      sent: true,
      channel: user.notifyChannel,
      frequency: user.summaryFrequency,
      phone: this.wantsWhatsApp(user.notifyChannel) ? user.phone : null,
      email: this.wantsEmail(user.notifyChannel) ? user.email : null,
    };
  }

  private async deliver(
    user: UserProfile,
    payload: {
      whatsapp: string;
      mail: { kind: 'summary'; view: ReturnType<typeof buildSummaryView> } | { kind: 'birthday' };
    },
  ): Promise<void> {
    if (this.wantsEmail(user.notifyChannel)) {
      await this.deliverEmail(user.email, payload.mail);
    }
    if (this.wantsWhatsApp(user.notifyChannel) && user.phone) {
      await this.deliverWhatsApp(user.phone, payload.whatsapp);
    }
  }

  private async deliverEmail(
    email: string,
    mail: { kind: 'summary'; view: ReturnType<typeof buildSummaryView> } | { kind: 'birthday' },
  ): Promise<void> {
    try {
      if (mail.kind === 'birthday') {
        await this.mailer.send(BirthdayMail, { to: email });
        return;
      }
      await this.mailer.send(SummaryMail, { to: email, data: mail.view });
    } catch (error) {
      this.logger.warn('Summary email failed', {
        error: error instanceof Error ? error.message : 'unknown',
      });
      throw new ServiceUnavailableException('Nao foi possivel enviar o e-mail');
    }
  }

  private async deliverWhatsApp(phone: string, text: string): Promise<void> {
    try {
      await this.evolution.sendText(phone, text);
    } catch (error) {
      if (error instanceof EvolutionApiError || error instanceof TypeError) {
        throw new ServiceUnavailableException('Evolution API indisponivel');
      }
      throw error;
    }
  }
}
