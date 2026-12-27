import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from '../categories/entities/category.entity.js';
import { Expense } from '../expenses/entities/expense.entity.js';
import { Salary } from '../salaries/entities/salary.entity.js';
import { DashboardController } from './dashboard.controller.js';
import { DashboardService } from './dashboard.service.js';
import { DashboardRepository } from './repositories/dashboard.repository.js';

@Module({
  imports: [TypeOrmModule.forFeature([Salary, Category, Expense])],
  controllers: [DashboardController],
  providers: [DashboardRepository, DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}
