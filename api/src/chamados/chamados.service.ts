import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  In,
  IsNull,
  MoreThan,
  MoreThanOrEqual,
  Not,
  Raw,
  Repository,
  type FindOptionsWhere,
} from 'typeorm';
import { STORAGE, type Storage } from '../arquivos/storage.js';
import { agora, Fila, normalizar } from '../comum/comum.js';
import type { Acao, Categoria } from '../config/configuracao.entity.js';
import { ConfiguracaoService } from '../config/configuracao.service.js';
import { GeoService, type LocalInformado } from '../geo/geo.service.js';
import { distancia } from '../geo/geometria.js';
import {
  MAX_CORRECOES,
  type Correcao,
  type Decisao,
  type Sugestao,
} from '../ia/decisao.js';
import { Arquivo, Relato } from '../relatos/relato.entity.js';
import { Voluntario } from '../voluntarios/voluntario.entity.js';
import { VoluntariosService } from '../voluntarios/voluntarios.service.js';
import { Vulneravel } from '../vulneraveis/vulneravel.entity.js';
import {
  ABERTOS,
  BuscaOrigem,
  Chamado,
  Comentario,
  DecisaoIa,
  dePessoa,
  Interesse,
  SemAtendimento,
  type DecisaoFinal,
} from './chamado.entity.js';
import type {
  ChamadoRecebido,
  Concluir,
  ManterAtivo,
  CriarChamado,
  FiltroChamados,
  NinguemAtendeu,
} from './chamados.schemas.js';
import {
  calcularPrioridade,
  chaveDaCategoria,
  compararPrioridade,
  RAIO_DA_CATEGORIA,
  semRespostaAtual,
  type Prioridade,
} from './prioridade.js';

type Fonte = { id: number; nome: string };
type Pedido = Omit<CriarChamado, 'vulneravel_id'> & {
  vulneravel_id: number | null;
  id_externo: string | null;
  fonte: Fonte | null;
};
type ResultadoDaBusca = { criados: number; existentes: number };

const ORIENTACAO: Record<Acao, string> = {
  retirada_antecipada:
    'Retirada antecipada: ajude a pessoa a sair de casa antes da água chegar.',
  checagem_pos_evento:
    'Checagem pós-evento: veja como a pessoa está e o que falta na casa.',
};

@Injectable()
export class ChamadosService {
  /** Criação em fila única: dois chamados simultâneos não geram a mesma busca ativa duas vezes. */
  private readonly fila = new Fila();

  constructor(
    @InjectRepository(Chamado) private readonly chamados: Repository<Chamado>,
    @InjectRepository(BuscaOrigem)
    private readonly origens: Repository<BuscaOrigem>,
    @InjectRepository(Interesse)
    private readonly interesses: Repository<Interesse>,
    @InjectRepository(SemAtendimento)
    private readonly semAtendimento: Repository<SemAtendimento>,
    @InjectRepository(Vulneravel)
    private readonly vulneraveis: Repository<Vulneravel>,
    @InjectRepository(Voluntario)
    private readonly voluntarios: Repository<Voluntario>,
    @InjectRepository(Relato) private readonly relatos: Repository<Relato>,
    @InjectRepository(Arquivo) private readonly arquivos: Repository<Arquivo>,
    @InjectRepository(Comentario)
    private readonly comentarios: Repository<Comentario>,
    @InjectRepository(DecisaoIa)
    private readonly decisoes: Repository<DecisaoIa>,
    @Inject(STORAGE) private readonly storage: Storage,
    private readonly nomes: VoluntariosService,
    private readonly geo: GeoService,
    private readonly configuracao: ConfiguracaoService,
  ) {}

  // ---------- criação e busca ativa ----------

  async criarManual(dados: CriarChamado) {
    const { chamado } = await this.criar({
      ...dados,
      id_externo: null,
      fonte: null,
    });
    return this.detalhe(chamado.id);
  }

  async receber(dados: ChamadoRecebido, fonte: Fonte) {
    const avisos: string[] = [];
    let vulneravel_id: number | null = null;
    if (dados.vulneravel_protocolo) {
      const pessoa = await this.vulneraveis.findOneBy({
        protocolo: dados.vulneravel_protocolo.toUpperCase(),
      });
      if (pessoa) vulneravel_id = pessoa.id;
      else avisos.push('Protocolo da pessoa vulnerável não encontrado');
    }
    const { chamado, busca, categoriaTrocada, localNaoAchado } =
      await this.criar({
        ...dados,
        vulneravel_id,
        fonte,
        gerar_busca_ativa: true,
      });
    if (categoriaTrocada)
      avisos.push(
        `Categoria "${dados.categoria}" não existe nas Configurações; usada "${chamado.categoria}"`,
      );
    if (localNaoAchado)
      avisos.push('Local não encontrado: chamado criado sem busca ativa');
    return {
      chamado_id: chamado.id,
      busca_ativa_criados: busca.criados,
      busca_ativa_existentes: busca.existentes,
      avisos,
    };
  }

