import { Controller, Get, Param } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { monthParamSchema } from '../../common/utils/month.js';
import { DashboardService } from './dashboard.service.js';
import { DashboardResponseDto } from './dto/dashboard-response.dto.js';

@ApiTags('dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get(':month')
  @ApiOperation({ summary: 'Retorna metricas financeiras consolidadas do mes (YYYY-MM)' })
  @ApiOkResponse({ type: DashboardResponseDto })
  getMonthlyDashboard(
    @Param('month', { schema: monthParamSchema }) month: string,
  ): Promise<DashboardResponseDto> {
    return this.dashboardService.getMonthlyDashboard(month);
  }
}
