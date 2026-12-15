// Mengunduh gambar/video yang belum ada di public/media dari web asli.
import { readFile, writeFile, mkdir, access } from 'node:fs/promises'

const WEB = process.env.MEDIA_URL || 'https://tanjungpura-heritage-eco-trail-app.netlify.app/'
const data = await readFile(new URL('../src/data.js', import.meta.url), 'utf8')
const files = [...new Set(data.match(/media\/[\w.-]+\.(jpe?g|png|webp|mp4)/g))]
const gagal = []

for (const f of files) {
  const tujuan = new URL('../public/' + f, import.meta.url)
  try { await access(tujuan); continue } catch { /* belum ada, unduh */ }
  try {
    const res = await fetch(WEB + f, { signal: AbortSignal.timeout(60000) })
    const tipe = res.headers.get('content-type') || ''
    // Netlify bisa membalas halaman HTML untuk file yang tidak ada
    if (!res.ok || !/^(image|video)\//.test(tipe)) throw new Error(`${res.status} ${tipe}`)
    const isi = Buffer.from(await res.arrayBuffer())
    await mkdir(new URL('./', tujuan), { recursive: true })
    await writeFile(tujuan, isi)
    console.log('diunduh:', f)
  } catch (e) {
    gagal.push(`${f} (${e.message})`)
  }
}
if (gagal.length) console.warn('Gagal diunduh:\n  ' + gagal.join('\n  '))