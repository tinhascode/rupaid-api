import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { monthToFirstDay } from '../../common/utils/month.js';
import { Salary } from './entities/salary.entity.js';
import type { UpsertSalaryInput } from './salaries.schemas.js';

export interface SalaryResponse {
  id: string;
  month: string;
  grossCents: number;
  netCents: number;
  discountsCents: number;
}

@Injectable()
export class SalariesService {
  constructor(@InjectRepository(Salary) private readonly salaries: Repository<Salary>) {}

  async findByMonth(month: string): Promise<SalaryResponse> {
    const record = await this.salaries.findOneBy({ month: monthToFirstDay(month) });
    if (!record) {
      throw new NotFoundException(`Salary not found for month ${month}`);
    }
    return this.toResponse(record);
  }

  async upsert(month: string, input: UpsertSalaryInput): Promise<SalaryResponse> {
    const firstDay = monthToFirstDay(month);
    await this.salaries.upsert(
      {
        month: firstDay,
        grossCents: input.grossCents,
        netCents: input.netCents,
      },
      { conflictPaths: ['month'] },
    );

    const saved = await this.salaries.findOneByOrFail({ month: firstDay });
    return this.toResponse(saved);
  }

  private toResponse(salary: Salary): SalaryResponse {
    return {
      id: salary.id,
      month: salary.month.slice(0, 7),
      grossCents: salary.grossCents,
      netCents: salary.netCents,
      discountsCents: salary.grossCents - salary.netCents,
    };
  }
}
