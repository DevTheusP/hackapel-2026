import { Global, Module } from '@nestjs/common';
import { ArquivosController } from './arquivos.controller.js';
import { STORAGE, StorageEmDisco, StorageS3 } from './storage.js';

@Global()
@Module({
  controllers: [ArquivosController],
  providers: [
    {
      provide: STORAGE,
      useFactory: () =>
        process.env.ARQUIVOS_DRIVER === 's3'
          ? new StorageS3()
          : new StorageEmDisco(),
    },
  ],
  exports: [STORAGE],
})
export class ArquivosModule {}