  private criar(p: Pedido) {
    return this.fila.executar(async () => {
      if (p.fonte && p.id_externo) {
        const anterior = await this.chamados.findOneBy({
          fonte_id: p.fonte.id,
          id_externo: p.id_externo,
        });
        // Reenvio do mesmo chamado: devolve o que já existe, sem criar nada
        if (anterior)
          return {
            chamado: anterior,
            busca: {
              criados: 0,
              existentes: await this.origens.countBy({
                origem_id: anterior.id,
              }),
            },
            categoriaTrocada: false,
            localNaoAchado: false,
          };
      }
      if (
        p.vulneravel_id &&
        !(await this.vulneraveis.existsBy({ id: p.vulneravel_id }))
      )
        throw new NotFoundException('Pessoa vulnerável não encontrada');

      const config = await this.configuracao.ler();
      const categoria = acharCategoria(config.categorias, p.categoria);
      const raio =
        p.raio_m ??
        RAIO_DA_CATEGORIA[chaveDaCategoria(categoria.nome)] ??
        config.busca_ativa_raio_m;
      const resolvido = p.local && this.geo.resolver(p.local, raio);
      const usaRaio = resolvido?.tipo === 'ponto' || resolvido?.tipo === 'rua';
      const chamado = await this.chamados.save(
        this.chamados.create({
          origem: p.fonte ? 'integracao' : 'manual',
          categoria: categoria.nome,
          titulo: p.titulo,
          descricao: p.descricao,
          acao: p.acao ?? categoria.acao,
          status: 'aguardando_atendimento',
          endereco: p.local && this.endereco(p.local),
          lat: resolvido?.lat ?? null,
          lon: resolvido?.lon ?? null,
          rua: p.local?.rua ?? null,
          numero: p.local?.numero ?? null,
          bairro: p.local?.bairro ?? null,
          zona_id: resolvido?.zona_id ?? null,
          local_tipo: resolvido?.tipo ?? null,
          raio_m: usaRaio ? raio : null,
          area_geojson: resolvido?.area ?? null,
          vulneravel_id: p.vulneravel_id,
          fonte_id: p.fonte?.id ?? null,
          fonte_nome: p.fonte?.nome ?? null,
          id_externo: p.id_externo,
          liberado_em: p.liberado_em,
          enviado: true,
          criado_em: agora(),
        }),
      );
      const busca = p.gerar_busca_ativa
        ? await this.buscaAtiva(chamado, config.busca_ativa_automatica)
        : { criados: 0, existentes: 0 };
      return {
        chamado,
        busca,
        categoriaTrocada:
          normalizar(categoria.nome) !== normalizar(p.categoria),
        localNaoAchado:
          !resolvido && Object.values(p.local ?? {}).some((v) => v != null),
      };
    });
  }

  /** Regra geográfica, sem IA: um chamado para cada pessoa ativa dentro da área. */
  private async buscaAtiva(
    origem: Chamado,
    automatica: boolean,
  ): Promise<ResultadoDaBusca> {
    const { lat, lon, rua, bairro, zona_id, local_tipo } = origem;
    if (!local_tipo) return { criados: 0, existentes: 0 };
    const local: LocalInformado = {
      ponto: { lat, lon },
      rua: { rua },
      bairro: { bairro },
      zona: { zona_id },
    }[local_tipo];
    const area = this.geo.resolver(local, origem.raio_m ?? 0);
    if (!area) return { criados: 0, existentes: 0 };

    const ativos = await this.vulneraveis.findBy({ status: 'ativo' });
    // "Buscar de novo": quem já teve busca deste chamado (aberta ou concluída) não ganha outra
    const jaLigadas = await this.origens.findBy({ origem_id: origem.id });
    const jaBuscadas = new Set(
      jaLigadas.length
        ? (
            await this.chamados.find({
              select: { id: true, vulneravel_id: true },
              where: { id: In(jaLigadas.map((l) => l.busca_id)) },
            })
          ).map((c) => c.vulneravel_id)
        : [],
    );
    const pessoas = ativos.filter(
      // A pessoa ligada ao próprio chamado já vai ser visitada por ele
      (v) =>
        v.id !== origem.vulneravel_id &&
        !jaBuscadas.has(v.id) &&
        area.contem(v.lat, v.lon),
    );
    if (!pessoas.length) return { criados: 0, existentes: 0 };

    const abertas = await this.chamados.find({
      select: { id: true, vulneravel_id: true, enviado: true },
      where: { origem: 'busca_ativa', status: In(ABERTOS) },
    });
    const porPessoa = new Map(abertas.map((c) => [c.vulneravel_id, c]));
    const novos = pessoas.filter((v) => !porPessoa.has(v.id));
    const existentes = pessoas.flatMap((v) => porPessoa.get(v.id) ?? []);

    const criados = await this.chamados.save(
      novos.map((v) =>
        this.chamados.create({
          origem: 'busca_ativa',
          categoria: origem.categoria,
          titulo: `Busca ativa: ${v.nome}`,
          descricao: `${ORIENTACAO[origem.acao]}\nMotivo: ${origem.titulo}`,
          acao: origem.acao,
          status: 'aguardando_atendimento',
          endereco: v.endereco,
          lat: v.lat,
          lon: v.lon,
          zona_id: v.zona_id,
          vulneravel_id: v.id,
          chamado_origem_id: origem.id,
          liberado_em: origem.liberado_em,
          enviado: automatica,
          criado_em: agora(),
        }),
      ),
      { chunk: 200 },
    );
    await this.origens.upsert(
      [...criados, ...existentes].map((c) => ({
        origem_id: origem.id,
        busca_id: c.id,
      })),
      ['origem_id', 'busca_id'],
    );
    const presas = existentes.filter((c) => !c.enviado).map((c) => c.id);
    if (automatica && presas.length)
      await this.chamados.update({ id: In(presas) }, { enviado: true });
    return { criados: criados.length, existentes: existentes.length };
  }

