import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlertasModule } from './alertas/alertas.module.js';
import { ArquivosModule } from './arquivos/arquivos.module.js';
import { AuthModule } from './auth/auth.module.js';
import { opcoesDoBanco } from './banco/opcoes-do-banco.js';
import { ChamadosModule } from './chamados/chamados.module.js';
import { ConfiguracaoModule } from './config/configuracao.module.js';
import { GeoModule } from './geo/geo.module.js';
import { IaModule } from './ia/ia.module.js';
import { IntegracoesModule } from './integracoes/integracoes.module.js';
import { RelatosModule } from './relatos/relatos.module.js';
import { SaudeModule } from './saude/saude.module.js';
import { SeedModule } from './seed/seed.module.js';
import { TransparenciaModule } from './transparencia/transparencia.module.js';
import { VoluntariosModule } from './voluntarios/voluntarios.module.js';
import { VulneraveisModule } from './vulneraveis/vulneraveis.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }), // lê api/.env
    TypeOrmModule.forRootAsync({ useFactory: () => opcoesDoBanco() }),
    AuthModule,
    GeoModule,
    ConfiguracaoModule,
    ArquivosModule,
    SaudeModule,
    VoluntariosModule,
    VulneraveisModule,
    ChamadosModule,
    RelatosModule,
    IntegracoesModule,
    AlertasModule,
    TransparenciaModule,
    IaModule,
    SeedModule,
  ],
})
export class AppModule {}
