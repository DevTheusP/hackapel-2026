// Cada etapa é um ponto de entrada do roteiro. Só as escolhas da visita variam.
const buscar = seletor => document.querySelector(seletor);
const etapas = [
  ['Voluntariado', 'App · Ingrid', 'Quem vai até a casa?'],
  ['Aprovação', 'Painel · Defesa Civil', 'Revisar inscrição de voluntária'],
  ['Cadastro da moradora', 'App · Neusa, vizinha', 'Cadastrar moradora sem criar conta'],
  ['Revisão do cadastro', 'Painel · Defesa Civil', 'Conferir o endereço de Conceição'],
  ['Alagamento', 'Painel · Defesa Civil', 'Abrir chamado para o Areal'],
  ['Busca ativa', 'App · Ingrid', 'Escolher uma visita'],
  ['Rota offline', 'App · Ingrid', 'Chegar à casa sem internet'],
  ['Registro da visita', 'App · Ingrid', 'Como foi a visita?'],
  ['Fila de envio', 'App · Ingrid', 'Guardar o relato no celular'],
  ['Sincronização', 'App · Ingrid', 'Enviar quando o sinal voltar'],
  ['Consulta', 'Painel · Defesa Civil', 'Consultar o resultado da visita'],
  ['Transparência', 'Página pública · Pelotas', 'O que aconteceu nas visitas?'],
];
const resultados = ['Resolvido', 'Não resolvido', 'Inconclusivo'];
const relatos = [
  'A moradora já está em local seguro com a família.',
  'A moradora precisa de atendimento médico.',
  'Ninguém atendeu. Não consegui ver a moradora.',
];
const destinos = ['Encerrado como resolvido', 'Encaminhado à Defesa Civil', 'Encerrado como inconclusivo'];
let atual = 0, resultado = 1, video = false;
const botao = (texto, destino = atual + 1) => `<button class="acao" data-ir="${destino}">${texto} <span>→</span></button>`;
const selo = texto => `<b class="selo">${texto}</b>`;
const ficha = linhas => `<dl>${linhas.map(([nome, valor]) => `<div><dt>${nome}</dt><dd>${valor}</dd></div>`).join('')}</dl>`;
const moradora = `<h3>Conceição Barbosa, 88 anos</h3>
<p>Travessa das Garças, 663 · Areal</p>${selo('Mora sozinha')} ${selo('Dificuldade para andar')}`;
const voluntaria = ficha([['Nome', 'Ingrid Martins'], ['Zona', 'Areal · Pelotas'], ['CPF e contato', 'Conferidos · dados ocultos'], ['Termos de uso', 'Lidos e aceitos']]);

function mapa(rota) {
  return `<figure><svg viewBox="0 0 400 180" role="img" aria-label="${rota ? 'Rota a pé até a casa' : 'Local da moradia no Areal'}">
  <rect width="400" height="180" fill="#e1e9ee"/>
  <path fill="#b7deca" d="M0 0H110L82 74H0ZM330 135H400V180H310Z"/>
  <path fill="#a7d7f5" d="M380 0Q320 70 420 120V0"/>
  <g stroke="white" stroke-width="8" fill="none">
  <path d="M0 39H350M0 83H370M0 134H400M60 0L0 166M118 0L53 180M168 0V180M237 0V180M304 0V180"/>
  <path stroke-width="14" d="M0 172L400 110"/></g>
  ${rota ? '<path d="M70 134H168V83H304V39" fill="none" stroke="#0b3d91" stroke-width="6" stroke-linejoin="round"/><circle cx="70" cy="134" r="8" fill="#0b3d91" stroke="white" stroke-width="3"/>' : ''}
  <circle cx="304" cy="39" r="21" fill="#f58220" opacity=".3"/>
  <circle cx="304" cy="39" r="10" fill="#f58220" stroke="#0b1f3a" stroke-width="3"/>
  <g font-size="13" fill="#304b68" font-weight="bold"><text x="175" y="28">Trav. das Garças</text><text x="12" y="25">AREAL</text>${rota ? '<text x="30" y="121">Você</text>' : ''}</g></svg>
  <figcaption>Mapa ilustrativo · Areal, Pelotas</figcaption></figure>`;
}

