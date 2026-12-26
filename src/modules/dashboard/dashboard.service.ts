import { Injectable, Logger } from '@nestjs/common';
import type { DashboardResponseDto } from './dto/dashboard-response.dto.js';
import { DashboardMapper } from './mappers/dashboard.mapper.js';
import { DashboardRepository } from './repositories/dashboard.repository.js';

@Injectable()
export class DashboardService {
  private readonly logger = new Logger(DashboardService.name);

  constructor(private readonly dashboardRepository: DashboardRepository) {}

  async getMonthlyDashboard(
    userId: string,
    month: string,
  ): Promise<DashboardResponseDto> {
    const snapshot = await this.dashboardRepository.getMonthlySnapshot(userId, month);
    const dashboard = DashboardMapper.toResponseDto(snapshot);

    this.logger.log('Dashboard calculated', {
      userId,
      month,
      hasSalary: dashboard.salary !== null,
      totalSpentCents: dashboard.summary.totalSpentCents,
      categoriesCount: dashboard.byCategory.length,
    });

    return dashboard;
  }
}
