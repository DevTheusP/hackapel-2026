import { Module } from '@nestjs/common';
import { IaController } from './ia.controller.js';
import { IaService } from './ia.service.js';
import { TranscricaoService } from './transcricao.service.js';

@Module({
  controllers: [IaController],
  providers: [IaService, TranscricaoService],
  exports: [IaService, TranscricaoService],
})
export class IaModule {}
