import { Controller, Get, Module, Query } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { createHash } from 'node:crypto';
import { In, IsNull, Not, Repository } from 'typeorm';
import { z } from 'zod';
import { Publico } from '../auth/auth.guard.js';
import { Chamado, dePessoa } from '../chamados/chamado.entity.js';
import { agora, latSchema, lonSchema } from '../comum/comum.js';
import { GeoService } from '../geo/geo.service.js';
import { IaModule } from '../ia/ia.module.js';
import { IaService } from '../ia/ia.service.js';
import { Relato } from '../relatos/relato.entity.js';
import { Voluntario } from '../voluntarios/voluntario.entity.js';
import { Vulneravel } from '../vulneraveis/vulneravel.entity.js';
import { boletimPorRegra, calcularInsights, type Boletim } from './insights.js';

const ruaSchema = z.object({ nome: z.string().trim().min(3).max(120) });
const pontoSchema = z.object({
  lat: z.coerce.number().pipe(latSchema),
  lon: z.coerce.number().pipe(lonSchema),
});

const buscaSchema = z.object({
  busca: z.string('Informe a busca uma única vez.').trim().default(''),
});

/** Zonas e números gerais: só totais, nunca dado de uma pessoa. */
@Controller()
export class TransparenciaController {
  constructor(
    @InjectRepository(Voluntario)
    private readonly voluntarios: Repository<Voluntario>,
    @InjectRepository(Vulneravel)
    private readonly vulneraveis: Repository<Vulneravel>,
    @InjectRepository(Chamado) private readonly chamados: Repository<Chamado>,
    @InjectRepository(Relato) private readonly relatos: Repository<Relato>,
    private readonly geo: GeoService,
    private readonly ia: IaService,
  ) {}

  /** Último boletim da IA, guardado pela "assinatura" das estatísticas. */
  private boletim: { chave: string; valor: Boletim; em: number } | null = null;
  private escrevendo: string | null = null;

  /**
   * Insights para a população: o código calcula, a IA escreve o boletim.
   * Nunca espera a IA: devolve o boletim já pronto para estes números ou o texto
   * da regra, e pede um novo à IA em segundo plano (a página SSR não trava).
   */
  @Publico()
  @Get('transparencia/insights')
  async insights() {
    const chamados = await this.chamados.find({
      select: {
        id: true,
        status: true,
        resultado: true,
        zona_id: true,
        categoria: true,
        criado_em: true,
        concluido_em: true,
        atendido_em: true,
      },
      where: dePessoa({ enviado: true }),
    });
    const relatos = chamados.length
      ? await this.relatos.find({
          select: { chamado_id: true, resumo: true },
          where: {
            chamado_id: In(chamados.map((c) => c.id)),
            status: 'processado',
            resumo: Not(IsNull()),
          },
        })
      : [];
    const estatisticas = calcularInsights(
      chamados.map((c) => ({
        id: c.id,
        status: c.status,
        resultado: c.resultado,
        categoria: c.categoria,
        criado_em: c.criado_em,
        concluido_em: c.concluido_em,
        atendido_em: c.atendido_em,
        zona: this.geo.nomeDaZona(c.zona_id),
      })),
      relatos.map((r) => ({
        chamado_id: r.chamado_id,
        necessidades: r.resumo?.necessidades ?? [],
        urgente: !!r.resumo?.urgencia_mencionada,
      })),
    );
    const chave = createHash('sha1')
      .update(JSON.stringify(estatisticas))
      .digest('hex');
    const guardado = this.boletim?.chave === chave ? this.boletim : null;
    const pronto = guardado?.valor ?? null;
    // Texto da regra (IA fora do ar ou número errado) é tentado de novo depois de 1 min
    const tentarDeNovo =
      !guardado ||
      (guardado.valor.origem === 'regra' && Date.now() - guardado.em > 60_000);
    if (tentarDeNovo && this.escrevendo !== chave) {
      this.escrevendo = chave;
      void this.ia
        .escreverBoletim(estatisticas)
        .then((valor) => {
          // Não troca um texto da IA já pronto por um da regra
          if (valor.origem === 'ia' || this.boletim?.chave !== chave)
            this.boletim = { chave, valor, em: Date.now() };
          else this.boletim.em = Date.now();
        })
        .finally(() => {
          if (this.escrevendo === chave) this.escrevendo = null;
        });
    }
    return {
      ...estatisticas,
      boletim: pronto ?? {
        texto: boletimPorRegra(estatisticas),
        origem: 'regra' as const,
        modelo: null,
      },
      boletim_atualizando: pronto?.origem !== 'ia' && tentarDeNovo,
      atualizado_em: agora(),
    };
  }

  @Get('zonas')
  async zonas() {
    const porZona = await this.porZona();
    return {
      type: 'FeatureCollection',
      features: this.geo.zonas().map((z) => ({
        type: 'Feature',
        geometry: z.area,
        properties: porZona.find((p) => p.id === z.id),
      })),
    };
  }

