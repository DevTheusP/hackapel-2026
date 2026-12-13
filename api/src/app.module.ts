import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { opcoesDoBanco } from './banco/opcoes-do-banco.js';
import { IaModule } from './ia/ia.module.js';
import { SaudeModule } from './saude/saude.module.js';
import { VoluntariosModule } from './voluntarios/voluntarios.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }), // lê api/.env
    TypeOrmModule.forRootAsync({ useFactory: () => opcoesDoBanco() }),
    SaudeModule,
    VoluntariosModule,
    IaModule,
  ],
})
export class AppModule {}
