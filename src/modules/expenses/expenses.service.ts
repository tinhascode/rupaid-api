import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isPgForeignKeyViolation } from '../../common/errors/pg-errors.js';
import { monthToFirstDay, nextMonthFirstDay } from '../../common/utils/month.js';
import {
  Expense,
  type ExpenseType,
  type PaymentMethod,
} from './entities/expense.entity.js';
import type {
  CreateExpenseInput,
  ListExpensesQuery,
  UpdateExpenseInput,
} from './expenses.schemas.js';

export interface ExpenseResponse {
  id: string;
  description: string;
  amountCents: number;
  date: string;
  categoryId: string;
  paymentMethod: PaymentMethod;
  type: ExpenseType;
  category?: {
    id: string;
    name: string;
    color: string;
  };
}

@Injectable()
export class ExpensesService {
  constructor(
    @InjectRepository(Expense) private readonly expenses: Repository<Expense>,
  ) {}

  async findAll(query: ListExpensesQuery): Promise<ExpenseResponse[]> {
    const qb = this.expenses
      .createQueryBuilder('expense')
      .leftJoinAndSelect('expense.category', 'category')
      .orderBy('expense.date', 'DESC')
      .addOrderBy('expense.createdAt', 'DESC');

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

    const rows = await qb.getMany();
    return rows.map((row) => this.toResponse(row));
  }

  async create(input: CreateExpenseInput): Promise<ExpenseResponse> {
    try {
      const saved = await this.expenses.save(this.expenses.create(input));
      const full = await this.expenses.findOne({
        where: { id: saved.id },
        relations: { category: true },
      });
      return this.toResponse(full ?? saved);
    } catch (error) {
      if (isPgForeignKeyViolation(error)) {
        throw new NotFoundException('Category not found');
      }
      throw error;
    }
  }

  async update(id: string, input: UpdateExpenseInput): Promise<ExpenseResponse> {
    try {
      const result = await this.expenses.update({ id }, input);
      if (!result.affected) {
        throw new NotFoundException('Expense not found');
      }
      const updated = await this.expenses.findOne({
        where: { id },
        relations: { category: true },
      });
      if (!updated) {
        throw new NotFoundException('Expense not found');
      }
      return this.toResponse(updated);
    } catch (error) {
      if (isPgForeignKeyViolation(error)) {
        throw new NotFoundException('Category not found');
      }
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    const result = await this.expenses.delete({ id });
    if (!result.affected) {
      throw new NotFoundException('Expense not found');
    }
  }

  private toResponse(expense: Expense): ExpenseResponse {
    return {
      id: expense.id,
      description: expense.description,
      amountCents: expense.amountCents,
      date: expense.date,
      categoryId: expense.categoryId,
      paymentMethod: expense.paymentMethod,
      type: expense.type,
      category: expense.category
        ? {
            id: expense.category.id,
            name: expense.category.name,
            color: expense.category.color,
          }
        : undefined,
    };
  }
}
