# Plataforma NUPDEC

Roteiro para seis slides da Equipe Quindim. A meta é terminar em 4min30s, com 30 segundos de margem. Os tempos são estimativas para o ensaio da equipe. Antes de apresentar, abrir o PowerPoint e uma das duas tomadas em um player local. Os vídeos ficam fora do Git.

## 0min00s a 0min25s · Quem precisa de ajuda?

Imaginem uma queda de luz no Laranjal. Dona Maria tem 80 anos, mora sozinha e tem dificuldade para andar. Se ela não consegue pedir ajuda, como a Defesa Civil fica sabendo que precisa mandar alguém até a casa dela?

## 0min25s a 0min55s · Uma ocorrência, cinco buscas

Maria é uma moradora fictícia do nosso teste em Pelotas. A Defesa Civil recebe um aviso sobre o local da queda de energia. A plataforma cruza essa área com o cadastro de moradores que podem precisar de apoio. Num raio de 300 metros, encontrou cinco pessoas e abriu uma busca para cada uma. Os voluntários do Núcleo Comunitário de Proteção e Defesa Civil conseguem ver quem já está a caminho.

## 0min55s a 2min40s · A visita

“Vamos acompanhar a visita à Maria, inclusive quando o celular perde o sinal.”

**Exibir a tomada A ou B inteira.** As duas usam dados sintéticos, o cliente do app com SQLite e as telas em React Native Web. A queda de rede e o vídeo da visita são simulados. Deixar o áudio da visita tocar aos 54 segundos. Se necessário, apontar a fila local e a decisão registrada pela Defesa Civil.

**Se o vídeo não abrir**, usar a captura do slide 3 e contar como o relato ficou no aparelho, chegou intacto ao servidor e passou pela transcrição local do Whisper. Maria disse que estava sem remédio. A regra sugeriu manter a busca aberta e a equipe registrou que deveria confirmar a entrega.

## 2min40s a 3min25s · Quem decide?

Na demonstração, o Whisper transcreveu a fala e as regras locais sugeriram o próximo passo. Em outro teste, comparamos essas regras com o Qwen3 e nossas verificações. Usamos 150 falas simuladas. O sistema com o modelo acertou a decisão em 132 casos. As regras sozinhas acertaram 86. O sistema sinalizou as 19 urgências, mas também gerou 15 falsos alarmes. Isso explica por que a Defesa Civil pode rever o vídeo, corrigir a sugestão e registrar o motivo.

Esses números medem as sugestões a partir do texto. Ainda precisamos medir o desempenho em visitas reais. [Método e resultados](../avaliacao-ia.md).

## 3min25s a 4min00s · Quem paga?

A prefeitura pode rodar a solução nos próprios servidores, com código livre. Para levar a plataforma a outra cidade, o trabalho está em configurar as áreas, conectar os sistemas municipais e treinar os núcleos. Nossa proposta é cobrar por essa implantação e oferecer suporte mensal. O município pode manter a operação com a própria equipe.

## 4min00s a 4min30s · O primeiro piloto

Propomos um simulado no Laranjal com voluntários e Defesa Civil. Queremos comparar o tempo até a primeira visita e quantas casas ficam sem retorno pelo processo atual e pela plataforma. Para a dona Maria, a medida de sucesso é simples. Mesmo sem conseguir pedir ajuda, alguém chega à sua porta.
