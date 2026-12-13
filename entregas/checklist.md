# Entregas (edital item 7.2)
Forma e prazo (avisados no evento): **6 entregas na plataforma da área da equipe, todas até dom 13/12 às 15h30**, abertas desde sáb 10h. São elas: objetivo geral e específicos (texto), apresentação do pitch (arquivo), links dos repositórios Git (texto), código-fonte (.zip único, uma pasta por app), wireframe (arquivo) e UX/Design (arquivo). Detalhes e horários em `geral/cronograma.md`.

As marcações de materiais indicam arquivos preparados no repositório. A equipe ainda precisa fazer o envio na plataforma.

## Obrigatórias
- [x] Objetivo geral (`geral/docs/projeto.md`)
- [x] Objetivos específicos (`geral/docs/projeto.md`)
- [x] Requisitos funcionais com IA agregada (`geral/docs/projeto.md`)
- [x] Utilização de IA no desenvolvimento (`geral/docs/ia-utilizada.md`)
- [x] Wireframe de baixa fidelidade (`entregas/obrigatorias/5-wireframe.pdf`; Figma em `entregas/wireframe/`)
- [x] UX/Design dos protótipos ([Web](obrigatorias/6-FarolPel-Web.fig) e [App](obrigatorias/6-FarolPel-App.fig), reunidos localmente em `6-ux-design-figma.zip`)
- [ ] Software livre: código aberto, licença MIT, roda sem nada pago
- [x] Apresentação de apoio ao pitch (`obrigatorias/2-pitch-final.pdf`, ou `obrigatorias/2-pitch-final.pptx` com o vídeo embutido)

## Opcionais
- [x] Matriz SWOT
- [x] Personas
- [x] Mockup
- [x] Fluxograma

## Pitch
- [x] Demo local com telas React Native Web, cliente do app, rede simulada e regras locais
- [ ] Ensaiado em até 5 min
- [ ] Chegar 20 min antes

## Burocracia
- [ ] Termo de Cessão assinado pelos 5 (sem isso = desclassifica)
- [ ] Representante leva CPF, RG e endereço para o Termo
- [ ] Documento com foto de todos
- [ ] PIX: chave = CPF de cada um

## Antes de liberar o repo
- [x] Licenças declaradas nos três lockfiles conferidas com o inventário de software livre. Para busboy e streamsearch, conferidos também os arquivos LICENSE. Modelos conforme o inventário do projeto.
- [ ] `gitleaks git .` sem achados

Na revisão do histórico em 13/12, o Gitleaks 8.30.1 apontou três exemplos. Dois mostram o token fictício do seed no README da API e no script de webhook. O terceiro é o nome de uma chave do armazenamento local do protótipo em Demo.html. Nenhum desses valores dá acesso a um serviço real. A varredura sem filtros ainda sinaliza os três.
