import { z } from 'zod';
import { cpfSchema, idSchema, latSchema, lonSchema } from '../comum/comum.js';
import { STATUS_VOLUNTARIO } from './voluntario.entity.js';

export const criarVoluntarioSchema = z.object({
  nome: z.string().trim().min(1, 'Informe o nome').max(120),
  contato: z.string().trim().min(8, 'Informe o telefone com DDD').max(40),
  cpf: cpfSchema,
  endereco: z.string().trim().max(300).nullish(),
  senha: z.string().min(8, 'precisa ter no mínimo 8 caracteres').max(200),
  lat: latSchema.nullable().default(null),
  lon: lonSchema.nullable().default(null),
  aceite_termos: z.literal(true, 'É preciso aceitar os termos'),
});
export type CriarVoluntario = z.infer<typeof criarVoluntarioSchema>;

export const decidirVoluntarioSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('aprovado') }),
  z.object({
    status: z.literal('rejeitado'),
    motivo_rejeicao: z.string().trim().min(1, 'Informe o motivo').max(300),
  }),
]);
export type DecidirVoluntario = z.infer<typeof decidirVoluntarioSchema>;

export const filtroVoluntariosSchema = z.object({
  status: z.enum(STATUS_VOLUNTARIO).optional(),
});
export type FiltroVoluntarios = z.infer<typeof filtroVoluntariosSchema>;

export { idSchema };