function boletim() {
  const [r, e, i] = [58, 49, 7].map((n, indice) => n + Number(indice === resultado));
  const faixas = [['Resolvidas', r], ['Encaminhadas', e], ['Inconclusivas', i]];
  return `<h3>115 visitas registradas</h3>
  <div class="grade"><div><h4>Resultados</h4>${faixas.map(([nome, n]) =>
    `<div class="barra">${nome}<b>${n}</b><meter min="0" max="115" value="${n}" aria-label="${nome}"></meter></div>`).join('')}</div>
  <div><h4>Visitas por zona</h4>${ficha([['Laranjal',36],['Centro',31],['Areal',30],['Fragata',18]])}</div></div>
  <article><small>Boletim público · IA simulada</small>
  <p>Em Pelotas, ${r} das 115 visitas foram resolvidas no local. A Defesa Civil recebeu ${e} encaminhamentos. Em ${i} visitas, a equipe não conseguiu ver o morador. O Laranjal teve o maior número de visitas, com 36.</p></article>
  <p>O sistema calcula os totais. A IA local redige o texto com dados agregados. Se os números ou as zonas não conferirem, o sistema publica um resumo automático por regras.</p>
  ${botao('Recomeçar', 0)}`;
}

const telas = [
  () => `<div class="abertura"><div><small>Prevenir</small><h3>Ser voluntário</h3>
    <p>Ingrid quer ajudar no Areal. Qualquer pessoa pode se inscrever, inclusive quem participa de um NUPDEC.</p>
    ${voluntaria}${botao('Enviar cadastro')}</div><div class="arte" aria-hidden="true">${buscar('#visita').innerHTML}</div></div>`,
  () => `${selo('Aguardando aprovação')}<h3>Voluntários</h3>${voluntaria}
    <p>Após a aprovação, Ingrid pode entrar no aplicativo e ver os chamados.</p>${botao('Aprovar Ingrid')}`,
  () => `<p class="ok">✓ Ingrid aprovada</p>${moradora}
    ${ficha([['CPF', 'Validado · dado oculto'],['CEP, rua e bairro','Conferidos no cadastro'],['Apoio','Neusa · vizinha'],['Termos','Lidos e aceitos com autorização']])}
    ${botao('Cadastrar moradora')}`,
  () => `${selo('Pendente · NP-0063')}<div class="grade"><div>${moradora}<p>Apoio indicado por Conceição: Neusa, sua vizinha.</p></div>${mapa(false)}</div>
    <p>O endereço só entra na busca ativa após a aprovação.</p>${botao('Aprovar cadastro')}`,
  () => `<p class="ok">✓ Cadastro ativo · NP-0063</p><h3>Ruas alagadas depois da chuva forte</h3>
    ${ficha([['Categoria','Alagamento'],['Zona atingida','Areal inteiro'],['Orientação','Retirada antecipada'],['Busca ativa','Ativada para moradores fora do digital']])}
    <p>O aviso também pode chegar por integração. O FarolPel cruza a área atingida com os endereços aprovados.</p>${botao('Criar chamado')}`,
  () => `<h3>Buscas ativas</h3><p>Olá, Ingrid. Sua zona e as casas sem voluntário aparecem primeiro.</p>
    <article>${selo('Ninguém vai ainda')}${moradora}<p>Alagamento · Retirada antecipada</p>${botao('Eu vou')}</article>
    <p>Conceição entrou na lista pelo endereço, sem precisar pedir ajuda.</p>`,
  () => `<small>Você vai · A pé</small><h3>Rota até a casa</h3>${mapa(true)}
    <strong>420 m · cerca de 6 min a pé</strong><p>Travessa das Garças, 663 · Areal</p>
    <p>O app usa as ruas salvas e o GPS. Se possível, ligue antes para Neusa, a vizinha.</p>${botao('Registrar a visita')}`,
  () => `<h3>Relato de Conceição</h3>
    <button class="alternar" id="midia">${video ? 'Usar texto' : 'Simular vídeo de 24 s'}</button>
    <article id="relato"></article>
    <fieldset><legend>Resultado escolhido por Ingrid</legend>${resultados.map((nome, i) =>
      `<label><input type="radio" name="resultado" value="${i}" ${resultado === i ? 'checked' : ''}>${nome}${i === 1 ? ' · Encaminhar à Defesa Civil' : ''}</label>`).join('')}</fieldset>
    ${botao('Salvar relato')}`,
  () => `${selo('1 item guardado')}<h3>Relato salvo no celular</h3>
    ${ficha([['Moradora','Conceição Barbosa'],['Registro',video ? 'Vídeo · 24 s' : 'Texto'],['Resultado',resultados[resultado]]])}
    <p>A visita fica na fila até o celular recuperar a conexão. O envio será automático.</p>${botao('Simular volta do sinal')}`,
  () => `<p class="ok">✓ Tudo enviado · Fila vazia</p><h3>${destinos[resultado]}</h3>
    <p>${resultado === 1 ? 'A Defesa Civil assume o caso. A busca sai da lista do aplicativo.' : 'O registro foi sincronizado sem encaminhamento à Defesa Civil.'}</p>${botao('Ver no painel')}`,
  () => `${selo(resultado === 1 ? 'Encaminhados à Defesa Civil · Só consulta' : 'Encerrados')}
    ${moradora}<article><small>Ingrid · ${resultados[resultado]}</small>
    <p>${video ? 'Vídeo da visita · 24 s (simulação sem reprodução)' : relatos[resultado]}</p>
    ${!video && resultado === 1 ? selo('Palavra-chave · Atendimento de saúde') : ''}</article>
    <p>O resultado foi escolhido pela voluntária. A página pública mostra somente dados agregados.</p>${botao('Ver boletim público')}`,
  boletim,
];

