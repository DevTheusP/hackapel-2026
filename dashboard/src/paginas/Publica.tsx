import { useEffect, useRef } from 'react'
import { Link, NavLink, useLocation, useNavigationType } from 'react-router'
import type { Insights, Necessidade, Transparencia } from '../api/tipos.ts'
import { CenaFarol, MarcaFarolPel, PessoasConectadas } from '../comum/Farol.tsx'
import { dataCurta, maiuscula, plural } from '../comum/textos.ts'
import { useDados } from '../comum/useDados.ts'
import './publica.css'

const titulos: Record<string, string> = {
  '/': 'Início',
  '/transparencia': 'Transparência',
  '/participar': 'Participar',
  '/como-funciona': 'Como funciona',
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
          <NavLink to="/como-funciona">Como funciona</NavLink>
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
        {pathname === '/como-funciona' && <ComoFunciona />}
        {pathname === '/participar' && <Participar />}
        {transparencia && dados && <Balanco t={dados} />}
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
  const concluidos = t.chamados_concluidos_sucesso + t.chamados_concluidos_inconclusivo
  return (
    <div className="indicadores">
      <div><IconeNumero tipo="voluntario" /><b>{t.voluntarios_aprovados}</b>{t.voluntarios_aprovados === 1 ? 'voluntário aprovado' : 'voluntários aprovados'}</div>
      <div><IconeNumero tipo="pessoa" /><b>{t.vulneraveis_cadastrados}</b>{t.vulneraveis_cadastrados === 1 ? 'pessoa cadastrada' : 'pessoas cadastradas'}</div>
      <div><IconeNumero tipo="aberto" /><b>{abertos}</b>{abertos === 1 ? 'chamado aberto' : 'chamados abertos'}</div>
      <div><IconeNumero tipo="concluido" /><b>{concluidos}</b>{concluidos === 1 ? 'ocorrência concluída' : 'ocorrências concluídas'}</div>
    </div>
  )
}

/** Ícone pequeno de cada número (traço simples, sem biblioteca). */
function IconeNumero({ tipo }: { tipo: 'voluntario' | 'pessoa' | 'aberto' | 'concluido' }) {
  const desenho = {
    voluntario: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" /><path d="M17 4l1.5 1.5L21 3" /></>,
    pessoa: <><path d="M3 11 12 4l9 7" /><path d="M5 10v10h14V10" /><circle cx="12" cy="14" r="2.5" /></>,
    aberto: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    concluido: <><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></>,
  }[tipo]
  return (
    <svg className="icone-numero" viewBox="0 0 24 24" aria-hidden="true">
      {desenho}
    </svg>
  )
}

function ComoFunciona() {
  return (
    <>
      <section className="como">
        <div>
          <strong>Como funciona</strong>
          <h1>E se o alerta não chegar pelo celular?</h1>
        </div>
        <div>
          <p>Em Pelotas, voluntários dos núcleos comunitários ajudam a Defesa Civil a chegar até a porta de quem precisa.</p>
          <Link className="botao escuro" to="/transparencia">Ver resultados</Link>
        </div>
      </section>
      <ol className="caminho">
        <li><h2>Cadastro</h2>Familiares, vizinhos ou voluntários cadastram quem precisa de apoio.</li>
        <li><h2>Chamado</h2>A Defesa Civil avalia os alertas e decide onde abrir um chamado.</li>
        <li><h2>Visita</h2>O voluntário consulta a lista offline e envia o relato quando o sinal volta.</li>
      </ol>
      <div className="chamada rede">
        Quer fazer parte da rede?
        <Link className="botao" to="/participar">Quero participar</Link>
      </div>
    </>
  )
}

function Participar() {
  return (
    <>
      <section className="participar">
        <div>
          <strong>Participar</strong>
          <h1>Seja voluntário em Pelotas.</h1>
          <p>Um Núcleo Comunitário de Proteção e Defesa Civil (NUPDEC) reúne moradores que ajudam a cuidar do bairro antes e depois das chuvas.</p>
          <Link className="botao" to="/como-funciona">Entenda como funciona</Link>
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
  const total = t.voluntarios_aprovados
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
            <div className="lin entre">
              <h3>{maiuscula(grupo.categoria)}</h3>
              <span>{plural(grupo.quantidade, 'chamado', 'chamados')}</span>
            </div>
          </article>
        ))}
      </div>
      <div>
        <h2>Por zona</h2>
        {t.por_zona.length === 0 && <p>Nenhuma zona cadastrada.</p>}
        {t.por_zona.map(z => (
          <div key={z.id} className="zona">
            <div className="lin entre">
              <b>{z.nome}</b>
              <span>
                {total > 0
                  ? `${z.voluntarios_aprovados} de ${plural(total, 'voluntário', 'voluntários')}`
                  : 'Nenhum voluntário aprovado'}
              </span>
            </div>
            {total > 0 && (
              <meter
                aria-label={`Voluntários em ${z.nome}`}
                aria-valuetext={`${z.voluntarios_aprovados} de ${total}`}
                value={z.voluntarios_aprovados}
                max={total}
              />
            )}
            <small>{plural(z.vulneraveis, 'cadastro ativo', 'cadastros ativos')}</small>
          </div>
        ))}
      </div>
    </section>
  )
}

