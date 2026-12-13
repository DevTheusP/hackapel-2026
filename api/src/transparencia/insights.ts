import { z } from 'zod';
import type { Resultado } from '../chamados/chamado.entity.js';
import type { Necessidade } from '../ia/resumo.js';

/**
 * Estatísticas dos atendimentos para a página pública ("Recuperar: registrar e aprender").
 * Quem calcula os números é o código. A IA só escreve o boletim a partir deles,
 * e o texto só é aceito se cada número citado existir aqui (`numerosConferem`).
 * Nada de nome, endereço ou texto livre: só totais por zona, categoria e necessidade.
 */
export type Insights = {
  visitas: number;
  resolvidos: number;
  encaminhados: number;
  inconclusivos: number;
  em_aberto: number;
  /** Percentuais inteiros sobre as visitas com resultado. */
  pct_resolvidos: number;
  pct_encaminhados: number;
  pct_inconclusivos: number;
  urgencias: number;
  /** Mediana em horas entre o chamado e o resultado da visita (null sem visitas). */
  horas_ate_visita: number | null;
  por_zona: {
    zona: string;
    visitas: number;
    resolvidos: number;
    encaminhados: number;
    inconclusivos: number;
    em_aberto: number;
  }[];
  por_categoria: { categoria: string; visitas: number; em_aberto: number }[];
  /** O que faltou nas casas (extraído pela IA de cada relato), contado por pessoa. */
  necessidades: { necessidade: Necessidade; pessoas: number }[];
  necessidades_por_zona: {
    zona: string;
    necessidades: { necessidade: Necessidade; pessoas: number }[];
  }[];
};

export type Boletim = {
  texto: string;
  /** ia = escrito pelo modelo local e conferido; regra = texto montado pelo código. */
  origem: 'ia' | 'regra';
  modelo: string | null;
};

export type ChamadoParaInsights = {
  id: number;
  status: string;
  resultado: Resultado | null;
  zona: string | null;
  categoria: string;
  criado_em: string;
  concluido_em: string | null;
  atendido_em: string | null;
};
export type RelatoParaInsights = {
  chamado_id: number;
  necessidades: Necessidade[];
  urgente: boolean;
};

export const NOME_NECESSIDADE: Record<Necessidade, string> = {
  remocao: 'retirada de casa',
  remedio: 'remédio',
  agua: 'água',
  alimento: 'comida',
  energia: 'energia',
  abrigo: 'abrigo',
  atendimento_saude: 'atendimento de saúde',
  outro: 'outras necessidades',
};

const pct = (n: number, total: number) =>
  total ? Math.round((n / total) * 100) : 0;

export function calcularInsights(
  chamados: ChamadoParaInsights[],
  relatos: RelatoParaInsights[],
): Insights {
  const comResultado = chamados.filter((c) => c.resultado);
  const conta = (lista: ChamadoParaInsights[], r: Resultado) =>
    lista.filter((c) => c.resultado === r).length;
  const abertos = (lista: ChamadoParaInsights[]) =>
    lista.filter((c) => !c.resultado).length;
  const visitas = comResultado.length;

  // Horas até a visita: do chamado até o resultado (atendido_em ou conclusão)
  const horas = comResultado
    .map((c) => {
      const fim = c.atendido_em ?? c.concluido_em;
      return fim
        ? (Date.parse(fim) - Date.parse(c.criado_em)) / 3_600_000
        : NaN;
    })
    .filter((h) => Number.isFinite(h) && h >= 0)
    .sort((a, b) => a - b);
  const mediana = horas.length
    ? Math.round(horas[Math.floor(horas.length / 2)] * 10) / 10
    : null;

  const zonas = [...new Set(chamados.map((c) => c.zona ?? 'Sem zona'))];
  const daZona = (z: string) =>
    chamados.filter((c) => (c.zona ?? 'Sem zona') === z);
  const categorias = [...new Set(chamados.map((c) => c.categoria))];

  // Uma pessoa conta uma vez por necessidade, mesmo com vários relatos
  const porChamado = new Map<number, Set<Necessidade>>();
  for (const r of relatos)
    for (const n of r.necessidades)
      porChamado.set(
        r.chamado_id,
        (porChamado.get(r.chamado_id) ?? new Set()).add(n),
      );
  const somar = (ids: Set<number>) => {
    const total = new Map<Necessidade, number>();
    for (const [id, ns] of porChamado)
      if (ids.has(id))
        for (const n of ns) total.set(n, (total.get(n) ?? 0) + 1);
    return [...total]
      .map(([necessidade, pessoas]) => ({ necessidade, pessoas }))
      .sort(
        (a, b) =>
          b.pessoas - a.pessoas || a.necessidade.localeCompare(b.necessidade),
      );
  };

  return {
    visitas,
    resolvidos: conta(chamados, 'resolvido'),
    encaminhados: conta(chamados, 'nao_resolvido'),
    inconclusivos: conta(chamados, 'inconclusivo'),
    em_aberto: abertos(chamados),
    pct_resolvidos: pct(conta(chamados, 'resolvido'), visitas),
    pct_encaminhados: pct(conta(chamados, 'nao_resolvido'), visitas),
    pct_inconclusivos: pct(conta(chamados, 'inconclusivo'), visitas),
    urgencias: new Set(
      relatos.filter((r) => r.urgente).map((r) => r.chamado_id),
    ).size,
    horas_ate_visita: mediana,
    por_zona: zonas
      .map((zona) => {
        const l = daZona(zona);
        return {
          zona,
          visitas: l.filter((c) => c.resultado).length,
          resolvidos: conta(l, 'resolvido'),
          encaminhados: conta(l, 'nao_resolvido'),
          inconclusivos: conta(l, 'inconclusivo'),
          em_aberto: abertos(l),
        };
      })
      .sort((a, b) => b.visitas - a.visitas || a.zona.localeCompare(b.zona)),
    por_categoria: categorias
      .map((categoria) => {
        const l = chamados.filter((c) => c.categoria === categoria);
        return {
          categoria,
          visitas: l.filter((c) => c.resultado).length,
          em_aberto: abertos(l),
        };
      })
      .sort((a, b) => b.visitas - a.visitas),
    necessidades: somar(new Set(chamados.map((c) => c.id))),
    necessidades_por_zona: zonas
      .map((zona) => ({
        zona,
        necessidades: somar(new Set(daZona(zona).map((c) => c.id))),
      }))
      .filter((z) => z.necessidades.length),
  };
}

