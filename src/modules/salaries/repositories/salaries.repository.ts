import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { UpsertSalaryDto } from '../dto/upsert-salary.dto.js';
import { Salary } from '../entities/salary.entity.js';

@Injectable()
export class SalariesRepository {
  constructor(@InjectRepository(Salary) private readonly salaries: Repository<Salary>) {}

  findByFirstDay(firstDay: string): Promise<Salary | null> {
    return this.salaries.findOneBy({ month: firstDay });
  }

  async upsertByFirstDay(firstDay: string, dto: UpsertSalaryDto): Promise<Salary> {
    await this.salaries.upsert(
      {
        month: firstDay,
        grossCents: dto.grossCents,
        netCents: dto.netCents,
      },
      { conflictPaths: ['month'] },
    );

    return this.salaries.findOneByOrFail({ month: firstDay });
  }
}