  async refazerBusca(id: number, raio_m?: number | null) {
    await this.fila.executar(async () => {
      const chamado = await this.exigir(id);
      if (!chamado.local_tipo)
        throw new ConflictException('Este chamado não tem local para buscar');
      if (!ABERTOS.includes(chamado.status))
        throw new ConflictException('Este chamado já foi concluído');
      const { busca_ativa_automatica, busca_ativa_raio_m } =
        await this.configuracao.ler();
      // Bairro e zona usam o polígono: o raio não muda nada, só procura quem entrou depois
      if (chamado.local_tipo === 'bairro' || chamado.local_tipo === 'zona') {
        await this.buscaAtiva(chamado, busca_ativa_automatica);
        return;
      }
      raio_m ??= chamado.raio_m ?? busca_ativa_raio_m;
      const local = this.geo.resolver(
        chamado.local_tipo === 'ponto'
          ? { lat: chamado.lat, lon: chamado.lon }
          : { rua: chamado.rua },
        raio_m,
      );
      if (!local) throw new ConflictException('Local não encontrado');
      await this.chamados.update(
        { id },
        { raio_m, area_geojson: local.area as object },
      );
      chamado.raio_m = raio_m;
      await this.tirarQuemFicouFora(id, local.contem);
      await this.buscaAtiva(chamado, busca_ativa_automatica);
    });
    return this.detalhe(id);
  }

  /**
   * Raio menor: a busca deste chamado deixa de incluir quem ficou fora do raio novo, para
   * o número "N pessoas num raio de X m" bater com o mapa. Só sai quem ninguém tocou ainda
   * (aguardando, sem "Eu vou", sem relato, sem "ninguém atendeu"); quem já tem atendimento
   * fica. A busca só é apagada se nenhum outro chamado a usa.
   */
  private async tirarQuemFicouFora(
    origemId: number,
    contem: (lat: number, lon: number) => boolean,
  ) {
    const ligadas = await this.origens.findBy({ origem_id: origemId });
    if (!ligadas.length) return;
    const buscas = await this.chamados.find({
      select: { id: true, lat: true, lon: true, status: true },
      where: { id: In(ligadas.map((l) => l.busca_id)) },
    });
    const fora = buscas.filter(
      (b) =>
        b.status === 'aguardando_atendimento' &&
        b.lat !== null &&
        b.lon !== null &&
        !contem(b.lat, b.lon),
    );
    if (!fora.length) return;
    const ids = fora.map((b) => b.id);
    const [interesses, relatos, semResposta] = await Promise.all([
      this.interesses.findBy({ chamado_id: In(ids) }),
      this.relatos.findBy({ chamado_id: In(ids) }),
      this.semAtendimento.findBy({ chamado_id: In(ids) }),
    ]);
    const tocadas = new Set(
      [...interesses, ...relatos, ...semResposta].map((x) => x.chamado_id),
    );
    const soltar = ids.filter((i) => !tocadas.has(i));
    if (!soltar.length) return;
    await this.origens.delete({ origem_id: origemId, busca_id: In(soltar) });
    const aindaUsadas = new Set(
      (await this.origens.findBy({ busca_id: In(soltar) })).map(
        (o) => o.busca_id,
      ),
    );
    const apagar = soltar.filter((i) => !aindaUsadas.has(i));
    if (apagar.length) await this.chamados.delete({ id: In(apagar) });
  }

  async aprovarBusca(id: number, aprovado_por: string) {
    const chamado = await this.exigir(id);
    // O painel não mostra o chamado de fora: a busca é aprovada no próprio detalhe
    if (chamado.origem === 'busca_ativa') {
      const { affected } = await this.chamados.update(
        { id, enviado: false },
        { enviado: true, aprovado_em: agora(), aprovado_por },
      );
      if (!affected)
        throw new ConflictException('Esta busca ativa já foi enviada');
      return this.detalhe(id);
    }
    const ligados = await this.origens.findBy({ origem_id: id });
    const { affected } = await this.chamados.update(
      { id: In(ligados.map((l) => l.busca_id)), enviado: false },
      { enviado: true },
    );
    if (!affected)
      throw new ConflictException('Não há busca ativa esperando aprovação');
    await this.chamados.update({ id }, { aprovado_em: agora(), aprovado_por });
    return this.detalhe(id);
  }

  // ---------- painel ----------

  async listar(f: FiltroChamados) {
    const where: FindOptionsWhere<Chamado> = {};
    if (f.origem) where.origem = In(f.origem);
    if (f.status) where.status = In(f.status);
    if (f.categoria) where.categoria = f.categoria;
    if (f.zona_id) where.zona_id = f.zona_id;
    const lista = await this.chamados.find({
      select: COLUNAS_DA_LISTA,
      where: dePessoa(where),
      order: { id: 'DESC' },
      take: 500,
    });
    const [progresso, prioridade] = await Promise.all([
      this.progresso(lista.map((c) => c.id)),
      this.prioridades(lista),
    ]);
    const aberto = (c: { status: string }) =>
      (ABERTOS as string[]).includes(c.status);
    // Abertos pela prioridade (vida primeiro); encerrados depois, do mais novo
    return lista
      .map((c) => ({
        ...this.saida(c),
        ...(progresso.get(c.id) ?? SEM_BUSCA),
        ...prioridade.get(c.id)!,
      }))
      .sort((a, b) => {
        const fa = aberto(a) ? 0 : 1;
        const fb = aberto(b) ? 0 : 1;
        return (
          fa - fb ||
          (fa === 0 ? compararPrioridade(a.prioridade, b.prioridade) : 0) ||
          b.id - a.id
        );
      });
  }

