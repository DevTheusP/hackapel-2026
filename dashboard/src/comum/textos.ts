import type { Acao, Origem, Resultado, StatusChamado, StatusVoluntario, Vulneravel } from '../api/tipos.ts'

export const ORIGEM: Record<Origem, string> = {
  integracao: 'Integração',
  manual: 'Manual',
  busca_ativa: 'Busca ativa',
}
export const STATUS: Record<StatusChamado, string> = {
  aguardando_atendimento: 'Aguardando',
  em_andamento: 'Em andamento',
  encaminhado: 'Encaminhado à Defesa Civil',
  concluido_sucesso: 'Concluído',
  concluido_inconclusivo: 'Inconclusivo',
}
/** O que o voluntário disse da visita. Quem decide é ele, não a IA. */
export const RESULTADO: Record<Resultado, string> = {
  resolvido: 'Resolvido',
  nao_resolvido: 'Não resolvido',
  inconclusivo: 'Inconclusivo',
}
export const COR_RESULTADO: Record<Resultado, string> = {
  resolvido: 'verde',
  nao_resolvido: 'laranja',
  inconclusivo: '',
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

/** "(53) 99999-9999" ou "(53) 3222-2222". O que não parece telefone volta como veio. */
export function telefone(texto: string): string {
  const d = texto.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '')
  if (/[a-z]/i.test(texto) || (d.length !== 10 && d.length !== 11)) return texto
  return `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}`
}

export const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

/** Aberto para os voluntários (aparece no app). */
export const estaAberto = (s: StatusChamado) =>
  s === 'aguardando_atendimento' || s === 'em_andamento'

/** Ainda não encerrado: os abertos e os encaminhados à Defesa Civil. */
export const naoEncerrado = (s: StatusChamado) => estaAberto(s) || s === 'encaminhado'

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

/**
 * O chamado de fora (falta de luz, árvore...) não aparece no painel: ele só gera as buscas ativas.
 * Depois de criar um, a lista de chamados mostra o que ele gerou.
 */
export function avisoDoRecebido(total: number, aprovar = 0, semLocal = false) {
  if (semLocal) return 'Não achamos esse local no mapa. Nenhuma busca ativa foi criada.'
  if (!total) return 'Nenhum morador fora do digital cadastrado nessa área. Nenhuma busca ativa foi criada.'
  const espera = aprovar ? ` ${plural(aprovar, 'busca espera', 'buscas esperam')} a sua aprovação.` : ''
  return `Chamado recebido: ${plural(total, 'morador fora do digital entrou', 'moradores fora do digital entraram')} na busca ativa.${espera}`
}

export function dataCurta(iso: string | null) {
  if (!iso) return '—'
  const d = new Date(iso)
  const mes = d.toLocaleString('pt-BR', { month: 'short' }).replace('.', '')
  const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  return `${d.getDate()} ${mes}, ${hora.replace(':', 'h')}`
}
