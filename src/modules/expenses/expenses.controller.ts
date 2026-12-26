import { CurrentUser } from '@nestjs/authentication';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth.types.js';
import {
  type CreateExpenseDto,
  createExpenseDtoSchema,
  expenseIdParamSchema,
} from './dto/create-expense.dto.js';
import { ExpenseResponseDto } from './dto/expense-response.dto.js';
import {
  type ListExpensesQueryDto,
  listExpensesQueryDtoSchema,
} from './dto/list-expenses-query.dto.js';
import {
  type UpdateExpenseDto,
  updateExpenseDtoSchema,
} from './dto/update-expense.dto.js';
import { ExpensesService } from './expenses.service.js';

@ApiTags('expenses')
@ApiBearerAuth()
@Controller('expenses')
export class ExpensesController {
  private readonly logger = new Logger(ExpensesController.name);

  constructor(private readonly expensesService: ExpensesService) {}

  @Get()
  @ApiOperation({ summary: 'Lista gastos com filtros opcionais de mes, categoria e limite' })
  @ApiOkResponse({ type: ExpenseResponseDto, isArray: true })
  findAll(
    @CurrentUser() user: AuthUser,
    @Query({ schema: listExpensesQueryDtoSchema }) query: ListExpensesQueryDto,
  ): Promise<ExpenseResponseDto[]> {
    this.logger.debug('Handling GET /expenses', {
      userId: user.id,
      month: query.month ?? null,
      categoryId: query.categoryId ?? null,
      limit: query.limit,
    });
    return this.expensesService.findAll(user.id, query);
  }

  @Post()
  @ApiOperation({ summary: 'Lanca um novo gasto' })
  @ApiCreatedResponse({ type: ExpenseResponseDto })
  create(
    @CurrentUser() user: AuthUser,
    @Body({ schema: createExpenseDtoSchema }) body: CreateExpenseDto,
  ): Promise<ExpenseResponseDto> {
    this.logger.debug('Handling POST /expenses', {
      userId: user.id,
      categoryId: body.categoryId,
      paymentMethodId: body.paymentMethodId,
      date: body.date,
      amountCents: body.amountCents,
      type: body.type,
      recurrence: body.recurrence,
    });
    return this.expensesService.create(user.id, body);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edita um gasto existente' })
  @ApiOkResponse({ type: ExpenseResponseDto })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: expenseIdParamSchema }) id: string,
    @Body({ schema: updateExpenseDtoSchema }) body: UpdateExpenseDto,
  ): Promise<ExpenseResponseDto> {
    this.logger.debug('Handling PATCH /expenses/:id', {
      userId: user.id,
      expenseId: id,
      updatedFields: Object.keys(body),
    });
    return this.expensesService.update(user.id, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove um gasto' })
  @ApiNoContentResponse()
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: expenseIdParamSchema }) id: string,
  ): Promise<void> {
    this.logger.debug('Handling DELETE /expenses/:id', { userId: user.id, expenseId: id });
    return this.expensesService.remove(user.id, id);
  }
}
