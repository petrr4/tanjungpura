import Transport from './Transport.jsx'

const line = { stroke: '#8B1C1C', strokeWidth: 4, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' }

const ART = {
  'Pedagang sore': <>
    <clipPath id="eko-kanopi"><path d="M22 38L34 14h92l12 24z" /></clipPath>
    <path d="M22 38L34 14h92l12 24z" fill="#E2702A" />
    <g clipPath="url(#eko-kanopi)">{[0, 2, 4].map((i) => <rect key={i} x={22 + i * 23.2} y="14" width="23.2" height="24" fill="#fff6e8" opacity=".85" />)}</g>
    <path d="M30 38v38M130 38v38" {...line} strokeWidth="3" />
    <rect x="26" y="58" width="108" height="8" rx="2" fill="#8B1C1C" />
    <path d="M34 66v10M126 66v10" {...line} strokeWidth="3" />
    <rect x="40" y="46" width="12" height="12" rx="2" fill="#2E6DA4" />
    <rect x="58" y="48" width="10" height="10" rx="2" fill="#F0B23A" />
    <ellipse cx="90" cy="55" rx="14" ry="4" fill="#F7EFE0" />
    <ellipse cx="90" cy="52" rx="10" ry="4" fill="#C0392B" />
    <rect x="108" y="44" width="12" height="14" rx="2" fill="#2F6B4F" />
    <path d="M10 78h140" stroke="#bfb7a6" strokeWidth="3" strokeLinecap="round" />
  </>,
  'Koridor ruko lama': <>
    <rect x="8" y="26" width="46" height="50" fill="#C0392B" />
    <rect x="56" y="18" width="46" height="58" fill="#F0B23A" />
    <rect x="104" y="26" width="48" height="50" fill="#2E6DA4" />
    {[8, 56, 104].map((x) => <rect key={x} x={x - 2} y={x === 56 ? 14 : 22} width="50" height="6" fill="#5A5A5A" />)}
    {[14, 62, 110].map((x) => <g key={x}>
      <rect x={x} y={x === 62 ? 26 : 34} width="14" height="14" rx="2" fill="#dcecf7" />
      <rect x={x + 20} y={x === 62 ? 26 : 34} width="14" height="14" rx="2" fill="#dcecf7" />
      <path d={`M${x + 8} 76V58q9-10 18 0v18z`} fill="#fff6e8" />
    </g>)}
    <path d="M6 78h148" stroke="#bfb7a6" strokeWidth="3" strokeLinecap="round" />
  </>,
  'Kuliner khas': <>
    <path d="M34 44h72q0 30-36 30t-36-30z" fill="#F7EFE0" stroke="#8B1C1C" strokeWidth="3" />
    <ellipse cx="70" cy="44" rx="36" ry="7" fill="#C0392B" />
    <circle cx="58" cy="43" r="3" fill="#F0B23A" /><circle cx="76" cy="45" r="3" fill="#2F6B4F" /><circle cx="86" cy="42" r="2.5" fill="#F0B23A" />
    <path d="M52 34q-5-8 0-14M70 32q-5-8 0-14M88 34q-5-8 0-14" {...line} stroke="#cfd5df" strokeWidth="3" />
    <path d="M44 78h52" {...line} strokeWidth="3" />
    <rect x="116" y="54" width="34" height="12" rx="6" fill="#2F6B4F" transform="rotate(-12 133 60)" />
    <rect x="116" y="68" width="34" height="12" rx="6" fill="#2F6B4F" transform="rotate(8 133 74)" />
    <path d="M120 58l26-4M120 72l26 4" stroke="#F7EFE0" strokeWidth="2" strokeLinecap="round" />
  </>,
  'Pasar Tradisional': <>
    <path d="M10 40q10-24 35-24h70q25 0 35 24z" fill="#2F6B4F" />
    <path d="M24 40v36M136 40v36" {...line} strokeWidth="3" />
    <rect x="18" y="58" width="124" height="8" rx="2" fill="#8B1C1C" />
    <path d="M26 58l6-14h22l6 14zM100 58l6-14h22l6 14z" fill="#F0B23A" />
    {[38, 46, 54].map((x) => <circle key={x} cx={x - 8} cy="52" r="4" fill="#C0392B" />)}
    {[110, 118, 126].map((x) => <circle key={x} cx={x} cy="52" r="4" fill="#E2702A" />)}
    <ellipse cx="80" cy="54" rx="14" ry="5" fill="#F7EFE0" />
    <path d="M70 52q10-8 20 0" stroke="#2F6B4F" strokeWidth="3" fill="none" strokeLinecap="round" />
    <path d="M6 78h148" stroke="#bfb7a6" strokeWidth="3" strokeLinecap="round" />
  </>,
}

export default function Ekonomi({ jenis }) {
  if (jenis === 'Becak motor') return <Transport jenis="Becak motor" />
  return <svg className="kendaraan" viewBox="0 0 160 92" role="img" aria-label={'Gambar ' + jenis}>{ART[jenis]}</svg>
}