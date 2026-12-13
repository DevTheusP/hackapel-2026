import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Module,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { z } from 'zod';
import { Publico } from '../auth/auth.guard.js';
import { ChamadosModule } from '../chamados/chamados.module.js';
import { idSchema } from '../comum/comum.js';
import { FonteIntegracao, Recebimento } from './integracao.entity.js';
import { IntegracoesService } from './integracoes.service.js';

const criarSchema = z.object({
  nome: z.string().trim().min(1, 'Informe o nome').max(80),
});
const ativarSchema = z.object({ ativa: z.boolean() });

@Controller('integracoes')
export class IntegracoesController {
  constructor(private readonly integracoes: IntegracoesService) {}

  @Get()
  listar() {
    return this.integracoes.listar();
  }

  @Post()
  criar(@Body({ schema: criarSchema }) { nome }: { nome: string }) {
    return this.integracoes.criar(nome);
  }

  /** Webhook: quem autoriza é o token da fonte, não o login. */
  @Publico()
  @Post('chamados')
  @HttpCode(202)
  receber(
    @Headers('x-integracao-token') token: string | undefined,
    @Body() corpo: unknown,
  ) {
    return this.integracoes.receber(token, corpo);
  }

  @Patch(':id')
  ativar(
    @Param('id', { schema: idSchema }) id: number,
    @Body({ schema: ativarSchema }) { ativa }: { ativa: boolean },
  ) {
    return this.integracoes.ativar(id, ativa);
  }

  @Post(':id/token')
  @HttpCode(200)
  trocarToken(@Param('id', { schema: idSchema }) id: number) {
    return this.integracoes.trocarToken(id);
  }

  @Get(':id/recebimentos')
  recebimentos(@Param('id', { schema: idSchema }) id: number) {
    return this.integracoes.ultimos(id);
  }
}

@Module({
  imports: [
    TypeOrmModule.forFeature([FonteIntegracao, Recebimento]),
    ChamadosModule,
  ],
  controllers: [IntegracoesController],
  providers: [IntegracoesService],
  exports: [IntegracoesService],
})
export class IntegracoesModule {}
