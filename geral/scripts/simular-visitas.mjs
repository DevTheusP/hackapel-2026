// Simula voluntários fazendo visitas, para ver a página pública e o boletim mudarem ao vivo.
// Usa só a API pública, como o app. Dados inventados do seed (SEED=demo).
//
//   node geral/scripts/simular-visitas.mjs            # uma visita a cada 15 s (dá tempo da IA reescrever o boletim)
//   INTERVALO=3 node geral/scripts/simular-visitas.mjs
//   API=http://127.0.0.1:8000/api node geral/scripts/simular-visitas.mjs
//
// Não mexe nos casos da demo do Laranjal (a menos de 1 km do ponto da demonstração).

const API = process.env.API ?? 'http://127.0.0.1:8000/api';
const INTERVALO = Number(process.env.INTERVALO ?? 15) * 1000;
const SENHA = 'voluntario-local';
const TOKEN = 'token-local-de-exemplo';
const DEMO = { lat: -31.7665, lon: -52.233 };
const CONTATOS = [
  ...['0001', '0002', '0003', '0004'],
  ...Array.from({ length: 8 }, (_, i) => String(20 + i).padStart(4, '0')),
].map((n) => `(53) 90000-${n}`);
const GRUPOS = [
  [-31.735, -52.215], [-31.745, -52.265], [-31.78, -52.27], [-31.735, -52.31],
  [-31.78, -52.31], [-31.75, -52.355], [-31.785, -52.35], [-31.735, -52.4], [-31.775, -52.395],
];
const EVENTOS = [
  ['alagamento', 'Chuva forte alagou ruas'],
  ['vendaval', 'Rajadas de vento derrubaram telhados'],
  ['falta de luz', 'Queda de energia no bairro'],
];
const TEXTOS = {
  resolvido: [
    'Visitei, ela está bem e tem o que precisa.',
    'Está tudo certo, a família está com ele.',
    'Tem água e remédio em casa, está bem.',
  ],
  nao_resolvido: [
    'Está sem remédio, precisa que alguém traga hoje.',
    'A casa está sem luz e ela usa aparelho.',
    'Falta comida em casa.',
    'Está sem água para beber.',
    'A água entrou, precisa tirar de casa e levar para abrigo.',
  ],
  inconclusivo: ['Ninguém atendeu, a casa estava fechada.'],
};

const um = (lista) => lista[Math.floor(Math.random() * lista.length)];
const km = (a, b) => {
  const r = (g) => (g * Math.PI) / 180;
  const x = r(b.lon - a.lon) * Math.cos(r((a.lat + b.lat) / 2));
  const y = r(b.lat - a.lat);
  return Math.sqrt(x * x + y * y) * 6371;
};

async function chamar(rota, { metodo = 'GET', token, corpo, cabecalhos = {} } = {}) {
  const r = await fetch(`${API}${rota}`, {
    method: metodo,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...cabecalhos,
    },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const texto = await r.text();
  if (!r.ok) throw new Error(`${metodo} ${rota}: ${r.status} ${texto.slice(0, 160)}`);
  return texto ? JSON.parse(texto) : null;
}

const tokens = [];
for (const contato of CONTATOS) {
  try {
    const { token } = await chamar('/auth/voluntario', { metodo: 'POST', corpo: { contato, senha: SENHA } });
    tokens.push(token);
  } catch {
    // voluntário que não existe neste banco: segue sem ele
  }
}
if (!tokens.length) {
  console.error('Nenhum voluntário do seed entrou. A API está rodando com SEED=demo?');
  process.exit(1);
}
console.log(`${tokens.length} voluntários prontos. Uma visita a cada ${INTERVALO / 1000} s. Ctrl+C para parar.`);

let rodada = 0;
async function passo() {
  rodada++;
  // De vez em quando chega um evento novo de fora (só gera busca para quem não foi visto há pouco)
  if (rodada % 6 === 0) {
    const [lat, lon] = um(GRUPOS);
    const [categoria, titulo] = um(EVENTOS);
    const r = await chamar('/integracoes/chamados', {
      metodo: 'POST',
      cabecalhos: { 'X-Integracao-Token': TOKEN },
      corpo: { id_externo: `SIM-${Date.now()}`, categoria, titulo, local: { lat, lon }, raio_m: 450 },
    });
    console.log(`Evento: ${titulo} → ${r.busca_ativa_criados} buscas novas`);
  }
  const token = um(tokens);
  const abertos = (await chamar('/chamados/voluntario', { token })).filter(
    (c) => c.origem === 'busca_ativa' && c.vulneravel && km(c.vulneravel, DEMO) > 1,
  );
  if (!abertos.length) return console.log('Nenhuma visita aberta fora da demo. Esperando um evento novo…');
  const c = um(abertos);
  const sorte = Math.random();
  // Mesma proporção da massa do seed: um pouco mais resolvido que encaminhado, poucos não encontrados
  const resultado = sorte < 0.5 ? 'resolvido' : sorte < 0.9 ? 'nao_resolvido' : 'inconclusivo';
  await chamar(`/chamados/${c.id}/interesse`, { metodo: 'PUT', token, corpo: { interesse: true } });
  await chamar('/relatos', {
    metodo: 'POST',
    token,
    corpo: {
      id: crypto.randomUUID(),
      chamado_id: c.id,
      criado_em: new Date().toISOString(),
      lat: c.vulneravel.lat,
      lon: c.vulneravel.lon,
      texto: um(TEXTOS[resultado]),
      resultado,
    },
  });
  console.log(`Visita a ${c.vulneravel.nome} (${c.zona_nome ?? 'sem zona'}): ${resultado}. Abertas agora: ${abertos.length - 1}`);
}

for (;;) {
  try {
    await passo();
  } catch (erro) {
    console.error(String(erro));
  }
  await new Promise((ok) => setTimeout(ok, INTERVALO));
}
