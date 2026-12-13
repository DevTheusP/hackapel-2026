// Fonte única das telas. Usada no wireframe, no UX/Design e no mockup navegável.
// Pessoas, contatos e números são fictícios (mesmos dados de geral/docs/mock/).
export const inicial = () => ({
  app: 'inicio', painel: 'voluntarios', sinal: true, aprovado: false, enviouCadastro: false,
  interesse: false, foto: false, audio: false, fila: 0, recebido: false, concluida: false,
  neusa: false, chamadoNovo: false, recusado: false,
});

const I = {
  voltar: 'M15 5l-7 7 7 7', sinal: 'M2 9a15 15 0 0 1 20 0M5.5 13a10 10 0 0 1 13 0M9 16.5a5 5 0 0 1 6 0M12 20h.01',
  semsinal: 'M3 3l18 18M2 9a15 15 0 0 1 5-3M11 5a15 15 0 0 1 11 4M5.5 13a10 10 0 0 1 4-2.300M15 11.500a10 10 0 0 1 3.500 1.500M9 16.500a5 5 0 0 1 6 0M12 20h.01',
  pessoas: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.500a4 4 0 0 1 0 7M18 14.500a7 7 0 0 1 4 6.500',
  casa: 'M3 11l9-8 9 8M5 9.500V21h14V9.500M10 21v-6h4v6', foto: 'M3 7h4l2-3h6l2 3h4v13H3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  mic: 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zM5 11a7 7 0 0 0 14 0M12 18v4', local: 'M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  ok: 'M4 12.500l5.500 5.500L20 6.500', alerta: 'M12 3L2 20h20zM12 10v4M12 17h.01', relogio: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2', tocar: 'M7 4l13 8-13 8z',
};
export const ic = (n, t = 22) => `<svg class="ic" width="${t}" height="${t}" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
const ir = (d) => `data-ir="${d}"`;
const fazer = (d) => `data-fazer="${d}"`;
const campo = (rot, val, dica = '') => `<div class="campo"><span class="rot">${rot}</span><div class="cx">${val || `<i>${dica}</i>`}</div></div>`;
const opcoes = (rot, lista, marcadas) => `<div class="campo"><span class="rot">${rot}</span><div class="ops">${lista.map((o) => `<span class="op ${marcadas.includes(o) ? 'on' : ''}">${marcadas.includes(o) ? ic('ok', 15) : ''}${o}</span>`).join('')}</div></div>`;

/* ---------- app do voluntário ---------- */
const fone = (s, titulo, corpo, { volta, rodape = '' } = {}) => `<div class="fone">
  <div class="rede ${s.sinal ? '' : 'off'}" ${fazer('sinal')}>${ic(s.sinal ? 'sinal' : 'semsinal', 17)}<span>${s.sinal ? 'Com sinal' : 'Sem sinal. Pode continuar, nada se perde'}</span></div>
  <div class="barra">${volta ? `<button class="volta" aria-label="Voltar" ${ir(volta)}>${ic('voltar')}</button>` : ''}<h3>${titulo}</h3></div>
  <div class="corpo">${corpo}</div>${rodape ? `<div class="rodape">${rodape}</div>` : ''}</div>`;

const cartao = (nome, idade, info, end, n, meu, destino) => `<div class="cartao" ${destino ? ir(destino) : ''}>
  <div class="lin"><b class="nome">${nome}, ${idade} anos</b></div>
  <div>${info}</div><div class="sec">${end}</div>
  <div class="lin entre"><span class="conta ${n === 0 ? 'zero' : ''}">${ic('pessoas', 18)}${n === 0 ? 'Ninguém vai ainda' : n === 1 ? '1 pessoa vai' : `${n} pessoas vão`}</span>${meu ? `<span class="selo verde">${ic('ok', 15)}Você vai</span>` : ''}</div></div>`;

export const app = {
  inicio: (s) => fone(s, 'NUPDEC Pelotas', `
    <p class="grande">Voluntários e vizinhos cuidando de quem não pode sair sozinho.</p>
    <button class="bt largo" ${ir(s.aprovado ? 'app:ocorrencias' : s.enviouCadastro ? 'app:situacao' : 'app:cadastro')}>Quero ser voluntário</button>
    <p class="sec">A Defesa Civil confere e aprova o seu cadastro.</p>
    <button class="bt sec2 largo" ${ir('app:pessoa')}>Cadastrar alguém que precisa de ajuda</button>
    <p class="sec">Um idoso, acamado ou pessoa com deficiência que não usa celular. Não precisa ser voluntário.</p>`,
    { rodape: '<p class="sec">Em emergência, ligue 199 (Defesa Civil).</p>' }),
  cadastro: (s) => fone(s, 'Ser voluntário', `
    ${campo('Seu nome', 'Carla')}${campo('Telefone para contato', '(53) 9XXXX-0005')}
    <div class="campo"><span class="rot">Onde você mora</span><div class="cx lin">${ic('local', 20)}Barro Duro</div></div>
    <p class="sec">Achamos a zona pela localização do celular.</p>`,
    { volta: 'app:inicio', rodape: `<button class="bt largo" ${fazer('cadastrar')}>Enviar cadastro</button>` }),
  situacao: (s) => s.recusado ? fone(s, 'Seu cadastro', `
    <div class="estado">${ic('alerta', 40)}<b>Cadastro não aprovado</b><span>Motivo: não conseguimos confirmar o seu telefone.</span></div>`,
    { volta: 'app:inicio', rodape: `<button class="bt largo" ${ir('app:cadastro')}>Corrigir e enviar de novo</button>` }) : fone(s, 'Seu cadastro', s.aprovado ? `
    <div class="estado verde">${ic('ok', 40)}<b>Cadastro aprovado</b><span>Você já pode ver as ocorrências.</span></div>` : `
    <div class="estado">${ic('relogio', 40)}<b>Aguardando a Defesa Civil</b><span>Seu cadastro foi recebido às 10h02. Você não precisa fazer mais nada.</span></div>`,
    { volta: 'app:inicio', rodape: s.aprovado ? `<button class="bt largo" ${ir('app:ocorrencias')}>Ver ocorrências</button>` : '' }),
  ocorrencias: (s) => !s.chamadoNovo ? fone(s, 'Ocorrências', `
    <div class="estado">${ic('casa', 40)}<b>Nenhuma visita agora</b><span>Quando a Defesa Civil abrir um chamado, as casas aparecem aqui.</span></div>`, { volta: 'app:inicio' }) : fone(s, 'Ocorrências', `
    <div class="lin entre"><b>${s.neusa ? 7 : 6} salvas no celular</b><span class="sec">às 12h40</span></div>
    <h4>Checagem pós-temporal: Barro Duro</h4>
    ${cartao('Dona Maria', 80, 'Mora sozinha, anda de bengala', 'Rua Fictícia, 101', s.interesse ? 1 : 0, s.interesse, 'app:detalhe')}
    ${s.neusa ? cartao('Dona Neusa', 84, 'Mora sozinha, anda com dificuldade', 'Casa dos fundos', 0, false) : ''}
    ${cartao('Seu Pedro', 77, 'Acamado, mora com a filha', 'Rua Fictícia, 102', 4, false)}<p class="sec">E mais 4 pessoas</p>`,
    { volta: 'app:inicio', rodape: s.fila ? `<button class="bt largo" ${ir('app:fila')}>1 relato esperando sinal</button>` : `<button class="bt sec2 largo" ${fazer('nada')}>Atualizar lista</button>` }),
  detalhe: (s) => fone(s, 'Dona Maria', `
    <p class="grande">80 anos. Mora sozinha e anda de bengala.</p>
    <div class="item">${ic('local')}<span>Rua Fictícia, 101<br><span class="sec">Barro Duro</span></span></div>
    <div class="item">${ic('relogio')}<span>Pode ir a partir das 12h30<br><span class="sec">Antes disso ainda há risco de temporal</span></span></div>
    <div class="item">${ic('pessoas')}<span>${s.interesse ? '1 pessoa vai (você)' : 'Ninguém vai ainda'}<br><span class="sec">Escolha quem tem menos gente indo</span></span></div>`,
    { volta: 'app:ocorrencias', rodape: s.interesse
      ? `<button class="bt largo" ${ir('app:relato')}>Cheguei, registrar visita</button><button class="bt liso largo" ${fazer('desistir')}>Não vou mais</button>`
      : `<button class="bt largo" ${fazer('interesse')}>Eu vou</button><p class="sec">Se não puder ir, é só desmarcar.</p>` }),
  relato: (s) => fone(s, 'Visita à Dona Maria', `
    <button class="captura ${s.foto ? 'feito' : ''}" ${fazer('foto')}>${s.foto ? '<span class="foto"></span>' : ic('foto', 34)}<span><b>${s.foto ? 'Foto pronta' : 'Tirar foto'}</b><br><span class="sec">${s.foto ? 'Toque para trocar' : 'Da casa ou do problema'}</span></span></button>
    <button class="captura ${s.audio ? 'feito' : ''}" ${fazer('audio')}>${ic(s.audio ? 'tocar' : 'mic', 34)}<span><b>${s.audio ? 'Áudio pronto, 14 s' : 'Gravar áudio'}</b><br><span class="sec">${s.audio ? 'Toque para gravar de novo' : 'Conte como a pessoa está e o que falta'}</span></span></button>
    ${campo('Quer escrever algo? (opcional)', '', 'Ex.: portão dos fundos está aberto')}`,
    { volta: 'app:detalhe', rodape: `<button class="bt largo ${s.foto || s.audio ? '' : 'inativo'}" ${fazer('salvar')}>Salvar visita</button>` }),
  fila: (s) => fone(s, 'Envio', s.fila ? `
    <div class="estado amarelo">${ic('semsinal', 40)}<b>1 relato esperando sinal</b><span>Está guardado neste celular. Enviamos sozinho quando o sinal voltar.</span></div>
    <div class="cartao"><b class="nome">Dona Maria</b><div class="sec">Foto e áudio de 14 s, às 12h41</div></div>` : `
    <div class="estado verde">${ic('ok', 40)}<b>Relato enviado</b><span>A Defesa Civil já recebeu.</span></div>
    <div class="cartao"><span class="sec">A IA entendeu assim:</span><b class="nome">Precisa de ajuda: remédio</b><div>Se estiver errado, não se preocupe: a Defesa Civil ouve o seu áudio.</div></div>`,
    { volta: 'app:ocorrencias', rodape: s.fila ? `<button class="bt sec2 largo" ${fazer('sinal')}>Tentar agora</button>` : `<button class="bt largo" ${ir('app:ocorrencias')}>Voltar às ocorrências</button>` }),
  pessoa: (s) => fone(s, 'Quem precisa de ajuda', `
    ${campo('Nome da pessoa', 'Neusa')}<div class="duas">${campo('Idade', '84')}${campo('Contato de alguém', '(53) 9XXXX-0113')}</div>
    ${opcoes('Marque o que for verdade', ['Mora sozinha', 'Anda com dificuldade', 'Acamada', 'Tem deficiência'], ['Mora sozinha', 'Anda com dificuldade'])}
    ${opcoes('Você é', ['Família', 'Vizinho', 'Voluntário'], ['Vizinho'])}
    <div class="campo"><span class="rot">Onde ela mora</span><div class="cx lin">${ic('local', 20)}Estou na casa dela agora</div></div>`,
    { volta: 'app:inicio', rodape: `<button class="bt largo" ${fazer('neusa')}>Cadastrar</button>` }),
  protocolo: (s) => fone(s, 'Cadastro feito', `
    <div class="estado verde">${ic('ok', 40)}<b>Dona Neusa está na lista do Barro Duro</b><span>Quando houver um chamado na zona, um voluntário poderá ir até ela.</span></div>
    <div class="proto"><span>Protocolo</span><b>NP-0013</b></div>`,
    { volta: 'app:inicio', rodape: `<button class="bt largo" ${ir('app:inicio')}>Concluir</button>` }),
};

/* ---------- painel da Defesa Civil ---------- */
const menu = [['voluntarios', 'Voluntários'], ['alertas', 'Avisos e mapa'], ['chamados', 'Chamados']];
const mesa = (s, ativo, titulo, corpo, acao = '') => `<div class="mesa"><nav><b class="logo">NUPDEC<br>Pelotas</b>
  ${menu.map(([id, r]) => `<a class="${id === ativo ? 'on' : ''}" ${ir('painel:' + id)}>${r}${id === 'voluntarios' && s.enviouCadastro && !s.aprovado ? '<em>1</em>' : ''}${id === 'chamados' && s.recebido && !s.concluida ? '<em>1</em>' : ''}</a>`).join('')}
  <a class="fim" ${ir('painel:publica')}>Página pública</a></nav>
  <main><div class="topo"><h3>${titulo}</h3>${acao}</div>${corpo}</main></div>`;
const mapa = (s) => `<div class="mapa"><svg viewBox="0 0 560 400" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Mapa esquemático das zonas">
  <rect class="terra" width="560" height="400"/><path class="agua" d="M470 0C430 90 500 150 440 230S360 330 300 400H560V0z"/>
  <path class="rua" d="M0 110L450 60M0 250L420 210M0 340L330 320M120 0L150 400M290 0L270 400"/>
  <path class="zona" d="M60 130L250 110 265 270 75 290z"/><path class="zona" d="M300 60L440 50 425 205 310 200z"/>
  ${[[110, 170], [150, 230], [205, 150], [225, 225], [100, 250], [180, 190], ...(s.neusa ? [[140, 145]] : []), [330, 90], [370, 75], [405, 110], [345, 150], [390, 170], [325, 185]].map(([x, y]) => `<circle class="pt" cx="${x}" cy="${y}" r="7"/>`).join('')}
  <text x="84" y="315">Barro Duro</text><text x="315" y="230">Laranjal</text></svg></div>`;

export const painel = {
  voluntarios: (s) => mesa(s, 'voluntarios', 'Voluntários', `
    ${s.aprovado ? '' : s.enviouCadastro ? `<section class="destaque"><div><b class="nome">Carla quer ser voluntária</b><div>Barro Duro, (53) 9XXXX-0005. Pedido às 10h02.</div></div>
    <div class="lin"><button class="bt sec2" ${fazer('recusar')}>Recusar</button><button class="bt" ${fazer('aprovar')}>Aprovar</button></div></section>` : '<section class="destaque vazio">Nenhum cadastro esperando. Os pedidos feitos no app aparecem aqui.</section>'}
    <table><tr><th>Nome</th><th>Zona</th><th>Contato</th><th>Situação</th></tr>
    ${[...(s.aprovado ? [['Carla', 'Barro Duro', '0005']] : []), ['Ana', 'Barro Duro', '0001'], ['Bruno', 'Barro Duro', '0002'], ['Diego', 'Barro Duro', '0003'], ['Elisa', 'Laranjal', '0004']].map(([n, z, c]) => `<tr><td><b>${n}</b></td><td>${z}</td><td>(53) 9XXXX-${c}</td><td><span class="selo verde">${ic('ok', 15)}Aprovado</span></td></tr>`).join('')}</table>`),
  alertas: (s) => mesa(s, 'alertas', 'Avisos e mapa', `<div class="dois"><div>
    <section class="aviso"><div class="lin">${ic('alerta', 28)}<b class="nome">Tempestade: perigo</b></div><div>Hoje, da 0h às 12h. Ventos de 60 a 100 km/h e granizo.</div>
      <div class="sec">Fonte: INMET (dados de exemplo)</div><button class="bt" ${ir('painel:abrir')}>Abrir chamado deste aviso</button></section>
    <section class="bloco"><span class="sec">Nível do canal às 9h45</span><div class="num">1,42 m</div><div class="sec">Dados de exemplo</div></section></div>
    <div>${mapa(s)}<div class="sec leg"><span class="pt2"></span>Pessoa cadastrada. Barro Duro: ${s.neusa ? 7 : 6}. Laranjal: 6.</div></div></div>`),
  abrir: (s) => mesa(s, 'alertas', 'Abrir chamado', `<p class="sec">Preenchido a partir do aviso do INMET. Confira antes de abrir: a decisão é sua.</p><div class="dois form"><div>
    ${opcoes('Tipo', ['Retirada antecipada (enchente)', 'Checagem depois do temporal'], ['Checagem depois do temporal'])}
    ${campo('Título', 'Checagem pós-temporal: Barro Duro')}${opcoes('Zonas', ['Barro Duro', 'Laranjal'], ['Barro Duro'])}${campo('Liberar visitas a partir de', '13/12/2026, 12h30')}</div>
    <section class="bloco"><b class="nome">O que vai acontecer</b><p><b>${s.neusa ? 7 : 6} ocorrências</b>, uma para cada pessoa cadastrada no Barro Duro.</p><p><b>${s.aprovado ? 5 : 4} voluntários aprovados</b> poderão ver a lista e escolher onde ir.</p><p>Visitas só depois das 12h30, quando o risco passar.</p><button class="bt largo" ${fazer('abrir')}>Abrir chamado</button></section></div>`),
  chamados: (s) => !s.chamadoNovo ? mesa(s, 'chamados', 'Chamados', `<section class="destaque vazio">Nenhum chamado aberto.<button class="bt peq" ${ir('painel:alertas')}>Ver avisos</button></section>`) : mesa(s, 'chamados', 'Checagem pós-temporal: Barro Duro', `
    <div class="nums"><div><b>${s.neusa ? 7 : 6}</b>pessoas para checar</div><div><b>${s.recebido && !s.concluida ? 1 : 0}</b>relato para ler</div><div><b>${s.concluida ? 1 : 0}</b>concluída</div></div>
    <table><tr><th>Pessoa</th><th>Condição</th><th>Quem vai</th><th>Situação</th><th></th></tr>
    <tr class="${s.recebido && !s.concluida ? 'novo' : ''}"><td><b>Maria, 80</b></td><td>Sozinha, bengala</td><td>${s.interesse ? '1' : 'Ninguém'}</td><td>${s.concluida ? `<span class="selo verde">${ic('ok', 15)}Concluída</span>` : s.recebido ? `<span class="selo laranja">Precisa de ajuda</span>` : '<span class="selo">Sem relato</span>'}</td><td>${s.recebido ? `<button class="bt peq" ${ir('painel:detalhe')}>${s.concluida ? 'Ver' : 'Ler relato'}</button>` : ''}</td></tr>
    ${s.neusa ? '<tr><td><b>Neusa, 84</b></td><td>Sozinha, mobilidade reduzida</td><td>Ninguém</td><td><span class="selo">Sem relato</span></td><td></td></tr>' : ''}
    <tr><td><b>Pedro, 77</b></td><td>Acamado</td><td>4</td><td><span class="selo">Sem relato</span></td><td></td></tr></table>
    <p class="sec">Mais 4 pessoas nesta zona.</p>`),
  detalhe: (s) => mesa(s, 'chamados', 'Maria, 80 anos', `<div class="dois"><div>
    <div class="fotona"><span>Foto de Carla às 12h41 (imagem ilustrativa)</span></div>
    <div class="player">${ic('tocar', 24)}<i></i><span>0:14</span></div>
    <section class="bloco"><span class="sec">Transcrição do áudio</span><p>“Cheguei na casa da Dona Maria, ela está bem, mas caiu uma árvore no pátio, a luz está cortada e ela está sem o remédio da pressão, precisa que alguém traga hoje”</p></section></div>
    <div><section class="ia"><b>A IA sugere</b><div class="nome">Precisa de ajuda: remédio</div><p>Idosa bem, árvore caída no pátio, sem luz e sem o remédio da pressão.</p><div class="sec">1 pessoa no local. Sem urgência mencionada.</div></section>
    ${s.concluida ? `<section class="bloco"><span class="selo verde">${ic('ok', 15)}Concluída</span><p><b>Encaminhamento:</b> UBS leva o remédio hoje. Equipe remove a árvore.</p></section>` : `${campo('Encaminhamento da Defesa Civil', 'UBS leva o remédio hoje. Equipe remove a árvore.')}<button class="bt largo" ${fazer('concluir')}>Concluir ocorrência</button>`}</div></div>`,
    `<button class="bt sec2 peq" ${ir('painel:chamados')}>Voltar ao chamado</button>`),
  publica: (s) => `<div class="mesa pub"><header><b class="logo">NUPDEC Pelotas</b><a ${ir('painel:voluntarios')}>Entrar (Defesa Civil)</a></header>
    <div class="capa"><h2>Quando a água sobe ou o temporal passa, um vizinho bate na porta de quem precisa.</h2><div><p>O NUPDEC é um grupo de voluntários da própria comunidade, capacitado pela Defesa Civil.</p><button class="bt" ${fazer('participar')}>Quero participar</button></div></div>
    <div class="nums"><div><b>${s.aprovado ? 5 : 4}</b>voluntários aprovados</div><div><b>${s.neusa ? 13 : 12}</b>pessoas cadastradas</div><div><b>${s.chamadoNovo ? 1 : 0}</b>${s.chamadoNovo ? 'chamado aberto' : 'chamados abertos'}</div><div><b>${s.concluida ? 1 : 0}</b>${s.concluida ? 'ocorrência atendida' : 'ocorrências atendidas'}</div></div>
    <div class="dois"><table><tr><th>Zona</th><th>Voluntários</th><th>Pessoas</th></tr><tr><td>Barro Duro</td><td>${s.aprovado ? 4 : 3}</td><td>${s.neusa ? 7 : 6}</td></tr><tr><td>Laranjal</td><td>1</td><td>6</td></tr></table>
    <section><b class="nome">Como participar</b><p>Cadastre-se no app, espere a aprovação da Defesa Civil e escolha onde ajudar.</p><p class="sec">Esta página mostra só totais. Nomes e endereços nunca aparecem aqui. Números de exemplo.</p></section></div></div>`,
};
