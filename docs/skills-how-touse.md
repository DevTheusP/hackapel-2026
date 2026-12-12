# Skills manuais: quando usar

Quase todas as skills rodam sozinhas (o Claude escolhe pela descrição). Estas 4 só rodam se você digitar o comando:

| Skill | Quando | Quando não |
|---|---|---|
| `/grill-me` | Sáb de manhã, antes de codar: a ideia é atacada como a banca faria (problema, inovação, escala, dinheiro). | Depois da ideia travada. |
| `/brainstorming` | Ideia escolhida: gera opções, você escolhe, sai um design curto e depois `writing-plans`. 1 ou 2 vezes no total. | Tarefa pequena: peça direto. |
| `/test-driven-development` | Só na lógica que derruba a demo se quebrar (regra de triagem da IA, fallback regex → LLM). | Todo o resto: é rígida e come as 36h. |
| `/handoff` | Sessão longa ou passar tarefa para a IA de outra pessoa. Ex.: `/handoff próxima sessão liga o front no /api/triage`. | |

Ordem: `/grill-me` → `/brainstorming` → construir (skills automáticas) → TDD só na lógica crítica → `/handoff` ao trocar de sessão ou pessoa.

Para forçar uma skill automática: `/nome-da-skill` ou "use a skill X" no prompt.

Atenção: `/grill-me` está quebrada (aponta para a skill `grilling`, que não existe no repo).
