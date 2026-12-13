import {
  HttpStatus,
  INestApplication,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import { FiltroDeErro } from './filtro-de-erro.js';

/** Configuração comum ao main.ts e aos testes e2e. */
export function configurarApp(app: INestApplication): INestApplication {
  app.setGlobalPrefix('api');
  app.enableCors();
  app.useGlobalPipes(
    new StandardSchemaValidationPipe({
      errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
    }),
  );
  app.useGlobalFilters(new FiltroDeErro());
  app.enableShutdownHooks();
  return app;
}
