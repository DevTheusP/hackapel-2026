import {
  Injectable,
  Logger,
  Module,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';
import { Chamado } from '../chamados/chamado.entity.js';
import { ChamadosModule } from '../chamados/chamados.module.js';
import { webhookSchema } from '../chamados/chamados.schemas.js';
import { ChamadosService } from '../chamados/chamados.service.js';
import { cpfDeTeste, hashDeToken } from '../comum/comum.js';
import { GeoService } from '../geo/geo.service.js';
import { FonteIntegracao } from '../integracoes/integracao.entity.js';
import { IntegracoesModule } from '../integracoes/integracoes.module.js';
import { IntegracoesService } from '../integracoes/integracoes.service.js';
import { RelatosModule } from '../relatos/relatos.module.js';
import { RelatosService } from '../relatos/relatos.service.js';
import { VoluntariosModule } from '../voluntarios/voluntarios.module.js';
import { VoluntariosService } from '../voluntarios/voluntarios.service.js';
import { VulneraveisModule } from '../vulneraveis/vulneraveis.module.js';
import { VulneraveisService } from '../vulneraveis/vulneraveis.service.js';
import { semearMassa } from './massa.js';

/** Só para desenvolvimento e demonstração. */
export const SENHA_DO_SEED = 'voluntario-local';
export const TOKEN_DO_SEED = 'token-local-de-exemplo';

/**
 * Centro da demonstração, no Laranjal. Pessoas, telefones e endereços são inventados.
 * Os telefones usam (53) 90000-xxxx: celular no Brasil começa com 96 a 99, então não são de ninguém.
 */
export const PONTO_DA_DEMO = { lat: -31.7665, lon: -52.233 };

// Nomes de apoio (vizinho, familiar ou conhecido), todos inventados
const APOIOS = [
  'Carla (filha)',
  'Seu Jorge (vizinho)',
  'Marta (sobrinha)',
  'Rosa (vizinha)',
  'Paulo (filho)',
];

const VOLUNTARIOS = [
  { nome: 'Ana', contato: '(53) 90000-0001', lat: -31.766, lon: -52.234 },
  { nome: 'Bruno', contato: '(53) 90000-0002', lat: -31.768, lon: -52.231 },
  { nome: 'Diego', contato: '(53) 90000-0003', lat: -31.764, lon: -52.299 },
  { nome: 'Elisa', contato: '(53) 90000-0004', lat: -31.764, lon: -52.345 },
];

// Bairros de Pelotas, com pessoas e endereços fictícios.
type Linha = [
  nome: string,
  endereco: string,
  idade: number,
  lat: number,
  lon: number,
  moraSozinho: boolean | null,
  acamado: boolean | null,
  mobilidadeReduzida: boolean | null,
  deficiencia: boolean | null,
  observacao: string | null,
];
const VULNERAVEIS: Linha[] = [
  // A menos de 300 m do ponto da demonstração
  [
    'Maria de Lourdes Silveira',
    'Rua dos Juncos, 128',
    80,
    -31.7668,
    -52.2336,
    true,
    false,
    true,
    null,
    'Anda de bengala; remédio de pressão todo dia',
  ],
  [
    'Pedro Nunes',
    'Rua das Garças, 54',
    77,
    -31.7659,
    -52.2325,
    false,
    true,
    true,
    null,
    'Passa o dia na cama; a filha sai para trabalhar',
  ],
  [
    'Iolanda Marques',
    'Travessa Lagoa Clara, 17',
    88,
    -31.7672,
    -52.2318,
    true,
    false,
    true,
    null,
    'Não ouve bem, bata forte na porta',
  ],
  [
    'Osvaldo Ramos',
    'Rua das Garças, 182',
    71,
    -31.7653,
    -52.2334,
    true,
    false,
    false,
    true,
    'Cego; avise quem é ao chegar',
  ],
  [
    'Teresa Machado',
    'Rua dos Juncos, 215',
    83,
    -31.7676,
    -52.2342,
    false,
    false,
    true,
    null,
    'Usa cadeira de rodas; 2 degraus na entrada',
  ],
  // Entre 300 m e 600 m
  [
    'Jurema Costa',
    'Alameda dos Salgueiros, 85',
    79,
    -31.7665,
    -52.2285,
    true,
    false,
    null,
    null,
    null,
  ],
  [
    'Adão Pires',
    'Travessa do Vento Sul, 41',
    85,
    -31.7625,
    -52.233,
    true,
    false,
    true,
    null,
    'Usa oxigênio em casa',
  ],
  // Outras regiões
  [
    'Neli Monteiro',
    'Rua das Hortênsias, 112',
    74,
    -31.7601,
    -52.3012,
    true,
    false,
    null,
    null,
    null,
  ],
  [
    'Valdir Cardoso',
    'Travessa dos Ipês, 28',
    81,
    -31.7585,
    -52.2985,
    false,
    true,
    true,
    null,
    'Precisa de maca',
  ],
  [
    'Cecília Alves',
    'Rua das Figueiras, 318',
    90,
    -31.764,
    -52.3421,
    true,
    false,
    true,
    null,
    'Mora no 2º andar, sem elevador',
  ],
  [
    'Rubens Ferreira',
    'Rua dos Pessegueiros, 73',
    69,
    -31.7702,
    -52.339,
    null,
    false,
    false,
    true,
    'Surdo; fale de frente',
  ],
  [
    'Alzira Duarte',
    'Rua das Acácias, 205',
    78,
    -31.7551,
    -52.3802,
    true,
    false,
    true,
    null,
    'Tem cachorro bravo',
  ],
];

/** SEED=demo preenche um banco vazio com dados inventados. Nunca mexe em banco com dados. */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly voluntarios: VoluntariosService,
    private readonly vulneraveis: VulneraveisService,
    private readonly integracoes: IntegracoesService,
    private readonly chamados: ChamadosService,
    private readonly relatos: RelatosService,
    @InjectRepository(FonteIntegracao)
    private readonly fontes: Repository<FonteIntegracao>,
    @InjectRepository(Chamado)
    private readonly chamadosRepo: Repository<Chamado>,
    private readonly geo: GeoService,
  ) {}

  async onApplicationBootstrap() {
    if (process.env.SEED !== 'demo') return;
    if ((await this.vulneraveis.listar({})).length) return;
    if ((await this.voluntarios.listar({})).length) return;

    const voluntario = new Map<string, number>();
    for (const [i, v] of VOLUNTARIOS.entries()) {
      const { id } = await this.voluntarios.criar({
        ...v,
        cpf: cpfDeTeste(1000 + i),
        senha: SENHA_DO_SEED,
        aceite_termos: true,
      });
      await this.voluntarios.decidir(id, { status: 'aprovado' });
      voluntario.set(v.nome, id);
    }
    // O cadastro começa pendente até a Defesa Civil decidir no painel.
    await this.voluntarios.criar({
      nome: 'Luísa Farias',
      contato: '(53) 90000-0005',
      cpf: cpfDeTeste(1999),
      lat: -31.7652,
      lon: -52.2324,
      senha: SENHA_DO_SEED,
      aceite_termos: true,
    });

    const pessoa = new Map<string, number>();
    let n = 100;
    for (const [
      nome,
      endereco,
      idade,
      lat,
      lon,
      so,
      cama,
      anda,
      def,
      obs,
    ] of VULNERAVEIS) {
      n++;
      const { id } = await this.vulneraveis.criar(
        {
          nome,
          idade,
          cpf: cpfDeTeste(2000 + n),
          lat,
          lon,
          endereco,
          mora_sozinho: so,
          acamado: cama,
          mobilidade_reduzida: anda,
          deficiencia: def,
          observacao: obs,
          // A cada quatro pessoas, uma sem apoio (o painel mostra "Sem apoio")
          apoio_nome: n % 4 ? APOIOS[n % APOIOS.length] : null,
          apoio_contato: n % 4 ? `(53) 90000-0${n}` : null,
          aceite_termos: true,
        },
        'ativo',
      );
      pessoa.set(nome, id);
    }
    // Um cadastro recém-chegado, esperando a Defesa Civil aprovar (fora do mapa e da busca)
    await this.vulneraveis.criar({
      nome: 'Noemi Rocha',
      idade: 86,
      cpf: cpfDeTeste(2999),
      lat: -31.7612,
      lon: -52.3405,
      endereco: 'Rua dos Cedros, 47',
      mora_sozinho: true,
      acamado: false,
      mobilidade_reduzida: true,
      deficiencia: null,
      observacao: 'Não usa celular; a vizinha passa lá todo dia',
      apoio_nome: 'Sônia (vizinha)',
      apoio_contato: '(53) 90000-0113',
      aceite_termos: true,
    });
    await this.fontes.save({
      nome: 'Central 199 (exemplo)',
      token_hash: hashDeToken(TOKEN_DO_SEED),
      ativa: true,
      criado_em: new Date().toISOString(),
    });
    // Entra pela mesma porta de um sistema de verdade
    await this.integracoes.receber(
      TOKEN_DO_SEED,
      webhookSchema.parse({
        id_externo: 'EXEMPLO-0001',
        categoria: 'falta de luz',
        titulo: 'Sem luz depois do temporal',
        descricao:
          'Poste caído. Moradores relatam falta de energia desde a madrugada.',
        local: { lat: -31.7593, lon: -52.2998 },
      }),
    );
    // Um chamado já encerrado, no Centro
    await this.integracoes.receber(
      TOKEN_DO_SEED,
      webhookSchema.parse({
        id_externo: 'EXEMPLO-0002',
        categoria: 'queda de árvore',
        titulo: 'Árvore caída na calçada',
        descricao: 'Galho grande caiu na frente das casas durante o vendaval.',
        local: { lat: -31.7642, lon: -52.3418 },
      }),
    );
    await this.chamadosEmCadaFase(voluntario, pessoa);
    await this.recebidoHojePendente(pessoa);
    // Massa para a página pública ter números (SEED_MORADORES=0 desliga)
    await semearMassa(
      {
        voluntarios: this.voluntarios,
        vulneraveis: this.vulneraveis,
        integracoes: this.integracoes,
        chamados: this.chamados,
        relatos: this.relatos,
        chamadosRepo: this.chamadosRepo,
        token: TOKEN_DO_SEED,
        senha: SENHA_DO_SEED,
      },
      Number(process.env.SEED_MORADORES ?? 140),
    );
    this.logger.log('Banco de demonstração criado (dados inventados)');
  }

  /**
   * Um chamado em cada aba do painel, pelos mesmos caminhos do app e do painel:
   * em campo (Neli), encaminhado à Defesa Civil (Valdir) e resolvidos (Cecília e Rubens).
   * Quem decide o resultado é o voluntário, junto com o relato.
   * O Laranjal fica livre para o chamado ao vivo da demonstração.
   */
  private async chamadosEmCadaFase(
    voluntario: Map<string, number>,
    pessoa: Map<string, number>,
  ) {
    const buscaDe = async (nome: string) =>
      this.chamadosRepo.findOneByOrFail({
        origem: 'busca_ativa',
        vulneravel_id: pessoa.get(nome),
      });
    const minutosAtras = (m: number) =>
      new Date(Date.now() - m * 60_000).toISOString();
    const diego = voluntario.get('Diego')!;
    const elisa = voluntario.get('Elisa')!;

    // Em campo: Diego tocou em "Eu vou" e já saiu para a casa da Neli
    const neli = await buscaDe('Neli Monteiro');
    await this.chamados.marcarInteresse(neli.id, diego, true);
    await this.chamados.iniciar(neli.id);

    // Encaminhado: o Diego viu que falta o remédio e marcou "Não resolvido" (vai para a Defesa Civil)
    const valdir = await buscaDe('Valdir Cardoso');
    await this.chamados.marcarInteresse(valdir.id, diego, true);
    await this.relatos.enviar(diego, {
      id: randomUUID(),
      chamado_id: valdir.id,
      criado_em: minutosAtras(25),
      lat: -31.7586,
      lon: -52.2986,
      texto:
        'Cheguei na casa do seu Valdir. Ele está acamado e sozinho, a filha saiu para trabalhar. ' +
        'Está sem luz desde a madrugada e o remédio da pressão acabou. Precisa de alguém para buscar o remédio hoje.',
      video_chave: null,
      video_segundos: null,
      resultado: 'nao_resolvido',
    });

    // Chegou hoje um chamado do Centro inteiro: reaproveita a busca da Cecília
    // (já aberta pela árvore) e abre uma para o Rubens, que mora na mesma zona
    const rubens = VULNERAVEIS.find(([nome]) => nome === 'Rubens Ferreira')!;
    const destelhamento = await this.receberPorZona(
      'EXEMPLO-0004',
      'vendaval',
      'Casas destelhadas no Centro',
      'Vendaval arrancou telhas de várias casas do bairro durante a madrugada.',
      rubens[3],
      rubens[4],
      hoje(240),
    );
    const buscaRubens = await buscaDe('Rubens Ferreira');
    await this.chamados.marcarInteresse(buscaRubens.id, elisa, true);
    await this.relatos.enviar(elisa, {
      id: randomUUID(),
      chamado_id: buscaRubens.id,
      criado_em: hoje(150),
      lat: -31.7703,
      lon: -52.3391,
      texto:
        'Passei na casa do seu Rubens. O telhado da frente ficou inteiro, só caiu uma calha. ' +
        'Ele está bem, tem comida e água, e o sobrinho vem amanhã arrumar a calha.',
      video_chave: null,
      video_segundos: null,
      resultado: 'resolvido',
    });
    await this.chamadosRepo.update(
      { id: buscaRubens.id },
      { criado_em: hoje(235), concluido_em: hoje(120) },
    );

    // Resolvido: a Elisa visitou a Cecília e marcou "Resolvido" (não vai para a Defesa Civil)
    const cecilia = await buscaDe('Cecília Alves');
    await this.chamados.marcarInteresse(cecilia.id, elisa, true);
    await this.relatos.enviar(elisa, {
      id: randomUUID(),
      chamado_id: cecilia.id,
      criado_em: minutosAtras(90),
      lat: -31.7641,
      lon: -52.342,
      texto:
        'Visitei a dona Cecília. Ela está bem, a árvore não atingiu a casa e ela tem comida e remédio. ' +
        'A vizinha do lado vai passar lá à noite.',
      video_chave: null,
      video_segundos: null,
      resultado: 'resolvido',
    });
    if (cecilia.chamado_origem_id)
      await this.chamados.concluir(cecilia.chamado_origem_id, {
        status: 'concluido_sucesso',
        conclusao_observacao: 'Árvore retirada e moradores checados.',
      });
    await this.chamados.concluir(destelhamento, {
      status: 'concluido_sucesso',
      conclusao_observacao: 'Moradores do Centro cadastrados foram checados.',
    });
    await this.chamadosRepo.update(
      { id: destelhamento },
      { concluido_em: hoje(90) },
    );
  }

  /**
   * Chegou hoje e ainda ninguém foi: alagamento na Fragata. Cruza pela zona
   * com a Alzira e cai em "Sem voluntário" no painel e no app.
   */
  private async recebidoHojePendente(pessoa: Map<string, number>) {
    const alzira = VULNERAVEIS.find(([nome]) => nome === 'Alzira Duarte')!;
    await this.receberPorZona(
      'EXEMPLO-0003',
      'alagamento',
      'Rua alagada na Fragata',
      'Água subiu na rua depois da chuva forte. Moradores relatam água na calçada.',
      alzira[3],
      alzira[4],
      hoje(30),
    );
    await this.chamadosRepo.update(
      { origem: 'busca_ativa', vulneravel_id: pessoa.get('Alzira Duarte') },
      { criado_em: hoje(29) },
    );
  }

  /**
   * Chamado de fora (Central 199) para a zona inteira de quem mora em (lat, lon).
   * A zona vem do mapa (sintético ou GeoPelotas), então o cruzamento sempre acontece.
   */
  private async receberPorZona(
    id_externo: string,
    categoria: string,
    titulo: string,
    descricao: string,
    lat: number,
    lon: number,
    criado_em: string,
  ) {
    const { chamado_id } = await this.integracoes.receber(
      TOKEN_DO_SEED,
      webhookSchema.parse({
        id_externo,
        categoria,
        titulo,
        descricao,
        local: { zona_id: this.geo.zonaDe(lat, lon)?.id ?? null },
      }),
    );
    await this.chamadosRepo.update({ id: chamado_id }, { criado_em });
    return chamado_id;
  }
}

/** Hora de hoje, `m` minutos atrás, sem passar para ontem logo depois da meia-noite. */
function hoje(m: number) {
  const inicio = new Date();
  inicio.setHours(0, 1, 0, 0);
  return new Date(
    Math.max(inicio.getTime(), Date.now() - m * 60_000),
  ).toISOString();
}

@Module({
  imports: [
    TypeOrmModule.forFeature([FonteIntegracao, Chamado]),
    VoluntariosModule,
    VulneraveisModule,
    IntegracoesModule,
    ChamadosModule,
    RelatosModule,
  ],
  providers: [SeedService],
})
export class SeedModule {}
