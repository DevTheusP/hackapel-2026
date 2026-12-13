import {
  BadGatewayException,
  Body,
  Controller,
  Get,
  HttpCode,
  Injectable,
  Logger,
  Module,
  NotFoundException,
  Post,
} from '@nestjs/common';
import { z } from 'zod';
import { webhookSchema } from '../chamados/chamados.schemas.js';
import { agora, idSchema, normalizar } from '../comum/comum.js';
import type { Acao } from '../config/configuracao.entity.js';
import { GeoService } from '../geo/geo.service.js';
import { IntegracoesModule } from '../integracoes/integracoes.module.js';
import { IntegracoesService } from '../integracoes/integracoes.service.js';

const PELOTAS = '4314407';
const URL_INMET = 'https://apiprevmet3.inmet.gov.br/avisos/ativos';
const URL_CANAL = 'https://api-medidas-porto-7bni.onrender.com/dados/sensor_7';
const CACHE_MS = 5 * 60 * 1000;
const RETENTATIVA_MS = 30_000;
const ESPERA_PAINEL_MS = 2_000;

const listaOuTexto = z
  .union([z.array(z.string()), z.string()])
  .nullish()
  .transform((v) => [v ?? []].flat().filter(Boolean));
const avisoSchema = z.object({
  codigo: z.union([z.string(), z.number()]).nullish(),
  id: z.union([z.string(), z.number()]).nullish(),
  descricao: z.string(),
  severidade: z.string().nullish(),
  aviso_cor: z.string().nullish(),
  inicio: z.string().nullish(),
  fim: z.string().nullish(),
  riscos: listaOuTexto,
  instrucoes: listaOuTexto,
  geocodes: z.union([z.string(), z.array(z.union([z.string(), z.number()]))]),
});
const inmetSchema = z.record(z.string(), z.array(z.unknown()));
const canalSchema = z.object({
  dado: z.object({ data_hora: z.string(), valor: z.number() }),
});

export type Aviso = {
  codigo: string;
  descricao: string;
  severidade: string | null;
  aviso_cor: string | null;
  inicio: string | null;
  fim: string | null;
  riscos: string[];
  instrucoes: string[];
  categoria_sugerida: string;
  acao_sugerida: Acao;
};
type Alertas = {
  /** indisponivel = a fonte não respondeu. Nunca mostramos aviso inventado. */
  fonte: 'inmet' | 'indisponivel';
  atualizado_em: string;
  avisos: Aviso[];
  nivel_canal: {
    nivel_m: number;
    atualizado_em: string;
    fonte: string;
  } | null;
};

@Injectable()
export class AlertasService {
  private readonly logger = new Logger(AlertasService.name);
  private readonly inmet = comCache(
    () => this.avisosDoInmet(),
    (erro) => this.logger.warn(`INMET fora do ar: ${String(erro)}`),
  );
  private readonly canal = comCache(
    () => this.nivelDoCanal(),
    (erro) => this.logger.warn(`Nível do canal fora do ar: ${String(erro)}`),
  );

  constructor(
    private readonly geo: GeoService,
    private readonly integracoes: IntegracoesService,
  ) {}

  async ler(): Promise<Alertas> {
    const [inmet, canal] = await Promise.all([this.inmet(), this.canal()]);
    return {
      fonte: inmet.valor === null ? 'indisponivel' : 'inmet',
      atualizado_em: inmet.consultadoEm,
      avisos: inmet.valor ?? [],
      nivel_canal: canal.valor,
    };
  }

  /** Transforma o aviso em chamado para uma zona. Quem decide é a Defesa Civil. */
  async criarChamado(codigo: string, zona_id: number) {
    const { valor: avisos } = await this.inmet();
    if (avisos === null) throw new BadGatewayException('O INMET não respondeu');
    const aviso = avisos.find((a) => a.codigo === codigo);
    if (!aviso) throw new NotFoundException('Aviso não encontrado');
    const zona = this.geo.nomeDaZona(zona_id);
    if (!zona) throw new NotFoundException('Zona não encontrada');
    return this.integracoes.receberInterno(
      'INMET',
      webhookSchema.parse({
        id_externo: `${codigo}:zona-${zona_id}`.slice(-120),
        categoria: aviso.categoria_sugerida,
        titulo: `Aviso do INMET: ${aviso.descricao} (${zona})`.slice(0, 160),
        descricao: [...aviso.riscos, ...aviso.instrucoes]
          .join('\n')
          .slice(0, 4000),
        acao: aviso.acao_sugerida,
        local: { zona_id },
        // Depois da tempestade: só é seguro ir quando o aviso acaba
        liberado_em:
          aviso.acao_sugerida === 'checagem_pos_evento' ? aviso.fim : null,
      }),
    );
  }

