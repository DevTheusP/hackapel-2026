import { useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api/cliente.ts'
import type { Fonte, Recebimento, Saude } from '../api/tipos.ts'
import { data } from '../comum/textos.ts'
import { Campo, Erro, Espera, Modal, Topo, Vazio } from '../comum/ui.tsx'
import { useAcao, useDados } from '../comum/useDados.ts'

type ComToken = Fonte & { token: string }

export default function Integracoes() {
  const { dados: fontes, erro, recarregar } = useDados<Fonte[]>('/integracoes', 5000)
  const [nome, setNome] = useState('')
  const [aberta, setAberta] = useState<number | null>(null)
  const [nova, setNova] = useState<ComToken | null>(null)
  const [trocando, setTrocando] = useState<Fonte | null>(null)
  const acao = useAcao()

  return (
    <>
      <Topo titulo="Integrações" />
      <Estado />
      <form
        className="bloco lin"
        onSubmit={(e) => {
          e.preventDefault()
          void acao.executar(async () => {
            setNova(await api<ComToken>('/integracoes', 'POST', { nome }))
            setNome('')
            await recarregar()
          })
        }}
      >
        <Campo rotulo="Nova fonte de chamados">
          <input
            required
            maxLength={80}
            placeholder="Ex.: Central 199"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
          />
        </Campo>
        <button className="bt" disabled={acao.enviando}>
          Cadastrar e gerar token
        </button>
      </form>
      <Erro>{acao.erro}</Erro>
      {!fontes ? (
        <Espera erro={erro} />
      ) : !fontes.length ? (
        <Vazio>Nenhuma fonte ainda. Cadastre o sistema que vai mandar os chamados.</Vazio>
      ) : (
        fontes.map((f) => (
          <section key={f.id} className="bloco">
            <div className="lin entre">
              <h2>
                {f.nome}{' '}
                <span className={`selo ${f.ativa ? 'verde' : ''}`}>
                  {f.ativa ? 'Ativa' : 'Desativada'}
                </span>
              </h2>
              <span className="lin">
                <button
                  className="liso"
                  aria-expanded={aberta === f.id}
                  onClick={() => setAberta(aberta === f.id ? null : f.id)}
                >
                  {aberta === f.id ? 'Esconder recebidos' : `Ver recebidos (${f.recebidos})`}
                </button>
                <button className="liso" disabled={acao.enviando} onClick={() => setTrocando(f)}>
                  Trocar token
                </button>
                <button
                  className="liso"
                  disabled={acao.enviando}
                  onClick={() =>
                    void acao.executar(async () => {
                      await api(`/integracoes/${f.id}`, 'PATCH', { ativa: !f.ativa })
                      await recarregar()
                    })
                  }
                >
                  {f.ativa ? 'Desativar' : 'Ativar'}
                </button>
              </span>
            </div>
            <p className="sec">
              {f.ultimo_recebimento
                ? `Último recebimento: ${data(f.ultimo_recebimento)}`
                : 'Ainda não recebeu nada'}
            </p>
            {aberta === f.id && <Recebidos id={f.id} />}
          </section>
        ))
      )}
      {trocando && (
        <Modal titulo={`Trocar o token de ${trocando.nome}?`} aoFechar={() => setTrocando(null)}>
          <p>O token atual para de funcionar na hora. O sistema externo precisa receber o novo.</p>
          <Erro>{acao.erro}</Erro>
          <div className="lin">
            <button
              className="bt"
              disabled={acao.enviando}
              onClick={() =>
                void acao.executar(async () => {
                  const f = await api<ComToken>(`/integracoes/${trocando.id}/token`, 'POST')
                  setTrocando(null)
                  setNova(f)
                })
              }
            >
              Trocar token
            </button>
            <button className="bt sec2" onClick={() => setTrocando(null)}>
              Voltar
            </button>
          </div>
        </Modal>
      )}
      {nova && <MostrarToken fonte={nova} fechar={() => setNova(null)} />}
    </>
  )
}

function MostrarToken({ fonte, fechar }: { fonte: ComToken; fechar: () => void }) {
  const exemplo = `curl -X POST ${window.location.origin}/api/integracoes/chamados \\
  -H "X-Integracao-Token: ${fonte.token}" \\
  -H "Content-Type: application/json" \\
  -d '{"id_externo":"123","categoria":"alagamento","titulo":"Alagamento na rua","local":{"lat":-31.7665,"lon":-52.2330}}'`
  return (
    <Modal titulo={`Token de ${fonte.nome}`} aoFechar={fechar}>
      <p>
        <strong>Copie agora: ele não aparece de novo.</strong> Só guardamos uma versão que não pode
        ser lida.
      </p>
      <code className="token">{fonte.token}</code>
      <p>Exemplo de envio:</p>
      <pre>{exemplo}</pre>
      <div className="lin">
        <button className="bt" onClick={() => void navigator.clipboard?.writeText(fonte.token)}>
          Copiar token
        </button>
        <button className="bt sec2" onClick={fechar}>
          Já guardei
        </button>
      </div>
    </Modal>
  )
}

function Recebidos({ id }: { id: number }) {
  const { dados, erro } = useDados<Recebimento[]>(`/integracoes/${id}/recebimentos`, 5000)
  if (!dados) return <Espera erro={erro} />
  if (!dados.length) return <Vazio>Nada recebido ainda.</Vazio>
  return (
    <table>
      <thead>
        <tr>
          <th>Recebido em</th>
          <th>Id externo</th>
          <th>Resultado</th>
          <th>Busca ativa</th>
          <th>Chamado</th>
        </tr>
      </thead>
      <tbody>
        {dados.map((r) => (
          <tr key={r.id}>
            <td>{data(r.recebido_em)}</td>
            <td>{r.id_externo ?? '—'}</td>
            <td>
              <span className={`selo ${r.status_processamento === 'ok' ? 'verde' : 'laranja'}`}>
                {r.status_processamento === 'ok' ? 'Ok' : 'Erro'}
              </span>
              {r.erro && <div className="sec">{r.erro}</div>}
            </td>
            <td>
              {r.busca_ativa_criados} novas
              {r.busca_ativa_existentes > 0 && `, ${r.busca_ativa_existentes} já abertas`}
            </td>
            <td>
              {r.chamado_id ? <Link to={`/admin/chamados/${r.chamado_id}`}>Abrir</Link> : '—'}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Estado() {
  const { dados: s, erro } = useDados<Saude>('/saude', 15000)
  const itens: [string, boolean, string][] = [
    ['API', Boolean(s?.ok) && !erro, erro ? 'fora do ar' : 'no ar'],
    ['Banco', Boolean(s) && !erro, s?.banco === 'postgres' ? 'Postgres' : 'SQLite'],
    ['IA do resumo', s?.ia === 'ollama', s?.ia === 'ollama' ? 'no ar' : 'usando palavras-chave'],
    [
      'Transcrição da fala',
      s?.transcricao === 'whisper',
      s?.transcricao === 'whisper' ? 'no ar' : 'indisponível',
    ],
  ]
  return (
    <section aria-label="Estado do sistema" className="estado">
      {itens.map(([nome, ok, texto]) => (
        <div key={nome}>
          <i className={ok ? 'ok' : ''} aria-hidden="true" />
          <strong>{nome}</strong> {s || erro ? texto : '…'}
        </div>
      ))}
    </section>
  )
}
