import { useCallback, useEffect, useRef, useState } from 'react'
import Mascot from './Mascot.jsx'
import { D } from './data.js'
import MapView from './MapView.jsx'

const S = D.stops
const MAIN = S.filter((s) => s.kind !== 'O').length
const STATS = [['4,6 km', 'jarak'], ['15', 'titik'], ['±66 mnt', 'jalan kaki'], ['±3,3 jam', 'total']]
const TABS = [['peta', '🗺 Peta'], ['tour', '🚶 Tour'], ['paspor', '🎫 Paspor'], ['eco', '🌿 Eco'], ['lokal', '🛍️ Lokal'], ['sejarah', '📜 Sejarah'], ['drone', '🚁 Dari Udara']]
const HASH_VIEWS = ['sejarah', 'drone', 'paspor', 'eco', 'lokal']
const GREEN = [['🥤', 'Membawa botol minum sendiri'], ['🚯', 'Tidak membuang sampah sembarangan'], ['♻️', 'Memilah sampah organik dan anorganik'], ['🚶', 'Berjalan kaki atau naik becak selama tour'], ['🛍️', 'Belanja di usaha lokal']]
const DEFAULT_SAY = 'Ketuk nomor di peta untuk mengenal tiap titik. Titik berkedip kuning adalah tujuan berikutnya!'
const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d } catch { return d } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* diblokir */ } },
}
const setHash = (h) => { if (location.hash.slice(1) !== h) history.replaceState(null, '', '#' + h) }
const hideBroken = (e) => { e.currentTarget.style.display = 'none' }

function stopSpeak() { if (canSpeak) try { speechSynthesis.cancel() } catch { /* abaikan */ } }
function speak(text, setTalk, onFail) {
  if (!canSpeak) return
  try {
    speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'id-ID'
    const v = speechSynthesis.getVoices().find((x) => (x.lang || '').toLowerCase().startsWith('id'))
    if (v) u.voice = v
    u.rate = 1.02
    u.onstart = () => setTalk(true)
    u.onend = u.onerror = () => setTalk(false)
    speechSynthesis.speak(u)
  } catch { onFail && onFail() }
}

// teks mengetik per dua huruf, seperti situs asli
function useTyper(text, run, skip) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (skip) return
    setN(0)
    let i = 0
    const t = setInterval(() => {
      i += 2
      setN(i)
      if (i >= text.length) clearInterval(t)
    }, 28)
    return () => clearInterval(t)
  }, [text, run, skip])
  return skip ? [text, true] : [text.slice(0, n), n >= text.length]
}

function Bubble({ text, run = 0, skip = false, talkExt = false, children }) {
  const [shown, done] = useTyper(text, run, skip)
  return (
    <div className="guide" style={children ? { marginTop: 12 } : undefined}>
      <Mascot talk={!done || talkExt} />
      <div className="bub">
        <b>Kak Pura</b>
        <span className={'say' + (done ? ' done' : '')}>{shown}</span>
        {children}
      </div>
    </div>
  )
}

function confetti(canvas) {
  if (!canvas) return
  const x = canvas.getContext('2d')
  if (!x) return
  canvas.width = innerWidth
  canvas.height = innerHeight
  const cols = ['#8B1C1C', '#E2702A', '#F0B23A', '#2F6B4F', '#2E6DA4']
  const P = Array.from({ length: 140 }, () => ({ x: innerWidth / 2, y: innerHeight / 3, vx: (Math.random() - 0.5) * 12, vy: Math.random() * -12 - 2, s: Math.random() * 6 + 4, c: cols[(Math.random() * 5) | 0], r: Math.random() * 6 }))
  let t = 0
  ;(function f() {
    x.clearRect(0, 0, canvas.width, canvas.height)
    P.forEach((p) => { p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.r += 0.2; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore() })
    if (++t < 140) requestAnimationFrame(f); else x.clearRect(0, 0, canvas.width, canvas.height)
  })()
}

