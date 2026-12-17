const Wheel = ({ x, r = 11 }) => <><circle cx={x} cy="76" r={r} fill="#1F1F1F" /><circle cx={x} cy="76" r={r / 2.4} fill="#cfd5df" /></>
const line = { stroke: '#8B1C1C', strokeWidth: 5, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' }

const ART = {
  'Bus umum': <>
    <rect x="12" y="18" width="136" height="56" rx="10" fill="#2E6DA4" />
    {[20, 44, 68, 92].map((x) => <rect key={x} x={x} y="26" width="20" height="20" rx="3" fill="#dcecf7" />)}
    <rect x="118" y="26" width="24" height="44" rx="3" fill="#dcecf7" />
    <rect x="12" y="54" width="102" height="6" fill="#F0B23A" />
    <Wheel x="40" /><Wheel x="118" />
  </>,
  'Travel': <>
    <path d="M14 74V36q0-10 10-10h82q10 0 18 10l20 22q4 4 4 10v6z" fill="#E2702A" />
    <path d="M24 34h26v20H24zM56 34h26v20H56zM88 34h18l17 20H88z" fill="#dcecf7" />
    <rect x="40" y="18" width="52" height="8" rx="3" fill="#5A5A5A" />
    <Wheel x="40" /><Wheel x="118" />
  </>,
  'Kendaraan pribadi': <>
    <path d="M12 74V60q0-8 12-10l18-3 18-20q3-3 8-3h34q6 0 10 5l15 20 14 3q7 2 7 10v13z" fill="#8B1C1C" />
    <path d="M52 47l15-17h15v17zM88 30h14l12 17H88z" fill="#dcecf7" />
    <Wheel x="44" /><Wheel x="118" />
  </>,
  'Sepeda motor': <>
    <path d="M38 76L60 56h34l24 20M106 34l12 42" {...line} />
    <path d="M52 52q4-10 20-8l12 4 18-6 4 16-14 12H70z" fill="#2F6B4F" />
    <path d="M48 46h30" {...line} stroke="#1F1F1F" strokeWidth="8" />
    <path d="M106 34l-10-4" {...line} />
    <Wheel x="38" r="14" /><Wheel x="118" r="14" />
  </>,
  'Becak motor': <>
    <path d="M14 34q34-26 70 0z" fill="#F0B23A" />
    <path d="M20 34v26M78 34v26" {...line} strokeWidth="3" />
    <path d="M16 52h16v10h38l14-16v28H16z" fill="#8B1C1C" />
    <path d="M84 68h22l12-24h12M112 56l20 20" {...line} />
    <path d="M94 62q12-10 26 0l-4 8H98z" fill="#2E6DA4" />
    <Wheel x="46" r="13" /><Wheel x="94" /><Wheel x="134" />
  </>,
}

export default function Transport({ jenis }) {
  return <svg className="kendaraan" viewBox="0 0 160 92" role="img" aria-label={'Gambar ' + jenis}>{ART[jenis]}</svg>
}
