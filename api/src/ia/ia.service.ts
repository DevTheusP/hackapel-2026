import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { z } from 'zod';
import {
  boletimPorRegra,
  boletimSchema,
  mensagensBoletim,
  numerosConferem,
  type Boletim,
  type Insights,
} from '../transparencia/insights.js';
import { mensagens } from './prompt.js';
import {
  indicaAusencia,
  resumirPorRegra,
  resumoSchema,
  type Resumo,
} from './resumo.js';

export type OrigemResumo = 'ia' | 'fallback';

/**
 * A IA só organiza o relato (situação, necessidades, urgência e resumo) para a Defesa Civil ler.
 * Não decide o chamado (quem decide é o voluntário) e nunca prioriza a fila.
 * AI_MODE=ollama tenta o modelo local (Qwen3 via Ollama) e cai no fallback;
 * AI_MODE=fallback (padrão) usa só as regras.
 */
@Injectable()
export class IaService implements OnApplicationBootstrap {
  private readonly logger = new Logger(IaService.name);

  /** Aquece o modelo ao subir (a 1ª resposta do Ollama é lenta). Não bloqueia a subida e nunca lança. */
  onApplicationBootstrap(): void {
    if (this.modo() !== 'ollama') return;
    // O Ollama guarda o cache do prompt do resumo
    this.resumirComOllama('Aquecimento: tudo certo na casa.').then(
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
   * Boletim público a partir das estatísticas. O modelo local só escreve; se citar
   * um número que não está nas estatísticas, o texto é descartado e vale a regra.
   * Modelo: OLLAMA_MODELO_BOLETIM (um Qwen3 pequeno basta) ou o mesmo do resumo. Nunca lança.
   */
  async escreverBoletim(i: Insights): Promise<Boletim> {
    const modelo =
      process.env.OLLAMA_MODELO_BOLETIM ??
      process.env.OLLAMA_MODEL ??
      'qwen3:4b';
    if (this.modo() === 'ollama' && i.visitas) {
      try {
        const { texto } = await this.chamarOllama(
          mensagensBoletim(i),
          boletimSchema,
          modelo,
        );
        if (numerosConferem(texto, i))
          return { texto: texto.trim(), origem: 'ia', modelo };
        this.logger.warn('Boletim da IA citou número que não existe: regra');
      } catch (erro) {
        this.logger.warn(`Boletim pela IA falhou: ${String(erro)}`);
      }
    }
    return { texto: boletimPorRegra(i), origem: 'regra', modelo: null };
  }

  private resumirComOllama(texto: string): Promise<Resumo> {
    return this.chamarOllama(mensagens(texto), resumoSchema);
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
