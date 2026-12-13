import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Voluntario } from '../voluntarios/voluntario.entity.js';
import { AuthController } from './auth.controller.js';
import { Administrador, Sessao } from './auth.entity.js';
import { AuthGuard } from './auth.guard.js';
import { AuthService } from './auth.service.js';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Administrador, Sessao, Voluntario])],
  controllers: [AuthController],
  providers: [AuthService, { provide: APP_GUARD, useClass: AuthGuard }],
  exports: [AuthService],
})
export class AuthModule {}
