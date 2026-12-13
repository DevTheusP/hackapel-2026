import { Controller, Get } from '@nestjs/common';
import { tipoDeBanco } from '../banco/opcoes-do-banco.js';
import { IaService } from '../ia/ia.service.js';

@Controller('saude')
export class SaudeController {
  constructor(private readonly ia: IaService) {}

  @Get()
  saude() {
    return {
      ok: true,
      ia: this.ia.modo(),
      transcricao: 'indisponivel',
      stub: false,
      banco: tipoDeBanco(),
    };
  }
}
