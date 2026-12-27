import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { DashboardModule } from '../dashboard/dashboard.module.js';
import { Expense } from '../expenses/entities/expense.entity.js';
import { EvolutionClient } from './clients/evolution.client.js';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsJob } from './notifications.job.js';
import { NotificationsService } from './notifications.service.js';
import { WeeklyExpensesRepository } from './repositories/weekly-expenses.repository.js';
import { BirthdayMail, SummaryMail } from './summary.mail.js';

@Module({
  imports: [AuthModule, DashboardModule, TypeOrmModule.forFeature([Expense])],
  controllers: [NotificationsController],
  providers: [
    EvolutionClient,
    WeeklyExpensesRepository,
    SummaryMail,
    BirthdayMail,
    NotificationsService,
    NotificationsJob,
  ],
})
export class NotificationsModule {}
