/** Espelho das respostas da API (geral/docs/contract.md). */
export type Acao = 'retirada_antecipada' | 'checagem_pos_evento'
export type Origem = 'integracao' | 'manual' | 'busca_ativa'
export type StatusChamado =
  | 'aguardando_atendimento'
  | 'em_andamento'
  /** O voluntário marcou "não resolvido": está com a Defesa Civil e saiu do app. */
  | 'encaminhado'
  | 'concluido_sucesso'
  | 'concluido_inconclusivo'
/** O voluntário decide como foi a visita (a IA não decide nada). */
export type Resultado = 'resolvido' | 'nao_resolvido' | 'inconclusivo'
export type Comentario = {
  id: number
  autor: 'defesa_civil' | 'sistema'
  texto: string
  criado_em: string
}
export type StatusVoluntario = 'pendente' | 'aprovado' | 'rejeitado' | 'inativo'
export type Area = { type: 'Polygon' | 'MultiPolygon'; coordinates: unknown[] }

export type Saude = {
  ok: boolean
  /** IA local que escreve o boletim público (o vídeo não passa por IA). */
  ia: 'ollama' | 'fallback'
  banco: 'postgres' | 'sqlite'
}

export type Progresso = {
  busca_ativa_total: number
  busca_ativa_aguardando: number
  busca_ativa_em_andamento: number
  busca_ativa_concluidos: number
  busca_ativa_aguardando_aprovacao: number
}

/** Campos fixos do cadastro do morador (contract.md, Prioridade). */
export type PessoaFixa = {
  idade: number | null
  acamado: boolean | null
  mobilidade_reduzida: boolean | null
  mora_sozinho: boolean | null
  deficiencia: boolean | null
}

export type Chamado = Progresso & {
  id: number
  origem: Origem
  categoria: string
  titulo: string
  descricao: string
  acao: Acao
  status: StatusChamado
  endereco: string | null
  lat: number | null
  lon: number | null
  zona_id: number | null
  zona_nome: string | null
  local_tipo: 'ponto' | 'rua' | 'bairro' | 'zona' | null
  raio_m: number | null
  fonte_nome: string | null
  vulneravel_id: number | null
  liberado_em: string | null
  enviado: boolean
  aprovado_em: string | null
  aprovado_por: string | null
  sem_atendimento: boolean
  conclusao_observacao: string | null
  concluido_em: string | null
  resultado?: Resultado | null
  atendido_em?: string | null
  /** Vida primeiro (contract.md, Prioridade). */
  prioridade?: Prioridade
  pessoa?: PessoaFixa | null
  /** Hora em que o voluntário tocou em salvar o último registro de visita (relógio do celular). */
  ultima_visita_em?: string | null
  criado_em: string
}

export type Prioridade = {
  pontos: number
  nivel: 'vida' | 'alta' | 'normal' | 'baixa'
  motivos: string[]
}

export type Relato = {
  id: string
  voluntario_nome: string
  texto: string | null
  video_url: string | null
  video_segundos: number | null
  resumo: {
    situacao: 'ok' | 'precisa_ajuda' | 'removido' | 'nao_encontrado' | null
    pessoas_no_local: number | null
    necessidades: string[]
    urgencia_mencionada: boolean
    resumo: string
  } | null
  /** Regra de palavras-chave do texto (sem IA); nulo sem texto. */
  origem_resumo: 'fallback' | null
  resultado?: Resultado | null
  status: 'pendente' | 'processado'
  criado_em: string
  sincronizado_em: string
}

export type PessoaAchada = {
  id: number
  nome: string
  idade: number | null
  endereco: string
  lat: number
  lon: number
  protocolo: string
  chamado_id: number
  chamado_status: StatusChamado
  enviado: boolean
  sem_atendimento: boolean
  prioridade?: Prioridade
  pessoa?: PessoaFixa | null
}

export type ChamadoDetalhe = Chamado & {
  area_geojson: Area | null
  vulneravel: Vulneravel | null
  chamados_origem: { id: number; titulo: string }[]
  interessados: { id: number; nome: string }[]
  vulneraveis: PessoaAchada[]
  comentarios?: Comentario[]
  relatos: Relato[]
}

export type ChamadoNoMapa = Pick<Chamado, 'id' | 'titulo' | 'status' | 'zona_id'> & {
  lat: number
  lon: number
  area_geojson: Area | null
}

