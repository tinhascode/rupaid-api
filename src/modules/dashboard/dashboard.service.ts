import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  monthToFirstDay,
  nextMonthFirstDay,
  previousMonth,
} from '../../common/utils/month.js';
import { Category } from '../categories/entities/category.entity.js';
import { Expense, type ExpenseType } from '../expenses/entities/expense.entity.js';
import { Salary } from '../salaries/entities/salary.entity.js';
import {
  calculateDashboardMetrics,
  type DashboardResponse,
} from './dashboard.calculator.js';

interface CategorySumRow {
  categoryId: string;
  totalCents: string;
}

interface TypeSumRow {
  type: ExpenseType;
  totalCents: string;
}

interface TotalSumRow {
  totalCents: string | null;
}

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Salary) private readonly salaries: Repository<Salary>,
    @InjectRepository(Category) private readonly categories: Repository<Category>,
    @InjectRepository(Expense) private readonly expenses: Repository<Expense>,
  ) {}

  async getMonthlyDashboard(month: string): Promise<DashboardResponse> {
    const startDate = monthToFirstDay(month);
    const endDate = nextMonthFirstDay(month);
    const prevMonth = previousMonth(month);
    const prevStartDate = monthToFirstDay(prevMonth);

    const [salary, categories, categoryRows, typeRows, prevTotalRow] =
      await Promise.all([
        this.salaries.findOneBy({ month: startDate }),
        this.categories.find({ order: { name: 'ASC' } }),
        this.expenses
          .createQueryBuilder('expense')
          .select('expense.category_id', 'categoryId')
          .addSelect('COALESCE(SUM(expense.amount_cents), 0)', 'totalCents')
          .where('expense.date >= :startDate AND expense.date < :endDate', {
            startDate,
            endDate,
          })
          .groupBy('expense.category_id')
          .getRawMany<CategorySumRow>(),
        this.expenses
          .createQueryBuilder('expense')
          .select('expense.type', 'type')
          .addSelect('COALESCE(SUM(expense.amount_cents), 0)', 'totalCents')
          .where('expense.date >= :startDate AND expense.date < :endDate', {
            startDate,
            endDate,
          })
          .groupBy('expense.type')
          .getRawMany<TypeSumRow>(),
        this.expenses
          .createQueryBuilder('expense')
          .select('COALESCE(SUM(expense.amount_cents), 0)', 'totalCents')
          .where('expense.date >= :prevStartDate AND expense.date < :startDate', {
            prevStartDate,
            startDate,
          })
          .getRawOne<TotalSumRow>(),
      ]);

    return calculateDashboardMetrics({
      month,
      previousMonth: prevMonth,
      salary: salary
        ? { grossCents: salary.grossCents, netCents: salary.netCents }
        : null,
      categories: categories.map((category) => ({
        id: category.id,
        name: category.name,
        color: category.color,
        monthlyLimitCents: category.monthlyLimitCents,
      })),
      spentByCategory: categoryRows.map((row) => ({
        categoryId: row.categoryId,
        totalCents: Number(row.totalCents ?? 0),
      })),
      spentByType: typeRows.map((row) => ({
        type: row.type,
        totalCents: Number(row.totalCents ?? 0),
      })),
      previousTotalSpentCents: Number(prevTotalRow?.totalCents ?? 0),
    });
  }
}
