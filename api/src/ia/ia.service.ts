import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { z } from 'zod';
import {
  boletimPorRegra,
  boletimSchema,
  calcularInsights,
  mensagensBoletim,
  textoConfere,
  type Boletim,
  type Insights,
} from '../transparencia/insights.js';

const modeloDoBoletim = () =>
  process.env.OLLAMA_MODELO_BOLETIM ?? process.env.OLLAMA_MODEL ?? 'qwen3:4b';

/**
 * A IA só escreve o boletim público a partir das estatísticas dos chamados finalizados.
 * Não lê vídeo nem relato, não decide o chamado e nunca prioriza a fila.
 * AI_MODE=ollama tenta o modelo local (Qwen3 via Ollama) e cai no fallback;
 * AI_MODE=fallback (padrão) usa só as regras.
 */
@Injectable()
export class IaService implements OnApplicationBootstrap {
  private readonly logger = new Logger(IaService.name);

  /** Aquece o modelo ao subir (a 1ª resposta do Ollama é lenta). Não bloqueia a subida e nunca lança. */
  onApplicationBootstrap(): void {
    if (this.modo() !== 'ollama') return;
    // A 1ª resposta do Ollama é lenta: aquece com o prompt do boletim
    this.chamarOllama(
      mensagensBoletim(calcularInsights([], [])),
      boletimSchema,
      modeloDoBoletim(),
    ).then(
      () => this.logger.log('Ollama aquecido'),
      (erro: unknown) =>
        this.logger.warn(`Aquecimento do Ollama falhou: ${String(erro)}`),
    );
  }

  modo(): 'ollama' | 'fallback' {
    return process.env.AI_MODE === 'ollama' ? 'ollama' : 'fallback';
  }

  private ultimaConsulta = {
    ate: 0,
    estado: 'fallback' as 'ollama' | 'fallback',
  };

  /** O que está valendo agora: com o Ollama fora do ar, o resumo sai pelas regras. */
  async estado(): Promise<'ollama' | 'fallback'> {
    if (this.modo() === 'fallback') return 'fallback';
    if (this.ultimaConsulta.ate > Date.now()) return this.ultimaConsulta.estado;
    const url = process.env.OLLAMA_URL ?? 'http://localhost:11434';
    const ok = await fetch(`${url}/api/tags`, {
      signal: AbortSignal.timeout(3000),
    }).then(
      (r) => r.ok,
      () => false,
    );
    this.ultimaConsulta = {
      ate: Date.now() + 30_000,
      estado: ok ? 'ollama' : 'fallback',
    };
    return this.ultimaConsulta.estado;
  }

  /**
   * Boletim público a partir das estatísticas. O modelo local só escreve; se citar
   * um número que não está nas estatísticas, o texto é descartado e vale a regra.
   * Modelo: OLLAMA_MODELO_BOLETIM (um Qwen3 pequeno basta) ou o mesmo do resumo. Nunca lança.
   */
  async escreverBoletim(i: Insights): Promise<Boletim> {
    const modelo = modeloDoBoletim();
    if (this.modo() === 'ollama' && i.visitas) {
      try {
        const { texto } = await this.chamarOllama(
          mensagensBoletim(i),
          boletimSchema,
          modelo,
        );
        if (textoConfere(texto, i))
          return { texto: texto.trim(), origem: 'ia', modelo };
        this.logger.warn(
          'Boletim da IA citou número ou lugar fora dos fatos: regra',
        );
      } catch (erro) {
        this.logger.warn(`Boletim pela IA falhou: ${String(erro)}`);
      }
    }
    return { texto: boletimPorRegra(i), origem: 'regra', modelo: null };
  }

  private async chamarOllama<T>(
    messages: { role: string; content: string }[],
    schema: z.ZodType<T>,
    modelo = process.env.OLLAMA_MODEL ?? 'qwen3:4b',
  ): Promise<T> {
    const url = process.env.OLLAMA_URL ?? 'http://localhost:11434';
    const pedir = () =>
      fetch(`${url}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Primeira chamada com o prompt inteiro é lenta (o Ollama ainda não tem o cache do prompt)
        signal: AbortSignal.timeout(
          Number(process.env.OLLAMA_TIMEOUT_MS) || 45_000,
        ),
        body: JSON.stringify({
          model: modelo,
          stream: false,
          think: false,
          format: z.toJSONSchema(schema),
          // num_predict limita a resposta: sem ele, uma geração sem fim prende a fila do Ollama
          options: { temperature: 0, num_predict: 300 },
          messages,
        }),
      });
    // Conexão que cai antes da resposta (túnel do Colab, IPv6 quebrado) tenta de novo uma vez.
    // Tempo limite estourado não repete, para não dobrar a espera.
    const resposta = await pedir().catch((erro: unknown) => {
      if (erro instanceof TypeError) return pedir();
      throw erro;
    });
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    const corpo = (await resposta.json()) as { message?: { content?: string } };
    return schema.parse(JSON.parse(corpo.message?.content ?? ''));
  }
}
