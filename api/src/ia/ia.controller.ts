import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { z } from 'zod';
import { IaService } from './ia.service.js';

const resumirSchema = z.object({ texto: z.string().trim().min(1).max(5000) });
type Resumir = z.infer<typeof resumirSchema>;

/** Rota de teste da IA. No fluxo real o resumo sai do processamento do relato. */
@Controller('ia')
export class IaController {
  constructor(private readonly ia: IaService) {}

  @Post('resumir')
  @HttpCode(200)
  resumir(@Body({ schema: resumirSchema }) { texto }: Resumir) {
    return this.ia.resumir(texto);
  }
}
