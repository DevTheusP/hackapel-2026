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
const pg = (h, lead, corpo, classe = '') => `<section class="pg ${classe}"><h1>${h}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}${corpo}<span class="pe">${NOME}</span></section>`;
const capa = (t, sub) => `<section class="pg capadoc"><h1>${NOME}</h1><p>${SUBTITULO}</p><p><b>${t}</b><br>${sub}</p><p class="eq">${EQUIPE}</p></section>`;
const ft = (tela, st, t, nota, p = true) => `<div class="ft ${p ? 'p' : ''}">${app[tela](S(st))}<p><b>${t}</b>${nota}</p></div>`;
const lado = (tela, st, notas) => `<div class="lado">${painel[tela](S(st))}<div class="notas">${notas.map(([b, t]) => `<p><b>${b}</b>${t}</p>`).join('')}</div></div>`;
const ok = { enviouCadastro: true, aprovado: true, neusa: true, chamadoNovo: true };

/* ---------- fluxograma ---------- */
function fluxo() {
  const X = (c) => 225 + c * 168, Y = { pop: 75, dc: 250, sis: 440, vol: 640 };
  const W = 138, H = 92;
  const linhas = (t) => t.split('|');
  const texto = (x, y, t, extra = '') => linhas(t).map((l, i, a) => `<text x="${x}" y="${y + (i - (a.length - 1) / 2) * 18 + 5}" text-anchor="middle" ${extra}>${l}</text>`).join('');
  const no = (c, r, t, cls = '#fff', b = '#12355b') => `<rect x="${X(c) - W / 2}" y="${Y[r] - H / 2}" width="${W}" height="${H}" rx="9" fill="${cls}" stroke="${b}" stroke-width="2"/>${texto(X(c), Y[r], t)}`;
  const dec = (c, r, t) => `<path d="M${X(c)} ${Y[r] - 62}L${X(c) + 76} ${Y[r]} ${X(c)} ${Y[r] + 62} ${X(c) - 76} ${Y[r]}z" fill="#fff3d1" stroke="#b07a00" stroke-width="2"/>${texto(X(c), Y[r], t)}`;
  const s = (d, rot) => `<path d="${d}" fill="none" stroke="#4d5c6d" stroke-width="2.2" marker-end="url(#p)"/>${rot ? `<text x="${rot[0]}" y="${rot[1]}" style="font-weight:600;fill:#b93c0a">${rot[2]}</text>` : ''}`;
  const faixa = (y, h, t, f) => `<rect x="0" y="${y}" width="1480" height="${h}" fill="${f}"/>${linhas(t).map((l, i) => `<text class="rotl" x="14" y="${y + 34 + i * 21}">${l}</text>`).join('')}`;
  const e = 69, d = 46;
  return `<div class="flx"><svg viewBox="0 0 1480 745"><defs><marker id="p" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5 0 10z" fill="#4d5c6d"/></marker></defs>
  ${faixa(0, 150, 'Família,|vizinhos e|população', '#f3f6f9')}${faixa(150, 195, 'Defesa Civil|(painel)', '#e9eff5')}${faixa(345, 190, 'Sistema|e IA', '#f3f6f9')}${faixa(535, 210, 'Voluntário|do NUPDEC|(app)', '#e9eff5')}
  ${s(`M${X(0)} ${Y.pop + d}V${Y.sis - d - 2}`)}${s(`M${X(0)} ${Y.vol - d}V${Y.sis + d + 2}`)}
  ${s(`M${X(0) + e} ${Y.sis}H${X(.5)}V${Y.dc}H${X(1) - 78}`)}
  ${s(`M${X(1)} ${Y.dc + 62}V${Y.vol - d - 2}`, [X(1) + 8, 335, 'não'])}${s(`M${X(1) + 76} ${Y.dc}H${X(2) - e - 2}`, [X(1) + 70, Y.dc - 10, 'sim'])}
  ${s(`M${X(2)} ${Y.sis - d}V${Y.dc + d + 2}`)}${s(`M${X(2) + e} ${Y.dc}H${X(3) - 78}`)}
  ${s(`M${X(3)} ${Y.dc - 62}V${Y.dc - 82}H${X(2)}V${Y.dc - d - 2}`, [X(2.5) - 14, Y.dc - 60, 'não'])}
  ${s(`M${X(3) + 76} ${Y.dc}H${X(4)}V${Y.sis - d - 2}`, [X(3) + 82, Y.dc - 10, 'sim'])}
  ${s(`M${X(4)} ${Y.sis + d}V${Y.vol - d - 2}`)}${s(`M${X(4) + e} ${Y.vol}H${X(5) - e - 2}`)}${s(`M${X(5) + e} ${Y.vol}H${X(6) - 78}`)}
  ${s(`M${X(6) + 76} ${Y.vol}H${X(7) - e - 2}`, [X(6) + 68, Y.vol - 10, 'não'])}${s(`M${X(6)} ${Y.vol - 62}V${Y.sis + d + 2}`, [X(6) + 8, 560, 'sim'])}
  ${s(`M${X(7)} ${Y.vol - d}V${Y.sis}H${X(6) + e + 2}`, [X(7) - 94, 525, 'sinal voltou'])}
  ${s(`M${X(6)} ${Y.sis - d}V${Y.dc + d + 2}`)}${s(`M${X(6) + e} ${Y.dc}H${X(7) - e - 2}`)}${s(`M${X(7)} ${Y.dc - d}V${Y.pop + d + 2}`)}
  ${no(0, 'pop', 'Cadastra quem|não usa celular')}${no(0, 'vol', 'Cadastra-se|como voluntário')}${no(0, 'sis', 'Guarda zona e|coordenadas,|com LGPD')}
  ${dec(1, 'dc', 'Aprova o|voluntário?')}${no(1, 'vol', 'Vê a recusa|e o motivo')}${no(2, 'dc', 'Acompanha|chamados, avisos|e mapa')}${no(2, 'sis', 'Recebe webhook|199 e consulta|INMET/canal')}
  ${dec(3, 'dc', 'Dispara|busca ativa?')}${no(4, 'sis', 'Busca ativa no|raio (300 m) ou|polígono')}${no(4, 'vol', 'Baixa chamados|offline e marca|“Eu vou”')}${no(5, 'vol', 'Visita a casa:|vídeo (até 1 min)')}${dec(6, 'vol', 'Tem|sinal?')}${no(7, 'vol', 'Vídeo fica|na fila local|do celular')}
  ${no(6, 'sis', 'IA transcreve,|resume e sugere|decisão', '#fde6da', '#b93c0a')}${no(6, 'dc', 'Revisa vídeo,|resumo e|sugestão da IA')}${no(7, 'dc', 'Conclui ou|mantém ativo')}${no(7, 'pop', 'Vê os totais|na página pública')}
  </svg></div>`;
}
const pgFluxo = () => pg('Fluxograma: da integração à decisão', 'Chamados chegam por webhook (ou abertura manual/alerta) e geram busca ativa no raio. A IA transcreve o vídeo (Whisper), resume e sugere a decisão (Qwen3 com fallback); quem decide é sempre a Defesa Civil.', fluxo(), 'semp');

