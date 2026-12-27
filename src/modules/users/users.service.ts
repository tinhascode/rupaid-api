import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { isPgUniqueViolation } from '../../common/errors/pg-errors.js';
import { UsersRepository } from '../auth/repositories/users.repository.js';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';
import type { ProfileResponseDto } from './dto/profile-response.dto.js';
import { ProfileMapper } from './mappers/profile.mapper.js';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(private readonly usersRepository: UsersRepository) {}

  async getProfile(userId: string): Promise<ProfileResponseDto> {
    const user = await this.usersRepository.findProfileById(userId);
    if (!user) throw new NotFoundException('User not found');
    return ProfileMapper.toResponseDto(user);
  }

  async updateProfile(
    userId: string,
    dto: UpdateProfileDto,
  ): Promise<ProfileResponseDto> {
    try {
      const updated = await this.usersRepository.updateProfile(userId, dto);
      if (!updated) throw new NotFoundException('User not found');
      this.logger.log('User profile updated', { userId });
      return ProfileMapper.toResponseDto(updated);
    } catch (error) {
      if (isPgUniqueViolation(error)) {
        throw new ConflictException('CPF ou telefone ja cadastrado');
      }
      throw error;
    }
  }
}
