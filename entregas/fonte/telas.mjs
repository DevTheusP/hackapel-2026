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
  <div class="rede ${s.sinal ? '' : 'off'}" ${fazer('sinal')}>${ic(s.sinal ? 'sinal' : 'semsinal', 17)}<span>${s.sinal ? 'Com sinal' : 'Sem sinal. Pode continuar, nada se perde'}</span></div>
  <div class="barra">${volta ? `<button class="volta" aria-label="Voltar" ${ir(volta)}>${ic('voltar')}</button>` : ''}<h3>${titulo}</h3></div>
  <div class="corpo">${corpo}</div>${rodape ? `<div class="rodape">${rodape}</div>` : ''}</div>`;

const cartao = (nome, idade, info, end, n, meu, destino) => `<div class="cartao" ${destino ? ir(destino) : ''}>
  <div class="lin entre"><b class="nome">${nome}, ${idade} anos</b><span class="selo laranja">Busca ativa</span></div>
  <div>${info}</div><div class="sec">${end}</div>
  <div class="lin entre"><span class="conta ${n === 0 ? 'zero' : ''}">${ic('pessoas', 18)}${n === 0 ? 'Ninguém vai ainda' : n === 1 ? '1 pessoa vai' : `${n} pessoas vão`}</span>${meu ? `<span class="selo verde">${ic('ok', 15)}Você vai</span>` : ''}</div></div>`;

export const app = {
  inicio: (s) => fone(s, 'NUPDEC Pelotas', `
    <p class="grande">Voluntários e vizinhos cuidando de quem não pode sair sozinho.</p>
    <button class="bt azul largo" ${ir(s.aprovado ? 'app:chamados' : s.enviouCadastro ? 'app:situacao' : 'app:cadastro')}>Entrar ou ser voluntário</button>
    <p class="sec">Login com telefone e senha (mantém sessão offline). Novo cadastro passa pela aprovação da Defesa Civil.</p>
    <button class="bt sec2 largo" ${ir('app:pessoa')}>Cadastrar alguém que precisa de ajuda</button>
    <p class="sec">Idoso, acamado ou pessoa com deficiência que não usa celular. Sem login.</p>`,
    { rodape: '<p class="sec">Em emergência, ligue 199 (Defesa Civil).</p>' }),
  cadastro: (s) => fone(s, 'Ser voluntário', `
    ${campo('Seu nome', 'Carla')}${campo('Telefone (WhatsApp)', '(53) 9XXXX-0005')}${campo('Senha (mín. 8 caracteres)', '••••••••')}
    <div class="campo"><span class="rot">Onde você mora</span><div class="cx lin">${ic('local', 20)}Barro Duro</div></div>
    <p class="sec">Zona definida pelo GPS. Aceite obrigatório dos termos LGPD (18+).</p>`,
    { volta: 'app:inicio', rodape: `<button class="bt largo" ${fazer('cadastrar')}>Enviar cadastro</button>` }),
  situacao: (s) => s.recusado ? fone(s, 'Seu cadastro', `
    <div class="estado">${ic('alerta', 40)}<b>Cadastro não aprovado</b><span>Motivo: não conseguimos confirmar o seu telefone.</span></div>`,
    { volta: 'app:inicio', rodape: `<button class="bt largo" ${ir('app:cadastro')}>Corrigir e enviar de novo</button>` }) : fone(s, 'Seu cadastro', s.aprovado ? `
    <div class="estado verde">${ic('ok', 40)}<b>Cadastro aprovado</b><span>Você já pode ver os chamados de busca ativa.</span></div>` : `
    <div class="estado">${ic('relogio', 40)}<b>Aguardando a Defesa Civil</b><span>Seu cadastro foi recebido às 10h02. Você não precisa fazer mais nada.</span></div>`,
    { volta: 'app:inicio', rodape: s.aprovado ? `<button class="bt azul largo" ${ir('app:chamados')}>Ver chamados</button>` : '' }),
  chamados: (s) => !s.chamadoNovo ? fone(s, 'Chamados', `
    <div class="estado">${ic('casa', 40)}<b>Nenhuma busca ativa agora</b><span>Quando chegar um chamado perto de pessoas cadastradas, as casas aparecem aqui.</span></div>`, { volta: 'app:inicio' }) : fone(s, 'Chamados', `
    <div class="lin entre"><b>${s.neusa ? 6 : 5} salvos no celular</b><span class="sec">SQLite · 12h40</span></div>
    <h4>Busca ativa (raio 300 m) · Queda de luz no Laranjal</h4>
    ${cartao('Dona Maria', 80, 'Mora sozinha, anda de bengala', 'Rua Fictícia, 101', s.interesse ? 1 : 0, s.interesse, 'app:detalhe')}
    ${s.neusa ? cartao('Dona Neusa', 84, 'Mora sozinha, anda com dificuldade', 'Casa dos fundos', 0, false) : ''}
    ${cartao('Seu Pedro', 77, 'Acamado, mora com a filha', 'Rua Fictícia, 102', 3, false)}<p class="sec">E mais 3 pessoas no raio de 300 m</p>`,
    { volta: 'app:inicio', rodape: s.fila ? `<button class="bt largo" ${ir('app:fila')}>1 relato esperando sinal</button>` : `<button class="bt sec2 largo" ${fazer('nada')}>Atualizar lista</button>` }),
  detalhe: (s) => fone(s, 'Dona Maria', `
    <span class="selo laranja">Busca ativa: esta pessoa não pediu ajuda</span>
    <p class="grande">80 anos. Mora sozinha e anda de bengala.</p>
    <div class="item">${ic('local')}<span>Rua Fictícia, 101<br><span class="sec">Laranjal · gerada por chamado de falta de luz</span></span></div>
    <div class="item">${ic('relogio')}<span>Pode ir a partir das 12h30<br><span class="sec">Antes disso ainda há risco</span></span></div>
    <div class="item">${ic('pessoas')}<span>${s.interesse ? '1 pessoa vai (você)' : 'Ninguém vai ainda'}<br><span class="sec">Escolha quem tem menos gente indo</span></span></div>`,
    { volta: 'app:chamados', rodape: s.interesse
      ? `<button class="bt azul largo" ${ir('app:relato')}>Cheguei, gravar relato</button><button class="bt liso largo" ${fazer('desistir')}>Não vou mais</button>`
      : `<button class="bt largo" ${fazer('interesse')}>Eu vou</button><p class="sec">Se não puder ir, é só desmarcar.</p>` }),
  relato: (s) => fone(s, 'Visita à Dona Maria', `
    <button class="captura ${s.video ? 'feito' : ''}" ${fazer('video')}>${s.video ? `<span class="quadro">${ic('tocar', 28)}</span>` : ic('video', 34)}<span><b>${s.video ? 'Vídeo pronto, 21 s (480p)' : 'Gravar vídeo (até 1 min)'}</b><br><span class="sec">${s.video ? 'Toque para regravar' : 'Mostre a casa e conte como a pessoa está e o que falta'}</span></span></button>
    ${campo('Observação (opcional)', '', 'Ex.: árvore caída no pátio, sem remédio de pressão')}
    <p class="sec">Se ninguém abrir, registre “Ninguém atendeu”: entra sugestão de nova visita e a pessoa continua no mapa.</p>`,
    { volta: 'app:detalhe', rodape: `<button class="bt largo ${s.video ? '' : 'inativo'}" ${fazer('salvar')}>Salvar visita</button>` }),
  fila: (s) => fone(s, 'Envio', s.fila ? `
    <div class="estado amarelo">${ic('semsinal', 40)}<b>1 relato esperando sinal</b><span>O vídeo está guardado neste celular. Enviamos sozinho quando o sinal voltar.</span></div>
    <div class="cartao"><b class="nome">Dona Maria</b><div class="sec">Vídeo 480p de 21 s (2,4 MB), às 12h41</div></div>` : `
    <div class="estado verde">${ic('ok', 40)}<b>Enviado. A Defesa Civil vai analisar.</b><span>O vídeo saiu da fila e foi apagado do celular.</span></div>
    <div class="cartao"><b class="nome">Dona Maria · Busca ativa</b><div class="sec">Recebido pela API (202). Transcrição e análise rodam no servidor da Defesa Civil.</div></div>`,
    { volta: 'app:chamados', rodape: s.fila ? `<button class="bt sec2 largo" ${fazer('sinal')}>Enviar agora</button>` : `<button class="bt azul largo" ${ir('app:chamados')}>Voltar aos chamados</button>` }),
  pessoa: (s) => fone(s, 'Quem precisa de ajuda', `
    ${campo('Nome da pessoa', 'Neusa')}<div class="duas">${campo('Idade', '84')}${campo('Contato de alguém', '(53) 9XXXX-0113')}</div>
    ${opcoes('Marque o que for verdade', ['Mora sozinha', 'Anda com dificuldade', 'Acamada', 'Tem deficiência'], ['Mora sozinha', 'Anda com dificuldade'])}
    ${opcoes('Você é', ['Família', 'Vizinho', 'Voluntário'], ['Vizinho'])}
    <div class="campo"><span class="rot">Onde ela mora</span><div class="cx lin">${ic('local', 20)}Estou na casa dela agora</div></div>`,
    { volta: 'app:inicio', rodape: `<button class="bt largo" ${fazer('neusa')}>Cadastrar</button>` }),
  protocolo: (s) => fone(s, 'Cadastro feito', `
    <div class="estado verde">${ic('ok', 40)}<b>Dona Neusa está na busca ativa</b><span>Quando houver um chamado perto da casa dela, um voluntário será acionado.</span></div>
    <div class="proto"><span>Protocolo</span><b>NP-0013</b></div>`,
    { volta: 'app:inicio', rodape: `<button class="bt azul largo" ${ir('app:inicio')}>Concluir</button>` }),
};

/* ---------- painel da Defesa Civil (barra superior fiel ao Figma 4.1) ---------- */
const menu = [
  ['voluntarios', 'Voluntários'],
  ['alertas', 'Integrações e mapa'],
  ['chamados', 'Chamados'],
  ['pessoas', 'Pessoas'],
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
  <text x="84" y="312">Barro Duro</text><text x="365" y="232" text-anchor="middle">Laranjal (raio 300 m)</text></svg></div>`;

