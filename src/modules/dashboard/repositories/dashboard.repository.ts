import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThanOrEqual, Repository } from 'typeorm';
import {
  monthToFirstDay,
  nextMonthFirstDay,
  previousMonth,
} from '../../../common/utils/month.js';
import { Category } from '../../categories/entities/category.entity.js';
import { Expense, type ExpenseType } from '../../expenses/entities/expense.entity.js';
import { expenseMonthImpact } from '../../expenses/recurrence.js';
import { Salary } from '../../salaries/entities/salary.entity.js';
import type { DashboardSnapshot } from '../mappers/dashboard.mapper.js';

interface MonthTotals {
  spentByCategory: Array<{ categoryId: string; totalCents: number }>;
  spentByType: Array<{ type: ExpenseType; totalCents: number }>;
  totalSpentCents: number;
}

@Injectable()
export class DashboardRepository {
  private readonly logger = new Logger(DashboardRepository.name);

  constructor(
    @InjectRepository(Salary) private readonly salaries: Repository<Salary>,
    @InjectRepository(Category) private readonly categories: Repository<Category>,
    @InjectRepository(Expense) private readonly expenses: Repository<Expense>,
  ) {}

  async getMonthlySnapshot(userId: string, month: string): Promise<DashboardSnapshot> {
    this.logger.debug('Querying dashboard snapshot', { userId, month });

    const startDate = monthToFirstDay(month);
    const endDate = nextMonthFirstDay(month);
    const prevMonth = previousMonth(month);
    const prevStartDate = monthToFirstDay(prevMonth);

    const [salary, categories, expenses] = await Promise.all([
      this.salaries.findOne({
        where: { userId, month: LessThanOrEqual(startDate) },
        order: { month: 'DESC' },
      }),
      this.categories.find({ order: { name: 'ASC' } }),
      this.expenses
        .createQueryBuilder('expense')
        .where('expense.userId = :userId', { userId })
        .andWhere(
          `(
            (expense.recurrence = 'NONE' AND expense.date >= :prevStartDate AND expense.date < :endDate)
            OR (
              expense.recurrence <> 'NONE'
              AND expense.date < :endDate
              AND (expense.cancelledAt IS NULL OR expense.cancelledAt >= :prevStartDate)
            )
          )`,
          { prevStartDate, endDate },
        )
        .getMany(),
    ]);

    const current = this.aggregateMonth(expenses, month);
    const previous = this.aggregateMonth(expenses, prevMonth);

    return {
      month,
      previousMonth: prevMonth,
      salary: salary
        ? { grossCents: salary.grossCents, netCents: salary.netCents }
        : null,
      categories: categories.map((category) => ({
        id: category.id,
        name: category.name,
        color: category.color,
        monthlyLimitCents: null,
      })),
      spentByCategory: current.spentByCategory,
      spentByType: current.spentByType,
      previousTotalSpentCents: previous.totalSpentCents,
    };
  }

  private aggregateMonth(expenses: Expense[], month: string): MonthTotals {
    const categoryTotals = new Map<string, number>();
    const typeTotals = new Map<ExpenseType, number>();
    let totalSpentCents = 0;

    for (const expense of expenses) {
      const impact = expenseMonthImpact(expense, month);
      if (!impact) continue;

      totalSpentCents += impact.monthAmountCents;
      categoryTotals.set(
        expense.categoryId,
        (categoryTotals.get(expense.categoryId) ?? 0) + impact.monthAmountCents,
      );
      typeTotals.set(
        expense.type,
        (typeTotals.get(expense.type) ?? 0) + impact.monthAmountCents,
      );
    }

    return {
      spentByCategory: [...categoryTotals.entries()].map(([categoryId, totalCents]) => ({
        categoryId,
        totalCents,
      })),
      spentByType: [...typeTotals.entries()].map(([type, totalCents]) => ({
        type,
        totalCents,
      })),
      totalSpentCents,
    };
  }
}
