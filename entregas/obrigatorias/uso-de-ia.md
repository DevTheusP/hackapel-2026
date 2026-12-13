# Utilização de IA

## 1. IA dentro da solução
A IA roda **exclusivamente na API** (`api/src/ia/`), em segundo plano após o envio do vídeo do voluntário (etapas 1 e 2) e na página pública (etapa 3):

1. **Transcrição local da fala do vídeo (RF11):** o `ffmpeg` extrai a faixa de áudio do vídeo MP4 e o **Whisper `small`** (`@huggingface/transformers`, MIT) transcreve localmente em CPU, sem enviar nada para fora. A imagem do vídeo não passa por IA. Se a transcrição falhar, a Defesa Civil assiste ao vídeo diretamente no painel.
2. **Organização do relato (RF12):** o **Qwen3** (Apache-2.0), executado via **Ollama** (MIT), lê a transcrição e o texto opcional do voluntário e devolve um JSON validado por Zod com `situacao`, `pessoas_no_local`, `necessidades`, `urgencia_mencionada` e `resumo`. A urgência é marcada pela IA **ou** por palavras-chave de risco (para não perder casos graves). Se o Ollama estiver fora do ar ou estourar o tempo limite, uma regra por palavras-chave (`fallback`) assume automaticamente.
3. **Boletim público depois dos eventos (RF17):** na página de transparência, um Qwen3 pequeno (Apache-2.0, via Ollama, local) escreve 3 ou 4 frases para a população a partir das estatísticas dos atendimentos (resultado das visitas, zonas, o que mais faltou nas casas, tempo até a visita). Quem calcula os números é o código; o sistema confere cada número do texto e, se algum não existir nas estatísticas, publica um texto automático no lugar. A página é renderizada no servidor (SSR) já com o boletim.

**Limite humano claro:** a busca ativa é uma regra geográfica (raio ou polígono), não é IA. A IA **não abre chamado, não prioriza e não decide**: quem diz se a visita foi resolvida, não resolvida (encaminhada à Defesa Civil) ou inconclusiva é o voluntário que foi até a casa. A IA serve para a Defesa Civil ler, em segundos, o que o vídeo diz (situação, necessidades e urgência), com o vídeo e a transcrição originais ao lado.

### Resultados medidos
- **Resumo do relato da visita (teste cego com 150 falas de visita simuladas, `qwen3:8b` no Colab, mediana 2,8 s por visita):**

| O que foi medido | IA (`qwen3:8b`) | Regra de palavras-chave (fallback) | McNemar p |
|---|---|---|---|
| Situação da pessoa | **79,2%** [72,0–84,9] | 46,3% [38,5–54,3] | < 0,001 |
| Pessoas no local | **89,9%** [84,1–93,8] | 65,8% [57,8–72,9] | < 0,001 |
| Necessidades (conjunto exato) | **85,1%** [78,5–90,0] | 60,1% [52,1–67,7] | < 0,001 |
| Urgência | 90,0% [84,2–93,8] | 92,0% [86,5–95,4] | 0,549 |
| **Relato inteiro certo** | **60,3%** [52,2–67,9] | 19,2% [13,6–26,3] | — |
| Urgências marcadas | **19 de 19** (15 falsos alarmes)* | 15 de 19 | — |

*\*A urgência é IA **ou** palavra-chave de risco: erra de propósito para o lado do alarme. Os falsos alarmes são, em geral, falas como "achei que ela tava passando mal, mas era susto".*

- **Transcrição local (Whisper `small`):** vídeo de 21 s com fala em português transcrito localmente na API (`origem_transcricao: whisper`) em ~8 s em CPU.

**Limites do teste:** as 150 falas foram escritas e rotuladas por IA (não por voluntários reais; os dois rotuladores concordaram quase sempre, kappa ≥ 0,98), o modelo menor (`qwen3:4b`, sem GPU) e a acurácia formal do Whisper em amostra rotulada ainda não foram medidos. Método completo e resultados brutos em `geral/docs/avaliacao-ia.md`. A sugestão de decisão do chamado, que existia até 13/12 ~08h, foi retirada do produto: quem decide é o voluntário.

## 2. IA usada no desenvolvimento
| Ferramenta | Para que a equipe usou |
|---|---|
| Claude Code (Claude Opus 5.5) | Análise dos dados do kit (só números agregados foram para a IA), pesquisa, definição da arquitetura e contrato da API, implementação das três apps (`api/`, `dashboard/`, `mobile/`), testes, prompt e avaliação estatística da IA, transcrição Whisper, sugestão de decisão, documentação e entregas |
| OpenAI Codex (GPT-6) | Análise do repositório, configuração de skills, protótipos no Figma e em HTML/OpenPencil, guia mobile, seed da demo, script de webhook e ajustes no app |
| Antigravity | Implementação da sugestão da IA, botões de decisão e histórico no painel (`ChamadoDetalhe.tsx`), fila de trabalho em abas (`Chamados.tsx`), busca ativa com confirmação em 1 clique (`BuscaAtiva.tsx`), aprovação rápida de voluntários e menu (`Voluntarios.tsx`, `App.tsx`), redesenho da fila e conta no app (`Fila.tsx`, `Conta.tsx`), testes Vitest/Jest e atualização dos documentos de entrega |

Registro detalhado por integrante: `geral/docs/ia-utilizada.md`.