export const painel = {
  voluntarios: (s) => mesa(s, 'voluntarios', 'Voluntários · acesso autenticado (/admin)', `
    ${s.aprovado ? '' : s.enviouCadastro ? `<section class="destaque"><div><b class="nome">Carla quer ser voluntária</b><div>Barro Duro, (53) 9XXXX-0005. Pedido às 10h02 (termos LGPD aceitos).</div></div>
    <div class="lin"><button class="bt sec2" ${fazer('recusar')}>Recusar</button><button class="bt" ${fazer('aprovar')}>Aprovar</button></div></section>` : '<section class="destaque vazio">Nenhum cadastro esperando. Os pedidos feitos no app aparecem aqui.</section>'}
    <table><tr><th>Nome</th><th>Zona</th><th>Contato</th><th>Situação</th></tr>
    ${[...(s.aprovado ? [['Carla', 'Barro Duro', '0005']] : []), ['Ana', 'Barro Duro', '0001'], ['Bruno', 'Barro Duro', '0002'], ['Diego', 'Barro Duro', '0003'], ['Elisa', 'Laranjal', '0004']].map(([n, z, c]) => `<tr><td><b>${n}</b></td><td>${z}</td><td>(53) 9XXXX-${c}</td><td><span class="selo verde">${ic('ok', 15)}Aprovado</span></td></tr>`).join('')}</table>`),
  alertas: (s) => mesa(s, 'alertas', 'Integrações, avisos e mapa', `<div class="dois"><div>
    <section class="aviso"><div class="lin">${ic('alerta', 26)}<b class="nome">Integração Central 199 · Falta de luz</b></div><div>Poste caído no Laranjal. Raio de busca ativa: 300 m (${s.neusa ? 6 : 5} pessoas vulneráveis achadas).</div>
      <div class="sec">Webhook idempotente (POST /api/integracoes/chamados · token em hash)</div><button class="bt" ${ir('painel:abrir')}>Simular chamado e busca ativa</button></section>
    <section class="bloco"><span class="sec">Avisos públicos (INMET · Pelotas · 4314407)</span><div class="nome">Fonte oficial ou “indisponível”</div><div class="sec">Nunca inventa aviso; permite abrir chamado manualmente ou ajustar raio em Configurações.</div></section></div>
    <div>${mapa(s)}<div class="sec leg"><span class="pt2"></span>Pessoa vulnerável ativa · círculo laranja: busca ativa (300 m).</div></div></div>`),
  abrir: (s) => mesa(s, 'alertas', 'Disparar busca ativa', `<p class="sec">Por padrão, chamados recebidos por webhook disparam a busca ativa automaticamente (aprovação prévia configurável).</p><div class="dois form"><div>
    ${opcoes('Ação da busca ativa', ['Retirada antecipada (enchente)', 'Checagem pós-evento (tempestade)'], ['Checagem pós-evento (tempestade)'])}
    ${campo('Título', 'Falta de luz · Poste caído no Laranjal')}${campo('Local e raio', 'Laranjal · raio de 300 m (configurável)')}${campo('Liberar visitas a partir de', '13/12/2026, 12h30')}</div>
    <section class="bloco"><b class="nome">O que vai acontecer</b><p><b>${s.neusa ? 6 : 5} chamados de busca ativa</b>, um para cada pessoa vulnerável ativa no raio (sem duplicar quem já tem busca aberta).</p><p><b>${s.aprovado ? 5 : 4} voluntários aprovados</b> recebem a lista no app.</p><p>Visitas só depois das 12h30, quando o risco passar.</p><button class="bt largo" ${fazer('abrir')}>Criar chamado e buscas ativas</button></section></div>`),
  chamados: (s) => !s.chamadoNovo ? mesa(s, 'chamados', 'Chamados', `<section class="destaque vazio">Nenhum chamado aberto.<button class="bt peq" ${ir('painel:alertas')}>Ver integrações</button></section>`) : mesa(s, 'chamados', 'Busca ativa · Falta de luz no Laranjal', `
    <div class="faixa-ia"><span><b>Concordância da IA:</b> a IA acertou a sugestão em <b>${s.concluida ? '100% (1 de 1 decisão)' : 'aguardando primeira decisão'}</b> · retroalimentação ativa</span><span class="selo azul">GET /api/ia/concordancia</span></div>
    <div class="nums"><div><b>${s.neusa ? 6 : 5}</b>buscas ativas (300 m)</div><div><b>${s.recebido && !s.concluida ? 1 : 0}</b>sugestão da IA</div><div><b>${s.concluida ? 1 : 0}</b>concluído</div></div>
    <table><tr><th>Pessoa</th><th>Condição</th><th>Quem vai</th><th>Situação</th><th></th></tr>
    <tr class="${s.recebido && !s.concluida ? 'novo' : ''}"><td><b>Maria, 80</b></td><td>Sozinha, bengala</td><td>${s.interesse ? '1' : 'Ninguém'}</td><td>${s.concluida ? `<span class="selo verde">${ic('ok', 15)}Concluído</span>` : s.recebido ? `<span class="selo laranja">IA sugere: manter ativo</span>` : '<span class="selo">Aguardando</span>'}</td><td>${s.recebido ? `<button class="bt peq" ${ir('painel:detalhe')}>${s.concluida ? 'Ver' : 'Revisar IA'}</button>` : ''}</td></tr>
    ${s.neusa ? '<tr><td><b>Neusa, 84</b></td><td>Sozinha, mobilidade reduzida</td><td>Ninguém</td><td><span class="selo">Aguardando</span></td><td></td></tr>' : ''}
    <tr><td><b>Pedro, 77</b></td><td>Acamado</td><td>3</td><td><span class="selo">Aguardando</span></td><td></td></tr></table>
    <p class="sec">Demais pessoas vulneráveis achadas no raio de 300 m.</p>`),
  detalhe: (s) => mesa(s, 'chamados', 'Maria, 80 anos · Busca ativa', `<div class="dois"><div>
    <div class="video-box">
      <div class="video-top"><span>Vídeo de Carla · 480p · às 12h41</span><span>MP4 · 2,4 MB</span></div>
      <div class="video-play">${ic('tocar', 26)}</div>
      <div class="video-ctrl">${ic('tocar', 15)}<i></i><span>0:08 / 0:21</span></div>
    </div>
    <section class="bloco"><span class="sec">Transcrição local (Whisper small)</span><p>“Cheguei na casa da Dona Maria, ela está bem, mas caiu uma árvore no pátio, a luz está cortada e ela está sem o remédio da pressão, precisa que alguém traga hoje”</p></section></div>
    <div><section class="ia"><b>A IA sugere · Qwen3</b><div class="nome">Manter em andamento</div><p>Idosa bem, árvore caída no pátio, sem luz e sem o remédio da pressão. Falta entrega de remédio.</p><div class="sec">Situação: precisa de ajuda · 1 pessoa no local · sem urgência imediata.</div></section>
    ${s.concluida ? `<section class="bloco"><span class="selo verde">${ic('ok', 15)}Concluído com sucesso</span><div class="comentarios"><p><b>Defesa Civil:</b> UBS levou o remédio hoje e equipe removeu a árvore.</p></div></section>` : `${campo('Comentário da Defesa Civil (pré-preenchido pela IA)', 'Idosa sem o remédio da pressão; acionar UBS hoje e equipe para árvore caída.')}<div class="lin"><button class="bt sec2" ${fazer('concluir')}>Manter ativo</button><button class="bt" ${fazer('concluir')}>Concluir chamado</button></div><section class="bloco"><span class="sec">Histórico de comentários</span><div class="comentarios"><p><b>Sistema:</b> Busca ativa criada pelo chamado da Central 199 (raio 300 m).</p></div></section>`}</div></div>`,
    `<button class="bt sec2 peq" ${ir('painel:chamados')}>Voltar aos chamados</button>`),
  pessoas: (s) => mesa(s, 'pessoas', 'Pessoas vulneráveis · LGPD e busca ativa', `
    <div class="lin entre"><div class="cx" style="flex:1">Buscar por nome ou protocolo (ex.: NP-0013)…</div><span class="selo azul">Ativas: ${s.neusa ? 13 : 12}</span><span class="selo">Inativadas: 0</span></div>
    <table><tr><th>Nome</th><th>Protocolo</th><th>Zona</th><th>Status</th><th>Ações (Defesa Civil)</th></tr>
    <tr><td><b>Maria, 80</b></td><td>NP-0001</td><td>Laranjal</td><td><span class="selo verde">Ativa</span></td><td><div class="lin"><button class="bt sec2 peq" ${fazer('nada')}>Inativar</button><button class="bt liso peq" ${fazer('nada')}>Excluir (LGPD)</button></div></td></tr>
    ${s.neusa ? '<tr><td><b>Neusa, 84</b></td><td>NP-0013</td><td>Barro Duro</td><td><span class="selo verde">Ativa</span></td><td><div class="lin"><button class="bt sec2 peq">Inativar</button><button class="bt liso peq">Excluir (LGPD)</button></div></td></tr>' : ''}
    <tr><td><b>Pedro, 77</b></td><td>NP-0002</td><td>Laranjal</td><td><span class="selo verde">Ativa</span></td><td><div class="lin"><button class="bt sec2 peq" ${fazer('nada')}>Inativar</button><button class="bt liso peq" ${fazer('nada')}>Excluir (LGPD)</button></div></td></tr></table>
    <p class="sec">“Ninguém atendeu” no app mantém a pessoa ativa para nova visita. Só a Defesa Civil inativa (após confirmar com família/vizinho) ou exclui definitivamente em cascata (LGPD).</p>`),
  publica: (s) => `<div class="mesa pub"><header><b class="logo">NUPDEC Pelotas</b><div class="links"><span>Como funciona</span><span>Transparência</span><span>Participar</span></div><a class="bt peq" ${ir('painel:voluntarios')}>Defesa Civil</a></header>
    <div class="capa"><div><span class="selo azul">Proteção e Defesa Civil comunitária</span><h2>Quem cuida do seu bairro é você.</h2><p>Nos núcleos comunitários de Pelotas, voluntários ajudam a Defesa Civil a avisar e visitar moradores que não recebem alertas pelo celular.</p><button class="bt" ${fazer('participar')}>Quero ser voluntário</button></div>
    <section class="bloco"><b class="nome">Últimos chamados (sem dado pessoal)</b><p><b>Falta de luz</b> · Laranjal · em andamento</p><p><b>Vendaval</b> · Barro Duro · concluído</p><span class="sec">Apenas categoria, zona e situação.</span></section></div>
    <div class="nums"><div><b>${s.aprovado ? 5 : 4}</b>voluntários aprovados</div><div><b>${s.neusa ? 13 : 12}</b>pessoas cadastradas</div><div><b>${s.chamadoNovo ? 1 : 0}</b>${s.chamadoNovo ? 'chamado aberto' : 'chamados abertos'}</div><div><b>${s.concluida ? 1 : 0}</b>${s.concluida ? 'busca ativa concluída' : 'buscas ativas concluídas'}</div></div>
    <div class="dois"><table><tr><th>Zona</th><th>Voluntários</th><th>Pessoas</th></tr><tr><td>Barro Duro</td><td>${s.aprovado ? 4 : 3}</td><td>${s.neusa ? 7 : 6}</td></tr><tr><td>Laranjal</td><td>1</td><td>6</td></tr></table>
    <section><b class="nome">Como participar</b><p>Cadastre-se no app, aguarde a aprovação da Defesa Civil e atue no seu bairro com segurança.</p><p class="sec">Esta página exibe somente totais agregados. Nomes, endereços e vídeos nunca aparecem aqui.</p></section></div></div>`,
};
