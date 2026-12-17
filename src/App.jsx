import { useCallback, useEffect, useRef, useState } from 'react'
import Mascot from './Mascot.jsx'
import Transport from './Transport.jsx'
import Ekonomi from './ekonomi.jsx'
import { startMusic, stopMusic } from './music.js'
import { D } from './data.js'
import MapView from './MapView.jsx'
import { UMKM, FASILITAS, umkmTitik, linkMaps } from './umkm.js'
import { CREDITS } from './credits.js'
import { useAuth } from './hooks/useAuth.js'
import { supabase } from './lib/supabase.js'

const S = D.stops
const MAIN = S.filter((s) => s.kind !== 'O').length
const STATS = [['4,6 km', 'jarak'], ['16', 'titik'], ['±66 menit', 'jalan kaki'], ['±3,8 jam', 'total']]
const TABS = [['peta', '🗺 Peta'], ['tour', '🚶 Tur'], ['paspor', '🎫 Paspor'], ['eco', '🌿 Lingkungan'], ['lokal', '🛍️ Ekonomi'], ['transport', '🚌 Transportasi'], ['sejarah', '📜 Sejarah'], ['drone', '🚁 Dari Udara'], ['credit', '✦ Credit']]
const HASH_VIEWS = ['transport', 'sejarah', 'drone', 'paspor', 'eco', 'lokal', 'credit']
const GREEN = [['🥤', 'Membawa botol minum isi ulang'], ['🚯', 'Membuang sampah pada tempat yang tersedia'], ['♻️', 'Memilah sampah organik dan anorganik jika fasilitas tersedia'], ['🚶', 'Berjalan kaki atau menggunakan becak motor'], ['🛍️', 'Menggunakan layanan usaha masyarakat setempat']]
const DEFAULT_SAY = 'Pilih nomor pada peta untuk membuka informasi setiap titik. Penanda berwarna kuning menunjukkan tujuan berikutnya.'
const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d } catch { return d } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* diblokir */ } },
}
const setHash = (h) => { if (location.hash.slice(1) !== h) history.replaceState(null, '', '#' + h) }
const hideBroken = (e) => { e.currentTarget.style.display = 'none' }
const USU_LOGO = 'https://www.usu.ac.id/images/compressed/logos/logo-usu.svg?q=75&w=512'
function UsuLogo() {
  const [gagal, setGagal] = useState(false)
  if (gagal) return 'USU'
  return <img className="usu-logo-img" src={USU_LOGO} alt="Logo Universitas Sumatera Utara" onError={() => setGagal(true)} />
}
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