  /** Chamados abertos de pessoas vulneráveis, no ponto da casa, para o mapa. */
  async mapa() {
    const lista = await this.chamados.find({
      where: dePessoa({ status: In(ABERTOS), lat: Not(IsNull()) }),
      order: { id: 'DESC' },
      take: 200,
    });
    return lista.map(
      ({ id, titulo, lat, lon, status, area_geojson, zona_id }) => ({
        id,
        titulo,
        lat,
        lon,
        status,
        area_geojson,
        zona_id,
      }),
    );
  }

  async detalhe(id: number) {
    const chamado = await this.exigir(id);
    const [ligados, interesses, relatos, comentarios] = await Promise.all([
      this.origens.findBy({ origem_id: id }),
      this.interesses.findBy({ chamado_id: id }),
      this.relatos.find({
        where: { chamado_id: id },
        order: { criado_em: 'DESC' },
      }),
      this.comentarios.find({
        where: { chamado_id: id },
        order: { id: 'DESC' },
      }),
    ]);
    const pessoa = chamado.vulneravel_id
      ? await this.vulneraveis.findOneBy({ id: chamado.vulneravel_id })
      : null;
    const buscas = ligados.length
      ? await this.chamados.find({
          select: COLUNAS_DA_LISTA,
          where: { id: In(ligados.map((l) => l.busca_id)) },
          order: { id: 'ASC' },
        })
      : [];
    const achadas = buscas.length
      ? await this.vulneraveis.findBy({
          id: In(buscas.flatMap((b) => b.vulneravel_id ?? [])),
        })
      : [];
    const origem_ids = await this.origens.findBy({ busca_id: id });
    const origens = origem_ids.length
      ? await this.chamados.find({
          select: { id: true, titulo: true },
          where: { id: In(origem_ids.map((o) => o.origem_id)) },
        })
      : [];
    const nomes = await this.nomes.nomes([
      ...interesses.map((i) => i.voluntario_id),
      ...relatos.map((r) => r.voluntario_id),
    ]);
    const arquivos = relatos.length
      ? await this.arquivos.findBy({ relato_id: In(relatos.map((r) => r.id)) })
      : [];
    const [progresso, prioridade] = await Promise.all([
      this.progresso([id]),
      this.prioridades([chamado, ...buscas]),
    ]);

    return {
      ...this.saida(chamado),
      ...(progresso.get(id) ?? SEM_BUSCA),
      ...prioridade.get(id)!,
      area_geojson: chamado.area_geojson,
      vulneravel: pessoa,
      chamado_origem:
        origens.find((o) => o.id === chamado.chamado_origem_id) ?? null,
      chamados_origem: origens,
      interessados: interesses.map((i) => ({
        id: i.voluntario_id,
        nome: nomes.get(i.voluntario_id) ?? 'Voluntário inativo',
      })),
      vulneraveis: buscas
        .flatMap((b) => {
          const v = achadas.find((x) => x.id === b.vulneravel_id);
          return v
            ? [
                {
                  id: v.id,
                  nome: v.nome,
                  idade: v.idade,
                  endereco: v.endereco,
                  lat: v.lat,
                  lon: v.lon,
                  protocolo: v.protocolo,
                  chamado_id: b.id,
                  chamado_status: b.status,
                  enviado: b.enviado,
                  ...prioridade.get(b.id)!,
                },
              ]
            : [];
        })
        // Vida primeiro; encerradas no fim
        .sort(
          (a, b) =>
            Number(!(ABERTOS as readonly string[]).includes(a.chamado_status)) -
              Number(
                !(ABERTOS as readonly string[]).includes(b.chamado_status),
              ) || compararPrioridade(a.prioridade, b.prioridade),
        ),
      comentarios: await this.comNomes(comentarios),
      relatos: await Promise.all(
        relatos.map(async ({ id, ...relato }) => {
          const video = arquivos.find((a) => a.relato_id === id);
          return {
            id,
            ...relato,
            voluntario_nome:
              nomes.get(relato.voluntario_id) ?? 'Voluntário inativo',
            video_url: video
              ? await this.storage.urlDeLeitura(video.chave)
              : null,
            video_segundos: video?.segundos ?? null,
          };
        }),
      ),
    };
  }

  async concluir(id: number, dados: Concluir) {
    const chamado = await this.exigir(id);
    const { affected } = await this.chamados.update(
      { id, status: In(ABERTOS) },
      { ...dados, concluido_em: agora(), sugestao_ia: null },
    );
    if (!affected) throw new ConflictException('Este chamado já foi concluído');
    await this.registrarDecisao(
      chamado,
      dados.status,
      dados.conclusao_observacao ?? null,
    );
    return this.detalhe(id);
  }

  /**
   * "Manter ativo": o atendimento não resolveu (inconclusivo ou ainda falta algo).
   * O chamado continua aberto, sem duplicar, e o motivo vira comentário para a próxima visita.
   */
  async manterAtivo(id: number, { comentario }: ManterAtivo) {
    const chamado = await this.exigir(id);
    const { affected } = await this.chamados.update(
      { id, status: In(ABERTOS) },
      { status: 'em_andamento', sugestao_ia: null },
    );
    if (!affected) throw new ConflictException('Este chamado já foi concluído');
    await this.comentar(id, 'defesa_civil', comentario);
    await this.registrarDecisao(chamado, 'manter_ativo', comentario);
    return this.detalhe(id);
  }

  // ---------- IA: sugestão, memória e retroalimentação ----------

