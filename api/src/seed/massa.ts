import { randomUUID } from 'node:crypto';
import type { Repository } from 'typeorm';
import type { Chamado, Resultado } from '../chamados/chamado.entity.js';
import { webhookSchema } from '../chamados/chamados.schemas.js';
import { cpfDeTeste } from '../comum/comum.js';
import type { ChamadosService } from '../chamados/chamados.service.js';
import type { IntegracoesService } from '../integracoes/integracoes.service.js';
import type { RelatosService } from '../relatos/relatos.service.js';
import type { VoluntariosService } from '../voluntarios/voluntarios.service.js';
import type { VulneraveisService } from '../vulneraveis/vulneraveis.service.js';

/**
 * Massa de demonstração (SEED_MORADORES, padrão 140): moradores fora do digital em grupos
 * pelas 7 macrorregiões, eventos dos últimos 10 dias e visitas com resultados variados, para a
 * página pública e o boletim terem números de verdade. Tudo inventado e reproduzível
 * (sorteio com semente fixa). Os grupos ficam longe dos casos da demo e do Laranjal ao vivo.
 */
export type Dependencias = {
  voluntarios: VoluntariosService;
  vulneraveis: VulneraveisService;
  integracoes: IntegracoesService;
  chamados: ChamadosService;
  relatos: RelatosService;
  chamadosRepo: Repository<Chamado>;
  token: string;
  senha: string;
};

// Centros dos grupos (bairros fictícios), dentro das macrorregiões do GeoPelotas, perto de ruas
// e a mais de 1 km dos casos do seed principal. Também caem certo nas 7 zonas sintéticas (sem DADOS_DIR).
const GRUPOS: [lat: number, lon: number][] = [
  [-31.73, -52.332], // Três Vendas
  [-31.702, -52.31], // Três Vendas
  [-31.652, -52.334], // Três Vendas
  [-31.742, -52.392], // Fragata
  [-31.772, -52.358], // Fragata
  [-31.752, -52.366], // Fragata
  [-31.748, -52.32], // Areal
  [-31.726, -52.31], // Areal
  [-31.742, -52.302], // Areal
  [-31.748, -52.338], // Centro
  [-31.7197, -52.4067], // Barragem (Vila Governaço)
  [-31.7222, -52.4183], // Barragem (Vila Nova)
  [-31.77, -52.322], // São Gonçalo
  [-31.734, -52.214], // Laranjal
  [-31.754, -52.232], // Laranjal
];
/** Onde mora cada voluntário da massa (índice em GRUPOS): um por zona, Três Vendas com dois. */
const CASA_DO_VOLUNTARIO = [0, 3, 6, 9, 10, 12, 13, 1];
const EVENTOS: [categoria: string, titulo: string][] = [
  ['alagamento', 'Ruas alagadas depois da chuva forte'],
  ['vendaval', 'Vendaval com destelhamento'],
  ['falta de luz', 'Bairro sem luz desde a madrugada'],
  ['queda de árvore', 'Árvores caídas na rede elétrica'],
  ['enchente', 'Água do canal subindo nas casas'],
];
const NOMES = [
  'Maria',
  'José',
  'Ana',
  'João',
  'Francisca',
  'Antônio',
  'Lúcia',
  'Pedro',
  'Terezinha',
  'Carlos',
  'Helena',
  'Paulo',
  'Rosa',
  'Sebastião',
  'Irene',
  'Manoel',
  'Neusa',
  'Raimundo',
  'Zilda',
  'Jorge',
  'Odete',
  'Valter',
  'Cleusa',
  'Dirceu',
  'Nair',
  'Osmar',
  'Alzira',
  'Belmiro',
  'Conceição',
  'Ernesto',
];
const SOBRENOMES = [
  'Silva',
  'Souza',
  'Oliveira',
  'Pereira',
  'Costa',
  'Rodrigues',
  'Almeida',
  'Nunes',
  'Lima',
  'Gomes',
  'Ribeiro',
  'Martins',
  'Carvalho',
  'Rocha',
  'Dias',
  'Moreira',
  'Barbosa',
  'Teixeira',
];
const RUAS = [
  'Rua das Palmeiras',
  'Rua dos Ipês',
  'Travessa do Sol',
  'Rua Lagoa Azul',
  'Rua das Violetas',
  'Alameda dos Pinheiros',
  'Rua do Porto',
  'Travessa das Garças',
  'Rua dos Coqueiros',
  'Rua Arroio Doce',
];
const VOLUNTARIOS = [
  'Fábio',
  'Gisele',
  'Heitor',
  'Ingrid',
  'Júlio',
  'Karen',
  'Lauro',
  'Mirela',
];

