import { SalaryResponseDto } from '../dto/salary-response.dto.js';
import type { Salary } from '../entities/salary.entity.js';

export class SalaryMapper {
  static toResponseDto(entity: Salary): SalaryResponseDto {
    const dto = new SalaryResponseDto();
    dto.id = entity.id;
    dto.month = entity.month.slice(0, 7);
    dto.grossCents = entity.grossCents;
    dto.netCents = entity.netCents;
    dto.discountsCents = entity.grossCents - entity.netCents;
    return dto;
  }
}