  /** Guarda a sugestão da IA depois de um vídeo processado. */
  async registrarSugestao(
    chamado_id: number,
    relato_id: string,
    sugestao: Sugestao,
    origem: 'ia' | 'fallback',
    urgente: boolean,
  ) {
    const sugestao_ia = { ...sugestao, origem, relato_id, criado_em: agora() };
    const { affected } = await this.chamados.update(
      { id: chamado_id, status: In(ABERTOS) },
      { sugestao_ia },
    );
    if (affected || !urgente) return;
    // Relato com urgência que chegou depois da conclusão: reabre e avisa
    const reaberto = await this.chamados.update(
      { id: chamado_id, status: Not(In(ABERTOS)) },
      { status: 'em_andamento', concluido_em: null, sugestao_ia },
    );
    if (reaberto.affected)
      await this.comentar(
        chamado_id,
        'sistema',
        'Reaberto: chegou um relato com urgência depois da conclusão.',
      );
  }

  /** Troca {voluntario:ID} pelo nome atual ("Voluntário inativo" depois que ele sai). */
  private async comNomes(comentarios: Comentario[]): Promise<Comentario[]> {
    const marca = /\{voluntario:(\d+)\}/g;
    const ids = comentarios.flatMap((c) =>
      [...c.texto.matchAll(marca)].map((m) => Number(m[1])),
    );
    if (!ids.length) return comentarios;
    const nomes = await this.nomes.nomes(ids);
    return comentarios.map(({ texto, ...comentario }) => ({
      ...comentario,
      texto: texto.replace(
        marca,
        (_, id: string) => nomes.get(Number(id)) ?? 'um voluntário',
      ),
    }));
  }

  /** Sem informação nova, só a urgência ainda aguardando decisão deve permanecer. */
  async limparSugestaoNaoUrgente(chamado_id: number) {
    const chamado = await this.chamados.findOne({
      select: { sugestao_ia: true },
      where: { id: chamado_id, status: In(ABERTOS) },
    });
    const pendente = chamado?.sugestao_ia;
    if (!pendente) return;
    if (pendente.relato_id) {
      const fonte = await this.relatos.findOne({
        select: { resumo: true },
        where: { id: pendente.relato_id, chamado_id },
      });
      if (fonte?.resumo?.urgencia_mencionada) return;
    }
    // Uma decisão ou uma nova sugestão pode ter chegado durante a leitura.
    await this.chamados.update(
      {
        id: chamado_id,
        status: In(ABERTOS),
        // A coluna simple-json guarda texto tanto no SQLite quanto no Postgres.
        sugestao_ia: Raw((coluna) => `${coluna} = :pendente`, {
          pendente: JSON.stringify(pendente),
        }),
      },
      { sugestao_ia: null },
    );
  }

  /** Memória do chamado para a IA: comentários e relatos anteriores, do mais antigo ao mais novo. */
  async historicoParaIa(
    chamado_id: number,
    exceto_relato: string,
  ): Promise<string[]> {
    const [comentarios, relatos] = await Promise.all([
      this.comentarios.find({ where: { chamado_id }, order: { id: 'ASC' } }),
      this.relatos.find({
        where: { chamado_id, status: 'processado', id: Not(exceto_relato) },
        order: { criado_em: 'ASC' },
      }),
    ]);
    const linhas = [
      ...relatos.flatMap((r) =>
        r.resumo?.resumo
          ? [{ quando: r.criado_em, texto: `Relato: ${r.resumo.resumo}` }]
          : [],
      ),
      ...(await this.comNomes(comentarios)).map((c) => ({
        quando: c.criado_em,
        texto: `Comentário: ${c.texto}`,
      })),
    ];
    return linhas
      .sort((a, b) => a.quando.localeCompare(b.quando))
      .map((l) => l.texto)
      .slice(-10);
  }

  /** Últimas decisões em que a Defesa Civil corrigiu a IA: voltam ao prompt como exemplo. */
  async correcoesRecentes(): Promise<Correcao[]> {
    const lista = await this.decisoes.find({
      where: [
        { concordou: false, texto: Not(IsNull()) },
        { motivo_editado: true, texto: Not(IsNull()) },
      ],
      order: { id: 'DESC' },
      take: MAX_CORRECOES,
    });
    return lista.reverse().map((d) => ({
      texto: d.texto ?? '',
      decisao: decisaoDoExemplo(d.decisao_final, d.sugestao_decisao),
      ...(d.motivo_final ? { motivo: d.motivo_final.slice(0, 300) } : {}),
    }));
  }

  /** Concordância IA × Defesa Civil, para o painel e o pitch. */
  async concordancia() {
    const [total, concordou, motivo_editado, porOrigem] = await Promise.all([
      this.decisoes.count(),
      this.decisoes.countBy({ concordou: true }),
      this.decisoes.countBy({ motivo_editado: true }),
      this.decisoes.countBy({ origem: 'ia' }),
    ]);
    return {
      decisoes: total,
      concordou,
      taxa_concordancia: total
        ? Math.round((concordou / total) * 1000) / 10
        : null,
      motivos_editados: motivo_editado,
      sugeridas_pela_ia: porOrigem,
      sugeridas_pela_regra: total - porOrigem,
    };
  }

  private async comentar(
    chamado_id: number,
    autor: Comentario['autor'],
    texto: string,
  ) {
    await this.comentarios.insert({
      chamado_id,
      autor,
      texto,
      criado_em: agora(),
    });
  }

