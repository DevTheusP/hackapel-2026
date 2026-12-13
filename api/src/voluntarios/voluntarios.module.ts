import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Interesse } from '../chamados/chamado.entity.js';
import { Voluntario } from './voluntario.entity.js';
import { VoluntariosController } from './voluntarios.controller.js';
import { VoluntariosService } from './voluntarios.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Voluntario, Interesse])],
  controllers: [VoluntariosController],
  providers: [VoluntariosService],
  exports: [VoluntariosService],
})
export class VoluntariosModule {}
