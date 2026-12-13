import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { z } from 'zod';
import { normalizar, raioSchema } from '../comum/comum.js';
import {
  ACOES,
  Configuracao,
  CONFIGURACAO_PADRAO,
} from './configuracao.entity.js';

export const configuracaoSchema = z.object({
  busca_ativa_raio_m: raioSchema,
  busca_ativa_automatica: z.boolean(),
  reatendimento_dias: z.number().int().min(0).max(365).default(7),
  categorias: z
    .array(
      z.object({
        nome: z.string().trim().min(1).max(60),
        acao: z.enum(ACOES),
        raio_m: raioSchema.nullish().transform((r) => r ?? null),
      }),
    )
    .min(1)
    .max(40)
    .refine(
      (c) => new Set(c.map((x) => normalizar(x.nome))).size === c.length,
      'Há categoria repetida',
    ),
});
export type EditarConfiguracao = z.infer<typeof configuracaoSchema>;

@Injectable()
export class ConfiguracaoService {
  constructor(
    @InjectRepository(Configuracao)
    private readonly repo: Repository<Configuracao>,
  ) {}

  async ler(): Promise<Configuracao> {
    const salva = await this.repo.findOneBy({ id: 1 });
    // Banco de antes do raio por categoria: usa o raio padrão de cada uma
    if (!salva) return CONFIGURACAO_PADRAO;
    return Object.assign(salva, {
      categorias: salva.categorias.map((c) => ({
        ...c,
        raio_m:
          c.raio_m === undefined
            ? (CONFIGURACAO_PADRAO.categorias.find(
                (p) => normalizar(p.nome) === normalizar(c.nome),
              )?.raio_m ?? null)
            : c.raio_m,
      })),
    });
  }

  async salvar(dados: EditarConfiguracao) {
    await this.repo.save({ id: 1, ...dados });
    return this.ler();
  }
}
