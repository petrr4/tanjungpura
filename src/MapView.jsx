import { UMKM, umkmTitik, linkMaps } from './umkm.js'
import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { GEO, ECO_GEO } from './geo.js'
import { ROUTE_GEO } from './routegeo.js'

export default function MapView({ stops, visited, nx, sheetIdx, filter, fokus, onSelect, onClose, onEco }) {
  const el = useRef(null)
  const map = useRef(null)
  const layer = useRef(null)
  const cb = useRef({})
  const tanda = useRef({})
  cb.current = { onSelect, onClose, onEco }

  useEffect(() => {
    const pts = stops.map((s) => GEO[s.id])
    const m = L.map(el.current, { scrollWheelZoom: false, zoomSnap: 0.5 })
    m.setView(L.latLngBounds(pts).getCenter(), 16)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m)
  L.polyline(ROUTE_GEO, { color: '#E2702A', weight: 5, className: 'rt', interactive: false }).addTo(m)
    layer.current = L.layerGroup().addTo(m)
    m.on('click', () => cb.current.onClose())
    map.current = m

    // tab Peta disembunyikan saat awal: sesuaikan ukuran dan bingkai begitu terlihat
    let fitted = false
    const bounds = L.latLngBounds(pts.concat([ECO_GEO]))
    const fit = () => {
      m.invalidateSize()
      if (!fitted && el.current && el.current.clientHeight > 0) {
        fitted = true
        m.fitBounds(bounds, { padding: [30, 30] })
      }
    }
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null
    if (ro) ro.observe(el.current)
    window.addEventListener('resize', fit)
    return () => {
      if (ro) ro.disconnect()
      window.removeEventListener('resize', fit)
      m.remove()
      map.current = null
      layer.current = null
    }
  }, [stops])

  useEffect(() => {
    const g = layer.current
    if (!g) return
    g.clearLayers()
    stops.forEach((s, i) => {
      const kind = s.kind.toLowerCase()
      const dim = filter !== 'all' && kind !== filter
      const cls = ['mk', kind, visited[s.id] && 'done', i === nx && 'next', i === sheetIdx && 'sel'].filter(Boolean).join(' ')
      L.marker(GEO[s.id], {
        title: s.no + '. ' + s.name,
        alt: s.name,
        interactive: !dim,
        opacity: dim ? 0.12 : 1,
        zIndexOffset: i === sheetIdx ? 1000 : 0,
        icon: L.divIcon({ className: 'pin-wrap', html: `<div class="${cls}"><span>${s.no}</span></div>${umkmTitik(s.id).length ? '<i style="position:absolute;top:-10px;right:-10px;font-style:normal">🛍️</i>' : ''}`, iconSize: [30, 30], iconAnchor: [15, 15] }),
      })
        .on('click', () => cb.current.onSelect(i))
        .addTo(g)
    })
    Object.entries(UMKM).filter(([, u]) => u.pos).forEach(([k, u]) => {
      tanda.current[k] = L.marker(u.pos, {
        title: u.nama,
        alt: u.nama,
        icon: L.divIcon({ className: 'pin-wrap', html: '<div class="mk eco">🛍️</div>', iconSize: [26, 26], iconAnchor: [13, 13] }),
      })
        .bindPopup(`<b>${u.nama}</b><br>${u.produk}<br><a href="${linkMaps(k)}" target="_blank" rel="noopener noreferrer">Buka di Maps</a>`)
        .addTo(g)
    })
    L.marker(ECO_GEO, {
      title: 'Rencana Heritage Eco-Node',
      alt: 'Rencana Heritage Eco-Node',
      icon: L.divIcon({ className: 'pin-wrap', html: '<div class="mk eco">♻️</div>', iconSize: [26, 26], iconAnchor: [13, 13] }),
    })
      .on('click', () => cb.current.onEco())
      .addTo(g)
  }, [stops, visited, nx, sheetIdx, filter])

  // dipanggil saat nama UMKM diklik: geser peta ke penandanya
  useEffect(() => {
    if (!fokus) return
    const id = setTimeout(() => {
      const mk = tanda.current[fokus.k]
      if (!map.current || !mk) return
      map.current.invalidateSize()
      map.current.setView(mk.getLatLng(), 18)
      mk.openPopup()
    }, 350)
    return () => clearTimeout(id)
  }, [fokus])

  useEffect(() => {
    if (sheetIdx == null || !map.current) return
    map.current.panTo(GEO[stops[sheetIdx].id])
  }, [sheetIdx, stops])

  return <div ref={el} className="leaf" role="region" aria-label="Peta rute Heritage Trail Tanjung Pura" />
}