function Balanco({ t }: { t: Transparencia }) {
  return (
    <>
      <details className="balanco">
        <summary>Detalhes dos atendimentos</summary>
        <p>
          {plural(t.buscas_ativas_total, 'busca ativa gerada', 'buscas ativas geradas')} ·{' '}
          {plural(t.pessoas_checadas, 'pessoa visitada', 'pessoas visitadas')}
        </p>
        <p>
          {plural(t.chamados_total, 'chamado', 'chamados')} · {t.chamados_aguardando} aguardando ·{' '}
          {t.chamados_em_andamento} em andamento ·{' '}
          {plural(t.chamados_concluidos_sucesso, 'concluído com sucesso', 'concluídos com sucesso')} ·{' '}
          {plural(t.chamados_concluidos_inconclusivo, 'inconclusivo', 'inconclusivos')}
        </p>
      </details>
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
          <h2>Resultado para a população</h2>
        </div>
        <p className="como-ia">
          <b>Como a IA entra aqui.</b> Os números são contados pelo sistema. Um modelo de IA aberto,
          rodando nos servidores da própria plataforma, transforma esses números no resumo abaixo, em
          linguagem simples. Antes de publicar, o sistema confere se cada número do texto existe nos
          dados; se não existir, publica um texto automático. Nunca aparece nome ou endereço.
        </p>
      </div>
      <div className="boletim">
        <strong>Depois dos eventos · resultado das visitas</strong>
        <p>{i.boletim.texto}</p>
        <small>
          {i.boletim.origem === 'ia'
            ? `Texto escrito por IA local e aberta (${i.boletim.modelo ?? 'Qwen3'}) a partir dos números abaixo. O sistema confere cada número antes de publicar.`
            : 'Texto montado pelo sistema a partir dos números abaixo.'}
        </small>
      </div>
      <div className="indicadores resultado">
        <div><b>{i.resolvidos}</b>{i.resolvidos === 1 ? 'resolvido na visita' : 'resolvidos na visita'}</div>
        <div><b>{i.encaminhados}</b>{i.encaminhados === 1 ? 'encaminhado à Defesa Civil' : 'encaminhados à Defesa Civil'}</div>
        <div><b>{i.inconclusivos}</b>{i.inconclusivos === 1 ? 'sem conseguir ver a pessoa' : 'sem conseguir ver a pessoa'}</div>
        <div><b>{i.em_aberto}</b>{i.em_aberto === 1 ? 'esperando visita' : 'esperando visita'}</div>
      </div>
      <div className="detalhes">
          <div>
            <h2>O que mais faltou nas casas</h2>
            {i.necessidades.length === 0 && <p>Nenhuma necessidade registrada nas visitas.</p>}
            {i.necessidades.map((n) => (
              <div key={n.necessidade} className="zona">
                <div className="lin entre">
                  <b>{NECESSIDADE[n.necessidade]}</b>
                  <span>{plural(n.pessoas, 'pessoa', 'pessoas')}</span>
                </div>
                <div className="barra" aria-hidden="true">
                  <i style={{ width: `${Math.round((n.pessoas / maior) * 100)}%` }} />
                </div>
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

const PASSOS: [string, string][] = [
  ['Chega um chamado', 'Falta de luz, alagamento ou árvore caída, vindo de outro sistema da Prefeitura.'],
  ['Cruzamos com quem está fora do digital', 'O sistema acha quem mora na área e não usa celular, cadastrado por vizinhos e familiares.'],
  ['Primeiro, uma ligação', 'O voluntário recebe no app. Se a pessoa tem um apoio (familiar ou vizinho), ele liga antes; se ninguém atender, vai.'],
  ['O registro da visita', 'Na casa, o voluntário registra o que aconteceu: um vídeo curto ou um texto, direto no app.'],
  ['Quem foi decide', 'No mesmo registro, ele marca como ficou: resolvido, precisa da Defesa Civil ou inconclusivo (não deu para ver a pessoa).'],
  ['Todos acompanham', 'A Defesa Civil vê o registro de cada visita. Com os chamados finalizados, a IA escreve o resultado para a população, logo abaixo.'],
]

/** Página inicial: o farol, quem está fora do digital e o caminho do chamado até a porta. */
function Inicio() {
  return (
    <>
      <section className="capa-farol">
        <div>
          <strong>Pelotas · Defesa Civil · NUPDEC</strong>
          <h1>
            Quando o alerta não chega pelo celular, o <em>FarolPel</em> chega na porta.
          </h1>
          <p>
            Em enchentes e temporais, o aviso chega pelo celular. Mas tem quem não usa celular: idosos,
            acamados, quem mora sozinho. O FarolPel cruza cada chamado da Defesa Civil com o endereço
            dessas pessoas e manda um voluntário do NUPDEC até lá.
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
            <div><i className="ponto laranja" /> <span><b>Fora do digital</b> não recebem. <b>O FarolPel existe para essas pessoas.</b></span></div>
          </div>
        </div>
        <div>
          <PessoasConectadas />
          <small className="sec-claro">Ilustração: cada figura é uma pessoa; não é a proporção real.</small>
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
              {i < PASSOS.length - 1 &&
                // Rastro até o próximo passo: de lado na mesma linha, depois desce para a linha de baixo
                (i % 2 === 0 ? (
                  <svg className="trilha lado" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M0 10 C30 0, 70 20, 100 10" />
                  </svg>
                ) : (
                  <svg className="trilha desce" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M100 0 C100 55, 0 45, 0 100" />
                  </svg>
                ))}
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
