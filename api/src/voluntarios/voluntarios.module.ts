import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Voluntario } from './voluntario.entity.js';
import { VoluntariosController } from './voluntarios.controller.js';
import { VoluntariosService } from './voluntarios.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Voluntario])],
  controllers: [VoluntariosController],
  providers: [VoluntariosService],
})
export class VoluntariosModule {}