  /** Só há o que comparar quando havia uma sugestão esperando a decisão. */
  private async registrarDecisao(
    chamado: Chamado,
    decisao_final: DecisaoFinal,
    motivo_final: string | null,
  ) {
    const s = chamado.sugestao_ia;
    if (!s) return;
    const relato = s.relato_id
      ? await this.relatos.findOneBy({ id: s.relato_id })
      : null;
    const texto =
      [relato?.transcricao, relato?.texto].filter(Boolean).join('\n') || null;
    await this.decisoes.insert({
      chamado_id: chamado.id,
      relato_id: s.relato_id,
      texto,
      sugestao_decisao: s.decisao,
      sugestao_motivo: s.motivo,
      origem: s.origem,
      decisao_final,
      motivo_final,
      concordou:
        (s.decisao === 'concluido_sucesso') ===
        (decisao_final === 'concluido_sucesso'),
      motivo_editado:
        decisao_final === 'manter_ativo' &&
        !!motivo_final &&
        !motivo_final.includes(s.motivo),
      criado_em: agora(),
    });
  }

  async ligarPessoa(id: number, vulneravel_id: number | null) {
    const chamado = await this.exigir(id);
    if (chamado.origem === 'busca_ativa')
      throw new ConflictException(
        'A pessoa da busca ativa não pode ser trocada',
      );
    if (
      vulneravel_id &&
      !(await this.vulneraveis.existsBy({ id: vulneravel_id }))
    )
      throw new NotFoundException('Pessoa vulnerável não encontrada');
    await this.chamados.update({ id }, { vulneravel_id });
    return this.detalhe(id);
  }

  // ---------- app do voluntário ----------

  async exigirAprovado(voluntario_id: number): Promise<Voluntario> {
    const v = await this.voluntarios.findOneBy({ id: voluntario_id });
    if (v?.status !== 'aprovado')
      throw new ForbiddenException(
        v?.status === 'rejeitado'
          ? 'Cadastro não aprovado'
          : 'Cadastro aguardando aprovação da Defesa Civil',
      );
    return v;
  }

  /** Chamado que o voluntário pode acessar, aberto ou já concluído. */
  async exigirEnviado(id: number): Promise<Chamado> {
    const chamado = await this.exigir(id);
    if (!chamado.enviado) throw new NotFoundException('Chamado não encontrado');
    return chamado;
  }

  async doVoluntario(voluntario_id: number) {
    const voluntario = await this.exigirAprovado(voluntario_id);
    const abertos = await this.chamados.find({
      select: COLUNAS_DA_LISTA,
      where: dePessoa({ enviado: true, status: In(ABERTOS) }),
      order: { id: 'ASC' },
    });
    const [pessoas, interesses, titulos] = await Promise.all([
      this.vulneraveis.findBy({
        id: In([...new Set(abertos.flatMap((c) => c.vulneravel_id ?? []))]),
      }),
      this.interesses.find(),
      this.chamados.find({
        select: { id: true, titulo: true },
        where: {
          id: In([
            ...new Set(abertos.flatMap((c) => c.chamado_origem_id ?? [])),
          ]),
        },
      }),
    ]);
    const pessoa = new Map(pessoas.map((p) => [p.id, p]));
    const titulo = new Map(titulos.map((t) => [t.id, t.titulo]));
    const prioridade = await this.prioridades(abertos);
    const contagem = new Map<number, number>();
    const meus = new Set<number>();
    for (const i of interesses) {
      contagem.set(i.chamado_id, (contagem.get(i.chamado_id) ?? 0) + 1);
      if (i.voluntario_id === voluntario_id) meus.add(i.chamado_id);
    }
    return abertos
      .filter(
        (c) =>
          !c.vulneravel_id || pessoa.get(c.vulneravel_id)?.status === 'ativo',
      )
      .map((c) => {
        const v = c.vulneravel_id ? pessoa.get(c.vulneravel_id) : undefined;
        return {
          id: c.id,
          origem: c.origem,
          categoria: c.categoria,
          titulo: c.titulo,
          descricao: c.descricao,
          acao: c.acao,
          endereco: c.endereco,
          lat: c.lat,
          lon: c.lon,
          zona_id: c.zona_id,
          zona_nome: this.geo.nomeDaZona(c.zona_id),
          liberado_em: c.liberado_em,
          status: c.status,
          chamado_origem_titulo: titulo.get(c.chamado_origem_id ?? 0) ?? null,
          vulneravel: v
            ? {
                nome: v.nome,
                idade: v.idade,
                endereco: v.endereco,
                lat: v.lat,
                lon: v.lon,
                mora_sozinho: v.mora_sozinho,
                acamado: v.acamado,
                mobilidade_reduzida: v.mobilidade_reduzida,
                deficiencia: v.deficiencia,
                observacao: v.observacao,
                apoio_nome: v.apoio_nome,
                apoio_contato: v.apoio_contato,
              }
            : null,
          interessados: contagem.get(c.id) ?? 0,
          eu_tenho_interesse: meus.has(c.id),
          prioridade: prioridade.get(c.id)!.prioridade,
        };
      })
      .sort((a, b) => {
        // Risco à vida passa na frente até da zona; depois zona, prioridade e quem tem menos gente indo
        const vida = (x: typeof a) => (x.prioridade.nivel === 'vida' ? 0 : 1);
        const geral = (o: string) => (o === 'busca_ativa' ? 0 : 1);
        const longe = (z: number | null) =>
          z !== null && z === voluntario.zona_id ? 0 : 1;
        return (
          vida(a) - vida(b) ||
          // Entre riscos à vida, o mais grave primeiro, de qualquer zona
          (vida(a) === 0 && vida(b) === 0
            ? compararPrioridade(a.prioridade, b.prioridade)
            : 0) ||
          longe(a.zona_id) - longe(b.zona_id) ||
          geral(a.origem) - geral(b.origem) ||
          compararPrioridade(a.prioridade, b.prioridade) ||
          a.interessados - b.interessados ||
          a.id - b.id
        );
      });
  }

