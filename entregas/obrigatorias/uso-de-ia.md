# Utilização de IA

## 1. IA dentro da solução
A IA roda **exclusivamente na API** (`api/src/ia/`), em segundo plano após o envio do vídeo do voluntário, em três etapas:

1. **Transcrição local da fala do vídeo (RF11):** o `ffmpeg` extrai a faixa de áudio do vídeo MP4 e o **Whisper `small`** (`@huggingface/transformers`, MIT) transcreve localmente em CPU, sem enviar nada para fora. A imagem do vídeo não passa por IA. Se a transcrição falhar, a Defesa Civil assiste ao vídeo diretamente no painel.
2. **Organização do relato (RF12):** o **Qwen3** (Apache-2.0), executado via **Ollama** (MIT), lê a transcrição e o texto opcional do voluntário e devolve um JSON validado por Zod com `situacao`, `pessoas_no_local`, `necessidades`, `urgencia_mencionada` e `resumo`. A urgência é marcada pela IA **ou** por palavras-chave de risco (para não perder casos graves). Se o Ollama estiver fora do ar ou estourar o tempo limite, uma regra por palavras-chave (`fallback`) assume automaticamente.
3. **Sugestão de decisão do chamado (RF13):** após o resumo, uma segunda chamada ao Qwen3 (também com fallback por regra) analisa a memória do chamado (comentários e resumos anteriores) e as últimas 5 correções da Defesa Civil (few-shot) para sugerir `concluido_sucesso`, `concluido_inconclusivo` ou `manter_em_andamento`, com justificativa. Cada par sugestão × decisão humana é registrado para acompanhar a taxa de concordância (`GET /api/ia/concordancia`).

**Limite humano claro:** a busca ativa é uma regra geográfica (raio ou polígono), não é IA. A IA **não abre chamado, não prioriza e não conclui**: o painel exibe "A IA sugere" ao lado do vídeo e da transcrição originais, e a Defesa Civil sempre confirma ou altera a decisão.

### Resultados medidos
- **Relato da visita: resumo + decisão sugerida (teste cego com 150 falas de visita simuladas, `qwen3:8b` no Colab, mediana 2,8 s por visita):**

| O que foi medido | IA (`qwen3:8b`) | Regra de palavras-chave (fallback) | McNemar p |
|---|---|---|---|
| **Decisão sugerida do chamado** | **88,0%** [81,8–92,3] | 57,3% [49,3–65,0] | < 0,001 |
| Situação da pessoa | **79,2%** [72,0–84,9] | 46,3% [38,5–54,3] | < 0,001 |
| Pessoas no local | **89,9%** [84,1–93,8] | 65,8% [57,8–72,9] | < 0,001 |
| Necessidades (conjunto exato) | **85,1%** [78,5–90,0] | 60,1% [52,1–67,7] | < 0,001 |
| Urgência | 90,0% [84,2–93,8] | 92,0% [86,5–95,4] | 0,549 |
| **Relato inteiro certo** | **60,3%** [52,2–67,9] | 19,2% [13,6–26,3] | — |
| Urgências mantidas abertas | **19 de 19** (15 falsos alarmes)* | 15 de 19 | — |

*\*A urgência é IA **ou** palavra-chave de risco: erra de propósito para o lado do alarme. Os falsos alarmes são, em geral, falas como "achei que ela tava passando mal, mas era susto". Erro perigoso (devia ficar aberto e a IA sugeriu concluir): 1 em 69.*

- **Transcrição local (Whisper `small`):** vídeo de 21 s com fala em português transcrito localmente na API (`origem_transcricao: whisper`) em ~8 s em CPU.
- **Sugestão de decisão na demo (`qwen3:8b` via Colab):** além do teste acima, validada ponta a ponta nos cenários da demo (urgência → manter ativo, remoção/hospital → concluído com sucesso, melhora após histórico ruim → concluído com sucesso), todos com `origem: ia` em ~4 s.

**Limites do teste:** as 150 falas foram escritas e rotuladas por IA (não por voluntários reais; os dois rotuladores concordaram quase sempre, kappa ≥ 0,98), o modelo menor (`qwen3:4b`, sem GPU) e a acurácia formal do Whisper em amostra rotulada ainda não foram medidos. Método completo e resultados brutos em `geral/docs/avaliacao-ia.md`.

## 2. IA usada no desenvolvimento
| Ferramenta | Para que a equipe usou |
|---|---|
| Claude Code (Claude Opus 5.5) | Análise dos dados do kit (só números agregados foram para a IA), pesquisa, definição da arquitetura e contrato da API, implementação das três apps (`api/`, `dashboard/`, `mobile/`), testes, prompt e avaliação estatística da IA, transcrição Whisper, sugestão de decisão, documentação e entregas |
| OpenAI Codex (GPT-6) | Análise do repositório, configuração de skills, protótipos no Figma e em HTML/OpenPencil, guia mobile, seed da demo, script de webhook e ajustes no app |
| Antigravity | Implementação da sugestão da IA, botões de decisão e histórico no painel (`ChamadoDetalhe.tsx`), fila de trabalho em abas (`Chamados.tsx`), busca ativa com confirmação em 1 clique (`BuscaAtiva.tsx`), aprovação rápida de voluntários e menu (`Voluntarios.tsx`, `App.tsx`), redesenho da fila e conta no app (`Fila.tsx`, `Conta.tsx`), testes Vitest/Jest e atualização dos documentos de entrega |

Registro detalhado por integrante: `geral/docs/ia-utilizada.md`.
