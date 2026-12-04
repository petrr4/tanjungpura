// Maskot Kak Pura (SVG sama dengan situs asli)
export default function Mascot({ talk = false }) {
  return (
    <svg className={'masc' + (talk ? ' talk' : '')} viewBox="0 0 120 150" aria-hidden="true">
      <g className="bob">
        <path d="M30 150 L34 104 Q60 92 86 104 L90 150 Z" fill="#1F3A5F" />
        <path d="M52 100 L60 116 L68 100 Z" fill="#F0B23A" />
        <path d="M40 118 Q60 124 80 118 L82 126 Q60 132 38 126 Z" fill="#F0B23A" />
        <g className="arm">
          <path d="M84 106 Q100 96 104 78" stroke="#1F3A5F" strokeWidth="11" strokeLinecap="round" fill="none" />
          <circle cx="104" cy="74" r="7" fill="#E7B08A" />
        </g>
        <path d="M36 106 Q24 118 28 134" stroke="#1F3A5F" strokeWidth="11" strokeLinecap="round" fill="none" />
        <circle cx="60" cy="66" r="30" fill="#E7B08A" />
        <path d="M29 52 Q60 18 91 52 L86 58 Q60 44 34 58 Z" fill="#1F3A5F" />
        <path d="M60 22 L78 44 L60 40 L44 46 Z" fill="#F0B23A" />
        <path d="M33 56 Q60 46 87 56" stroke="#F0B23A" strokeWidth="3" fill="none" />
        <g className="eyes">
          <ellipse cx="49" cy="68" rx="3.6" ry="4.4" fill="#2a1a12" />
          <ellipse cx="71" cy="68" rx="3.6" ry="4.4" fill="#2a1a12" />
        </g>
        <circle cx="42" cy="78" r="4" fill="#E2702A" opacity=".35" />
        <circle cx="78" cy="78" r="4" fill="#E2702A" opacity=".35" />
        <path className="mouth" d="M51 80 Q60 88 69 80" stroke="#7a2a1a" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  )
}
