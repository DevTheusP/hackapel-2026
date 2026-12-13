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
import { resumirPorRegra } from '../ia/resumo.js';
import { Arquivo, Relato } from './relato.entity.js';
import type { EnviarRelato, PedirUpload } from './relatos.module.js';

@Injectable()
export class RelatosService implements OnApplicationBootstrap {
  private readonly logger = new Logger(RelatosService.name);
  /** A regra do texto roda um relato por vez, em segundo plano. */
  private readonly filaDaIa = new Fila();

  constructor(
    @InjectRepository(Relato) private readonly relatos: Repository<Relato>,
    @InjectRepository(Arquivo) private readonly arquivos: Repository<Arquivo>,
    @Inject(STORAGE) private readonly storage: Storage,
    private readonly chamados: ChamadosService,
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
        resultado: dados.resultado,
      },
      ['id'],
    );
    await this.chamados.iniciar(chamado_id);
    if (dados.resultado)
      await this.chamados.registrarResultado(
        chamado_id,
        voluntario_id,
        dados.resultado,
        dados.criado_em,
      );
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

  /**
   * Sem IA no relato (13/12): a Defesa Civil assiste ao vídeo. O texto que o voluntário
   * escreveu passa só por uma regra de palavras-chave (necessidades e urgência), que
   * alimenta a prioridade e os números públicos. A IA fica nos dados dos chamados finalizados.
   */
  private async analisar(id: string) {
    const relato = await this.relatos.findOneBy({ id });
    if (relato?.status !== 'pendente') return;
    // update (e não save): se a pessoa foi excluída no meio, o relato não volta
    await this.relatos.update(
      { id },
      {
        transcricao: null,
        origem_transcricao: null,
        resumo: relato.texto ? resumirPorRegra(relato.texto) : null,
        origem_resumo: relato.texto ? 'fallback' : null,
        status: 'processado',
      },
    );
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
