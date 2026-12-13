import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { z } from 'zod';
import {
  contradizResumo,
  decidirPorRegra,
  mensagensDecisao,
  sugestaoSchema,
  type Correcao,
  type Sugestao,
} from './decisao.js';
import { mensagens } from './prompt.js';
import {
  indicaAusencia,
  resumirPorRegra,
  resumoSchema,
  type Resumo,
} from './resumo.js';

export type OrigemResumo = 'ia' | 'fallback';

/**
 * A IA organiza o relato e sugere a decisão do chamado; quem decide é a Defesa Civil.
 * Nunca prioriza a fila.
 * AI_MODE=ollama tenta o modelo local (Qwen3 via Ollama) e cai no fallback;
 * AI_MODE=fallback (padrão) usa só as regras.
 */
@Injectable()
export class IaService implements OnApplicationBootstrap {
  private readonly logger = new Logger(IaService.name);

  /** Aquece o modelo ao subir (a 1ª resposta do Ollama é lenta). Não bloqueia a subida e nunca lança. */
  onApplicationBootstrap(): void {
    if (this.modo() !== 'ollama') return;
    // Os dois prompts (resumo e decisão), para o Ollama guardar o cache de cada um
    const texto = 'Aquecimento: tudo certo na casa.';
    this.resumirComOllama(texto)
      .then((resumo) =>
        this.chamarOllama(mensagensDecisao(texto, resumo), sugestaoSchema),
      )
      .then(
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

  async resumir(
    texto: string,
  ): Promise<{ resumo: Resumo; origem: OrigemResumo }> {
    if (this.modo() === 'ollama') {
      try {
        const resumo = await this.resumirComOllama(texto);
        // Rede de segurança: deixar passar uma urgência custa mais que um alarme falso,
        // então a palavra-chave de risco também marca urgência (geral/docs/avaliacao-ia.md).
        const regra = resumirPorRegra(texto);
        if (regra.urgencia_mencionada) resumo.urgencia_mencionada = true;
        // Ausência de informação não implica uma visita sem resposta.
        if (indicaAusencia(resumo) && regra.situacao !== 'nao_encontrado') {
          regra.urgencia_mencionada = resumo.urgencia_mencionada;
          regra.necessidades = [
            ...new Set([...regra.necessidades, ...resumo.necessidades]),
          ];
          if (regra.urgencia_mencionada || regra.necessidades.length)
            regra.situacao = 'precisa_ajuda';
          return { resumo: regra, origem: 'fallback' };
        }
        return { resumo, origem: 'ia' };
      } catch (erro) {
        this.logger.warn(`Ollama falhou, usando fallback: ${String(erro)}`);
      }
    }
    return { resumo: resumirPorRegra(texto), origem: 'fallback' };
  }

  /**
   * Sugere a decisão do chamado depois de um vídeo processado. As correções da Defesa Civil
   * (as mais recentes) entram no prompt como exemplo. Nunca lança.
   */
  async sugerirDecisao(
    texto: string,
    resumo: Resumo,
    correcoes: Correcao[] = [],
    historico: string[] = [],
  ): Promise<{ sugestao: Sugestao; origem: OrigemResumo }> {
    // Sem informação da visita atual, não preencha o motivo com o histórico.
    if (
      resumo.situacao === null &&
      resumo.pessoas_no_local === null &&
      !resumo.urgencia_mencionada &&
      !resumo.necessidades.length
    )
      return { sugestao: decidirPorRegra(resumo), origem: 'fallback' };

    if (this.modo() === 'ollama') {
      try {
        const sugestao = await this.chamarOllama(
          mensagensDecisao(texto, resumo, correcoes, historico),
          sugestaoSchema,
        );
        // Rede de segurança: a sugestão não pode contradizer o resumo (ver contradizResumo).
        // Quem decidiu foi a regra, então a origem é fallback (não infla o acerto da IA).
        if (
          contradizResumo(resumo, sugestao, resumirPorRegra(texto).necessidades)
        ) {
          this.logger.warn('Sugestão da IA contradiz o resumo: usando a regra');
          return { sugestao: decidirPorRegra(resumo), origem: 'fallback' };
        }
        return { sugestao, origem: 'ia' };
      } catch (erro) {
        this.logger.warn(
          `Ollama falhou na decisão, usando fallback: ${String(erro)}`,
        );
      }
    }
    return { sugestao: decidirPorRegra(resumo), origem: 'fallback' };
  }

  private resumirComOllama(texto: string): Promise<Resumo> {
    return this.chamarOllama(mensagens(texto), resumoSchema);
  }

  private async chamarOllama<T>(
    messages: { role: string; content: string }[],
    schema: z.ZodType<T>,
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
          model: process.env.OLLAMA_MODEL ?? 'qwen3:4b',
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
