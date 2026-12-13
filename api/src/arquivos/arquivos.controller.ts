import {
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Inject,
  NotFoundException,
  Param,
  PayloadTooLargeException,
  Put,
  Query,
  Req,
  Res,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Publico } from '../auth/auth.guard.js';
import { uuidSchema } from '../comum/comum.js';
import {
  ArquivoGrandeDemais,
  chaveDoVideo,
  STORAGE,
  StorageEmDisco,
  VIDEO_TIPO,
  type Storage,
} from './storage.js';

/**
 * Faz o papel do storage quando ARQUIVOS_DRIVER=disco.
 * "Público" porque quem autoriza é a assinatura da URL (válida por 15 min), como no S3.
 */
@Publico()
@Controller('arquivos')
export class ArquivosController {
  constructor(@Inject(STORAGE) private readonly storage: Storage) {}

  @Put('relatos/:id/video.mp4')
  @HttpCode(200)
  async enviar(
    @Param('id', { schema: uuidSchema }) id: string,
    @Query('exp') exp: string,
    @Query('sig') sig: string,
    @Req() req: Request,
  ) {
    const { disco, chave } = this.autorizar('PUT', id, exp, sig);
    if (req.headers['content-type'] !== VIDEO_TIPO)
      throw new UnprocessableEntityException('O vídeo precisa ser MP4');
    try {
      await disco.gravar(chave, req);
    } catch (erro) {
      if (erro instanceof ArquivoGrandeDemais)
        throw new PayloadTooLargeException('O vídeo passa de 10 MB');
      throw erro;
    }
    return { ok: true };
  }

  @Get('relatos/:id/video.mp4')
  async ler(
    @Param('id', { schema: uuidSchema }) id: string,
    @Query('exp') exp: string,
    @Query('sig') sig: string,
    @Res() res: Response,
  ) {
    const { disco, chave } = this.autorizar('GET', id, exp, sig);
    if ((await disco.tamanho(chave)) === null)
      throw new NotFoundException('Vídeo não encontrado');
    // sendFile atende os pedidos em partes (Range) que o player de vídeo faz
    res.sendFile(disco.caminho(chave), {
      dotfiles: 'allow',
      headers: { 'Cache-Control': 'private, no-store' },
    });
  }

  private autorizar(metodo: string, id: string, exp = '', sig = '') {
    const chave = chaveDoVideo(id);
    const disco = this.storage;
    if (!(disco instanceof StorageEmDisco))
      throw new NotFoundException('Os vídeos ficam no storage S3');
    if (!disco.conferir(metodo, chave, exp, sig))
      throw new ForbiddenException('Endereço do vídeo inválido ou vencido');
    return { disco, chave };
  }
}
