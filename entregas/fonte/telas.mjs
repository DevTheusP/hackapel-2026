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
const opcoes = (rot, lista, marcadas) => `<div class="campo"><span class="rot">${rot}</span><div class="ops">${lista.map((o) => `<span class="op ${marcadas.includes(o) ? 'on' : ''}">${marcadas.includes(o) ? ic('ok', 15) : ''}${o}</span>`).join('')}</div></div>`;

/* ---------- app do voluntário ---------- */
const fone = (s, titulo, corpo, { volta, rodape = '' } = {}) => `<div class="fone">
  <div class="rede ${s.sinal ? '' : 'off'}" ${fazer('sinal')}>${ic(s.sinal ? 'sinal' : 'semsinal', 17)}<span>${s.sinal ? 'Online' : 'Sem sinal · guardado no celular'}</span></div>
  <div class="barra">${volta ? `<button class="volta" aria-label="Voltar" ${ir(volta)}>${ic('voltar')}</button>` : ''}<h3>${titulo}</h3></div>
  <div class="corpo">${corpo}</div>${rodape ? `<div class="rodape">${rodape}</div>` : ''}</div>`;

const cartao = (nome, idade, motivo, end, n, meu, destino, prio = '') => `<div class="cartao" ${destino ? ir(destino) : ''}>
  <div class="lin entre"><b class="nome">${nome}, ${idade} anos</b>${prio ? `<span class="selo ${prio === 'Prioridade máxima' ? 'laranja' : 'amarelo'}">${prio}</span>` : ''}</div>
  <div>${motivo}</div><div class="sec">${end}</div>
  <div class="lin entre"><span class="conta ${n === 0 ? 'zero' : ''}">${ic('pessoas', 18)}${n === 0 ? 'Ninguém vai ainda' : n === 1 ? '1 pessoa vai' : `${n} pessoas vão`}</span>${meu ? `<span class="selo verde">${ic('ok', 15)}Você vai</span>` : ''}</div></div>`;

