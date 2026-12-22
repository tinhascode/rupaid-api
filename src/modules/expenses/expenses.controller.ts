import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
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
  constructor(private readonly expensesService: ExpensesService) {}

  @Get()
  @ApiOperation({ summary: 'Lista gastos com filtros opcionais de mes, categoria e limite' })
  @ApiOkResponse({ type: ExpenseResponseDto, isArray: true })
  findAll(
    @Query({ schema: listExpensesQueryDtoSchema }) query: ListExpensesQueryDto,
  ): Promise<ExpenseResponseDto[]> {
    return this.expensesService.findAll(query);
  }

  @Post()
  @ApiOperation({ summary: 'Lanca um novo gasto' })
  @ApiCreatedResponse({ type: ExpenseResponseDto })
  create(
    @Body({ schema: createExpenseDtoSchema }) body: CreateExpenseDto,
  ): Promise<ExpenseResponseDto> {
    return this.expensesService.create(body);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edita um gasto existente' })
  @ApiOkResponse({ type: ExpenseResponseDto })
  update(
    @Param('id', { schema: expenseIdParamSchema }) id: string,
    @Body({ schema: updateExpenseDtoSchema }) body: UpdateExpenseDto,
  ): Promise<ExpenseResponseDto> {
    return this.expensesService.update(id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove um gasto' })
  @ApiNoContentResponse()
  remove(@Param('id', { schema: expenseIdParamSchema }) id: string): Promise<void> {
    return this.expensesService.remove(id);
  }
}
