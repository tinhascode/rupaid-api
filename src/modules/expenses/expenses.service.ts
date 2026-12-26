import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { isPgForeignKeyViolation } from '../../common/errors/pg-errors.js';
import type { CreateExpenseDto } from './dto/create-expense.dto.js';
import type { ExpenseResponseDto } from './dto/expense-response.dto.js';
import type { ListExpensesQueryDto } from './dto/list-expenses-query.dto.js';
import type { UpdateExpenseDto } from './dto/update-expense.dto.js';
import { ExpenseMapper } from './mappers/expense.mapper.js';
import { ExpensesRepository } from './repositories/expenses.repository.js';

@Injectable()
export class ExpensesService {
  private readonly logger = new Logger(ExpensesService.name);

  constructor(private readonly expensesRepository: ExpensesRepository) {}

  async findAll(
    userId: string,
    query: ListExpensesQueryDto,
  ): Promise<ExpenseResponseDto[]> {
    const rows = await this.expensesRepository.findFiltered(userId, query);
    this.logger.debug('Listed expenses', {
      userId,
      month: query.month ?? null,
      categoryId: query.categoryId ?? null,
      limit: query.limit,
      count: rows.length,
    });
    return ExpenseMapper.toResponseDtoList(rows);
  }

  async create(userId: string, dto: CreateExpenseDto): Promise<ExpenseResponseDto> {
    try {
      const created = await this.expensesRepository.createAndSave(userId, dto);
      this.logger.log('Expense created', {
        userId,
        expenseId: created.id,
        categoryId: created.categoryId,
        paymentMethodId: created.paymentMethodId,
        amountCents: created.amountCents,
        date: created.date,
        type: created.type,
      });
      return ExpenseMapper.toResponseDto(created);
    } catch (error) {
      if (isPgForeignKeyViolation(error)) {
        this.logger.warn('Expense creation rejected: unknown category or payment method', {
          userId,
          categoryId: dto.categoryId,
          paymentMethodId: dto.paymentMethodId,
        });
        throw new NotFoundException('Category or payment method not found');
      }
      throw error;
    }
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateExpenseDto,
  ): Promise<ExpenseResponseDto> {
    try {
      const updated = await this.expensesRepository.updateById(userId, id, dto);
      if (!updated) {
        this.logger.warn('Expense not found for update', { userId, expenseId: id });
        throw new NotFoundException('Expense not found');
      }
      this.logger.log('Expense updated', {
        userId,
        expenseId: updated.id,
        updatedFields: Object.keys(dto),
      });
      return ExpenseMapper.toResponseDto(updated);
    } catch (error) {
      if (isPgForeignKeyViolation(error)) {
        this.logger.warn('Expense update rejected: unknown category or payment method', {
          userId,
          expenseId: id,
          categoryId: dto.categoryId,
          paymentMethodId: dto.paymentMethodId,
        });
        throw new NotFoundException('Category or payment method not found');
      }
      throw error;
    }
  }

  async remove(userId: string, id: string): Promise<void> {
    const deleted = await this.expensesRepository.deleteById(userId, id);
    if (!deleted) {
      this.logger.warn('Expense not found for deletion', { userId, expenseId: id });
      throw new NotFoundException('Expense not found');
    }
    this.logger.log('Expense deleted', { userId, expenseId: id });
  }
}
