import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

/** Erros no formato do contrato: `{"detail": "mensagem"}`. */
@Catch()
export class FiltroDeErro implements ExceptionFilter {
  private readonly logger = new Logger(FiltroDeErro.name);

  catch(erro: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();

    if (erro instanceof HttpException) {
      const corpo = erro.getResponse();
      const mensagem =
        typeof corpo === 'string'
          ? corpo
          : (corpo as { message?: string | string[] }).message;
      const detail = Array.isArray(mensagem)
        ? mensagem.join('; ')
        : (mensagem ?? erro.message);
      res.status(erro.getStatus()).json({ detail });
      return;
    }

    this.logger.error(erro);
    res
      .status(HttpStatus.INTERNAL_SERVER_ERROR)
      .json({ detail: 'Erro interno' });
  }
}
