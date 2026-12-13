import { normalizar } from '../comum/comum.js';
import type { Resumo } from '../ia/resumo.js';

/**
 * Prioridade da busca ativa: regra com pontuação visível, sem modelo de previsão.
 * Vida primeiro: urgência, "Ninguém atendeu" e relatos que divergem passam na frente de tudo;
 * depois vulnerabilidade × evento; depois contexto. Todos os pesos são [estimativa]
 * (geral/docs/pitch/ia-decisao-e-busca-ativa.md, seção 5) e precisam ser validados com a Defesa Civil.
 */
export type Prioridade = {
  pontos: number;
  /** vida: risco à vida agora · alta (60+ pontos) · normal · baixa: último relato diz que está bem. */
  nivel: 'vida' | 'alta' | 'normal' | 'baixa';
  /** Por que está nesta posição, do mais grave para o menos. */
  motivos: string[];
};

export type PessoaDaPrioridade = {
  idade: number | null;
  mora_sozinho: boolean | null;
  acamado: boolean | null;
  mobilidade_reduzida: boolean | null;
  deficiencia: boolean | null;
};

export type EntradaDaPrioridade = {
  categoria: string;
  pessoa: PessoaDaPrioridade | null;
  /** Relatos processados, do mais novo para o mais antigo. */
  relatos: { resumo: Resumo | null; criado_em: string }[];
  /** O último relato fala em urgência (palavra-chave de risco no texto). */
  urgenciaPendente?: boolean;
  /** Último "Ninguém atendeu" deste chamado. */
  ninguem_atendeu_em: string | null;
  interessados: number;
  /** Desde quando dá para ir (liberado_em ou criado_em). */
  aberto_desde: string;
  /** Outros chamados (fora a origem) perto da pessoa nas últimas 6 h. */
  chamados_perto: number;
  aberto: boolean;
  agora: Date;
};

export const PESOS = {
  urgencia: 100,
  ninguemAtendeu: 60,
  ninguemAtendeuPorHora: 10,
  ninguemAtendeuMaxHoras: 6,
  divergencia: 40,
  precisaAjuda: 30,
  acamado: 30,
  acamadoNoEvento: 20,
  mobilidade: 20,
  mobilidadeNaAgua: 10,
  moraSozinho: 15,
  deficiencia: 10,
  idade80: 10,
  idade70: 5,
  chamadoPerto: 10,
  chamadosPertoMax: 3,
  ninguemVai: 10,
  ninguemVaiDemora: 10,
  /** Minutos sem ninguém indo até virar alerta. */
  minutosSemNinguem: 30,
  /** Último relato diz que está bem: vai para o fim, mas nunca some. */
  estaBem: -200,
} as const;

/** Eventos em que ficar acamado ou sem andar pesa mais. */
/** "Queda de Árvore" → "queda de arvore". */
export const chaveDaCategoria = (nome: string) =>
  normalizar(nome).toLowerCase().trim();

const SEM_ENERGIA_OU_AGUA = ['falta de luz', 'enchente'];
const AGUA = ['alagamento', 'enchente', 'deslizamento'];

const pede = (r: Resumo | null) =>
  !!r && (r.urgencia_mencionada || r.situacao === 'precisa_ajuda');

function tempo(minutos: number): string {
  if (minutos < 60) return `${Math.max(1, Math.round(minutos))} min`;
  const h = Math.floor(minutos / 60);
  return h === 1 ? '1 hora' : `${h} horas`;
}

export function semRespostaAtual(visita: string | null, ultimoRelato?: string) {
  return visita &&
    (!ultimoRelato || Date.parse(ultimoRelato) < Date.parse(visita))
    ? visita
    : null;
}

