import { useState } from 'react'
import { api } from '../api/cliente.ts'
import type { StatusVoluntario, Voluntario } from '../api/tipos.ts'
import { data } from '../comum/textos.ts'
import { Campo, Erro, Espera, Modal, Topo, Vazio } from '../comum/ui.tsx'
import { useAcao, useDados } from '../comum/useDados.ts'

type Acao = { tipo: 'rejeitar' | 'desativar' | 'ficha'; v: Voluntario }
const situacoes = { pendente: 'Pendente', aprovado: 'Aprovado', rejeitado: 'Recusado', inativo: 'Inativo' }
const filtros = { pendente: 'Pendentes', aprovado: 'Aprovados', rejeitado: 'Recusados' }

export default function Voluntarios() {
  const [aba, setAba] = useState<StatusVoluntario | null>(null)
  const [busca, setBusca] = useState('')
  const [zona, setZona] = useState('')
  const [cadastro, setCadastro] = useState(false)
  const { dados: todos, erro, recarregar } = useDados<Voluntario[]>('/voluntarios', 5000)
  const [modal, setModal] = useState<Acao | null>(null)
  const acao = useAcao()
  const agir = (rota: string, metodo: 'PATCH' | 'POST', corpo?: unknown) =>
    acao.executar(async () => {
      await api(`/voluntarios/${rota}`, metodo, corpo)
      await recarregar()
    })
  const zonas = [...new Set(todos?.map(v => v.zona_nome).filter(z => z != null))].sort()
  const lista = todos?.filter(v =>
    (!aba || v.status === aba) && (!zona || v.zona_nome === zona) &&
    (v.nome ?? '').toLocaleLowerCase().includes(busca.trim().toLocaleLowerCase()),
  )
  const ficha = modal?.tipo === 'ficha' ? modal.v : null

  return (
    <>
      <Topo titulo="Voluntários">
        <button className="bt adicionar" onClick={() => setCadastro(true)}>Cadastrar voluntário</button>
      </Topo>
      <section className="quadro voluntarios">
        <div className="filtro-voluntarios">
          <input type="search" placeholder="Buscar por nome" aria-label="Buscar por nome"
            value={busca} onChange={e => setBusca(e.target.value)} />
          <select aria-label="Zona" value={zona} onChange={e => setZona(e.target.value)}>
            <option value="">Todas as zonas</option>
            {zonas.map(z => <option key={z}>{z}</option>)}
          </select>
          {(Object.keys(filtros) as (keyof typeof filtros)[]).map(s => (
            <button className="bt sec2" key={s} aria-pressed={aba === s}
              onClick={() => setAba(aba === s ? null : s)}>{filtros[s]}</button>
          ))}
        </div>
        {!lista ? <Espera erro={erro} /> : lista.length === 0 ? <Vazio>Ninguém aqui.</Vazio> : (
          <table>
            <thead><tr><th>Nome</th><th>Zona</th><th>Origem</th><th>Situação</th></tr></thead>
            <tbody>
              {lista.map(v => (
                <tr key={v.id} className="clicavel" onClick={() => setModal({tipo: 'ficha', v})}>
                  <td>
                    <button className="nome-voluntario">
                      <span aria-hidden="true">{v.nome?.split(' ').slice(0,2).map(p => p[0]).join('').toUpperCase() || '—'}</span>
                      {v.nome ?? `Voluntário inativo nº ${v.id}`}
                    </button>
                  </td>
                  <td>{v.zona_nome ?? 'Fora das zonas'}</td>
                  <td>Aplicativo</td>
                  <td><span className={`situacao ${v.status}`}>{situacoes[v.status]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      {cadastro && (
        <Modal titulo="Cadastrar voluntário" aoFechar={() => setCadastro(false)}>
          <p>O voluntário faz o cadastro no aplicativo, informa a localização e aceita os termos. A inscrição aparece em Pendentes para revisão.</p>
          <button className="bt" onClick={() => { setCadastro(false); setAba('pendente'); setBusca(''); setZona('') }}>Ver pendentes</button>
          <button className="bt sec2" onClick={() => setCadastro(false)}>Fechar</button>
        </Modal>
      )}
      {ficha && (
        <Modal titulo="Dados do voluntário" aoFechar={() => setModal(null)}>
          <Campo rotulo="Nome completo"><input readOnly value={ficha.nome ?? 'Inativo'} /></Campo>
          <Campo rotulo="Contato"><input readOnly value={ficha.contato ?? 'Apagado'} /></Campo>
          <Campo rotulo="Zona"><input readOnly value={ficha.zona_nome ?? 'Fora das zonas'} /></Campo>
          <p className="sec">Cadastro em {data(ficha.criado_em)}{ficha.decidido_em && ` · Decisão em ${data(ficha.decidido_em)}`}</p>
          {ficha.motivo_rejeicao && <p>{ficha.motivo_rejeicao}</p>}
          <Erro>{acao.erro}</Erro>
          <div className="lin">
            {(ficha.status === 'pendente' || ficha.status === 'rejeitado') && (
              <button className="bt" disabled={acao.enviando} onClick={async () => {
                if (await agir(String(ficha.id), 'PATCH', { status: 'aprovado' })) setModal(null)
              }}>Aprovar</button>
            )}
            {ficha.status === 'pendente' && (
              <button className="bt sec2" onClick={() => setModal({ tipo: 'rejeitar', v: ficha })}>Recusar</button>
            )}
            {(ficha.status === 'aprovado' || ficha.status === 'rejeitado') && (
              <button className="bt sec2" onClick={() => setModal({ tipo: 'desativar', v: ficha })}>Desativar a pedido</button>
            )}
            <button className="bt sec2" onClick={() => setModal(null)}>Fechar</button>
          </div>
        </Modal>
      )}
      {modal?.tipo === 'rejeitar' && (
        <Rejeitar
          v={modal.v}
          erro={acao.erro}
          fechar={() => setModal(null)}
          rejeitar={async (motivo_rejeicao) => {
            const ok = await agir(String(modal.v.id), 'PATCH', {
              status: 'rejeitado',
              motivo_rejeicao,
            })
            if (ok) setModal(null)
          }}
        />
      )}
      {modal?.tipo === 'desativar' && (
        <Modal titulo={`Desativar ${modal.v.nome}?`} aoFechar={() => setModal(null)}>
          <p>
            Apaga nome, telefone, senha, localização e interesses. Os relatos que a pessoa fez
            continuam guardados, sem o nome. Não dá para desfazer.
          </p>
          <Erro>{acao.erro}</Erro>
          <div className="lin">
            <button
              className="bt"
              disabled={acao.enviando}
              onClick={async () => {
                if (await agir(`${modal.v.id}/desativar`, 'POST')) setModal(null)
              }}
            >
              Desativar conta
            </button>
            <button className="bt sec2" onClick={() => setModal(null)}>
              Voltar
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}

function Rejeitar({
  v,
  erro,
  rejeitar,
  fechar,
}: {
  v: Voluntario
  erro: string | null
  rejeitar: (motivo: string) => Promise<void>
  fechar: () => void
}) {
  const [motivo, setMotivo] = useState('')
  return (
    <Modal titulo={`Rejeitar ${v.nome}`} aoFechar={fechar}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void rejeitar(motivo)
        }}
      >
        <Campo
          rotulo="Motivo da rejeição"
          ajuda="Aparece para o voluntário no app. Escreva de forma respeitosa."
        >
          <textarea
            required
            rows={3}
            maxLength={300}
            placeholder="Ex.: não conseguimos confirmar os dados. Procure a Defesa Civil."
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
          />
        </Campo>
        <Erro>{erro}</Erro>
        <div className="lin">
          <button className="bt">Rejeitar cadastro</button>
          <button type="button" className="bt sec2" onClick={fechar}>
            Voltar
          </button>
        </div>
      </form>
    </Modal>
  )
}
