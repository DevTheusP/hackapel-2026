import { randomUUID } from 'node:crypto';
import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { STORAGE, type Storage } from '../arquivos/storage.js';
import {
  BuscaOrigem,
  Chamado,
  Comentario,
  Interesse,
  SemAtendimento,
} from '../chamados/chamado.entity.js';
import { agora, normalizar } from '../comum/comum.js';
import { TERMOS_VERSAO } from '../config/termos.js';
import { GeoService } from '../geo/geo.service.js';
import { Arquivo, Relato } from '../relatos/relato.entity.js';
import { VoluntariosService } from '../voluntarios/voluntarios.service.js';
import { type StatusVulneravel, Vulneravel } from './vulneravel.entity.js';
import type {
  CriarVulneravel,
  FiltroVulneraveis,
} from './vulneraveis.module.js';

@Injectable()
export class VulneraveisService {
  constructor(
    @InjectRepository(Vulneravel)
    private readonly vulneraveis: Repository<Vulneravel>,
    @InjectRepository(Chamado) private readonly chamados: Repository<Chamado>,
    @InjectRepository(BuscaOrigem)
    private readonly origens: Repository<BuscaOrigem>,
    @InjectRepository(Interesse)
    private readonly interesses: Repository<Interesse>,
    @InjectRepository(SemAtendimento)
    private readonly semAtendimento: Repository<SemAtendimento>,
    @InjectRepository(Relato) private readonly relatos: Repository<Relato>,
    @InjectRepository(Arquivo) private readonly arquivos: Repository<Arquivo>,
    @InjectRepository(Comentario)
    private readonly comentarios: Repository<Comentario>,
    @Inject(STORAGE) private readonly storage: Storage,
    private readonly voluntarios: VoluntariosService,
    private readonly geo: GeoService,
  ) {}

  /** Cadastro público entra `pendente`; o seed da demonstração já cria `ativo`. */
  async criar(entrada: CriarVulneravel, status: StatusVulneravel = 'pendente') {
    const { aceite_termos: _, ...dados } = entrada;
    // Um cadastro por pessoa: dois vizinhos cadastrando a mesma pessoa geram visita em dobro
    if (await this.vulneraveis.existsBy({ cpf: dados.cpf }))
      throw new ConflictException(
        'Esta pessoa já tem cadastro. Para corrigir os dados, fale com a Defesa Civil (199).',
      );
    const zona = this.geo.zonaDe(dados.lat, dados.lon);
    const { id } = await this.vulneraveis.save(
      this.vulneraveis.create({
        ...dados,
        zona_id: zona?.id ?? null,
        protocolo: randomUUID(), // troca pelo número logo abaixo
        termos_versao: TERMOS_VERSAO,
        criado_em: agora(),
        status,
      }),
    );
    const protocolo = `NP-${String(id).padStart(4, '0')}`;
    await this.vulneraveis.update({ id }, { protocolo });
    return {
      id,
      protocolo,
      zona_id: zona?.id ?? null,
      zona_nome: zona?.nome ?? null,
    };
  }

  async listar(f: FiltroVulneraveis) {
    const lista = await this.vulneraveis.find({
      where: {
        ...(f.zona_id && { zona_id: f.zona_id }),
        ...(f.status && { status: f.status }),
      },
      order: { nome: 'ASC', id: 'ASC' },
    });
    const busca = normalizar(f.busca ?? '');
    const achados = lista.filter(
      (v) =>
        normalizar(v.nome).includes(busca) ||
        normalizar(v.protocolo).includes(busca),
    );
    return this.saida(achados);
  }

  async buscar(id: number) {
    const v = await this.vulneraveis.findOneBy({ id });
    if (!v) throw new NotFoundException('Pessoa não encontrada');
    const chamados = await this.chamados.find({
      select: {
        id: true,
        origem: true,
        titulo: true,
        status: true,
        criado_em: true,
      },
      where: { vulneravel_id: id },
      order: { id: 'DESC' },
    });
    const [dados] = await this.saida([v]);
    return { ...dados, chamados };
  }

  async aprovar(id: number) {
    const { affected } = await this.vulneraveis.update(
      { id, status: 'pendente' },
      { status: 'ativo' },
    );
    if (!affected) await this.exigirPendente(id);
    return this.buscar(id);
  }

  /** Recusar = exclusão definitiva na hora (não guarda cadastro recusado). */
  async recusar(id: number) {
    await this.exigirPendente(id);
    await this.excluir(id);
  }

  private async exigirPendente(id: number) {
    const v = await this.vulneraveis.findOneBy({ id });
    if (!v) throw new NotFoundException('Pessoa não encontrada');
    if (v.status !== 'pendente')
      throw new ConflictException('Este cadastro já foi decidido');
  }

  async inativar(id: number) {
    const { affected } = await this.vulneraveis.update(
      { id },
      { status: 'visitado_inativo', visitado_inativo_em: agora() },
    );
    if (!affected) throw new NotFoundException('Pessoa não encontrada');
    return this.buscar(id);
  }

  async reativar(id: number) {
    const { affected } = await this.vulneraveis.update(
      { id },
      {
        status: 'ativo',
        visitado_inativo_em: null,
        visitado_inativo_por: null,
      },
    );
    if (!affected) throw new NotFoundException('Pessoa não encontrada');
    return this.buscar(id);
  }

  /**
   * LGPD: exclusão definitiva. A pessoa sai por último: se algo falhar no meio,
   * ela continua na lista e é só excluir de novo.
   */
  async excluir(id: number) {
    if (!(await this.vulneraveis.existsBy({ id })))
      throw new NotFoundException('Pessoa não encontrada');
    const buscas = await this.chamados.find({
      select: { id: true },
      where: { vulneravel_id: id, origem: 'busca_ativa' },
    });
    const ids = buscas.map((c) => c.id);
    const relatos = await this.relatos.find({
      select: { id: true },
      where: { chamado_id: In(ids) },
    });
    const relato_id = In(relatos.map((r) => r.id));
    for (const arquivo of await this.arquivos.findBy({ relato_id }))
      await this.storage.apagar(arquivo.chave);
    await this.arquivos.delete({ relato_id });
    await this.relatos.delete({ chamado_id: In(ids) });
    await this.interesses.delete({ chamado_id: In(ids) });
    await this.semAtendimento.delete({ chamado_id: In(ids) });
    // Comentários do chamado citam a pessoa: saem junto (exclusão definitiva)
    await this.comentarios.delete({ chamado_id: In(ids) });
    await this.origens.delete({ busca_id: In(ids) });
    await this.chamados.delete({ id: In(ids) });
    await this.chamados.update({ vulneravel_id: id }, { vulneravel_id: null });
    await this.vulneraveis.delete({ id });
  }

  private async saida(lista: Vulneravel[]) {
    const nomes = await this.voluntarios.nomes(
      lista.flatMap((v) => v.visitado_inativo_por ?? []),
    );
    return lista.map(({ visitado_inativo_por, ...pessoa }) => ({
      ...pessoa,
      zona_nome: this.geo.nomeDaZona(pessoa.zona_id),
      visitado_inativo_por: visitado_inativo_por
        ? (nomes.get(visitado_inativo_por) ?? null)
        : null,
    }));
  }
}
