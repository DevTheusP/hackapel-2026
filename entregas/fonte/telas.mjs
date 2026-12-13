// Fonte única das telas. Usada no wireframe, no UX/Design e no mockup navegável.
// Pessoas, contatos e números são fictícios (mesmos dados de geral/docs/mock/).
export const inicial = () => ({
  app: 'inicio', painel: 'voluntarios', sinal: true, aprovado: false, enviouCadastro: false,
  interesse: false, video: false, fila: 0, recebido: false, concluida: false,
  neusa: false, chamadoNovo: false, recusado: false,
});

const I = {
  voltar: 'M15 5l-7 7 7 7', sinal: 'M2 9a15 15 0 0 1 20 0M5.5 13a10 10 0 0 1 13 0M9 16.5a5 5 0 0 1 6 0M12 20h.01',
  semsinal: 'M3 3l18 18M2 9a15 15 0 0 1 5-3M11 5a15 15 0 0 1 11 4M5.5 13a10 10 0 0 1 4-2.300M15 11.500a10 10 0 0 1 3.500 1.500M9 16.500a5 5 0 0 1 6 0M12 20h.01',
  pessoas: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.500a4 4 0 0 1 0 7M18 14.500a7 7 0 0 1 4 6.500',
  casa: 'M3 11l9-8 9 8M5 9.500V21h14V9.500M10 21v-6h4v6', video: 'M3 7h12v10H3zM15 10l6-3v10l-6-3z',
  local: 'M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  ok: 'M4 12.500l5.500 5.500L20 6.500', alerta: 'M12 3L2 20h20zM12 10v4M12 17h.01', relogio: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2', tocar: 'M7 4l13 8-13 8z',
};
export const ic = (n, t = 22) => `<svg class="ic" width="${t}" height="${t}" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
const ir = (d) => `data-ir="${d}"`;
const fazer = (d) => `data-fazer="${d}"`;
const campo = (rot, val, dica = '') => `<div class="campo"><span class="rot">${rot}</span><div class="cx">${val || `<i>${dica}</i>`}</div></div>`;
const obr = (rot) => `${rot} <b class="obr">*</b>`;
// Endereço igual ao app: GPS em cima preenche os campos; CEP conferido no ViaCEP
const endereco = (rua, num, bairro, extra = '') => `<button class="bt sec2 largo">${ic('local', 18)} Usar minha localização atual</button>
    <div class="duas">${campo(obr('CEP'), '96000-000')}${campo(obr('Número'), num)}</div>${campo(obr('Rua'), rua)}
    <div class="duas">${campo('Compl.', extra)}${campo(obr('Bairro'), bairro)}</div>`;
// As 4 condições fixas, com ✓ ou ✕ (as mesmas no app e no painel)
const etiquetas = (marcadas) => `<div class="lin" style="flex-wrap:wrap;gap:5px">${['Acamada', 'Pouca mobilidade', 'Sozinha', 'Deficiência'].map((e) => `<span class="selo">${marcadas.includes(e) ? '✓' : '✕'} ${e}</span>`).join('')}</div>`;
const opcoes = (rot, lista, marcadas) => `<div class="campo"><span class="rot">${rot}</span><div class="ops">${lista.map((o) => `<span class="op ${marcadas.includes(o) ? 'on' : ''}">${marcadas.includes(o) ? ic('ok', 15) : ''}${o}</span>`).join('')}</div></div>`;

/* ---------- app do voluntário ---------- */
const fone = (s, titulo, corpo, { volta, rodape = '' } = {}) => `<div class="fone">
  <div class="rede ${s.sinal ? '' : 'off'}" ${fazer('sinal')}>${ic(s.sinal ? 'sinal' : 'semsinal', 17)}<span>${s.sinal ? 'Online' : s.wire ? 'Sem sinal' : 'Sem sinal · guardado no celular'}</span></div>
  <div class="barra">${volta ? `<button class="volta" aria-label="Voltar" ${ir(volta)}>${ic('voltar')}</button>` : ''}<h3>${titulo}</h3></div>
  <div class="corpo">${corpo}</div>${rodape ? `<div class="rodape">${rodape}</div>` : ''}</div>`;

const cartao = (nome, idade, motivo, end, n, meu, destino, prio = '', marcadas = []) => `<div class="cartao" ${destino ? ir(destino) : ''}>
  <div class="lin entre"><b class="nome">${nome} · ${idade} anos</b></div>
  ${prio ? `<span class="selo ${prio === 'Prioridade máxima' ? 'laranja' : 'amarelo'}">${prio.toUpperCase()}</span>` : ''}<div>${motivo}</div>${etiquetas(marcadas)}<div class="sec">${end}</div>
  <div class="lin entre"><span class="conta ${n === 0 ? 'zero' : ''}">${ic('pessoas', 18)}${n === 0 ? 'Ninguém vai ainda' : n === 1 ? '1 pessoa vai' : `${n} pessoas vão`}</span>${meu ? `<span class="selo verde">${ic('ok', 15)}Você vai</span>` : ''}</div></div>`;

export const app = {
  inicio: (s) => fone(s, 'FarolPel', `
    <p class="grande">Voluntários e vizinhos cuidando de quem não consegue pedir ajuda.</p>
    <h4>Para voluntários</h4>
    <button class="bt azul largo" ${ir(s.aprovado ? 'app:chamados' : s.enviouCadastro ? 'app:situacao' : 'app:cadastro')}>Quero ser voluntário</button>
    <button class="bt sec2 largo" ${ir(s.aprovado ? 'app:chamados' : 'app:cadastro')}>Já sou voluntário</button>
    <div class="cartao"><b>Conhece alguém que precisa?</b><span class="sec">Idoso sozinho, acamado ou PcD. Não precisa ser voluntário.</span>
      <button class="bt sec2 largo" ${ir('app:pessoa')}>Cadastrar alguém que precisa</button></div>`,
    { rodape: '<p class="sec">Em emergência, ligue 199 (Defesa Civil), 193 ou 192.</p>' }),
  cadastro: (s) => fone(s, 'Quero ser voluntário', `
    <h4>Seus dados</h4>
    ${campo(obr('Nome'), 'Carla')}${campo(obr('CPF'), 'XXX.XXX.XXX-XX')}${campo(obr('Telefone com DDD'), '(53) 99999-0005')}${campo(obr('Senha (mín. 8)'), '••••••••')}
    <p class="sec">Rolando: endereço e termos. * campo obrigatório.</p>`,
    { volta: 'app:inicio', rodape: `<button class="bt sec2 largo" ${ir('app:endereco')}>Continuar ↓</button>` }),
  endereco: (s) => fone(s, 'Onde você mora', `
    ${endereco('Rua Gonçalves Chaves', '1200', 'Centro')}
    <div class="campo"><div class="cx lin">☐ Li e aceito os termos · <u>Ler os termos</u></div></div>
    <p class="sec">Erro com o nome do campo: “Corrija o campo CPF: os números não batem”.</p>`,
    { volta: 'app:cadastro', rodape: `<button class="bt largo" ${fazer('cadastrar')}>Enviar cadastro</button>` }),
  termos: (s) => fone(s, 'Termos de uso', `
    <div class="quadro" style="flex:1;min-height:420px"></div>
    <p class="sec">Texto completo dos termos e da LGPD, rolando.</p>`,
    { volta: 'app:endereco', rodape: `<p class="sec">Chegou ao fim? Confirme para liberar o aceite.</p><button class="bt largo" ${ir('app:endereco')}>Li os termos</button>` }),
  situacao: (s) => fone(s, 'Minha conta', `
    <h4>Seus dados</h4>
    <div class="lista-dados">
      <div class="dado-lin"><small>Situação do cadastro</small>${s.recusado ? `<span class="selo laranja">${ic('alerta', 15)}Cadastro não aprovado</span>` : s.aprovado ? `<span class="selo verde">${ic('ok', 15)}Cadastro aprovado</span>` : `<span class="selo azul">${ic('relogio', 15)}Aguardando a Defesa Civil</span>`}</div>
      <div class="dado-lin"><small>Nome</small><b>Carla</b></div>
      <div class="dado-lin"><small>Telefone · Zona</small><b>(53) 99999-0005 · Barro Duro</b></div>
    </div>
    ${s.recusado ? '<p class="sec">Motivo: não conseguimos confirmar o seu telefone.</p>' : !s.aprovado ? '<p class="sec">Seu cadastro foi recebido. Assim que for aprovado, os chamados aparecem aqui.</p>' : ''}
    <button class="bt sec2 largo" ${ir('app:inicio')}>Sair da conta</button>
    <div class="div-sep"><span class="sec">Apaga dados pessoais; relatos ficam sem seu nome.</span><span class="perigo-txt">Sair da plataforma</span></div>`,
    { volta: s.aprovado ? 'app:chamados' : 'app:inicio', rodape: s.aprovado ? `<button class="bt azul largo" ${ir('app:chamados')}>Ver os chamados</button>` : s.recusado ? `<button class="bt largo" ${ir('app:cadastro')}>Corrigir e enviar de novo</button>` : '' }),
  chamados: (s) => !s.chamadoNovo ? fone(s, 'Chamados', `
    <div class="estado">${ic('casa', 40)}<b>Nenhuma busca ativa agora</b><span>Quando chegar um chamado perto de pessoas cadastradas, as casas aparecem aqui.</span></div>`, { volta: 'app:inicio' }) : fone(s, 'Chamados', `
    <div class="lin entre"><b>${s.neusa ? 6 : 5} salvos offline</b><span class="sec">Sua zona e sem ninguém indo primeiro</span></div>
    <h4>${s.interesse ? 'Você vai' : 'Buscas ativas'}</h4>
    ${cartao('Seu Pedro', 77, 'Falta de luz', 'Rua das Garças, 54 · Laranjal', 0, false, 'app:detalhe', 'Prioridade máxima', ['Acamada'])}
    ${cartao('Dona Maria', 80, 'Falta de luz', 'Rua dos Juncos, 128 · Laranjal', s.interesse ? 1 : 0, s.interesse, 'app:detalhe', s.interesse ? '' : 'Prioridade alta', ['Pouca mobilidade', 'Sozinha'])}
    ${s.neusa ? cartao('Dona Neusa', 84, 'Falta de luz', 'Casa dos fundos · Laranjal', 0, false, '', '', ['Pouca mobilidade', 'Sozinha']) : ''}`,
    { volta: 'app:inicio', rodape: s.fila ? `<button class="bt largo" ${ir('app:fila')}>Sem sinal · 1 item guardado</button>` : `<button class="bt sec2 largo" ${ir('app:situacao')}>Minha conta</button>` }),
  detalhe: (s) => fone(s, 'Dona Maria, 80 anos', `
    <div class="lin"><span class="selo ${s.interesse ? 'verde' : 'laranja'}">${s.interesse ? 'Você vai' : 'Ninguém vai ainda'}</span><span class="selo azul">Não pediu ajuda</span></div>
    <div class="cartao"><b>Antes de bater na porta</b><div>Anda de bengala; remédio de pressão todo dia.</div>${etiquetas(['Pouca mobilidade', 'Sozinha'])}</div>
    <div class="cartao"><b>Onde</b><div>Rua dos Juncos, 128 · Laranjal</div><div class="lin"><button class="bt sec2 peq" style="flex:1" ${fazer('nada')}>Abrir no mapa</button><button class="bt sec2 peq" style="flex:1" ${fazer('nada')}>Ligar para o apoio</button></div><div class="sec">Ligue para o apoio antes de ir. Se ninguém atender, vá até a casa.</div></div>
    <p class="sec">Por que esta visita: Queda de energia no Laranjal</p>`,
    { volta: 'app:chamados', rodape: s.interesse
      ? `<button class="bt azul largo" ${ir('app:relato')}>Cheguei: registrar a visita</button><div class="lin"><button class="bt sec2 peq" style="flex:1" ${fazer('nada')}>Ninguém atendeu</button><button class="bt sec2 peq" style="flex:1" ${fazer('desistir')}>Não vou mais</button></div>`
      : `<button class="bt largo" ${fazer('interesse')}>Eu vou</button><p class="sec">Se ninguém abrir, registre “Ninguém atendeu” (visita inconclusiva).</p>` }),
  relato: (s) => fone(s, 'Registrar a visita', `
    <div class="cam-box" ${fazer('video')}>
      <span class="cam-rec"><i></i>${s.video ? 'gravado 0:21 / 1:00' : 'gravando 0:00 / 1:00'}</span>
      <span style="font-size:14.5px;opacity:.92">${s.video ? 'Prévia 480p pronta · GPS capturado em segundo plano' : 'Mostre a casa e conte como a pessoa está, quem está junto e o que falta.'}</span>
      <span class="cam-bt ${s.video ? 'stop' : ''}"><i></i></span>
      <span style="font-size:13.5px;opacity:.85">${s.video ? 'Toque para regravar' : 'Toque para gravar · ou escreva em vez de gravar'}</span>
    </div>
    ${campo('Texto (vale sozinho como registro)', '', 'Ex.: árvore caída no pátio, sem remédio de pressão')}
    ${opcoes('Como foi a visita?', ['Resolvido', 'Não resolvido: encaminhar à Defesa Civil', 'Inconclusivo: não consegui ver a pessoa'], ['Não resolvido: encaminhar à Defesa Civil'])}
    <p class="sec">Funciona sem sinal. O registro sobe sozinho quando a internet volta.</p>`,
    { volta: 'app:detalhe', rodape: `<button class="bt largo ${s.video ? '' : 'inativo'}" ${fazer('salvar')}>Salvar registro</button>` }),
  fila: (s) => fone(s, s.fila ? 'O que falta enviar' : 'Envios', s.fila ? `
    <p class="sec">Fica guardado no celular e sobe sozinho quando o sinal voltar.</p>
    <div class="cartao"><div class="lin entre"><span class="selo amarelo">${ic('semsinal', 15)}Esperando sinal</span><span class="sec">12h41</span></div>
      <b class="nome">Busca ativa: Dona Maria</b><div class="sec">Relato em vídeo · 21 s (2,4 MB)</div></div>
    <div class="cartao"><div class="lin entre"><span class="selo laranja">${ic('alerta', 15)}Não aceito</span><span class="sec">12h10</span></div>
      <b>Busca ativa: Osvaldo</b><div class="sec">Vídeo passou de 10 MB. Apague e grave mais curto.</div>
      <div class="lin"><button class="bt sec2 peq" style="flex:1" ${fazer('nada')}>Tentar de novo</button><button class="bt liso peq" style="flex:1" ${fazer('nada')}>Apagar</button></div></div>` : `
    <div class="estado verde">${ic('ok', 40)}<b>Tudo enviado</b><span>Todos os seus relatos e registros já chegaram à Defesa Civil.</span></div>
    <div class="cartao"><div class="lin entre"><span class="selo verde">${ic('ok', 15)}Enviado</span><span class="sec">API 202</span></div>
      <b class="nome">Dona Maria · Busca ativa</b><div class="sec">Registro da visita: não resolvido, encaminhado à Defesa Civil.</div></div>`,
    { volta: 'app:chamados', rodape: s.fila ? `<button class="bt sec2 largo" ${fazer('sinal')}>Simular volta do sinal</button>` : `<button class="bt azul largo" ${ir('app:chamados')}>Voltar aos chamados</button>` }),
  pessoa: (s) => fone(s, 'Cadastrar morador', `
    ${campo(obr('Nome da pessoa'), 'Neusa')}<div class="duas">${campo('Idade', '84')}${campo(obr('CPF'), 'XXX.XXX.XXX-XX')}</div>
    ${opcoes('Como ela está', ['Sozinha', 'Pouca mobilidade', 'Acamada', 'Deficiência'], ['Sozinha', 'Pouca mobilidade'])}
    ${campo('Cuidados importantes', '', 'Ex.: anda de bengala')}
    <p class="sec">Rolando: endereço, apoio e termos. Sem login.</p>`,
    { volta: 'app:inicio', rodape: `<button class="bt sec2 largo" ${ir('app:pessoaEndereco')}>Continuar ↓</button>` }),
  pessoaEndereco: (s) => fone(s, 'Onde ela mora', `
    ${endereco('Rua dos Juncos', '140', 'Laranjal', 'fundos')}
    <h4>Apoio (opcional)</h4><div class="duas">${campo('Nome', 'Rosane')}${campo('Telefone', '(53) 99999-0113')}</div>
    <div class="campo"><div class="cx lin">☑ Li e aceito os termos</div></div>`,
    { volta: 'app:pessoa', rodape: `<button class="bt largo" ${fazer('neusa')}>Enviar cadastro</button>` }),
  protocolo: (s) => fone(s, 'Cadastro feito', `
    <div class="estado verde">${ic('ok', 40)}<b>Cadastro da Dona Neusa enviado</b><span>A Defesa Civil confere e aprova. Depois, quando houver um chamado perto da casa dela, um voluntário vai até lá.</span></div>
    <div class="proto"><span>Protocolo</span><b>NP-0013</b></div>`,
    { volta: 'app:inicio', rodape: `<button class="bt azul largo" ${ir('app:inicio')}>Concluir</button>` }),
};

const topoPub = (ativo) => `<header><b class="logo">FarolPel · Pelotas</b><div class="links">${['Início', 'Transparência', 'Participar'].map((l) => `<span${l === ativo ? ' style="font-weight:700;text-decoration:underline"' : ''}>${l}</span>`).join('')}</div></header>`;

/* ---------- painel da Defesa Civil (barra superior fiel ao Figma 4.1 + U4–U9) ---------- */
const menu = [
  ['chamados', 'Chamados'],
  ['voluntarios', 'Voluntários'],
  ['pessoas', 'Moradores'],
  ['mapa', 'Mapa'],
  ['alertas', 'Alertas'],
];
const mesa = (s, ativo, titulo, corpo, acao = '') => `<div class="mesa"><nav><b class="logo">FarolPel</b>
  ${menu.map(([id, r]) => `<a class="${id === ativo ? 'on' : ''}" ${ir('painel:' + id)}>${r}${id === 'pessoas' && s.moradorPendente ? '<em>1</em>' : ''}${id === 'voluntarios' && s.enviouCadastro && !s.aprovado ? '<em>1</em>' : ''}${id === 'chamados' && s.recebido && !s.concluida ? '<em>1</em>' : ''}</a>`).join('')}
  <a class="fim">Integrações</a><a>Configurações</a><a ${ir('painel:publica')}>Página pública</a><a>Sair</a></nav>
  <main><div class="topo"><h3>${titulo}</h3>${acao}</div>${corpo}</main></div>`;
const mapa = (s) => `<div class="mapa"><svg viewBox="0 0 560 400" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Mapa esquemático das zonas e raio da busca ativa">
  <rect class="terra" width="560" height="400"/><path class="agua" d="M470 0C430 90 500 150 440 230S360 330 300 400H560V0z"/>
  <path class="rua" d="M0 110L450 60M0 250L420 210M0 340L330 320M120 0L150 400M290 0L270 400"/>
  <path class="zona" d="M60 130L250 110 265 270 75 290z"/><path class="zona" d="M300 60L440 50 425 205 310 200z"/>
  <circle cx="365" cy="128" r="58" fill="#ff7f0024" stroke="#c74b00" stroke-width="2.5" stroke-dasharray="6 4"/>
  ${[[110, 170], [150, 230], [205, 150], [225, 225], [100, 250], [180, 190], ...(s.neusa ? [[140, 145]] : []), [330, 90], [370, 75], [405, 110], [345, 150], [390, 170], [325, 185]].map(([x, y]) => `<circle class="pt" cx="${x}" cy="${y}" r="7"/>`).join('')}
  <text x="84" y="312">Barro Duro</text><text x="365" y="232" text-anchor="middle">Laranjal (raio por categoria)</text></svg></div>`;

export const painel = {
  voluntarios: (s) => mesa(s, 'voluntarios', 'Voluntários', `
    <div class="filtros"><div class="cx" style="flex:1"><i>Buscar por nome ou telefone…</i></div><div class="cx">Situação: Todas ▾</div><div class="cx">Zona: Todas ▾</div></div>
    ${s.aprovado ? '' : s.enviouCadastro ? `<section class="destaque"><div><b class="nome">Carla · Pendente (topo da lista)</b><div>Barro Duro · (53) 99999-0005 · Termos LGPD aceitos às 10h02.</div></div>
    <div class="lin"><button class="bt sec2 peq" ${fazer('recusar')}>Recusar (com motivo)</button><button class="bt peq" ${fazer('aprovar')}>Aprovar em 1 clique</button></div></section>` : '<section class="destaque vazio">Nenhum cadastro pendente. Novos pedidos aparecem no topo com contador no menu.</section>'}
    <table><tr><th>Nome</th><th>Zona</th><th>Contato</th><th>Situação</th></tr>
    ${[...(s.aprovado ? [['Carla', 'Barro Duro', '0005']] : []), ['Ana', 'Laranjal', '0001'], ['Bruno', 'Areal', '0002'], ['Diego', 'Centro', '0003'], ['Elisa', 'Fragata', '0004']].map(([n, z, c]) => `<tr><td><b>${n}</b></td><td>${z}</td><td>(53) 9XXXX-${c}</td><td><span class="selo verde">${ic('ok', 15)}Aprovado</span></td></tr>`).join('')}</table>`),
  alertas: (s) => mesa(s, 'alertas', 'Mapa, integrações e avisos', `<div class="dois"><div>
    <section class="aviso"><div class="lin">${ic('alerta', 26)}<b class="nome">Integração Central 199 · Falta de luz</b></div><div>Poste caído no Laranjal. Raio por categoria (falta de luz: 1.000 m; demo: 300 m → ${s.neusa ? 6 : 5} pessoas achadas).</div>
      <div class="sec">Webhook idempotente (POST /api/integracoes/chamados · token em hash)</div><button class="bt" ${ir('painel:abrir')}>Simular chamado e busca ativa</button></section>
    <section class="bloco"><span class="sec">Avisos oficiais (INMET · Pelotas · 4314407)</span><div class="nome">Fonte oficial ou “indisponível”</div><div class="sec">Nunca inventa aviso. Raio padrão por categoria: árvore 100 m, alagamento 300 m, vendaval 500 m, falta de luz 1.000 m.</div></section></div>
    <div>${mapa(s)}<div class="sec leg"><span class="pt2"></span>Pessoa vulnerável ativa · círculo laranja: busca ativa.</div></div></div>`),
  abrir: (s) => mesa(s, 'alertas', 'Disparar busca ativa', `<p class="sec">Chamados por webhook geram buscas ativas automaticamente (aprovação prévia opcional) e ordenam por risco à vida.</p><div class="dois form"><div>
    ${opcoes('Ação da busca ativa', ['Retirada antecipada (enchente)', 'Checagem pós-evento (tempestade)'], ['Checagem pós-evento (tempestade)'])}
    ${campo('Título', 'Queda de energia no Laranjal')}${campo('Raio (padrão por categoria)', '300 m neste chamado (falta de luz padrão: 1.000 m)')}${campo('Liberar visitas a partir de', '13/12/2026, 12h30')}</div>
    <section class="bloco"><b class="nome">O que vai acontecer</b><p><b>${s.neusa ? 6 : 5} buscas ativas</b>, uma por pessoa vulnerável ativa no raio (sem duplicar quem já tem busca aberta).</p><p><b>Prioridade automática (vida primeiro):</b> acamados em falta de luz e quem mora só sobem para o topo.</p><button class="bt largo" ${fazer('abrir')}>Criar chamado e buscas ativas</button></section></div>`),
  chamados: (s) => !s.chamadoNovo ? mesa(s, 'chamados', 'Chamados', `<section class="destaque vazio">Nenhum chamado aberto.<button class="bt peq" ${ir('painel:alertas')}>Ver integrações</button></section>`) : mesa(s, 'chamados', 'Fila de chamados e buscas ativas', `
    <p class="sec" style="margin-top:-8px">Ordem por risco à vida (regra auditável). Atualização = hora em que o voluntário salvou a visita no celular.</p>
    <div class="abas"><span class="aba ${s.recebido && !s.concluida ? 'on' : ''}">Encaminhados à Defesa Civil (${s.recebido && !s.concluida ? 1 : 0})</span><span class="aba ${!s.recebido && !s.concluida ? 'on' : ''}">Em campo (${s.interesse && !s.concluida ? 1 : 0})</span><span class="aba">Sem voluntário (${s.neusa ? 4 : 3})</span><span class="aba ${s.concluida ? 'on' : ''}">Encerrados (${s.concluida ? 1 : 0})</span><span class="aba">Todos (${s.neusa ? 7 : 6})</span></div>
    <table><tr><th>Chamado · prioridade ↓</th><th>Zona ↕</th><th>Abertura ↕</th><th>Atualização ↕</th><th>Situação ↕</th></tr>
    <tr class="${s.recebido && !s.concluida ? 'novo' : ''}" ${s.recebido ? ir('painel:detalhe') : ''}><td><b>Busca ativa: Maria</b> <span class="selo">80 anos</span><br><span class="sec">Falta de luz · Rua dos Juncos, 128</span><br><span class="selo amarelo">PRIORIDADE ALTA</span>${etiquetas(['Pouca mobilidade', 'Sozinha'])}</td><td>Laranjal</td><td>13 dez, 12h05</td><td>${s.recebido ? '13 dez, 12h41' : '—'}</td><td>${s.concluida ? `<span class="selo verde">${ic('ok', 15)}Concluído</span>` : s.recebido ? '<span class="selo laranja">Encaminhado</span>' : s.interesse ? '<span class="selo">1 a caminho</span>' : '<span class="selo">Aguardando</span>'}</td></tr>
    <tr><td><b>Busca ativa: Pedro</b> <span class="selo">77 anos</span><br><span class="sec">Falta de luz · Rua das Garças, 54</span><br><span class="selo laranja">PRIORIDADE MÁXIMA</span>${etiquetas(['Acamada'])}</td><td>Laranjal</td><td>13 dez, 12h05</td><td>—</td><td><span class="selo">Ninguém vai</span></td></tr></table>
    <p class="sec">O chamado de fora não aparece aqui: ele só gera as buscas ativas.</p>`),
  detalhe: (s) => mesa(s, 'chamados', 'Maria, 80 anos · Busca ativa', `<div class="dois"><div>
    <div class="video-box">
      <div class="video-top"><span>Vídeo de Carla · 480p · às 12h41</span><span>MP4 · 2,4 MB</span></div>
      <div class="video-play">${ic('tocar', 26)}</div>
      <div class="video-ctrl">${ic('tocar', 15)}<i></i><span>0:08 / 0:21</span></div>
    </div>
    <section class="bloco"><span class="sec">Texto de Carla</span><p>“Dona Maria está bem, mas caiu uma árvore no pátio, a luz está cortada e ela está sem o remédio da pressão, precisa que alguém traga hoje”</p></section>
    <section class="bloco"><span class="sec">Histórico de comentários (abaixo dos relatos)</span><div class="comentarios"><p><b>Sistema:</b> Busca ativa criada pela Central 199 (raio 300 m).</p></div></section></div>
    <div><section class="ia"><b>Carla marcou: não resolvido · 12h41</b><div class="nome">Encaminhado à Defesa Civil</div><p>Última atualização: 13 dez, 12h41 (hora em que a Carla salvou a visita).</p><div class="sec">Apoio: Rosa (vizinha) · (53) 90000-0101. Ligue antes de mandar alguém.</div></section>
    ${s.concluida ? `<section class="bloco"><span class="selo verde">${ic('ok', 15)}Concluído pela Defesa Civil</span><div class="comentarios"><p><b>Defesa Civil:</b> UBS acionada para levar o remédio hoje.</p></div><button class="bt azul peq" ${ir('painel:chamados')}>Voltar aos encaminhados</button></section>` : `${campo('Comentário', '', 'O que a Defesa Civil fez ou pede para a próxima visita')}<div class="lin" style="flex-wrap:wrap"><button class="bt peq" ${fazer('concluir')}>Concluir</button><button class="bt sec2 peq" ${fazer('concluir')}>Devolver aos voluntários</button></div>`}</div></div>`,
    `<button class="bt sec2 peq" ${ir('painel:chamados')}>Voltar aos chamados</button>`),
  pessoas: (s) => mesa(s, 'pessoas', 'Moradores fora do digital', `
    <div class="filtros"><div class="cx" style="flex:1"><i>Buscar por nome ou protocolo (ex.: NP-0013)…</i></div><div class="cx">Situação: Ativos e aguardando aprovação ▾</div></div>
    <section class="destaque"><div><b class="nome">Iracema · Aguardando aprovação (topo da lista)</b><div>79 anos · Rua dos Juncos, 140 · Laranjal · cadastrada pela vizinha</div></div>
    <button class="bt peq" ${fazer('nada')}>Aprovar cadastro</button></section>
    <p class="sec">“Aprovar cadastro” abre a revisão com todos os dados, o CPF e o ponto no mapa.</p>
    <table><tr><th>Pessoa</th><th>Protocolo</th><th>Visita atual</th><th>Contato</th><th>Ações (LGPD)</th></tr>
    <tr><td><b>Maria, 80</b><br><span class="sec">Rua dos Juncos, 128 · Laranjal</span></td><td>NP-0001</td><td><span class="selo ${s.concluida ? 'verde' : 'azul'}">${s.concluida ? 'Concluído' : 'Encaminhado'}</span><br><span class="sec">Abrir chamado</span></td><td><span style="color:var(--azul)">(53) 99999-0101</span></td><td><div class="lin"><button class="bt sec2 peq" ${fazer('nada')}>Inativar</button><button class="bt liso peq" ${fazer('nada')}>Excluir</button></div></td></tr>
    ${s.neusa ? '<tr><td><b>Neusa, 84</b><br><span class="sec">Casa dos fundos · Laranjal</span></td><td>NP-0013</td><td><span class="selo amarelo">Sem voluntário</span></td><td><span style="color:var(--azul)">(53) 99999-0113</span></td><td><div class="lin"><button class="bt sec2 peq">Inativar</button><button class="bt liso peq">Excluir</button></div></td></tr>' : ''}
    <tr><td><b>Pedro, 77</b><br><span class="sec">Rua das Garças, 54 · Laranjal</span></td><td>NP-0002</td><td><span class="selo laranja">Prioridade máxima</span></td><td><span style="color:var(--azul)">(53) 99999-0102</span></td><td><div class="lin"><button class="bt sec2 peq" ${fazer('nada')}>Inativar</button><button class="bt liso peq" ${fazer('nada')}>Excluir</button></div></td></tr></table>
    <p class="sec">“Ninguém atendeu” mantém a pessoa ativa. Só a Defesa Civil inativa (após confirmação) ou exclui definitivamente em cascata (LGPD).</p>`),
  inicio: () => `<div class="mesa pub">${topoPub('Início')}
    <div class="capa"><div><span class="selo">Defesa Civil de Pelotas</span><h2>Quando o alerta não chega pelo celular, o FarolPel chega na porta.</h2><p>Tem quem não usa celular: idosos, acamados, quem mora sozinho. Um voluntário do bairro vai até a casa, e a Defesa Civil fica sabendo como a pessoa está.</p><div class="lin"><button class="bt" ${ir('painel:participar')}>Quero ser voluntário</button><u>Como funciona</u></div></div>
    <div class="quadro" style="min-height:190px"></div></div>
    <section class="bloco"><b class="nome">Nem todo mundo recebe o alerta.</b> <span class="sec">Conectados × fora do digital (ilustração com figuras de pessoas) · dado com fonte do IBGE</span></section>
    <div class="nums"><div><b>Prevenir</b>vizinhos cadastram</div><div><b>Alertar</b>voluntário vai à porta</div><div><b>Responder</b>caso vai à Defesa Civil</div><div><b>Recuperar</b>todos veem o resultado</div></div>
    <section class="bloco"><b class="nome">Do chamado até a porta (6 passos)</b><p class="sec">1 Chega um alerta → 2 Achamos quem precisa → 3 Uma ligação antes → 4 A visita → 5 Como ficou → 6 A Defesa Civil age</p></section></div>`,
  participar: () => `<div class="mesa pub">${topoPub('Participar')}
    <div class="dois"><section class="bloco"><b class="nome">Seja voluntário em Pelotas.</b><p>1. Faça seu cadastro no app</p><p>2. Aguarde a aprovação da Defesa Civil</p><p>3. Escolha onde ajudar</p><button class="bt inativo">Baixar o app</button><span class="sec">Indisponível nesta versão</span></section>
    <section class="bloco"><b class="nome">Conhece alguém que não usa celular?</b><p>Familiar, vizinho ou apoio cadastra pelo app, sem conta. A Defesa Civil aprova o cadastro.</p><p class="sec">Termos e privacidade</p></section></div></div>`,
  publica: (s) => `<div class="mesa pub">${topoPub('Transparência')}
    <div class="nums"><div><b>12</b>voluntários aprovados</div><div><b>152</b>moradores fora do digital</div><div><b>30</b>visitas esperando</div><div><b>115</b>visitas feitas</div></div>
    <div class="dois"><section class="ia"><span class="sec">Resumo das visitas · escrito pela IA local, números conferidos pelo sistema</span><p>Das 115 visitas, 58 foram resolvidas na hora, 50 foram encaminhadas à Defesa Civil e em 7 o morador não foi encontrado.</p></section>
    <div class="quadro" style="min-height:150px;width:100%"></div></div>
    <div class="dois"><table><tr><th>Visitas por zona</th><th>Visitas</th></tr><tr><td>Laranjal</td><td>36</td></tr><tr><td>Centro</td><td>31</td></tr><tr><td>Areal</td><td>30</td></tr></table>
    <section class="bloco"><b class="nome">O que mais faltou nas casas</b><p class="sec">Barras: energia, abrigo, atendimento de saúde, outras. Sem nome, endereço ou vídeo.</p></section></div></div>`,
};
export { campo, obr, etiquetas, opcoes, fone, cartao, mesa, topoPub };
