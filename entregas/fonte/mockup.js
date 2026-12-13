// Interação do mockup: só muda o estado e redesenha. Não chama a API nem a IA.
let s = inicial();
const passos = [
  ['Carla se cadastra como voluntária no celular', () => s.enviouCadastro],
  ['A Defesa Civil aprova o cadastro no painel', () => s.aprovado],
  ['A vizinha cadastra a Dona Neusa no celular', () => s.neusa],
  ['Chega um chamado e o sistema gera a busca ativa (raio 300 m)', () => s.chamadoNovo],
  ['Carla marca “Eu vou” na busca ativa da Dona Maria', () => s.interesse],
  ['Sem sinal, ela grava o vídeo de até 1 min (toque na faixa do topo)', () => s.fila > 0 || s.recebido],
  ['O sinal volta: o vídeo sobe e a IA transcreve, resume e sugere', () => s.recebido],
  ['A Defesa Civil revisa a sugestão da IA e decide', () => s.concluida],
];
const enviar = () => { s.fila = 0; s.recebido = true; s.app = 'fila'; };
const acoes = {
  nada() {}, cadastrar() { s.recusado = false; s.enviouCadastro = true; s.app = 'situacao'; s.painel = 'voluntarios'; },
  aprovar() { s.aprovado = true; s.app = 'situacao'; },
  recusar() { s.recusado = true; s.enviouCadastro = false; s.app = 'situacao'; }, interesse() { s.interesse = true; }, desistir() { s.interesse = false; },
  video() { s.video = true; },
  sinal() { s.sinal = !s.sinal; if (s.sinal && s.fila) enviar(); },
  salvar() { if (!s.video) return; if (s.sinal) enviar(); else { s.fila = 1; s.app = 'fila'; } },
  neusa() { s.neusa = true; s.app = 'protocolo'; }, abrir() { s.chamadoNovo = true; s.painel = 'chamados'; },
  concluir() { s.concluida = true; }, participar() { s.app = 'cadastro'; },
};
const q = (x) => document.querySelector(x);
function desenhar() {
  q('#app').innerHTML = app[s.app](s);
  q('#painel').innerHTML = painel[s.painel](s);
  const atual = passos.findIndex(([, f]) => !f());
  q('#passos').innerHTML = passos.map(([t, f], i) => `<li class="${f() ? 'feito' : i === atual ? 'atual' : ''}">${t}</li>`).join('');
  document.querySelectorAll('[data-ir],[data-fazer]').forEach((e) => { if (e.tagName !== 'BUTTON') { e.tabIndex = 0; e.setAttribute('role', 'button'); } });
}
function agir(e) {
  const a = e.target.closest('[data-ir],[data-fazer]'); if (!a) return;
  if (a.dataset.ir) { const [onde, tela] = a.dataset.ir.split(':'); s[onde] = tela; } else acoes[a.dataset.fazer]();
  desenhar();
}
document.addEventListener('click', agir);
document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.tagName !== 'BUTTON' && e.target.dataset && (e.target.dataset.ir || e.target.dataset.fazer)) { e.preventDefault(); agir(e); } });
q('#zerar').onclick = () => { s = inicial(); desenhar(); };
const caber = () => { q('#palco').style.zoom = innerWidth < 900 ? 1 : Math.min(1, (innerWidth - 48) / 1556); };
addEventListener('resize', caber); caber(); desenhar();