const TEXTOS: Record<Resultado, string[]> = {
  resolvido: [
    'Fui até a casa, ela está bem e tem tudo o que precisa.',
    'Visitei, está tudo certo. A filha está com ele.',
    'Ela está bem, tem água e remédio em casa.',
    'Passei lá: a casa não foi atingida e ele está bem.',
    'Está tudo bem, o vizinho já tinha passado de manhã.',
  ],
  nao_resolvido: [
    'Está sem remédio da pressão, precisa que alguém traga hoje.',
    'A casa está sem luz desde ontem e ela usa aparelho em casa.',
    'Falta comida em casa, precisa de cesta básica.',
    'Está sem água para beber.',
    'A água entrou na casa, precisa tirar de casa e levar para um abrigo.',
    'Ele está passando mal, com falta de ar, precisa de médico urgente.',
    'A casa foi destelhada e ela precisa de abrigo.',
    'Acabou o remédio e está sem luz.',
  ],
  inconclusivo: [
    'Ninguém atendeu, a casa estava fechada.',
    'Bati várias vezes e ninguém atendeu.',
  ],
};

/** R resolvido · E encaminhado · N não encontrado · A esperando · W voluntário a caminho */
const PADRAO = 'RERWERAERENRERAERWER';

/** Sorteio com semente: a massa sai igual toda vez. */
function sorteador(semente: number) {
  let s = semente;
  const n = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
  return {
    n,
    entre: (a: number, b: number) => a + n() * (b - a),
    um: <T>(lista: T[]) => lista[Math.floor(n() * lista.length)],
  };
}

