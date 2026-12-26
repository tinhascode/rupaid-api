import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { monthToFirstDay, nextMonthFirstDay } from '../../../common/utils/month.js';
import type { CreateExpenseDto } from '../dto/create-expense.dto.js';
import type { ListExpensesQueryDto } from '../dto/list-expenses-query.dto.js';
import type { UpdateExpenseDto } from '../dto/update-expense.dto.js';
import { Expense } from '../entities/expense.entity.js';
import { expenseMonthImpact, type ExpenseMonthImpact } from '../recurrence.js';

export interface ExpenseMonthRow {
  expense: Expense;
  impact: ExpenseMonthImpact;
}

@Injectable()
export class ExpensesRepository {
  private readonly logger = new Logger(ExpensesRepository.name);

  constructor(
    @InjectRepository(Expense) private readonly expenses: Repository<Expense>,
  ) {}

  findById(userId: string, id: string): Promise<Expense | null> {
    return this.expenses.findOne({
      where: { id, userId },
      relations: { category: true, paymentMethod: true },
    });
  }

  async findFiltered(
    userId: string,
    query: ListExpensesQueryDto,
  ): Promise<Expense[] | ExpenseMonthRow[]> {
    this.logger.debug('Querying filtered expenses', {
      userId,
      month: query.month ?? null,
      categoryId: query.categoryId ?? null,
      limit: query.limit,
    });

    if (!query.month) {
      const qb = this.expenses
        .createQueryBuilder('expense')
        .leftJoinAndSelect('expense.category', 'category')
        .leftJoinAndSelect('expense.paymentMethod', 'paymentMethod')
        .where('expense.userId = :userId', { userId })
        .orderBy('expense.date', 'DESC')
        .addOrderBy('expense.createdAt', 'DESC')
        .take(query.limit);

      if (query.categoryId) {
        qb.andWhere('expense.categoryId = :categoryId', {
          categoryId: query.categoryId,
        });
      }

      return qb.getMany();
    }

    const startDate = monthToFirstDay(query.month);
    const endDate = nextMonthFirstDay(query.month);

    const qb = this.expenses
      .createQueryBuilder('expense')
      .leftJoinAndSelect('expense.category', 'category')
      .leftJoinAndSelect('expense.paymentMethod', 'paymentMethod')
      .where('expense.userId = :userId', { userId })
      .andWhere(
        `(
          (expense.recurrence = 'NONE' AND expense.date >= :startDate AND expense.date < :endDate)
          OR (
            expense.recurrence <> 'NONE'
            AND expense.date < :endDate
            AND (expense.cancelledAt IS NULL OR expense.cancelledAt >= :startDate)
          )
        )`,
        { startDate, endDate },
      );

    if (query.categoryId) {
      qb.andWhere('expense.categoryId = :categoryId', {
        categoryId: query.categoryId,
      });
    }

    const candidates = await qb.getMany();
    const rows: ExpenseMonthRow[] = [];

    for (const expense of candidates) {
      const impact = expenseMonthImpact(expense, query.month);
      if (impact) rows.push({ expense, impact });
    }

    rows.sort((a, b) => {
      const byDate = b.impact.occurrenceDate.localeCompare(a.impact.occurrenceDate);
      if (byDate !== 0) return byDate;
      return b.expense.createdAt.getTime() - a.expense.createdAt.getTime();
    });

    return rows.slice(0, query.limit);
  }

  async createAndSave(userId: string, dto: CreateExpenseDto): Promise<Expense> {
    this.logger.debug('Inserting expense', {
      userId,
      categoryId: dto.categoryId,
      paymentMethodId: dto.paymentMethodId,
      date: dto.date,
      amountCents: dto.amountCents,
      recurrence: dto.recurrence,
    });
    const saved = await this.expenses.save(
      this.expenses.create({ ...dto, userId, cancelledAt: null }),
    );
    const full = await this.expenses.findOne({
      where: { id: saved.id, userId },
      relations: { category: true, paymentMethod: true },
    });
    return full ?? saved;
  }

  async updateById(
    userId: string,
    id: string,
    dto: UpdateExpenseDto,
  ): Promise<Expense | null> {
    this.logger.debug('Updating expense by id', { userId, expenseId: id });
    const result = await this.expenses.update({ id, userId }, dto);
    if (!result.affected) return null;
    return this.expenses.findOne({
      where: { id, userId },
      relations: { category: true, paymentMethod: true },
    });
  }

  async deleteById(userId: string, id: string): Promise<boolean> {
    this.logger.debug('Deleting expense by id', { userId, expenseId: id });
    const result = await this.expenses.delete({ id, userId });
    return Boolean(result.affected);
  }
}
