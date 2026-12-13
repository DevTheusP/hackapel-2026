import { useEffect, useRef } from 'react'
import { Link, NavLink, useLocation, useNavigationType } from 'react-router'
import type { Insights, Necessidade, Transparencia } from '../api/tipos.ts'
import { Barra } from '../comum/Barra.tsx'
import { Contador } from '../comum/Contador.tsx'
import { Rosca } from '../comum/Rosca.tsx'
import { CORES_ZONA } from '../comum/cores.ts'
import { CenaFarol, MarcaFarolPel, PessoasConectadas } from '../comum/Farol.tsx'
import { dataCurta, maiuscula, plural } from '../comum/textos.ts'
import { useDados } from '../comum/useDados.ts'
import './publica.css'

const titulos: Record<string, string> = {
  '/': 'Início',
  '/transparencia': 'Transparência',
  '/participar': 'Participar',
}

export default function Publica() {
  const { pathname } = useLocation()
  const navegacao = useNavigationType()
  const topo = useRef<HTMLDivElement>(null)
  useEffect(() => {
    document.title = `${titulos[pathname]} · FarolPel`
    if (navegacao === 'PUSH') topo.current?.scrollIntoView?.()
  }, [pathname, navegacao])

  const inicio = pathname === '/'
  const transparencia = pathname === '/transparencia'
  const { dados, erro, recarregar } = useDados<Transparencia>(
    inicio || transparencia ? '/transparencia' : null, 15000,
  )
  const { dados: insights } = useDados<Insights>(
    inicio || transparencia ? '/transparencia/insights' : null, 15000,
  )
  return (
    <div ref={topo} className={inicio ? 'publica inicio' : 'publica'}>
      <header>
        <Link className="marca" to="/" aria-label="FarolPel, página inicial">
          <MarcaFarolPel />
          <small>Pelotas</small>
        </Link>
        <nav>
          <NavLink to="/" end>Início</NavLink>
          <NavLink to="/transparencia">Transparência</NavLink>
          <NavLink to="/participar">Participar</NavLink>
        </nav>
        <Link className="botao escuro" to="/login">Defesa Civil</Link>
      </header>
      <main>
        {inicio && <Inicio />}
        {(inicio || transparencia) && (
          <section className={inicio ? 'numeros' : 'resultados'} aria-label="Indicadores de Pelotas">
            {inicio && (
              <div className="numeros-topo">
                <h2>A rede em Pelotas hoje</h2>
                <span className="selo-demo">Dados de demonstração</span>
              </div>
            )}
            {transparencia && (
              <div className="lin entre">
                <h1>A rede em Pelotas</h1>
                {dados && (
                  <b>Dados de demonstração &nbsp; / &nbsp;
                    <time dateTime={dados.atualizado_em}>{dataCurta(dados.atualizado_em)}</time>
                  </b>
                )}
              </div>
            )}
            {dados && <Indicadores t={dados} />}
            {!dados && !erro && <p role="status">Carregando indicadores…</p>}
            {erro && (
              <div className="lin aviso-publico" role="status">
                <span>
                  {dados
                    ? `Não foi possível atualizar. Última atualização em ${dataCurta(dados.atualizado_em)}.`
                    : 'Os indicadores estão indisponíveis no momento.'}
                </span>
                <button type="button" onClick={() => void recarregar()}>Tentar novamente</button>
              </div>
            )}
          </section>
        )}
        {insights?.boletim && (inicio || transparencia) && <DepoisDosEventos i={insights} />}
        {dados && (inicio || transparencia) && <Distribuicao t={dados} />}
        {inicio && dados && (
          <div className="chamada">
            Acompanhe os atendimentos em Pelotas.
            <Link className="botao" to="/transparencia">Ver transparência</Link>
          </div>
        )}
        {pathname === '/participar' && <Participar />}
        {transparencia && dados && <Balanco />}
      </main>
      <footer>
        <Link to="/termos">Termos e privacidade</Link>
        <span>Emergências · Defesa Civil 199 · Bombeiros 193 · SAMU 192</span>
      </footer>
    </div>
  )
}

