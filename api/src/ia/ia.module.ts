import { Module } from '@nestjs/common';
import { IaService } from './ia.service.js';

/** IA só nos dados dos chamados finalizados: o boletim público (transparencia/insights). */
@Module({
  providers: [IaService],
  exports: [IaService],
})
export class IaModule {}
