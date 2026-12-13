import {
  Injectable,
  Logger,
  Module,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { webhookSchema } from '../chamados/chamados.schemas.js';
import { hashDeToken } from '../comum/comum.js';
import { FonteIntegracao } from '../integracoes/integracao.entity.js';
import { IntegracoesModule } from '../integracoes/integracoes.module.js';
import { IntegracoesService } from '../integracoes/integracoes.service.js';
import { VoluntariosModule } from '../voluntarios/voluntarios.module.js';
import { VoluntariosService } from '../voluntarios/voluntarios.service.js';
import { VulneraveisModule } from '../vulneraveis/vulneraveis.module.js';
import { VulneraveisService } from '../vulneraveis/vulneraveis.service.js';

/** Só para desenvolvimento e demonstração. */
export const SENHA_DO_SEED = 'voluntario-local';
export const TOKEN_DO_SEED = 'token-local-de-exemplo';

/** Centro da demonstração, no Laranjal. Pessoas, telefones e endereços são inventados. */
export const PONTO_DA_DEMO = { lat: -31.7665, lon: -52.233 };

const VOLUNTARIOS = [
  { nome: 'Ana', contato: '(53) 9XXXX-0001', lat: -31.766, lon: -52.234 },
  { nome: 'Bruno', contato: '(53) 9XXXX-0002', lat: -31.768, lon: -52.231 },
  { nome: 'Diego', contato: '(53) 9XXXX-0003', lat: -31.764, lon: -52.299 },
  { nome: 'Elisa', contato: '(53) 9XXXX-0004', lat: -31.764, lon: -52.345 },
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
    'Rua dos Juncos, 128 · Laranjal',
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
    'Rua das Garças, 54 · Laranjal',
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
    'Travessa Lagoa Clara, 17 · Laranjal',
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
    'Rua das Garças, 182 · Laranjal',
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
    'Rua dos Juncos, 215 · Laranjal',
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
    'Alameda dos Salgueiros, 85 · Laranjal',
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
    'Travessa do Vento Sul, 41 · Laranjal',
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
    'Rua das Hortênsias, 112 · Areal',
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
    'Travessa dos Ipês, 28 · Areal',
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
    'Rua das Figueiras, 318 · Centro',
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
    'Rua dos Pessegueiros, 73 · Centro',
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
    'Rua das Acácias, 205 · Fragata',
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
    @InjectRepository(FonteIntegracao)
    private readonly fontes: Repository<FonteIntegracao>,
  ) {}

  async onApplicationBootstrap() {
    if (process.env.SEED !== 'demo') return;
    if ((await this.vulneraveis.listar({})).length) return;
    if ((await this.voluntarios.listar({})).length) return;

    for (const v of VOLUNTARIOS) {
      const { id } = await this.voluntarios.criar({
        ...v,
        senha: SENHA_DO_SEED,
        aceite_termos: true,
      });
      await this.voluntarios.decidir(id, { status: 'aprovado' });
    }
    // O cadastro começa pendente até a Defesa Civil decidir no painel.
    await this.voluntarios.criar({
      nome: 'Luísa Farias',
      contato: 'DEMO-0005',
      lat: -31.7652,
      lon: -52.2324,
      senha: SENHA_DO_SEED,
      aceite_termos: true,
    });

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
      await this.vulneraveis.criar({
        nome,
        idade,
        lat,
        lon,
        endereco,
        mora_sozinho: so,
        acamado: cama,
        mobilidade_reduzida: anda,
        deficiencia: def,
        observacao: obs,
        contato_referencia: `(53) 9XXXX-0${n}`,
        cadastrado_por: n % 2 ? 'familia' : 'vizinho',
        aceite_termos: true,
      });
    }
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
    this.logger.log('Banco de demonstração criado (dados inventados)');
  }
}

@Module({
  imports: [
    TypeOrmModule.forFeature([FonteIntegracao]),
    VoluntariosModule,
    VulneraveisModule,
    IntegracoesModule,
  ],
  providers: [SeedService],
})
export class SeedModule {}
