// Manga sound effects that pop out of whatever you hit.
const WORDS = {
  bocchi: ['ギャーン', 'ジャーン', 'ギュイーン'],
  ryo: ['ベン', 'ボン', 'ベベン'],
  kita: ['✦', '✧', 'キターン', '✦'],
  kick: ['ドン', 'ドッ'],
  snare: ['タン', 'パン'],
  hat: ['チッ', 'ツッ'],
  openhat: ['シャー'],
  crash: ['シャーン', 'ジャーン'],
  ride: ['チーン'],
  tom1: ['トン'],
  tom2: ['トン'],
  floor: ['ドゥン'],
}

let last = 0

export function popSfx(layer, { el, x, y, screen, velocity = 0.8, kind, color }) {
  if (!layer || (!el && !screen)) return
  const now = performance.now()
  if (now - last < (kind === 'kita' ? 25 : 70)) return
  last = now
  const words = WORDS[kind] ?? ['!']
  const word = words[Math.floor(Math.random() * words.length)]
  let p = screen
  if (!p) {
    const pt = el.createSVGPoint()
    pt.x = x
    pt.y = y
    p = pt.matrixTransform(el.getScreenCTM())
  }
  const box = layer.getBoundingClientRect()
  const span = document.createElement('span')
  span.className = `sfx sfx-${kind}`
  span.textContent = word
  const tilt = (Math.random() - 0.5) * 30
  const dx = (Math.random() - 0.5) * 120
  const dy = -40 - Math.random() * 80 - velocity * 40
  span.style.cssText = `left:${p.x - box.left}px;top:${p.y - box.top}px;--c:${color};--tilt:${tilt}deg;--dx:${dx}px;--dy:${dy}px;--s:${0.7 + velocity * 0.7}`
  layer.appendChild(span)
  span.addEventListener('animationend', () => span.remove())
}
