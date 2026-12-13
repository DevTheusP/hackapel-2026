/** Espelho das respostas da API (geral/docs/contract.md). */
export type Eu = {
  id: number;
  nome: string;
  contato: string;
  zona_nome: string | null;
  status: 'pendente' | 'aprovado' | 'rejeitado';
  motivo_rejeicao: string | null;
  termos_aceitos_em: string;
};

export type Pessoa = {
  nome: string;
  idade: number | null;
  endereco: string;
  lat: number;
  lon: number;
  mora_sozinho: boolean | null;
  acamado: boolean | null;
  mobilidade_reduzida: boolean | null;
  deficiencia: boolean | null;
  observacao: string | null;
  /** Apoio: vizinho, familiar ou conhecido. Opcional. */
  apoio_nome: string | null;
  apoio_contato: string | null;
};

export type Chamado = {
  id: number;
  origem: 'integracao' | 'manual' | 'busca_ativa';
  categoria: string;
  titulo: string;
  descricao: string;
  acao: 'retirada_antecipada' | 'checagem_pos_evento';
  endereco: string | null;
  lat: number | null;
  lon: number | null;
  zona_nome: string | null;
  liberado_em: string | null;
  status: 'aguardando_atendimento' | 'em_andamento';
  chamado_origem_titulo: string | null;
  vulneravel: Pessoa | null;
  interessados: number;
  eu_tenho_interesse: boolean;
  /** Vida primeiro: a API ordena e explica (ver contract.md, Prioridade). */
  prioridade?: Prioridade;
};

export type Prioridade = {
  pontos: number;
  nivel: 'vida' | 'alta' | 'normal' | 'baixa';
  motivos: string[];
};
