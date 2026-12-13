import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { z } from 'zod';
import { resumirPorRegra, resumoSchema, type Resumo } from './resumo.js';

export type OrigemResumo = 'ia' | 'fallback';

const PROMPT = `Você organiza relatos de voluntários da Defesa Civil de Pelotas.
Responda só com o JSON pedido. Não invente: o que o relato não diz vira null.
situacao: ok | precisa_ajuda | removido | nao_encontrado | null.
necessidades: remocao, remedio, agua, alimento, energia, abrigo, atendimento_saude, outro.
resumo: uma frase curta em português.`;

/**
 * A IA só organiza o relato; nunca decide nem prioriza.
 * AI_MODE=ollama tenta o modelo local (Qwen3 via Ollama) e cai no fallback;
 * AI_MODE=fallback (padrão) usa só as regras.
 */
@Injectable()
export class IaService implements OnApplicationBootstrap {
  private readonly logger = new Logger(IaService.name);

  /** Aquece o modelo ao subir (a 1ª resposta do Ollama é lenta). Não bloqueia a subida e nunca lança. */
  onApplicationBootstrap(): void {
    if (this.modo() !== 'ollama') return;
    this.resumirComOllama('Aquecimento: tudo certo na casa.').then(
      () => this.logger.log('Ollama aquecido'),
      (erro: unknown) =>
        this.logger.warn(`Aquecimento do Ollama falhou: ${String(erro)}`),
    );
  }

  modo(): 'ollama' | 'fallback' {
    return process.env.AI_MODE === 'ollama' ? 'ollama' : 'fallback';
  }

  async resumir(
    texto: string,
  ): Promise<{ resumo: Resumo; origem: OrigemResumo }> {
    if (this.modo() === 'ollama') {
      try {
        return { resumo: await this.resumirComOllama(texto), origem: 'ia' };
      } catch (erro) {
        this.logger.warn(`Ollama falhou, usando fallback: ${String(erro)}`);
      }
    }
    return { resumo: resumirPorRegra(texto), origem: 'fallback' };
  }

  private async resumirComOllama(texto: string): Promise<Resumo> {
    const url = process.env.OLLAMA_URL ?? 'http://localhost:11434';
    const resposta = await fetch(`${url}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(20_000),
      body: JSON.stringify({
        model: process.env.OLLAMA_MODEL ?? 'qwen3:4b',
        stream: false,
        think: false,
        format: z.toJSONSchema(resumoSchema),
        // num_predict limita a resposta: sem ele, uma geração sem fim prende a fila do Ollama
        options: { temperature: 0, num_predict: 300 },
        messages: [
          { role: 'system', content: PROMPT },
          { role: 'user', content: texto },
        ],
      }),
    });
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    const corpo = (await resposta.json()) as { message?: { content?: string } };
    return resumoSchema.parse(JSON.parse(corpo.message?.content ?? ''));
  }
}
