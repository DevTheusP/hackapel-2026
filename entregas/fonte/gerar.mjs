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
  ${faixa(0, 150, 'Família,|vizinhos e|população', '#f4f6fc')}${faixa(150, 195, 'Defesa Civil|(painel)', '#e7ecfa')}${faixa(345, 190, 'Sistema|e IA', '#f4f6fc')}${faixa(535, 210, 'Voluntário|do NUPDEC|(app)', '#e7ecfa')}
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
  ${dec(3, 'sis', 'Busca|automática?')}${no(3, 'dc', 'Aprova envio|da busca ativa')}${no(4, 'sis', 'Busca ativa no|raio (300 m) ou|polígono')}${no(4, 'vol', 'Baixa chamados|offline e marca|“Eu vou”')}${no(5, 'vol', 'Visita a casa:|vídeo (até 1 min)')}${dec(6, 'vol', 'Tem|sinal?')}${no(7, 'vol', 'Vídeo fica|na fila local|do celular')}
  ${no(6, 'sis', 'IA transcreve,|resume e sugere|decisão', '#ffebd8', '#c96400')}${no(6, 'dc', 'Revisa vídeo,|resumo e|sugestão da IA')}${no(7, 'dc', 'Conclui ou|mantém ativo')}${no(7, 'pop', 'Vê os totais|na página pública')}
  ${s(`M${X(7) - e} ${Y.pop}H${X(6) + 24}`)}${fim(X(6), Y.pop)}
  </svg></div>`;
}
const pgFluxo = () => pg('Fluxograma: da integração à decisão', 'Chamados chegam por webhook (disparo automático da busca ativa no raio de 300 m, com aprovação opcional) ou abertura manual/INMET. A IA transcreve (Whisper), resume e sugere (Qwen3 com fallback); quem decide é sempre a Defesa Civil.', fluxo(), 'semp', 'RF1–RF15');

/* ---------- personas ---------- */
const pes = (nome, quem, q, itens) => `<article class="pes"><h2>${nome}<small>${quem}</small></h2><q>${q}</q><dl>${itens.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></article>`;
const notaP = 'Proto-personas fictícias, montadas com o que a Defesa Civil contou na abertura e com pesquisa na imprensa. Ainda não validadas em entrevista.';
const personas = () => pg('Personas: quem usa', notaP, `<div class="pers c3">
  ${pes('Marta, 46 anos', 'Agente da Defesa Civil. Usa o painel.', 'Preciso saber em que casa ninguém passou ainda.', [['Situação', 'Recebe chamados de vários canais e coordena a resposta. Depois do temporal, os relatos chegam soltos, muitos pelo WhatsApp.'], ['Precisa', 'Disparar busca ativa perto de cada chamado, ver quem já foi checado e decidir o encaminhamento.'], ['Trava quando', 'Tem que assistir a dezenas de relatos longos para achar os casos graves.'], ['Na solução', 'Aprova voluntários, acompanha buscas ativas no mapa, lê o resumo e a sugestão da IA e decide concluir ou manter ativo.']])}
  ${pes('Carla, 29 anos', 'Voluntária do NUPDEC no Barro Duro. Usa o app.', 'Quero ajudar, mas não sei em que casa faço falta.', [['Situação', 'Conhece o bairro e tem um celular simples. Depois do temporal, fica sem sinal.'], ['Precisa', 'Saber quem visitar, se alguém já vai e se é seguro sair.'], ['Trava quando', 'O aplicativo perde tudo por falta de internet ou pede texto longo.'], ['Na solução', 'Baixa os chamados, marca “Eu vou” e grava um vídeo curto (até 1 min). Sem sinal, o vídeo espera na fila local.']])}
  ${pes('Rosane, 58 anos', 'Vizinha da Dona Neusa. Usa o app uma vez.', 'Se acontecer alguma coisa com ela, quem vai ficar sabendo?', [['Situação', 'Mora ao lado de uma idosa sozinha. Não quer ser voluntária.'], ['Precisa', 'Avisar que a vizinha existe, antes do próximo evento.'], ['Trava quando', 'O formulário é longo ou exige criar conta e senha.'], ['Na solução', 'Cadastra a vizinha em uma tela (sem login) e recebe um protocolo.']])}</div>`)
  + pg('Personas: para quem o sistema existe', notaP, `<div class="pers c2">
  ${pes('Dona Neusa, 84 anos', 'Mora sozinha e anda com dificuldade. Não usa celular.', 'Eu não quero incomodar ninguém.', [['Situação', 'Não recebe alerta por SMS nem por WhatsApp. Não liga para pedir ajuda.'], ['Precisa', 'Que alguém bata na porta: antes da água chegar ou depois que o temporal passar.'], ['O que falta hoje', 'Os endereços do Censo “não trazem idade, renda ou mobilidade dos moradores” (slide 22 da abertura). Ninguém vê que ela está ali.'], ['Na solução', 'Nunca abre o app. Entra automaticamente na busca ativa quando um chamado cai perto da sua casa.']])}
  ${pes('Jorge, 37 anos', 'Morador do Laranjal. Consulta a página pública.', 'Ouvi falar do NUPDEC, mas nem sei como funciona.', [['Situação', 'Viu a enchente de 2024 de perto e quer saber o que mudou.'], ['Precisa', 'Entender o que o NUPDEC faz, se a sua zona tem voluntários e como entrar.'], ['Trava quando', 'A informação está espalhada ou em linguagem técnica.'], ['Na solução', 'Vê os totais por zona e os últimos chamados (só categoria e zona), sem login e sem dado pessoal, e segue para o cadastro.']])}</div>`);

/* ---------- SWOT ---------- */
const li = (a) => `<ul>${a.map((x) => `<li>${x}</li>`).join('')}</ul>`;
const swot = () => pg('Matriz SWOT', '', `<div class="swot">
  <section class="s"><h2>Forças (internas)</h2>${li(['IA medida em 150 falas de visita cegas: decisão sugerida certa em 88,0% (palavras-chave 57,3%, p < 0,001) e 19/19 urgências mantidas abertas; transcrição local (Whisper) e modelo aberto (Qwen3).', 'Busca ativa automática por raio (300 m) ou polígono a partir de chamados recebidos por webhook.', 'Pensado para funcionar sem sinal: chamados e relatos em vídeo (até 1 min) ficam em SQLite no celular.', 'Software livre (MIT/Apache-2.0), login, regras LGPD e execução local sem chave paga. A Defesa Civil sempre decide.'])}</section>
  <section class="w"><h2>Fraquezas (internas)</h2>${li(['Base de teste com dados fictícios e relatos sintéticos escritos/rotulados por IA; falta validar com relatos reais anonimizados dos NUPDECs.', 'O número de acerto da IA é do qwen3:8b em GPU; o qwen3:4b sem GPU e a acurácia formal do Whisper em amostra rotulada ainda não foram medidos.', 'Compressão nativa do vídeo no app exige build de desenvolvimento (no Expo Go grava direto em 480p).', 'Só alcança na busca ativa quem foi cadastrado antes do evento.'])}</section>
  <section class="o"><h2>Oportunidades (externas)</h2>${li(['O NUPDEC já existe como modelo de proteção comunitária: damos a ferramenta, não criamos a rede.', 'Integração direta por webhook com centrais existentes (199, WhatsApp da COINPEL, concessionárias).', 'PL 7201/25 e PL 1274/24, aprovados em comissão, preveem cadastrar pessoas com deficiência em área de risco.', 'O RS tem 497 municípios: para outra cidade, trocam-se os polígonos locais e o código do INMET; contratação via CPSI (Marco Legal das Startups).'])}</section>
  <section class="t"><h2>Ameaças (externas)</h2>${li(['Voluntários podem se afastar em períodos sem evento. Resposta: transparência e reconhecimento.', 'Dados sensíveis (LGPD). Resposta: servidor do município, exclusão definitiva, desativação limpa e página pública só com totais.', 'Risco para quem vai a campo. Resposta: visita liberada só depois do período de segurança.', 'Avisos do INMET ou GPU fora do ar. Resposta: exibe “indisponível” sem inventar aviso e fallback local por regras mantém tudo no ar.'])}</section></div>`);

/* ---------- documentos ---------- */
const wireframe = capa('Wireframe de baixa fidelidade', 'Fluxograma, estrutura das telas e rastreabilidade de requisitos (RF1–RF15)')
  + pgFluxo()
  + pg('App: entrar e cadastrar', '', `<div class="fila">${ft('inicio', {}, 'Início', 'Entrar/ser voluntário (com login) ou cadastrar vulnerável (sem login).')}${ft('cadastro', {}, 'Cadastro do voluntário', 'Nome, telefone, senha, localização (zona automática) e LGPD.')}${ft('situacao', { enviouCadastro: true }, 'Situação do cadastro', 'Espera a Defesa Civil aprovar.')}${ft('pessoa', {}, 'Pessoa vulnerável', 'Qualquer vizinho preenche, sem conta.')}</div>`, '', 'RF1 · RF3 · RF4')
  + pg('App: visitar e relatar, com ou sem sinal', '', `<div class="fila">${ft('chamados', ok, 'Chamados', 'Lista de busca ativa salva em SQLite, com quantos já vão.')}${ft('detalhe', ok, 'Detalhe', 'Selo de busca ativa, endereço e hora segura.')}${ft('relato', { ...ok, sinal: false }, 'Relato em vídeo', 'Vídeo de até 1 min (480p) ou “Ninguém atendeu”.')}${ft('fila', { ...ok, sinal: false, fila: 1 }, 'Fila de envio', 'Sem sinal, o vídeo espera no celular.')}</div>`, '', 'RF8 · RF9 · RF10')
  + pg('Painel: voluntários', '', lado('voluntarios', { enviouCadastro: true }, [['1. Acesso autenticado', 'Painel /admin protegido por login da Defesa Civil.'], ['2. Pendência primeiro', 'O que espera decisão fica acima da tabela, com badge no menu.'], ['3. Recusa e LGPD', 'Recusa pede motivo; desativação apaga dados pessoais e preserva relatos.']]), '', 'RF2')
  + pg('Painel: integrações, avisos e mapa', '', lado('alertas', ok, [['1. Webhook de integração', 'Recebe chamado externo com token em hash e gera busca ativa no raio.'], ['2. Avisos oficiais', 'INMET e nível do canal (ou “indisponível”, sem inventar dado).'], ['3. Mapa', 'Zonas, pessoas vulneráveis ativas e círculo do raio (300 m).'], ['4. Abertura manual', 'Também permite abrir chamado a partir de aviso ou manualmente.']]), '', 'RF4 · RF5 · RF6')
  + pg('Painel: disparar busca ativa', '', lado('abrir', ok, [['1. Regra geográfica', 'Busca pessoas ativas no raio (padrão 300 m) ou polígono da zona/bairro.'], ['2. Sem duplicar', 'Quem já tem busca ativa aberta não recebe chamado repetido.'], ['3. Automático ou com aprovação', 'Configurável pela Defesa Civil em Configurações.']]), '', 'RF6 · RF7')
  + pg('Painel: buscas ativas e concordância da IA', '', lado('chamados', { ...ok, interesse: true, recebido: true }, [['1. Concordância da IA', 'Faixa no topo exibe quantas sugestões da IA a Defesa Civil confirmou.'], ['2. Progresso', 'Buscas ativas criadas, sugestões pendentes e concluídos.'], ['3. “Quem vai”', 'Mostra casas sem nenhum voluntário.']]), '', 'RF7 · RF13')
  + pg('Painel: vídeo, transcrição e sugestão da IA', '', lado('detalhe', { ...ok, interesse: true, recebido: true }, [['1. Original à esquerda', 'Player único de vídeo (até 1 min) e transcrição local (Whisper).'], ['2. IA à direita', 'Bloco “A IA sugere” com resumo e decisão sugerida (Qwen3).'], ['3. Decisão e histórico', 'Comentário pré-preenchido editável, botões Concluir/Manter ativo e histórico.']]), '', 'RF11 · RF12 · RF13 · RF14')
  + pg('Painel: pessoas vulneráveis e LGPD', '', lado('pessoas', ok, [['1. Busca por protocolo', 'Filtra por nome, protocolo, zona e status (ativas ou inativadas).'], ['2. Inativação humana', 'Só a Defesa Civil inativa após confirmar com família/vizinho.'], ['3. Exclusão definitiva', 'Hard delete em cascata apaga chamados, relatos e vídeos (LGPD).']]), '', 'RF3')
  + pg('Página pública de transparência', '', lado('publica', ok, [['1. Conceito escolhido', '“Quem cuida do seu bairro é você.” com menu público completo.'], ['2. Totais e últimos chamados', 'Indicadores gerais, por zona e últimos chamados (só categoria e zona).'], ['3. Sem dado pessoal', 'Nenhum nome, endereço ou vídeo aparece na rota pública.']]), '', 'RF15');

const cor = (h, n, u) => `<div class="cor"><i style="background:${h}"></i><span><b>${n}</b> ${h}<br><span class="sec">${u}</span></span></div>`;
const guia = pg('Guia visual (alinhado ao Figma)', 'Paleta, tipografia e componentes aplicados no painel React e no app React Native, com acessibilidade WCAG AA.', `<div class="guia"><div><h2>Princípios</h2>
  ${[['Uma decisão por tela', 'Botão principal sempre em destaque, ao alcance do polegar no app.'], ['Sem sinal não é erro', 'A faixa do topo avisa o estado da rede e o trabalho segue em SQLite.'], ['Gravar é mais fácil que digitar', 'Um vídeo de até 1 min substitui formulários longos. Texto é opcional.'], ['A IA sugere, a pessoa decide', 'Resumo e sugestão têm rótulo próprio ao lado do vídeo e da transcrição.'], ['Cor nunca fala sozinha', 'Todo estado combina texto e ícone; laranja usa tinta escura (#19011a).'], ['Português do dia a dia', '“Eu vou” em vez de “Confirmar interesse”.']].map(([a, b]) => `<p class="pr"><b>${a}</b>${b}</p>`).join('')}</div>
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
  ['#1d3196', '#e7ecfa'], // selo/bloco IA
].map(([a, b]) => contraste(a, b));
if (Math.min(...pares) < 4.5) throw new Error(`Contraste abaixo de 4,5:1 (${Math.min(...pares).toFixed(2)})`);
const guiaOk = guia.replace('CONTRASTE', `Menor contraste entre os pares de texto conferidos: ${Math.min(...pares).toFixed(1).replace('.', ',')}:1. O mínimo da WCAG AA é 4,5:1.`);

