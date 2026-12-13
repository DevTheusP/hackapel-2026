import { Controller, Get, Module, Query } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { z } from 'zod';
import { Publico } from '../auth/auth.guard.js';
import { Chamado, dePessoa } from '../chamados/chamado.entity.js';
import { agora, latSchema, lonSchema } from '../comum/comum.js';
import { GeoService } from '../geo/geo.service.js';
import { Relato } from '../relatos/relato.entity.js';
import { Voluntario } from '../voluntarios/voluntario.entity.js';
import { Vulneravel } from '../vulneraveis/vulneravel.entity.js';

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
  ) {}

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
    return { zona: zona && { id: zona.id, nome: zona.nome } };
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
      buscas,
      checadas,
      por_zona,
      ultimos,
    ] = await Promise.all([
      total('aguardando_atendimento'),
      total('em_andamento'),
      total('concluido_sucesso'),
      total('concluido_inconclusivo'),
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
      this.vulneraveis.count(),
    ]);
    return {
      voluntarios_aprovados,
      vulneraveis_cadastrados,
      chamados_aguardando: aguardando,
      chamados_em_andamento: andamento,
      chamados_concluidos_sucesso: sucesso,
      chamados_concluidos_inconclusivo: inconclusivo,
      chamados_total: aguardando + andamento + sucesso + inconclusivo,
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
  ],
  controllers: [TransparenciaController],
})
export class TransparenciaModule {}
