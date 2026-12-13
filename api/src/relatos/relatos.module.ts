import {
  Body,
  Controller,
  HttpCode,
  Module,
  Param,
  Post,
} from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { z } from 'zod';
import { RESULTADOS } from '../chamados/chamado.entity.js';
import {
  SoVoluntario,
  UsuarioAtual,
  type Usuario,
} from '../auth/auth.guard.js';
import { ChamadosModule } from '../chamados/chamados.module.js';
import {
  dataSchema,
  idSchema,
  latSchema,
  lonSchema,
  uuidSchema,
} from '../comum/comum.js';
import { IaModule } from '../ia/ia.module.js';
import { Arquivo, Relato } from './relato.entity.js';
import { RelatosService } from './relatos.service.js';

const uploadSchema = z.object({
  chamado_id: idSchema,
  content_type: z.string(),
  bytes: z.number().int().positive(),
  segundos: z.number().int(),
});
export type PedirUpload = z.infer<typeof uploadSchema>;

const relatoSchema = z
  .object({
    id: uuidSchema,
    chamado_id: idSchema,
    criado_em: dataSchema,
    lat: latSchema.nullable().default(null),
    lon: lonSchema.nullable().default(null),
    texto: z
      .string()
      .trim()
      .max(500)
      .nullish()
      .transform((t) => t || null),
    video_chave: z.string().nullable().default(null),
    video_segundos: z.number().int().nullable().default(null),
    // O voluntário diz como foi: resolvido, não resolvido (vai para a Defesa Civil) ou inconclusivo
    resultado: z.enum(RESULTADOS).nullable().default(null),
  })
  .refine((r) => r.texto || r.video_chave, 'Grave um vídeo ou escreva algo');
export type EnviarRelato = z.infer<typeof relatoSchema>;

@SoVoluntario()
@Controller('relatos')
export class RelatosController {
  constructor(private readonly relatos: RelatosService) {}

  @Post(':id/upload')
  @HttpCode(200)
  pedirUpload(
    @Param('id', { schema: uuidSchema }) id: string,
    @Body({ schema: uploadSchema }) dados: PedirUpload,
    @UsuarioAtual() eu: Usuario,
  ) {
    return this.relatos.pedirUpload(id, eu.id, dados);
  }

  @Post()
  @HttpCode(202)
  enviar(
    @Body({ schema: relatoSchema }) dados: EnviarRelato,
    @UsuarioAtual() eu: Usuario,
  ) {
    return this.relatos.enviar(eu.id, dados);
  }
}

@Module({
  imports: [
    TypeOrmModule.forFeature([Relato, Arquivo]),
    ChamadosModule,
    IaModule,
  ],
  controllers: [RelatosController],
  providers: [RelatosService],
  exports: [RelatosService],
})
export class RelatosModule {}