function Feedback({ s, sent, onSent, toast }) {
  const [rate, setRate] = useState('')
  const [text, setText] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  if (sent) return <div className="fb"><span className="ok">✅ Terima kasih, masukanmu untuk titik ini sudah terkirim.</span></div>
  const send = async () => {
    const t = text.trim()
    if (!rate && !t) { setMsg('Pilih emoji atau tulis masukan dulu ya.'); return }
    setBusy(true); setMsg('Mengirim...')
    const body = new URLSearchParams({ 'form-name': 'masukan', titik: s.no + '. ' + s.name, nilai: rate, komentar: t }).toString()
    try {
      const r = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body })
      if (!r.ok) throw new Error('gagal')
      onSent(s.id); toast('💬 Masukan terkirim')
    } catch { setBusy(false); setMsg('Gagal mengirim. Coba lagi saat ada sinyal.') }
  }
  return (
    <div className="fb">
      <b>💬 Masukan untuk titik ini</b>
      <small>Opsional, boleh dilewati. Bantu kami mengembangkan heritage trail.</small>
      <div className="rate">
        {[['😍', 'Sangat suka'], ['🙂', 'Suka'], ['😐', 'Biasa'], ['🙁', 'Kurang']].map(([e, v]) => (
          <button key={v} type="button" className={rate === v ? 'on' : ''} onClick={() => setRate(v)}>{e}</button>
        ))}
      </div>
      <textarea maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder="Tulis kesan, saran, atau cerita tentang titik ini..." />
      <div className="row"><button className="bt p" type="button" disabled={busy} onClick={send}>Kirim masukan</button><span className="note">{msg}</span></div>
    </div>
  )
}