function mostrarRelato() {
  buscar('#relato').textContent = video ? 'Vídeo simulado · 24 s · Sem acesso à câmera' : relatos[resultado];
}

function mostrar(indice) {
  atual = indice;
  if (!atual) { resultado = 1; video = false; }
  const [, origem, titulo] = etapas[atual];
  buscar('nav').innerHTML = etapas.map(([nome], i) =>
    `<button data-ir="${i}" ${i === atual ? 'aria-current="step"' : ''}><span>${String(i + 1).padStart(2,'0')}</span>${nome}</button>`).join('');
  buscar('#anterior').disabled = !atual;
  buscar('#etapa').textContent = `${atual + 1} / ${etapas.length} · ${origem}`;
  buscar('h2').textContent = titulo;
  const app = origem.startsWith('App');
  const offline = atual >= 6 && atual <= 8;
  buscar('#tela').innerHTML = `<div class="janela ${app && atual ? 'celular' : ''}">
    <div class="topo">FarolPel <span class="${offline ? 'offline' : ''}">${app ? (offline ? '● Sem sinal' : '● Online') : origem.split(' · ')[1]}</span></div>
    <div class="conteudo">${telas[atual]()}</div></div>`;
  if (atual === 7) mostrarRelato();
  buscar('h2').focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
document.addEventListener('click', evento => {
  const botao = evento.target.closest('button');
  if (!botao) return;
  if (botao.id === 'midia') {
    video = !video;
    botao.textContent = video ? 'Usar texto' : 'Simular vídeo de 24 s';
    mostrarRelato();
  } else if (botao.id === 'anterior') mostrar(atual - 1);
  else if (botao.dataset.ir !== undefined) mostrar(Number(botao.dataset.ir));
});
document.addEventListener('change', evento => {
  if (evento.target.name === 'resultado') {
    resultado = Number(evento.target.value);
    mostrarRelato();
  }
});
mostrar(0);
