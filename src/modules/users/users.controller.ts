import { CurrentUser } from '@nestjs/authentication';
import { Body, Controller, Get, Logger, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth.types.js';
import { ProfileResponseDto } from './dto/profile-response.dto.js';
import {
  type UpdateProfileDto,
  updateProfileDtoSchema,
} from './dto/update-profile.dto.js';
import { UsersService } from './users.service.js';

@ApiTags('users')
@ApiBearerAuth()
@Controller('me')
export class UsersController {
  private readonly logger = new Logger(UsersController.name);

  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'Retorna o perfil do usuario autenticado' })
  @ApiOkResponse({ type: ProfileResponseDto })
  getProfile(@CurrentUser() user: AuthUser): Promise<ProfileResponseDto> {
    this.logger.debug('Handling GET /me', { userId: user.id });
    return this.usersService.getProfile(user.id);
  }

  @Patch()
  @ApiOperation({
    summary:
      'Atualiza CPF, telefone, aniversario, canal e frequencia do resumo do usuario autenticado',
  })
  @ApiOkResponse({ type: ProfileResponseDto })
  updateProfile(
    @CurrentUser() user: AuthUser,
    @Body({ schema: updateProfileDtoSchema }) body: UpdateProfileDto,
  ): Promise<ProfileResponseDto> {
    this.logger.debug('Handling PATCH /me', { userId: user.id });
    return this.usersService.updateProfile(user.id, body);
  }
}
