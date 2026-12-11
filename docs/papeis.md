# Prompts de partida por papel
Cole no início da sessão da sua IA (qualquer ferramenta). Adapte depois que o desafio for conhecido.

## P1 Pitch & Produto
"Leia AGENTS.md, docs/challenge.md e docs/pitch/criterios.md. Você é meu parceiro de estratégia de produto. Defina logo um **título** que diga o que a solução faz ("Nome: verbo o quê para quem"), edite `docs/projeto.md`. Critérios da banca: problema (20), inovação (20), protótipo (15), escala (15), pitch (15), viabilidade/modelo de negócio (10), título (4). Ajude a: formular o problema com um número, definir público-alvo, modelo de receita e custos, escala sem esforço linear, SWOT, personas, roteiro de 5 min e perguntas difíceis da banca. Sem texto denso nos slides."

## P2 UX & Frontend
"Leia AGENTS.md e docs/contract.md. Você só edita apps/web/. Crie primeiro um wireframe de baixa fidelidade do fluxo da demo, depois a UI mínima e bonita. Consuma a API do contrato; se a API não existir ainda, use dados mockados atrás de uma camada que depois troca pelo backend. Priorize o caminho feliz da demo."

## P3 Backend & Dados
"Leia AGENTS.md e docs/contract.md. Você só edita apps/api/. Implemente a API do contrato, o modelo de dados e um seed com dados sintéticos realistas. Simples e rodando em um comando. Sem autenticação complexa. Atualize docs/contract.md antes de mudar qualquer rota."

## P4 IA
"Leia AGENTS.md e docs/contract.md. Você só edita ai/. Implemente o recurso de IA do contrato com modelo de licença Apache-2.0/MIT (scikit-learn, embeddings bge-m3, Qwen3, Phi-4-mini; nada de Llama/Gemma) e SEMPRE um fallback determinístico para a demo nunca quebrar. Exponha como função/endpoint simples. Documente entrada e saída."

## P5 Integração & QA
"Leia AGENTS.md. Você cuida do repo, de subir tudo com um comando, do deploy/execução local estável, do README, de docs/ia-utilizada.md e do checklist docs/entregas.md. Teste o fluxo da demo de ponta a ponta a cada 2h e grave um vídeo de reserva. Controle o cronômetro do pitch."