export async function semearMassa(d: Dependencias, total: number) {
  if (total <= 0) return;
  const r = sorteador(2026);
  const agora = Date.now();
  const iso = (ms: number) =>
    new Date(Math.min(ms, agora - 60_000)).toISOString();

  const voluntarios: number[] = [];
  for (const [i, nome] of VOLUNTARIOS.entries()) {
    const { id } = await d.voluntarios.criar({
      nome,
      contato: `(53) 90000-${String(20 + i).padStart(4, '0')}`,
      cpf: cpfDeTeste(3000 + i),
      lat: GRUPOS[CASA_DO_VOLUNTARIO[i % CASA_DO_VOLUNTARIO.length]][0],
      lon: GRUPOS[CASA_DO_VOLUNTARIO[i % CASA_DO_VOLUNTARIO.length]][1],
      senha: d.senha,
      aceite_termos: true,
    });
    await d.voluntarios.decidir(id, { status: 'aprovado' });
    voluntarios.push(id);
  }

  let visitaN = 0;
  const porGrupo = Math.ceil(total / GRUPOS.length);
  let criados = 0;
  for (const [g, [lat, lon]] of GRUPOS.entries()) {
    const nesteGrupo = Math.min(porGrupo, total - criados);
    if (nesteGrupo <= 0) break;
    for (let k = 0; k < nesteGrupo; k++, criados++) {
      const temApoio = r.n() < 0.6;
      await d.vulneraveis.criar(
        {
          nome: `${r.um(NOMES)} ${r.um(SOBRENOMES)}`,
          idade: Math.round(r.entre(62, 95)),
          cpf: cpfDeTeste(4000 + criados),
          lat: lat + r.entre(-0.0028, 0.0028),
          lon: lon + r.entre(-0.0032, 0.0032),
          endereco: `${r.um(RUAS)}, ${Math.round(r.entre(10, 900))}`,
          mora_sozinho: r.n() < 0.55,
          acamado: r.n() < 0.18,
          mobilidade_reduzida: r.n() < 0.45,
          deficiencia: r.n() < 0.15 ? true : null,
          observacao: null,
          apoio_nome: temApoio
            ? `${r.um(NOMES)} (${r.um(['filha', 'filho', 'vizinha', 'vizinho', 'sobrinha'])})`
            : null,
          apoio_contato: temApoio
            ? `(53) 90000-${String(200 + criados).padStart(4, '0')}`
            : null,
          aceite_termos: true,
        },
        'ativo',
      );
    }

    // O evento que chega de fora para esse grupo, de 1 a 10 dias atrás
    const [categoria, titulo] = EVENTOS[g % EVENTOS.length];
    const quando = agora - r.entre(1, 10) * 86_400_000;
    const { chamado_id } = await d.integracoes.receber(
      d.token,
      webhookSchema.parse({
        id_externo: `MASSA-${String(g + 1).padStart(3, '0')}`,
        categoria,
        titulo,
        local: { lat, lon },
        raio_m: 450,
      }),
    );
    await d.chamadosRepo.update({ id: chamado_id }, { criado_em: iso(quando) });
    const buscas = await d.chamadosRepo.findBy({
      chamado_origem_id: chamado_id,
      origem: 'busca_ativa',
    });

    for (const busca of buscas) {
      await d.chamadosRepo.update(
        { id: busca.id },
        { criado_em: iso(quando + 60_000) },
      );
      // Proporção fixa a cada 20 visitas: 8 resolvidas, 7 encaminhadas, 1 sem encontrar o
      // morador, 2 esperando e 2 com voluntário a caminho (o sorteio puro desviava demais)
      const tipo = PADRAO[visitaN++ % PADRAO.length];
      const voluntario = r.um(voluntarios);
      if (tipo === 'A') continue; // ainda ninguém foi
      await d.chamados.marcarInteresse(busca.id, voluntario, true);
      if (tipo === 'W') {
        await d.chamados.iniciar(busca.id); // voluntário a caminho
        continue;
      }
      const resultado: Resultado =
        tipo === 'R'
          ? 'resolvido'
          : tipo === 'E'
            ? 'nao_resolvido'
            : 'inconclusivo';
      const visita = iso(quando + r.entre(0.5, 30) * 3_600_000);
      if (resultado === 'inconclusivo' && r.n() < 0.5) {
        await d.chamados.ninguemAtendeu(busca.id, voluntario, {
          id: randomUUID(),
          criado_em: visita,
        });
      } else {
        await d.relatos.enviar(voluntario, {
          id: randomUUID(),
          chamado_id: busca.id,
          criado_em: visita,
          lat: busca.lat,
          lon: busca.lon,
          texto: r.um(TEXTOS[resultado]),
          video_chave: null,
          video_segundos: null,
          resultado,
        });
      }
      await d.chamadosRepo.update(
        { id: busca.id },
        { concluido_em: resultado === 'nao_resolvido' ? null : visita },
      );
      // Parte dos encaminhados a Defesa Civil já resolveu
      if (resultado === 'nao_resolvido' && r.n() < 0.45) {
        await d.chamados.concluir(busca.id, {
          status: 'concluido_sucesso',
          conclusao_observacao: 'Defesa Civil atendeu o pedido.',
        });
        await d.chamadosRepo.update(
          { id: busca.id },
          {
            concluido_em: iso(Date.parse(visita) + r.entre(2, 20) * 3_600_000),
          },
        );
      }
    }
  }
}