function Indicadores({ t }: { t: Transparencia }) {
  const abertos = t.chamados_aguardando + t.chamados_em_andamento
  // Visita feita = tem resultado: resolvida, não encontrou a pessoa ou encaminhada à Defesa Civil
  const concluidos =
    t.chamados_concluidos_sucesso + t.chamados_concluidos_inconclusivo + (t.chamados_encaminhados ?? 0)
  return (
    <div className="indicadores">
      <div><b><Contador valor={t.voluntarios_aprovados} /></b>{t.voluntarios_aprovados === 1 ? 'Voluntário aprovado' : 'Voluntários aprovados'}</div>
      <div><b><Contador valor={t.vulneraveis_cadastrados} /></b>{t.vulneraveis_cadastrados === 1 ? 'Morador fora do digital' : 'Moradores fora do digital'}</div>
      <div><b><Contador valor={abertos} /></b>{abertos === 1 ? 'Visita esperando' : 'Visitas esperando'}</div>
      <div><b><Contador valor={concluidos} /></b>{concluidos === 1 ? 'Visita feita' : 'Visitas feitas'}</div>
    </div>
  )
}

/** Endereço do app na loja (VITE_LINK_APP no .env). Sem ele, o botão avisa que ainda vai sair. */
const LINK_APP: string | undefined = import.meta.env.VITE_LINK_APP || undefined

function Participar() {
  return (
    <>
      <section className="participar">
        <div>
          <strong>Participar</strong>
          <h1>Seja voluntário em Pelotas.</h1>
          <p>Um Núcleo Comunitário de Proteção e Defesa Civil (NUPDEC) reúne moradores que ajudam a cuidar do bairro antes e depois das chuvas.</p>
          {LINK_APP ? (
            <a className="botao" href={LINK_APP} rel="noreferrer" target="_blank">Baixar o app</a>
          ) : (
            <span className="botao desligado" aria-disabled="true">
              Baixar o app <small>em breve nas lojas</small>
            </span>
          )}
        </div>
        <ol>
          <li><h2>Faça seu cadastro</h2>No aplicativo, informe seu nome, contato e localização. Leia e aceite os termos para enviar a inscrição.</li>
          <li><h2>Aguarde a aprovação</h2>A Defesa Civil analisa a inscrição. Só quem recebe aprovação pode consultar as ocorrências.</li>
          <li><h2>Escolha onde ajudar</h2>No app, confira os chamados e marque seu interesse nas visitas que puder fazer.</li>
        </ol>
      </section>
      <div className="chamada convite">
        Acompanhe a atuação dos voluntários por bairro.
        <Link className="botao escuro" to="/transparencia">Ver transparência</Link>
      </div>
    </>
  )
}

// A API entrega apenas os chamados mais recentes. Os totais da cidade vêm dos indicadores.
function agruparChamados(chamados: Transparencia['ultimos_chamados']) {
  const grupos = new Map<string, { zona: string; categoria: string; quantidade: number }>()
  for (const { zona_nome, categoria } of chamados) {
    const chave = JSON.stringify([zona_nome, categoria])
    const grupo = grupos.get(chave)
    if (grupo) grupo.quantidade++
    else grupos.set(chave, { zona: zona_nome ?? 'Sem zona', categoria, quantidade: 1 })
  }
  return grupos
}

function Distribuicao({ t }: { t: Transparencia }) {
  const grupos = agruparChamados(t.ultimos_chamados)
  return (
    <section className="regioes" aria-label="Dados por categoria e zona">
      <div>
        <h2>Últimos chamados</h2>
        {grupos.size === 0 ? (
          <p>Nenhum chamado registrado.</p>
        ) : (
          <p className="recorte">
            {t.ultimos_chamados.length === 1
              ? 'Chamado mais recente por categoria e zona.'
              : `Os ${t.ultimos_chamados.length} mais recentes por categoria e zona.`}
          </p>
        )}
        {Array.from(grupos, ([chave, grupo]) => (
          <article key={chave}>
            <b>{grupo.zona}</b>
            <div className="ultimo">
              <h3>{maiuscula(grupo.categoria)}</h3>
              <span className="contagem">
                <b>{grupo.quantidade}</b> {grupo.quantidade === 1 ? 'visita' : 'visitas'}
              </span>
            </div>
          </article>
        ))}
      </div>
      <div>
        <h2>Por zona</h2>
        {t.por_zona.length === 0 && <p>Nenhuma zona cadastrada.</p>}
        {t.por_zona.length > 0 && <PorZona t={t} />}
      </div>
    </section>
  )
}

