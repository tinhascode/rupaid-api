import { Injectable } from '@nestjs/common';
import type { DashboardResponseDto } from './dto/dashboard-response.dto.js';
import { DashboardMapper } from './mappers/dashboard.mapper.js';
import { DashboardRepository } from './repositories/dashboard.repository.js';

@Injectable()
export class DashboardService {
  constructor(private readonly dashboardRepository: DashboardRepository) {}

  async getMonthlyDashboard(month: string): Promise<DashboardResponseDto> {
    const snapshot = await this.dashboardRepository.getMonthlySnapshot(month);
    return DashboardMapper.toResponseDto(snapshot);
  }
}