/* ---------- personas ---------- */
const pes = (nome, quem, q, itens) => `<article class="pes"><h2>${nome}<small>${quem}</small></h2><q>${q}</q><dl>${itens.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></article>`;
const notaP = 'Personas fictícias, montadas com o que a Defesa Civil contou na abertura e com pesquisa na imprensa. Ainda não validadas em entrevista.';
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
  <section class="s"><h2>Forças (internas)</h2>${li(['IA medida em 148 relatos cegos: situação 93,2% (fallback 32,4%, p < 0,001) e 15/15 urgências com regra combinada; além de transcrição local (Whisper) e sugestão de decisão (Qwen3).', 'Busca ativa automática por raio (300 m) ou polígono a partir de chamados recebidos por webhook.', 'Pensado para funcionar sem sinal: chamados e relatos em vídeo (até 1 min) ficam em SQLite no celular.', 'Software livre (MIT/Apache-2.0), login, regras LGPD e execução local sem chave paga. A Defesa Civil sempre decide.'])}</section>
  <section class="w"><h2>Fraquezas (internas)</h2>${li(['Base de teste com dados fictícios e relatos sintéticos escritos/rotulados por IA; falta validar com relatos reais anonimizados dos NUPDECs.', 'O número de acerto da IA é do qwen3:8b em GPU; o qwen3:4b sem GPU e a acurácia formal do Whisper em amostra rotulada ainda não foram medidos.', 'Compressão nativa do vídeo no app exige build de desenvolvimento (no Expo Go grava direto em 480p).', 'Só alcança na busca ativa quem foi cadastrado antes do evento.'])}</section>
  <section class="o"><h2>Oportunidades (externas)</h2>${li(['O NUPDEC já existe como modelo de proteção comunitária: damos a ferramenta, não criamos a rede.', 'Integração direta por webhook com centrais existentes (199, WhatsApp da COINPEL, concessionárias).', 'PL 7201/25 e PL 1274/24, aprovados em comissão, preveem cadastrar pessoas com deficiência em área de risco.', 'O RS tem 497 municípios: para outra cidade, trocam-se os polígonos locais e o código do INMET; contratação via CPSI (Marco Legal das Startups).'])}</section>
  <section class="t"><h2>Ameaças (externas)</h2>${li(['Voluntários podem se afastar em períodos sem evento. Resposta: transparência e reconhecimento.', 'Dados sensíveis (LGPD). Resposta: servidor do município, exclusão definitiva, desativação limpa e página pública só com totais.', 'Risco para quem vai a campo. Resposta: visita liberada só depois do período de segurança.', 'Avisos do INMET ou GPU fora do ar. Resposta: exibe “indisponível” sem inventar aviso e fallback local por regras mantém tudo no ar.'])}</section></div>`);

/* ---------- documentos ---------- */
const wireframe = capa('Wireframe de baixa fidelidade', 'Fluxograma e estrutura das telas do app, do painel e da página pública')
  + pgFluxo()
  + pg('App: entrar e cadastrar', '', `<div class="fila">${ft('inicio', {}, 'Início', 'Dois caminhos: ser voluntário ou cadastrar alguém.')}${ft('cadastro', {}, 'Cadastro do voluntário', 'Nome, telefone, senha e localização (zona automática).')}${ft('situacao', { enviouCadastro: true }, 'Situação do cadastro', 'Espera a Defesa Civil aprovar.')}${ft('pessoa', {}, 'Pessoa vulnerável', 'Qualquer vizinho preenche, sem conta.')}</div>`)
  + pg('App: visitar e relatar, com ou sem sinal', '', `<div class="fila">${ft('chamados', ok, 'Chamados', 'Lista de busca ativa salva no celular, com quantos já vão.')}${ft('detalhe', ok, 'Detalhe', 'Selo de busca ativa, endereço e hora segura.')}${ft('relato', { ...ok, sinal: false }, 'Relato em vídeo', 'Vídeo de até 1 min (480p). Texto é opcional.')}${ft('fila', { ...ok, sinal: false, fila: 1 }, 'Fila de envio', 'Sem sinal, o vídeo espera no celular.')}</div>`)
  + pg('Painel: voluntários', '', lado('voluntarios', { enviouCadastro: true }, [['1. Pendência primeiro', 'O que espera decisão fica acima da tabela.'], ['2. Menu com contagem', 'O número mostra onde há algo a fazer.'], ['3. Recusa pede motivo', 'O voluntário vê o motivo no app.']]))
  + pg('Painel: integrações, avisos e mapa', '', lado('alertas', ok, [['1. Webhook de integração', 'Recebe chamado externo com token por fonte e gera busca ativa no raio.'], ['2. Avisos oficiais', 'INMET e nível do canal (ou “indisponível”, sem inventar dado).'], ['3. Mapa', 'Zonas, pessoas vulneráveis ativas e círculo do raio (300 m).'], ['4. Abertura manual', 'Também permite abrir chamado a partir de aviso ou manualmente.']]))
  + pg('Painel: disparar busca ativa', '', lado('abrir', ok, [['1. Regra geográfica', 'Busca pessoas ativas no raio (padrão 300 m) ou polígono da zona/bairro.'], ['2. Sem duplicar', 'Quem já tem busca ativa aberta não recebe chamado repetido.'], ['3. Hora segura', 'Protege o voluntário depois do temporal.']]))
  + pg('Painel: buscas ativas do chamado', '', lado('chamados', { ...ok, interesse: true, recebido: true }, [['1. Progresso', 'Buscas ativas criadas, sugestões da IA e concluídos.'], ['2. Linha destacada', 'Chamado com sugestão pendente da IA aparece em destaque.'], ['3. “Quem vai”', 'Mostra casas sem nenhum voluntário.']]))
  + pg('Painel: vídeo, transcrição e sugestão da IA', '', lado('detalhe', { ...ok, interesse: true, recebido: true }, [['1. Original à esquerda', 'Vídeo de até 1 min e transcrição local (Whisper).'], ['2. IA à direita', 'Bloco “A IA sugere” com resumo e decisão sugerida (Qwen3).'], ['3. Decisão humana', 'Comentário pré-preenchido editável e botões Concluir ou Manter ativo.']]))
  + pg('Página pública de transparência', '', lado('publica', ok, [['1. O que é', 'Explica o NUPDEC e a busca ativa em linguagem direta.'], ['2. Totais', 'Voluntários, pessoas, chamados e buscas ativas por zona.'], ['3. Como participar', 'Leva ao cadastro no app.'], ['4. Sem dado pessoal', 'Só totais e categoria/zona dos últimos chamados.']]));

const cor = (h, n, u) => `<div class="cor"><i style="background:${h}"></i><span><b>${n}</b> ${h}<br><span class="sec">${u}</span></span></div>`;
const guia = pg('Guia visual', 'Feito para quem usa o celular na rua, sob estresse, e para quem lê o painel em um projetor.', `<div class="guia"><div><h2>Princípios</h2>
  ${[['Uma decisão por tela', 'O botão principal fica sempre embaixo, ao alcance do polegar.'], ['Sem sinal não é erro', 'A faixa do topo avisa o estado da rede, e o trabalho continua.'], ['Gravar é mais fácil que digitar', 'Um vídeo curto de até 1 min substitui formulários longos. Texto é opcional.'], ['A IA sugere, a pessoa decide', 'A sugestão de resumo e decisão tem rótulo próprio, ao lado do vídeo original.'], ['Cor nunca fala sozinha', 'Todo estado tem texto, e os principais também têm ícone.'], ['Português do dia a dia', '“Eu vou” em vez de “Confirmar interesse”.']].map(([a, b]) => `<p class="pr"><b>${a}</b>${b}</p>`).join('')}</div>
  <div><h2>Cores</h2>${cor('#12355b', 'Azul', 'Estrutura, títulos, opção marcada')}${cor('#b93c0a', 'Laranja', 'Ação principal e atenção')}${cor('#17693f', 'Verde', 'Aprovado, enviado, concluído')}${cor('#ffc53d', 'Amarelo', 'Sem sinal e pendências, com texto escuro')}${cor('#f3f6f9', 'Fundo', 'Fundo do app e do painel')}${cor('#16212e', 'Tinta', 'Texto')}<p class="sec">CONTRASTE</p></div>
  <div><h2>Letra e componentes</h2><div class="amostra"><p style="font-size:34px;font-weight:600;line-height:1.1">Fira Sans</p><p class="sec">Licença livre (OFL). Corpo de 16 a 20 px no app.</p><button class="bt">Ação principal</button><button class="bt sec2">Ação secundária</button><span class="selo verde">Aprovado</span><span class="selo laranja">Busca ativa</span><span class="selo">Aguardando</span><p class="sec">Botões principais do app com 54 px de altura.</p></div></div></div>`);
// Contraste calculado pela fórmula da WCAG, para o número do guia não ser chute
const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const pares = [['#ffffff', '#12355b'], ['#ffffff', '#b93c0a'], ['#17693f', '#e0f2e7'], ['#2b2100', '#ffc53d'], ['#4d5c6d', '#f3f6f9'], ['#8f2d06', '#fde6da'], ['#b93c0a', '#ffffff']].map(([a, b]) => contraste(a, b));
if (Math.min(...pares) < 4.5) throw new Error('Contraste abaixo de 4,5:1');
const guiaOk = guia.replace('CONTRASTE', `Menor contraste entre os pares de texto conferidos: ${Math.min(...pares).toFixed(1).replace('.', ',')}:1. O mínimo da WCAG AA é 4,5:1.`);

const ux = capa('UX/Design dos protótipos', 'Personas, guia visual e telas. Dados fictícios.')
  + personas() + guiaOk
  + pg('App: entrar e cadastrar', '', `<div class="fila">${ft('inicio', {}, 'Dois caminhos claros', 'Quem só quer avisar sobre um vizinho não precisa virar voluntário.')}${ft('cadastro', {}, 'Cadastro curto', 'Zona automática pelo GPS, senha e aceite dos termos.')}${ft('situacao', { enviouCadastro: true }, 'Espera sem dúvida', 'Diz o que acontece e que não falta nada.')}${ft('situacao', { enviouCadastro: true, aprovado: true }, 'Aprovado', 'Leva direto para os chamados de busca ativa.')}</div>`)
  + pg('App: cadastrar quem não usa celular', '', `<div class="fila" style="justify-content:center;gap:150px">${ft('pessoa', {}, 'Uma tela só', 'Opções de tocar em vez de digitar. Preenchido na casa da pessoa, pega o ponto exato para a busca ativa.')}${ft('protocolo', { neusa: true }, 'Confirmação com protocolo', 'Explica que ela entra na busca ativa e guarda o protocolo.')}</div>`)
  + pg('App: escolher onde ajudar', '', `<div class="fila" style="justify-content:center;gap:110px">${ft('chamados', ok, 'Busca ativa em primeiro', 'O selo destaca quem não pediu ajuda e tem menos voluntários indo.')}${ft('detalhe', ok, 'Segurança antes da visita', 'Mostra a origem do chamado e a partir de que hora ir.')}${ft('detalhe', { ...ok, interesse: true }, 'Sem compromisso rígido', 'Dá para desistir, e o contador se ajusta.')}</div>`)
  + pg('App: relatar em vídeo sem sinal', '', `<div class="fila">${ft('relato', { ...ok, sinal: false }, 'Vídeo de até 1 min', 'Um botão grande para gravar. O amarelo avisa que está sem sinal.')}${ft('relato', { ...ok, sinal: false, video: true }, 'Pronto para salvar', 'Comprimido em 480p (máx. 10 MB), pronto para a fila offline.')}${ft('fila', { ...ok, sinal: false, fila: 1 }, 'Guardado no celular', 'Upload em 3 passos (URL assinada) acontece quando o sinal volta.')}${ft('fila', { ...ok, recebido: true }, 'Recebido pela Defesa Civil', 'A IA transcreve, resume e sugere; a Defesa Civil assiste ao vídeo.')}</div>`)
  + pg('Painel: aprovar voluntários', '', lado('voluntarios', { enviouCadastro: true }, [['Pendência em destaque', 'Aprovar leva um clique.'], ['Só aprovado vai a campo', 'Antes disso, o app não mostra nenhum chamado nem endereço.']]))
  + pg('Painel: da integração à busca ativa', '', lado('alertas', ok, [['Webhook com token', 'Chamados de sistemas externos disparam a busca ativa no raio (300 m).'], ['Avisos oficiais', 'INMET e nível do canal sem dado inventado (“indisponível” se cair).'], ['Mapa', 'Aqui é um desenho. No produto, Leaflet com OpenStreetMap e polígonos locais.']]))
  + pg('Painel: busca ativa sem duplicação', '', lado('abrir', ok, [['Automática ou com aprovação', 'Configurável pela Defesa Civil no painel.'], ['Efeito antes do clique', 'Mostra quantas pessoas ativas estão no raio e evita duplicar.'], ['Hora segura', 'O voluntário só é liberado quando o risco passa.']]))
  + pg('Painel: acompanhar as visitas', '', lado('chamados', { ...ok, interesse: true, recebido: true }, [['Sugestão em destaque', 'Chamado com vídeo processado e sugestão da IA sobe com destaque.'], ['Casas descobertas', '“Ninguém” na coluna “Quem vai” mostra onde falta voluntário.']]))
  + pg('Painel: a IA sugere, a Defesa Civil decide', '', lado('detalhe', { ...ok, interesse: true, recebido: true }, [['Original sempre ao lado', 'Se a IA errar, o vídeo e a transcrição local (Whisper) estão na mesma tela.'], ['Sugestão de decisão', 'Resumo + decisão sugerida (concluir com sucesso, inconclusivo ou manter ativo) com motivo pré-preenchido.'], ['Se a IA falhar', 'O fallback por palavras-chave assume, e o vídeo continua disponível.']]))
  + pg('Página pública de transparência', '', lado('publica', { ...ok, concluida: true }, [['Para qualquer pessoa', 'Sem login e sem termo técnico.'], ['Prestação de contas', 'Mostra voluntários, pessoas, chamados e buscas ativas por zona.'], ['Privacidade', 'Só totais e categoria/zona dos últimos chamados. Nenhum dado pessoal.']]));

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
