import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Voluntario } from './voluntario.entity.js';
import type {
  CriarVoluntario,
  FiltroVoluntarios,
} from './voluntarios.schemas.js';

@Injectable()
export class VoluntariosService {
  constructor(
    @InjectRepository(Voluntario)
    private readonly voluntarios: Repository<Voluntario>,
  ) {}

  criar(dados: CriarVoluntario): Promise<Voluntario> {
    return this.voluntarios.save(
      this.voluntarios.create({
        ...dados,
        zona_id: null, // TODO: zona pela localização (GET /zonas/de)
        status: 'pendente',
        motivo_rejeicao: null,
        criado_em: new Date().toISOString(),
        decidido_em: null,
      }),
    );
  }

  listar(filtro: FiltroVoluntarios): Promise<Voluntario[]> {
    return this.voluntarios.find({
      where: filtro.status ? { status: filtro.status } : {},
      order: { id: 'ASC' },
    });
  }

  async buscar(id: number): Promise<Voluntario> {
    const voluntario = await this.voluntarios.findOneBy({ id });
    if (!voluntario) throw new NotFoundException('Voluntário não encontrado');
    return voluntario;
  }
}