  private async avisosDoInmet(): Promise<Aviso[]> {
    const corpo = inmetSchema.parse(await lerJson(URL_INMET));
    const avisos = new Map<string, Aviso>();
    for (const bruto of Object.values(corpo).flat()) {
      const lido = avisoSchema.safeParse(bruto);
      if (!lido.success || !String(lido.data.geocodes).includes(PELOTAS))
        continue;
      const { geocodes: _, id, ...a } = lido.data;
      const codigo = String(a.codigo ?? id ?? '');
      const desastre = sugestao(a.descricao);
      avisos.set(codigo, {
        ...a,
        codigo,
        severidade: a.severidade ?? null,
        aviso_cor: /^#[0-9a-f]{3,8}$/i.test(a.aviso_cor ?? '')
          ? a.aviso_cor!
          : null,
        inicio: paraIso(a.inicio),
        fim: paraIso(a.fim),
        ...desastre,
      });
    }
    return [...avisos.values()];
  }

  /** Rede FURG/Portos RS, em cm. O horário vem de Brasília, marcado como UTC. */
  private async nivelDoCanal() {
    const { dado } = canalSchema.parse(await lerJson(URL_CANAL));
    return {
      nivel_m: Math.round(dado.valor) / 100,
      atualizado_em: new Date(
        dado.data_hora.replace(/Z$/, '-03:00'),
      ).toISOString(),
      fonte: 'FURG / Portos RS',
    };
  }
}

type Leitura<T> = { valor: T | null; consultadoEm: string };

/** Cada fonte compartilha uma consulta. O painel pode sair antes da resposta
 * sem cancelar a requisição nem perder um resultado que chegue depois. */
function comCache<T>(
  buscar: () => Promise<T>,
  registrarErro: (erro: unknown) => void,
) {
  let ate = 0;
  let leitura: Promise<Leitura<T>> | undefined;
  return () => {
    if (leitura && Date.now() < ate) return leitura;

    const consultadoEm = agora();
    ate = Date.now() + CACHE_MS;
    const resultado = buscar()
      .then((valor) => ({ valor, consultadoEm }))
      .catch((erro: unknown) => {
        registrarErro(erro);
        ate = Date.now() + RETENTATIVA_MS;
        return { valor: null, consultadoEm };
      });
    leitura = new Promise<Leitura<T>>((resolver) => {
      const limite = setTimeout(
        () => resolver({ valor: null, consultadoEm }),
        ESPERA_PAINEL_MS,
      );
      void resultado.then((dados) => {
        clearTimeout(limite);
        leitura = resultado;
        resolver(dados);
      });
    });
    return leitura;
  };
}

async function lerJson(url: string): Promise<unknown> {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/** O INMET manda "2026-12-13 10:00:00" (Brasília) ou ISO sem fuso. */
function paraIso(data: string | null | undefined): string | null {
  if (!data) return null;
  const temFuso = /(Z|[+-]\d{2}:?\d{2})$/.test(data);
  const d = new Date(data.replace(' ', 'T') + (temFuso ? '' : '-03:00'));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function sugestao(descricao: string): {
  categoria_sugerida: string;
  acao_sugerida: Acao;
} {
  const d = normalizar(descricao);
  if (/CHUVA|ALAGA|INUNDA|ENCHENTE/.test(d))
    return {
      categoria_sugerida: 'alagamento',
      acao_sugerida: 'retirada_antecipada',
    };
  if (/TEMPESTADE|VENDAVAL|VENTO|GRANIZO|CICLONE/.test(d))
    return {
      categoria_sugerida: 'vendaval',
      acao_sugerida: 'checagem_pos_evento',
    };
  return { categoria_sugerida: 'outro', acao_sugerida: 'checagem_pos_evento' };
}

const chamadoSchema = z.object({
  codigo: z.string().min(1),
  zona_id: idSchema,
});

@Controller('alertas')
export class AlertasController {
  constructor(private readonly alertas: AlertasService) {}

  @Get()
  ler() {
    return this.alertas.ler();
  }

  @Post('chamado')
  @HttpCode(201)
  criarChamado(
    @Body({ schema: chamadoSchema }) d: z.infer<typeof chamadoSchema>,
  ) {
    return this.alertas.criarChamado(d.codigo, d.zona_id);
  }
}

@Module({
  imports: [IntegracoesModule],
  controllers: [AlertasController],
  providers: [AlertasService],
})
export class AlertasModule {}
