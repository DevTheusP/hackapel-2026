import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  SoVoluntario,
  UsuarioAtual,
  type Usuario,
} from '../auth/auth.guard.js';
import { idSchema } from '../comum/comum.js';
import {
  concluirSchema,
  manterAtivoSchema,
  type ManterAtivo,
  criarChamadoSchema,
  filtroChamadosSchema,
  interesseSchema,
  ligarPessoaSchema,
  ninguemAtendeuSchema,
  refazerBuscaSchema,
  type Concluir,
  type CriarChamado,
  type FiltroChamados,
  type NinguemAtendeu,
} from './chamados.schemas.js';
import { ChamadosService } from './chamados.service.js';

@Controller('chamados')
export class ChamadosController {
  constructor(private readonly chamados: ChamadosService) {}

  @Get()
  listar(@Query({ schema: filtroChamadosSchema }) filtro: FiltroChamados) {
    return this.chamados.listar(filtro);
  }

  @Post()
  criar(@Body({ schema: criarChamadoSchema }) dados: CriarChamado) {
    return this.chamados.criarManual(dados);
  }

  @Get('mapa')
  mapa() {
    return this.chamados.mapa();
  }

  /** Lista que o app baixa inteira para funcionar sem sinal. */
  @SoVoluntario()
  @Get('voluntario')
  doVoluntario(@UsuarioAtual() eu: Usuario) {
    return this.chamados.doVoluntario(eu.id);
  }

  @Get(':id')
  detalhe(@Param('id', { schema: idSchema }) id: number) {
    return this.chamados.detalhe(id);
  }

  @Post(':id/concluir')
  @HttpCode(200)
  concluir(
    @Param('id', { schema: idSchema }) id: number,
    @Body({ schema: concluirSchema }) dados: Concluir,
  ) {
    return this.chamados.concluir(id, dados);
  }

  @Post(':id/manter-ativo')
  @HttpCode(200)
  manterAtivo(
    @Param('id', { schema: idSchema }) id: number,
    @Body({ schema: manterAtivoSchema }) dados: ManterAtivo,
  ) {
    return this.chamados.manterAtivo(id, dados);
  }

  @Patch(':id')
  ligarPessoa(
    @Param('id', { schema: idSchema }) id: number,
    @Body({ schema: ligarPessoaSchema })
    dados: { vulneravel_id: number | null },
  ) {
    return this.chamados.ligarPessoa(id, dados.vulneravel_id);
  }

  @Post(':id/aprovar')
  @HttpCode(200)
  aprovar(
    @Param('id', { schema: idSchema }) id: number,
    @UsuarioAtual() eu: Usuario,
  ) {
    return this.chamados.aprovarBusca(id, eu.nome);
  }

  @Post(':id/busca-ativa')
  @HttpCode(200)
  refazer(
    @Param('id', { schema: idSchema }) id: number,
    @Body({ schema: refazerBuscaSchema })
    { raio_m }: { raio_m?: number | null },
  ) {
    return this.chamados.refazerBusca(id, raio_m);
  }

  @SoVoluntario()
  @Put(':id/interesse')
  interesse(
    @Param('id', { schema: idSchema }) id: number,
    @Body({ schema: interesseSchema }) { interesse }: { interesse: boolean },
    @UsuarioAtual() eu: Usuario,
  ) {
    return this.chamados.marcarInteresse(id, eu.id, interesse);
  }

  @SoVoluntario()
  @Post(':id/ninguem-atendeu')
  @HttpCode(200)
  ninguemAtendeu(
    @Param('id', { schema: idSchema }) id: number,
    @Body({ schema: ninguemAtendeuSchema }) dados: NinguemAtendeu,
    @UsuarioAtual() eu: Usuario,
  ) {
    return this.chamados.ninguemAtendeu(id, eu.id, dados);
  }
}

/** Retroalimentação: quanto a sugestão da IA bate com a decisão da Defesa Civil. */
@Controller('ia')
export class ConcordanciaController {
  constructor(private readonly chamados: ChamadosService) {}

  @Get('concordancia')
  concordancia() {
    return this.chamados.concordancia();
  }
}
