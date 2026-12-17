// Musik latar. Jika public/media/musik.mp3 ada, berkas itu yang diputar.
// Jika tidak ada, dipakai petikan pentatonik buatan Web Audio.
let audio, ctx, gain, timer, step = 0, active = false
const NOTES = [392, 440, 523.25, 587.33, 659.25, 587.33, 523.25, 440, 392, 0, 329.63, 392, 440, 523.25, 440, 0]

function pluck(f, len, vol) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime
  o.type = 'triangle'; o.frequency.value = f
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + len)
  o.connect(g).connect(gain); o.start(t); o.stop(t + len)
}

function synth() {
  if (!active || timer) return
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return
  if (!ctx) { ctx = new AC(); gain = ctx.createGain(); gain.gain.value = 0.12; gain.connect(ctx.destination) }
  ctx.resume()
  timer = setInterval(() => {
    const f = NOTES[step % NOTES.length]
    if (f) pluck(f, 1.2, 0.5)
    if (step % 8 === 0) pluck(step % 16 ? 146.83 : 196, 3, 0.45)
    step++
  }, 420)
}

export function startMusic() {
  if (active) return
  active = true
  if (!audio) {
    audio = new Audio(import.meta.env.BASE_URL + 'media/musik.mp3')
    audio.loop = true
    audio.volume = 0.25
  }
  audio.play().catch(() => synth())
}

export function stopMusic() {
  active = false
  audio?.pause()
  clearInterval(timer); timer = null
  ctx?.suspend()
}