export function calcularPrioridade(e: EntradaDaPrioridade): Prioridade {
  const motivos: string[] = [];
  let pontos = 0;
  let vida = false;
  const somar = (p: number, motivo?: string) => {
    pontos += p;
    if (motivo) motivos.push(motivo);
  };
  const categoria = chaveDaCategoria(e.categoria);
  const minutos = (iso: string) =>
    (e.agora.getTime() - new Date(iso).getTime()) / 60_000;

  // 1. Risco à vida
  const ultimo = e.relatos[0]?.resumo ?? null;
  if (ultimo?.urgencia_mencionada) {
    vida = true;
    somar(PESOS.urgencia, 'Urgência no último relato');
  } else if (!ultimo && e.urgenciaPendente) {
    vida = true;
    somar(PESOS.urgencia, 'Urgência pendente em relato anterior');
  } else if (ultimo?.situacao === 'precisa_ajuda') {
    somar(PESOS.precisaAjuda, 'Precisa de ajuda (último relato)');
  }
  const semResposta = semRespostaAtual(
    e.ninguem_atendeu_em,
    e.relatos[0]?.criado_em,
  );
  if (semResposta) {
    vida = true;
    // O relógio do celular pode estar adiantado em relação ao servidor.
    const m = Math.max(0, minutos(semResposta));
    const horas = Math.min(PESOS.ninguemAtendeuMaxHoras, Math.floor(m / 60));
    somar(
      PESOS.ninguemAtendeu + horas * PESOS.ninguemAtendeuPorHora,
      `Ninguém atendeu há ${tempo(m)}`,
    );
  }
  const divergem =
    !!ultimo && !pede(ultimo) && e.relatos.slice(1).some((r) => pede(r.resumo));
  if (divergem) {
    vida = true;
    somar(PESOS.divergencia, 'Relatos divergem: um pediu ajuda');
  }

  // 2. Vulnerabilidade × evento
  const p = e.pessoa;
  if (p?.acamado) {
    const noEvento = SEM_ENERGIA_OU_AGUA.includes(categoria);
    somar(
      PESOS.acamado + (noEvento ? PESOS.acamadoNoEvento : 0),
      noEvento ? `Acamada em ${e.categoria}` : 'Acamada',
    );
  }
  if (p?.mobilidade_reduzida) {
    const naAgua = AGUA.includes(categoria);
    somar(
      PESOS.mobilidade + (naAgua ? PESOS.mobilidadeNaAgua : 0),
      naAgua
        ? `Dificuldade para andar em ${e.categoria}`
        : 'Dificuldade para andar',
    );
  }
  if (p?.mora_sozinho) somar(PESOS.moraSozinho, 'Mora sozinha');
  if (p?.deficiencia) somar(PESOS.deficiencia, 'Tem deficiência');
  if (p?.idade != null && p.idade >= 80)
    somar(PESOS.idade80, `${p.idade} anos`);
  else if (p?.idade != null && p.idade >= 70)
    somar(PESOS.idade70, `${p.idade} anos`);

  // 3. Contexto
  const perto = Math.min(PESOS.chamadosPertoMax, e.chamados_perto);
  if (perto)
    somar(
      perto * PESOS.chamadoPerto,
      e.chamados_perto === 1
        ? 'Outro chamado perto nas últimas 6 h'
        : `${e.chamados_perto} outros chamados perto nas últimas 6 h`,
    );
  if (e.aberto && e.interessados === 0) {
    const m = minutos(e.aberto_desde);
    if (m >= PESOS.minutosSemNinguem)
      somar(
        PESOS.ninguemVai + PESOS.ninguemVaiDemora,
        `Ninguém vai há ${tempo(m)}`,
      );
    else somar(PESOS.ninguemVai, 'Ninguém vai ainda');
  }

  // Último relato tranquilo e sem divergência: fim da fila, sem sumir
  const bem =
    !vida &&
    !!ultimo &&
    (ultimo.situacao === 'ok' || ultimo.situacao === 'removido') &&
    !ultimo.urgencia_mencionada &&
    ultimo.necessidades.length === 0;
  if (bem) {
    pontos += PESOS.estaBem;
    motivos.unshift(
      ultimo.situacao === 'ok'
        ? 'Último relato: está bem'
        : 'Último relato: já saiu de casa',
    );
  }

  return {
    pontos,
    nivel: vida ? 'vida' : bem ? 'baixa' : pontos >= 60 ? 'alta' : 'normal',
    motivos,
  };
}

const ORDEM_NIVEL = { vida: 0, alta: 1, normal: 2, baixa: 3 } as const;

/** Mais urgente primeiro: nível, depois pontos. */
export const compararPrioridade = (a: Prioridade, b: Prioridade) =>
  ORDEM_NIVEL[a.nivel] - ORDEM_NIVEL[b.nivel] || b.pontos - a.pontos;

/** Raio da busca ativa por categoria, em metros [estimativa]. Sem categoria aqui, vale o padrão. */
export const RAIO_DA_CATEGORIA: Record<string, number> = {
  'queda de arvore': 100,
  alagamento: 300,
  vendaval: 500,
  'falta de luz': 1000,
};
