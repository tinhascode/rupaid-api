import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThanOrEqual, Repository } from 'typeorm';
import type { UpsertSalaryDto } from '../dto/upsert-salary.dto.js';
import { Salary } from '../entities/salary.entity.js';

@Injectable()
export class SalariesRepository {
  private readonly logger = new Logger(SalariesRepository.name);

  constructor(@InjectRepository(Salary) private readonly salaries: Repository<Salary>) {}

  findByFirstDay(userId: string, firstDay: string): Promise<Salary | null> {
    this.logger.debug('Querying salary by month', { userId, firstDay });
    return this.salaries.findOneBy({ userId, month: firstDay });
  }

  findEffectiveByFirstDay(
    userId: string,
    firstDay: string,
  ): Promise<Salary | null> {
    this.logger.debug('Querying salary in effect for month', {
      userId,
      firstDay,
    });
    return this.salaries.findOne({
      where: { userId, month: LessThanOrEqual(firstDay) },
      order: { month: 'DESC' },
    });
  }

  listByUser(userId: string): Promise<Salary[]> {
    this.logger.debug('Listing salary history', { userId });
    return this.salaries.find({
      where: { userId },
      order: { month: 'DESC' },
    });
  }

  async upsertByFirstDay(
    userId: string,
    firstDay: string,
    dto: UpsertSalaryDto,
  ): Promise<Salary> {
    this.logger.debug('Upserting salary', { userId, firstDay });
    await this.salaries.upsert(
      {
        userId,
        month: firstDay,
        grossCents: dto.grossCents,
        netCents: dto.netCents,
      },
      { conflictPaths: ['userId', 'month'] },
    );

    return this.salaries.findOneByOrFail({ userId, month: firstDay });
  }
}