  async marcarInteresse(
    chamado_id: number,
    voluntario_id: number,
    interesse: boolean,
  ) {
    await this.exigirAprovado(voluntario_id);
    await this.exigirEnviado(chamado_id);
    if (interesse)
      await this.interesses.upsert(
        { chamado_id, voluntario_id, criado_em: agora() },
        ['chamado_id', 'voluntario_id'],
      );
    else await this.interesses.delete({ chamado_id, voluntario_id });
    return {
      chamado_id,
      interessados: await this.interesses.countBy({ chamado_id }),
      eu_tenho_interesse: interesse,
    };
  }

  async ninguemAtendeu(
    chamado_id: number,
    voluntario_id: number,
    { id, criado_em }: NinguemAtendeu,
  ) {
    await this.exigirAprovado(voluntario_id);
    const chamado = await this.exigirEnviado(chamado_id);
    if (!chamado.vulneravel_id)
      throw new ConflictException('Este chamado não tem pessoa ligada');
    const resposta = { chamado_id, sem_atendimento: true };
    // Reenvio da fila offline: não desfaz uma reativação feita depois
    if (await this.semAtendimento.existsBy({ id })) return resposta;

    // A pessoa continua ativa e no mapa: quem não atende pode ser quem está em perigo.
    // Vira sugestão de inconclusivo e pede nova visita; só a Defesa Civil inativa.
    if (ABERTOS.includes(chamado.status)) {
      await this.iniciar(chamado_id);
      // Uma visita antiga pode sair da fila offline depois do relato da visita seguinte.
      const superada = await this.relatos.existsBy({
        chamado_id,
        status: 'processado',
        criado_em: MoreThanOrEqual(criado_em),
      });
      // O nome não fica gravado: é resolvido na leitura (some quando o voluntário sai)
      await this.comentar(
        chamado_id,
        'sistema',
        `Ninguém atendeu na visita de {voluntario:${voluntario_id}}. ` +
          (superada
            ? 'Já há relato do mesmo horário ou posterior.'
            : 'Fazer nova visita.'),
      );
      if (!superada)
        await this.chamados.update(
          { id: chamado_id, status: In(ABERTOS) },
          {
            sugestao_ia: {
              decisao: 'concluido_inconclusivo',
              motivo:
                'Ninguém atendeu: não dá para confirmar como a pessoa está. Pedir nova visita.',
              origem: 'fallback',
              relato_id: null,
              criado_em: criado_em,
            },
          },
        );
    }
    await this.chamados.update({ id: chamado_id }, { sem_atendimento: true });
    // Por último: se algo falhar antes, o app reenvia e tudo é refeito
    await this.semAtendimento.upsert(
      { id, chamado_id, voluntario_id, criado_em },
      ['id'],
    );
    return resposta;
  }

  /**
   * Primeiro relato ou "Ninguém atendeu" → em andamento. Nunca reabre chamado concluído.
   * O chamado que gerou a busca ativa também sai de "aguardando" (senão a página pública
   * mostra 0 em andamento com voluntários já nas casas).
   */
  async iniciar(id: number) {
    await this.chamados.update(
      { id, status: 'aguardando_atendimento' },
      { status: 'em_andamento' },
    );
    // Todo chamado que gerou ou se ligou a esta busca entra em andamento, não só o primeiro
    const chamado = await this.chamados.findOneBy({ id });
    const ligados = await this.origens.findBy({ busca_id: id });
    const origem_ids = [
      ...new Set([
        ...(chamado?.chamado_origem_id ? [chamado.chamado_origem_id] : []),
        ...ligados.map((o) => o.origem_id),
      ]),
    ];
    if (origem_ids.length)
      await this.chamados.update(
        { id: In(origem_ids), status: 'aguardando_atendimento' },
        { status: 'em_andamento' },
      );
  }

  // ---------- apoio ----------

  private async exigir(id: number): Promise<Chamado> {
    const chamado = await this.chamados.findOneBy({ id });
    if (!chamado) throw new NotFoundException('Chamado não encontrado');
    return chamado;
  }

  private endereco(l: LocalInformado): string | null {
    const rua = l.rua && [l.rua, l.numero].filter(Boolean).join(', ');
    return (
      [rua, l.bairro].filter(Boolean).join(' · ') ||
      this.geo.nomeDaZona(l.zona_id ?? null) ||
      (l.lat != null ? 'Ponto marcado no mapa' : null)
    );
  }

  private saida(c: Chamado) {
    const { area_geojson: _, ...dados } = c;
    return { ...dados, zona_nome: this.geo.nomeDaZona(c.zona_id) };
  }

