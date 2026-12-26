import { CurrentUser } from '@nestjs/authentication';
import { Controller, Get, Logger, Param } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { monthParamSchema } from '../../common/utils/month.js';
import type { AuthUser } from '../auth/auth.types.js';
import { DashboardService } from './dashboard.service.js';
import { DashboardResponseDto } from './dto/dashboard-response.dto.js';

@ApiTags('dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  private readonly logger = new Logger(DashboardController.name);

  constructor(private readonly dashboardService: DashboardService) {}

  @Get(':month')
  @ApiOperation({
    summary: 'Retorna metricas financeiras consolidadas do mes (YYYY-MM)',
    description:
      'Usa o salario vigente no mes: o ultimo valor definido nele ou em um mes anterior.',
  })
  @ApiOkResponse({ type: DashboardResponseDto })
  getMonthlyDashboard(
    @CurrentUser() user: AuthUser,
    @Param('month', { schema: monthParamSchema }) month: string,
  ): Promise<DashboardResponseDto> {
    this.logger.debug('Handling GET /dashboard/:month', { userId: user.id, month });
    return this.dashboardService.getMonthlyDashboard(user.id, month);
  }
}
