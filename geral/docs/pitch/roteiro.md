# FarolPel

> **Desatualizado.** O pitch final é o `roteiro-pitch.md`, nesta mesma pasta.

Roteiro para seis slides da Equipe Quindim. A meta é terminar em 4min30s, com 30 segundos de margem. Os tempos são estimativas para o ensaio da equipe. Antes de apresentar, abrir o PowerPoint e uma das duas tomadas em um player local. Os vídeos ficam fora do Git.

## 0min00s a 0min25s · Quem precisa de ajuda?

Imaginem uma queda de luz no Laranjal. Dona Maria tem 80 anos, mora sozinha e tem dificuldade para andar. Se ela não consegue pedir ajuda, como a Defesa Civil fica sabendo que precisa mandar alguém até a casa dela?

## 0min25s a 0min55s · Uma ocorrência, cinco buscas

Maria é uma moradora fictícia do nosso teste em Pelotas. A Defesa Civil recebe um aviso sobre o local da queda de energia. A plataforma cruza essa área com o cadastro de moradores que podem precisar de apoio. Num raio de 300 metros, encontrou cinco pessoas e abriu uma busca para cada uma. Os voluntários do Núcleo Comunitário de Proteção e Defesa Civil conseguem ver quem já está a caminho.

## 0min55s a 2min40s · A visita

“Vamos acompanhar a visita à Maria, inclusive quando o celular perde o sinal.”

**Exibir a tomada A ou B inteira.** As duas usam dados sintéticos, o cliente do app com SQLite e as telas em React Native Web. A queda de rede e o vídeo da visita são simulados. Deixar o áudio da visita tocar aos 54 segundos. Se necessário, apontar a fila local e o resultado que o voluntário marcou no registro.

**Se o vídeo não abrir**, usar a captura do slide 3 e contar como o registro da visita ficou no aparelho e chegou intacto ao servidor quando o sinal voltou. Maria disse que estava sem remédio. O voluntário marcou "precisa da Defesa Civil" e o chamado foi encaminhado.

## 2min40s a 3min25s · Quem decide?

Quem foi até a casa decide: no registro da visita, o voluntário marca se foi resolvido, se precisa da Defesa Civil ou se não deu para ver a pessoa. Os não resolvidos vão para a Defesa Civil. A IA entra só depois, com as visitas registradas pelos voluntários no app: um modelo aberto, rodando localmente, escreve o boletim público a partir dos números que o sistema contou, e o sistema confere cada número e cada bairro antes de publicar. Roteiro da fala da IA: `geral/docs/pitch/ia-numeros.md`.

## 3min25s a 4min00s · Quem paga?

A prefeitura pode rodar a solução nos próprios servidores, com código livre. Para levar a plataforma a outra cidade, o trabalho está em configurar as áreas, conectar os sistemas municipais e treinar os núcleos. Nossa proposta é cobrar por essa implantação e oferecer suporte mensal. O município pode manter a operação com a própria equipe.

## 4min00s a 4min30s · O primeiro piloto

Propomos um simulado no Laranjal com voluntários e Defesa Civil. Queremos comparar o tempo até a primeira visita e quantas casas ficam sem retorno pelo processo atual e pela plataforma. Para a dona Maria, a medida de sucesso é simples. Mesmo sem conseguir pedir ajuda, alguém chega à sua porta. Com o FarolPel, a Defesa Civil chega em quem antes não tinha registro nenhum.
