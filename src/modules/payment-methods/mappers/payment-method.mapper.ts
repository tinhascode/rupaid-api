import { PaymentMethodResponseDto } from '../dto/payment-method-response.dto.js';
import type { PaymentMethod } from '../entities/payment-method.entity.js';

export class PaymentMethodMapper {
  static toResponseDto(entity: PaymentMethod): PaymentMethodResponseDto {
    const dto = new PaymentMethodResponseDto();
    dto.id = entity.id;
    dto.code = entity.code;
    dto.name = entity.name;
    return dto;
  }

  static toResponseDtoList(entities: PaymentMethod[]): PaymentMethodResponseDto[] {
    return entities.map((entity) => PaymentMethodMapper.toResponseDto(entity));
  }
}
