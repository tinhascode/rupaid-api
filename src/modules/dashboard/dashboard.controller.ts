import { Controller, Get, Param } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { monthParamSchema } from '../../common/utils/month.js';
import { DashboardService } from './dashboard.service.js';

@ApiTags('dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get(':month')
  @ApiOperation({ summary: 'Retorna metricas financeiras consolidadas do mes (YYYY-MM)' })
  getMonthlyDashboard(@Param('month', { schema: monthParamSchema }) month: string) {
    return this.dashboardService.getMonthlyDashboard(month);
  }
}
