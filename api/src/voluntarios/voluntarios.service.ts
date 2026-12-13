import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Not, Repository } from 'typeorm';
import { AuthService } from '../auth/auth.service.js';
import { gerarHash } from '../auth/senha.js';
import { Interesse } from '../chamados/chamado.entity.js';
import { agora } from '../comum/comum.js';
import { TERMOS_VERSAO } from '../config/termos.js';
import { GeoService } from '../geo/geo.service.js';
import { chaveDeContato, Voluntario } from './voluntario.entity.js';
import type {
  CriarVoluntario,
  DecidirVoluntario,
  FiltroVoluntarios,
} from './voluntarios.schemas.js';

@Injectable()
export class VoluntariosService {
  constructor(
    @InjectRepository(Voluntario)
    private readonly voluntarios: Repository<Voluntario>,
    @InjectRepository(Interesse)
    private readonly interesses: Repository<Interesse>,
    private readonly auth: AuthService,
    private readonly geo: GeoService,
  ) {}

  async criar(dados: CriarVoluntario) {
    const contato_chave = chaveDeContato(dados.contato);
    const repetido = new ConflictException(
      'Este telefone já tem cadastro. Entre com a sua senha.',
    );
    if (await this.voluntarios.existsBy({ contato_chave })) throw repetido;
    const cpfRepetido = new ConflictException(
      'Este CPF já tem cadastro. Entre com o telefone e a senha.',
    );
    if (await this.voluntarios.existsBy({ cpf: dados.cpf })) throw cpfRepetido;
    const { nome, contato, cpf, lat, lon } = dados;
    const endereco = dados.endereco || null;
    try {
      const salvo = await this.voluntarios.save(
        this.voluntarios.create({
          nome,
          contato,
          contato_chave,
          cpf,
          endereco,
          senha_hash: await gerarHash(dados.senha),
          lat,
          lon,
          zona_id: this.geo.zonaDe(lat, lon)?.id ?? null,
          status: 'pendente',
          motivo_rejeicao: null,
          termos_versao: TERMOS_VERSAO,
          termos_aceitos_em: agora(),
          criado_em: agora(),
          decidido_em: null,
        }),
      );
      return this.saida(salvo);
    } catch (erro) {
      // Dois cadastros ao mesmo tempo: o índice único barra o segundo
      if (await this.voluntarios.existsBy({ contato_chave })) throw repetido;
      if (await this.voluntarios.existsBy({ cpf })) throw cpfRepetido;
      throw erro;
    }
  }

  async listar(filtro: FiltroVoluntarios) {
    const lista = await this.voluntarios.find({
      where: filtro.status ? { status: filtro.status } : {},
      order: { id: 'ASC' },
    });
    return lista.map((v) => this.saida(v));
  }

  async buscar(id: number) {
    const voluntario = await this.voluntarios.findOneBy({ id });
    if (!voluntario) throw new NotFoundException('Voluntário não encontrado');
    return this.saida(voluntario);
  }

  async decidir(id: number, decisao: DecidirVoluntario) {
    const { affected } = await this.voluntarios.update(
      { id, status: Not('inativo') },
      {
        status: decisao.status,
        motivo_rejeicao:
          decisao.status === 'rejeitado' ? decisao.motivo_rejeicao : null,
        decidido_em: agora(),
      },
    );
    if (!affected) {
      await this.buscar(id);
      throw new ConflictException('Esta conta está inativa');
    }
    return this.buscar(id);
  }

  /** LGPD: apaga os dados pessoais e os interesses; os relatos continuam guardados. */
  async desativar(id: number) {
    const { affected } = await this.voluntarios.update(
      { id },
      {
        status: 'inativo',
        nome: null,
        contato: null,
        contato_chave: null,
        cpf: null,
        endereco: null,
        senha_hash: null,
        lat: null,
        lon: null,
        motivo_rejeicao: null,
      },
    );
    if (!affected) throw new NotFoundException('Voluntário não encontrado');
    await this.interesses.delete({ voluntario_id: id });
    await this.auth.encerrarSessoes('voluntario', id);
    return this.buscar(id);
  }

  /** Nome por id, com "Voluntário inativo" para quem saiu. */
  async nomes(ids: number[]): Promise<Map<number, string>> {
    const lista = ids.length
      ? await this.voluntarios.findBy({ id: In([...new Set(ids)]) })
      : [];
    return new Map(lista.map((v) => [v.id, v.nome ?? 'Voluntário inativo']));
  }

  private saida(v: Voluntario) {
    const { senha_hash: _s, contato_chave: _c, ...dados } = v;
    return { ...dados, zona_nome: this.geo.nomeDaZona(v.zona_id) };
  }
}
