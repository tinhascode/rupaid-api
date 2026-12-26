import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, Timeout } from '@nestjs/schedule';
import type { Env } from '../../config/env.schema.js';
import { InvestmentsService } from './investments.service.js';

@Injectable()
export class InvestmentsRefreshJob {
  private readonly logger = new Logger(InvestmentsRefreshJob.name);

  constructor(
    private readonly investments: InvestmentsService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @Timeout(1500)
  async warmup(): Promise<void> {
    if (this.config.get('NODE_ENV', { infer: true }) === 'test') return;
    await this.refresh('warmup');
  }

  @Cron('0 */5 * * * *', {
    timeZone: 'America/Sao_Paulo',
    waitForCompletion: true,
  })
  async refreshQuotes(): Promise<void> {
    if (this.config.get('NODE_ENV', { infer: true }) === 'test') return;
    await this.refresh('quotes');
  }

  @Cron('0 15 7 * * *', {
    timeZone: 'America/Sao_Paulo',
    waitForCompletion: true,
  })
  async refreshCvm(): Promise<void> {
    if (this.config.get('NODE_ENV', { infer: true }) === 'test') return;
    try {
      await this.investments.refreshCvm();
      this.logger.log('CVM FII snapshot refreshed');
    } catch (error) {
      this.logger.warn('CVM FII snapshot refresh failed', {
        error: error instanceof Error ? error.message : 'unknown',
      });
    }
  }

  private async refresh(reason: string): Promise<void> {
    try {
      await this.investments.refreshHotSnapshots();
      this.logger.log('Investment snapshots refreshed', { reason });
    } catch (error) {
      this.logger.warn('Investment snapshot refresh failed', {
        reason,
        error: error instanceof Error ? error.message : 'unknown',
      });
    }
  }
}
