import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  Publico,
  SoVoluntario,
  UsuarioAtual,
  type Usuario,
} from '../auth/auth.guard.js';
import { VoluntariosService } from './voluntarios.service.js';
import {
  criarVoluntarioSchema,
  decidirVoluntarioSchema,
  filtroVoluntariosSchema,
  idSchema,
  type CriarVoluntario,
  type DecidirVoluntario,
  type FiltroVoluntarios,
} from './voluntarios.schemas.js';

@Controller('voluntarios')
export class VoluntariosController {
  constructor(private readonly voluntarios: VoluntariosService) {}

  @Publico()
  @Post()
  criar(@Body({ schema: criarVoluntarioSchema }) dados: CriarVoluntario) {
    return this.voluntarios.criar(dados);
  }

  @SoVoluntario()
  @Get('eu')
  eu(@UsuarioAtual() usuario: Usuario) {
    return this.voluntarios.buscar(usuario.id);
  }

  /** "Sair da plataforma": apaga os dados pessoais e deixa a conta inativa. */
  @SoVoluntario()
  @Delete('eu')
  @HttpCode(204)
  async sairDaPlataforma(@UsuarioAtual() usuario: Usuario) {
    await this.voluntarios.desativar(usuario.id);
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

  @Patch(':id')
  decidir(
    @Param('id', { schema: idSchema }) id: number,
    @Body({ schema: decidirVoluntarioSchema }) decisao: DecidirVoluntario,
  ) {
    return this.voluntarios.decidir(id, decisao);
  }

  @Post(':id/desativar')
  @HttpCode(200)
  desativar(@Param('id', { schema: idSchema }) id: number) {
    return this.voluntarios.desativar(id);
  }
}
