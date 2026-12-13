import { Module } from '@nestjs/common';
import { IaModule } from '../ia/ia.module.js';
import { SaudeController } from './saude.controller.js';

@Module({
  imports: [IaModule],
  controllers: [SaudeController],
})
export class SaudeModule {}
