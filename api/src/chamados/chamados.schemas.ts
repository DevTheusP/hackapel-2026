import { z } from 'zod';
import {
  dataSchema,
  idSchema,
  latSchema,
  lonSchema,
  raioSchema,
} from '../comum/comum.js';
import { ACOES } from '../config/configuracao.entity.js';
import { ORIGENS, STATUS_CHAMADO } from './chamado.entity.js';

const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((t) => t || null);

export const localSchema = z
  .object({
    lat: latSchema.nullish(),
    lon: lonSchema.nullish(),
    rua: textoOpcional(160),
    numero: z
      .union([z.string(), z.number()])
      .nullish()
      .transform(
        (n) =>
          String(n ?? '')
            .trim()
            .slice(0, 20) || null,
      ),
    bairro: textoOpcional(120),
    zona_id: idSchema.nullish(),
  })
  .refine((l) => (l.lat == null) === (l.lon == null), {
    error: 'Informe lat e lon juntos',
  });

/** Campos comuns ao webhook e ao formulário do painel. */
const base = {
  categoria: z.string().trim().min(1, 'Informe a categoria').max(60),
  titulo: z.string().trim().min(1, 'Informe o título').max(160),
  descricao: z.string().trim().max(4000).default(''),
  local: localSchema.nullish().transform((l) => l ?? null),
  raio_m: raioSchema.nullish().transform((r) => r ?? null),
  acao: z
    .enum(ACOES)
    .nullish()
    .transform((a) => a ?? null),
  liberado_em: dataSchema.nullish().transform((d) => d ?? null),
};

export const criarChamadoSchema = z.object({
  ...base,
  vulneravel_id: idSchema.nullish().transform((v) => v ?? null),
  gerar_busca_ativa: z.boolean().default(true),
});
export type CriarChamado = z.infer<typeof criarChamadoSchema>;

export const webhookSchema = z.object({
  ...base,
  id_externo: z
    .union([z.string().trim().min(1).max(120), z.number()])
    .transform(String),
  vulneravel_protocolo: textoOpcional(40),
});
export type ChamadoRecebido = z.infer<typeof webhookSchema>;

const lista = <T extends string>(valores: readonly T[]) =>
  z
    .string()
    .transform((t) => t.split(','))
    .pipe(z.array(z.enum(valores as [T, ...T[]])))
    .optional();

export const filtroChamadosSchema = z.object({
  origem: lista(ORIGENS),
  status: lista(STATUS_CHAMADO),
  categoria: z.string().max(60).optional(),
  zona_id: idSchema.optional(),
});
export type FiltroChamados = z.infer<typeof filtroChamadosSchema>;

export const concluirSchema = z
  .object({
    status: z.enum(['concluido_sucesso', 'concluido_inconclusivo']),
    conclusao_observacao: textoOpcional(2000),
  })
  .refine(
    (c) => c.status === 'concluido_sucesso' || c.conclusao_observacao,
    'Conte o que faltou: a observação é obrigatória quando é inconclusivo',
  );
export type Concluir = z.infer<typeof concluirSchema>;

/** "Manter ativo": o comentário vem preenchido com o motivo da IA e a Defesa Civil pode editar. */
export const manterAtivoSchema = z.object({
  comentario: z.string().trim().min(1, 'Escreva o comentário').max(2000),
});
export type ManterAtivo = z.infer<typeof manterAtivoSchema>;

export const ligarPessoaSchema = z.object({
  vulneravel_id: idSchema.nullable(),
});
// Bairro e zona ignoram o raio; ponto e rua usam o do chamado quando não vem
export const refazerBuscaSchema = z.object({ raio_m: raioSchema.nullish() });
export const interesseSchema = z.object({ interesse: z.boolean() });
export const ninguemAtendeuSchema = z.object({
  id: z.uuid(),
  criado_em: dataSchema,
});
export type NinguemAtendeu = z.infer<typeof ninguemAtendeuSchema>;