  /**
   * Prioridade de cada chamado (vida primeiro), com os motivos visíveis.
   * Pesos em prioridade.ts, todos [estimativa].
   */
  private async prioridades(
    lista: Pick<
      Chamado,
      | 'id'
      | 'categoria'
      | 'vulneravel_id'
      | 'lat'
      | 'lon'
      | 'status'
      | 'liberado_em'
      | 'criado_em'
      | 'sugestao_ia'
    >[],
  ) {
    const resultado = new Map<
      number,
      { prioridade: Prioridade; sem_atendimento: boolean }
    >();
    if (!lista.length) return resultado;
    const ids = lista.map((c) => c.id);
    const seisHoras = new Date(Date.now() - 6 * 3_600_000).toISOString();
    const [relatos, semResposta, interesses, pessoas, recentes, origens] =
      await Promise.all([
        this.relatos.find({
          select: { id: true, chamado_id: true, resumo: true, criado_em: true },
          where: { chamado_id: In(ids), status: 'processado' },
          order: { criado_em: 'DESC' },
        }),
        this.semAtendimento.find({
          select: { chamado_id: true, criado_em: true },
          where: { chamado_id: In(ids) },
          order: { criado_em: 'DESC' },
        }),
        this.interesses.find({
          select: { chamado_id: true },
          where: { chamado_id: In(ids) },
        }),
        this.vulneraveis.findBy({
          id: In([...new Set(lista.flatMap((c) => c.vulneravel_id ?? []))]),
        }),
        this.chamados.find({
          select: { id: true, lat: true, lon: true },
          where: {
            origem: Not('busca_ativa'),
            lat: Not(IsNull()),
            criado_em: MoreThan(seisHoras),
          },
        }),
        this.origens.findBy({ busca_id: In(ids) }),
      ]);
    const pessoa = new Map(pessoas.map((p) => [p.id, p]));
    const agoraMesmo = new Date();
    for (const c of lista) {
      const daOrigem = new Set(
        origens.filter((o) => o.busca_id === c.id).map((o) => o.origem_id),
      );
      // "Chamados perto" mede o risco de uma pessoa: pedido sem pessoa não soma
      const perto =
        !c.vulneravel_id || c.lat === null || c.lon === null
          ? 0
          : recentes.filter(
              (r) =>
                r.id !== c.id &&
                !daOrigem.has(r.id) &&
                distancia([c.lon!, c.lat!], [r.lon!, r.lat!]) <= 1000,
            ).length;
      const visitas = relatos.filter((r) => r.chamado_id === c.id);
      const ninguem_atendeu_em =
        semResposta.find((x) => x.chamado_id === c.id)?.criado_em ?? null;
      resultado.set(c.id, {
        sem_atendimento: !!semRespostaAtual(
          ninguem_atendeu_em,
          visitas[0]?.criado_em,
        ),
        prioridade: calcularPrioridade({
          categoria: c.categoria,
          pessoa: (c.vulneravel_id && pessoa.get(c.vulneravel_id)) || null,
          relatos: visitas,
          urgenciaPendente: visitas.some(
            (r) =>
              r.id === c.sugestao_ia?.relato_id &&
              r.resumo?.urgencia_mencionada,
          ),
          ninguem_atendeu_em,
          interessados: interesses.filter((i) => i.chamado_id === c.id).length,
          aberto_desde: c.liberado_em ?? c.criado_em,
          chamados_perto: perto,
          aberto: (ABERTOS as readonly string[]).includes(c.status),
          agora: agoraMesmo,
        }),
      });
    }
    return resultado;
  }

  private async progresso(ids: number[]) {
    const resultado = new Map<number, typeof SEM_BUSCA>();
    if (!ids.length) return resultado;
    const linhas = await this.origens
      .createQueryBuilder('o')
      .innerJoin(Chamado, 'c', 'c.id = o.busca_id')
      .select('o.origem_id', 'origem_id')
      .addSelect('c.status', 'status')
      .addSelect('c.enviado', 'enviado')
      .addSelect('COUNT(*)', 'total')
      .where('o.origem_id IN (:...ids)', { ids })
      .groupBy('o.origem_id')
      .addGroupBy('c.status')
      .addGroupBy('c.enviado')
      .getRawMany<{
        origem_id: number;
        status: string;
        enviado: boolean | number;
        total: string | number;
      }>();
    for (const l of linhas) {
      const p = resultado.get(l.origem_id) ?? { ...SEM_BUSCA };
      const total = Number(l.total);
      p.busca_ativa_total += total;
      if (!l.enviado) p.busca_ativa_aguardando_aprovacao += total;
      if (l.status === 'aguardando_atendimento')
        p.busca_ativa_aguardando += total;
      else if (l.status === 'em_andamento') p.busca_ativa_em_andamento += total;
      else p.busca_ativa_concluidos += total;
      resultado.set(l.origem_id, p);
    }
    return resultado;
  }
}

const SEM_BUSCA = {
  busca_ativa_total: 0,
  busca_ativa_aguardando: 0,
  busca_ativa_em_andamento: 0,
  busca_ativa_concluidos: 0,
  busca_ativa_aguardando_aprovacao: 0,
};

/** Tudo menos a área: ela é grande e a lista é recarregada a cada 5 s. */
const COLUNAS_DA_LISTA = {
  id: true,
  origem: true,
  categoria: true,
  titulo: true,
  descricao: true,
  acao: true,
  status: true,
  endereco: true,
  lat: true,
  lon: true,
  rua: true,
  numero: true,
  bairro: true,
  zona_id: true,
  local_tipo: true,
  raio_m: true,
  vulneravel_id: true,
  chamado_origem_id: true,
  fonte_id: true,
  fonte_nome: true,
  id_externo: true,
  liberado_em: true,
  enviado: true,
  aprovado_em: true,
  aprovado_por: true,
  sem_atendimento: true,
  conclusao_observacao: true,
  concluido_em: true,
  sugestao_ia: true,
  criado_em: true,
} as const;

/** Decisão da Defesa Civil escrita como exemplo para a IA. */
function decisaoDoExemplo(final: DecisaoFinal, sugerida: Decisao): Decisao {
  if (final !== 'manter_ativo') return final;
  return sugerida === 'concluido_sucesso' ? 'manter_em_andamento' : sugerida;
}

/** Categoria desconhecida não pode derrubar um chamado: vira "outro". */
function acharCategoria(categorias: Categoria[], nome: string): Categoria {
  const por = (n: string) =>
    categorias.find((c) => normalizar(c.nome) === normalizar(n));
  return (
    por(nome) ?? por('outro') ?? { nome: 'outro', acao: 'checagem_pos_evento' }
  );
}
