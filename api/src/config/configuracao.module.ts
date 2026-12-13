import { Body, Controller, Get, Global, Module, Put } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Configuracao } from './configuracao.entity.js';
import {
  configuracaoSchema,
  ConfiguracaoService,
  type EditarConfiguracao,
} from './configuracao.service.js';

@Controller('configuracoes')
export class ConfiguracaoController {
  constructor(private readonly configuracao: ConfiguracaoService) {}

  @Get()
  async ler() {
    const { id: _, ...dados } = await this.configuracao.ler();
    return dados;
  }

  @Put()
  async salvar(
    @Body({ schema: configuracaoSchema }) dados: EditarConfiguracao,
  ) {
    const { id: _, ...salvo } = await this.configuracao.salvar(dados);
    return salvo;
  }
}

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([Configuracao])],
  controllers: [ConfiguracaoController],
  providers: [ConfiguracaoService],
  exports: [ConfiguracaoService],
})
export class ConfiguracaoModule {}
