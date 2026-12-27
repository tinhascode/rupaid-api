import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import type { Env } from '../../config/env.schema.js';
import { NotificationsService } from './notifications.service.js';
import { isLastDayOfMonth, todayIso } from './week.js';

@Injectable()
export class NotificationsJob {
  private readonly logger = new Logger(NotificationsJob.name);

  constructor(
    private readonly notifications: NotificationsService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @Cron('0 0 20 * * 0', {
    timeZone: 'America/Sao_Paulo',
    waitForCompletion: true,
  })
  async weeklySummary(): Promise<void> {
    if (this.config.get('NODE_ENV', { infer: true }) === 'test') return;
    this.logger.log('Sending weekly summaries');
    await this.notifications.sendWeeklySummaries();
  }

  @Cron('0 0 20 28-31 * *', {
    timeZone: 'America/Sao_Paulo',
    waitForCompletion: true,
  })
  async monthlySummary(): Promise<void> {
    if (this.config.get('NODE_ENV', { infer: true }) === 'test') return;
    if (!isLastDayOfMonth(todayIso())) return;
    this.logger.log('Sending monthly summaries');
    await this.notifications.sendMonthlySummaries();
  }

  @Cron('0 0 8 * * *', {
    timeZone: 'America/Sao_Paulo',
    waitForCompletion: true,
  })
  async birthdayGreetings(): Promise<void> {
    if (this.config.get('NODE_ENV', { infer: true }) === 'test') return;
    this.logger.log('Sending birthday greetings');
    await this.notifications.sendBirthdayGreetings();
  }
}
