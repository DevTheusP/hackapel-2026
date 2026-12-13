import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

/** Nome do campo como a pessoa vê no formulário, para o erro dizer qual campo falhou. */
const ROTULO: Record<string, string> = {
  nome: 'Nome',
  cpf: 'CPF',
  contato: 'Telefone',
  senha: 'Senha',
  idade: 'Idade',
  endereco: 'Endereço',
  lat: 'Localização',
  lon: 'Localização',
  observacao: 'Cuidados',
  apoio_nome: 'Nome do apoio',
  apoio_contato: 'Telefone do apoio',
  aceite_termos: 'Termos de uso',
};

/** "contato: Informe o telefone" → "Telefone: Informe o telefone". */
const traduzir = (m: string) =>
  m.replace(/^([a-z_]+): /, (tudo, campo: string) =>
    ROTULO[campo] ? `${ROTULO[campo]}: ` : tudo,
  );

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
      const lista = Array.isArray(mensagem)
        ? mensagem
        : (mensagem ?? erro.message).split('; ');
      const detail = lista.map(traduzir).join('; ');
      res.status(erro.getStatus()).json({ detail });
      return;
    }

    this.logger.error(erro);
    res
      .status(HttpStatus.INTERNAL_SERVER_ERROR)
      .json({ detail: 'Erro interno' });
  }
}
