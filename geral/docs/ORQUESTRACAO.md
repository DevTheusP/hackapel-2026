# Orquestração das 5 máquinas e das IAs

## Princípio
Humanos orquestram, IAs executam. Não existe um "agente chefe". O que mantém 5 PCs com 5 ferramentas diferentes alinhados é:
1. **Um repo único** com `AGENTS.md` (regras) que todas as ferramentas leem.
2. **Sem papéis fixos**: cada um pega o que fizer sentido, anuncia em `geral/docs/status.md` e evita editar o mesmo arquivo ao mesmo tempo que outro.
3. **Contrato primeiro** (`geral/docs/contract.md`): rotas, formato de dado e fluxo da demo combinados antes de codar.
4. **Grupo de WhatsApp** para avisos curtos e `geral/docs/status.md` para estado.

Este repo é o template. As regras valem para qualquer ferramenta: `CLAUDE.md` e `GEMINI.md` apontam para o `AGENTS.md`, e o Codex lê o `AGENTS.md` direto. O [guia de skills](skills-how-touse.md) inclui a configuração local do Codex. Quem usa ChatGPT no navegador (ou outra ferramenta) cola o `geral/docs/prompt-inicial.md` e o conteúdo do `AGENTS.md` no começo da conversa.

## Como dividir o trabalho
Sem papéis fixos: o time se ajusta no desenvolvimento. Áreas de foco que costumam aparecer (cada pessoa escolhe na hora): estratégia/pitch e modelo de negócio, UX/wireframe/UI, backend e dados, recurso de IA, integração e checklist de entregas. Estado em `geral/docs/status.md`.

## Material de apoio
- Contexto de Pelotas, padrões de solução e APIs grátis: `geral/docs/contexto-pelotas.md`
- Rubricas por critério e roteiro de pitch: `geral/docs/pitch/criterios.md`

## Uso das IAs (por ferramenta)
- **Ao retomar:** siga a seção de início do `AGENTS.md`. Para ferramentas sem leitura automática, use `geral/docs/prompt-inicial.md`.
- **Claude Code / Codex / Gemini CLI:** servem para código e arquivos. Se duas ferramentas na mesma máquina, use `git worktree`.
- **Chat comum (Claude, ChatGPT, Gemini):** ideal para estratégia, roteiro, perguntas da banca, SWOT, personas).
- Cada um acrescenta uma linha em `geral/docs/ia-utilizada.md` (entrega obrigatória). No **Codex**, quem roda `add`/`commit`/`worktree` é o humano por decisão da equipe. Chat comum não lê o repo: o humano cola o conteúdo e commita.
- A IA **não** substitui "pedir ajuda a alguém de fora": é permitido usar IA, proibido acionar gente externa (professor, amigo, o ganhador).

## IA da solução vs IA do desenvolvimento
- **Desenvolvimento:** use qualquer ferramenta.
- **Dentro do produto (requisito "IA agregada"):** o edital exige software livre e execução sem componente proprietário. Plano seguro: modelo open-weight (Ollama, scikit-learn, embeddings `bge-m3`) **com fallback**.

## Riscos e respostas
| Risco | Resposta |
|---|---|
| Demo quebra no palco | Vídeo gravado do fluxo (plano B em `pitch/criterios.md`) |
| Rede cai | Dependências e modelos baixados antes |
| Conflito de git | Anunciar em `geral/docs/status.md`, não editar o mesmo arquivo junto, contrato em `geral/docs/` |
| Chave/token vaza quando o repo for aberto | `.gitignore` forte, regra de segredos no `AGENTS.md`, `.env.example` |
| IA roda git destrutivo | Regras no `AGENTS.md`: só `git add <arquivos que você mexeu>`, humano faz push |
| Pitch estoura 5 min | Ensaio cronometrado (mín. 3x), cortar slides |