const plural = (n: number, um: string, varios: string) =>
  `${n} ${n === 1 ? um : varios}`;

/** Texto sem IA, sempre correto: usado quando o modelo está fora ou erra um número. */
export function boletimPorRegra(i: Insights): string {
  if (!i.visitas)
    return i.em_aberto
      ? `Ainda não há visitas concluídas. ${plural(i.em_aberto, 'pessoa espera', 'pessoas esperam')} a visita de um voluntário.`
      : 'Ainda não há visitas registradas.';
  // Só cita o que aconteceu: "0 encaminhados" não ajuda quem lê
  const partes = [
    i.resolvidos &&
      `${i.resolvidos} ${i.resolvidos === 1 ? 'caso resolvido' : 'casos resolvidos'} na hora`,
    i.encaminhados &&
      `${i.encaminhados} ${i.encaminhados === 1 ? 'encaminhado' : 'encaminhados'} à Defesa Civil`,
    i.inconclusivos &&
      `${i.inconclusivos} ${i.inconclusivos === 1 ? 'visita' : 'visitas'} sem conseguir ver a pessoa`,
  ].filter(Boolean) as string[];
  const lista =
    partes.length > 1
      ? `${partes.slice(0, -1).join(', ')} e ${partes.at(-1)}`
      : partes[0];
  const frases = [
    `Os voluntários visitaram ${plural(i.visitas, 'pessoa que não usa celular', 'pessoas que não usam celular')}: ${lista}.`,
  ];
  const [n1, n2] = i.necessidades;
  if (n1)
    frases.push(
      `O que mais faltou nas casas foi ${NOME_NECESSIDADE[n1.necessidade]} (${plural(n1.pessoas, 'pessoa', 'pessoas')})` +
        (n2
          ? ` e ${NOME_NECESSIDADE[n2.necessidade]} (${plural(n2.pessoas, 'pessoa', 'pessoas')}).`
          : '.'),
    );
  const zona = i.por_zona[0];
  if (zona?.visitas)
    frases.push(`A zona com mais visitas foi ${zona.zona} (${zona.visitas}).`);
  if (i.em_aberto)
    frases.push(
      `${plural(i.em_aberto, 'pessoa ainda espera', 'pessoas ainda esperam')} a visita.`,
    );
  return frases.join(' ');
}

/** Todos os números do JSON das estatísticas, para conferir o texto da IA. */
function numerosDe(valor: unknown, acc = new Set<number>()): Set<number> {
  if (typeof valor === 'number') acc.add(valor);
  else if (Array.isArray(valor)) valor.forEach((v) => numerosDe(v, acc));
  else if (valor && typeof valor === 'object')
    Object.values(valor).forEach((v) => numerosDe(v, acc));
  return acc;
}

/** Cada número escrito no texto precisa existir nas estatísticas. Senão, a IA inventou. */
export function numerosConferem(texto: string, i: Insights): boolean {
  const permitidos = numerosDe(i);
  const citados = texto.match(/\d+(?:[.,]\d+)?/g) ?? [];
  return citados.every((n) => permitidos.has(Number(n.replace(',', '.'))));
}

export const boletimSchema = z.object({ texto: z.string().min(20).max(900) });

/** Prompt do boletim: só os números, linguagem simples, sem recomendações. */
export function mensagensBoletim(i: Insights) {
  const dados = {
    ...i,
    necessidades: i.necessidades.map((n) => ({
      ...n,
      necessidade: NOME_NECESSIDADE[n.necessidade],
    })),
    necessidades_por_zona: i.necessidades_por_zona.map((z) => ({
      zona: z.zona,
      necessidades: z.necessidades.map((n) => ({
        ...n,
        necessidade: NOME_NECESSIDADE[n.necessidade],
      })),
    })),
  };
  return [
    {
      role: 'system',
      content: `Você escreve o boletim público da Defesa Civil de Pelotas sobre as visitas dos voluntários do NUPDEC a pessoas que não usam celular, depois de eventos climáticos.
Escreva de 3 a 4 frases curtas, em português simples, para a população.
Regras:
- Use SOMENTE os números do JSON, escritos com algarismos exatamente como aparecem. Não some, não arredonde e não calcule nada.
- Não cite nomes de pessoas nem endereços. Não dê conselhos nem recomendações. Não invente causas.
- "encaminhados" são casos que o voluntário não resolveu e passou para a Defesa Civil. "inconclusivos" são visitas em que não deu para ver a pessoa.
- Fale do resultado das visitas, do que mais faltou nas casas e das zonas com mais visitas.
Responda só com o JSON {"texto": "..."}.`,
    },
    { role: 'user', content: JSON.stringify(dados) },
  ];
}
