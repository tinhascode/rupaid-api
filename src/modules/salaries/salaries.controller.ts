import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { monthParamSchema } from '../../common/utils/month.js';
import { SalaryResponseDto } from './dto/salary-response.dto.js';
import {
  type UpsertSalaryDto,
  upsertSalaryDtoSchema,
} from './dto/upsert-salary.dto.js';
import { SalariesService } from './salaries.service.js';

@ApiTags('salaries')
@ApiBearerAuth()
@Controller('salaries')
export class SalariesController {
  constructor(private readonly salariesService: SalariesService) {}

  @Get(':month')
  @ApiOperation({ summary: 'Consulta o salario registrado no mes (YYYY-MM)' })
  @ApiOkResponse({ type: SalaryResponseDto })
  findByMonth(
    @Param('month', { schema: monthParamSchema }) month: string,
  ): Promise<SalaryResponseDto> {
    return this.salariesService.findByMonth(month);
  }

  @Put(':month')
  @ApiOperation({ summary: 'Cria ou atualiza o salario do mes (YYYY-MM)' })
  @ApiOkResponse({ type: SalaryResponseDto })
  upsert(
    @Param('month', { schema: monthParamSchema }) month: string,
    @Body({ schema: upsertSalaryDtoSchema }) body: UpsertSalaryDto,
  ): Promise<SalaryResponseDto> {
    return this.salariesService.upsert(month, body);
  }
}
