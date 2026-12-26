import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { monthToFirstDay } from '../../common/utils/month.js';
import type { SalaryResponseDto } from './dto/salary-response.dto.js';
import type { UpsertSalaryDto } from './dto/upsert-salary.dto.js';
import { SalaryMapper } from './mappers/salary.mapper.js';
import { SalariesRepository } from './repositories/salaries.repository.js';

@Injectable()
export class SalariesService {
  private readonly logger = new Logger(SalariesService.name);

  constructor(private readonly salariesRepository: SalariesRepository) {}

  async findByMonth(userId: string, month: string): Promise<SalaryResponseDto> {
    const record = await this.salariesRepository.findByFirstDay(
      userId,
      monthToFirstDay(month),
    );
    if (!record) {
      this.logger.warn('Salary not found for month', { userId, month });
      throw new NotFoundException(`Salary not found for month ${month}`);
    }
    this.logger.debug('Salary retrieved', { userId, month, salaryId: record.id });
    return SalaryMapper.toResponseDto(record);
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
    return SalaryMapper.toResponseDto(saved);
  }
}
