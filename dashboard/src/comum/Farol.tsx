/**
 * Marca FarolPel: o "P" é um farol. A torre listrada é a haste do P e o facho de luz
 * forma a barriga da letra. Tudo em SVG inline (sem imagem externa), para sair pronto no SSR.
 * Cores do guia visual: tinta #19011a, azul #263db6, vivo #4f67ff, laranja #ff7f00, creme #ffebd8.
 */

/** Só o "P" farol. viewBox 0 0 80 140: a base da torre fica na linha de base do texto. */
export function GlifoP({ titulo }: { titulo?: string }) {
  return (
    <svg
      className="glifo-p"
      viewBox="0 0 80 140"
      role={titulo ? 'img' : undefined}
      aria-label={titulo}
      aria-hidden={titulo ? undefined : true}
    >
      {/* facho = barriga do P */}
      <path className="p-facho" d="M50 30 H58 A26 26 0 0 1 58 82 H52" />
      {/* telhado e lanterna */}
      <path d="M22 22 L35 9 L48 22 Z" fill="#19011a" />
      <rect x="24" y="22" width="22" height="15" rx="2" fill="#19011a" />
      <rect className="p-luz" x="28" y="25" width="14" height="9" rx="1.5" />
      {/* torre = haste do P, com faixas */}
      <path d="M24 39 H46 L51 136 H19 Z" fill="#fff" />
      <path d="M22.9 62 H47.1 L47.8 76 H22.2 Z" fill="#ff7f00" />
      <path d="M21.2 96 H48.8 L49.5 110 H20.5 Z" fill="#ff7f00" />
      <path d="M24 39 H46 L51 136 H19 Z" fill="none" stroke="#19011a" strokeWidth="4" strokeLinejoin="round" />
    </svg>
  )
}

/** Nome com o "P" farol no lugar da letra. */
export function MarcaFarolPel() {
  return (
    <span className="marca-farolpel" aria-label="FarolPel">
      <span aria-hidden="true">Farol</span>
      <GlifoP />
      <span aria-hidden="true">el</span>
    </span>
  )
}

// Casas da cena: conectadas (sinal no celular) e fora do digital (o facho chega nelas)
const CASAS = [
  { x: 40, conectada: true },
  { x: 112, conectada: false },
  { x: 184, conectada: true },
  { x: 256, conectada: true },
  { x: 328, conectada: false },
]

/**
 * Cena do topo: noite em Pelotas, o farol varre o bairro. As casas conectadas recebem o
 * alerta no celular (ondas azuis); as de fora do digital ficam no escuro até o facho chegar.
 * Animação só em CSS (respeita prefers-reduced-motion).
 */
export function CenaFarol() {
  return (
    <svg className="cena-farol" viewBox="0 0 560 440" role="img" aria-label="Farol iluminando as casas de quem não recebe alerta pelo celular">
      <defs>
        <linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#19011a" />
          <stop offset="1" stopColor="#263db6" />
        </linearGradient>
        <linearGradient id="facho" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#ffd27a" stopOpacity=".95" />
          <stop offset="1" stopColor="#ff7f00" stopOpacity="0" />
        </linearGradient>
        <clipPath id="moldura">
          <rect width="560" height="440" rx="28" />
        </clipPath>
      </defs>
      <g clipPath="url(#moldura)">
        <rect width="560" height="440" fill="url(#ceu)" />
        {[
          [60, 50], [140, 90], [230, 40], [300, 110], [380, 60], [90, 140], [200, 150],
        ].map(([x, y], i) => (
          <circle key={i} className="estrela" cx={x} cy={y} r="2.2" style={{ animationDelay: `${i * 0.45}s` }} />
        ))}
        {/* facho girando a partir da lanterna */}
        <g className="facho-gira">
          <path d="M470 118 L-40 40 L-40 230 Z" fill="url(#facho)" />
        </g>
        {/* chão e lagoa */}
        <path d="M0 330 Q140 312 280 326 T560 318 V440 H0 Z" fill="#12355b" />
        <path className="onda" d="M0 392 Q35 382 70 392 T140 392 T210 392 T280 392 T350 392 T420 392 T490 392 T560 392" />
        {CASAS.map(({ x, conectada }, i) => (
          <g key={x} transform={`translate(${x} 266)`} className={conectada ? 'casa conectada' : 'casa excluida'} style={{ animationDelay: `${i * 0.2}s` }}>
            <path d="M0 30 L30 6 L60 30 V66 H0 Z" />
            <rect className="janela" x="22" y="38" width="16" height="16" rx="2" />
            {conectada ? (
              <g className="sinal" transform="translate(30 -6)">
                <path d="M-10 0 A14 14 0 0 1 10 0" />
                <path d="M-17 -7 A24 24 0 0 1 17 -7" />
              </g>
            ) : (
              <circle className="alvo" cx="30" cy="36" r="34" />
            )}
          </g>
        ))}
        {/* o farol */}
        <g transform="translate(436 84) scale(1.6)">
          <path d="M8 22 L21 9 L34 22 Z" fill="#ffebd8" />
          <rect x="10" y="22" width="22" height="15" rx="2" fill="#ffebd8" />
          <rect className="lanterna" x="14" y="25" width="14" height="9" rx="1.5" />
          <path d="M10 39 H32 L38 150 H4 Z" fill="#fff" />
          <path d="M8.8 62 H33.2 L34 78 H8 Z" fill="#ff7f00" />
          <path d="M7 98 H35 L35.9 114 H6.1 Z" fill="#ff7f00" />
        </g>
      </g>
    </svg>
  )
}

// 30 pessoas; as marcadas não usam celular (ilustrativo, não é proporção real)
const FORA = new Set([4, 11, 17, 26])

/** Pessoas conectadas recebem o alerta; as de fora do digital recebem a visita. */
export function PessoasConectadas() {
  return (
    <div className="pessoas" role="img" aria-label="Ilustração: a maioria das pessoas recebe o alerta no celular; algumas não usam celular e recebem a visita de um voluntário">
      {Array.from({ length: 30 }, (_, i) => {
        const fora = FORA.has(i)
        return (
          <span key={i} className={fora ? 'pessoa fora' : 'pessoa'} style={{ animationDelay: `${(i % 6) * 0.25}s` }}>
            <svg viewBox="0 0 48 52" aria-hidden="true">
              {fora && <circle className="halo" cx="24" cy="28" r="23" />}
              <circle className="cabeca" cx="24" cy="14" r="9.5" />
              <path className="corpo" d="M9 51 V43 C9 33 15.5 27 24 27 C32.5 27 39 33 39 43 V51 Z" />
              {fora ? null : <rect className="celular" x="33" y="31" width="9" height="15" rx="2" />}
            </svg>
          </span>
        )
      })}
    </div>
  )
}
