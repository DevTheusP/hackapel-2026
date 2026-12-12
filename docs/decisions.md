# Decisões (1 linha cada: hora, decisão, quem)
| 12/12 ~08:50 | Skills de IA da equipe em `.claude/skills/` (51 skills MIT/Apache, resumo no README da pasta) | godinhojoao |
| 12/12 ~09:39 | Manter as skills em `.claude/skills/` e usar vínculo local em `.agents/skills` para o Codex, com guia comum em `docs/skills-how-touse.md` | filipe |
| 12/12 ~17:55 | Ideia escolhida: **Rede Vital** (proteção de vulneráveis dependentes de energia/cuidado em vendaval, granizo, falta de luz e cheia). Substitui o foco em logística (ideias 3 e 4) | DevTheusP |
| 12/12 ~17:55 | IA só no servidor (Qwen3 4B via Ollama): extrai Ficha Vital e status de texto livre/SMS e escreve aviso personalizado. Ordem da fila é score por regra auditável; LLM só justifica. Celular é offline e sem IA | DevTheusP |
| 12/12 ~19:00 | Rede Vital refocada: busca ativa de vulneráveis (idosos, PcD, acamados, baixa renda) que não pedem ajuda; plano por área (antes) e fila de recuperação com coleta offline (depois). Saem aviso personalizado, botão de crise/SMS e foco em oxigênio. IA: texto livre → ficha | DevTheusP |
| 12/12 ~19:30 | Stack da Rede Vital: FastAPI + SQLite, React/Vite PWA (painel `/painel` e campo `/campo` na mesma web), Leaflet/OSM, Dexie para a fila offline, Ollama + Qwen3 4B com fallback por palavras-chave. Contrato em `docs/contract.md` | DevTheusP |
| 12/12 ~20:00 | Trabalho dividido em 5 trilhas com donos de pasta (`docs/divisao.md`); painel e campo viram apps separados (`apps/painel` :5173, `apps/campo` :5174) | DevTheusP |
| 12/12 ~20:45 | Censo 2022 por setor entra na Rede Vital: seed sorteia idade e renda pela proporção real do setor, e o resumo do cenário mostra "estimados pelo Censo × cadastrados" (RF15, campo `estimativa_censo`) | DevTheusP |
