import type { ReactNode } from 'react'

/** Só o que os termos usam: títulos, listas, tabelas, citação e negrito. */
export default function Markdown({ texto }: { texto: string }) {
  const blocos: ReactNode[] = []
  const linhas = texto.split('\n')
  for (let i = 0; i < linhas.length; ) {
    const l = linhas[i]
    const juntar = (teste: RegExp) => {
      const grupo: string[] = []
      while (i < linhas.length && teste.test(linhas[i])) grupo.push(linhas[i++])
      return grupo
    }
    const titulo = /^(#{1,3}) (.*)/.exec(l)
    if (titulo) {
      const Tag = `h${titulo[1].length}` as 'h1' | 'h2' | 'h3'
      blocos.push(<Tag key={i}>{negrito(titulo[2])}</Tag>)
      i++
    } else if (l.startsWith('|')) {
      const chave = i
      const [cabeca, , ...resto] = juntar(/^\|/).map((x) =>
        x.slice(1, -1).split('|').map((c) => c.trim()),
      )
      blocos.push(
        <table key={chave}>
          <thead>
            <tr>
              {cabeca.map((c) => (
                <th key={c}>{negrito(c)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {resto.map((r) => (
              <tr key={r[0]}>
                {r.map((c) => (
                  <td key={c}>{negrito(c)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>,
      )
    } else if (/^\s*- /.test(l)) {
      const chave = i
      blocos.push(
        <ul key={chave}>
          {juntar(/^\s*- /).map((x) => (
            <li key={x} className={x.startsWith(' ') ? 'dentro' : undefined}>
              {negrito(x.replace(/^\s*- /, ''))}
            </li>
          ))}
        </ul>,
      )
    } else {
      if (l.trim())
        blocos.push(
          l.startsWith('> ') ? (
            <blockquote key={i}>{negrito(l.slice(2))}</blockquote>
          ) : (
            <p key={i}>{negrito(l)}</p>
          ),
        )
      i++
    }
  }
  return <>{blocos}</>
}

const negrito = (t: string) =>
  t.split('**').map((parte, i) => (i % 2 ? <strong key={i}>{parte}</strong> : parte))
