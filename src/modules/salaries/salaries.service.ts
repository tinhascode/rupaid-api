import { Injectable, NotFoundException } from '@nestjs/common';
import { monthToFirstDay } from '../../common/utils/month.js';
import type { SalaryResponseDto } from './dto/salary-response.dto.js';
import type { UpsertSalaryDto } from './dto/upsert-salary.dto.js';
import { SalaryMapper } from './mappers/salary.mapper.js';
import { SalariesRepository } from './repositories/salaries.repository.js';

@Injectable()
export class SalariesService {
  constructor(private readonly salariesRepository: SalariesRepository) {}

  async findByMonth(month: string): Promise<SalaryResponseDto> {
    const record = await this.salariesRepository.findByFirstDay(monthToFirstDay(month));
    if (!record) {
      throw new NotFoundException(`Salary not found for month ${month}`);
    }
    return SalaryMapper.toResponseDto(record);
  }

  async upsert(month: string, dto: UpsertSalaryDto): Promise<SalaryResponseDto> {
    const saved = await this.salariesRepository.upsertByFirstDay(
      monthToFirstDay(month),
      dto,
    );
    return SalaryMapper.toResponseDto(saved);
  }
}
