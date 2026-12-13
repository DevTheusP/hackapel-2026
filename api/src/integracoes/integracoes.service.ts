import {
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ChamadosService } from '../chamados/chamados.service.js';
import {
  webhookSchema,
  type ChamadoRecebido,
} from '../chamados/chamados.schemas.js';
import { agora, hashDeToken, novoToken } from '../comum/comum.js';
import { FonteIntegracao, Recebimento } from './integracao.entity.js';

@Injectable()
export class IntegracoesService {
  private readonly logger = new Logger(IntegracoesService.name);

  constructor(
    @InjectRepository(FonteIntegracao)
    private readonly fontes: Repository<FonteIntegracao>,
    @InjectRepository(Recebimento)
    private readonly recebimentos: Repository<Recebimento>,
    private readonly chamados: ChamadosService,
  ) {}

  async listar() {
    const fontes = await this.fontes.find({ order: { id: 'ASC' } });
    const ultimos = await this.recebimentos
      .createQueryBuilder('r')
      .select('r.fonte_id', 'fonte_id')
      .addSelect('MAX(r.recebido_em)', 'ultimo')
      .addSelect('COUNT(*)', 'total')
      .groupBy('r.fonte_id')
      .getRawMany<{ fonte_id: number; ultimo: string; total: string }>();
    return fontes.map((f) => {
      const u = ultimos.find((x) => x.fonte_id === f.id);
      return {
        ...this.saida(f),
        ultimo_recebimento: u?.ultimo ?? null,
        recebidos: Number(u?.total ?? 0),
      };
    });
  }

  /** O token aparece só nesta resposta; no banco fica o hash. */
  async criar(nome: string) {
    const token = novoToken();
    const fonte = await this.fontes.save(
      this.fontes.create({
        nome,
        token_hash: hashDeToken(token),
        ativa: true,
        criado_em: agora(),
      }),
    );
    return { ...this.saida(fonte), token };
  }

  async ativar(id: number, ativa: boolean) {
    return this.saida(await this.alterar(id, { ativa }));
  }

  async trocarToken(id: number) {
    const token = novoToken();
    const fonte = await this.alterar(id, { token_hash: hashDeToken(token) });
    return { ...this.saida(fonte), token };
  }

  async ultimos(fonte_id: number) {
    return this.recebimentos.find({
      where: { fonte_id },
      order: { id: 'DESC' },
      take: 50,
    });
  }

  /** Webhook: o corpo é validado aqui dentro para o erro também ficar registrado. */
  async receber(token: string | undefined, corpo: unknown) {
    const fonte = token
      ? await this.fontes.findOneBy({ token_hash: hashDeToken(token) })
      : null;
    if (!fonte?.ativa)
      throw new UnauthorizedException(
        'Token de integração inválido ou desativado',
      );

    const lido = webhookSchema.safeParse(corpo);
    if (!lido.success) {
      const erro = lido.error.issues
        .map((i) => `${i.path.join('.') || 'corpo'}: ${i.message}`)
        .join('; ');
      const id = (corpo as { id_externo?: unknown } | null)?.id_externo;
      await this.registrar(fonte.id, {
        id_externo:
          typeof id === 'string' || typeof id === 'number'
            ? String(id).slice(0, 120)
            : null,
        erro,
      });
      throw new UnprocessableEntityException(erro);
    }
    return this.processar(fonte, lido.data);
  }

  /** Aviso do INMET vira um chamado de integração, pela mesma porta do webhook. */
  async receberInterno(nome: string, dados: ChamadoRecebido) {
    const fonte =
      (await this.fontes.findOneBy({ nome })) ??
      (await this.fontes.save(
        this.fontes.create({
          nome,
          token_hash: hashDeToken(novoToken()), // ninguém usa este token
          ativa: true,
          criado_em: agora(),
        }),
      ));
    return this.processar(fonte, dados);
  }

  private async processar(fonte: FonteIntegracao, dados: ChamadoRecebido) {
    const { id_externo } = dados;
    try {
      const r = await this.chamados.receber(dados, fonte);
      await this.registrar(fonte.id, {
        id_externo,
        erro: r.avisos.join('; ') || null,
        status_processamento: 'ok',
        chamado_id: r.chamado_id,
        busca_ativa_criados: r.busca_ativa_criados,
        busca_ativa_existentes: r.busca_ativa_existentes,
      });
      return r;
    } catch (erro) {
      this.logger.error(erro);
      await this.registrar(fonte.id, {
        id_externo,
        erro: erro instanceof Error ? erro.message : 'Erro interno',
      });
      throw erro;
    }
  }

  private async registrar(fonte_id: number, dados: Partial<Recebimento>) {
    await this.recebimentos.insert({
      fonte_id,
      recebido_em: agora(),
      status_processamento: 'erro',
      ...dados,
    });
  }

  private async alterar(id: number, dados: Partial<FonteIntegracao>) {
    await this.fontes.update({ id }, dados);
    const fonte = await this.fontes.findOneBy({ id });
    if (!fonte) throw new NotFoundException('Integração não encontrada');
    return fonte;
  }

  private saida({ id, nome, ativa, criado_em }: FonteIntegracao) {
    return { id, nome, ativa, criado_em };
  }
}
