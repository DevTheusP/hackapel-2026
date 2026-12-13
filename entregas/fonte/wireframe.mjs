// Somente o documento de baixa fidelidade. Gerar com node entregas/fonte/gerar.mjs wireframe
import { campo, obr, etiquetas, opcoes, fone, cartao, mesa, topoPub, ic } from './telas.mjs';

const bt = (t, classe = 'peq sec2') => `<button class="bt ${classe}">${t}</button>`;
const selo = t => `<span class="selo">${t}</span>`;
const caixa = (t, corpo) => `<section class="bloco"><b class="nome">${t}</b>${corpo}</section>`;
const mapa = (t, h) => `<div class="quadro" style="width:100%;height:${h}px"><span>${t}</span></div>`;
const tabela = (cab, linhas) => `<table><thead><tr>${cab.map(x=>`<th>${x}</th>`).join('')}</tr></thead>
  <tbody>${linhas.map(l=>`<tr>${l.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const filtros = (...campos) => `<div class="filtros">${campos.map(([r,v])=>campo(r,v)).join('')}</div>`;
const lado = (tela, ...notas) => `<div class="lado">${tela}<div class="notas">${notas.map(([b,t],i)=>`<p><b>${i+1}. ${b}</b>${t}</p>`).join('')}</div></div>`;
const fila = (...telas) => `<div class="fila">${telas.map(([t,b,n])=>`<div class="ft p">${t}<p><b>${b}</b>${n}</p></div>`).join('')}</div>`;
const tela = (titulo, corpo, rodape='', sinal=true, volta=true) =>
  fone({sinal,wire:true}, titulo, corpo, {volta,rodape});
const condicoes = ['Pouca mobilidade','Sozinha'];
const rua = 'Rua dos Juncos, 128';
const obs = 'Usa bengala e toma remédio para a pressão.';
const relato = 'A luz ainda não voltou. Maria está sem o remédio da pressão e precisa dele hoje.';
const video = h => `<div class="video-box" style="height:${h}px">
  <div class="video-play">${ic('tocar',24)}</div><div class="video-ctrl">${ic('tocar',15)}<i></i>0:08 / 0:21</div></div>`;

function fluxo() {
  const etapas = [
    ['Cadastros', 'Família ou vizinho cadastra o morador sem login.', 'A Defesa Civil revisa o cadastro e aprova a inclusão nas buscas.', 'O voluntário se cadastra e aguarda aprovação para ver chamados.'],
    ['Busca ativa', 'O sistema recebe uma ocorrência por integração ou pelo painel.', 'Cruza a área com os endereços ativos e evita buscas em duplicidade.', 'Envia as buscas ao app automaticamente ou após aprovação.'],
    ['Visita', 'O voluntário marca “Eu vou” e liga para o apoio, se houver.', 'Consulta a rota offline e registra a visita em vídeo ou texto. Escolhe o resultado.', 'Sem sinal, o app guarda o registro e envia quando a conexão volta.'],
    ['Resultado', 'Resolvido → o sistema encerra o chamado com sucesso.', 'Não resolvido → a Defesa Civil consulta o relato. O caso sai do app.', 'Inconclusivo → o voluntário não viu a pessoa. O sistema encerra sem encaminhar.'],
  ];
  return `<div class="etapas">${etapas.map(([titulo,...itens],i)=>`<div><h2>${i+1}. ${titulo}</h2>${itens.map(t=>`<p>${t}</p>`).join('')}</div>`).join('')}</div>
    <div class="fecho">↓ &nbsp; Registros sincronizados dos três resultados</div>
    <div class="boletim">Sistema agrega os dados <b>→</b> IA local redige o boletim <b>→</b> Sistema confere números e zonas <b>→</b> Página pública</div>`;
}

const inicio = tela('FarolPel', `<p class="grande">Voluntários e vizinhos cuidando de quem não consegue pedir ajuda.</p>
  <h4>Para voluntários</h4>${bt('Quero ser voluntário','largo')}${bt('Já sou voluntário','sec2 largo')}
  ${caixa('Conhece um morador fora do digital?',`<p>Não precisa ser voluntário.</p>${bt('Cadastrar morador fora do digital','sec2 largo')}`)}
  <u>Termos de uso e privacidade</u>`, '<p class="sec">Em emergência, ligue 199 (Defesa Civil), 193 (Bombeiros) ou 192 (SAMU).</p>',true,false);
const endereco = (r,n,b) => `${bt('Usar minha localização atual','sec2 largo')}
  ${campo(obr('CEP'),'960••-•••')}${campo(obr('Rua'),r)}
  <div class="duas">${campo(obr('Número'),n)}${campo(obr('Bairro'),b)}</div>
  ${campo('Complemento ou referência','','Opcional')}${bt('Marcar no mapa')}`;
const termos = t => `<u>Ler os termos (obrigatório)</u><p>□ ${t}</p>`;
const enviar = bt('Enviar cadastro','largo');
const dados = tela('Ser voluntário', `<h4>Quem é você</h4>${campo(obr('Seu nome'),'Carla')}
  ${campo(obr('CPF'),'•••.•••.•••-••')}${campo(obr('Seu telefone (WhatsApp)'),'••••••••')}
  ${campo(obr('Senha'),'••••••••')}<p class="sec">Pelo menos 8 caracteres.</p><h4>Onde você mora</h4>`);
const local = tela('Onde você mora', endereco('Rua das Flores','52','Laranjal') + termos('Tenho 18 anos ou mais e aceito os termos.'),enviar);
const conta = tela('Minha conta', `<h4>Seus dados</h4>${selo('Aguardando a Defesa Civil')}
  <div class="lista-dados">${[['Nome','Carla'],['Telefone','••••••••'],['Zona','Laranjal'],['Termos aceitos em','13/12/2026']].map(([r,v])=>`<div class="dado-lin"><small>${r}</small><b>${v}</b></div>`).join('')}</div>
  <p>Seu cadastro foi recebido. Assim que for aprovado, os chamados aparecem aqui.</p>
  ${bt('Sair da conta','sec2 largo')}<u>Termos de uso e privacidade</u><b>Sair da plataforma</b><p class="sec">Apaga seus dados pessoais. Os relatos ficam sem seu nome.</p>`,'',true,false);
const pessoa = tela('Cadastrar morador fora do digital', `${campo(obr('Nome do morador'),'Neusa')}
  <div class="duas">${campo('Idade','84')}${campo(obr('CPF'),'•••.•••.•••-••')}</div><h4>Onde ela mora</h4>${endereco('Rua das Garças','84','Laranjal')}`);
const cuidados = tela('Como ela está', `${['Mora sozinha?','Fica acamada?','Tem dificuldade para andar?','Tem alguma deficiência?'].map((t,i)=>`<div class="resposta">${t}<b>${i%2?'Sim　● Não':'● Sim　Não'}</b></div>`).join('')}
  ${campo('Cuidados importantes no atendimento (opcional)','Anda de bengala.')}
  <h4>Apoio (opcional)</h4>${campo('Nome do apoio','','Nome')}${campo('Telefone do apoio','','Telefone')}
  ${termos('Aceito os termos e confirmo o consentimento ou a necessidade de proteger a vida da pessoa.')}`,enviar);
const protocolo = tela('Cadastro feito', `<div class="estado">${ic('ok',40)}<b>Cadastro enviado</b>
  <span>A Defesa Civil vai conferir o cadastro. Depois da aprovação, a pessoa poderá entrar nas buscas da região.</span></div>
  <div class="proto"><span>Protocolo</span><b>NP-0013</b></div>
  <p>Anote o protocolo. Com ele, a pessoa ou quem responde por ela pode pedir à Defesa Civil para corrigir ou excluir o cadastro.</p>`,bt('Concluir','largo'),true,false);


const lista = tela('Chamados', `<div class="lin entre">Olá, Carla. <u>Minha conta</u></div>
  <p class="sec">Atualizado às 12h31. Puxe para baixo para atualizar.</p><h4>Buscas ativas</h4>
  ${cartao('Pedro',77,'Falta de luz','Rua das Garças, 54 · Laranjal',0,false,'','Prioridade máxima',['Acamada'])}
  ${cartao('Maria',80,'Falta de luz',rua+' · Laranjal',0,false,'','Prioridade alta',condicoes)}`,'',true,false);
const ficha = tela('Maria, 80 anos', `<b>Checagem pós-evento</b>
  <div class="lin">${selo('Você vai')}${selo('Não pediu ajuda')}</div>
  ${caixa('Antes de bater na porta',etiquetas(condicoes)+obs)}
  ${caixa('Onde',`${rua} · Laranjal ${bt('Ver a rota até a casa')}`)}
  <p>Ligue para o apoio antes de ir.</p>
  ${bt('Ligar para o apoio')}<p class="sec">Não entre em área de risco.</p>`,
  bt('Cheguei: registrar a visita','largo')+bt('Não vou mais'));
const visita = tela('Relato: Maria', `${video(127)}<div class="lin entre">Vídeo de 21 s ${bt('Gravar de novo')}</div>
  ${campo('Observação (opcional)',relato)}
  ${opcoes('Como foi a visita?', ['Resolvido','Não resolvido: encaminhar à Defesa Civil','Inconclusivo: não consegui ver a pessoa'],['Não resolvido: encaminhar à Defesa Civil'])}`,
  bt('Salvar relato','largo')+'<p class="sec">Funciona sem sinal. Envia sozinho depois.</p>',false);
const envios = tela('O que falta enviar', `<h4>Precisam de você</h4>
  ${caixa('Busca ativa de Osvaldo',`${selo('Não aceito')}<p>Não deu para enviar o vídeo, mas ele continua salvo no celular.</p>
  <div class="lin">${bt('Tentar de novo')}${bt('Apagar')}</div>`)}
  <h4>Esperando envio</h4>${caixa('Busca ativa de Maria',`${selo('Esperando sinal')}<p>Relato em vídeo · 21 s · 12h41</p>`)}
  <p class="sec">Os registros ficam guardados neste celular e sobem sozinhos quando o sinal voltar.</p>`,
  bt('Esperando sinal','largo inativo'),false);

const voluntarios = mesa({enviouCadastro:true},'voluntarios','Voluntários',
  filtros(['Buscar por nome','Nome'],['Situação','Todas (5) ▾'],['Zona','Todas as zonas ▾'])+
  tabela(['Nome','Zona','Situação','Ações'],[
    ['Carla','Laranjal','Pendente'],['Diego','Areal','Aprovado'],['Elisa','Centro','Aprovado'],
    ['João','Fragata','Aprovado'],['Luísa','Centro','Recusado'],
  ].map(([n,z,s])=>[`<b>${n}</b><div class="sec">••••••••</div>`,z,selo(s),
    s==='Pendente'?bt('Aprovar','peq')+' '+bt('Recusar'):bt('Ver ficha')])));
const alertas = mesa({},'alertas','Alertas',`<div class="dois">
  <div>${caixa('Consultar alertas → Alertas do INMET',`${campo('Aviso','Chuvas intensas ▾')}
    <p>Perigo · 13 dez, 10h até 18h</p><u>▸ Instruções</u>
    ${campo('Zona atingida','Laranjal ▾')}${bt('Abrir chamado e busca ativa','peq')}
    <b>Nível do canal</b><p>A medição não está disponível agora.</p>${bt('Fechar')}`)}</div>
  <div>${caixa('Mapa',`${campo('Zona','Todas ▾')}<p>● Morador fora do digital (152)　■ Busca ativa aberta (30)</p>${mapa('Zonas e pontos no mapa',126)}`)}
    ${caixa('Integrações',`${campo('Nova fonte de chamados','Central de atendimento')}${bt('Cadastrar e gerar token','peq')}`)}</div></div>`,bt('Consultar alertas','peq'));
const criar = mesa({},'chamados','Criar chamado',`<div class="dois form"><div>
  ${campo('Categoria','Falta de luz ▾')}${campo('Título','Queda de energia no Laranjal')}
  ${campo('Descrição','Sem luz desde a manhã.')}${campo('O que o voluntário deve fazer','Checagem pós-evento (depois da tempestade) ▾')}
  ${campo('Liberado a partir de (opcional)','13/12/2026, 12h30')}${campo('Morador fora do digital (opcional)','','Nome ou protocolo')}
  </div><div><b>Local (opcional)</b>${mapa('Marcar um ponto',115)}
  ${filtros(['Rua','Rua dos Juncos'],['Número','120'])}${filtros(['Bairro','—'],['Zona','— ▾'])}
  <p>☑ Buscar moradores fora do digital por perto</p>${campo('Raio da busca (m)','300')}${bt('Criar chamado','largo')}</div></div>`,'← Chamados');
const chamado = (nome,idade,end,zona,hora,marcas) => [
  `<b>Busca ativa: ${nome}</b>　${idade} anos<div class="sec">Falta de luz · ${end}</div>${etiquetas(marcas)}`,
  zona,'13 dez, 12h05',hora,selo('Encaminhado')];
const chamados = mesa({},'chamados','Chamados',`<div class="abas">
  ${['Sem voluntário (24)','Em campo (6)','Encerrados (65)','Todos (145)','Encaminhados à Defesa Civil (50)'].map((t,i)=>`<span class="aba ${i===4?'on':''}">${t}</span>`).join('')}</div>
  <p class="sec">O voluntário foi, não conseguiu resolver e passou para a Defesa Civil. Só para consulta.</p>
  ${filtros(['Categoria','Todas ▾'],['Zona','Todas ▾'])}
  ${tabela(['Chamado ↕','Zona ↕','Abertura ↕','Atualização ↓','Situação ↕'],[
    chamado('Maria',80,rua,'Laranjal','13 dez, 12h41',condicoes),
    chamado('Valdir',72,'Rua do Sol, 20','Centro','13 dez, 12h36',['Sozinha']),
    chamado('Ana',76,'Rua das Flores, 15','Areal','13 dez, 12h20',['Acamada']),
  ])}`,bt('Novo chamado','peq'));
const detalhe = mesa({},'chamados','Busca ativa: Maria',`
  <div class="aviso"><b>O voluntário foi, não conseguiu resolver e encaminhou para a Defesa Civil.</b>
  Este chamado agora é só para consulta. Veja o relato abaixo.</div>
  <div class="dois"><div>
    ${caixa('Morador fora do digital',`<div><b><u>Maria</u> · 80 anos</b><p>${rua} · Laranjal · NP-0001</p></div>
      ${etiquetas(condicoes)}<p>${obs}</p><p><b>Apoio</b>　Rosa · ••••••••</p>`)}
    ${caixa('O que fazer',`<b>Checagem pós-evento (depois da tempestade)</b>
      <dl>${[['Evento','Falta de luz'],['Local',rua+' · Laranjal'],['Aberto em','13 dez, 12h05 · Busca ativa'],['Liberado a partir de','13 dez, 12h30'],['Última atualização','13 dez, 12h41'],['Voluntários','Carla']].map(([r,v])=>`<dt>${r}</dt><dd>${v}</dd>`).join('')}</dl>`)}
  </div><div>${mapa('Local da visita',106)}<b class="nome">Relatos</b>
    <section class="bloco"><div class="lin entre"><b>Carla</b>${selo('Encaminhado à Defesa Civil')}</div>
      <p class="sec">13 dez, 12h41 · enviado 13 dez, 13h02</p>${video(150)}<p>${relato}</p></section>
  </div></div>`,`<u>← Chamados</u> ${selo('Encaminhado à Defesa Civil')} ${selo('Voluntário: Encaminhado à Defesa Civil')}`);
const moradores = mesa({moradorPendente:true},'pessoas','Moradores fora do digital',
  filtros(['Nome ou protocolo','Buscar'],['Zona','Todas ▾'],['Situação do cadastro','Ativos e aguardando aprovação ▾'])+
  tabela(['Pessoa','Condições','Endereço','Visita atual','Protocolo'],[
    [`<b>Neusa, 84 anos</b><br>${selo('Aguardando aprovação')}<br>${bt('Aprovar cadastro','peq')}`,'Sozinha, pouca mobilidade','Rua das Garças, 84 · Laranjal','Nenhuma busca ativa','NP-0013'],
    ['Ana, 76 anos','Acamada','Rua das Flores, 15 · Areal','Encaminhada à Defesa Civil','NP-0004'],
    ['Maria, 80 anos','Sozinha, pouca mobilidade',rua+' · Laranjal','Encaminhada à Defesa Civil','NP-0001'],
    ['Valdir, 72 anos','Sozinha','Rua do Sol, 20 · Centro','Encaminhada à Defesa Civil','NP-0002'],
  ].map(([n,c,e,s,p],i)=>[n,c,e,i?`${selo(s)}<p class="sec">Aberto em 13 dez, 12h05</p>${bt('Ver chamado →')}`:s,p])));


const site = (nome,corpo) => `<div class="mesa pub">${topoPub(nome)}${corpo}</div>`;
const home = site('Início',`<div class="capa"><div>${selo('Defesa Civil de Pelotas')}
  <h2>Quando o alerta não chega pelo celular, o FarolPel chega na porta.</h2>
  <p>Em enchentes e temporais, o aviso chega pelo celular. Um voluntário do bairro visita quem não usa celular e informa a Defesa Civil.</p>
  <div class="lin">${bt('Quero ser voluntário','')} <u>Como funciona</u></div></div>${mapa('Ilustração do farol',215)}</div>
  ${caixa('Nem todo mundo recebe o alerta.', '<p>Conectados e fora do digital · IBGE, PNAD Contínua TIC 2025</p>')}
  <div class="nums"><div><b>Prevenir</b>Cadastro prévio</div><div><b>Alertar</b>Ligação ou visita</div><div><b>Responder</b>Ajuda da Defesa Civil</div><div><b>Recuperar</b>Resultados públicos</div></div>
  ${caixa('Do chamado até a porta','<p>Chega um alerta → Achamos quem precisa → Antes de sair, uma ligação → A visita → Como ficou → A Defesa Civil age</p>')}`);
const participar = site('Participar',`<div class="dois convite">
  <div><b>Participar</b><h2>Seja voluntário em Pelotas.</h2><p>Um Núcleo Comunitário de Proteção e Defesa Civil (NUPDEC) reúne moradores que ajudam a cuidar do bairro antes e depois das chuvas.</p>
  ${bt('Baixar o app','inativo')}</div><div>
  ${caixa('1. Faça seu cadastro','No aplicativo, informe seu nome, contato e localização. Leia e aceite os termos para enviar a inscrição.')}
  ${caixa('2. Aguarde a aprovação','A Defesa Civil analisa a inscrição. Só quem recebe aprovação pode consultar as ocorrências.')}
  ${caixa('3. Escolha onde ajudar','No app, confira os chamados e marque seu interesse nas visitas que puder fazer.')}</div></div>
  <div class="lin entre chamada"><b>Acompanhe a atuação dos voluntários por bairro.</b>${bt('Ver transparência','')}</div>
  <div class="lin entre chamada"><u>Termos e privacidade</u>Emergências · Defesa Civil 199 · Bombeiros 193 · SAMU 192</div>`);
const totais = itens => `<div class="nums">${itens.map(([n,t])=>`<div><b>${n}</b>${t}</div>`).join('')}</div>`;
const publica = site('Transparência',`<div class="lin entre"><h3>A rede em Pelotas</h3>Dados de demonstração / 13 dez, 13h05</div>
  ${totais([[12,'Voluntários aprovados'],[152,'Moradores fora do digital'],[30,'Visitas esperando'],[115,'Visitas feitas']])}
  <h3>O que aconteceu nas visitas</h3>
  <section class="ia"><b>Resumo das visitas</b><p>Das 115 visitas, 58 tiveram solução na hora e 50 foram encaminhadas à Defesa Civil. Em 7 visitas, o voluntário não encontrou o morador.</p>
  <small>Resumo feito automaticamente a partir dos números abaixo.</small></section>
  ${totais([[58,'Resolvidos na visita'],[50,'Encaminhados à Defesa Civil'],[7,'Moradores não encontrados'],[30,'Esperando visita']])}
  <div class="dois">${caixa('O que mais faltou nas casas',`<div class="barras"><p>Energia　18 moradores</p><hr><p>Remédio　12 moradores</p><hr style="width:67%"></div>`)}
  ${caixa('Visitas por zona','<p><b>Laranjal</b> · 36 visitas · 20 resolvidas · 14 encaminhadas · 2 sem ver a pessoa · 5 esperando</p><p class="sec">Tempo típico entre o chamado e a visita: 2 h (mediana).</p>')}</div>
  <div class="dois"><b>Últimos chamados　·　Falta de luz → Laranjal</b><b>Por zona　·　Moradores e voluntários</b></div>`);

export function montarWireframe(pg, capa) {
  return capa('Wireframe de baixa fidelidade','Fluxo, telas e requisitos funcionais · RF1 a RF10 e RF12 a RF17')
    + pg('Fluxo da busca ativa', 'O exemplo acompanha uma visita desde o cadastro até a publicação dos resultados. A decisão sobre a visita é do voluntário.',fluxo(),'','RF1–RF3 · RF6–RF10 · RF13 · RF14 (consulta) · RF15 · RF17')
    + pg('App: virar voluntário','As setas indicam a sequência de leitura. Os dois recortes centrais pertencem ao mesmo formulário. * Campo obrigatório.',fila(
      [inicio,'Entrada','“Já sou voluntário” abre o login com telefone e senha.'],
      [dados,'Seus dados','O app confere o CPF e identifica campos com erro. Role para ver o endereço.'],
      [local,'Endereço e termos','Confira rua e bairro sugeridos e informe o número. “Li os termos” libera o aceite.'],
      [conta,'Minha conta','A aprovação libera os chamados. Em caso de recusa, a conta mostra o motivo.']
    ),'','RF1 · RF2 · RF4')
    + pg('App: cadastrar morador fora do digital','Sem login. Os dois recortes centrais mostram o mesmo formulário. * Campo obrigatório.',fila(
      [inicio,'Entrada','O cadastro do morador fica abaixo das opções de voluntariado.'],
      [pessoa,'Pessoa e endereço','Idade opcional. Confira o CEP e marque o ponto da casa no mapa.'],
      [cuidados,'Condições e apoio','Respostas individuais. Leia os termos até o fim antes de confirmar o aceite.'],
      [protocolo,'Protocolo','O cadastro fica fora do mapa e das buscas até a aprovação na página 11.']
    ),'','RF3 · RF4')
    + pg('App: visitar e relatar, com ou sem sinal','Após “Eu vou”, a ficha libera o registro da visita. Ao salvar, a tela “Relato salvo” permite voltar aos chamados ou abrir a fila de envio.',fila(
      [lista,'Chamados baixados','Abra a ficha e toque em “Eu vou”. A visita passa para o grupo “Você vai”.'],
      [ficha,'Visita confirmada','Ligue para o apoio, se houver. O app calcula a rota até a casa sem internet.'],
      [visita,'Vídeo de até 1 minuto ou texto','“Escrever em vez de gravar” abre o campo de texto. O GPS não atrasa o salvamento.'],
      [envios,'Fila de envio','O envio é automático ao reconectar. Itens recusados exigem atenção.']
    ),'','RF7 · RF8 · RF9 · RF10 · RF13')
    + pg('Painel: voluntários e menu','A Defesa Civil acessa o painel com e-mail e senha. O contador no menu indica cadastros pendentes.',lado(voluntarios,
      ['Pendentes primeiro','A aprovação libera o acesso aos chamados. Para recusar, é preciso informar o motivo.'],
      ['Busca e filtros','O agente pode pesquisar por nome e combinar situação e zona.'],
      ['Ficha do voluntário','O nome abre os dados do cadastro. A exclusão remove os dados pessoais e preserva os relatos sem identificação.']
    ),'','RF2')
    + pg('Painel: alertas, mapa e integrações','Recortes de três telas distintas do menu. O aviso e os números são ilustrativos.',lado(alertas,
      ['Alertas','A lista mostra título, área, início e situação. “Consultar alertas” abre a janela à esquerda.'],
      ['Avisos do INMET','Com um aviso selecionado, o agente escolhe a zona atingida e abre o chamado. O nível do canal depende da medição disponível.'],
      ['Mapa','O filtro por zona limita os pontos de moradores e buscas abertas.'],
      ['Integrações','Cada fonte recebe um token. O painel mostra o histórico de recebimentos e as buscas geradas.']
    ),'','RF4 · RF5 · RF6')
    + pg('Painel: criar chamado e gerar busca ativa','Chamados → Novo chamado → Abrir formulário completo com mapa e categoria.',lado(criar,
      ['Área da busca','Ponto ou rua usa o raio. Bairro ou zona usa o contorno da área. Sem local, não há busca automática.'],
      ['Moradores elegíveis','O sistema busca moradores ativos e reaproveita chamados abertos para a mesma pessoa.'],
      ['Configurações','A Defesa Civil define o raio geral e por categoria e o intervalo entre visitas. Uma visita inconclusiva não inicia o intervalo.'],
      ['Envio ao app','No modo automático, a busca segue direto. No modo com aprovação, o agente usa “Aprovar e enviar” no detalhe.']
    ),'','RF4 · RF6 · RF7 · RF16')
    + pg('Painel: fila de chamados','A lista abre em “Sem voluntário”. O exemplo mostra a última aba selecionada, ordenada por atualização.',lado(chamados,
      ['Chamados de pessoas','A ocorrência de origem gera buscas. Só os chamados das pessoas aparecem na fila.'],
      ['Prioridade','Nos abertos, os selos destacam prioridade máxima ou alta. As quatro condições do morador também aparecem nos encaminhados.'],
      ['Colunas ordenáveis','Atualização indica quando o voluntário salvou o registro no celular, mesmo que o envio ocorra depois.'],
      ['Consulta','Selecione a linha de Maria para abrir a ficha da página 10.']
    ),'','RF7 · RF13 · RF14 (consulta)')
    + pg('Painel: registro da visita e encaminhados','',lado(detalhe,
      ['Somente consulta','Carla marcou “Não resolvido”. O chamado saiu do app e aparece em “Encaminhados à Defesa Civil”.'],
      ['Morador e apoio','A ficha reúne endereço, condições e contato de apoio, quando informado. O nome abre o cadastro.'],
      ['Registro da visita','O agente pode assistir ao vídeo e ler a observação. O voluntário também pode enviar só texto.'],
      ['Visita e sincronização','Carla salvou às 12h41, sem sinal. O registro chegou às 13h02. O relato mostra os dois horários quando diferem.']
    ),'','RF10 · RF13 · RF14 (consulta)')
    + pg('Painel: moradores fora do digital','Os cadastros que aguardam aprovação aparecem antes dos ativos.',lado(moradores,
      ['Revisão','“Aprovar cadastro” abre os dados, o CPF e o ponto no mapa. A confirmação inclui o morador nas buscas.'],
      ['Recusa','“Recusar” pede confirmação. “Recusar e apagar” remove o cadastro.'],
      ['Visita atual','“Ver chamado” abre a busca ativa correspondente.'],
      ['Ficha do morador','O nome abre a ficha. É nela que a Defesa Civil pode inativar, reativar ou excluir o cadastro.']
    ),'moradores','RF3 · RF4 · RF14 (consulta)')
    + pg('Página pública: início','Acesso sem login. Recorte da apresentação do projeto e dos passos da busca ativa.',lado(home,
      ['Participação','“Quero ser voluntário” leva à página Participar.'],
      ['Como funciona','O link leva à explicação na própria página, com as fases de prevenção, alerta, resposta e recuperação.'],
      ['Resultados','Mais abaixo, a página mostra indicadores, resumo das visitas e distribuição por zona. “Ver transparência” leva à página 14.']
    ),'','RF15 · RF17')
    + pg('Página pública: participar','',lado(participar,
      ['Inscrição no app','A página explica como participar. O cadastro e a escolha de visitas acontecem no aplicativo.'],
      ['Baixar o app','Sem um link de loja configurado, o botão fica desabilitado.'],
      ['Navegação','“Ver transparência” abre os indicadores. O rodapé dá acesso aos termos e aos números de emergência.']
    ),'','RF1 · RF2 · RF15')
    + pg('Página pública: transparência','',lado(publica,
      ['Resultados agregados','Os totais incluem as visitas resolvidas, encaminhadas e inconclusivas. As que ainda esperam aparecem à parte.'],
      ['Boletim público','A IA local redige o resumo com dados agregados. Se a IA falhar ou os números e zonas não conferirem, o sistema publica o texto automático.'],
      ['Necessidades','Uma regra identifica palavras-chave no texto da visita. A IA não analisa o relato nem decide o resultado.'],
      ['Privacidade','A página mostra categorias e zonas sem nomes, endereços ou vídeos dos moradores.']
    ),'','RF12 · RF13 · RF15 · RF17');
}
