import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  ConflictException,
  Inject,
  Injectable,
  Logger,
  OnApplicationBootstrap,
  PayloadTooLargeException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  chaveDoVideo,
  STORAGE,
  VIDEO_MAX_BYTES,
  VIDEO_MAX_SEGUNDOS,
  VIDEO_TIPO,
  type Storage,
} from '../arquivos/storage.js';
import { ChamadosService } from '../chamados/chamados.service.js';
import { agora, Fila } from '../comum/comum.js';
import { IaService } from '../ia/ia.service.js';
import { TranscricaoService } from '../ia/transcricao.service.js';
import { Arquivo, Relato } from './relato.entity.js';
import type { EnviarRelato, PedirUpload } from './relatos.module.js';

@Injectable()
export class RelatosService implements OnApplicationBootstrap {
  private readonly logger = new Logger(RelatosService.name);
  /** A IA roda um relato por vez, em segundo plano. */
  private readonly filaDaIa = new Fila();

  constructor(
    @InjectRepository(Relato) private readonly relatos: Repository<Relato>,
    @InjectRepository(Arquivo) private readonly arquivos: Repository<Arquivo>,
    @Inject(STORAGE) private readonly storage: Storage,
    private readonly chamados: ChamadosService,
    private readonly ia: IaService,
    private readonly transcricao: TranscricaoService,
  ) {}

  /** Relato que estava na IA quando a API caiu volta para a fila. */
  async onApplicationBootstrap() {
    const parados = await this.relatos.findBy({ status: 'pendente' });
    for (const r of parados) this.analisarDepois(r.id);
  }

  /** Passo 1 do envio: endereço assinado para o celular mandar o vídeo direto ao storage. */
  async pedirUpload(id: string, voluntario_id: number, dados: PedirUpload) {
    await this.chamados.exigirAprovado(voluntario_id);
    await this.chamados.exigirEnviado(dados.chamado_id);
    await this.conferirDono(id, voluntario_id);
    conferirVideo(dados);
    const chave = chaveDoVideo(id);
    return { url: await this.storage.urlDeEnvio(chave), chave };
  }

  /** Passo 3: metadados do relato. Responde na hora; a IA trabalha depois. */
  async enviar(voluntario_id: number, dados: EnviarRelato) {
    await this.chamados.exigirAprovado(voluntario_id);
    await this.chamados.exigirEnviado(dados.chamado_id);
    const { id, chamado_id, video_chave, video_segundos } = dados;
    const anterior = await this.conferirDono(id, voluntario_id);
    if (anterior) return { id, status: anterior.status };

    if (video_chave) {
      if (video_chave !== chaveDoVideo(id))
        throw new UnprocessableEntityException('Vídeo de outro relato');
      const bytes = await this.storage.tamanho(video_chave);
      if (!bytes)
        throw new ConflictException('O vídeo ainda não chegou. Envie de novo.');
      conferirVideo({
        bytes,
        segundos: video_segundos ?? 0,
        content_type: VIDEO_TIPO,
      });
      await this.arquivos.upsert(
        {
          relato_id: id,
          chave: video_chave,
          content_type: VIDEO_TIPO,
          bytes,
          segundos: video_segundos ?? 0,
          criado_em: agora(),
        },
        ['relato_id'],
      );
    }
    await this.relatos.upsert(
      {
        id,
        chamado_id,
        voluntario_id,
        texto: dados.texto,
        lat: dados.lat,
        lon: dados.lon,
        criado_em: dados.criado_em,
        sincronizado_em: agora(),
        status: 'pendente',
      },
      ['id'],
    );
    await this.chamados.iniciar(chamado_id);
    this.analisarDepois(id);
    return { id, status: 'pendente' as const };
  }

  private async conferirDono(id: string, voluntario_id: number) {
    const relato = await this.relatos.findOneBy({ id });
    if (relato && relato.voluntario_id !== voluntario_id)
      throw new ConflictException('Este relato é de outra pessoa');
    return relato;
  }

  private analisarDepois(id: string) {
    this.filaDaIa
      .executar(() => this.analisar(id))
      .catch((erro: unknown) =>
        this.logger.error(`Análise do relato ${id} falhou: ${String(erro)}`),
      );
  }

  private async analisar(id: string) {
    const relato = await this.relatos.findOneBy({ id });
    if (relato?.status !== 'pendente') return;
    const video = await this.arquivos.findOneBy({ relato_id: id });
    const { texto: transcricao, origem } = video
      ? await this.transcreverVideo(video.chave)
      : { texto: null, origem: 'sem_video' as const };
    const texto = [transcricao, relato.texto].filter(Boolean).join('\n');
    const analise = texto ? await this.ia.resumir(texto) : null;
    // Depois de cada vídeo, a IA sugere a decisão com a memória do chamado e as correções da Defesa Civil
    const decisao = analise
      ? await this.ia.sugerirDecisao(
          texto,
          analise.resumo,
          await this.chamados.correcoesRecentes(),
          await this.chamados.historicoParaIa(relato.chamado_id, id),
        )
      : null;
    // update (e não save): se a pessoa foi excluída no meio, o relato não volta
    const { affected } = await this.relatos.update(
      { id },
      {
        transcricao,
        origem_transcricao: origem,
        resumo: analise?.resumo ?? null,
        origem_resumo: analise?.origem ?? null,
        sugestao: decisao?.sugestao ?? null,
        origem_sugestao: decisao?.origem ?? null,
        status: 'processado',
      },
    );
    // Sem fala nem texto, a IA não tem o que ler: tira a sugestão anterior para ela não
    // parecer ser deste vídeo. A Defesa Civil assiste ao vídeo e decide.
    if (affected && !analise)
      await this.chamados.limparSugestao(relato.chamado_id);
    if (affected && decisao && analise)
      await this.chamados.registrarSugestao(
        relato.chamado_id,
        id,
        decisao.sugestao,
        decisao.origem,
        analise.resumo.urgencia_mencionada,
      );
  }

  private async transcreverVideo(chave: string) {
    const pasta = await mkdtemp(join(tmpdir(), 'relato-'));
    try {
      const local = join(pasta, 'video.mp4');
      await this.storage.baixar(chave, local);
      return await this.transcricao.transcrever(local);
    } catch (erro) {
      this.logger.warn(`Vídeo não lido: ${String(erro)}`);
      return { texto: null, origem: 'falhou' as const };
    } finally {
      await rm(pasta, { recursive: true, force: true });
    }
  }
}

function conferirVideo(v: {
  bytes: number;
  segundos: number;
  content_type: string;
}) {
  if (v.content_type !== VIDEO_TIPO)
    throw new UnprocessableEntityException('O vídeo precisa ser MP4');
  if (v.segundos < 1 || v.segundos > VIDEO_MAX_SEGUNDOS)
    throw new UnprocessableEntityException('O vídeo precisa ter até 1 minuto');
  if (v.bytes > VIDEO_MAX_BYTES)
    throw new PayloadTooLargeException('O vídeo passa de 10 MB');
}
