# Roteiro do pitch: FarolPel (5 min)

**Versão final, 13/12.** Este é o único pitch da equipe. Slides: `entregas/fonte/pitch-html/pitch.html`, que gera `entregas/obrigatorias/2-pitch-final.pdf` (`node entregas/fonte/pitch-html/gerar-pdf.mjs`). O `roteiro.md` ficou só como histórico.

Meta: fechar em **4min15s** (45 s de folga para o limite de 5 min). Uma pessoa fala. A demo é o vídeo gravado (1min18s, sem áudio), com legendas; quem apresenta fala só os primeiros 15 s dele.
Ritmo calmo: cerca de 2,4 palavras por segundo. Os tempos abaixo já contam isso.

| Tempo | Slide | Bloco |
|---|---|---|
| 0:00 a 0:35 | 1 e 2 | O problema |
| 0:35 a 0:45 | 3 | O FarolPel |
| 0:45 a 0:55 | 4 | A solução |
| 0:55 a 2:15 | 5 | Demo em vídeo |
| 2:15 a 2:45 | 6 | O que é novo e o benefício |
| 2:45 a 2:55 | 7 | Transparência com IA |
| 2:55 a 3:15 | 8 | Depois do hackathon |
| 3:15 a 3:45 | 9 | Código aberto e escala |
| 3:45 a 4:00 | 10 | Equipe |
| 4:00 a 4:15 | 11 | Fechamento |

---

## 0:00 a 0:35 · O problema (slides 1 e 2)
**Tela:** slide 1, os números de Pelotas. Passar para o slide 2 (a casa da dona Maria no escuro) em "Esses números têm nome…".

> "Pelotas tem mais de 67 mil idosos: um em cada cinco moradores. E três em cada dez idosos não usam internet."
[fonte 2022](https://sidra.ibge.gov.br/tabela/9514) [fonte](https://agenciadenoticias.ibge.gov.br/pt/agencia-noticias/44033-pela-primeira-vez-mais-da-metade-da-populacao-acessa-a-internet-pela-tv.html) [fonte](https://agenciagov.ebc.com.br/noticias/202507/cresce-o-numero-de-pessoas-idosas-com-acesso-a-internet-segundo-ibge)

> "No ciclone de agosto, quase 4 mil edificações tiveram danos. Alerta no celular não chega em quem não tem celular."
[fonte](https://www.jornaldocomercio.com/jornal-cidades/2026/08/1259354-pelotas-contabiliza-quase-4-mil-edificacoes-com-danos-apos-ciclone.html)

> "Esses números têm nome. Esta é a dona Maria: tem 80 anos, mora sozinha no Laranjal e não usa celular. Quando vem um temporal, a Defesa Civil manda alerta no celular. Como a dona Maria pede ajuda? Ela fica invisível."

## 0:35 a 0:45 · O FarolPel (slide 3)
> "Por isso criamos o FarolPel: ele leva a Defesa Civil até a porta de quem está fora do digital. É o chamado de quem não faz chamado."

## 0:45 a 0:55 · A solução (slide 4)
> "Antes da crise, familiares ou vizinhos cadastram quem está fora do digital — sem precisar criar conta — e a Defesa Civil aprova. Quando chega um chamado, o FarolPel cruza o raio do evento com esse cadastro e abre uma visita para cada pessoa. Um voluntário vai até a casa."

## 0:55 a 2:15 · Demo em vídeo (slide 5)
**Tela:** clicar no vídeo do slide 5 (abre o `farolpel-demo.mp4`, que fica na mesma pasta do PDF). Falar só no começo; depois deixar rodar com as legendas.

> "Chega um alerta de falta de luz no Laranjal. O FarolPel abre uma visita para cada pessoa fora do digital ali. A voluntária vai, registra como ela está, mesmo sem sinal, e o que falta vai para a Defesa Civil. A IA resume tudo no boletim público."

O vídeo mostra, nesta ordem: o painel recebendo as buscas do Laranjal; a voluntária abrindo a dona Maria e tocando em "Eu vou"; a visita registrada como "Não resolvido"; o encaminhamento no painel, com a hora da visita; a página pública com o boletim escrito pela IA.

**Se o leitor de PDF não abrir o vídeo pelo clique:** abrir o `farolpel-demo.mp4` direto no player (já deixar aberto em outra aba ou no `mpv` antes de subir).

## 2:15 a 2:45 · O que é novo e o benefício (slide 6)
> "O que é novo: as soluções de alerta cuidam de quem está conectado. O FarolPel enxerga quem ninguém vê: quem nunca pediria ajuda passa a ter visita e registro. E dá para usar já: ele recebe os chamados do sistema que a Defesa Civil já tem com a COINPEL."

> "O benefício: a Defesa Civil sabe, em tempo real, quem já foi visto e quem ainda falta."

## 2:45 a 2:55 · Transparência com IA (slide 7)
> "A IA entra na transparência, sem decidir sobre nenhuma pessoa. Depois das visitas, um modelo aberto e local escreve o boletim público da cidade, e o código confere cada número e cada bairro antes de publicar."

## 2:55 a 3:15 · Depois do hackathon (slide 8)
> "Para sair do papel: campanha com vizinhos, família e NUPDECs para cadastrar quem está fora do digital — sem conta, aprovado pela Defesa Civil —, voluntários de qualquer bairro e a COINPEL hospedando. O primeiro passo é um piloto no Laranjal."

## 3:15 a 3:45 · Código aberto e escala (slide 9)
> "Pelotas inteira roda num servidor comum, sem GPU, na própria estrutura da COINPEL. Como é 100% código aberto, não tem licença paga nem trava de fornecedor — a prefeitura pode adotar, auditar e replicar fácil. Sustentamos com implantação e suporte mensal, via contrato de CPSI. E para levar a outra cidade, troca só o mapa e os bairros: são 497 municípios só no RS."

## 3:45 a 4:00 · Equipe (slide 10)
Uma frase curta cada, sem pausa:
- Matheus: API, mapa offline e UX do app e painel
- João: arquitetura, IA do boletim, marca e demo
- Filipe: protótipos Figma, QA e entregas
- Celina: design do painel, página pública e SWOT
- Edmar: base das 3 apps, rota offline e dados

## 4:00 a 4:15 · Fechamento (slide 11)
> "Com o FarolPel, alguém bate na porta da dona Maria. Chamado para quem não faz chamado, voz para quem não tem voz, luz para quem está no escuro. Venham levar esse farol para Pelotas com a gente."

---

## Falta preencher
- O valor anual por cidade, se a banca perguntar.

## Como falar
- A banca não é só técnica: mostrar o **valor**, para quem e qual resultado.
- Três passos: **problema → como resolve → qual o benefício**.
- A dona Maria abre e fecha a história.
- Falar com segurança: "fizemos", nunca "vamos tentar".
- Se perguntarem de validação: "ainda não validamos com a Defesa Civil; os dados da demo são sintéticos; o próximo passo é o piloto no Laranjal".
- Apresentações a partir das 16h (café às 15h30).

## Antes de subir
- Ensaiar 3 vezes com cronômetro: tem que fechar perto de 4min15s.
- Copiar o `2-pitch-final.pdf` e o `farolpel-demo.mp4` para a mesma pasta do notebook da apresentação e testar o clique no vídeo.
- Se o leitor de PDF não abrir o vídeo pelo clique (o Preview do Mac pode não abrir), deixar o `farolpel-demo.mp4` aberto no player, pronto para tocar.
