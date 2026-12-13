import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Arquivo, Relato } from '../relatos/relato.entity.js';
import { Voluntario } from '../voluntarios/voluntario.entity.js';
import { VoluntariosModule } from '../voluntarios/voluntarios.module.js';
import { Vulneravel } from '../vulneraveis/vulneravel.entity.js';
import {
  BuscaOrigem,
  Chamado,
  Comentario,
  Interesse,
  SemAtendimento,
} from './chamado.entity.js';
import { ChamadosController } from './chamados.controller.js';
import { ChamadosService } from './chamados.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Chamado,
      BuscaOrigem,
      Interesse,
      SemAtendimento,
      Comentario,
      Vulneravel,
      Voluntario,
      Relato,
      Arquivo,
    ]),
    VoluntariosModule,
  ],
  controllers: [ChamadosController],
  providers: [ChamadosService],
  exports: [ChamadosService],
})
export class ChamadosModule {}
