// Gera os PDFs, os PNGs e o mockup. Uso: node entregas/fonte/gerar.mjs
// Precisa do Chrome ou Chromium (CHROME=/caminho se não achar). Sem dependências npm.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NOME, SUBTITULO, EQUIPE } from './config.mjs';
import { app, painel, inicial } from './telas.mjs';

const aqui = dirname(fileURLToPath(import.meta.url));
const ler = (f) => readFileSync(join(aqui, f), 'utf8');
const obrig = (f) => join(aqui, '../obrigatorias', f);
const opc = (f) => join(aqui, '../opcionais', f);
const chrome = process.env.CHROME ?? ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(existsSync);
if (!chrome) throw new Error('Chrome não encontrado. Defina CHROME=/caminho/do/chrome');
const tmp = mkdtempSync(join(tmpdir(), 'entregas-'));
const S = (x = {}) => ({ ...inicial(), ...x });

const html = (titulo, corpo, classe = '') => `<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><title>${titulo}</title>
<style>${ler('base.css')}${ler('wire.css')}${ler('doc.css')}</style><body class="${classe}">${corpo}</body></html>`;
const rodar = (args) => execFileSync(chrome, ['--headless', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${join(tmp, 'perfil')}`, ...args], { stdio: 'pipe' });
function pdf(destino, titulo, corpo, classe) {
  const f = join(tmp, 'doc.html'); writeFileSync(f, html(titulo, corpo, classe));
  rodar(['--no-pdf-header-footer', `--print-to-pdf=${destino}`, `file://${f}`]);
}
function png(destino, titulo, corpo) {
  const f = join(tmp, 'img.html'); writeFileSync(f, html(titulo, corpo));
  rodar(['--window-size=1600,900', `--screenshot=${destino}`, `file://${f}`]);
}

/* ---------- blocos ---------- */
const pg = (h, lead, corpo, classe = '', rfs = '') => `<section class="pg ${classe}"><h1>${h}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}${corpo}${rfs ? `<span class="rfs">Rastreabilidade: ${rfs}</span>` : ''}<span class="pe">${NOME}</span></section>`;
const capa = (t, sub) => `<section class="pg capadoc"><h1>${NOME}</h1><p>${SUBTITULO}</p><p><b>${t}</b><br>${sub}</p><p class="eq">${EQUIPE}</p></section>`;
const ft = (tela, st, t, nota, p = true) => `<div class="ft ${p ? 'p' : ''}">${app[tela](S(st))}<p><b>${t}</b>${nota}</p></div>`;
const lado = (tela, st, notas) => `<div class="lado">${painel[tela](S(st))}<div class="notas">${notas.map(([b, t]) => `<p><b>${b}</b>${t}</p>`).join('')}</div></div>`;
const ok = { enviouCadastro: true, aprovado: true, neusa: true, chamadoNovo: true };

/* ---------- fluxograma (swimlanes + eventos Início/Fim + busca ativa automática) ---------- */
function fluxo() {
  const X = (c) => 242 + c * 165, Y = { pop: 75, dc: 250, sis: 440, vol: 640 };
  const W = 138, H = 90;
  const linhas = (t) => t.split('|');
  const texto = (x, y, t, extra = '') => linhas(t).map((l, i, a) => `<text x="${x}" y="${y + (i - (a.length - 1) / 2) * 18 + 5}" text-anchor="middle" ${extra}>${l}</text>`).join('');
  const no = (c, r, t, cls = '#fff', b = '#263db6') => `<rect x="${X(c) - W / 2}" y="${Y[r] - H / 2}" width="${W}" height="${H}" rx="9" fill="${cls}" stroke="${b}" stroke-width="2"/>${texto(X(c), Y[r], t)}`;
  const dec = (c, r, t) => `<path d="M${X(c)} ${Y[r] - 58}L${X(c) + 74} ${Y[r]} ${X(c)} ${Y[r] + 58} ${X(c) - 74} ${Y[r]}z" fill="#fff0da" stroke="#c96400" stroke-width="2"/>${texto(X(c), Y[r], t)}`;
  const s = (d, rot) => `<path d="${d}" fill="none" stroke="#57596e" stroke-width="2.2" marker-end="url(#p)"/>${rot ? `<text x="${rot[0]}" y="${rot[1]}" style="font-weight:700;fill:#8a3c00">${rot[2]}</text>` : ''}`;
  const faixa = (y, h, t, f) => `<rect x="0" y="${y}" width="1480" height="${h}" fill="${f}"/>${linhas(t).map((l, i) => `<text class="rotl" x="14" y="${y + 34 + i * 21}">${l}</text>`).join('')}`;
  const inicio = (x, y) => `<circle cx="${x}" cy="${y}" r="18" fill="#def5eb" stroke="#006354" stroke-width="2.5"/><text x="${x}" y="${y + 34}" text-anchor="middle" style="font-size:13px;font-weight:700;fill:#006354">Início</text>`;
  const fim = (x, y) => `<circle cx="${x}" cy="${y}" r="20" fill="#def5eb" stroke="#006354" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="14" fill="none" stroke="#006354" stroke-width="2.5"/><text x="${x}" y="${y + 36}" text-anchor="middle" style="font-size:13px;font-weight:700;fill:#006354">Fim</text>`;
  const e = 69, d = 45;
  return `<div class="flx"><svg viewBox="0 0 1480 745"><defs><marker id="p" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5 0 10z" fill="#57596e"/></marker></defs>
  ${faixa(0, 150, 'Família,|vizinhos e|população', '#f4f6fc')}${faixa(150, 195, 'Defesa Civil|(painel)', '#e7ecfa')}${faixa(345, 190, 'Sistema', '#f4f6fc')}${faixa(535, 210, 'Voluntário|do NUPDEC|(app)', '#e7ecfa')}
  ${inicio(136, Y.pop)}${s(`M154 ${Y.pop}H${X(0) - e - 2}`)}
  ${s(`M${X(0)} ${Y.pop + d}V${Y.sis - d - 2}`)}${s(`M${X(0)} ${Y.vol - d}V${Y.sis + d + 2}`)}
  ${s(`M${X(0) + e} ${Y.sis}H${X(.5)}V${Y.dc}H${X(1) - 76}`)}
  ${s(`M${X(1)} ${Y.dc + 58}V${Y.vol - d - 2}`, [X(1) + 8, 335, 'não'])}${s(`M${X(1) + 74} ${Y.dc}H${X(2) - e - 2}`, [X(1) + 68, Y.dc - 10, 'sim'])}
  ${s(`M${X(2)} ${Y.dc + d}V${Y.sis - d - 2}`)}
  ${s(`M${X(2) + e} ${Y.sis}H${X(3) - 76}`)}
  ${s(`M${X(3)} ${Y.sis - 58}V${Y.dc + d + 2}`, [X(3) + 8, 335, 'não'])}
  ${s(`M${X(3) + e} ${Y.dc}H${X(4)}V${Y.sis - d - 2}`)}
  ${s(`M${X(3) + 74} ${Y.sis}H${X(4) - e - 2}`, [X(3) + 64, Y.sis - 12, 'sim'])}
  ${s(`M${X(4)} ${Y.sis + d}V${Y.vol - d - 2}`)}${s(`M${X(4) + e} ${Y.vol}H${X(5) - e - 2}`)}${s(`M${X(5) + e} ${Y.vol}H${X(6) - 76}`)}
  ${s(`M${X(6) + 74} ${Y.vol}H${X(7) - e - 2}`, [X(6) + 68, Y.vol - 10, 'não'])}${s(`M${X(6)} ${Y.vol - 58}V${Y.sis + d + 2}`, [X(6) + 8, 560, 'sim'])}
  ${s(`M${X(7)} ${Y.vol - d}V${Y.sis}H${X(6) + e + 2}`, [X(7) - 94, 525, 'sinal voltou'])}
  ${s(`M${X(6)} ${Y.sis - d}V${Y.dc + d + 2}`)}${s(`M${X(6) + e} ${Y.dc}H${X(7) - e - 2}`)}${s(`M${X(7)} ${Y.dc - d}V${Y.pop + d + 2}`)}
  ${no(0, 'pop', 'Cadastra quem|não usa celular')}${no(0, 'vol', 'Cadastra-se|como voluntário')}${no(0, 'sis', 'Guarda zona,|ponto e LGPD')}
  ${dec(1, 'dc', 'Aprova o|voluntário?')}${no(1, 'vol', 'Vê a recusa|e o motivo')}${no(2, 'dc', 'Acompanha|alertas INMET|e mapa')}${no(2, 'sis', 'Recebe webhook|199 ou chamado|manual')}
  ${dec(3, 'sis', 'Busca|automática?')}${no(3, 'dc', 'Aprova envio|da busca ativa')}${no(4, 'sis', 'Busca no raio|por categoria +|prioridade (vida)')}${no(4, 'vol', 'Vê prioridade,|baixa offline e|marca “Eu vou”')}${no(5, 'vol', 'Registra a visita|(vídeo ou texto) e|marca o resultado')}${dec(6, 'vol', 'Tem|sinal?')}${no(7, 'vol', 'Registro fica|na fila local|com selos')}
  ${no(6, 'sis', 'Resolvido encerra;|não resolvido vai|à Defesa Civil', '#ffebd8', '#c96400')}${no(6, 'dc', 'Vê os|encaminhados e|o registro')}${no(7, 'dc', 'Conclui ou|devolve aos|voluntários')}${no(7, 'pop', 'Vê o resultado|e o boletim da IA')}
  ${s(`M${X(7) - e} ${Y.pop}H${X(6) + 24}`)}${fim(X(6), Y.pop)}
  </svg></div>`;
}
const pgFluxo = () => pg('Fluxograma: da integração à decisão', 'Chamados chegam por webhook (disparo automático no raio por categoria, com aprovação opcional) ou abertura manual/INMET. Regra auditável prioriza risco à vida no app e no painel. Na visita, o voluntário registra o que aconteceu (vídeo curto ou texto) e marca o resultado: resolvido, não resolvido (vai para a Defesa Civil) ou inconclusivo. A IA entra só depois, nos dados dos chamados finalizados, para escrever o boletim público.', fluxo(), 'semp', 'RF1–RF15');

/* ---------- personas ---------- */
const pes = (nome, quem, q, itens) => `<article class="pes"><h2>${nome}<small>${quem}</small></h2><q>${q}</q><dl>${itens.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></article>`;
const notaP = 'Proto-personas fictícias, montadas com o que a Defesa Civil contou na abertura e com pesquisa na imprensa. Ainda não validadas em entrevista.';
const personas = () => pg('Personas: quem usa', notaP, `<div class="pers c3">
  ${pes('Marta, 46 anos', 'Agente da Defesa Civil. Usa o painel.', 'Preciso saber em que casa ninguém passou ainda.', [['Situação', 'Recebe chamados de vários canais e coordena a resposta. Depois do temporal, os relatos chegam soltos pelo WhatsApp.'], ['Precisa', 'Disparar busca ativa perto de cada chamado, ver quem corre mais risco e decidir rápido.'], ['Trava quando', 'Precisa olhar dezenas de visitas para achar as que ainda precisam dela.'], ['Na solução', 'Recebe só os casos que o voluntário não resolveu (aba “Encaminhados à Defesa Civil”), vê o registro da visita e o apoio da pessoa, e conclui ou devolve aos voluntários.']])}
  ${pes('Carla, 29 anos', 'Voluntária do NUPDEC no Barro Duro. Usa o app.', 'Quero ajudar, mas não sei em que casa faço falta.', [['Situação', 'Conhece o bairro e tem um celular simples. Depois do temporal, fica sem sinal.'], ['Precisa', 'Saber quem corre mais risco, o que observar antes de bater na porta e se alguém já vai.'], ['Trava quando', 'O aplicativo perde tudo por falta de internet, trava no GPS ou pede texto longo.'], ['Na solução', 'Vê a lista ordenada por risco à vida, liga antes para o apoio, registra a visita em vídeo curto ou texto e marca o resultado e acompanha a fila offline por selos claros.']])}
  ${pes('Rosane, 58 anos', 'Vizinha da Dona Neusa. Usa o app uma vez.', 'Se acontecer alguma coisa com ela, quem vai ficar sabendo?', [['Situação', 'Mora ao lado de uma idosa sozinha. Não quer ser voluntária.'], ['Precisa', 'Avisar que a vizinha existe, antes do próximo evento.'], ['Trava quando', 'O formulário é longo, confuso ou exige criar conta e senha.'], ['Na solução', 'Acessa o bloco “Conhece alguém que precisa?” sem login, preenche em blocos curtos (com máscara e erro no campo) e recebe o protocolo.']])}</div>`)
  + pg('Personas: para quem o sistema existe', notaP, `<div class="pers c2">
  ${pes('Dona Neusa, 84 anos', 'Mora sozinha e anda com dificuldade. Não usa celular.', 'Eu não quero incomodar ninguém.', [['Situação', 'Não recebe alerta por SMS nem por WhatsApp. Não liga para pedir ajuda.'], ['Precisa', 'Que alguém bata na porta: antes da água chegar ou depois que o temporal passar.'], ['O que falta hoje', 'Os endereços do Censo “não trazem idade, renda ou mobilidade dos moradores” (slide 22 da abertura). No RS em 2024, 51,4% das vítimas tinham 60+ anos.'], ['Na solução', 'Nunca abre o app. Entra automaticamente na busca ativa no raio do evento e sobe na prioridade quando há falta de luz, alagamento ou “Ninguém atendeu”.']])}
  ${pes('Jorge, 37 anos', 'Morador do Laranjal. Consulta a página pública.', 'Ouvi falar do NUPDEC, mas nem sei como funciona.', [['Situação', 'Viu a enchente de 2024 de perto e quer saber o que mudou.'], ['Precisa', 'Entender o que o NUPDEC faz, se a sua zona tem voluntários e como entrar.'], ['Trava quando', 'A informação está espalhada ou em linguagem técnica.'], ['Na solução', 'Vê os totais por zona e os últimos chamados (só categoria e zona), sem login e sem dado pessoal, e segue para o cadastro.']])}</div>`);

/* ---------- SWOT ---------- */
const li = (a) => `<ul>${a.map((x) => `<li>${x}</li>`).join('')}</ul>`;
const swot = () => pg('Matriz SWOT', '', `<div class="swot">
  <section class="s"><h2>Forças (internas)</h2>${li(['IA aberta e local (Qwen3) só nos dados dos chamados finalizados: escreve o boletim público e o sistema confere cada número e cada zona antes de publicar.', 'Busca ativa automática com raio por categoria e prioridade auditável (“vida primeiro”): risco à vida e vulnerabilidade × evento na mesma ordem no app e no painel.', 'Offline-first de campo: registro da visita em vídeo curto ou texto, fila SQLite com selos de estado e erros claros, e sincronização automática.', 'Software livre (MIT/Apache-2.0), login, LGPD; quem foi à casa decide o resultado e a Defesa Civil recebe só os não resolvidos.'])}</section>
  <section class="w"><h2>Fraquezas (internas)</h2>${li(['Base de teste com dados fictícios e 150 relatos sintéticos; pesos da pontuação de prioridade e raios por categoria são estimativas a validar com a Defesa Civil.', 'O boletim da IA ainda não foi avaliado com dados reais de visitas; com o modelo local fora do ar, a página usa o texto automático.', 'Compressão nativa do vídeo no app exige build de desenvolvimento (no Expo Go grava direto em 480p).', 'Só alcança na busca ativa quem foi cadastrado antes do evento por família, vizinho ou voluntário.'])}</section>
  <section class="o"><h2>Oportunidades (externas)</h2>${li(['O NUPDEC já existe como modelo de proteção comunitária: damos a ferramenta, não criamos a rede.', 'Integração direta por webhook com centrais existentes (199, WhatsApp da COINPEL, concessionárias de energia e água).', 'PL 7201/25 e PL 1274/24 preveem cadastrar pessoas com deficiência em área de risco; no RS em 2024, 51,4% das vítimas tinham 60+ anos.', 'O RS tem 497 municípios: para outra cidade, trocam-se os polígonos locais e o código do INMET; contratação via CPSI (Marco Legal das Startups).'])}</section>
  <section class="t"><h2>Ameaças (externas)</h2>${li(['Voluntários podem se afastar em períodos sem evento. Resposta: transparência pública, fluxo sem atrito e reconhecimento.', 'Dados sensíveis (LGPD). Resposta: servidor municipal, exclusão definitiva em cascata, desativação limpa e página pública só com totais.', 'Risco para quem vai a campo. Resposta: visita liberada só após o período de segurança e aviso fixo no detalhe.', 'INMET ou GPU fora do ar. Resposta: exibe “indisponível” sem inventar aviso; travas de segurança e fallback local por regras mantêm tudo no ar.'])}</section></div>`);

/* ---------- documentos ---------- */
const wireframe = capa('Wireframe de baixa fidelidade', 'Fluxograma, estrutura das telas e rastreabilidade de requisitos (RF1–RF15)')
  + pgFluxo()
  + pg('App: virar voluntário', 'O fluxo segue da esquerda para a direita. Campos com * são obrigatórios; o erro diz o nome do campo.', `<div class="fila">${ft('inicio', {}, 'Início em 2 blocos', 'Voluntários no topo; cartão “Conhece alguém que precisa?” sem login.')}${ft('cadastro', {}, 'Seus dados', 'Nome, CPF conferido, telefone e senha.')}${ft('endereco', {}, 'Endereço', '“Usar minha localização atual” no topo preenche rua, número e bairro; CEP conferido.')}${ft('situacao', { enviouCadastro: true }, 'Aguardando aprovação', '“Ler os termos” abre o texto; o aceite só libera depois de “Li os termos”. Depois, a situação aparece em selo.')}</div>`, '', 'RF1 · RF2')
  + pg('App: cadastrar quem está fora do digital', 'Familiar, vizinho ou apoio cadastra sem criar conta. A Defesa Civil aprova antes de a pessoa entrar nas buscas.', `<div class="fila">${ft('inicio', {}, 'Conhece alguém que precisa?', 'Cartão próprio na tela inicial, sem login.')}${ft('pessoa', {}, 'Quem é e como está', 'As 4 condições fixas: sozinha, pouca mobilidade, acamada, deficiência.')}${ft('pessoaEndereco', {}, 'Onde mora e apoio', 'Mesmo formulário de endereço; apoio opcional para a ligação antes da visita.')}${ft('protocolo', { neusa: true }, 'Protocolo', 'Mostra o protocolo e explica que a Defesa Civil ainda aprova.')}</div>`, '', 'RF3 · RF4')
  + pg('App: visitar e relatar, com ou sem sinal', 'Funciona sem internet: chamados, visitas e vídeos ficam no celular e sobem sozinhos quando o sinal volta.', `<div class="fila">${ft('chamados', ok, 'Chamados', 'Primeiro os da sua zona e sem ninguém indo; prioridade e as 4 condições com ✓ ou ✕.')}${ft('detalhe', ok, 'Ficha da visita', 'Bloco “Antes de bater na porta”, mapa, telefone e “Eu vou”.')}${ft('relato', { ...ok, sinal: false }, 'Câmera direta (1 min)', 'Gravação imediata (ou texto), GPS em segundo plano sem travar.')}${ft('fila', { ...ok, sinal: false, fila: 1 }, 'Fila com selos e erros', 'Mostra “Esperando sinal” e “Não aceito” com ações lado a lado.')}</div>`, '', 'RF8 · RF9 · RF10')
  + pg('Painel: voluntários e menu', 'Painel da Defesa Civil. Menu: Chamados, Voluntários, Moradores, Mapa, Alertas; à direita Integrações, Configurações, Página pública e Sair.', lado('voluntarios', { enviouCadastro: true }, [['1. Pendência no topo', 'Pendentes abrem acima da tabela com Aprovar em 1 clique e Recusar com motivo.'], ['2. Menu completo', 'Contador de pendentes ao lado de Voluntários e links diretos para Pessoas e Mapa.'], ['3. Filtros e LGPD', 'Busca + selects de situação e zona; desativação limpa preserva relatos.']]), '', 'RF2')
  + pg('Painel: integrações, avisos e mapa', '', lado('alertas', ok, [['1. Webhook de integração', 'Recebe chamado externo com token em hash e gera busca ativa no raio.'], ['2. Raio por categoria', 'Árvore 100 m, alagamento 300 m, vendaval 500 m, falta de luz 1.000 m (configurável).'], ['3. Avisos oficiais', 'INMET e nível do canal (ou “indisponível”, sem inventar dado).'], ['4. Mapa Leaflet', 'Zonas, pessoas vulneráveis ativas e círculo da busca ativa.']]), '', 'RF4 · RF5 · RF6')
  + pg('Painel: disparar busca ativa', '', lado('abrir', ok, [['1. Regra geográfica', 'Busca pessoas ativas no raio por categoria ou polígono da zona/bairro.'], ['2. Prioridade (vida primeiro)', 'Regra auditável ordena risco à vida e vulnerabilidade × evento igual no app e painel.'], ['3. Automático ou com aprovação', 'Sem duplicar buscas abertas; configurável em Configurações.']]), '', 'RF6 · RF7')
  + pg('Painel: fila de trabalho e prioridade', '', lado('chamados', { ...ok, interesse: true, recebido: true }, [['1. Abas com contagens', 'Encaminhados à Defesa Civil, Em campo, Sem voluntário, Encerrados e Todos.'], ['2. Prioridade na linha', 'Selo de prioridade e as 4 condições com ✓ ou ✕, iguais às do app.'], ['3. Colunas ordenáveis', 'Zona, Abertura, Atualização (hora em que o voluntário salvou a visita) e Situação. Clique na linha abre o chamado.']]), '', 'RF7 · RF13')
  + pg('Painel: registro da visita e encaminhados', '', lado('detalhe', { ...ok, interesse: true, recebido: true }, [['1. Registro da visita', 'Vídeo curto ou texto do voluntário, com hora e comentários abaixo.'], ['2. Resultado do voluntário', 'Quem foi à casa marcou “não resolvido”: o chamado veio para a Defesa Civil. Apoio da pessoa à vista.'], ['3. Dois botões claros', 'Concluir ou Devolver aos voluntários, com comentário.']]), '', 'RF10 · RF13 · RF14')
  + pg('Painel: moradores fora do digital', '', lado('pessoas', ok, [['1. Aprovar cadastro', 'Cadastros novos aguardam no topo. “Aprovar cadastro” abre a revisão com todos os dados, CPF e ponto no mapa.'], ['2. Visita atual na lista', 'Estado da última busca ativa e link para o chamado.'], ['3. LGPD', 'Só a Defesa Civil inativa ou exclui; a exclusão apaga chamados, relatos e vídeos.']]), '', 'RF3')
  + pg('Página pública: início (landing)', 'Site aberto, sem login. Menu: Início → Transparência → Participar.', lado('inicio', ok, [['1. Problema primeiro', 'Título: “Quando o alerta não chega pelo celular, o FarolPel chega na porta.” Ilustração do farol ao lado.'], ['2. Conectados e fora do digital', 'Mostra quem não recebe o alerta, com dado do IBGE.'], ['3. Fases e passos', 'Prevenir, alertar, responder, recuperar; e os 6 passos do chamado até a porta.']]), '', 'RF15')
  + pg('Página pública: participar', '', lado('participar', ok, [['1. Três passos', 'Cadastro no app, aprovação da Defesa Civil e escolha de onde ajudar.'], ['2. Quem não usa celular', 'Familiar, vizinho ou apoio cadastra pelo app, sem conta.']]), '', 'RF1 · RF3')
  + pg('Página pública: transparência', '', lado('publica', ok, [['1. Totais', 'Voluntários, moradores, visitas esperando e feitas.'], ['2. Resumo das visitas (IA)', 'Escrito pela IA local e aberta; o sistema confere cada número e cada zona antes de publicar.'], ['3. Sem dado pessoal', 'Só totais por zona e por necessidade. Nenhum nome, endereço ou vídeo.']]), '', 'RF15 · RF17');

const cor = (h, n, u) => `<div class="cor"><i style="background:${h}"></i><span><b>${n}</b> ${h}<br><span class="sec">${u}</span></span></div>`;
const guia = pg('Guia visual (alinhado ao Figma)', 'Paleta, tipografia e componentes aplicados no painel React e no app React Native, com acessibilidade WCAG AA.', `<div class="guia"><div><h2>Princípios</h2>
  ${[['Uma decisão por tela', 'Botão principal sempre em destaque, ao alcance do polegar no app.'], ['Sem sinal não é erro', 'A faixa do topo avisa o estado da rede e o trabalho segue em SQLite.'], ['Registrar sem formulário', 'Um vídeo curto ou um texto registra a visita, sem formulário longo.'], ['Quem foi decide', 'O voluntário marca o resultado; a IA não decide nada sobre a visita.'], ['Cor nunca fala sozinha', 'Todo estado combina texto e ícone; laranja usa tinta escura (#19011a).'], ['Português do dia a dia', '“Eu vou” em vez de “Confirmar interesse”.']].map(([a, b]) => `<p class="pr"><b>${a}</b>${b}</p>`).join('')}</div>
  <div><h2>Cores (Figma)</h2>${cor('#263db6', 'Azul NUPDEC', 'Barra superior, títulos, opção marcada')}${cor('#ff7f00', 'Laranja ação', 'CTA principal com texto escuro #19011a')}${cor('#006354', 'Verde', 'Aprovado, enviado, concluído')}${cor('#ffc53d', 'Amarelo', 'Sem sinal e pendências, com texto escuro')}${cor('#f4f6fc', 'Fundo', 'Fundo do painel e do app')}${cor('#19011a', 'Tinta', 'Texto principal e contraste no laranja')}<p class="sec">CONTRASTE</p></div>
  <div><h2>Letra e componentes</h2><div class="amostra"><p style="font-size:34px;font-weight:700;line-height:1.1">Inter</p><p class="sec">Licença livre (OFL). Corpo de 16 a 20 px no app.</p><button class="bt">Ação principal</button><button class="bt azul">Ação estrutural</button><button class="bt sec2">Ação secundária</button><div class="lin"><span class="selo verde">Aprovado</span><span class="selo laranja">Busca ativa</span><span class="selo azul">IA · Qwen3</span></div><p class="sec">Botões principais do app com 54 px de altura.</p></div></div></div>`, '', 'Design System · WCAG 2.2 AA');
// Contraste calculado pela fórmula da WCAG, para o número do guia não ser chute
const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const pares = [
  ['#ffffff', '#263db6'], // texto branco no azul NUPDEC
  ['#19011a', '#ff7f00'], // texto escuro no laranja ação
  ['#006354', '#def5eb'], // selo verde
  ['#2b1f00', '#ffc53d'], // faixa sem sinal
  ['#57596e', '#f4f6fc'], // texto secundário no fundo
  ['#8a3c00', '#ffebd8'], // selo busca ativa
  ['#1d3196', '#e7ecfa'], // selo/bloco azul
].map(([a, b]) => contraste(a, b));
if (Math.min(...pares) < 4.5) throw new Error(`Contraste abaixo de 4,5:1 (${Math.min(...pares).toFixed(2)})`);
const guiaOk = guia.replace('CONTRASTE', `Menor contraste entre os pares de texto conferidos: ${Math.min(...pares).toFixed(1).replace('.', ',')}:1. O mínimo da WCAG AA é 4,5:1.`);

const ux = capa('UX/Design dos protótipos', 'Personas, guia visual (Figma), telas do app e painel, com rastreabilidade RF1–RF15. Dados fictícios.')
  + personas() + guiaOk
  + pg('App: entrar e cadastrar', '', `<div class="fila">${ft('inicio', {}, 'Hierarquia clara', 'Voluntários no topo; vizinho cadastra vulnerável em cartão dedicado, sem login.')}${ft('cadastro', {}, 'Cadastro em blocos', 'Máscara automática do telefone, erro no campo, GPS e aceite LGPD.')}${ft('situacao', { enviouCadastro: true }, 'Minha conta (pendente)', 'Dados em lista com selo de situação e aviso claro de espera.')}${ft('situacao', { enviouCadastro: true, aprovado: true }, 'Minha conta (aprovado)', 'Selo verde, “Sair da conta” e “Sair da plataforma” separado abaixo.')}</div>`, '', 'RF1 · RF2')
  + pg('App: cadastrar quem não usa celular', '', `<div class="fila" style="justify-content:center;gap:150px">${ft('pessoa', {}, 'Uma tela só (sem login)', 'Blocos curtos e opções de tocar em vez de digitar. GPS na casa para a busca ativa.')}${ft('protocolo', { neusa: true }, 'Confirmação com protocolo', 'Explica que ela entra na busca ativa e guarda o protocolo.')}</div>`, '', 'RF3 · RF4')
  + pg('App: escolher onde ajudar', '', `<div class="fila" style="justify-content:center;gap:110px">${ft('chamados', ok, 'Vida primeiro', 'Lista agrupada em SQLite, ordenada por risco à vida com motivo visível.')}${ft('detalhe', ok, 'Antes de bater na porta', 'Observação e condições em destaque, mapa e telefone lado a lado.')}${ft('detalhe', { ...ok, interesse: true }, 'Ações rápidas na visita', '“Cheguei: gravar relato”, “Ninguém atendeu” e “Não vou mais”.')}</div>`, '', 'RF8 · RF9')
  + pg('App: relatar em vídeo sem sinal', '', `<div class="fila">${ft('relato', { ...ok, sinal: false }, 'Câmera direta', 'Abre direto gravando (até 1 min) ou texto; GPS roda em segundo plano.')}${ft('relato', { ...ok, sinal: false, video: true }, 'Sem travar ao salvar', 'Prévia compacta (480p, máx. 10 MB) vai direto para “Relato salvo”.')}${ft('fila', { ...ok, sinal: false, fila: 1 }, 'Fila com selos e erros', '“Esperando sinal” e “Não aceito” com erro claro e ações lado a lado.')}${ft('fila', { ...ok, recebido: true }, 'Tudo enviado', 'Confirmação com ícone verde quando o sinal volta e o vídeo sobe.')}</div>`, '', 'RF10')
  + pg('Painel: aprovar voluntários', '', lado('voluntarios', { enviouCadastro: true }, [['Pendentes no topo', 'Aprovar leva 1 clique; recusar pede motivo na linha; contador no menu.'], ['Menu completo', 'Acesso direto a Chamados, Voluntários, Pessoas e Mapa na barra superior.'], ['Filtros e LGPD', 'Busca + selects de situação e zona; desativação limpa preserva relatos.']]), '', 'RF2')
  + pg('Painel: da integração à busca ativa', '', lado('alertas', ok, [['Webhook + raio por categoria', 'Árvore 100 m, alagamento 300 m, vendaval 500 m, falta de luz 1.000 m (configurável).'], ['Avisos oficiais', 'INMET e nível do canal sem dado inventado (“indisponível” se cair).'], ['Mapa Leaflet', 'No produto, Leaflet + OpenStreetMap e polígonos locais sem serviço pago.']]), '', 'RF4 · RF5 · RF6')
  + pg('Painel: busca ativa e prioridade', '', lado('abrir', ok, [['Automática por padrão', 'Configurável para exigir aprovação da Defesa Civil antes do envio.'], ['Vida primeiro (auditável)', 'Urgência, “Ninguém atendeu”, divergência e vulnerabilidade × evento sobem no topo.'], ['Sem duplicar', 'Quem já tem busca ativa aberta recebe a nova origem ligada ao mesmo chamado.']]), '', 'RF6 · RF7')
  + pg('Painel: fila de trabalho', '', lado('chamados', { ...ok, interesse: true, recebido: true }, [['Abas com contagens', 'Encaminhados à Defesa Civil, Em campo, Sem voluntário, Encerrados e Todos.'], ['Prioridade na linha', 'Motivo do risco e resultado do voluntário visíveis.'], ['Só chamados de pessoas', 'O chamado de fora só gera as buscas ativas.']]), '', 'RF7 · RF13')
  + pg('Painel: o voluntário decide, a Defesa Civil conclui os encaminhados', '', lado('detalhe', { ...ok, interesse: true, recebido: true }, [['Registro da visita', 'Vídeo curto ou texto, com comentários abaixo.'], ['Resultado do voluntário', 'Não resolvido: veio para a Defesa Civil, com o apoio da pessoa à vista.'], ['Concluir ou devolver', 'A Defesa Civil conclui ou devolve aos voluntários com comentário.']]), '', 'RF10 · RF13 · RF14')
  + pg('Painel: pessoas vulneráveis e LGPD', '', lado('pessoas', ok, [['Visita atual na lista', 'Estado da última busca ativa e link “Abrir chamado” sem repetir a zona.'], ['Contato e inativação', 'Telefone clicável (tel:); só a Defesa Civil inativa após confirmação.'], ['Exclusão definitiva', 'Hard delete em cascata apaga chamados, relatos e vídeos (LGPD).']]), '', 'RF3')
  + pg('Página pública de transparência', '', lado('publica', { ...ok, concluida: true }, [['Conceito escolhido', '“Quem cuida do seu bairro é você.” com Como funciona, Transparência e Participar.'], ['Prestação de contas', 'Totais gerais, por zona e últimos chamados agrupados por categoria e zona.'], ['Privacidade', 'Sem login e sem dado pessoal: nomes, endereços e vídeos nunca aparecem.']]), '', 'RF15');

// Só o wireframe: node entregas/fonte/gerar.mjs wireframe
if (process.argv[2] === 'wireframe') {
  // HTML_SAIDA=arquivo.html grava só o HTML (para imprimir com outro navegador)
  if (process.env.HTML_SAIDA) { writeFileSync(process.env.HTML_SAIDA, html(`${NOME}: wireframe`, wireframe, 'wire')); process.exit(0); }
  pdf(obrig('5-wireframe.pdf'), `${NOME}: wireframe`, wireframe, 'wire');
  rmSync(tmp, { recursive: true, force: true });
  console.log('Gerado entregas/obrigatorias/5-wireframe.pdf');
  process.exit(0);
}
pdf(obrig('5-wireframe.pdf'), `${NOME}: wireframe`, wireframe, 'wire');
pdf(obrig('6-ux-design.pdf'), `${NOME}: UX/Design`, ux);
pdf(opc('personas.pdf'), `${NOME}: personas`, personas());
pdf(opc('matriz-swot.pdf'), `${NOME}: matriz SWOT`, swot());
pdf(opc('fluxograma.pdf'), `${NOME}: fluxograma`, pgFluxo());
png(opc('matriz-swot.png'), 'SWOT', swot());
png(opc('fluxograma.png'), 'Fluxograma', pgFluxo());

await import('./gerar-mockup.mjs');
rmSync(tmp, { recursive: true, force: true });
console.log('Gerado em entregas/obrigatorias e entregas/opcionais');
