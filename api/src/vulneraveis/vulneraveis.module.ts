import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Module,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { z } from 'zod';
import { Publico } from '../auth/auth.guard.js';
import {
  BuscaOrigem,
  Chamado,
  Interesse,
  SemAtendimento,
  Comentario,
  DecisaoIa,
} from '../chamados/chamado.entity.js';
import { idSchema, latSchema, lonSchema } from '../comum/comum.js';
import { Arquivo, Relato } from '../relatos/relato.entity.js';
import { VoluntariosModule } from '../voluntarios/voluntarios.module.js';
import {
  CADASTRADO_POR,
  STATUS_VULNERAVEL,
  Vulneravel,
} from './vulneravel.entity.js';
import { VulneraveisService } from './vulneraveis.service.js';

const simNaoNaoSei = z.boolean().nullable().default(null);
const criarSchema = z.object({
  nome: z.string().trim().min(1, 'Informe o nome').max(120),
  idade: z.number().int().min(0).max(130).nullable().default(null),
  endereco: z.string().trim().min(1, 'Informe o endereço').max(300),
  // Obrigatórios: sem localização, a busca ativa nunca acha a pessoa
  lat: latSchema,
  lon: lonSchema,
  mora_sozinho: simNaoNaoSei,
  acamado: simNaoNaoSei,
  mobilidade_reduzida: simNaoNaoSei,
  deficiencia: simNaoNaoSei,
  observacao: z
    .string()
    .trim()
    .max(300)
    .nullish()
    .transform((t) => t || null),
  contato_referencia: z
    .string()
    .trim()
    .max(40)
    .nullish()
    .transform((t) => t || null),
  cadastrado_por: z.enum(CADASTRADO_POR),
  aceite_termos: z.literal(true, 'É preciso aceitar os termos'),
});
export type CriarVulneravel = z.infer<typeof criarSchema>;

const filtroSchema = z.object({
  busca: z.string().trim().max(120).optional(),
  zona_id: idSchema.optional(),
  status: z.enum(STATUS_VULNERAVEL).optional(),
});
export type FiltroVulneraveis = z.infer<typeof filtroSchema>;

@Controller('vulneraveis')
export class VulneraveisController {
  constructor(private readonly vulneraveis: VulneraveisService) {}

  /** Família ou vizinho cadastra sem login e recebe só o protocolo e a zona. */
  @Publico()
  @Post()
  criar(@Body({ schema: criarSchema }) dados: CriarVulneravel) {
    return this.vulneraveis.criar(dados);
  }

  @Get()
  listar(@Query({ schema: filtroSchema }) filtro: FiltroVulneraveis) {
    return this.vulneraveis.listar(filtro);
  }

  @Get(':id')
  buscar(@Param('id', { schema: idSchema }) id: number) {
    return this.vulneraveis.buscar(id);
  }

  /** Só a Defesa Civil, depois que família ou vizinho confirmou que a pessoa não mora mais ali. */
  @Post(':id/inativar')
  @HttpCode(200)
  inativar(@Param('id', { schema: idSchema }) id: number) {
    return this.vulneraveis.inativar(id);
  }

  @Post(':id/reativar')
  @HttpCode(200)
  reativar(@Param('id', { schema: idSchema }) id: number) {
    return this.vulneraveis.reativar(id);
  }

  @Delete(':id')
  @HttpCode(204)
  async excluir(@Param('id', { schema: idSchema }) id: number) {
    await this.vulneraveis.excluir(id);
  }
}

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Vulneravel,
      Chamado,
      BuscaOrigem,
      Interesse,
      SemAtendimento,
      Comentario,
      DecisaoIa,
      Relato,
      Arquivo,
    ]),
    VoluntariosModule,
  ],
  controllers: [VulneraveisController],
  providers: [VulneraveisService],
  exports: [VulneraveisService],
})
export class VulneraveisModule {}
