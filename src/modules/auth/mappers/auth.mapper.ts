import type { AuthUser } from '../auth.types.js';
import { AuthTokenResponseDto } from '../dto/auth-token-response.dto.js';
import type { User } from '../entities/user.entity.js';

export class AuthMapper {
  static toAuthUser(user: Pick<User, 'id' | 'email'>): AuthUser {
    return {
      id: user.id,
      email: user.email,
    };
  }

  static toTokenResponse(issued: {
    accessToken: string;
    expiresIn: number;
  }): AuthTokenResponseDto {
    const dto = new AuthTokenResponseDto();
    dto.accessToken = issued.accessToken;
    dto.expiresIn = issued.expiresIn;
    return dto;
  }
}
