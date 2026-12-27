import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Expense } from '../../expenses/entities/expense.entity.js';
import { expenseMonthImpact } from '../../expenses/recurrence.js';
import type { WeeklyExpenseItem } from '../weekly-summary.js';
import { monthsInRange } from '../week.js';

@Injectable()
export class WeeklyExpensesRepository {
  private readonly logger = new Logger(WeeklyExpensesRepository.name);

  constructor(
    @InjectRepository(Expense) private readonly expenses: Repository<Expense>,
  ) {}

  async listInRange(
    userId: string,
    start: string,
    end: string,
  ): Promise<WeeklyExpenseItem[]> {
    this.logger.debug('Querying weekly expenses', { userId, start, end });

    const months = monthsInRange(start, end);
    const rangeStart = `${months[0]}-01`;
    const rangeEndMonth = months[months.length - 1];
    const [year, month] = rangeEndMonth.split('-').map(Number);
    const nextMonth = new Date(Date.UTC(year, month, 1));
    const rangeEnd = `${nextMonth.getUTCFullYear()}-${String(nextMonth.getUTCMonth() + 1).padStart(2, '0')}-01`;

    const candidates = await this.expenses
      .createQueryBuilder('expense')
      .leftJoinAndSelect('expense.category', 'category')
      .where('expense.userId = :userId', { userId })
      .andWhere(
        `(
          (expense.recurrence = 'NONE' AND expense.date >= :start AND expense.date <= :end)
          OR (
            expense.recurrence <> 'NONE'
            AND expense.date < :rangeEnd
            AND (expense.cancelledAt IS NULL OR expense.cancelledAt >= :rangeStart)
          )
        )`,
        { start, end, rangeStart, rangeEnd },
      )
      .getMany();

    const items: WeeklyExpenseItem[] = [];

    for (const expense of candidates) {
      if (expense.recurrence === 'NONE') {
        if (expense.date < start || expense.date > end) continue;
        items.push({
          description: expense.description,
          categoryName: expense.category?.name ?? 'Outros',
          occurrenceDate: expense.date,
          amountCents: expense.amountCents,
        });
        continue;
      }

      for (const monthKey of months) {
        const impact = expenseMonthImpact(expense, monthKey);
        if (!impact) continue;
        if (impact.occurrenceDate < start || impact.occurrenceDate > end) continue;
        items.push({
          description: expense.description,
          categoryName: expense.category?.name ?? 'Outros',
          occurrenceDate: impact.occurrenceDate,
          amountCents: impact.monthAmountCents,
        });
      }
    }

    items.sort((a, b) => b.occurrenceDate.localeCompare(a.occurrenceDate));
    return items;
  }
}
