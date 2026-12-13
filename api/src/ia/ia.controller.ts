import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { z } from 'zod';
import { correcaoSchema } from './decisao.js';
import { IaService } from './ia.service.js';

const resumirSchema = z.object({ texto: z.string().trim().min(1).max(5000) });
type Resumir = z.infer<typeof resumirSchema>;

const analisarSchema = resumirSchema.extend({
  correcoes: z.array(correcaoSchema).max(50).optional(),
});
type Analisar = z.infer<typeof analisarSchema>;

/** Rotas de teste da IA. No fluxo real o resumo e a sugestão saem do processamento do relato. */
@Controller('ia')
export class IaController {
  constructor(private readonly ia: IaService) {}

  @Post('resumir')
  @HttpCode(200)
  resumir(@Body({ schema: resumirSchema }) { texto }: Resumir) {
    return this.ia.resumir(texto);
  }

  /** Resumo do relato + sugestão de decisão do chamado. */
  @Post('analisar')
  @HttpCode(200)
  async analisar(
    @Body({ schema: analisarSchema }) { texto, correcoes }: Analisar,
  ) {
    const { resumo, origem } = await this.ia.resumir(texto);
    const decisao = await this.ia.sugerirDecisao(texto, resumo, correcoes);
    return {
      resumo,
      origem,
      sugestao: decisao.sugestao,
      origem_sugestao: decisao.origem,
    };
  }
}
