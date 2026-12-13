import {
  Injectable,
  Logger,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';
import { agora, hashDeToken, novoToken } from '../comum/comum.js';
import {
  chaveDeContato,
  Voluntario,
} from '../voluntarios/voluntario.entity.js';
import { Administrador, Sessao, type Papel } from './auth.entity.js';
import type { Usuario } from './auth.guard.js';
import { conferirSenha, gerarHash } from './senha.js';

const DIA = 24 * 60 * 60 * 1000;
/** O voluntário fica dias sem sinal: a sessão do app dura mais que a do painel. */
const VALIDADE: Record<Papel, number> = { admin: DIA, voluntario: 90 * DIA };

/** Acesso de desenvolvimento, para rodar sem .env. Em produção não vale. */
const ADMIN_LOCAL = { email: 'defesacivil@exemplo.com', senha: 'nupdec-local' };

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(Administrador)
    private readonly administradores: Repository<Administrador>,
    @InjectRepository(Voluntario)
    private readonly voluntarios: Repository<Voluntario>,
    @InjectRepository(Sessao) private readonly sessoes: Repository<Sessao>,
  ) {}

  /** Cria o primeiro acesso da Defesa Civil a partir do .env. */
  async onModuleInit() {
    await this.sessoes.delete({ expira_em: LessThan(agora()) });
    if (await this.administradores.count()) return;
    const { ADMIN_EMAIL, ADMIN_SENHA, NODE_ENV } = process.env;
    if ((!ADMIN_EMAIL || !ADMIN_SENHA) && NODE_ENV === 'production') {
      this.logger.error('Defina ADMIN_EMAIL e ADMIN_SENHA para usar o painel');
      return;
    }
    await this.administradores.save({
      nome: 'Defesa Civil',
      email: (ADMIN_EMAIL || ADMIN_LOCAL.email).trim().toLowerCase(),
      senha_hash: await gerarHash(ADMIN_SENHA || ADMIN_LOCAL.senha),
    });
  }

  async entrarAdmin(email: string, senha: string) {
    const admin = await this.administradores.findOneBy({
      email: email.trim().toLowerCase(),
    });
    if (!(await conferirSenha(senha, admin?.senha_hash)) || !admin)
      throw new UnauthorizedException('E-mail ou senha incorretos');
    return {
      token: await this.abrirSessao('admin', admin.id),
      nome: admin.nome,
    };
  }

  async entrarVoluntario(contato: string, senha: string) {
    const voluntario = await this.voluntarios.findOneBy({
      contato_chave: chaveDeContato(contato),
    });
    if (
      !(await conferirSenha(senha, voluntario?.senha_hash)) ||
      !voluntario ||
      voluntario.status === 'inativo'
    )
      throw new UnauthorizedException('Telefone ou senha incorretos');
    return {
      token: await this.abrirSessao('voluntario', voluntario.id),
      voluntario_id: voluntario.id,
    };
  }

  async validar(token: string): Promise<Usuario | null> {
    const sessao = await this.sessoes.findOneBy({
      token_hash: hashDeToken(token),
    });
    if (!sessao || sessao.expira_em < agora()) return null;
    const { papel, usuario_id: id } = sessao;
    if (papel === 'admin') {
      const admin = await this.administradores.findOneBy({ id });
      return admin && { papel, id, nome: admin.nome, token };
    }
    const voluntario = await this.voluntarios.findOneBy({ id });
    if (!voluntario || voluntario.status === 'inativo') return null;
    return { papel, id, nome: voluntario.nome ?? '', token };
  }

  async sair(token: string) {
    await this.sessoes.delete({ token_hash: hashDeToken(token) });
  }

  async encerrarSessoes(papel: Papel, usuario_id: number) {
    await this.sessoes.delete({ papel, usuario_id });
  }

  private async abrirSessao(papel: Papel, usuario_id: number) {
    const token = novoToken();
    await this.sessoes.insert({
      token_hash: hashDeToken(token),
      papel,
      usuario_id,
      expira_em: new Date(Date.now() + VALIDADE[papel]).toISOString(),
    });
    return token;
  }
}
