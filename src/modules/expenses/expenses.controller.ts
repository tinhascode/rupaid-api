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
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type CreateExpenseInput,
  createExpenseSchema,
  expenseIdParamSchema,
  type ListExpensesQuery,
  listExpensesQuerySchema,
  type UpdateExpenseInput,
  updateExpenseSchema,
} from './expenses.schemas.js';
import { ExpensesService } from './expenses.service.js';

@ApiTags('expenses')
@ApiBearerAuth()
@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Get()
  @ApiOperation({ summary: 'Lista gastos com filtros opcionais de mes e categoria' })
  findAll(@Query({ schema: listExpensesQuerySchema }) query: ListExpensesQuery) {
    return this.expensesService.findAll(query);
  }

  @Post()
  @ApiOperation({ summary: 'Lanca um novo gasto' })
  create(@Body({ schema: createExpenseSchema }) body: CreateExpenseInput) {
    return this.expensesService.create(body);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edita um gasto existente' })
  update(
    @Param('id', { schema: expenseIdParamSchema }) id: string,
    @Body({ schema: updateExpenseSchema }) body: UpdateExpenseInput,
  ) {
    return this.expensesService.update(id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove um gasto' })
  remove(@Param('id', { schema: expenseIdParamSchema }) id: string) {
    return this.expensesService.remove(id);
  }
}
