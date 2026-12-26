import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { monthToFirstDay } from '../../common/utils/month.js';
import type {
  SalaryHistoryItemDto,
  SalaryResponseDto,
} from './dto/salary-response.dto.js';
import type { UpsertSalaryDto } from './dto/upsert-salary.dto.js';
import { SalaryMapper } from './mappers/salary.mapper.js';
import { SalariesRepository } from './repositories/salaries.repository.js';

@Injectable()
export class SalariesService {
  private readonly logger = new Logger(SalariesService.name);

  constructor(private readonly salariesRepository: SalariesRepository) {}

  async findByMonth(userId: string, month: string): Promise<SalaryResponseDto> {
    const record = await this.salariesRepository.findEffectiveByFirstDay(
      userId,
      monthToFirstDay(month),
    );
    if (!record) {
      this.logger.warn('Salary not found for month', { userId, month });
      throw new NotFoundException(`Salary not found for month ${month}`);
    }
    this.logger.debug('Salary retrieved', { userId, month, salaryId: record.id });
    return SalaryMapper.toResponseDto(record, month);
  }

  async listHistory(userId: string): Promise<SalaryHistoryItemDto[]> {
    const records = await this.salariesRepository.listByUser(userId);
    this.logger.debug('Salary history retrieved', {
      userId,
      count: records.length,
    });
    return SalaryMapper.toHistory(records);
  }

  async upsert(
    userId: string,
    month: string,
    dto: UpsertSalaryDto,
  ): Promise<SalaryResponseDto> {
    const saved = await this.salariesRepository.upsertByFirstDay(
      userId,
      monthToFirstDay(month),
      dto,
    );
    this.logger.log('Salary saved', {
      userId,
      month,
      salaryId: saved.id,
      grossCents: saved.grossCents,
      netCents: saved.netCents,
    });
    return SalaryMapper.toResponseDto(saved, month);
  }
}
