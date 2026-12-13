import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { VoluntariosService } from './voluntarios.service.js';
import {
  criarVoluntarioSchema,
  filtroVoluntariosSchema,
  idSchema,
  type CriarVoluntario,
  type FiltroVoluntarios,
} from './voluntarios.schemas.js';

@Controller('voluntarios')
export class VoluntariosController {
  constructor(private readonly voluntarios: VoluntariosService) {}

  @Post()
  criar(@Body({ schema: criarVoluntarioSchema }) dados: CriarVoluntario) {
    return this.voluntarios.criar(dados);
  }

  @Get()
  listar(
    @Query({ schema: filtroVoluntariosSchema }) filtro: FiltroVoluntarios,
  ) {
    return this.voluntarios.listar(filtro);
  }

  @Get(':id')
  buscar(@Param('id', { schema: idSchema }) id: number) {
    return this.voluntarios.buscar(id);
  }
}