export type Voluntario = {
  id: number
  nome: string | null
  contato: string | null
  /** Só os 11 dígitos; nulo para quem saiu da plataforma. Só o painel recebe. */
  cpf?: string | null
  /** Rua, número, bairro e CEP digitados no cadastro. Só o painel recebe. */
  endereco?: string | null
  zona_nome: string | null
  status: StatusVoluntario
  motivo_rejeicao: string | null
  criado_em: string
  decidido_em: string | null
}

export type Vulneravel = {
  id: number
  nome: string
  idade: number | null
  endereco: string
  lat: number
  lon: number
  zona_id: number | null
  zona_nome?: string | null
  mora_sozinho: boolean | null
  acamado: boolean | null
  mobilidade_reduzida: boolean | null
  deficiencia: boolean | null
  observacao: string | null
  /** Apoio: vizinho, familiar ou conhecido. Opcional. */
  apoio_nome: string | null
  apoio_contato: string | null
  /** Só os 11 dígitos (nulo em cadastros antigos). Só o painel recebe. */
  cpf?: string | null
  protocolo: string
  criado_em: string
  /** `pendente`: aguarda a Defesa Civil, fora do mapa e da busca ativa. */
  status: 'pendente' | 'ativo' | 'visitado_inativo'
  visitado_inativo_em: string | null
  visitado_inativo_por: string | null
}
export type VulneravelDetalhe = Vulneravel & {
  chamados: Pick<Chamado, 'id' | 'origem' | 'titulo' | 'status' | 'criado_em'>[]
}

export type Zona = { id: number; nome: string; voluntarios_aprovados: number; vulneraveis: number }
export type Zonas = { features: { geometry: Area; properties: Zona }[] }

export type Configuracao = {
  busca_ativa_raio_m: number
  busca_ativa_automatica: boolean
  /** Quem foi visto (resolvido ou não resolvido) há menos destes dias não ganha nova busca. 0 = sempre ganha. */
  reatendimento_dias: number
  /** `raio_m` nulo: usa o raio geral. */
  categorias: { nome: string; acao: Acao; raio_m?: number | null }[]
}

export type Fonte = {
  id: number
  nome: string
  ativa: boolean
  criado_em: string
  ultimo_recebimento: string | null
  recebidos: number
}
export type Recebimento = {
  id: number
  recebido_em: string
  id_externo: string | null
  status_processamento: 'ok' | 'erro'
  erro: string | null
  chamado_id: number | null
  busca_ativa_criados: number
  busca_ativa_existentes: number
}

export type Aviso = {
  codigo: string
  descricao: string
  severidade: string | null
  aviso_cor: string | null
  inicio: string | null
  fim: string | null
  riscos: string[]
  instrucoes: string[]
  acao_sugerida: Acao
}
export type Alertas = {
  fonte: 'inmet' | 'indisponivel'
  atualizado_em: string
  avisos: Aviso[]
  nivel_canal: { nivel_m: number; atualizado_em: string; fonte: string } | null
}

export type Transparencia = {
  voluntarios_aprovados: number
  vulneraveis_cadastrados: number
  chamados_aguardando: number
  chamados_em_andamento: number
  chamados_concluidos_sucesso: number
  chamados_concluidos_inconclusivo: number
  /** Não resolvidos pelo voluntário, com a Defesa Civil (a visita foi feita). */
  chamados_encaminhados?: number
  chamados_total: number
  buscas_ativas_total: number
  pessoas_checadas: number
  por_zona: Zona[]
  ultimos_chamados: {
    id: number
    categoria: string
    zona_nome: string | null
    status: StatusChamado
    criado_em: string
  }[]
  atualizado_em: string
}

export type Necessidade =
  | 'remocao'
  | 'remedio'
  | 'agua'
  | 'alimento'
  | 'energia'
  | 'abrigo'
  | 'atendimento_saude'
  | 'outro'

/** GET /transparencia/insights: o código calcula; a IA (local) só escreve o boletim. */
export type Insights = {
  visitas: number
  resolvidos: number
  encaminhados: number
  inconclusivos: number
  em_aberto: number
  pct_resolvidos: number
  pct_encaminhados: number
  pct_inconclusivos: number
  urgencias: number
  horas_ate_visita: number | null
  por_zona: {
    zona: string
    visitas: number
    resolvidos: number
    encaminhados: number
    inconclusivos: number
    em_aberto: number
  }[]
  por_categoria: { categoria: string; visitas: number; em_aberto: number }[]
  necessidades: { necessidade: Necessidade; pessoas: number }[]
  necessidades_por_zona: { zona: string; necessidades: { necessidade: Necessidade; pessoas: number }[] }[]
  boletim: { texto: string; origem: 'ia' | 'regra'; modelo: string | null }
  boletim_atualizando: boolean
  atualizado_em: string
}
