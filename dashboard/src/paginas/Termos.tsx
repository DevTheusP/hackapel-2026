import { Link } from 'react-router'
import Markdown from '../comum/Markdown.tsx'
import { TERMOS } from '../termos.ts'

export default function Termos() {
  return (
    <main className="termos">
      <Link to="/">Voltar</Link>
      <Markdown texto={TERMOS} />
    </main>
  )
}
