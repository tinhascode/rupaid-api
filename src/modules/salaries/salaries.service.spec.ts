import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { describe, expect, it, vi } from 'vitest';
import { Salary } from './entities/salary.entity.js';
import { upsertSalarySchema } from './salaries.schemas.js';
import { SalariesService } from './salaries.service.js';

describe('SalariesService', () => {
  it('rejects netCents greater than grossCents in schema validation', () => {
    const parsed = upsertSalarySchema.safeParse({
      grossCents: 500_000,
      netCents: 600_000,
    });
    expect(parsed.success).toBe(false);
  });

  it('throws 404 when no salary is registered for the month', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        SalariesService,
        {
          provide: getRepositoryToken(Salary),
          useValue: {
            findOneBy: vi.fn().mockResolvedValue(null),
          },
        },
      ],
    }).compile();

    const service = moduleRef.get(SalariesService);
    await expect(service.findByMonth('2027-01')).rejects.toThrow(NotFoundException);
  });

  it('upserts salary normalized to day 1 and returns discountsCents', async () => {
    const upsert = vi.fn().mockResolvedValue(undefined);
    const findOneByOrFail = vi.fn().mockResolvedValue({
      id: 'sal-1',
      month: '2027-01-01',
      grossCents: 1_000_000,
      netCents: 780_000,
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        SalariesService,
        {
          provide: getRepositoryToken(Salary),
          useValue: { upsert, findOneByOrFail },
        },
      ],
    }).compile();

    const service = moduleRef.get(SalariesService);
    const result = await service.upsert('2027-01', {
      grossCents: 1_000_000,
      netCents: 780_000,
    });

    expect(upsert).toHaveBeenCalledWith(
      { month: '2027-01-01', grossCents: 1_000_000, netCents: 780_000 },
      { conflictPaths: ['month'] },
    );
    expect(result).toEqual({
      id: 'sal-1',
      month: '2027-01',
      grossCents: 1_000_000,
      netCents: 780_000,
      discountsCents: 220_000,
    });
  });
});
