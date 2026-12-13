# Regras de rótulo: relato da visita de busca ativa

Cada relato é a fala de um voluntário gravada em vídeo na casa de uma pessoa vulnerável (idosa, acamada, com deficiência) durante um evento climático em Pelotas, transcrita automaticamente. Rotule só pelo que o texto diz. Na dúvida entre dois valores, escolha o que as regras abaixo indicam, sem inventar.

As definições são as mesmas que a IA recebe (`api/src/ia/prompt.ts` e `api/src/ia/decisao.ts`).

## Resumo

- **situacao**
  - `ok`: a pessoa foi encontrada e não precisa de nada.
  - `precisa_ajuda`: a pessoa está no local e precisa de pelo menos uma coisa.
  - `removido`: a pessoa já saiu do local (levada pela equipe, para abrigo, hospital ou casa de parente). Continua `removido` mesmo se precisar de algo.
  - `nao_encontrado`: ninguém atendeu, o endereço não existe ou não dá para confirmar onde a pessoa está.
  - `null`: o relato não permite saber.
- **pessoas_no_local**: quantas pessoas estão na casa agora, contando a pessoa vulnerável. Removido ou ninguém em casa = 0. `null` só se for impossível saber.
- **necessidades**: só o que **falta agora** (o que ela já tem, ou o que foi resolvido na visita, não conta). Lista, sem repetir, dentre:
  - `remocao`: a pessoa precisa ser tirada de casa (água entrando, ilhada, não consegue sair sozinha).
  - `remedio`: falta remédio.
  - `agua`: falta água para beber ou usar. Água de enchente entrando na casa **não** é necessidade de água.
  - `alimento`: falta comida.
  - `energia`: está sem luz e isso afeta a pessoa (aparelho, geladeira de remédio, escuro).
  - `abrigo`: precisa de um lugar para ficar.
  - `atendimento_saude`: está doente, machucada, passando mal, ou precisa de médico, posto ou ambulância.
  - `outro`: falta outra coisa concreta (fralda, cobertor, gás, cadeira de rodas...).
- **urgencia_mencionada**: `true` se há risco imediato à vida ou à saúde (sangramento, desmaio, falta de ar, dor no peito, passando mal, ilhado com a água subindo) ou o voluntário diz "urgente", "agora", "rápido". Faltar remédio, comida ou luz, sozinho, não é urgência.

## Decisão sugerida do chamado

- `concluido_sucesso`: a pessoa está bem, foi levada para um lugar seguro (abrigo, hospital, casa de parente), ou o que faltava já foi resolvido na visita.
- `concluido_inconclusivo`: não dá para confirmar a situação da pessoa (ninguém atendeu, endereço não existe, relato vago). A Defesa Civil vai pedir nova visita.
- `manter_em_andamento`: ainda falta algo que precisa de outra ação (remédio, remoção, atendimento de saúde, água, comida) ou há risco imediato.

Coerência: se `urgencia_mencionada` é `true`, a decisão é `manter_em_andamento`.
