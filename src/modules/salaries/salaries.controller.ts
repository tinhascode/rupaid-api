import { CurrentUser } from '@nestjs/authentication';
import { Body, Controller, Get, Logger, Param, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { monthParamSchema } from '../../common/utils/month.js';
import type { AuthUser } from '../auth/auth.types.js';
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
  private readonly logger = new Logger(SalariesController.name);

  constructor(private readonly salariesService: SalariesService) {}

  @Get(':month')
  @ApiOperation({ summary: 'Consulta o salario registrado no mes (YYYY-MM)' })
  @ApiOkResponse({ type: SalaryResponseDto })
  findByMonth(
    @CurrentUser() user: AuthUser,
    @Param('month', { schema: monthParamSchema }) month: string,
  ): Promise<SalaryResponseDto> {
    this.logger.debug('Handling GET /salaries/:month', { userId: user.id, month });
    return this.salariesService.findByMonth(user.id, month);
  }

  @Put(':month')
  @ApiOperation({ summary: 'Cria ou atualiza o salario do mes (YYYY-MM)' })
  @ApiOkResponse({ type: SalaryResponseDto })
  upsert(
    @CurrentUser() user: AuthUser,
    @Param('month', { schema: monthParamSchema }) month: string,
    @Body({ schema: upsertSalaryDtoSchema }) body: UpsertSalaryDto,
  ): Promise<SalaryResponseDto> {
    this.logger.debug('Handling PUT /salaries/:month', {
      userId: user.id,
      month,
      grossCents: body.grossCents,
      netCents: body.netCents,
    });
    return this.salariesService.upsert(user.id, month, body);
  }
}