/**
 * Moradores fora do digital e voluntários por zona, em duas roscas com as mesmas cores:
 * dá para ver onde tem muita gente para pouco voluntário.
 */
function PorZona({ t }: { t: Transparencia }) {
  const zonas = t.por_zona
  const voluntarios = t.voluntarios_aprovados
  const moradores = zonas.reduce((s, z) => s + z.vulneraveis, 0)
  const cor = (i: number) => CORES_ZONA[i % CORES_ZONA.length]
  // Onde mais falta voluntário: mais moradores por voluntário (zona sem voluntário vem primeiro)
  const falta = [...zonas]
    .filter((z) => z.vulneraveis > 0)
    .sort(
      (a, b) =>
        b.vulneraveis / Math.max(b.voluntarios_aprovados, 0.5) - a.vulneraveis / Math.max(a.voluntarios_aprovados, 0.5),
    )[0]
  return (
    <>
      <div className="roscas">
        <figure>
          <Rosca
            rotulo="Moradores fora do digital por zona"
            centro={moradores}
            legenda="moradores"
            partes={zonas.map((z, i) => ({ valor: z.vulneraveis, cor: cor(i) }))}
          />
          <figcaption>Moradores fora do digital</figcaption>
        </figure>
        <figure>
          <Rosca
            rotulo="Voluntários por zona"
            centro={voluntarios}
            legenda="voluntários"
            partes={zonas.map((z, i) => ({ valor: z.voluntarios_aprovados, cor: cor(i) }))}
          />
          <figcaption>Voluntários</figcaption>
        </figure>
      </div>
      <ul className="legenda-zonas">
        {zonas.map((z, i) => (
          <li key={z.id}>
            <i style={{ background: cor(i) }} />
            <b>{z.nome}</b>
            <span>{plural(z.vulneraveis, 'morador', 'moradores')}</span>
            <span>
              {voluntarios > 0
                ? `${z.voluntarios_aprovados} de ${plural(voluntarios, 'voluntário', 'voluntários')}`
                : 'Nenhum voluntário aprovado'}
            </span>
          </li>
        ))}
      </ul>
      {falta && (
        <p className="falta-voluntario">
          Onde mais faltam voluntários: <b>{falta.nome}</b>, com{' '}
          {plural(falta.vulneraveis, 'morador fora do digital', 'moradores fora do digital')} e{' '}
          {falta.voluntarios_aprovados === 0
            ? 'nenhum voluntário.'
            : plural(falta.voluntarios_aprovados, 'voluntário.', 'voluntários.')}{' '}
          <Link to="/participar">Quero ajudar</Link>
        </p>
      )}
    </>
  )
}

function Balanco() {
  return (
    <>
      <div className="chamada">
        Conheça o núcleo comunitário do seu bairro.
        <Link className="botao" to="/participar">Como participar</Link>
      </div>
    </>
  )
}

const NECESSIDADE: Record<Necessidade, string> = {
  remocao: 'Retirada de casa',
  remedio: 'Remédio',
  agua: 'Água',
  alimento: 'Comida',
  energia: 'Energia',
  abrigo: 'Abrigo',
  atendimento_saude: 'Atendimento de saúde',
  outro: 'Outras necessidades',
}

/**
 * "Recuperar: registrar e aprender". Os números são contados pelo sistema; o boletim
 * é escrito por um modelo de IA local e aberto, que só pode citar esses números.
 */