  /** O app mostra a zona assim que pega a localização. */
  @Publico()
  @Get('zonas/de')
  zonaDe(@Query({ schema: pontoSchema }) p: z.infer<typeof pontoSchema>) {
    const zona = this.geo.zonaDe(p.lat, p.lon);
    // rua e bairro mais perto, para o app preencher o endereço pelo GPS
    return {
      zona: zona && { id: zona.id, nome: zona.nome },
      ...this.geo.enderecoDe(p.lat, p.lon),
    };
  }

  /** Ponto da rua informada (a do CEP), para o mapa do cadastro abrir perto da casa. */
  @Publico()
  @Get('zonas/rua')
  pontoDaRua(
    @Query({ schema: ruaSchema }) { nome }: z.infer<typeof ruaSchema>,
  ) {
    const ponto = this.geo.pontoDaRua(nome);
    return {
      ponto,
      zona: ponto && (this.geo.zonaDe(ponto.lat, ponto.lon)?.nome ?? null),
    };
  }

  @Get('locais')
  locais(
    @Query({ schema: buscaSchema }) { busca }: z.infer<typeof buscaSchema>,
  ) {
    return busca.length < 2
      ? { ruas: [], bairros: [] }
      : this.geo.sugestoes(busca);
  }

  @Publico()
  @Get('transparencia')
  async transparencia() {
    const total = (status: Chamado['status']) =>
      // Só chamados de pessoas: o chamado de fora é só a entrada da busca ativa
      this.chamados.countBy(dePessoa({ status }));
    const [
      aguardando,
      andamento,
      sucesso,
      inconclusivo,
      encaminhados,
      buscas,
      checadas,
      por_zona,
      ultimos,
    ] = await Promise.all([
      total('aguardando_atendimento'),
      total('em_andamento'),
      total('concluido_sucesso'),
      total('concluido_inconclusivo'),
      // Não resolvido pelo voluntário, agora com a Defesa Civil: a visita foi feita
      total('encaminhado'),
      this.chamados.countBy({ origem: 'busca_ativa' }),
      this.relatos
        .createQueryBuilder('r')
        .innerJoin(Chamado, 'c', 'c.id = r.chamado_id')
        .select('COUNT(DISTINCT c.vulneravel_id)', 'total')
        .getRawOne<{ total: string }>(),
      this.porZona(),
      this.chamados.find({
        // Sem título nem descrição: são texto livre e podem citar alguém
        select: {
          id: true,
          categoria: true,
          zona_id: true,
          status: true,
          criado_em: true,
        },
        where: dePessoa(),
        order: { id: 'DESC' },
        take: 5,
      }),
    ]);
    const [voluntarios_aprovados, vulneraveis_cadastrados] = await Promise.all([
      this.voluntarios.countBy({ status: 'aprovado' }),
      // Só quem está na busca ativa: cadastro pendente ou inativo não conta
      this.vulneraveis.countBy({ status: 'ativo' }),
    ]);
    return {
      voluntarios_aprovados,
      vulneraveis_cadastrados,
      chamados_aguardando: aguardando,
      chamados_em_andamento: andamento,
      chamados_concluidos_sucesso: sucesso,
      chamados_concluidos_inconclusivo: inconclusivo,
      chamados_encaminhados: encaminhados,
      chamados_total:
        aguardando + andamento + sucesso + inconclusivo + encaminhados,
      buscas_ativas_total: buscas,
      pessoas_checadas: Number(checadas?.total ?? 0),
      por_zona,
      ultimos_chamados: ultimos.map((c) => ({
        id: c.id,
        categoria: c.categoria,
        zona_nome: this.geo.nomeDaZona(c.zona_id),
        status: c.status,
        criado_em: c.criado_em,
      })),
      atualizado_em: agora(),
    };
  }

  private async porZona() {
    const ids = this.geo.zonas().map((z) => z.id);
    const contar = async (
      repo: Repository<Voluntario> | Repository<Vulneravel>,
      status: string,
    ) => {
      const linhas = await (repo as Repository<Vulneravel>)
        .createQueryBuilder('x')
        .select('x.zona_id', 'zona_id')
        .addSelect('COUNT(*)', 'total')
        .where({ zona_id: In(ids), status })
        .groupBy('x.zona_id')
        .getRawMany<{ zona_id: number; total: string }>();
      return new Map(linhas.map((l) => [l.zona_id, Number(l.total)]));
    };
    const voluntarios = await contar(this.voluntarios, 'aprovado');
    const vulneraveis = await contar(this.vulneraveis, 'ativo');
    return this.geo.zonas().map((z) => ({
      id: z.id,
      nome: z.nome,
      voluntarios_aprovados: voluntarios.get(z.id) ?? 0,
      vulneraveis: vulneraveis.get(z.id) ?? 0,
    }));
  }
}

@Module({
  imports: [
    TypeOrmModule.forFeature([Voluntario, Vulneravel, Chamado, Relato]),
    IaModule,
  ],
  controllers: [TransparenciaController],
})
export class TransparenciaModule {}
