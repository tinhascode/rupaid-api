import { CategoryResponseDto } from '../dto/category-response.dto.js';
import type { Category } from '../entities/category.entity.js';

export class CategoryMapper {
  static toResponseDto(entity: Category): CategoryResponseDto {
    const dto = new CategoryResponseDto();
    dto.id = entity.id;
    dto.name = entity.name;
    dto.color = entity.color;
    dto.monthlyLimitCents = entity.monthlyLimitCents;
    return dto;
  }

  static toResponseDtoList(entities: Category[]): CategoryResponseDto[] {
    return entities.map((entity) => CategoryMapper.toResponseDto(entity));
  }
}