function DepoisDosEventos({ i }: { i: Insights }) {
  const maior = Math.max(1, ...i.necessidades.map((n) => n.pessoas))
  return (
    <section className="insights" aria-label="Resultado das visitas">
      <div className="insights-topo">
        <div>
          <strong>Transparência</strong>
          <h2>O que aconteceu nas visitas</h2>
        </div>
        <p className="como-ia">
          Cada visita dos voluntários entra aqui. Assim, todo mundo vê quem foi ajudado e onde ainda
          falta chegar. Sem nome e sem endereço de ninguém.
        </p>
      </div>
      <div className="boletim">
        <strong>Resumo das visitas</strong>
        <p>{i.boletim.texto}</p>
        <small>
          Resumo feito automaticamente a partir dos números abaixo.
        </small>
      </div>
      <div className="indicadores resultado">
        <div><b><Contador valor={i.resolvidos} /></b>{i.resolvidos === 1 ? 'Resolvido na visita' : 'Resolvidos na visita'}</div>
        <div><b><Contador valor={i.encaminhados} /></b>{i.encaminhados === 1 ? 'Encaminhado à Defesa Civil' : 'Encaminhados à Defesa Civil'}</div>
        <div><b><Contador valor={i.inconclusivos} /></b>{i.inconclusivos === 1 ? 'Morador não encontrado' : 'Moradores não encontrados'}</div>
        <div><b><Contador valor={i.em_aberto} /></b>{i.em_aberto === 1 ? 'Esperando visita' : 'Esperando visita'}</div>
      </div>
      <div className="detalhes">
          <div>
            <h2>O que mais faltou nas casas</h2>
            {i.necessidades.length === 0 && <p>Nenhuma necessidade registrada nas visitas.</p>}
            {i.necessidades.map((n) => (
              <div key={n.necessidade} className="zona">
                <div className="lin entre">
                  <b>{NECESSIDADE[n.necessidade]}</b>
                  <span>{plural(n.pessoas, 'morador', 'moradores')}</span>
                </div>
                <Barra rotulo={NECESSIDADE[n.necessidade]} valor={n.pessoas} max={maior} texto={plural(n.pessoas, 'morador', 'moradores')} />
              </div>
            ))}
          </div>
          <div>
            <h2>Visitas por zona</h2>
            {i.por_zona.length === 0 && <p>Nenhuma visita registrada.</p>}
            {i.por_zona.map((z) => (
              <div key={z.zona} className="visita-zona">
                <b>{z.zona}</b>
                <p>
                  {[
                    plural(z.visitas, 'visita', 'visitas'),
                    z.resolvidos && plural(z.resolvidos, 'resolvida', 'resolvidas'),
                    z.encaminhados && plural(z.encaminhados, 'encaminhada', 'encaminhadas'),
                    z.inconclusivos && `${z.inconclusivos} sem ver a pessoa`,
                    z.em_aberto && `${z.em_aberto} esperando`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
            ))}
            {i.horas_ate_visita !== null && (
              <p className="tempo-tipico">
                Tempo típico entre o chamado e a visita: {i.horas_ate_visita.toLocaleString('pt-BR')} h (mediana).
              </p>
            )}
          </div>
        </div>
    </section>
  )
}

const FASES: [string, string][] = [
  ['Prevenir', 'Vizinhos e familiares cadastram antes da chuva quem não usa celular. A Defesa Civil sabe onde essas pessoas moram.'],
  ['Alertar', 'Quando chega um aviso de enchente, temporal ou falta de luz, o voluntário do bairro liga ou vai até a porta.'],
  ['Responder', 'Se a pessoa precisa de ajuda, o caso vai direto para a Defesa Civil, com o registro da visita.'],
  ['Recuperar', 'Depois do evento, todo mundo vê quem foi atendido, o que faltou e onde ainda falta chegar.'],
]

const PASSOS: [string, string][] = [
  ['Chega um alerta', 'A Defesa Civil recebe um aviso: falta de luz, alagamento, árvore caída.'],
  ['Achamos quem precisa', 'O FarolPel encontra, naquela área, quem não usa celular e foi cadastrado por um vizinho ou familiar.'],
  ['Antes de sair, uma ligação', 'Se a pessoa tem um familiar ou vizinho de contato, o voluntário liga antes. Se ninguém atender, ele vai até lá.'],
  ['A visita', 'O voluntário vai até a casa e registra o que viu, com um vídeo curto ou um texto.'],
  ['Como ficou', 'Ele conta como ficou: tudo resolvido, precisa de ajuda da Defesa Civil ou não encontrou a pessoa.'],
  ['A Defesa Civil age', 'Se a pessoa precisa de ajuda, a Defesa Civil vai até ela: remédio, abrigo, retirada de casa. Quem antes nem aparecia nos registros agora é visto e cuidado.'],
]

/** Página inicial: o farol, quem está fora do digital e o caminho do chamado até a porta. */
function Inicio() {
  return (
    <>
      <section className="capa-farol">
        <div>
          <strong>Defesa Civil de Pelotas</strong>
          <h1>
            Quando o alerta não chega pelo celular, o <em>FarolPel</em> chega na porta.
          </h1>
          <p>
            Em enchentes e temporais, o aviso chega pelo celular. Mas tem quem não usa celular: idosos,
            acamados, quem mora sozinho. Com o FarolPel, um voluntário do bairro vai até a casa dessas
            pessoas, e a Defesa Civil fica sabendo como elas estão.
          </p>
          <div className="lin">
            <Link className="botao" to="/participar">Quero ser voluntário</Link>
            <a className="link-claro" href="#como">Como funciona</a>
          </div>
        </div>
        <CenaFarol />
      </section>

      <section className="conectados" aria-labelledby="titulo-conectados">
        <div>
          <strong>Conectados e fora do digital</strong>
          <h2 id="titulo-conectados">Nem todo mundo recebe o alerta.</h2>
          <p>
            Em 2025, <b>17,7 milhões</b> de brasileiros com 10 anos ou mais não usaram a internet
            (9,5%).{' '}
            <a href="https://agenciadenoticias.ibge.gov.br/pt/agencia-noticias/47408-proporcao-de-usuarios-da-internet-no-pais-ultrapassou-90-da-populacao-de-10-anos-ou-mais-em-2025.html" rel="noreferrer" target="_blank">
              IBGE, PNAD Contínua TIC 2025
            </a>
          </p>
          <div className="legenda-pessoas">
            <div><i className="ponto azul" /> <span><b>Conectados</b> recebem o alerta no celular.</span></div>
            <div><i className="ponto laranja" /> <span><b>Fora do digital</b> não recebem e, antes, nem apareciam nos registros. <b>O FarolPel existe para essas pessoas.</b></span></div>
          </div>
        </div>
        <div>
          <PessoasConectadas />
          <small className="sec-claro">Ilustração: cada figura é uma pessoa; não é a proporção real.</small>
        </div>
      </section>

      <section className="fases" aria-labelledby="titulo-fases">
        <strong>Antes, durante e depois do desastre</strong>
        <h2 id="titulo-fases">Ninguém fica para trás</h2>
        <div className="fases-lista">
          {FASES.map(([fase, texto]) => (
            <div key={fase} className="fase">
              <b>{fase}</b>
              <p>{texto}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="passos-farol" id="como" aria-labelledby="titulo-passos">
        <strong>Como funciona</strong>
        <h2 id="titulo-passos">Do chamado até a porta</h2>
        <ol className="trilha-passos">
          {PASSOS.map(([titulo, texto], i) => (
            <li key={titulo}>
              <h3>{titulo}</h3>
              {texto}
              {i < PASSOS.length - 1 && (
                // Rastro até o próximo passo: desce trocando de lado (esquerda ↔ direita)
                <svg className="trilha" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                  <path d={i % 2 === 0 ? 'M3 0 C3 60, 48 40, 48 100' : 'M48 0 C48 60, 3 40, 3 100'} />
                </svg>
              )}
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
