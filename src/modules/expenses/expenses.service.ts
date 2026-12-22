import { Injectable, NotFoundException } from '@nestjs/common';
import { isPgForeignKeyViolation } from '../../common/errors/pg-errors.js';
import type { CreateExpenseDto } from './dto/create-expense.dto.js';
import type { ExpenseResponseDto } from './dto/expense-response.dto.js';
import type { ListExpensesQueryDto } from './dto/list-expenses-query.dto.js';
import type { UpdateExpenseDto } from './dto/update-expense.dto.js';
import { ExpenseMapper } from './mappers/expense.mapper.js';
import { ExpensesRepository } from './repositories/expenses.repository.js';

@Injectable()
export class ExpensesService {
  constructor(private readonly expensesRepository: ExpensesRepository) {}

  async findAll(query: ListExpensesQueryDto): Promise<ExpenseResponseDto[]> {
    const rows = await this.expensesRepository.findFiltered(query);
    return ExpenseMapper.toResponseDtoList(rows);
  }

  async create(dto: CreateExpenseDto): Promise<ExpenseResponseDto> {
    try {
      const created = await this.expensesRepository.createAndSave(dto);
      return ExpenseMapper.toResponseDto(created);
    } catch (error) {
      if (isPgForeignKeyViolation(error)) {
        throw new NotFoundException('Category not found');
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateExpenseDto): Promise<ExpenseResponseDto> {
    try {
      const updated = await this.expensesRepository.updateById(id, dto);
      if (!updated) {
        throw new NotFoundException('Expense not found');
      }
      return ExpenseMapper.toResponseDto(updated);
    } catch (error) {
      if (isPgForeignKeyViolation(error)) {
        throw new NotFoundException('Category not found');
      }
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    const deleted = await this.expensesRepository.deleteById(id);
    if (!deleted) {
      throw new NotFoundException('Expense not found');
    }
  }
}
