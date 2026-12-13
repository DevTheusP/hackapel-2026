import type { PessoaFixa } from '../api/tipos.ts'

/** As 4 condições do formulário de cadastro, sempre nesta ordem. */
const CONDICOES: [keyof Omit<PessoaFixa, 'idade'>, string, string][] = [
  ['acamado', 'Acamada', 'Fica acamada'],
  ['mobilidade_reduzida', 'Pouca mobilidade', 'Dificuldade para andar'],
  ['mora_sozinho', 'Sozinha', 'Mora sozinha'],
  ['deficiencia', 'Deficiência', 'Tem deficiência'],
]

/**
 * Etiquetas fixas do cadastro: idade e as 4 condições, sempre no mesmo lugar.
 * Sim = etiqueta cheia com ✓; não = contorno com ✕. Toda linha se lê do mesmo jeito.
 */
export function EtiquetasPessoa({
  pessoa,
  comIdade = true,
}: {
  pessoa: PessoaFixa | null | undefined
  /** Na lista a idade vai na linha do endereço, para as 4 condições caberem numa linha. */
  comIdade?: boolean
}) {
  if (!pessoa) return null
  return (
    <ul className="motivos" aria-label="Cadastro do morador">
      {comIdade && (
        <li className="motivo idade">{pessoa.idade === null ? 'Idade ?' : `${pessoa.idade} anos`}</li>
      )}
      {CONDICOES.map(([campo, curto, longo]) => {
        const sim = pessoa[campo] === true
        return (
          <li
            key={campo}
            className={sim ? 'motivo sim' : 'motivo nao'}
            title={`${longo}: ${pessoa[campo] === null ? 'não informado' : sim ? 'sim' : 'não'}`}
          >
            <span aria-hidden="true">{sim ? '✓' : '✕'}</span> {curto}
            <span className="sr-only">{sim ? ': sim' : ': não'}</span>
          </li>
        )
      })}
    </ul>
  )
}
