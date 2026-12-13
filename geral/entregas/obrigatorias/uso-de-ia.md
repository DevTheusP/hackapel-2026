# Utilização de IA

## 1. IA dentro da solução
A IA lê o relato do voluntário e sugere situação, pessoas no local, necessidades, urgência e um resumo curto. **Ela não abre chamado, não define prioridade e não conclui ocorrência.** Isso é sempre da Defesa Civil, que vê o relato original ao lado da sugestão.

- **Modelo:** Qwen3 (Apache-2.0), executado com Ollama (MIT), sem serviço pago.
- **Se a IA falhar:** uma regra de palavras-chave assume.
- **Transcrição do áudio:** prevista com Whisper (RF11), ainda não integrada ao código.

### Resultado medido
Teste com 148 relatos simulados, modelo `qwen3:8b` com GPU:

| O que foi medido | IA | Regra de palavras-chave |
|---|---|---|
| Situação da casa | 93,2% | 30,4% |
| Pessoas no local | 85,1% | 35,8% |
| Necessidades | 91,2% | 53,4% |
| Urgência | 98,6% | 93,2% |
| Relato inteiro certo | 75,0% | 10,1% |
| Urgências detectadas | 14 de 15 | 5 de 15 |

**Limites do teste:** os relatos foram escritos e rotulados por IA, e não por voluntários reais. O modelo menor (`qwen3:4b`), que roda sem GPU, ainda não foi medido. Método completo: `geral/docs/avaliacao-ia.md`.

## 2. IA usada no desenvolvimento
| Ferramenta | Para que a equipe usou |
|---|---|
| Claude Code (Claude Opus 5.5) | Análise dos dados do kit (só números agregados foram para a IA), pesquisa, discussão da ideia, contrato da API, esqueleto das três apps, testes, prompt e avaliação da IA, documentação, wireframe, telas e mockup |
| OpenAI Codex (GPT-6) | Análise do repositório, configuração das ferramentas da equipe e documentação do fluxo de trabalho |

Registro por pessoa: `geral/docs/ia-utilizada.md`.
