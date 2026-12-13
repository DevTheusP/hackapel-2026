import { z } from 'zod';
import { STATUS_VOLUNTARIO } from './voluntario.entity.js';

export const criarVoluntarioSchema = z.object({
  nome: z.string().trim().min(1).max(120),
  contato: z.string().trim().max(40).nullable().default(null),
  lat: z.number().min(-90).max(90).nullable().default(null),
  lon: z.number().min(-180).max(180).nullable().default(null),
});
export type CriarVoluntario = z.infer<typeof criarVoluntarioSchema>;

export const filtroVoluntariosSchema = z.object({
  status: z.enum(STATUS_VOLUNTARIO).optional(),
});
export type FiltroVoluntarios = z.infer<typeof filtroVoluntariosSchema>;

export const idSchema = z.coerce.number().int().positive();
