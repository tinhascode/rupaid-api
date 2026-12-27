import type { User } from '../../auth/entities/user.entity.js';
import { ProfileResponseDto } from '../dto/profile-response.dto.js';

export type UserProfile = Pick<
  User,
  | 'id'
  | 'email'
  | 'cpf'
  | 'phone'
  | 'birthDate'
  | 'notifyChannel'
  | 'summaryFrequency'
>;

export class ProfileMapper {
  static toResponseDto(user: UserProfile): ProfileResponseDto {
    const dto = new ProfileResponseDto();
    dto.id = user.id;
    dto.email = user.email;
    dto.cpf = user.cpf;
    dto.phone = user.phone;
    dto.birthDate = user.birthDate;
    dto.notifyChannel = user.notifyChannel;
    dto.summaryFrequency = user.summaryFrequency;
    return dto;
  }
}
