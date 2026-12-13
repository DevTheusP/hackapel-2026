import { Controller, Get } from '@nestjs/common';
import { Publico } from '../auth/auth.guard.js';
import { tipoDeBanco } from '../banco/opcoes-do-banco.js';
import { IaService } from '../ia/ia.service.js';
import { TranscricaoService } from '../ia/transcricao.service.js';

@Publico()
@Controller('saude')
export class SaudeController {
  constructor(
    private readonly ia: IaService,
    private readonly transcricao: TranscricaoService,
  ) {}

  @Get()
  async saude() {
    return {
      ok: true,
      ia: await this.ia.estado(),
      transcricao: this.transcricao.estado(),
      banco: tipoDeBanco(),
    };
  }
}
