import { Link, NavLink, useLocation } from 'react-router'
import type { Transparencia } from '../api/tipos.ts'
import casas from '../comum/casas.svg'
import visita from '../comum/visita.svg'
import { data, maiuscula } from '../comum/textos.ts'
import { Espera } from '../comum/ui.tsx'
import { useDados } from '../comum/useDados.ts'
import './publica.css'

export default function Publica() {
  const { pathname } = useLocation()
  const inicio = pathname === '/'
  const { dados, erro } = useDados<Transparencia>(
    inicio || pathname === '/transparencia' ? '/transparencia' : null, 15000,
  )
  return (
    <div className={inicio ? 'publica inicio' : 'publica'}>
      <header>
        <Link className="marca" to="/">
          <img width="48" height="40" src={casas} alt="" />
          <b>NUPDEC</b> Pelotas
        </Link>
        <nav>
          <NavLink to="/como-funciona">Como funciona</NavLink>
          <NavLink to="/transparencia">Transparência</NavLink>
          <NavLink to="/participar">Participar</NavLink>
        </nav>
        <Link className="botao escuro" to="/admin">Defesa Civil</Link>
      </header>
      <main>
        {inicio && (
          <>
            <section className="capa">
              <div>
                <strong>Proteção e Defesa Civil comunitária</strong>
                <h1>Quem cuida do<br />seu bairro é você.</h1>
                <p>Nos núcleos comunitários de Pelotas, voluntários ajudam a Defesa Civil a avisar e visitar moradores que não recebem alertas pelo celular.</p>
                <div className="lin">
                  <Link className="botao" to="/participar">Quero ser voluntário</Link>
                  <Link to="/como-funciona">Como funciona</Link>
                </div>
              </div>
              <img src={visita} alt="Voluntária da Defesa Civil visitando uma moradora" />
            </section>
            <section className="numeros">
              {dados ? <Indicadores t={dados} /> : <Espera erro={erro} />}
              <strong>Pelotas &nbsp; / &nbsp; Dados de demonstração</strong>
            </section>
          </>
        )}
        {pathname === '/como-funciona' && <ComoFunciona />}
        {pathname === '/participar' && <Participar />}
        {pathname === '/transparencia' && (dados ? <Resultados t={dados} /> : <Espera erro={erro} />)}
      </main>
      <footer>
        <Link to="/termos">Termos e privacidade</Link>
        <span>Emergências · Defesa Civil 199 · Bombeiros 193 · SAMU 192</span>
      </footer>
    </div>
  )
}

function Indicadores({ t }: { t: Transparencia }) {
  return (
    <div className="indicadores">
      <div><b>{t.voluntarios_aprovados}</b>voluntários aprovados</div>
      <div><b>{t.vulneraveis_cadastrados}</b>pessoas cadastradas</div>
      <div><b>{t.chamados_aguardando + t.chamados_em_andamento}</b>chamados abertos</div>
      <div><b>{t.chamados_concluidos_sucesso + t.chamados_concluidos_inconclusivo}</b>ocorrências concluídas</div>
    </div>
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

function Resultados({ t }: { t: Transparencia }) {
  return (
    <>
      <section className="resultados">
        <div className="lin entre">
          <h1>A rede em Pelotas</h1>
          <b>Dados de demonstração &nbsp; / &nbsp; {data(t.atualizado_em)}</b>
        </div>
        <Indicadores t={t} />
      </section>
      <section className="regioes">
        <div>
          <h2>Últimos chamados</h2>
          {t.ultimos_chamados.map(c => (
            <article key={c.id}>
              <b>{c.zona_nome ?? 'Sem zona'}</b>
              <div className="lin entre">
                <h3>{maiuscula(c.categoria)}</h3>
                <span>{data(c.criado_em)}</span>
              </div>
            </article>
          ))}
          {!t.ultimos_chamados.length && <p>Nenhum chamado registrado.</p>}
        </div>
        <div>
          <h2>Por zona</h2>
          {t.por_zona.map(z => (
            <div key={z.id} className="zona">
              <div className="lin entre"><b>{z.nome}</b>{z.voluntarios_aprovados} de {t.voluntarios_aprovados} voluntários</div>
              <progress aria-label={z.nome} value={z.voluntarios_aprovados} max={t.voluntarios_aprovados || 1} />
              <small>{z.vulneraveis} pessoas cadastradas</small>
            </div>
          ))}
        </div>
      </section>
      <details className="balanco">
        <summary>Detalhes dos atendimentos</summary>
        <p>{t.buscas_ativas_total} buscas ativas geradas · {t.pessoas_checadas} pessoas visitadas</p>
        <p>{t.chamados_total} chamados · {t.chamados_aguardando} aguardando · {t.chamados_em_andamento} em andamento · {t.chamados_concluidos_sucesso} concluídos com sucesso · {t.chamados_concluidos_inconclusivo} inconclusivos</p>
      </details>
      <div className="chamada">
        Conheça o núcleo comunitário do seu bairro.
        <Link className="botao" to="/participar">Como participar</Link>
      </div>
    </>
  )
}
