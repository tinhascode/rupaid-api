import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Salary } from './entities/salary.entity.js';
import { SalariesRepository } from './repositories/salaries.repository.js';
import { SalariesController } from './salaries.controller.js';
import { SalariesService } from './salaries.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Salary])],
  controllers: [SalariesController],
  providers: [SalariesRepository, SalariesService],
})
export class SalariesModule {}
