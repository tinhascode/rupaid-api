import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { monthToFirstDay, nextMonthFirstDay } from '../../../common/utils/month.js';
import type { CreateExpenseDto } from '../dto/create-expense.dto.js';
import type { ListExpensesQueryDto } from '../dto/list-expenses-query.dto.js';
import type { UpdateExpenseDto } from '../dto/update-expense.dto.js';
import { Expense } from '../entities/expense.entity.js';

@Injectable()
export class ExpensesRepository {
  constructor(
    @InjectRepository(Expense) private readonly expenses: Repository<Expense>,
  ) {}

  findFiltered(query: ListExpensesQueryDto): Promise<Expense[]> {
    const qb = this.expenses
      .createQueryBuilder('expense')
      .leftJoinAndSelect('expense.category', 'category')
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

  async createAndSave(dto: CreateExpenseDto): Promise<Expense> {
    const saved = await this.expenses.save(this.expenses.create(dto));
    const full = await this.expenses.findOne({
      where: { id: saved.id },
      relations: { category: true },
    });
    return full ?? saved;
  }

  async updateById(id: string, dto: UpdateExpenseDto): Promise<Expense | null> {
    const result = await this.expenses.update({ id }, dto);
    if (!result.affected) return null;
    return this.expenses.findOne({
      where: { id },
      relations: { category: true },
    });
  }

  async deleteById(id: string): Promise<boolean> {
    const result = await this.expenses.delete({ id });
    return Boolean(result.affected);
  }
}
