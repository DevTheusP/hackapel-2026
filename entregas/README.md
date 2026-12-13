# Entregas do HACKAPEL 2026

**Prazo: dom 13/12 às 15h30.** Enviar na área da equipe. **Lista do que enviar, revisada: [`enviar.md`](enviar.md).**

## O que vai em cada campo da plataforma
| Campo | Arquivo | Situação |
|---|---|---|
| Nome da solução | | FarolPel |
| 1. Objetivos | `obrigatorias/1-objetivos.txt` | Pronto para colar |
| 2. Apresentação do pitch | `obrigatorias/2-pitch-final.pdf` | 11 slides que seguem o [roteiro final](../geral/docs/pitch/roteiro-pitch.md). Fonte em `fonte/pitch-html/` |
| 3. Links dos repositórios | `obrigatorias/3-links-repositorios.txt` | Pronto. **O repo é privado: a banca precisa de acesso** |
| 4. Código-fonte | `obrigatorias/4-codigo-fonte.zip` | **Gerar de novo depois do code freeze** (o zip não vai para o git) |
| 5. Wireframe | `obrigatorias/5-wireframe.pdf` | Pronto, com as telas do app, do painel e da página pública |
| 6. UX/Design | [Web](obrigatorias/6-FarolPel-Web.fig) e [App](obrigatorias/6-FarolPel-App.fig) | Os dois arquivos estão reunidos em `obrigatorias/6-ux-design-figma.zip` para envio local. |

O Figma web tem 24 quadros. Comece por **Início** para ver o site ou por **Acesso da Defesa Civil** para entrar no painel. No app, os 22 quadros incluem a rota, o relato e a fila offline. Abra **Chamados** e selecione o primeiro morador para seguir a visita. **Relato sem sinal** inicia o percurso offline.

Cada quadro tem uma camada **Referência fiel**. Oculte-a para editar os textos na camada **Edição**. Os elementos gráficos de fundo são imagens. Os cliques demonstram estados fixos. A versão móvel usa React Native Web com recursos do aparelho simulados. Os arquivos foram relidos no OpenPencil. A importação no Figma oficial segue pendente.

O Git ignora o ZIP. Para recriá-lo na raiz do projeto com PowerShell, execute `Compress-Archive -Path entregas/obrigatorias/6-FarolPel-*.fig -DestinationPath entregas/obrigatorias/6-ux-design-figma.zip -Force`.

## Exigidos pelo edital, sem campo na plataforma
Citar no pitch. Os três também vão dentro do zip, em `entrega/`.
- `obrigatorias/requisitos-funcionais.md`
- `obrigatorias/uso-de-ia.md`
- `obrigatorias/software-livre.md`

## Opcionais
| Item | Arquivo |
|---|---|
| Matriz SWOT | `opcionais/matriz-swot-farolpel.pdf` e `.png` |
| Personas | `opcionais/personas-farolpel.pdf` |
| Fluxograma | `opcionais/fluxograma-farolpel.pdf` |
| Mockup navegável | `opcionais/mockup.html` (abre no navegador, sem internet; a IA é simulada) |

## Outros arquivos
- `checklist.md`: checklist de todas as entregas do edital (obrigatórias, opcionais, pitch e burocracia)
- `wireframe/NUPDEC-Pelotas.fig`: arquivo do wireframe no Figma

## Antes de enviar
- [ ] Confirmar o nome com a equipe. Se mudar, editar `fonte/config.mjs`, regenerar os materiais e atualizar o PowerPoint e os textos.
- [x] Coluna "Situação" de `requisitos-funcionais.md` atualizada com o que ficou pronto (revisar novamente após o code freeze)
- [x] Objetivos conferidos com o que a demo mostra (busca ativa, registro da visita e boletim público com IA)
- [ ] Zip gerado depois do último commit
- [ ] Acesso da banca ao repositório resolvido

## Gerar de novo
Rodar na raiz do repo. O primeiro precisa do Chrome ou Chromium.
```bash
node entregas/fonte/gerar.mjs        # wireframe, rascunho da SWOT e mockup
bash entregas/fonte/gerar-zip.sh     # código-fonte, a partir do último commit
```
Para gerar apenas o mockup, rode `node entregas/fonte/gerar-mockup.mjs`. O HTML inclui a marca, a ilustração e os arquivos `mockup.css` e `mockup.js`. Abra `opcionais/mockup.html` e siga os botões ou selecione uma etapa do roteiro. O exemplo começa com “Não resolvido”.

O ZIP inclui o código e os três documentos de `entrega/` da mesma revisão do Git. Alterações sem commit ficam de fora. Para testar o vídeo com a API local da demo, abra a pasta `codigo-fonte/` extraída e rode `node geral/scripts/enviar-relato.mjs --listar`. Escolha um ID da lista e use `node geral/scripts/enviar-relato.mjs video.mp4 7`, trocando 7 pelo ID escolhido.