export const app = {
  inicio: (s) => fone(s, 'NUPDEC Pelotas', `
    <p class="grande">Voluntários e vizinhos cuidando de quem não consegue pedir ajuda.</p>
    <h4>Para voluntários</h4>
    <button class="bt azul largo" ${ir(s.aprovado ? 'app:chamados' : s.enviouCadastro ? 'app:situacao' : 'app:cadastro')}>Quero ser voluntário</button>
    <button class="bt sec2 largo" ${ir(s.aprovado ? 'app:chamados' : 'app:cadastro')}>Já sou voluntário</button>
    <div class="cartao"><b>Conhece alguém que precisa?</b><span class="sec">Idoso sozinho, acamado ou PcD. Não precisa ser voluntário.</span>
      <button class="bt sec2 largo" ${ir('app:pessoa')}>Cadastrar alguém que precisa</button></div>`,
    { rodape: '<p class="sec">Em emergência, ligue 199 (Defesa Civil), 193 ou 192.</p>' }),
  cadastro: (s) => fone(s, 'Quero ser voluntário', `
    <h4>Seus dados</h4>
    ${campo('Seu nome', 'Carla')}${campo('Telefone (com máscara)', '(53) 99999-0005')}${campo('Senha (mín. 8 caracteres)', '••••••••')}
    <h4>Onde você mora</h4>
    <div class="campo"><div class="cx lin">${ic('local', 20)}Barro Duro · zona pelo GPS</div></div>
    <p class="sec">Erro aparece abaixo do campo. Aceite LGPD obrigatório.</p>`,
    { volta: 'app:inicio', rodape: `<button class="bt largo" ${fazer('cadastrar')}>Enviar cadastro</button>` }),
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
    <div class="lin entre"><b>${s.neusa ? 6 : 5} salvos offline</b><span class="sec">Vida primeiro · SQLite</span></div>
    <h4>${s.interesse ? 'Você vai' : 'Buscas ativas'}</h4>
    ${cartao('Seu Pedro', 77, 'Acamado em falta de luz · Ninguém vai ainda', 'Rua das Garças, 54 · Laranjal', 0, false, 'app:detalhe', 'Prioridade alta')}
    ${cartao('Dona Maria', 80, 'Mora sozinha · Dificuldade para andar', 'Rua dos Juncos, 128 · Laranjal', s.interesse ? 1 : 0, s.interesse, 'app:detalhe', s.interesse ? '' : 'Prioridade alta')}
    ${s.neusa ? cartao('Dona Neusa', 84, 'Mora sozinha · Anda com dificuldade', 'Casa dos fundos · Laranjal', 0, false) : ''}`,
    { volta: 'app:inicio', rodape: s.fila ? `<button class="bt largo" ${ir('app:fila')}>Sem sinal · 1 item guardado</button>` : `<button class="bt sec2 largo" ${ir('app:situacao')}>Minha conta</button>` }),
  detalhe: (s) => fone(s, 'Dona Maria, 80 anos', `
    <div class="lin"><span class="selo ${s.interesse ? 'verde' : 'laranja'}">${s.interesse ? 'Você vai' : 'Ninguém vai ainda'}</span><span class="selo azul">Não pediu ajuda</span></div>
    <div class="cartao"><b>Antes de bater na porta</b><div>Anda de bengala; remédio de pressão todo dia.</div><div class="lin"><span class="selo">Mora sozinha</span><span class="selo">Anda com dificuldade</span></div></div>
    <div class="cartao"><b>Onde</b><div>Rua dos Juncos, 128 · Laranjal</div><div class="lin"><button class="bt sec2 peq" style="flex:1" ${fazer('nada')}>Abrir no mapa</button><button class="bt sec2 peq" style="flex:1" ${fazer('nada')}>Ligar</button></div></div>
    <p class="sec">Por que esta visita: Queda de energia no Laranjal</p>`,
    { volta: 'app:chamados', rodape: s.interesse
      ? `<button class="bt azul largo" ${ir('app:relato')}>Cheguei: gravar relato</button><div class="lin"><button class="bt sec2 peq" style="flex:1" ${fazer('nada')}>Ninguém atendeu</button><button class="bt sec2 peq" style="flex:1" ${fazer('desistir')}>Não vou mais</button></div>`
      : `<button class="bt largo" ${fazer('interesse')}>Eu vou</button><p class="sec">Se ninguém abrir, registre “Ninguém atendeu” (continua no mapa).</p>` }),
  relato: (s) => fone(s, 'Relato: Dona Maria', `
    <div class="cam-box" ${fazer('video')}>
      <span class="cam-rec"><i></i>${s.video ? 'gravado 0:21 / 1:00' : 'gravando 0:00 / 1:00'}</span>
      <span style="font-size:14.5px;opacity:.92">${s.video ? 'Prévia 480p pronta · GPS capturado em segundo plano' : 'Mostre a casa e conte como a pessoa está, quem está junto e o que falta.'}</span>
      <span class="cam-bt ${s.video ? 'stop' : ''}"><i></i></span>
      <span style="font-size:13.5px;opacity:.85">${s.video ? 'Toque para regravar' : 'Toque para gravar · ou escreva em vez de gravar'}</span>
    </div>
    ${campo('Observação (opcional)', '', 'Ex.: árvore caída no pátio, sem remédio de pressão')}
    <p class="sec">Funciona sem sinal. Salvar não espera o GPS e vai para “Relato salvo”.</p>`,
    { volta: 'app:detalhe', rodape: `<button class="bt largo ${s.video ? '' : 'inativo'}" ${fazer('salvar')}>Salvar relato</button>` }),
  fila: (s) => fone(s, s.fila ? 'O que falta enviar' : 'Envios', s.fila ? `
    <p class="sec">Fica guardado no celular e sobe sozinho quando o sinal voltar.</p>
    <div class="cartao"><div class="lin entre"><span class="selo amarelo">${ic('semsinal', 15)}Esperando sinal</span><span class="sec">12h41</span></div>
      <b class="nome">Busca ativa: Dona Maria</b><div class="sec">Relato em vídeo · 21 s (2,4 MB)</div></div>
    <div class="cartao"><div class="lin entre"><span class="selo laranja">${ic('alerta', 15)}Não aceito</span><span class="sec">12h10</span></div>
      <b>Busca ativa: Osvaldo</b><div class="sec">Vídeo passou de 10 MB. Apague e grave mais curto.</div>
      <div class="lin"><button class="bt sec2 peq" style="flex:1" ${fazer('nada')}>Tentar de novo</button><button class="bt liso peq" style="flex:1" ${fazer('nada')}>Apagar</button></div></div>` : `
    <div class="estado verde">${ic('ok', 40)}<b>Tudo enviado</b><span>Todos os seus relatos e registros já chegaram à Defesa Civil.</span></div>
    <div class="cartao"><div class="lin entre"><span class="selo verde">${ic('ok', 15)}Enviado</span><span class="sec">API 202</span></div>
      <b class="nome">Dona Maria · Busca ativa</b><div class="sec">Transcrição (Whisper) e sugestão (Qwen3) rodam no servidor.</div></div>`,
    { volta: 'app:chamados', rodape: s.fila ? `<button class="bt sec2 largo" ${fazer('sinal')}>Simular volta do sinal</button>` : `<button class="bt azul largo" ${ir('app:chamados')}>Voltar aos chamados</button>` }),
  pessoa: (s) => fone(s, 'Quem precisa de ajuda', `
    ${campo('Nome da pessoa', 'Neusa')}<div class="duas">${campo('Idade', '84')}${campo('Contato', '(53) 99999-0113')}</div>
    ${opcoes('Condições', ['Mora sozinha', 'Anda com dificuldade', 'Acamada', 'Tem deficiência'], ['Mora sozinha', 'Anda com dificuldade'])}
    ${opcoes('Quem cadastra', ['Família', 'Vizinho', 'Voluntário'], ['Vizinho'])}
    <div class="campo"><span class="rot">Onde ela mora</span><div class="cx lin">${ic('local', 20)}GPS na casa · Laranjal</div></div>`,
    { volta: 'app:inicio', rodape: `<button class="bt largo" ${fazer('neusa')}>Enviar cadastro</button>` }),
  protocolo: (s) => fone(s, 'Cadastro feito', `
    <div class="estado verde">${ic('ok', 40)}<b>Dona Neusa está na busca ativa</b><span>Quando houver um chamado perto da casa dela, um voluntário será acionado.</span></div>
    <div class="proto"><span>Protocolo</span><b>NP-0013</b></div>`,
    { volta: 'app:inicio', rodape: `<button class="bt azul largo" ${ir('app:inicio')}>Concluir</button>` }),
};

/* ---------- painel da Defesa Civil (barra superior fiel ao Figma 4.1 + U4–U9) ---------- */
const menu = [
  ['chamados', 'Chamados'],
  ['voluntarios', 'Voluntários'],
  ['pessoas', 'Pessoas'],
  ['alertas', 'Mapa e integrações'],
];
const mesa = (s, ativo, titulo, corpo, acao = '') => `<div class="mesa"><nav><b class="logo">NUPDEC Pelotas</b>
  ${menu.map(([id, r]) => `<a class="${id === ativo ? 'on' : ''}" ${ir('painel:' + id)}>${r}${id === 'voluntarios' && s.enviouCadastro && !s.aprovado ? '<em>1</em>' : ''}${id === 'chamados' && s.recebido && !s.concluida ? '<em>1</em>' : ''}</a>`).join('')}
  <a class="fim" ${ir('painel:publica')}>Página pública</a></nav>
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
    <p class="sec" style="margin-top:-8px"><b>Concordância da IA:</b> ${s.concluida ? '100% em 1 decisão confirmada' : 'aguardando decisão'} · ordem por risco à vida (regra auditável)</p>
    <div class="abas"><span class="aba ${s.recebido && !s.concluida ? 'on' : ''}">Precisa de decisão (${s.recebido && !s.concluida ? 1 : 0})</span><span class="aba ${!s.recebido && !s.concluida ? 'on' : ''}">Em campo (${s.interesse && !s.concluida ? 1 : 0})</span><span class="aba">Sem voluntário (${s.neusa ? 4 : 3})</span><span class="aba ${s.concluida ? 'on' : ''}">Encerrados (${s.concluida ? 1 : 0})</span><span class="aba">Todos (${s.neusa ? 7 : 6})</span></div>
    <table><tr><th>Pessoa / Chamado</th><th>Prioridade e motivo</th><th>Quem vai</th><th>A IA sugere</th><th>Ação</th></tr>
    <tr class="${s.recebido && !s.concluida ? 'novo' : ''}"><td><b>Maria, 80</b><br><span class="sec">Laranjal · 1 relato</span></td><td><span class="selo amarelo">Alta</span> Mora sozinha · 80 anos</td><td>${s.interesse ? 'Carla' : 'Ninguém'}</td><td>${s.concluida ? `<span class="selo verde">${ic('ok', 15)}Concluído</span>` : s.recebido ? `<span class="selo azul">Manter ativo · IA</span>` : '<span class="selo">Aguardando</span>'}</td><td>${s.recebido ? `<button class="bt peq" ${ir('painel:detalhe')}>${s.concluida ? 'Ver' : 'Revisar IA'}</button>` : ''}</td></tr>
    <tr><td><b>Pedro, 77</b><br><span class="sec">Laranjal · Busca ativa</span></td><td><span class="selo laranja">Máxima</span> Acamado em falta de luz</td><td>Ninguém há 35 min</td><td><span class="selo">Sem relato</span></td><td></td></tr>
    ${s.neusa ? '<tr><td><b>Neusa, 84</b><br><span class="sec">Laranjal · Busca ativa</span></td><td><span class="selo amarelo">Alta</span> Mora sozinha · 84 anos</td><td>Ninguém</td><td><span class="selo">Sem relato</span></td><td></td></tr>' : ''}</table>
    <p class="sec">No chamado de origem, a Defesa Civil também vê barra de progresso (4 estados) e confirma sugestões em 1 clique.</p>`),
  detalhe: (s) => mesa(s, 'chamados', 'Maria, 80 anos · Busca ativa', `<div class="dois"><div>
    <div class="video-box">
      <div class="video-top"><span>Vídeo de Carla · 480p · às 12h41</span><span>MP4 · 2,4 MB</span></div>
      <div class="video-play">${ic('tocar', 26)}</div>
      <div class="video-ctrl">${ic('tocar', 15)}<i></i><span>0:08 / 0:21</span></div>
    </div>
    <section class="bloco"><span class="sec">Transcrição recolhida (Whisper local)</span><p>“Cheguei na casa da Dona Maria, ela está bem, mas caiu uma árvore no pátio, a luz está cortada e ela está sem o remédio da pressão, precisa que alguém traga hoje”</p></section>
    <section class="bloco"><span class="sec">Histórico de comentários (abaixo dos relatos)</span><div class="comentarios"><p><b>Sistema:</b> Busca ativa criada pela Central 199 (raio 300 m).</p></div></section></div>
    <div><section class="ia"><b>Sugerido pela IA (Qwen3) · relato de Carla às 12h41</b><div class="nome">Manter em andamento</div><p>Idosa bem, mas sem remédio de pressão e com árvore caída no pátio. Trava impede concluir com falta aberta.</p><div class="sec">Se outro relato da mesma pessoa divergir, um alerta aparece aqui.</div></section>
    ${s.concluida ? `<section class="bloco"><span class="selo verde">${ic('ok', 15)}Decisão gravada</span><div class="comentarios"><p><b>Defesa Civil:</b> UBS acionada para levar o remédio hoje.</p></div><button class="bt azul peq" ${ir('painel:chamados')}>Próximo que precisa de decisão</button></section>` : `${campo('Comentário opcional (sem preencher sozinho)', '', 'Se ficar vazio, salva com o motivo da IA acima')}<div class="lin" style="flex-wrap:wrap"><button class="bt peq" ${fazer('concluir')}>Manter em andamento</button><button class="bt sec2 peq" ${fazer('concluir')}>Inconclusivo: nova visita</button><button class="bt sec2 peq" ${fazer('concluir')}>Concluir com sucesso</button></div>`}</div></div>`,
    `<button class="bt sec2 peq" ${ir('painel:chamados')}>Voltar aos chamados</button>`),
  pessoas: (s) => mesa(s, 'pessoas', 'Pessoas vulneráveis · LGPD e visita atual', `
    <div class="filtros"><div class="cx" style="flex:1"><i>Buscar por nome ou protocolo (ex.: NP-0013)…</i></div><span class="selo azul">Ativas: ${s.neusa ? 13 : 12}</span><span class="selo">Inativadas: 0</span></div>
    <table><tr><th>Pessoa</th><th>Protocolo</th><th>Visita atual</th><th>Contato</th><th>Ações (LGPD)</th></tr>
    <tr><td><b>Maria, 80</b><br><span class="sec">Rua dos Juncos, 128 · Laranjal</span></td><td>NP-0001</td><td><span class="selo ${s.concluida ? 'verde' : 'azul'}">${s.concluida ? 'Concluído' : 'Precisa de decisão'}</span><br><span class="sec">Abrir chamado</span></td><td><span style="color:var(--azul)">(53) 99999-0101</span></td><td><div class="lin"><button class="bt sec2 peq" ${fazer('nada')}>Inativar</button><button class="bt liso peq" ${fazer('nada')}>Excluir</button></div></td></tr>
    ${s.neusa ? '<tr><td><b>Neusa, 84</b><br><span class="sec">Casa dos fundos · Laranjal</span></td><td>NP-0013</td><td><span class="selo amarelo">Sem voluntário</span></td><td><span style="color:var(--azul)">(53) 99999-0113</span></td><td><div class="lin"><button class="bt sec2 peq">Inativar</button><button class="bt liso peq">Excluir</button></div></td></tr>' : ''}
    <tr><td><b>Pedro, 77</b><br><span class="sec">Rua das Garças, 54 · Laranjal</span></td><td>NP-0002</td><td><span class="selo laranja">Prioridade máxima</span></td><td><span style="color:var(--azul)">(53) 99999-0102</span></td><td><div class="lin"><button class="bt sec2 peq" ${fazer('nada')}>Inativar</button><button class="bt liso peq" ${fazer('nada')}>Excluir</button></div></td></tr></table>
    <p class="sec">“Ninguém atendeu” mantém a pessoa ativa. Só a Defesa Civil inativa (após confirmação) ou exclui definitivamente em cascata (LGPD).</p>`),
  publica: (s) => `<div class="mesa pub"><header><b class="logo">NUPDEC Pelotas</b><div class="links"><span>Como funciona</span><span>Transparência</span><span>Participar</span></div><a class="bt peq" ${ir('painel:voluntarios')}>Defesa Civil</a></header>
    <div class="capa"><div><span class="selo azul">Proteção e Defesa Civil comunitária</span><h2>Quem cuida do seu bairro é você.</h2><p>Nos núcleos comunitários de Pelotas, voluntários ajudam a Defesa Civil a avisar e visitar moradores que não recebem alertas pelo celular.</p><button class="bt" ${fazer('participar')}>Quero ser voluntário</button></div>
    <section class="bloco"><b class="nome">Últimos chamados (sem dado pessoal)</b><p><b>Falta de luz</b> · Laranjal · em andamento</p><p><b>Vendaval</b> · Barro Duro · concluído</p><span class="sec">Apenas categoria, zona e situação.</span></section></div>
    <div class="nums"><div><b>${s.aprovado ? 5 : 4}</b>voluntários aprovados</div><div><b>${s.neusa ? 13 : 12}</b>pessoas cadastradas</div><div><b>${s.chamadoNovo ? 1 : 0}</b>${s.chamadoNovo ? 'chamado aberto' : 'chamados abertos'}</div><div><b>${s.concluida ? 1 : 0}</b>${s.concluida ? 'busca ativa concluída' : 'buscas ativas concluídas'}</div></div>
    <div class="dois"><table><tr><th>Zona</th><th>Voluntários</th><th>Pessoas</th></tr><tr><td>Barro Duro</td><td>${s.aprovado ? 4 : 3}</td><td>${s.neusa ? 7 : 6}</td></tr><tr><td>Laranjal</td><td>1</td><td>6</td></tr></table>
    <section><b class="nome">Como participar</b><p>Cadastre-se no app, aguarde a aprovação da Defesa Civil e atue no seu bairro com segurança.</p><p class="sec">Esta página exibe somente totais agregados. Nomes, endereços e vídeos nunca aparecem aqui.</p></section></div></div>`,
};
