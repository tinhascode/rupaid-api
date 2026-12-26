import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { isPgForeignKeyViolation } from '../../common/errors/pg-errors.js';
import type { CreateExpenseDto } from './dto/create-expense.dto.js';
import type { ExpenseResponseDto } from './dto/expense-response.dto.js';
import type { ListExpensesQueryDto } from './dto/list-expenses-query.dto.js';
import type { UpdateExpenseDto } from './dto/update-expense.dto.js';
import type { Expense } from './entities/expense.entity.js';
import { ExpenseMapper } from './mappers/expense.mapper.js';
import { expenseMonthImpact } from './recurrence.js';
import {
  type ExpenseMonthRow,
  ExpensesRepository,
} from './repositories/expenses.repository.js';

function isMonthRow(row: Expense | ExpenseMonthRow): row is ExpenseMonthRow {
  return 'expense' in row && 'impact' in row;
}

function assertRecurrenceState(expense: {
  date: string;
  recurrence: Expense['recurrence'];
  cancelledAt: string | null;
}): void {
  if (expense.cancelledAt && expense.recurrence === 'NONE') {
    throw new BadRequestException('cancelledAt is only allowed for recurring expenses');
  }
  if (expense.cancelledAt && expense.cancelledAt < expense.date) {
    throw new BadRequestException('cancelledAt must be on or after the expense date');
  }
}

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

    if (query.month) {
      return rows.map((row) => {
        if (isMonthRow(row)) {
          return ExpenseMapper.toResponseDto(row.expense, row.impact);
        }
        const impact = expenseMonthImpact(row, query.month!);
        return ExpenseMapper.toResponseDto(row, impact ?? undefined);
      });
    }

    return (rows as Expense[]).map((row) => ExpenseMapper.toResponseDto(row));
  }

  async create(userId: string, dto: CreateExpenseDto): Promise<ExpenseResponseDto> {
    try {
      const created = await this.expensesRepository.createAndSave(userId, {
        ...dto,
        recurrence: dto.recurrence ?? 'NONE',
      });
      this.logger.log('Expense created', {
        userId,
        expenseId: created.id,
        categoryId: created.categoryId,
        paymentMethodId: created.paymentMethodId,
        amountCents: created.amountCents,
        date: created.date,
        type: created.type,
        recurrence: created.recurrence,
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
    const current = await this.expensesRepository.findById(userId, id);
    if (!current) {
      this.logger.warn('Expense not found for update', { userId, expenseId: id });
      throw new NotFoundException('Expense not found');
    }

    assertRecurrenceState({
      date: dto.date ?? current.date,
      recurrence: dto.recurrence ?? current.recurrence,
      cancelledAt: dto.cancelledAt === undefined ? current.cancelledAt : dto.cancelledAt,
    });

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
