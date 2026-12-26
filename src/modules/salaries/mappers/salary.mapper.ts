import { previousMonth } from '../../../common/utils/month.js';
import {
  SalaryHistoryItemDto,
  SalaryResponseDto,
} from '../dto/salary-response.dto.js';
import type { Salary } from '../entities/salary.entity.js';

export class SalaryMapper {
  static toResponseDto(entity: Salary, month?: string): SalaryResponseDto {
    const dto = new SalaryResponseDto();
    const effectiveFrom = entity.month.slice(0, 7);
    dto.id = entity.id;
    dto.month = month ?? effectiveFrom;
    dto.effectiveFrom = effectiveFrom;
    dto.grossCents = entity.grossCents;
    dto.netCents = entity.netCents;
    dto.discountsCents = entity.grossCents - entity.netCents;
    return dto;
  }

  static toHistory(
    recordsNewestFirst: Salary[],
  ): SalaryHistoryItemDto[] {
    return recordsNewestFirst.map((record, index) => {
      const dto = new SalaryHistoryItemDto();
      Object.assign(dto, SalaryMapper.toResponseDto(record));
      const newer = recordsNewestFirst[index - 1];
      dto.current = index === 0;
      dto.effectiveUntil = newer
        ? previousMonth(newer.month.slice(0, 7))
        : null;
      return dto;
    });
  }
}
