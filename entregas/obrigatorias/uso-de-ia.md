# Utilização de IA

## 1. IA dentro da solução
A IA roda **exclusivamente na API** (`api/src/ia/`), em segundo plano após o envio do vídeo do voluntário, em três etapas:

1. **Transcrição local da fala do vídeo (RF11):** o `ffmpeg` extrai a faixa de áudio do vídeo MP4 e o **Whisper `small`** (`@huggingface/transformers`, MIT) transcreve localmente em CPU, sem enviar nada para fora. A imagem do vídeo não passa por IA. Se a transcrição falhar, a Defesa Civil assiste ao vídeo diretamente no painel.
2. **Organização do relato (RF12):** o **Qwen3** (Apache-2.0), executado via **Ollama** (MIT), lê a transcrição e o texto opcional do voluntário e devolve um JSON validado por Zod com `situacao`, `pessoas_no_local`, `necessidades`, `urgencia_mencionada` e `resumo`. A urgência é marcada pela IA **ou** por palavras-chave de risco (para não perder casos graves). Se o Ollama estiver fora do ar ou estourar o tempo limite, uma regra por palavras-chave (`fallback`) assume automaticamente.
3. **Sugestão de decisão do chamado (RF13):** após o resumo, uma segunda chamada ao Qwen3 (também com fallback por regra) analisa a memória do chamado (comentários e resumos anteriores) e as últimas 5 correções da Defesa Civil (few-shot) para sugerir `concluido_sucesso`, `concluido_inconclusivo` ou `manter_em_andamento`, com justificativa. Cada par sugestão × decisão humana é registrado para acompanhar a taxa de concordância (`GET /api/ia/concordancia`).

**Limite humano claro:** a busca ativa é uma regra geográfica (raio ou polígono), não é IA. A IA **não abre chamado, não prioriza e não conclui**: o painel exibe "A IA sugere" ao lado do vídeo e da transcrição originais, e a Defesa Civil sempre confirma ou altera a decisão.

### Resultados medidos
- **Organização do relato (teste cego com 148 relatos simulados, `qwen3:8b` em GPU L4, mediana 1,7 s por relato):**

| O que foi medido | IA (`qwen3:8b`) | Regra de palavras-chave (fallback) | McNemar p |
|---|---|---|---|
| Situação da casa | **93,2%** [88,0–96,3] | 32,4% [25,4–40,3] | < 0,001 |
| Pessoas no local | **85,1%** [78,5–90,0] | 35,8% [28,5–43,8] | < 0,001 |
| Necessidades (conjunto exato) | **91,9%** [86,4–95,3] | 53,4% [45,4–61,2] | < 0,001 |
| Urgência | **99,3%** [96,3–99,9] | 98,0% [94,2–99,3] | 0,625 |
| **Relato inteiro certo** | **75,7%** [68,2–81,9] | 10,1% [6,2–16,0] | < 0,001 |
| Urgências detectadas | **15 de 15** (1 alarme falso)* | 12 de 15 (regra anterior: 5/15) | — |

*\*Na 1ª rodada cega, só a IA detectou 14 de 15 urgências (93,3%); a lista de palavras-chave de risco foi ampliada após esse erro e combinada com a IA (IA ou palavra-chave).*

- **Transcrição local (Whisper `small`):** vídeo de 21 s com fala em português transcrito localmente na API (`origem_transcricao: whisper`) em ~8 s em CPU.
- **Sugestão de decisão (`qwen3:8b` via Colab):** validada ponta a ponta nos cenários da demo (urgência → manter ativo, remoção/hospital → concluído com sucesso, melhora após histórico ruim → concluído com sucesso), todos com `origem: ia` em ~4 s.

**Limites do teste:** os 148 relatos foram escritos e rotulados por IA (não por voluntários reais), o modelo menor (`qwen3:4b`, sem GPU) e a acurácia formal do Whisper em amostra rotulada ainda não foram medidos. Método completo e resultados brutos em `geral/docs/avaliacao-ia.md`.

## 2. IA usada no desenvolvimento
| Ferramenta | Para que a equipe usou |
|---|---|
| Claude Code (Claude Opus 5.5) | Análise dos dados do kit (só números agregados foram para a IA), pesquisa, definição da arquitetura e contrato da API, implementação das três apps (`api/`, `dashboard/`, `mobile/`), testes, prompt e avaliação estatística da IA, transcrição Whisper, sugestão de decisão, documentação e entregas |
| OpenAI Codex (GPT-6) | Análise do repositório, configuração de skills, protótipos no Figma e em HTML/OpenPencil, guia mobile, seed da demo, script de webhook e ajustes no app |
| Antigravity | Implementação da sugestão da IA, botões de decisão e histórico no detalhe do chamado no painel (`ChamadoDetalhe.tsx`), testes Vitest e atualização dos documentos de entrega |

Registro detalhado por integrante: `geral/docs/ia-utilizada.md`.
