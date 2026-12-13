import { Link } from 'react-router'
import type { Transparencia } from '../api/tipos.ts'
import { data, maiuscula } from '../comum/textos.ts'
import { Espera, SeloStatus } from '../comum/ui.tsx'
import { useDados } from '../comum/useDados.ts'

export default function Publica() {
  const { dados: t, erro } = useDados<Transparencia>('/transparencia', 15000)
  const concluidos = t ? t.chamados_concluidos_sucesso + t.chamados_concluidos_inconclusivo : 0
  return (
    <div className="publica">
      <header>
        <strong className="logo">NUPDEC Pelotas</strong>
        <nav>
          <Link to="/termos">Termos e privacidade</Link>
          <Link to="/admin">Defesa Civil</Link>
        </nav>
      </header>
      <main>
        <section className="capa">
          <h1>Quem mais precisa de ajuda quase nunca consegue pedir.</h1>
          <p className="grande">
            Idosos que moram sozinhos, pessoas acamadas e pessoas com deficiência. Quando chega um
            chamado de alagamento ou temporal, o sistema acha quem está cadastrado por perto e os
            voluntários do NUPDEC vão até a casa.
          </p>
        </section>
        {!t ? (
          <Espera erro={erro} />
        ) : (
          <>
            <section className="nums" aria-label="Números gerais">
              <Numero n={t.voluntarios_aprovados} texto="voluntários aprovados" />
              <Numero n={t.vulneraveis_cadastrados} texto="pessoas cadastradas" />
              <Numero n={t.buscas_ativas_total} texto="buscas ativas geradas" />
              <Numero n={t.pessoas_checadas} texto="pessoas visitadas" />
            </section>
            <section className="dois">
              <div>
                <h2>Chamados</h2>
                <dl>
                  <dt>Aguardando atendimento</dt>
                  <dd>{t.chamados_aguardando}</dd>
                  <dt>Em andamento</dt>
                  <dd>{t.chamados_em_andamento}</dd>
                  <dt>Concluídos</dt>
                  <dd>
                    {concluidos}
                    {t.chamados_concluidos_inconclusivo > 0 &&
                      ` (${t.chamados_concluidos_inconclusivo} inconclusivos)`}
                  </dd>
                  <dt>Total</dt>
                  <dd>{t.chamados_total}</dd>
                </dl>
                <h3>Últimos</h3>
                <ul className="lista">
                  {t.ultimos_chamados.map((c) => (
                    <li key={c.id}>
                      <span>
                        {maiuscula(c.categoria)}
                        {c.zona_nome && ` · ${c.zona_nome}`}
                        <div className="sec">{data(c.criado_em)}</div>
                      </span>
                      <SeloStatus status={c.status} />
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h2>Por zona</h2>
                <table>
                  <thead>
                    <tr>
                      <th>Zona</th>
                      <th>Voluntários</th>
                      <th>Pessoas cadastradas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {t.por_zona.map((z) => (
                      <tr key={z.id}>
                        <td>{z.nome}</td>
                        <td>{z.voluntarios_aprovados}</td>
                        <td>{z.vulneraveis}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
        <section className="dois participar">
          <div>
            <h2>O que é o NUPDEC</h2>
            <p>
              Núcleo Comunitário de Proteção e Defesa Civil: voluntários da própria comunidade,
              orientados pela Defesa Civil, que ajudam na prevenção, na preparação e na resposta a
              desastres.
            </p>
          </div>
          <div>
            <h2>Como participar</h2>
            <ul>
              <li>
                <strong>Seja voluntário:</strong> instale o app, faça o cadastro e aguarde a
                aprovação da Defesa Civil.
              </li>
              <li>
                <strong>Cadastre alguém:</strong> família e vizinhos podem cadastrar no app quem não
                consegue pedir ajuda. Não precisa ser voluntário.
              </li>
            </ul>
            <p>
              <strong>Em emergência, ligue 199</strong> (Defesa Civil), 193 (Bombeiros) ou 192
              (SAMU).
            </p>
          </div>
        </section>
        {t && (
          <p className="sec">
            Atualizado em {data(t.atualizado_em)}. Esta página mostra só totais, nunca dados de uma
            pessoa.
          </p>
        )}
      </main>
    </div>
  )
}

const Numero = ({ n, texto }: { n: number; texto: string }) => (
  <div>
    <b>{n}</b>
    {texto}
  </div>
)
