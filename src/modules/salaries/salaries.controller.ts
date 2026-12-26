import { CurrentUser } from '@nestjs/authentication';
import { Body, Controller, Get, Logger, Param, Put } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { monthParamSchema } from '../../common/utils/month.js';
import type { AuthUser } from '../auth/auth.types.js';
import {
  SalaryHistoryItemDto,
  SalaryResponseDto,
} from './dto/salary-response.dto.js';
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

  @Get()
  @ApiOperation({
    summary: 'Historico de salarios do usuario',
    description:
      'Lista as versoes do salario, da mais recente para a mais antiga. A vigente tem current=true e effectiveUntil=null. Sem salario cadastrado, devolve lista vazia.',
  })
  @ApiOkResponse({ type: SalaryHistoryItemDto, isArray: true })
  listHistory(@CurrentUser() user: AuthUser): Promise<SalaryHistoryItemDto[]> {
    this.logger.debug('Handling GET /salaries', { userId: user.id });
    return this.salariesService.listHistory(user.id);
  }

  @Get(':month')
  @ApiOperation({
    summary: 'Consulta o salario vigente no mes (YYYY-MM)',
    description:
      'Devolve o ultimo salario definido naquele mes ou em um mes anterior. month e o mes consultado; effectiveFrom e quando aquele valor passou a valer. 404 se ainda nao houver salario ate aquele mes.',
  })
  @ApiOkResponse({ type: SalaryResponseDto })
  @ApiNotFoundResponse({
    description: 'Nenhum salario vigente ate o mes informado',
  })
  findByMonth(
    @CurrentUser() user: AuthUser,
    @Param('month', { schema: monthParamSchema }) month: string,
  ): Promise<SalaryResponseDto> {
    this.logger.debug('Handling GET /salaries/:month', { userId: user.id, month });
    return this.salariesService.findByMonth(user.id, month);
  }

  @Put(':month')
  @ApiOperation({
    summary: 'Define o salario a partir do mes (YYYY-MM)',
    description:
      'O valor passa a valer neste mes e nos seguintes, ate uma nova atualizacao. Meses anteriores nao mudam. Corrigir o mesmo mes de inicio atualiza o registro; um mes novo guarda a versao anterior no historico.',
  })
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
