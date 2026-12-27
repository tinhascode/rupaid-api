import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { User } from './entities/user.entity.js';
import { JwtAuth } from './jwt-auth.provider.js';
import { UsersRepository } from './repositories/users.repository.js';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [AuthController],
  providers: [UsersRepository, AuthService, JwtAuth],
  exports: [UsersRepository],
})
export class AuthModule {}
