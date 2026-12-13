// Gera o wireframe, um rascunho da SWOT e o mockup. Uso: node entregas/fonte/gerar.mjs
// Precisa do Chrome ou Chromium (CHROME=/caminho se não achar). Sem dependências npm.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { NOME, SUBTITULO, EQUIPE } from './config.mjs';
import { montarWireframe } from './wireframe.mjs';

const aqui = dirname(fileURLToPath(import.meta.url));
const ler = (f) => readFileSync(join(aqui, f), 'utf8');
const obrig = (f) => join(aqui, '../obrigatorias', f);
const opc = (f) => join(aqui, '../opcionais', f);
const chrome = process.env.CHROME ?? ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(existsSync);
const somenteHtml = process.argv[2] === 'wireframe' && process.env.HTML_SAIDA;
if (!chrome && !somenteHtml) throw new Error('Chrome não encontrado. Defina CHROME=/caminho/do/chrome');
const tmp = somenteHtml ? null : mkdtempSync(join(tmpdir(), 'entregas-'));

const html = (titulo, corpo, classe = '') => `<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><title>${titulo}</title>
<style>${ler('base.css')}${ler('wire.css')}${ler('doc.css')}</style><body class="${classe}">${corpo}</body></html>`;
const rodar = (args) => execFileSync(chrome, ['--headless', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${join(tmp, 'perfil')}`, ...args], { stdio: 'pipe' });
function pdf(destino, titulo, corpo, classe) {
  const f = join(tmp, 'doc.html'); writeFileSync(f, html(titulo, corpo, classe));
  const saida = join(tmp, 'saida.pdf');
  rodar(['--no-pdf-header-footer', `--print-to-pdf=${saida}`, pathToFileURL(f).href]);
  // No Windows o lançador pode terminar antes de o navegador fechar o PDF.
  const limite = Date.now() + 30000;
  const espera = new Int32Array(new SharedArrayBuffer(4));
  do {
    if (existsSync(saida)) {
      const dados = readFileSync(saida);
      if (dados.subarray(0, 5).toString() === '%PDF-' && dados.subarray(-64).includes('%%EOF')) {
        writeFileSync(destino, dados);
        return;
      }
    }
    Atomics.wait(espera, 0, 0, 150);
  } while (Date.now() < limite);
  throw new Error('PDF incompleto. O arquivo anterior foi preservado.');
}
function png(destino, titulo, corpo) {
  const f = join(tmp, 'img.html'); writeFileSync(f, html(titulo, corpo));
  rodar(['--window-size=1600,900', `--screenshot=${destino}`, `file://${f}`]);
}

/* ---------- blocos ---------- */
const pg = (h, lead, corpo, classe = '', rfs = '') => `<section class="pg ${classe}"><h1>${h}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}${corpo}${rfs ? `<span class="rfs">Rastreabilidade: ${rfs}</span>` : ''}<span class="pe">${NOME}</span></section>`;
const capa = (t, sub) => `<section class="pg capadoc"><h1>${NOME}</h1><p>${SUBTITULO}</p><p><b>${t}</b><br>${sub}</p><p class="eq">${EQUIPE}</p></section>`;

/* ---------- SWOT ---------- */
const li = (a) => `<ul>${a.map((x) => `<li>${x}</li>`).join('')}</ul>`;
const swot = () => pg('Matriz SWOT', '', `<div class="swot">
  <section class="s"><h2>Forças (internas)</h2>${li(['IA aberta e local (Qwen3) só nos dados dos chamados finalizados: escreve o boletim público e o sistema confere cada número e cada zona antes de publicar.', 'Busca ativa automática com raio por categoria e prioridade auditável (“vida primeiro”): risco à vida e vulnerabilidade × evento na mesma ordem no app e no painel.', 'Offline-first de campo: registro da visita em vídeo curto ou texto, fila SQLite com selos de estado e erros claros, e sincronização automática.', 'Software livre (MIT/Apache-2.0), login, LGPD; quem foi à casa decide o resultado e a Defesa Civil recebe só os não resolvidos.'])}</section>
  <section class="w"><h2>Fraquezas (internas)</h2>${li(['Base de teste com dados fictícios e 150 relatos sintéticos; pesos da pontuação de prioridade e raios por categoria são estimativas a validar com a Defesa Civil.', 'O boletim da IA ainda não foi avaliado com dados reais de visitas; com o modelo local fora do ar, a página usa o texto automático.', 'Compressão nativa do vídeo no app exige build de desenvolvimento (no Expo Go grava direto em 480p).', 'Só alcança na busca ativa quem foi cadastrado antes do evento por família, vizinho ou voluntário.'])}</section>
  <section class="o"><h2>Oportunidades (externas)</h2>${li(['O NUPDEC já existe como modelo de proteção comunitária: damos a ferramenta, não criamos a rede.', 'Integração direta por webhook com centrais existentes (199, WhatsApp da COINPEL, concessionárias de energia e água).', 'PL 7201/25 e PL 1274/24 preveem cadastrar pessoas com deficiência em área de risco; no RS em 2024, 51,4% das vítimas tinham 60+ anos.', 'O RS tem 497 municípios: para outra cidade, trocam-se os polígonos locais e o código do INMET; contratação via CPSI (Marco Legal das Startups).'])}</section>
  <section class="t"><h2>Ameaças (externas)</h2>${li(['Voluntários podem se afastar em períodos sem evento. Resposta: transparência pública, fluxo sem atrito e reconhecimento.', 'Dados sensíveis (LGPD). Resposta: servidor municipal, exclusão definitiva em cascata, desativação limpa e página pública só com totais.', 'Risco para quem vai a campo. Resposta: visita liberada só após o período de segurança e aviso fixo no detalhe.', 'INMET ou GPU fora do ar. Resposta: exibe “indisponível” sem inventar aviso; travas de segurança e fallback local por regras mantêm tudo no ar.'])}</section></div>`);

/* ---------- documentos ---------- */
const wireframe = montarWireframe(pg, capa);

// Só o wireframe: node entregas/fonte/gerar.mjs wireframe
if (process.argv[2] === 'wireframe') {
  // HTML_SAIDA=arquivo.html grava só o HTML (para imprimir com outro navegador)
  if (process.env.HTML_SAIDA) { writeFileSync(process.env.HTML_SAIDA, html(`${NOME}: wireframe`, wireframe, 'wire')); process.exit(0); }
  pdf(obrig('5-wireframe.pdf'), `${NOME}: wireframe`, wireframe, 'wire');
  rmSync(tmp, { recursive: true, force: true, maxRetries: 8 });
  console.log('Gerado entregas/obrigatorias/5-wireframe.pdf');
  process.exit(0);
}
pdf(obrig('5-wireframe.pdf'), `${NOME}: wireframe`, wireframe, 'wire');
pdf(opc('matriz-swot.pdf'), `${NOME}: matriz SWOT`, swot());
png(opc('matriz-swot.png'), 'SWOT', swot());

await import('./gerar-mockup.mjs');
rmSync(tmp, { recursive: true, force: true, maxRetries: 8 });
console.log('Gerado em entregas/obrigatorias e entregas/opcionais');
