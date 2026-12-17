import { jsPDF } from 'jspdf'

// Paspor digambar di canvas (agar ikon emoji ikut tampil), lalu dimasukkan ke PDF A4.
export function unduhPaspor({ nama, stops, visited, total, hijau, totalHijau }) {
  const c = document.createElement('canvas')
  c.width = 1240; c.height = 1754
  const x = c.getContext('2d')
  const teks = (t, px, py, size, color = '#1F1F1F', weight = 400, max) => {
    x.font = `${weight} ${size}px system-ui, sans-serif`
    x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'
    x.fillText(t, px, py, max)
  }
  x.fillStyle = '#FBF7EC'; x.fillRect(0, 0, 1240, 1754)
  x.fillStyle = '#8B1C1C'; x.fillRect(0, 0, 1240, 250)
  teks('PASPOR HERITAGE ECO-TRAIL', 620, 100, 52, '#fff', 800)
  teks('Tanjung Pura, Langkat, Sumatera Utara', 620, 175, 32, '#F0B23A')
  teks(nama, 620, 325, 56, '#8B1C1C', 800, 1100)
  const n = stops.filter((s) => visited[s.id]).length
  teks(`${n} dari ${total} stempel · Jejak Hijau ${hijau}/${totalHijau}`, 620, 395, 30, '#5A5A5A')

  stops.forEach((s, i) => {
    const px = 215 + (i % 4) * 270, py = 560 + Math.floor(i / 4) * 280
    const on = !!visited[s.id]
    x.beginPath(); x.arc(px, py, 112, 0, Math.PI * 2)
    x.setLineDash(on ? [] : [14, 10])
    x.lineWidth = on ? 8 : 4
    x.strokeStyle = on ? '#8B1C1C' : '#b9bfca'
    x.stroke()
    x.globalAlpha = on ? 1 : 0.35
    teks(s.icon, px, py - 30, 64)
    teks(`Titik ${s.no}`, px, py + 35, 26, '#8B1C1C', 800)
    x.globalAlpha = 1
    teks(s.name.split(' & ')[0].split(' (')[0], px, py + 135, 24, '#1F1F1F', 600, 250)
  })
  const tgl = new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })
  teks(`Dicetak ${tgl}`, 620, 1710, 24, '#5A5A5A')

  const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
  pdf.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 297)
  pdf.save(`paspor-${nama.replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}.pdf`)
}