const ux = capa('UX/Design dos protótipos', 'Personas, guia visual (Figma), telas do app e painel, com rastreabilidade RF1–RF15. Dados fictícios.')
  + personas() + guiaOk
  + pg('App: entrar e cadastrar', '', `<div class="fila">${ft('inicio', {}, 'Dois caminhos claros', 'Voluntário faz login/cadastro; vizinho cadastra vulnerável sem conta.')}${ft('cadastro', {}, 'Cadastro curto', 'Zona automática pelo GPS, senha e aceite dos termos LGPD.')}${ft('situacao', { enviouCadastro: true }, 'Espera sem dúvida', 'Diz o que acontece e que não falta nada.')}${ft('situacao', { enviouCadastro: true, aprovado: true }, 'Aprovado', 'Leva direto para os chamados de busca ativa.')}</div>`, '', 'RF1 · RF2')
  + pg('App: cadastrar quem não usa celular', '', `<div class="fila" style="justify-content:center;gap:150px">${ft('pessoa', {}, 'Uma tela só (sem login)', 'Opções de tocar em vez de digitar. Preenchido na casa, pega o ponto exato para a busca ativa.')}${ft('protocolo', { neusa: true }, 'Confirmação com protocolo', 'Explica que ela entra na busca ativa e guarda o protocolo.')}</div>`, '', 'RF3 · RF4')
  + pg('App: escolher onde ajudar', '', `<div class="fila" style="justify-content:center;gap:110px">${ft('chamados', ok, 'Busca ativa em primeiro', 'Lista salva em SQLite, destacando quem não pediu ajuda e tem menos voluntários.')}${ft('detalhe', ok, 'Segurança antes da visita', 'Mostra a origem do chamado e a partir de que hora ir.')}${ft('detalhe', { ...ok, interesse: true }, 'Sem compromisso rígido', 'Dá para desistir, e o contador se ajusta.')}</div>`, '', 'RF8 · RF9')
  + pg('App: relatar em vídeo sem sinal', '', `<div class="fila">${ft('relato', { ...ok, sinal: false }, 'Vídeo de até 1 min', 'Botão grande para gravar. Também oferece “Ninguém atendeu” sem tirar do mapa.')}${ft('relato', { ...ok, sinal: false, video: true }, 'Pronto para salvar', 'Comprimido em 480p (máx. 10 MB), pronto para a fila offline.')}${ft('fila', { ...ok, sinal: false, fila: 1 }, 'Guardado no celular', 'Upload em 3 passos (URL assinada) acontece quando o sinal volta.')}${ft('fila', { ...ok, recebido: true }, 'Confirmado pela API', 'Avisa “Enviado. A Defesa Civil vai analisar.” e apaga o vídeo local.')}</div>`, '', 'RF10')
  + pg('Painel: aprovar voluntários', '', lado('voluntarios', { enviouCadastro: true }, [['Pendência em destaque', 'Aprovar leva um clique; barra superior mostra contagem pendente.'], ['Só aprovado vai a campo', 'Antes disso, o app não mostra nenhum chamado nem endereço.'], ['Desativação LGPD', 'Apaga dados pessoais e preserva relatos como “Voluntário inativo”.']]), '', 'RF2')
  + pg('Painel: da integração à busca ativa', '', lado('alertas', ok, [['Webhook com token', 'Chamados de sistemas externos disparam a busca ativa no raio (300 m).'], ['Avisos oficiais', 'INMET e nível do canal sem dado inventado (“indisponível” se cair).'], ['Mapa', 'Aqui é esquemático. No produto, Leaflet com OpenStreetMap e polígonos locais.']]), '', 'RF4 · RF5 · RF6')
  + pg('Painel: busca ativa sem duplicação', '', lado('abrir', ok, [['Automática por padrão', 'Configurável para exigir aprovação da Defesa Civil antes do envio.'], ['Efeito antes do clique', 'Mostra quantas pessoas ativas estão no raio e evita duplicar.'], ['Hora segura', 'O voluntário só é liberado quando o risco passa.']]), '', 'RF6 · RF7')
  + pg('Painel: acompanhar as visitas e a IA', '', lado('chamados', { ...ok, interesse: true, recebido: true }, [['Concordância da IA', 'Cartão no topo acompanha o acerto das sugestões da IA nas decisões reais.'], ['Sugestão em destaque', 'Chamado com vídeo processado e sugestão da IA sobe com destaque.'], ['Casas descobertas', '“Ninguém” na coluna “Quem vai” mostra onde falta voluntário.']]), '', 'RF7 · RF13')
  + pg('Painel: a IA sugere, a Defesa Civil decide', '', lado('detalhe', { ...ok, interesse: true, recebido: true }, [['Player único de vídeo', 'Vídeo de até 1 min com controles embutidos + transcrição local (Whisper).'], ['Sugestão de decisão', 'Resumo + decisão sugerida (Qwen3) com motivo pré-preenchido editável.'], ['Histórico e fallback', 'Registra comentários e decisões; fallback por regras assume se o Ollama cair.']]), '', 'RF11 · RF12 · RF13 · RF14')
  + pg('Painel: pessoas vulneráveis e LGPD', '', lado('pessoas', ok, [['Inativação consciente', '“Ninguém atendeu” não tira do mapa; só a Defesa Civil inativa após confirmação.'], ['Reativação rápida', 'Pessoa inativada pode voltar à busca ativa a qualquer momento.'], ['Exclusão definitiva', 'Hard delete em cascata apaga chamados, relatos e vídeos (LGPD).']]), '', 'RF3')
  + pg('Página pública de transparência', '', lado('publica', { ...ok, concluida: true }, [['Conceito escolhido (4.3)', '“Quem cuida do seu bairro é você.” com Como funciona, Transparência e Participar.'], ['Prestação de contas', 'Totais gerais, por zona e últimos chamados agrupados por categoria e zona.'], ['Privacidade', 'Sem login e sem dado pessoal: nomes, endereços e vídeos nunca aparecem.']]), '', 'RF15');

