import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { monthParamSchema } from '../../common/utils/month.js';
import { type UpsertSalaryInput, upsertSalarySchema } from './salaries.schemas.js';
import { SalariesService } from './salaries.service.js';

@ApiTags('salaries')
@ApiBearerAuth()
@Controller('salaries')
export class SalariesController {
  constructor(private readonly salariesService: SalariesService) {}

  @Get(':month')
  @ApiOperation({ summary: 'Consulta o salario registrado no mes (YYYY-MM)' })
  findByMonth(@Param('month', { schema: monthParamSchema }) month: string) {
    return this.salariesService.findByMonth(month);
  }

  @Put(':month')
  @ApiOperation({ summary: 'Cria ou atualiza o salario do mes (YYYY-MM)' })
  upsert(
    @Param('month', { schema: monthParamSchema }) month: string,
    @Body({ schema: upsertSalarySchema }) body: UpsertSalaryInput,
  ) {
    return this.salariesService.upsert(month, body);
  }
}