function Feedback({ s, sent, onSent, toast, user, onRequireLogin }) {
  const [rate, setRate] = useState('')
  const [text, setText] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  if (sent) return <div className="fb"><span className="ok">✅ Terima kasih. Masukan untuk titik ini telah tersimpan.</span></div>

  const send = async () => {
    const t = text.trim()
    if (!rate && !t) {
      setMsg('Pilih penilaian atau tulis masukan terlebih dahulu.')
      return
    }
    if (!user?.id) {
      setMsg('Masuk terlebih dahulu untuk mengirim dan menyimpan masukan.')
      onRequireLogin()
      return
    }
    if (!supabase) {
      setMsg('Supabase belum dikonfigurasi. Periksa file .env.local.')
      return
    }

    setBusy(true)
    setMsg('Menyimpan masukan...')
    try {
      const { error } = await supabase.from('tour_feedback').insert({
        user_id: user.id,
        stop_id: String(s.id),
        stop_name: `${s.no}. ${s.name}`,
        rating: rate || null,
        message: t || null,
      })

      if (error?.code === '23505') {
        onSent(s.id)
        toast('Masukan untuk titik ini sudah pernah dikirim dari akun ini.')
        return
      }
      if (error) throw error

      onSent(s.id)
      setText('')
      setRate('')
      toast('💬 Masukan berhasil disimpan.')
    } catch (sendError) {
      setMsg(sendError.message || 'Masukan gagal disimpan. Silakan coba kembali.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fb">
      <b>💬 Masukan untuk titik ini</b>
      <small>Masukan disimpan bersama profil pengunjung dan dapat dikirim satu kali untuk setiap titik.</small>
      {!user && <button className="fb-login-link" type="button" onClick={onRequireLogin}>Masuk dengan nama dan email untuk mengirim masukan</button>}
      <div className="rate">
        {[['😍', 'Sangat suka'], ['🙂', 'Suka'], ['😐', 'Biasa'], ['🙁', 'Kurang']].map(([e, v]) => (
          <button key={v} type="button" aria-label={v} aria-pressed={rate === v} className={rate === v ? 'on' : ''} onClick={() => setRate(v)}>{e}</button>
        ))}
      </div>
      <textarea maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder="Tuliskan masukan atau informasi tambahan mengenai titik ini..." />
      <div className="row"><button className="bt p" type="button" disabled={busy} onClick={send}>{busy ? 'Menyimpan...' : 'Kirim masukan'}</button><span className="note" role="status">{msg}</span></div>
    </div>
  )
}
const TRANSPORT = [
  ['Bus umum', 'Berangkat dari Terminal Pinang Baris, Medan. Cari bus jurusan Pangkalan Brandan atau Pangkalan Susu yang melewati Tanjung Pura. Sampaikan kepada pengemudi bahwa tujuan turun adalah Masjid Azizi atau pusat Tanjung Pura.'],
  ['Travel', 'Pesan travel rute Medan–Tanjung Pura. Agen lokal yang tercatat antara lain CV. Fariz Travel dan CV. Pelangi. Konfirmasi jadwal, titik jemput, dan tarif terlebih dahulu.'],
  ['Kendaraan pribadi', 'Ikuti jalur Medan–Binjai–Stabat–Tanjung Pura. Alternatifnya, gunakan Tol Binjai–Langsa, keluar di Gerbang Tol Tanjung Pura, lalu lanjutkan ke pusat kota.'],
  ['Sepeda motor', 'Ikuti rute jalan utama dari Medan menuju Tanjung Pura. Cocok untuk pengunjung yang ingin fleksibel menjelajahi kawasan.'],
  ['Becak motor', 'Digunakan di dalam Tanjung Pura untuk menjangkau titik yang berjauhan, termasuk SMPN 1 Tanjung Pura dan RS Umum Tanjung Pura.'],
]

function DaftarUmkm({ ids, onLihat }) {
  return ids.map((k) => (
    <p key={k} style={{ margin: '6px 0 0' }}>
      <button type="button" className="umkm-link" onClick={() => onLihat(k)}>📍 {UMKM[k].nama}</button>: {UMKM[k].produk} ({UMKM[k].alamat})
    </p>
  ))
}

export default function App() {
  const [view, setView] = useState('peta')
  const [cur, setCur] = useState(0)
  const [sheetIdx, setSheetIdx] = useState(null)
  const [filter, setFilter] = useState('all')
  const [visited, setVisited] = useState({})
  const [green, setGreen] = useState({})
  const [fbSent, setFbSent] = useState({})
  const { user, profile, loading: authLoading, busy: authBusy, error: authError, configured: supabaseConfigured, signIn, signOut, clearError } = useAuth()
  const akun = profile?.email || ''
useEffect(() => {
  setVisited(akun ? store.get(`tp-visited:${akun}`, {}) : {})
  setGreen(akun ? store.get(`tp-green:${akun}`, {}) : {})
}, [akun])
  const [loginName, setLoginName] = useState('')
  const [loginEmail, setLoginEmail] = useState('')
  const [loginSubmitting, setLoginSubmitting] = useState(false)
  const [wel, setWel] = useState(() => !location.hash && !store.get('tp-wel-v3', 0))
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

  const openLogin = useCallback(() => {
    clearError()
    setLoginName(profile?.full_name || '')
    setLoginEmail(profile?.email || '')
    setLoginOpen(true)
  }, [clearError, profile])

const submitLogin = async (event) => {
  event.preventDefault()
  setLoginSubmitting(true)

  try {
    const savedProfile = await signIn(loginName, loginEmail)

    show('peta')
    setHash('peta')
    setWel(false)
    store.set('tp-wel-v3', 1)

    toast(`Hai, ${savedProfile.full_name}! Selamat menjelajah.`)
  } catch {
    // Pesan kesalahan ditampilkan dari useAuth.
  } finally {
    setLoginSubmitting(false)
  }
}

const handleLogout = async () => {
  try {
    await signOut()
    setFbSent({})
    setLoginName('')
    setLoginEmail('')
  } catch {
    toast('Sesi belum dapat diakhiri. Coba kembali.')
  }
}

  useEffect(() => {
    if (!user?.id || !supabase) {
      setFbSent({})
      return undefined
    }

    let active = true
    supabase.from('tour_feedback').select('stop_id').eq('user_id', user.id)
      .then(({ data, error }) => {
        if (!active) return
        if (error) {
          console.error('Gagal memuat riwayat masukan:', error.message)
          setFbSent({})
          return
        }
        const sentMap = Object.fromEntries((data || []).map((row) => [row.stop_id, 1]))
        setFbSent(sentMap)
      })

    return () => { active = false }
  }, [user?.id])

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

  const [fokus, setFokus] = useState(null)
  const [pratinjau, setPratinjau] = useState(null)
  const lihatUmkm = (k) => {
    if (!UMKM[k].pos) { setPratinjau(k); return }
    closeSheet()
    show('peta')
    setHash('peta')
    setFokus({ k, t: Date.now() })
    setTimeout(() => document.getElementById('map')?.scrollIntoView({ behavior: 'smooth' }), 0)
  }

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
      toast(`🎫 Stempel titik ${s.no} telah diperoleh.`)
      if (n === MAIN) { confetti(cf.current); setTimeout(() => toast('🎉 Seluruh stempel telah terkumpul.'), 900) }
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
  // musik latar: browser baru mengizinkan suara setelah ada sentuhan/klik
  const [musik, setMusik] = useState(() => store.get('tp-musik', true))
  useEffect(() => {
    if (!musik) { stopMusic(); return }
    const mulai = () => { if (!document.hidden) startMusic() }
    const tampil = () => (document.hidden ? stopMusic() : mulai())
    if (navigator.userActivation?.hasBeenActive) mulai()
    window.addEventListener('click', mulai)
    document.addEventListener('visibilitychange', tampil)
    return () => { window.removeEventListener('click', mulai); document.removeEventListener('visibilitychange', tampil) }
  }, [musik])
  const gantiMusik = (e) => {
    e.stopPropagation()
    store.set('tp-musik', !musik); setMusik(!musik)
    if (!musik) startMusic(); else stopMusic()
  }

  // Kak Pura menyapa dengan nama pengunjung
  const nama = profile?.full_name?.trim().split(/\s+/)[0] || 'Sobat'
  const sapaan = `Halo, ${nama}! Selamat datang di Tanjung Pura.`

  // kunci scroll halaman selama laman depan tampil (loading, gerbang daftar, poster pembuka)
  const frontPage = authLoading || !profile || wel
  useEffect(() => {
    document.documentElement.classList.toggle('no-scroll', frontPage)
    return () => document.documentElement.classList.remove('no-scroll')
  }, [frontPage])
  useEffect(() => {
    if (frontPage) return
    const sapa = () => speak(`${sapaan} Saya Kak Pura, yang akan menemani perjalananmu.`, setTalk)
    if (!canSpeak) return
    if (navigator.userActivation?.hasBeenActive) { sapa(); return }
    window.addEventListener('click', sapa, { once: true, capture: true })
    return () => window.removeEventListener('click', sapa, { capture: true })
  }, [frontPage, sapaan])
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
  const closeWel = () => { setWel(false); store.set('tp-wel-v3', 1) }
  const share = async () => {
    const text = `Saya telah mengumpulkan ${count} dari ${MAIN} stempel di Tanjung Pura Heritage Eco-Trail.`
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
  const pasporSay = count === 0 ? 'Paspor belum memiliki stempel. Kunjungan dapat dimulai dari Masjid Azizi.' : count === MAIN ? 'Seluruh stempel telah terkumpul. Terima kasih telah mengunjungi Tanjung Pura.' : `Sebanyak ${count} stempel telah terkumpul. Tersisa ${MAIN - count} titik.`
  const med = [...s.vids.map((v) => <video key={v.src} src={v.src} poster={v.poster} controls muted playsInline loop preload="none" onError={hideBroken} />), ...s.imgs.map((u) => <img key={u} src={u} alt={s.cap || s.name} onError={hideBroken} />)]
  const cnt = s.imgs.length + s.vids.length

  // Halaman loading ketika memeriksa sesi
if (authLoading) {
  return (
    <main className="auth-gate auth-gate-loading">
      <div className="auth-loading-card">
        <span className="auth-gate-mark"><UsuLogo /></span>        <span className="auth-gate-kicker">
          TANJUNG PURA HERITAGE ECO-TRAIL
        </span>
        <h1>Menyiapkan perjalanan...</h1>
        <span className="auth-loader" />
      </div>
    </main>
  )
}

// Pengunjung wajib mendaftar sebelum menjelajah
if (!profile) {
  return (
    <main className="auth-gate">
      <div className="auth-gate-decoration auth-gate-decoration-one" />
      <div className="auth-gate-decoration auth-gate-decoration-two" />

      <div className="auth-gate-shell">

        <section className="auth-gate-story">
          <div className="auth-gate-brand">
            <span className="auth-gate-mark"><UsuLogo /></span>
            <span>UNIVERSITAS SUMATERA UTARA</span>
          </div>

          <p className="auth-gate-overline">
            SEJARAH · BUDAYA · LINGKUNGAN
          </p>

          <h1>
            Kenali 
            <br />
            <em>Tanjung Pura.</em>
          </h1>

          <p className="auth-gate-description">
            Mulai perjalanan untuk menelusuri warisan sejarah,
            ruang budaya, dan lingkungan di kawasan Tanjung Pura,
            Kabupaten Langkat.
          </p>

          <div className="auth-gate-facts">
            <span><b>16</b> titik warisan</span>
            <i>✳</i>
            <span><b>4,6 KM</b> jalur eksplorasi</span>
          </div>

          <p className="auth-gate-affiliation">
            FAKULTAS TEKNIK · UNIVERSITAS SUMATERA UTARA
          </p>
        </section>

        <section className="auth-register-card">
          <span className="auth-register-kicker">
            LANGKAH PERTAMA
          </span>

          <h2>Daftar untuk mulai menjelajah</h2>

          <p>
            Kenalkan dirimu terlebih dahulu. Setelah mendaftar,
            kamu dapat membuka peta, mengikuti tur, dan
            mengirim masukan di setiap titik.
          </p>

          <form onSubmit={submitLogin}>
            <label htmlFor="visitor-name">Nama lengkap</label>

            <input
              id="visitor-name"
              type="text"
              autoComplete="name"
              maxLength={100}
              required
              value={loginName}
              onChange={(event) => {
                setLoginName(event.target.value)
                if (authError) clearError()
              }}
              placeholder="Masukkan nama lengkap"
            />

            <label htmlFor="visitor-email">Alamat email</label>

            <input
              id="visitor-email"
              type="email"
              autoComplete="email"
              maxLength={254}
              required
              value={loginEmail}
              onChange={(event) => {
                setLoginEmail(event.target.value)
                if (authError) clearError()
              }}
              placeholder="nama@email.com"
            />

            {authError && (
              <p className="auth-error" role="alert">
                {authError}
              </p>
            )}

            {!supabaseConfigured && (
              <div className="auth-setup-note">
                Supabase belum dikonfigurasi. Salin .env.example
                menjadi .env.local, isi Project URL dan Publishable
                Key, lalu jalankan ulang website.
              </div>
            )}

            <button
              className="auth-submit auth-register-submit"
              type="submit"
              disabled={
                loginSubmitting ||
                authBusy ||
                !supabaseConfigured
              }
            >
              {loginSubmitting || authBusy
                ? 'Menyiapkan akun...'
                : 'Daftar & Jelajahi'}

              <span>↗</span>
            </button>
          </form>
        </section>

      </div>

      <p className="auth-gate-footer">
        TANJUNG PURA · LANGKAT · SUMATERA UTARA
      </p>
    </main>
  )
}

  return (
    <>
      <header>
        <div className="wrap">
          <div className="hrow">
            <Mascot />
            <div>
              <p className="kick">Digital Heritage Map · MBKM IINCO 2026</p>
              <h1>Tanjung Pura Heritage Eco-Trail</h1>
              <p>Peta digital yang memuat informasi 16 titik kunjungan, kondisi lingkungan, dan aktivitas ekonomi lokal di Tanjung Pura.</p>
            </div>
          </div>
          <div className="stats">{STATS.map(([b, l]) => <div key={l}><b>{b}</b><span>{l}</span></div>)}</div>
          <div className="prog"><i style={{ width: (count / MAIN) * 100 + '%' }} /></div>
          <div className="progt">{count === MAIN ? '🎉 Seluruh titik telah dikunjungi.' : `🎫 ${count} dari ${MAIN} stempel terkumpul`}</div>
         <div className="account-bar account-bar-user">

  <div className="account-user-identity">
    <span className="account-avatar">
      {profile.full_name.trim().charAt(0).toUpperCase()}
    </span>

    <div className="account-copy">
      <strong>Hai, {profile.full_name}!</strong>
    </div>
  </div>

  <button
    type="button"
    className="account-logout"
    disabled={authBusy}
    onClick={handleLogout}
  >
    <span>Keluar</span>
    <b>↗</b>
  </button>

</div>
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
          <Bubble text={`${sapaan} ${mapSay}`} run={mapRun} skip={mapRun === 0} talkExt={talk} />
          {nx >= 0 && <button className="cta" onClick={() => openDetail(nx)}>▶ Lanjut ke titik {S[nx].no}: {S[nx].name}</button>}
          <div className="chips">
            <button className={filter === 'all' ? 'on' : ''} onClick={() => { setFilter('all'); closeSheet() }}>Semua</button>
            <button className={filter === 'h' ? 'on' : ''} onClick={() => { setFilter('h'); closeSheet() }}>🕌 Pusaka</button>
          </div>
          <div className="map" id="map">
            <MapView stops={S} visited={visited} nx={nx} sheetIdx={sheetIdx} filter={filter} fokus={fokus}
              onSelect={openSheet} onClose={closeSheet}
              onEco={() => { show('eco'); setHash('eco') }} />
          </div>
          <div className="legend">
            <span><i style={{ background: 'var(--m)' }} />Pusaka</span>
            <span><i className="l" style={{ background: 'var(--o)' }} />Rute utama</span>
            <span><i style={{ background: 'var(--ok)' }} />Eco-Node (rencana)</span>
          </div>
          <input className="srch" type="search" placeholder="Cari lokasi, misalnya masjid atau klenteng" aria-label="Cari titik" value={q} onChange={(e) => setQ(e.target.value)} />
          {found.length === 0 && <p className="note">Tidak ditemukan titik yang sesuai.</p>}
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
            <div className="dhd"><div className={'bigic ' + s.kind.toLowerCase()}>{s.icon}</div><div><h2>{s.no}. {s.name}</h2><span className="tag h">{s.tag || 'Pusaka'}</span></div></div>
            <Bubble text={`${nama}, kita sekarang di titik ${s.no}. ${s.say}`} run={rpt} talkExt={talk}>
              <div className="ctl">
                {canSpeak && <button className="pill" onClick={() => speak(`${nama}, kita sekarang di titik ${s.no}. ${s.say}`, setTalk, () => toast('Suara tidak tersedia di perangkat ini'))}>🔊 Dengarkan</button>}
                <button className="pill" onClick={() => { stopSpeak(); setTalk(false); setRpt((r) => r + 1) }}>↻ Ulangi</button>
              </div>
            </Bubble>
            {cnt > 0 && <><div className={'gal' + (cnt === 1 ? ' one' : '')}>{med}</div>{s.cap && <p className="cap">{s.cap}{cnt > 1 ? ' · geser untuk foto/video lain ›' : ''}</p>}</>}
            {s.archive?.src && (
              <section className="archive-card" aria-label={'Foto tempo dulu ' + s.name}>
                <div className="archive-head">
                  <span className="archive-symbol" aria-hidden="true">▤</span>
                  <div><h3>Foto tempo dulu</h3><p>Dokumentasi arsip historis untuk lokasi ini.</p></div>
                </div>
                <figure className="archive-figure">
                  <img src={s.archive.src} alt={s.archive.caption || ('Foto arsip ' + s.name)} loading="lazy" onError={hideBroken} />
                  {s.archive.caption && <figcaption>{s.archive.caption}</figcaption>}
                  {s.archive.source && <p className="archive-source">Sumber: {s.archive.source}</p>}
                </figure>
              </section>
            )}
            <details className="more" open={!(s.body.length > 1 || s.status)}>
              <summary>Informasi selengkapnya</summary>
              {s.body.map((p, k) => <p key={k}>{p}</p>)}
              {s.status && <div className="info"><b>Status</b>{s.status}</div>}
              {s.sekitar && <div className="info"><b>Di sekitar</b>{s.sekitar}</div>}
            </details>
            <div className="meta"><span>⏱ Durasi kunjungan ±{s.stay} menit</span><span>🚶 Ke titik {cur + 2 > MAIN ? 1 : cur + 2}: {s.dist} m · {s.walk} menit</span></div>
            <div className="btns">
              <a className="bt s" href={s.maps} target="_blank" rel="noopener noreferrer">📍 Buka Google Maps{s.approx ? ' (koordinat perkiraan)' : ''}</a>
              <button className="bt s" onClick={() => { show('peta'); setHash('peta'); openSheet(cur); setTimeout(() => document.getElementById('map')?.scrollIntoView({ behavior: 'smooth' }), 0) }}>🗺 Lihat di peta</button>
              <button className="bt s" onClick={() => mark(cur, !visited[s.id])}>{visited[s.id] ? '✅ Sudah dikunjungi' : '☑️ Tandai dikunjungi'}</button>
            </div>
            {s.env && <div className="envc eco"><span className="ic">{s.env[0]}</span><div><b>Temuan lingkungan: {s.env[1]}</b>{s.env[2]}</div></div>}
            {s.eco_node && <div className="envc node"><span className="ic">♻️</span><div><b>Rencana Heritage Eco-Node</b>Rencana fasilitas meliputi tempat pemilahan sampah, penunjuk arah, kode QR informasi, dan media edukasi lingkungan.</div></div>}
            {(s.local || umkmTitik(s.id).length > 0) && <div className="envc loc"><span className="ic">🛍️</span><div><b>Mampir di sini</b>{s.local}<DaftarUmkm ids={umkmTitik(s.id)} onLihat={lihatUmkm} /></div></div>}
            {s.tip && <div className="envc tip"><span className="ic">🌱</span><div><b>Panduan kunjungan</b>{s.tip}</div></div>}
<Feedback
  s={s}
  sent={!!fbSent[s.id]}
  user={user}
  toast={toast}
  onRequireLogin={() =>
    toast('Silakan daftar terlebih dahulu untuk mengirim masukan.')
  }
  onSent={(id) =>
    setFbSent((current) => ({ ...current, [id]: 1 }))
  }/>
          </div>
        </section>

        {/* PASPOR */}
        <section className={'view' + (view === 'paspor' ? ' on' : '')} id="v-paspor">
          <Bubble text={`${nama}, ini paspormu. ${pasporSay}`} skip />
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
          <button className="bt p" style={{ marginTop: 12 }} onClick={share}>📤 Bagikan progres</button>{' '}
          <button className="bt p" style={{ marginTop: 12 }} onClick={async () => {
            try {
              const { unduhPaspor } = await import('./pasporPdf.js')
              unduhPaspor({ nama: profile.full_name.trim(), stops: S.filter((p) => p.kind !== 'O'), visited, total: MAIN, hijau: gCount, totalHijau: GREEN.length })
              toast('📄 Paspor PDF diunduh')
            } catch { toast('PDF gagal dibuat. Periksa koneksi lalu coba lagi.') }
          }}>⬇️ Unduh PDF</button>
          <p className="note" style={{ marginTop: 12 }}>Stempel tercatat setelah tombol “Berikutnya” atau “Tandai dikunjungi” dipilih. Pilih stempel untuk membuka informasi lokasi terkait.</p>
        </section>

        {/* ECO */}
        <section className={'view' + (view === 'eco' ? ' on' : '')} id="v-eco">
          <div className="ecohero"><h3>🌿 Eco di Heritage Eco-Trail</h3><p>Hasil pengamatan lingkungan di sejumlah titik rute dan rencana pengembangan Heritage Eco-Node.</p></div>
          <h3>Kondisi lingkungan di rute</h3>
          <div className="cards">
            {S.filter((p) => p.env).map((p) => (
              <div className="card2" key={p.id}><h4>{p.env[0]} {p.no}. {p.name}</h4><p><b>{p.env[1]}.</b> {p.env[2]}</p><button className="bt s" onClick={() => go(p.id)}>Lihat lokasi ›</button></div>
            ))}
          </div>
          <h3>Heritage Eco-Node (rencana)</h3>
          <div className="card2"><h4>♻️ Titik eco di sekitar Masjid Azizi</h4><p>Rancangan awal mencakup penunjuk arah, kode QR informasi, fasilitas pemilahan sampah, dan media informasi lingkungan. Penentuan lokasi akhir menunggu hasil kajian dan koordinasi dengan warga.</p><button className="bt s" onClick={() => go('titik-1')}>Lihat titik 1 ›</button></div>
          <h3>Tantangan Jejak Hijau 🌱</h3>
          <p className="note" style={{ marginTop: 0 }}>Pilih aktivitas yang dilakukan selama tur untuk memperoleh stempel hijau pada paspor.</p>
          <div>{GREEN.map((g, i) => <div key={i} className={'chk2' + (green[i] ? ' on' : '')} onClick={() => toggleGreen(i)}><span className="bx">{green[i] ? '✅' : g[0]}</span>{g[1]}</div>)}</div>
        </section>

        {/* LOKAL */}
        <section className={'view' + (view === 'lokal' ? ' on' : '')} id="v-lokal">
          <div className="ecohero" style={{ background: 'linear-gradient(135deg,#E2702A,#a14d17)' }}><h3>🛍️ Ekonomi Lokal</h3><p>Informasi aktivitas perdagangan, usaha masyarakat, kuliner, dan transportasi di sekitar rute.</p></div>
          <div className="cards">
            <div className="card2"><Ekonomi jenis="Pedagang sore" /><h4>🧺 Pedagang sore di Masjid Azizi</h4><p>Pedagang kecil berjualan makanan ringan dan minuman di sekitar halaman masjid, terutama sore hari.</p><button className="bt s" onClick={() => go('titik-1')}>Titik terdekat: 1 ›</button></div>
            <div className="card2"><Ekonomi jenis="Koridor ruko lama" /><h4>🏪 Koridor ruko lama</h4><p>Toko dan usaha keluarga di deretan ruko lama Pecinan.</p><button className="bt s" onClick={() => go('RUKO')}>Lihat titiknya ›</button></div>
            <div className="card2"><Ekonomi jenis="Kuliner khas" /><h4>🍬 Kuliner khas</h4><p><b>Dodol pulut</b> (ketan, santan, gula merah, dibungkus daun pinang kering; sentra di Desa Paya Perupuk, Pematang Tengah, dan Serapuh Asli), <b>bubur pedas Melayu</b> (tradisi berbuka puasa), dan <b>soto udang</b>.</p></div>
            <div className="card2"><Ekonomi jenis="Becak motor" /><h4>🛺 Becak motor</h4><p>Becak motor merupakan salah satu moda transportasi yang dapat digunakan untuk menjangkau titik yang berjauhan, termasuk SMPN 1 Tanjung Pura dan RS Umum Tanjung Pura.</p></div>
            <div className="card2"><Ekonomi jenis="Pasar Tradisional" /><h4>🏬 Pasar Tradisional Tanjung Pura</h4><p>Salah satu lokasi kegiatan perdagangan harian masyarakat di Tanjung Pura.</p></div>
          </div>
          <h3>UMKM di sekitar fasilitas umum</h3>
          {Object.entries(FASILITAS).map(([n, f]) => <details key={n}><summary>{n}. {f.nama}</summary><DaftarUmkm ids={f.umkm} onLihat={lihatUmkm} /></details>)}
        </section>

        {/* TRANSPORTASI */}
        <section className={'view' + (view === 'transport' ? ' on' : '')} id="v-transport">
          <h3>🚌 Menuju Tanjung Pura</h3>
          <div className="cards">
            {TRANSPORT.map(([j, p]) => <div className="card2" key={j}><Transport jenis={j} /><h4>{j}</h4><p>{p}</p></div>)}
          </div>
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


        {/* CREDIT */}
        <section className={'view credit-view' + (view === 'credit' ? ' on' : '')} id="v-credit">
          <div className="credit-intro">
            <span className="credit-kicker">TIM PELAKSANA</span>
            <h2>Credit</h2>
            <p>Informasi tim penyusun, dosen pembimbing lapangan, dan mitra kegiatan Tanjung Pura Heritage Eco-Trail.</p>
          </div>

          <section className="credit-section">
            <h3>Ketua Tim</h3>
            <article className="credit-person credit-lead">
              <span className="credit-number">01</span>
              <div><h4>{CREDITS.chair.name}</h4><p>NIM: {CREDITS.chair.nim}</p><p>Program Studi: {CREDITS.chair.studyProgram}</p></div>
              <span className="credit-role">Ketua</span>
            </article>
          </section>

          <section className="credit-section">
            <h3>Anggota Tim</h3>
            <div className="credit-grid">
              {CREDITS.members.map((member) => (
                <article className="credit-person" key={member.number}>
                  <span className="credit-number">{String(member.number + 1).padStart(2, '0')}</span>
                  <div><h4>{member.name}</h4><p>NIM: {member.nim}</p><p>Program Studi: {member.studyProgram}</p></div>
                </article>
              ))}
            </div>
          </section>

          <section className="credit-section">
            <h3>Dosen Pembimbing Lapangan</h3>
            <article className="credit-person credit-single">
              <span className="credit-mark">✦</span>
              <div><h4>{CREDITS.supervisor.name}</h4><p>{CREDITS.supervisor.role}</p></div>
            </article>
          </section>

          <section className="credit-section">
            <h3>Mitra Kegiatan</h3>
            <article className="credit-person credit-single">
              <span className="credit-mark">⌂</span>
              <div><h4>{CREDITS.partner.name}</h4><p>{CREDITS.partner.description}</p></div>
            </article>
          </section>
          <div className="credit-developed">
            <span>Developed by</span>
            <strong>{CREDITS.developer?.name || 'Nama Pengembang'}</strong>
          </div>
        </section>

        {/* DRONE */}
        <section className={'view' + (view === 'drone' ? ' on' : '')} id="v-drone">
          <h3 style={{ marginTop: 4 }}>Tanjung Pura dari udara</h3>
          {(D.drone.points || []).map((pt) => (
            <div className="dpoint" key={pt.id} id={'drone-' + pt.id}>
              <div className="dpoint-head">
                <h4>{pt.name}</h4>
                {pt.link && <a href={'#' + pt.link}>Lihat titik</a>}
              </div>
              <div className="dgal">
                {pt.media.map((m) => (
                  <figure key={m.src}>
                    {m.type === 'video'
                      ? <video src={m.src} controls muted playsInline preload="none" poster={m.poster || ''} onError={hideBroken} />
                      : <img src={m.src} alt={m.cap || pt.name} loading="lazy" onError={hideBroken} />}
                    {m.cap && <figcaption>{m.cap}</figcaption>}
                  </figure>
                ))}
              </div>
            </div>
          ))}
          {D.drone.note && <p className="note">{D.drone.note}</p>}
        </section>

        <footer>
          Tanjung Pura Heritage Eco-Trail · Tim 5 MBKM IINCO · Fakultas Teknik, Universitas Sumatera Utara · 2026.<br />
        </footer>
      </main>

      {pratinjau && (
        <div className="umkm-modal" role="dialog" aria-label={UMKM[pratinjau].nama} onClick={() => setPratinjau(null)}>
          <div onClick={(e) => e.stopPropagation()}>
            <button type="button" className="umkm-tutup" onClick={() => setPratinjau(null)}>× Tutup</button>
            <b>{UMKM[pratinjau].nama}</b>
            <iframe title={'Lokasi ' + UMKM[pratinjau].nama} loading="lazy"
              src={'https://maps.google.com/maps?z=17&output=embed&q=' + encodeURIComponent(UMKM[pratinjau].nama + ', ' + UMKM[pratinjau].alamat + ', Tanjung Pura, Langkat')} />
          </div>
        </div>
      )}

      <div className={'sheet' + (sh ? ' on' : '')}>
        <div className="in">
          <button className="x" aria-label="Tutup" onClick={closeSheet}>×</button>
          {sh && <div>{sh.imgs[0] ? <img className="th" src={sh.imgs[0]} alt="" onError={hideBroken} /> : <div className="th">{sh.icon}</div>}</div>}
          {sh && (
            <div>
              <h4>{sh.icon + ' ' + sh.no + '. ' + sh.name}</h4>
              <p>{sh.say}</p>
              {sh.env && <div className="envc eco"><span className="ic">{sh.env[0]}</span><div><b>Kondisi lingkungan: {sh.env[1]}</b>{sh.env[2]}</div></div>}
              {(sh.local || umkmTitik(sh.id).length > 0) && <div className="envc loc"><span className="ic">🛍️</span><div><b>Mampir di sini</b>{sh.local}<DaftarUmkm ids={umkmTitik(sh.id)} onLihat={lihatUmkm} /></div></div>}
              <div className="btns">
                <button className="bt p" onClick={() => openDetail(sheetIdx)}>Buka informasi ›</button>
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

      <div className={'wel' + (wel ? ' on' : '')} aria-hidden={!wel}>
        <div className="wel-poster">
          <div className="wel-topline">
            <div className="wel-brand">
              <span className="wel-brand-mark">USU</span>
              <span>UNIVERSITAS SUMATERA UTARA</span>
            </div>
            <span className="wel-edition">MBKM · IINCO 2026</span>
          </div>

          <div className="wel-layout">
            <div className="wel-copy">
              <p className="wel-overline"><i /> MENELUSURI JEJAK SEJARAH</p>
              <h2 className="wel-title" aria-label="Tanjung Pura">
                <span className="wel-title-main">TANJUNG</span>
                <span className="wel-title-script">Pura<span className="wel-title-dot">.</span></span>
              </h2>
              <div className="wel-ribbon"><span>HERITAGE</span><i>✳</i><span>ECO-TRAIL</span></div>
              <p className="wel-description">Jelajahi warisan sejarah, ruang budaya, dan jejak lingkungan di kawasan Tanjung Pura, Kabupaten Langkat.</p>
              <button className="wel-enter" onClick={() => { closeWel(); show('peta'); setHash('peta') }}>
                <span>Mulai penjelajahan</span><b aria-hidden="true">↗</b>
              </button>
              <p className="wel-affiliation">FAKULTAS TEKNIK · UNIVERSITAS SUMATERA UTARA</p>
            </div>

            <div className="wel-art" aria-label="Lambang Universitas Sumatera Utara">
              <span className="wel-art-ring wel-art-ring-one" />
              <span className="wel-art-ring wel-art-ring-two" />
              <span className="wel-art-star wel-art-star-one" aria-hidden="true">✳</span>
              <span className="wel-art-star wel-art-star-two" aria-hidden="true">✦</span>
              <span className="wel-art-dash wel-art-dash-one" aria-hidden="true" />
              <span className="wel-art-dash wel-art-dash-two" aria-hidden="true" />
              <div className="wel-emblem-wrap">
                <span className="wel-emblem-fallback" aria-hidden="true">USU</span>
                <img className="wel-emblem" src="https://www.usu.ac.id/images/compressed/logos/logo-usu.svg?q=75&amp;w=512" alt="Lambang resmi Universitas Sumatera Utara" onError={hideBroken} />
              </div>
              <span className="wel-art-caption">UNIVERSITAS SUMATERA UTARA</span>
              <span className="wel-art-location">LANGKAT · SUMATERA UTARA</span>
            </div>
          </div>

          <div className="wel-bottomline">
            <span><b>16</b> TITIK WARISAN</span>
            <span className="wel-bottom-sep">✳</span>
            <span><b>4,6 KM</b> JALUR EKSPLORASI</span>
            <span className="wel-bottom-sep">✳</span>
            <span>SEJARAH · BUDAYA · LINGKUNGAN</span>
          </div>
          <span className="wel-side-note" aria-hidden="true">TANJUNG PURA — LANGKAT</span>
        </div>
      </div>

      {!frontPage && <button type="button" className="musik-btn" onClick={gantiMusik} aria-pressed={musik} aria-label={musik ? 'Matikan musik' : 'Nyalakan musik'}>{musik ? '🔊' : '🔇'} Musik</button>}

      <div className={'toast' + (toastT ? ' on' : '')} role="status" aria-live="polite">{toastT}</div>
      <canvas id="cf" ref={cf} />
    </>
  )
}