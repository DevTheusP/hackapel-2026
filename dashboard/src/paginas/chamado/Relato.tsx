import { useState } from 'react'
import type { Relato } from '../../api/tipos.ts'
import { data, NECESSIDADE, SITUACAO } from '../../comum/textos.ts'

export function CartaoRelato({ r }: { r: Relato }) {
  // A URL assinada muda a cada atualização: trocar o src reiniciaria o vídeo
  const [video, setVideo] = useState(r.video_url)
  if (!video && r.video_url) setVideo(r.video_url)
  const s = r.resumo
  return (
    <article className="bloco" id={`relato-${r.id}`}>
      <div className="lin entre">
        <strong>{r.voluntario_nome}</strong>
        <span className="sec">
          {data(r.criado_em)}
          {r.sincronizado_em.slice(0, 16) !== r.criado_em.slice(0, 16) && ` · enviado ${data(r.sincronizado_em)}`}
        </span>
      </div>
      {video && (
        <video
          src={video}
          controls
          preload="metadata"
          style={{ maxHeight: 280 }}
          onError={() => {
            // Vencida depois de 15 min: usa a mais nova
            if (r.video_url && r.video_url !== video) setVideo(r.video_url)
          }}
        />
      )}
      {r.texto && <p className="quebra">{r.texto}</p>}
      {r.status === 'pendente' ? (
        <p className="ia">A IA está lendo o vídeo…</p>
      ) : (
        <>
          {s && (
            <div className="ia">
              <strong>{r.origem_resumo === 'ia' ? 'A IA sugere' : 'Sugestão por palavras-chave'}</strong>
              {(s.situacao || s.urgencia_mencionada || s.necessidades.length > 0) && (
                <p className="lin">
                  {s.situacao && <span className="selo azul">{SITUACAO[s.situacao]}</span>}
                  {s.urgencia_mencionada && <span className="selo laranja">Urgência mencionada</span>}
                  {s.necessidades.map((n) => (
                    <span key={n} className="selo">
                      {NECESSIDADE[n] ?? n}
                    </span>
                  ))}
                </p>
              )}
              <p className="quebra">{s.resumo}</p>
              {!!s.pessoas_no_local && <p className="sec">Pessoas no local: {s.pessoas_no_local}</p>}
              <p className="sec">Confira no vídeo. Quem decide é a Defesa Civil.</p>
            </div>
          )}
          {r.transcricao && (
            <details>
              <summary>
                Transcrição da fala
                {r.origem_transcricao === 'whisper' ? ' (Whisper)' : ''}
              </summary>
              <p className="quebra">{r.transcricao}</p>
            </details>
          )}
          {r.origem_transcricao === 'falhou' && (
            <p className="sec">Não deu para ler o vídeo: assista.</p>
          )}
        </>
      )}
    </article>
  )
}
