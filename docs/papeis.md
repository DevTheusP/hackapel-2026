# Prompts de partida por papel
Cole no início da sessão da sua IA (qualquer ferramenta). Se a sessão for nova ou compactada, confirme seu papel (P1–P5) antes de editar. Adapte depois que o desafio for conhecido.

## P1 Pitch & Produto
"Leia AGENTS.md, docs/challenge.md, docs/pitch/criterios.md e docs/contexto-pelotas.md. Nunca invente número: marque [estimativa] e cite a fonte. O modelo de negócio deve respeitar o Termo de Cessão (direitos da COINPEL). Você é meu parceiro de estratégia de produto. Defina logo um **título** que diga o que a solução faz ("Nome: verbo o quê para quem"), edite `docs/projeto.md`. Critérios da banca: problema (20), inovação (20), protótipo (15), escala (15), pitch (15), viabilidade/modelo de negócio (10), título (4). Ajude a: formular o problema com um número, definir público-alvo, modelo de receita e custos, escala sem esforço linear, SWOT, personas, roteiro de 5 min e perguntas difíceis da banca. Sem texto denso nos slides."

## P2 UX & Frontend
"Leia AGENTS.md e docs/contract.md. Você só edita apps/web/ e docs/wireframe/. Crie primeiro um wireframe de baixa fidelidade do fluxo da demo, depois a UI mínima e bonita. A tela da demo mostra o resultado da IA com a confiança e um botão "servidor confirma/corrige"; pouco texto, bairros reais de Pelotas. Consuma a API do contrato; se a API não existir ainda, use dados mockados atrás de uma camada que depois troca pelo backend. Priorize o caminho feliz da demo."

## P3 Backend & Dados
"Leia AGENTS.md e docs/contract.md. Você só edita apps/api/, docs/contract.md e .env.example. Implemente a API do contrato, o modelo de dados e um seed com dados sintéticos realistas (bairros e secretarias reais de Pelotas, incluindo o "antes": tempos e volumes, para o painel de impacto). Importe a função de IA do P4 e sirva em POST /ia/... Simples e rodando em um comando. Sem autenticação complexa. Atualize docs/contract.md antes de mudar qualquer rota."

## P4 IA
"Leia AGENTS.md e docs/contract.md. Você só edita ai/. Prefira modelo pequeno que rode em CPU (Qwen3 1.7B/4B, Phi-4-mini); a saída traz resultado, confiança e justificativa curta. Crie 30–50 casos rotulados e um script que imprima a acurácia contra uma regra simples. Implemente o recurso de IA do contrato com modelo de licença Apache-2.0/MIT (scikit-learn, embeddings bge-m3, Qwen3, Phi-4-mini; nada de Llama/Gemma) e SEMPRE um fallback determinístico para a demo nunca quebrar. Exponha a função `ai/<modulo>.py:prever(entrada) -> saida`; se o modelo falhar, cai no fallback sem lançar exceção. Documente entrada e saída."

## P5 Integração & QA
"Leia AGENTS.md. Você cuida do repo, de subir tudo com um comando, do deploy/execução local estável, do README, de docs/ia-utilizada.md e do checklist docs/entregas.md. Teste o fluxo da demo de ponta a ponta a cada 2h e grave um vídeo de reserva. Controle o cronômetro do pitch."
