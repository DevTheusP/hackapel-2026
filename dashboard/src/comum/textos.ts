import type { Acao, Origem, StatusChamado, StatusVoluntario, Vulneravel } from '../api/tipos.ts'

export const ORIGEM: Record<Origem, string> = {
  integracao: 'Integração',
  manual: 'Manual',
  busca_ativa: 'Busca ativa',
}
export const STATUS: Record<StatusChamado, string> = {
  aguardando_atendimento: 'Aguardando',
  em_andamento: 'Em andamento',
  concluido_sucesso: 'Concluído',
  concluido_inconclusivo: 'Inconclusivo',
}
export const ACAO: Record<Acao, string> = {
  retirada_antecipada: 'Retirada antecipada (antes da água chegar)',
  checagem_pos_evento: 'Checagem pós-evento (depois da tempestade)',
}
export const VOLUNTARIO: Record<StatusVoluntario, string> = {
  pendente: 'Aguardando',
  aprovado: 'Aprovados',
  rejeitado: 'Rejeitados',
  inativo: 'Inativos',
}
export const SITUACAO = {
  ok: 'Está bem',
  precisa_ajuda: 'Precisa de ajuda',
  removido: 'Já saiu de casa',
  nao_encontrado: 'Não encontrada',
}
export const NECESSIDADE: Record<string, string> = {
  remocao: 'remoção',
  remedio: 'remédio',
  agua: 'água',
  alimento: 'alimento',
  energia: 'energia',
  abrigo: 'abrigo',
  atendimento_saude: 'atendimento de saúde',
  outro: 'outro',
}

export const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

export const estaAberto = (s: StatusChamado) =>
  s === 'aguardando_atendimento' || s === 'em_andamento'

export const data = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—'

export function condicoes(v: Vulneravel): string[] {
  return [
    v.mora_sozinho && 'mora sozinha',
    v.acamado && 'acamada',
    v.mobilidade_reduzida && 'dificuldade para andar',
    v.deficiencia && 'tem deficiência',
  ].filter((t): t is string => Boolean(t))
}

export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

export function dataCurta(iso: string | null) {
  if (!iso) return '—'
  const d = new Date(iso)
  const mes = d.toLocaleString('pt-BR', { month: 'short' }).replace('.', '')
  const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  return `${d.getDate()} ${mes}, ${hora.replace(':', 'h')}`
}
