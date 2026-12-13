import { useState } from 'react'
import type { Relato } from '../../api/tipos.ts'
import { COR_RESULTADO, data, RESULTADO } from '../../comum/textos.ts'

export function CartaoRelato({ r }: { r: Relato }) {
  // A URL assinada muda a cada atualização: trocar o src reiniciaria o vídeo
  const [video, setVideo] = useState(r.video_url)
  if (!video && r.video_url) setVideo(r.video_url)
  return (
    <article className="bloco" id={`relato-${r.id}`}>
      <div className="lin entre">
        <span className="lin" style={{ gap: 8 }}>
          <strong>{r.voluntario_nome}</strong>
          {r.resultado && (
            <span className={`selo ${COR_RESULTADO[r.resultado]}`}>{RESULTADO[r.resultado]}</span>
          )}
        </span>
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
      {!video && !r.texto && <p className="sec">Relato sem vídeo nem texto.</p>}
    </article>
  )
}
