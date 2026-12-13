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
      ? `Ainda não há visitas concluídas. ${plural(i.em_aberto, 'morador fora do digital espera', 'moradores fora do digital esperam')} a visita de um voluntário.`
      : 'Ainda não há visitas registradas.';
  // Só cita o que aconteceu: "0 encaminhados" não ajuda quem lê
  const partes = [
    i.resolvidos &&
      `${i.resolvidos} ${i.resolvidos === 1 ? 'caso resolvido' : 'casos resolvidos'} na hora`,
    i.encaminhados &&
      `${i.encaminhados} ${i.encaminhados === 1 ? 'encaminhado' : 'encaminhados'} à Defesa Civil`,
    i.inconclusivos &&
      `${i.inconclusivos} ${i.inconclusivos === 1 ? 'visita' : 'visitas'} sem encontrar o morador`,
  ].filter(Boolean) as string[];
  const lista =
    partes.length > 1
      ? `${partes.slice(0, -1).join(', ')} e ${partes.at(-1)}`
      : partes[0];
  const frases = [
    `Os voluntários visitaram ${plural(i.visitas, 'morador fora do digital', 'moradores fora do digital')}: ${lista}.`,
  ];
  const [n1, n2] = i.necessidades;
  if (n1)
    frases.push(
      `O que mais faltou nas casas foi ${NOME_NECESSIDADE[n1.necessidade]} (${plural(n1.pessoas, 'morador', 'moradores')})` +
        (n2
          ? ` e ${NOME_NECESSIDADE[n2.necessidade]} (${plural(n2.pessoas, 'morador', 'moradores')}).`
          : '.'),
    );
  const zona = i.por_zona[0];
  if (zona?.visitas)
    frases.push(`A zona com mais visitas foi ${zona.zona} (${zona.visitas}).`);
  if (i.em_aberto)
    frases.push(
      `${plural(i.em_aberto, 'morador ainda espera', 'moradores ainda esperam')} a visita.`,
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

/**
 * Fatos que a IA pode usar, já escritos pelo código. Zona sem visita não entra:
 * modelos pequenos tendem a citar tudo o que veem.
 */
export function fatosDoBoletim(i: Insights): string[] {
  const fatos = [boletimPorRegra(i)];
  for (const z of i.por_zona.filter((z) => z.visitas))
    fatos.push(
      `${z.zona}: ${plural(z.visitas, 'visita', 'visitas')}, ${z.resolvidos} ${z.resolvidos === 1 ? 'resolvida' : 'resolvidas'}, ${z.encaminhados} ${z.encaminhados === 1 ? 'encaminhada' : 'encaminhadas'} à Defesa Civil.`,
    );
  for (const c of i.por_categoria.filter((c) => c.visitas))
    fatos.push(
      `Evento ${c.categoria}: ${plural(c.visitas, 'visita', 'visitas')}.`,
    );
  if (i.horas_ate_visita !== null)
    fatos.push(
      `Tempo típico entre o chamado e a visita: ${String(i.horas_ate_visita).replace('.', ',')} horas.`,
    );
  return fatos;
}

/**
 * O texto da IA só vale se: todo número citado estiver nos fatos e toda zona ou
 * categoria citada estiver nos fatos (nada de "seguida pela Fragata" sem visita).
 */
export function textoConfere(texto: string, i: Insights): boolean {
  const fatos = fatosDoBoletim(i).join(' ');
  const numeros = (t: string) =>
    (t.match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) => Number(n.replace(',', '.')));
  const permitidos = new Set(numeros(fatos));
  if (!numeros(texto).every((n) => permitidos.has(n))) return false;
  const baixo = (t: string) => t.toLocaleLowerCase('pt-BR');
  const nomes = [
    ...i.por_zona.map((z) => z.zona),
    ...i.por_categoria.map((c) => c.categoria),
  ];
  return nomes.every(
    (n) => !baixo(texto).includes(baixo(n)) || baixo(fatos).includes(baixo(n)),
  );
}

/** A IA só reescreve fatos prontos, em linguagem simples, sem acrescentar nada. */
export function mensagensBoletim(i: Insights) {
  return [
    {
      role: 'system',
      content: `Você reescreve o boletim público da Defesa Civil de Pelotas sobre as visitas de voluntários a moradores fora do digital (que não usam celular), depois de eventos climáticos.
Reescreva os FATOS abaixo em 3 ou 4 frases curtas, em português correto e simples, para a população.
Regras:
- Use só o que está nos fatos. Não acrescente nenhum número, lugar, evento, causa ou conselho.
- Escreva os números com algarismos, exatamente como nos fatos.
- Não cite nomes de pessoas nem endereços.
Responda só com o JSON {"texto": "..."}.`,
    },
    {
      role: 'user',
      content: `FATOS:\n- ${fatosDoBoletim(i).join('\n- ')}`,
    },
  ];
}