export default function App() {
  const [view, setView] = useState('peta')
  const [cur, setCur] = useState(0)
  const [sheetIdx, setSheetIdx] = useState(null)
  const [filter, setFilter] = useState('all')
  const [visited, setVisited] = useState(() => store.get('tp-visited', {}))
  const [green, setGreen] = useState(() => store.get('tp-green', {}))
  const [fbSent, setFbSent] = useState(() => store.get('tp-fb', {}))
  const [wel, setWel] = useState(() => !location.hash && !store.get('tp-wel', 0))
  const [mapSay, setMapSay] = useState(DEFAULT_SAY)
  const [mapRun, setMapRun] = useState(0)
  const [rpt, setRpt] = useState(0)
  const [talk, setTalk] = useState(false)
  const [toastT, setToastT] = useState('')
  const [tlIn, setTlIn] = useState(0)
  const [q, setQ] = useState('')
  const cf = useRef(null)
  const toastTimer = useRef(null)
  const visitedRef = useRef(visited)
  visitedRef.current = visited

  const toast = useCallback((t) => {
    setToastT(t)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToastT(''), 1800)
  }, [])

  const nextIdx = () => { for (let i = 0; i < MAIN; i++) if (!visited[S[i].id]) return i; return -1 }
  const count = S.filter((s) => s.kind !== 'O' && visited[s.id]).length
  const nx = nextIdx()
  const gCount = Object.keys(green).length

  const closeSheet = () => setSheetIdx(null)
  const show = useCallback((v) => {
    setView(v)
    if (v !== 'peta') setSheetIdx(null)
    if (v !== 'tour') { stopSpeak(); setTalk(false) }
  }, [])

  const openSheet = (i) => {
    setSheetIdx(i)
    setMapSay(S[i].say.split('. ')[0] + '.')
    setMapRun((r) => r + 1)
  }

  const openDetail = useCallback((i, noHash) => {
    stopSpeak(); setTalk(false)
    setCur(i); setView('tour'); setSheetIdx(null); setRpt(0)
    if (!noHash) setHash(S[i].id)
    requestAnimationFrame(() => {
      const v = document.getElementById('v-tour'), nav = document.querySelector('nav.tabs')
      if (v && nav) window.scrollTo({ top: v.getBoundingClientRect().top + window.scrollY - nav.offsetHeight - 4, behavior: 'smooth' })
    })
  }, [])

  const mark = (i, val) => {
    const s = S[i]
    const before = Object.keys(visitedRef.current).length
    const v = { ...visitedRef.current }
    if (val) v[s.id] = 1; else delete v[s.id]
    store.set('tp-visited', v); setVisited(v)
    const n = Object.keys(v).length
    if (val && n > before) {
      toast(`🎫 Stempel ${s.no} didapat!`)
      if (n === MAIN) { confetti(cf.current); setTimeout(() => toast('🎉 Semua stempel terkumpul!'), 900) }
    }
  }

  const toggleGreen = (i) => {
    const g = { ...green }
    if (g[i]) delete g[i]; else g[i] = true
    store.set('tp-green', g); setGreen(g)
    const n = Object.keys(g).length
    if (g[i]) toast(n === GREEN.length ? '🌱 Stempel Jejak Hijau didapat!' : `🌱 ${n}/${GREEN.length} aksi hijau`)
    if (g[i] && n === GREEN.length) confetti(cf.current)
  }

  // routing lewat hash, sama seperti situs asli
  useEffect(() => {
    const route = () => {
      const h = location.hash.slice(1)
      const i = S.findIndex((s) => s.id === h)
      if (i >= 0) openDetail(i, true)
      else if (HASH_VIEWS.includes(h)) show(h)
      else show('peta')
    }
    route()
    window.addEventListener('hashchange', route)
    return () => window.removeEventListener('hashchange', route)
  }, [openDetail, show])

  // linimasa muncul bertahap saat tab Sejarah dibuka
  useEffect(() => {
    if (view !== 'sejarah') return
    const ts = D.tl.map((_, i) => setTimeout(() => setTlIn((c) => Math.max(c, i + 1)), 80 * i))
    return () => ts.forEach(clearTimeout)
  }, [view])

  useEffect(() => { if (canSpeak) try { speechSynthesis.getVoices() } catch { /* abaikan */ } }, [])

  const go = (id) => {
    if (id === 'RUKO') id = S.find((s) => s.name.startsWith('Pertokoan')).id
    const i = S.findIndex((s) => s.id === id)
    if (i >= 0) openDetail(i)
  }
  const clickTab = (v) => {
    if (v === 'tour') { const n = nextIdx(); openDetail(cur === 0 ? (n < 0 ? 0 : n) : cur) }
    else { show(v); setHash(v) }
  }
  const prev = () => openDetail(cur > 0 ? cur - 1 : MAIN - 1)
  const next = () => {
    if (!visited[S[cur].id]) mark(cur, true)
    if (cur === MAIN - 1) { show('paspor'); setHash('paspor'); return }
    openDetail(cur + 1)
  }
  const closeWel = () => { setWel(false); store.set('tp-wel', 1) }
  const share = async () => {
    const text = `Aku sudah mengumpulkan ${count} dari ${MAIN} stempel di Tanjung Pura Heritage Eco-Trail!`
    const url = location.origin + location.pathname
    try {
      if (navigator.share) await navigator.share({ title: 'Tanjung Pura Heritage Eco-Trail', text, url })
      else { await navigator.clipboard.writeText(text + ' ' + url); toast('📋 Teks disalin') }
    } catch { /* dibatalkan atau tidak didukung */ }
  }
  const qq = q.trim().toLowerCase()
  const found = S.map((p, i) => [p, i]).filter(([p]) => p.name.toLowerCase().includes(qq))

  const s = S[cur]
  const sh = sheetIdx != null ? S[sheetIdx] : null
  const pasporSay = count === 0 ? 'Paspormu masih kosong. Yuk mulai dari Masjid Azizi!' : count === MAIN ? 'Luar biasa! Semua stempel sudah terkumpul. Terima kasih sudah menjelajah Tanjung Pura!' : `Hebat! ${count} stempel sudah terkumpul. Tinggal ${MAIN - count} lagi.`
  const med = [...s.vids.map((v) => <video key={v.src} src={v.src} poster={v.poster} controls muted playsInline loop preload="none" onError={hideBroken} />), ...s.imgs.map((u) => <img key={u} src={u} alt={s.cap || s.name} onError={hideBroken} />)]
  const cnt = s.imgs.length + s.vids.length

  return (
    <>
      <header>
        <div className="wrap">
          <div className="hrow">
            <Mascot />
            <div>
              <p className="kick">Digital Heritage Map · MBKM IINCO 2026</p>
              <h1>Tanjung Pura Heritage Eco-Trail</h1>
              <p>Jelajahi pusaka, jaga lingkungan, dukung usaha lokal, bersama Kak Pura.</p>
            </div>
          </div>
          <div className="stats">{STATS.map(([b, l]) => <div key={l}><b>{b}</b><span>{l}</span></div>)}</div>
          <div className="prog"><i style={{ width: (count / MAIN) * 100 + '%' }} /></div>
          <div className="progt">{count === MAIN ? '🎉 Semua titik sudah kamu kunjungi!' : `🎫 ${count} dari ${MAIN} stempel terkumpul`}</div>
        </div>
      </header>

      <nav className="tabs">
        <div className="wrap">
          {TABS.map(([v, l]) => <button key={v} className={view === v ? 'on' : ''} aria-current={view === v ? 'page' : undefined} onClick={() => clickTab(v)}>{l}</button>)}
        </div>
      </nav>

      <main className="wrap">
        {/* PETA */}
        <section className={'view' + (view === 'peta' ? ' on' : '')} id="v-peta">
          <Bubble text={mapSay} run={mapRun} skip={mapRun === 0} />
          {nx >= 0 && <button className="cta" onClick={() => openDetail(nx)}>▶ Lanjut ke titik {S[nx].no}: {S[nx].name}</button>}
          <div className="chips">
            <button className={filter === 'all' ? 'on' : ''} onClick={() => { setFilter('all'); closeSheet() }}>Semua</button>
            <button className={filter === 'h' ? 'on' : ''} onClick={() => { setFilter('h'); closeSheet() }}>🕌 Pusaka</button>
          </div>
          <div className="map" id="map">
            <MapView stops={S} visited={visited} nx={nx} sheetIdx={sheetIdx} filter={filter}
              onSelect={openSheet} onClose={closeSheet}
              onEco={() => { show('eco'); setHash('eco') }} />
          </div>
          <div className="legend">
            <span><i style={{ background: 'var(--m)' }} />Pusaka</span>
            <span><i className="l" style={{ background: 'var(--o)' }} />Rute utama</span>
            <span><i style={{ background: 'var(--ok)' }} />Eco-Node (rencana)</span>
          </div>
          <input className="srch" type="search" placeholder="Cari titik, misalnya masjid atau klenteng" aria-label="Cari titik" value={q} onChange={(e) => setQ(e.target.value)} />
          {found.length === 0 && <p className="note">Tidak ada titik yang cocok.</p>}
          <ul className="list">
            {found.map(([p, i]) => (
              <li key={p.id}><button onClick={() => openSheet(i)}><span className={'num ' + p.kind.toLowerCase()}>{p.no}</span><span className="ic">{p.icon}</span>{p.name}<span className="chk">{visited[p.id] ? '✓' : ''}</span></button></li>
            ))}
          </ul>
        </section>

        {/* TOUR */}
        <section className={'view' + (view === 'tour' ? ' on' : '')} id="v-tour">
          <div key={s.id}>
            <div className="stepbar">Titik {cur + 1} dari {MAIN}<div className="tr"><i style={{ width: ((cur + 1) / MAIN) * 100 + '%' }} /></div></div>
            <div className="dhd"><div className={'bigic ' + s.kind.toLowerCase()}>{s.icon}</div><div><h2>{s.no}. {s.name}</h2><span className="tag h">Pusaka</span></div></div>
            <Bubble text={s.say} run={rpt} talkExt={talk}>
              <div className="ctl">
                {canSpeak && <button className="pill" onClick={() => speak(s.say, setTalk, () => toast('Suara tidak tersedia di perangkat ini'))}>🔊 Dengarkan</button>}
                <button className="pill" onClick={() => { stopSpeak(); setTalk(false); setRpt((r) => r + 1) }}>↻ Ulangi</button>
              </div>
            </Bubble>
            {cnt > 0 && <><div className={'gal' + (cnt === 1 ? ' one' : '')}>{med}</div>{s.cap && <p className="cap">{s.cap}{cnt > 1 ? ' · geser untuk foto/video lain ›' : ''}</p>}</>}
            <details className="more" open={!(s.body.length > 1 || s.status)}>
              <summary>Baca selengkapnya</summary>
              {s.body.map((p, k) => <p key={k}>{p}</p>)}
              {s.status && <div className="info"><b>Status</b>{s.status}</div>}
              {s.sekitar && <div className="info"><b>Di sekitar</b>{s.sekitar}</div>}
            </details>
            <div className="meta"><span>⏱ Singgah ±{s.stay} mnt</span><span>🚶 Ke titik {cur + 2 > MAIN ? 1 : cur + 2}: {s.dist} m · {s.walk} mnt</span></div>
            <div className="btns">
              <a className="bt s" href={s.maps} target="_blank" rel="noopener noreferrer">📍 Buka di Maps{s.approx ? ' (perkiraan)' : ''}</a>
              <button className="bt s" onClick={() => { show('peta'); setHash('peta'); openSheet(cur); setTimeout(() => document.getElementById('map')?.scrollIntoView({ behavior: 'smooth' }), 0) }}>🗺 Lihat di peta</button>
              <button className="bt s" onClick={() => mark(cur, !visited[s.id])}>{visited[s.id] ? '✅ Sudah dikunjungi' : '☑️ Tandai dikunjungi'}</button>
            </div>
            {s.env && <div className="envc eco"><span className="ic">{s.env[0]}</span><div><b>Kondisi lingkungan: {s.env[1]}</b>{s.env[2]}</div></div>}
            {s.eco_node && <div className="envc node"><span className="ic">♻️</span><div><b>Rencana Heritage Eco-Node</b>Kandidat lokasi titik eco: pemilahan sampah, penunjuk arah, dan pesan lingkungan.</div></div>}
            {s.local && <div className="envc loc"><span className="ic">🛍️</span><div><b>Mampir di sini</b>{s.local}</div></div>}
            <div className="envc tip"><span className="ic">🌱</span><div><b>Eco-tip Kak Pura</b>{s.tip}</div></div>
            <Feedback s={s} sent={!!fbSent[s.id]} toast={toast} onSent={(id) => { const f = { ...fbSent, [id]: 1 }; store.set('tp-fb', f); setFbSent(f) }} />
          </div>
        </section>

        {/* PASPOR */}
        <section className={'view' + (view === 'paspor' ? ' on' : '')} id="v-paspor">
          <Bubble text={pasporSay} skip />
          <div className="stamps">
            {S.filter((p) => p.kind !== 'O').map((p, i) => (
              <button key={p.id} className={'stamp ' + (visited[p.id] ? 'on ' : '') + p.kind.toLowerCase()} onClick={() => openDetail(i)}>
                <span className="e">{p.icon}</span><b>{p.no}. {p.name.split(' & ')[0].split(' (')[0]}</b>
              </button>
            ))}
            <button className={'stamp' + (gCount === GREEN.length ? ' on' : '')} style={gCount === GREEN.length ? { borderColor: 'var(--ok)', color: 'var(--ok)', background: '#e8f3ec' } : undefined} onClick={() => { show('eco'); setHash('eco') }}>
              <span className="e">🌱</span><b>Jejak Hijau {gCount}/{GREEN.length}</b>
            </button>
          </div>
          <button className="bt p" style={{ marginTop: 12 }} onClick={share}>📤 Bagikan progres</button>
          <p className="note" style={{ marginTop: 12 }}>Stempel terisi saat kamu menekan "Berikutnya" atau "Tandai" di setiap titik. Ketuk stempel untuk membuka titiknya.</p>
        </section>

        {/* ECO */}
        <section className={'view' + (view === 'eco' ? ' on' : '')} id="v-eco">
          <div className="ecohero"><h3>🌿 Eco di Heritage Eco-Trail</h3><p>Disusun bersama tim Teknik Lingkungan: kondisi lingkungan di sepanjang rute, rencana Heritage Eco-Node, dan aksi kecil yang bisa kamu lakukan.</p></div>
          <h3>Kondisi lingkungan di rute</h3>
          <div className="cards">
            {S.filter((p) => p.env).map((p) => (
              <div className="card2" key={p.id}><h4>{p.env[0]} {p.no}. {p.name}</h4><p><b>{p.env[1]}.</b> {p.env[2]}</p><button className="bt s" onClick={() => go(p.id)}>Lihat titik ›</button></div>
            ))}
          </div>
          <p className="note">Temuan awal dari survei 3 Okt 2026. Data titik lain sedang dikumpulkan tim Teknik Lingkungan (sampah, drainase, genangan).</p>
          <h3>Heritage Eco-Node (rencana)</h3>
          <div className="card2"><h4>♻️ Titik eco di sekitar Masjid Azizi</h4><p>Prototype ringan dan bisa dibongkar pasang: penunjuk arah, QR informasi, fasilitas pemilahan sampah sederhana, dan pesan lingkungan. Lokasi final ditetapkan setelah diagnosis dan diskusi bersama warga.</p><button className="bt s" onClick={() => go('titik-1')}>Lihat titik 1 ›</button></div>
          <h3>Tantangan Jejak Hijau 🌱</h3>
          <p className="note" style={{ marginTop: 0 }}>Centang aksi yang kamu lakukan selama tour untuk mendapat stempel hijau di paspor.</p>
          <div>{GREEN.map((g, i) => <div key={i} className={'chk2' + (green[i] ? ' on' : '')} onClick={() => toggleGreen(i)}><span className="bx">{green[i] ? '✅' : g[0]}</span>{g[1]}</div>)}</div>
        </section>

        {/* LOKAL */}
        <section className={'view' + (view === 'lokal' ? ' on' : '')} id="v-lokal">
          <div className="ecohero" style={{ background: 'linear-gradient(135deg,#E2702A,#a14d17)' }}><h3>🛍️ Ekonomi Lokal</h3><p>Disusun bersama tim Teknik Industri: mampir ke usaha warga di sepanjang rute supaya tour juga memberi manfaat ekonomi bagi masyarakat.</p></div>
          <div className="cards">
            <div className="card2"><h4>🧺 Pedagang sore di Masjid Azizi</h4><p>Pedagang kecil berjualan makanan ringan dan minuman di sekitar halaman masjid, terutama sore hari.</p><button className="bt s" onClick={() => go('titik-1')}>Titik terdekat: 1 ›</button></div>
            <div className="card2"><h4>🏪 Koridor ruko lama</h4><p>Toko dan usaha keluarga di deretan ruko lama Pecinan.</p><button className="bt s" onClick={() => go('RUKO')}>Lihat titiknya ›</button></div>
            <div className="card2"><h4>🍬 Kuliner khas</h4><p><b>Dodol pulut</b> (ketan, santan, gula merah, dibungkus daun pinang kering; sentra di Desa Paya Perupuk, Pematang Tengah, dan Serapuh Asli), <b>bubur pedas Melayu</b> (tradisi berbuka puasa), dan <b>soto udang</b>.</p></div>
            <div className="card2"><h4>🛺 Becak motor</h4><p>Alternatif untuk menjangkau titik yang berjauhan, misalnya bagian utara (SMPN 1 dan RS Umum). Tanyakan tarif ke pengemudi sebelum naik.</p></div>
            <div className="card2"><h4>🏬 Pasar Tradisional Tanjung Pura</h4><p>Titik keramaian dan pusat perdagangan harian warga.</p></div>
          </div>
          <p className="note">Daftar usaha mitra (pilot partners) sedang dipetakan tim Teknik Industri dan akan ditambahkan.</p>
        </section>

        {/* SEJARAH */}
        <section className={'view' + (view === 'sejarah' ? ' on' : '')} id="v-sejarah">
          <h3 style={{ marginTop: 4 }}>Linimasa Tanjung Pura</h3>
          <div className="tl">
            {D.tl.map((e, i) => (
              <div key={i} className={'ev' + (i < tlIn ? ' in' : '')}><div className="y">{e.y}</div><p>{e.t}</p>{e.link && <a href={'#' + e.link}>Lihat titik terkait ›</a>}</div>
            ))}
          </div>
          <h3>Nilai tak benda</h3>
          <div className="pills">{['🌿 Tepung Tawar', '🗣 Pantun', '💃 Zapin', '🎶 Gambus', "📖 Tradisi pendidikan Jam'iyah Mahmudiyah"].map((x) => <span key={x}>{x}</span>)}</div>
          <h3>Kuliner khas</h3>
          <div className="pills">{['🍬 Dodol pulut', '🥣 Bubur pedas Melayu', '🦐 Soto udang'].map((x) => <span key={x}>{x}</span>)}</div>
        </section>

        {/* DRONE */}
        <section className={'view' + (view === 'drone' ? ' on' : '')} id="v-drone">
          <h3 style={{ marginTop: 4 }}>Tanjung Pura dari udara</h3>
          <div className="dgal">
            {(D.drone.videos || []).map((v) => (
              <figure key={v.src}><video src={v.src} controls muted playsInline preload="none" poster={v.poster || ''} onError={hideBroken} /><figcaption>{v.cap}{v.link && <> · <a href={'#' + v.link}>lihat titik</a></>}</figcaption></figure>
            ))}
            {(D.drone.photos || []).map((p) => (
              <figure key={p.src}><img src={p.src} alt={p.cap || 'Foto drone'} loading="lazy" onError={hideBroken} /><figcaption>{p.cap}{p.link && <> · <a href={'#' + p.link}>lihat titik</a></>}</figcaption></figure>
            ))}
          </div>
          <p className="note">{D.drone.note}</p>
        </section>

        <footer>
          Disusun oleh Tim MBKM IINCO Tanjung Pura Smart Heritage Eco-Trail: Arsitektur (heritage), Teknik Lingkungan (eco), Teknik Industri (ekonomi lokal), Fakultas Teknik USU, 2026.<br />
          Sumber: survei lapangan berkoordinat GPS dan dokumentasi drone 3 Okt 2026; Oetomo (2003); Nasution &amp; Widya (2014); SIGARDA Sumatera Utara; Kajian Grand Design Kawasan Bersejarah Tanjung Pura (2021). Foto arsip: KITLV. Jarak diukur di atas jaringan jalan basemap kelompok, asumsi jalan kaki 4 km/jam. Draf awal; informasi sejarah sedang diverifikasi dan dilengkapi.
        </footer>
      </main>

      <div className={'sheet' + (sh ? ' on' : '')}>
        <div className="in">
          <button className="x" aria-label="Tutup" onClick={closeSheet}>×</button>
          {sh && <div>{sh.imgs[0] ? <img className="th" src={sh.imgs[0]} alt="" onError={hideBroken} /> : <div className="th">{sh.icon}</div>}</div>}
          {sh && (
            <div>
              <h4>{sh.icon + ' ' + sh.no + '. ' + sh.name}</h4>
              <p>{sh.say}</p>
              <div className="btns">
                <button className="bt p" onClick={() => openDetail(sheetIdx)}>Buka cerita ›</button>
                <a className="bt s" href={sh.maps} target="_blank" rel="noopener noreferrer">📍 Maps</a>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className={'navbar' + (view === 'tour' ? ' on' : '')}>
        <div className="wrap">
          <button className="pv" onClick={prev}>‹ Kembali</button>
          <button className="nx" onClick={next}>{cur === MAIN - 1 ? 'Selesai 🎉' : 'Berikutnya ›'}</button>
        </div>
      </div>

      <div className={'wel' + (wel ? ' on' : '')}>
        <div className="card">
          <Mascot />
          <h2>Halo, aku Kak Pura! 👋</h2>
          <p>Aku akan menemanimu menyusuri 15 titik pusaka Tanjung Pura, sambil menjaga lingkungan dan mendukung usaha warga. Kumpulkan semua stempel di paspormu, ya!</p>
          <div className="hint"><span><i>👆</i>Ketuk titik</span><span><i>🔊</i>Dengarkan cerita</span><span><i>🌱</i>Aksi hijau</span><span><i>🎫</i>Kumpulkan stempel</span></div>
          <button className="bt p" onClick={() => { closeWel(); const n = nextIdx(); openDetail(n < 0 ? 0 : n) }}>🚶 Mulai Tour</button>
          <button className="bt s" onClick={() => { closeWel(); show('peta'); setHash('peta') }}>🗺 Lihat Peta</button>
        </div>
      </div>

      <div className={'toast' + (toastT ? ' on' : '')} role="status" aria-live="polite">{toastT}</div>
      <canvas id="cf" ref={cf} />
    </>
  )
}
