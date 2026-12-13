# Utilização de IA

## 1. IA dentro da solução
A IA do FarolPel fica **só nos dados dos chamados finalizados**, no boletim público da página de transparência (RF17). Roda na API (`api/src/ia/`, `api/src/transparencia/`), localmente, sem nuvem paga.

**Boletim público depois dos eventos (RF17):**
1. O código calcula as estatísticas dos chamados das pessoas (resultado das visitas, zonas, o que mais faltou nas casas, tempo até a visita) e escreve os fatos em frases curtas.
2. Um **Qwen3** local e aberto (Apache-2.0, `qwen3:4b` por padrão, via **Ollama**, MIT) reescreve esses fatos em 3 ou 4 frases simples para a população. O LM Studio foi descartado por ser software fechado (edital 7.4).
3. O sistema confere cada número e cada nome de zona citados pela IA. Se algum não existir nos dados, publica o texto do próprio código. A página não espera a IA: o texto é gerado em segundo plano e a página é renderizada no servidor (SSR).

**O que não usa IA:** a busca ativa (regra geográfica), a prioridade, a decisão da visita (é do voluntário) e o relato. Em 13/12 ~08:20 a equipe tirou a IA do processamento do vídeo: saíram a transcrição (Whisper) e o resumo do relato (Qwen3); a Defesa Civil assiste ao vídeo, e a observação escrita passa só por uma regra de palavras-chave.

### Resultados medidos
- Testes automáticos da conferência: texto da IA com os números certos é aceito; texto que inventa número é descartado e vale o texto do código.
- Ponta a ponta com `qwen3:1.7b` local (13/12): o boletim saiu pela IA com os números certos, mas citou uma zona sem visitas. Por isso a conferência passou a checar também os nomes de zona e o padrão subiu para `qwen3:4b`.
- A taxa de boletins aceitos ainda não foi medida [confirmar]. A avaliação antiga do resumo do relato (150 falas, `geral/docs/avaliacao-ia.md`) fica só como histórico, porque essa IA saiu do produto.

## 2. IA usada no desenvolvimento
| Ferramenta | Para que a equipe usou |
|---|---|
| Claude Code (Claude Opus 5.5) | Análise dos dados do kit (só números agregados foram para a IA), pesquisa, definição da arquitetura e contrato da API, implementação das três apps (`api/`, `dashboard/`, `mobile/`), testes, prompt e avaliação estatística da IA, transcrição Whisper, sugestão de decisão, documentação e entregas |
| OpenAI Codex (GPT-6) | Análise do repositório, configuração de skills, protótipos no Figma e em HTML/OpenPencil, guia mobile, seed da demo, script de webhook e ajustes no app |
| Antigravity | Implementação da sugestão da IA, botões de decisão e histórico no painel (`ChamadoDetalhe.tsx`), fila de trabalho em abas (`Chamados.tsx`), busca ativa com confirmação em 1 clique (`BuscaAtiva.tsx`), aprovação rápida de voluntários e menu (`Voluntarios.tsx`, `App.tsx`), redesenho da fila e conta no app (`Fila.tsx`, `Conta.tsx`), testes Vitest/Jest e atualização dos documentos de entrega |

Registro detalhado por integrante: `geral/docs/ia-utilizada.md`.
