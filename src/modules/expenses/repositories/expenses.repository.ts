import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { monthToFirstDay, nextMonthFirstDay } from '../../../common/utils/month.js';
import type { CreateExpenseDto } from '../dto/create-expense.dto.js';
import type { ListExpensesQueryDto } from '../dto/list-expenses-query.dto.js';
import type { UpdateExpenseDto } from '../dto/update-expense.dto.js';
import { Expense } from '../entities/expense.entity.js';

@Injectable()
export class ExpensesRepository {
  private readonly logger = new Logger(ExpensesRepository.name);

  constructor(
    @InjectRepository(Expense) private readonly expenses: Repository<Expense>,
  ) {}

  findFiltered(userId: string, query: ListExpensesQueryDto): Promise<Expense[]> {
    this.logger.debug('Querying filtered expenses', {
      userId,
      month: query.month ?? null,
      categoryId: query.categoryId ?? null,
      limit: query.limit,
    });

    const qb = this.expenses
      .createQueryBuilder('expense')
      .leftJoinAndSelect('expense.category', 'category')
      .leftJoinAndSelect('expense.paymentMethod', 'paymentMethod')
      .where('expense.userId = :userId', { userId })
      .orderBy('expense.date', 'DESC')
      .addOrderBy('expense.createdAt', 'DESC')
      .take(query.limit);

    if (query.month) {
      qb.andWhere('expense.date >= :startDate AND expense.date < :endDate', {
        startDate: monthToFirstDay(query.month),
        endDate: nextMonthFirstDay(query.month),
      });
    }

    if (query.categoryId) {
      qb.andWhere('expense.categoryId = :categoryId', {
        categoryId: query.categoryId,
      });
    }

    return qb.getMany();
  }

  async createAndSave(userId: string, dto: CreateExpenseDto): Promise<Expense> {
    this.logger.debug('Inserting expense', {
      userId,
      categoryId: dto.categoryId,
      paymentMethodId: dto.paymentMethodId,
      date: dto.date,
      amountCents: dto.amountCents,
    });
    const saved = await this.expenses.save(this.expenses.create({ ...dto, userId }));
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
