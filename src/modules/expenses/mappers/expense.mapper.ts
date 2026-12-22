import {
  ExpenseCategorySummaryDto,
  ExpenseResponseDto,
} from '../dto/expense-response.dto.js';
import type { Expense } from '../entities/expense.entity.js';

export class ExpenseMapper {
  static toResponseDto(entity: Expense): ExpenseResponseDto {
    const dto = new ExpenseResponseDto();
    dto.id = entity.id;
    dto.description = entity.description;
    dto.amountCents = entity.amountCents;
    dto.date = entity.date;
    dto.categoryId = entity.categoryId;
    dto.paymentMethod = entity.paymentMethod;
    dto.type = entity.type;

    if (entity.category) {
      const categoryDto = new ExpenseCategorySummaryDto();
      categoryDto.id = entity.category.id;
      categoryDto.name = entity.category.name;
      categoryDto.color = entity.category.color;
      dto.category = categoryDto;
    }

    return dto;
  }

  static toResponseDtoList(entities: Expense[]): ExpenseResponseDto[] {
    return entities.map((entity) => ExpenseMapper.toResponseDto(entity));
  }
}
