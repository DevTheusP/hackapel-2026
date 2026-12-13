# Problemas

Formato: **problema** → quem afeta.

1. **Granizo destrói lavoura e telhado, e ninguém orienta como se preparar** → produtor rural e moradores.
2. **Volta da energia: que áreas religar primeiro** → quem usa oxigênio ou aparelho, hospitais e bairros sem água (as bombas param sem luz).
3. **Comunicação da população com o serviço público:** o morador vê o alagamento (esgoto, banhado) que o satélite não vê e não tem onde registrar → moradores e Defesa Civil.
4. **Comunicação do serviço público com a população:** quando volta a energia, como é a distribuição das telhas, quem está na fila, em que ordem, e se os mais vulneráveis vão primeiro → famílias atingidas.
5. **Identificar a população mais vulnerável e o que priorizar para ela:** o endereço não diz quem é idoso, acamado ou depende de oxigênio → vulneráveis e Defesa Civil.
6. **Prevenir com dados históricos e em tempo real** (sensores da Defesa Civil RS, nível do canal, terreno): saber antes quem vai ser atingido → Defesa Civil e moradores de áreas baixas.
7. **Avisar a pessoa certa, na rua certa, a tempo:** há 7 a 10 dias até a água chegar, mas o aviso sai genérico → moradores da Z3, Balsa, Simões Lopes, Laranjal etc.
8. **Sem internet ou energia, a informação não chega** → moradores isolados, agentes mirins e NUPDECs.
9. **Abrigos e serviços:** qual escola vira abrigo, qual UBS fecha e qual assume → Defesa Civil, saúde e educação.
10. **Logística das telhas:** são pesadas, o caminhão tem limite e há muitos endereços → equipe de entrega.
11. **Transparência do recurso:** onde foi parar o dinheiro e a doação da recuperação → gestores, doadores e sociedade.

# Possíveis soluções

| Solução | Resolve |
|---|---|
| **Simulador de cheia por endereço:** nível previsto × altura de cada casa (MDT) dá as ruas e casas atingidas, a escola-abrigo mais próxima e a UBS que fecha | 6, 7, 9 |
| **Alerta por rua** no WhatsApp ou SMS, mais listas impressas para os agentes | 7, 8 |
| **Cadastro de vulneráveis** feito por agentes, NUPDECs e saúde, que vira prioridade no aviso, na evacuação e na energia | 5, 2 |
| **Relato do morador** (foto + local) que entra no mapa | 3 |
| **Fila pública das telhas:** a pessoa vê sua posição e o critério (CadÚnico), e a entrega segue rota por prioridade | 4, 10, 11 |
| **Painel de volta da energia** por prioridade (hospital, oxigênio, bombas), com aviso à população | 2, 4 |
| **Canal com especialista** (fórum de perguntas e respostas + mensagem direta) | 1 |

# IA: o quê, por quê, como

| O quê | Por quê | Como |
|---|---|---|
| **Escrever o alerta de cada rua** (WhatsApp, SMS, impresso) em linguagem simples | Hoje o aviso é genérico e escrito à mão. Aviso específico ("sua rua, sua altura, seu abrigo") faz a pessoa agir | LLM local (Qwen3, Apache-2.0, via Ollama) recebe os dados do simulador e escreve. Fallback: texto fixo com os campos preenchidos |
| **Ler o relato do morador:** extrair o local, a causa (lagoa, esgoto, banhado, chuva) e a gravidade | O alagamento local não aparece no satélite, e ler tudo à mão não escala | O mesmo LLM lê o texto. Foto fica para depois (confirmar a licença do modelo de visão). Fallback: palavras-chave |
| **Responder dúvidas** ("qual meu abrigo?", "estou na fila da telha?") | Tira carga do WhatsApp da Defesa Civil | RAG sobre os avisos e planos oficiais. Fallback: perguntas frequentes prontas |
| **Explicar a prioridade** ("você está na posição 12 porque...") | A fila só parece justa se for explicada | **A regra decide**, com pesos transparentes (altura, dique, vulnerável, CadÚnico). O LLM só explica em português simples |
| **Prever o nível da água** (opcional) | Antecipar | Primeiro usar a previsão que já existe (FURG/UFPel). Modelo próprio só se houver histórico dos sensores (scikit-learn). Na demo, um controle deslizante |

**Regras:** só modelos Apache ou MIT, tudo rodando local, sempre com fallback. A IA sugere e a pessoa da Defesa Civil decide.
