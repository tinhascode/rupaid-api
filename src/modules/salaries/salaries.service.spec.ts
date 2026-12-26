import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import { SalaryResponseDto } from './dto/salary-response.dto.js';
import { upsertSalaryDtoSchema } from './dto/upsert-salary.dto.js';
import { SalariesRepository } from './repositories/salaries.repository.js';
import { SalariesService } from './salaries.service.js';

const userId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

describe('SalariesService', () => {
  it('rejects netCents greater than grossCents and unknown fields in strict schema', () => {
    expect(
      upsertSalaryDtoSchema.safeParse({ grossCents: 500_000, netCents: 600_000 }).success,
    ).toBe(false);
    expect(
      upsertSalaryDtoSchema.safeParse({
        grossCents: 500_000,
        netCents: 400_000,
        extraField: true,
      }).success,
    ).toBe(false);
  });

  it('returns SalaryResponseDto when salary exists and throws 404 when missing', async () => {
    const findByFirstDay = vi
      .fn()
      .mockResolvedValueOnce({
        id: 'sal-1',
        month: '2027-01-01',
        grossCents: 1_000_000,
        netCents: 800_000,
      })
      .mockResolvedValueOnce(null);

    const moduleRef = await Test.createTestingModule({
      providers: [
        SalariesService,
        {
          provide: SalariesRepository,
          useValue: { findByFirstDay, upsertByFirstDay: vi.fn() },
        },
      ],
    }).compile();

    const service = moduleRef.get(SalariesService);
    const found = await service.findByMonth(userId, '2027-01');
    expect(findByFirstDay).toHaveBeenCalledWith(userId, '2027-01-01');
    expect(found).toBeInstanceOf(SalaryResponseDto);
    expect(found.discountsCents).toBe(200_000);

    await expect(service.findByMonth(userId, '2027-02')).rejects.toThrow(NotFoundException);
  });

  it('upserts salary normalized to day 1 and returns SalaryResponseDto', async () => {
    const upsertByFirstDay = vi.fn().mockResolvedValue({
      id: 'sal-1',
      month: '2027-01-01',
      grossCents: 1_000_000,
      netCents: 780_000,
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        SalariesService,
        {
          provide: SalariesRepository,
          useValue: { findByFirstDay: vi.fn(), upsertByFirstDay },
        },
      ],
    }).compile();

    const service = moduleRef.get(SalariesService);
    const result = await service.upsert(userId, '2027-01', {
      grossCents: 1_000_000,
      netCents: 780_000,
    });

    expect(upsertByFirstDay).toHaveBeenCalledWith(userId, '2027-01-01', {
      grossCents: 1_000_000,
      netCents: 780_000,
    });
    expect(result).toBeInstanceOf(SalaryResponseDto);
    expect(result).toEqual({
      id: 'sal-1',
      month: '2027-01',
      grossCents: 1_000_000,
      netCents: 780_000,
      discountsCents: 220_000,
    });
  });
});
