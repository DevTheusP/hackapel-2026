import { Controller, Get } from '@nestjs/common';
import { Publico } from '../auth/auth.guard.js';
import { tipoDeBanco } from '../banco/opcoes-do-banco.js';
import { IaService } from '../ia/ia.service.js';

@Publico()
@Controller('saude')
export class SaudeController {
  constructor(private readonly ia: IaService) {}

  @Get()
  async saude() {
    return {
      ok: true,
      // IA do boletim público (dados dos chamados finalizados)
      ia: await this.ia.estado(),
      banco: tipoDeBanco(),
    };
  }
}