pdf(obrig('5-wireframe.pdf'), `${NOME}: wireframe`, wireframe, 'wire');
pdf(obrig('6-ux-design.pdf'), `${NOME}: UX/Design`, ux);
pdf(opc('personas.pdf'), `${NOME}: personas`, personas());
pdf(opc('matriz-swot.pdf'), `${NOME}: matriz SWOT`, swot());
pdf(opc('fluxograma.pdf'), `${NOME}: fluxograma`, pgFluxo());
png(opc('matriz-swot.png'), 'SWOT', swot());
png(opc('fluxograma.png'), 'Fluxograma', pgFluxo());

const semExport = ler('telas.mjs').replace(/^export /gm, '');
writeFileSync(opc('mockup.html'), `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${NOME}: mockup navegável</title>
<style>${ler('base.css')}${ler('mockup.css')}</style></head><body>
<header class="cab"><div><h1>${NOME}: mockup navegável</h1><p>Demonstração com dados fictícios. A resposta da IA está simulada nesta página.</p></div><button class="bt sec2" id="zerar">Recomeçar</button></header>
<ol id="passos"></ol><div id="palco"><div id="app"></div><div id="painel"></div></div>
<script>${semExport}\n${ler('mockup.js')}</script></body></html>`);
rmSync(tmp, { recursive: true, force: true });
console.log('Gerado em entregas/obrigatorias e entregas/opcionais');
