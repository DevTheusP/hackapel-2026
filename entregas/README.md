# Entregas do HACKAPEL 2026

**Prazo: dom 13/12 às 15h30.** Enviar na área da equipe.

## O que vai em cada campo da plataforma
| Campo | Arquivo | Situação |
|---|---|---|
| Nome da solução | | **Equipe decidir.** Os arquivos usam "Plataforma NUPDEC" |
| 1. Objetivos | `obrigatorias/1-objetivos.txt` | Pronto para colar |
| 2. Apresentação do pitch | `obrigatorias/2-pitch.pptx` | Seis slides com notas de fala e nome provisório. [Roteiro de até cinco minutos](../geral/docs/pitch/roteiro.md). |
| 3. Links dos repositórios | `obrigatorias/3-links-repositorios.txt` | Pronto. **O repo é privado: a banca precisa de acesso** |
| 4. Código-fonte | `obrigatorias/4-codigo-fonte.zip` | **Gerar de novo depois do code freeze** (o zip não vai para o git) |
| 5. Wireframe | `obrigatorias/5-wireframe.pdf` | Pronto, com o fluxograma na página 2 |
| 6. UX/Design | `obrigatorias/6-ux-design.pdf` | Pronto, com as personas no começo |

## Exigidos pelo edital, sem campo na plataforma
Citar no pitch. Os três também vão dentro do zip, em `entrega/`.
- `obrigatorias/requisitos-funcionais.md`
- `obrigatorias/uso-de-ia.md`
- `obrigatorias/software-livre.md`

## Opcionais
| Item | Arquivo |
|---|---|
| Matriz SWOT | `opcionais/matriz-swot-farolpel.pdf` e `.png` |
| Personas | `opcionais/personas.pdf` |
| Fluxograma | `opcionais/fluxograma.pdf` e `.png` |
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
node entregas/fonte/gerar.mjs        # PDFs, PNGs e mockup
bash entregas/fonte/gerar-zip.sh     # código-fonte, a partir do último commit
```
Para gerar apenas o mockup, rode `node entregas/fonte/gerar-mockup.mjs`. O HTML inclui a marca, a ilustração e os arquivos `mockup.css` e `mockup.js`. Abra `opcionais/mockup.html` e siga os botões ou selecione uma etapa do roteiro. O exemplo começa com “Não resolvido”.

O ZIP inclui o código e os três documentos de `entrega/` da mesma revisão do Git. Alterações sem commit ficam de fora. Para testar o vídeo com a API local da demo, abra a pasta `codigo-fonte/` extraída e rode `node geral/scripts/enviar-relato.mjs --listar`. Escolha um ID da lista e use `node geral/scripts/enviar-relato.mjs video.mp4 7`, trocando 7 pelo ID escolhido.
