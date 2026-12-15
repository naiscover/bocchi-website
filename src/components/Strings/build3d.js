// Builds a playable instrument as three.js meshes from a model in models.js.
// World axes: x along the strings (model x), y up off the table, z = model y
// (bass side toward the viewer). Units are inches.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { boardHalf, fretX, saddleX, stringY } from './models'

// String thickness in inches, exaggerated so they read on screen.
const GAUGE = { 6: [0.05, 0.044, 0.038, 0.03, 0.024, 0.02], 4: [0.075, 0.066, 0.056, 0.047] }

export function heights(m) {
  const boardTop = m.thick + 0.36
  const string = (x) => boardTop + 0.05 + 0.11 * Math.min(1, Math.max(0, x / m.scale))
  return { boardTop, string }
}

/** Grow (d > 0) or shrink a closed outline along its normals. */
export function offset(pts, d) {
  const n = pts.length
  let area = 0
  for (let i = 0; i < n; i++) {
    const [x1, y1] = pts[i]
    const [x2, y2] = pts[(i + 1) % n]
    area += x1 * y2 - x2 * y1
  }
  const s = area > 0 ? 1 : -1
  return pts.map((p, i) => {
    const a = pts[(i - 1 + n) % n]
    const b = pts[(i + 1) % n]
    const tx = b[0] - a[0]
    const ty = b[1] - a[1]
    const l = Math.hypot(tx, ty) || 1
    return [p[0] + (s * ty * d) / l, p[1] - (s * tx * d) / l]
  })
}

const shapeOf = (pts) => {
  const sh = new THREE.Shape()
  pts.forEach(([x, y], i) => (i ? sh.lineTo(x, -y) : sh.moveTo(x, -y)))
  sh.closePath()
  return sh
}

/** A flat outline extruded upward from y0 to y0 + h, edges rounded by `bevel`. */
function slabGeo(pts, h, bevel = 0, y0 = 0, holes = []) {
  const sh = shapeOf(pts)
  holes.forEach((hp) => sh.holes.push(new THREE.Path(hp.map(([x, y]) => new THREE.Vector2(x, -y)))))
  const b = Math.min(bevel, h / 2 - 0.001)
  const g = new THREE.ExtrudeGeometry(sh, {
    depth: Math.max(0.001, h - 2 * Math.max(b, 0)),
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b,
    bevelOffset: -b,
    bevelSegments: 5,
    curveSegments: 6,
  })
  g.rotateX(-Math.PI / 2)
  g.translate(0, y0 + Math.max(b, 0), 0)
  return g
}

function mesh(geo, mat, shadows = true) {
  const me = new THREE.Mesh(geo, mat)
  me.castShadow = shadows
  me.receiveShadow = true
  return me
}

const slab = (pts, h, bevel, mat, y0, holes) => mesh(slabGeo(pts, h, bevel, y0, holes), mat)

function rrect(cx, cy, w, d, r) {
  // w along x, d along model y, corners rounded
  const pts = []
  const corners = [
    [w / 2 - r, d / 2 - r, 0],
    [-w / 2 + r, d / 2 - r, 90],
    [-w / 2 + r, -d / 2 + r, 180],
    [w / 2 - r, -d / 2 + r, 270],
  ]
  for (const [x, y, a0] of corners)
    for (let k = 0; k <= 4; k++) {
      const a = ((a0 + k * 22.5) * Math.PI) / 180
      pts.push([cx + x + Math.cos(a) * r, cy + y + Math.sin(a) * r])
    }
  return pts
}

const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z)
const cyl = (r, h, x, y, z, seg = 16) => new THREE.CylinderGeometry(r, r, h, seg).translate(x, y + h / 2, z)

/** A rod between two points (string ends, tuner shafts). */
function rod(a, b, r, mat, seg = 6) {
  const d = new THREE.Vector3().subVectors(b, a)
  const me = mesh(new THREE.CylinderGeometry(r, r, d.length(), seg, 1, true), mat)
  me.position.copy(a).addScaledVector(d, 0.5)
  me.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())
  return me
}

function flameTexture(m) {
  const xs = m.outline.map((p) => p[0])
  const ys = m.outline.map((p) => -p[1])
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 512
  const g = c.getContext('2d')
  const burst = g.createRadialGradient(560, 256, 40, 540, 256, 560)
  burst.addColorStop(0, '#c77a3c')
  burst.addColorStop(0.55, '#8d4520')
  burst.addColorStop(1, '#2a1007')
  g.fillStyle = burst
  g.fillRect(0, 0, 1024, 512)
  // flame figure: wavy bands running across the grain
  for (let k = 0; k < 120; k++) {
    const x = k * 8.6 + Math.sin(k * 1.7) * 3
    g.beginPath()
    g.moveTo(x, 0)
    for (let y = 0; y <= 512; y += 16) g.lineTo(x + Math.sin(y / 38 + k * 0.6) * 9 + Math.sin(y / 11) * 2, y)
    g.lineWidth = 2 + (k % 4)
    g.strokeStyle = k % 2 ? 'rgba(255,214,150,.13)' : 'rgba(40,12,2,.18)'
    g.stroke()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.repeat.set(1 / (x1 - x0), 1 / (y1 - y0))
  t.offset.set(-x0 / (x1 - x0), -y0 / (y1 - y0))
  t.anisotropy = 4
  return t
}

function materials(m) {
  const std = (o) => new THREE.MeshStandardMaterial(o)
  const phys = (o) => new THREE.MeshPhysicalMaterial(o)
  const metal = (color, roughness = 0.1) => std({ color, metalness: 1, roughness })
  // poured lacquer: a mirror-smooth clearcoat over the colour coat
  const lacquer = (color, o = {}) => phys({ color, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.015, ...o })
  const f = m.finish
  const finish = lacquer(f.flame ? '#ffffff' : f.color, { roughness: f.roughness ?? 0.18, metalness: f.metalness ?? 0 })
  if (f.flame) finish.map = flameTexture(m)
  return {
    finish,
    side: f.flame ? lacquer('#3b1a0b') : finish,
    hw: metal(m.hardware, m.hardware === '#d9b45e' ? 0.14 : 0.08),
    chrome: metal('#e4e6e8', 0.06),
    fret: metal('#dedbd3', 0.12),
    black: phys({ color: '#141414', roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.2 }),
    gloss: lacquer('#0e0e0e'),
    pearl: phys({ color: '#f4efe4', roughness: 0.12, iridescence: 1, iridescenceIOR: 1.45, clearcoat: 1, clearcoatRoughness: 0.03 }),
    cream: lacquer(m.binding ?? '#ece2c4', { roughness: 0.25 }),
    bone: phys({ color: '#eee6d0', roughness: 0.3, clearcoat: 0.6 }),
    board: phys({ color: m.board.color, roughness: 0.55, sheen: 0.4, sheenRoughness: 0.5, sheenColor: '#6b4a36' }),
    neck: lacquer(m.neck, { metalness: f.metalness && m.neck === f.color ? f.metalness : 0, roughness: 0.22 }),
    face: lacquer(m.head.face),
    wound: metal('#cfc4ad', 0.16),
    plain: metal('#ececea', 0.06),
    guard: m.guard ? lacquer(m.guard.color, { roughness: 0.2, clearcoatRoughness: 0.03 }) : null,
    guardEdge: m.guard ? phys({ color: m.guard.edge, roughness: 0.3, clearcoat: 0.6 }) : null,
    knob: m.knobs.color === '#151515' ? lacquer('#141414', { roughness: 0.15 }) : metal(m.knobs.color, 0.1),
  }
}

// --- parts -------------------------------------------------------------------

function body(m, M, g) {
  const H = m.thick
  g.add(slab(m.outline, H, m.round, [M.finish, M.side], 0))
  if (m.binding) g.add(slab(offset(m.outline, 0.012), 0.13, 0, M.cream, H - 0.125, [offset(m.outline, -0.14)]))
  if (m.guard) {
    g.add(slab(offset(m.guard.outline, 0.05), 0.05, 0, M.guardEdge, H + 0.002))
    g.add(slab(m.guard.outline, 0.05, 0.015, M.guard, H + 0.045))
  }
}

function neck(m, M, g, h) {
  const { boardTop } = h
  const end = m.fbEnd
  const h0 = boardHalf(m, 0)
  const h1 = boardHalf(m, end)
  g.add(slab([[-0.02, -h0], [end, -h1], [end, h1], [-0.02, h0]], 0.26, 0.02, M.board, boardTop - 0.26))
  if (m.board.binding)
    for (const s of [1, -1])
      g.add(slab([[-0.02, s * h0], [end, s * h1], [end, s * (h1 + 0.07)], [-0.02, s * (h0 + 0.07)]], 0.26, 0, M.cream, boardTop - 0.26))

  // shaft: a half-ellipse under the board, running into the body
  const sg = new THREE.CylinderGeometry(1, 1, 1, 28, 12, true)
  const p = sg.attributes.position
  for (let k = 0; k < p.count; k++) {
    const u = p.getY(k) + 0.5
    const x = -0.3 + (end + 0.3) * u
    const w = boardHalf(m, Math.max(0, x)) * 0.98
    const cx = p.getX(k)
    const cz = p.getZ(k)
    p.setXYZ(k, x, boardTop - 0.26 + Math.min(0, cz) * 0.95, cx * w)
  }
  sg.computeVertexNormals()
  g.add(mesh(sg, M.neck))

  // frets, inlays, nut
  const frets = []
  for (let n = 1; n <= m.frets; n++) {
    const x = fretX(m, n)
    frets.push(box(0.075, 0.05, boardHalf(m, x) * 2 - 0.04, x, boardTop + 0.012, 0))
  }
  g.add(mesh(mergeGeometries(frets), M.fret))
  const mid = (n) => (fretX(m, n - 1) + fretX(m, n)) / 2
  const inl = []
  if (m.board.inlay === 'block') {
    for (const n of [3, 5, 7, 9, 12, 15, 17, 19, 21]) {
      const w = (fretX(m, n) - fretX(m, n - 1)) * 0.56
      inl.push(box(w, 0.012, boardHalf(m, mid(n)) * 1.45, mid(n), boardTop + 0.002, 0))
    }
  } else {
    for (const n of [3, 5, 7, 9, 15, 17, 19, 21]) if (n <= m.frets) inl.push(cyl(0.13, 0.012, mid(n), boardTop - 0.004, 0))
    for (const s of [-1, 1]) inl.push(cyl(0.13, 0.012, mid(12), boardTop - 0.004, s * boardHalf(m, mid(12)) * 0.45))
  }
  g.add(mesh(mergeGeometries(inl), M.pearl, false))
  g.add(mesh(box(0.2, 0.3, h0 * 2, -0.1, boardTop - 0.11, 0), M.bone))
}

/** Head group: pivots at the nut, tilted back on Gibsons. Returns local->world. */
function head(m, M, g, h) {
  const hd = m.head
  const top = h.boardTop - (hd.angle ? 0.3 : 0.28)
  const grp = new THREE.Group()
  grp.position.set(0.02, top, 0)
  grp.rotation.z = THREE.MathUtils.degToRad(hd.angle)
  g.add(grp)
  const T = 0.52
  grp.add(slab(hd.path, T, 0.06, [M.face, M.neck], -T))
  if (hd.binding) grp.add(slab(offset(hd.path, 0.012), 0.09, 0, M.cream, -0.085, [offset(hd.path, -0.1)]))
  if (hd.inlay === 'diamond')
    for (const d of [[[-5.9, 0], [-5, -0.55], [-4.55, 0], [-5, 0.55]], [[-4.45, 0], [-4, -0.55], [-3.1, 0], [-4, 0.55]]])
      grp.add(slab(d, 0.012, 0, M.pearl, 0.001))
  if (hd.angle) {
    // bell-shaped truss rod cover
    const bell = [[-0.25, 0.36], [-0.25, -0.36], [-1.1, -0.34], [-1.75, -0.5], [-2.05, -0.3], [-2.1, 0], [-2.05, 0.3], [-1.75, 0.5], [-1.1, 0.34]]
    grp.add(slab(offset(bell, 0.04), 0.03, 0, M.cream, 0.001))
    grp.add(slab(bell, 0.03, 0.008, M.gloss, 0.02))
  }

  const reach = hd.reach ?? 0.95
  const posts = []
  for (let i = 0; i < m.strings; i++) {
    const p = hd.posts(i)
    const bass = hd.tuner === 'bass'
    const pr = bass ? 0.17 : 0.11
    const ph = bass ? 0.62 : 0.36
    grp.add(mesh(cyl(pr + 0.09, 0.05, p.x, 0, p.y), M.hw))
    grp.add(mesh(cyl(pr, ph, p.x, 0, p.y), M.hw))
    // gear housing under the head, key sticking out past the edge
    const keyY = -T - 0.22
    grp.add(mesh(box(0.62, 0.36, 0.6, p.x, keyY, p.y + p.side * 0.2), M.hw))
    const kz = p.y + p.side * reach
    grp.add(rod(new THREE.Vector3(p.x, keyY, p.y), new THREE.Vector3(p.x, keyY, kz), 0.05, M.hw))
    const key = new THREE.SphereGeometry(1, 20, 14)
    const [sx, sy, sz] =
      hd.tuner === 'tulip' ? [0.11, 0.3, 0.36] : hd.tuner === 'bass' ? [0.12, 0.44, 0.5] : hd.tuner === 'keystone' ? [0.1, 0.32, 0.34] : [0.1, 0.27, 0.27]
    key.scale(sx, sy, sz).translate(p.x, keyY, kz + p.side * sz * 0.8)
    grp.add(mesh(key, hd.tuner === 'tulip' ? M.bone : M.hw))
    posts.push({ x: p.x, y: ph * 0.6, z: p.y, r: pr })
  }
  grp.updateMatrixWorld(true)
  // string end on each post, in the instrument's frame
  return posts.map((p) => new THREE.Vector3(p.x, p.y, p.z + (p.z > 0 ? -p.r : p.r) * 0.3).applyMatrix4(grp.matrix))
}

function poles(x, zs, y, r = 0.075) {
  return zs.map((z) => cyl(r, 0.03, x, y, z, 10))
}

function pickups(m, M, g, h) {
  for (const p of m.pickups) {
    const base = m.thick + (m.guard && inside(m.guard.outline, p.x, 0) ? 0.09 : 0)
    const zs = Array.from({ length: m.strings }, (_, i) => stringY(m, i, p.x))
    if (p.type === 'hb') {
      g.add(slab(rrect(p.x, 0, 1.75, 3.4, 0.22), 0.22, 0.03, M.black, base))
      if (p.cover === 'gold') {
        g.add(slab(rrect(p.x, 0, 1.45, 2.95, 0.12), 0.2, 0.05, M.hw, base + 0.13))
        g.add(mesh(mergeGeometries(poles(p.x - 0.32, zs, base + 0.32, 0.07)), M.hw))
      } else {
        for (const dx of [-0.37, 0.37]) g.add(slab(rrect(p.x + dx, 0, 0.68, 2.9, 0.12), 0.2, 0.04, M.black, base + 0.13))
        g.add(mesh(mergeGeometries([...poles(p.x - 0.37, zs, base + 0.32), ...poles(p.x + 0.37, zs, base + 0.32)]), M.chrome))
      }
    } else if (p.type === 'p90') {
      g.add(slab(rrect(p.x, 0, 1.35, 3.45, 0.2), 0.32, 0.06, M.black, base))
      g.add(mesh(mergeGeometries(poles(p.x, zs, base + 0.31)), M.chrome))
    } else if (p.type === 'dogear') {
      const ear = [[-0.7, -1.72], [-0.3, -2.4], [0.3, -2.4], [0.7, -1.72], [0.7, 1.72], [0.3, 2.4], [-0.3, 2.4], [-0.7, 1.72]]
      g.add(slab(ear.map(([x, y]) => [p.x + x, y]), 0.32, 0.05, M.black, base))
      g.add(mesh(mergeGeometries([...poles(p.x, zs, base + 0.31), ...poles(p.x, [-2.08, 2.08], base + 0.31, 0.06)]), M.chrome))
    } else if (p.type === 'psplit') {
      const coil = (x, a, b) => {
        const yc = (stringY(m, a, x) + stringY(m, b, x)) / 2
        g.add(slab(rrect(x, yc, 0.78, 2.15, 0.18), 0.32, 0.05, M.black, base))
        const zs2 = [a, b].flatMap((i) => [stringY(m, i, x) - 0.15, stringY(m, i, x) + 0.15])
        g.add(mesh(mergeGeometries(poles(x, zs2, base + 0.31, 0.07)), M.chrome))
      }
      coil(p.x, 0, 1)
      coil(p.x2, 2, 3)
    }
  }
}

/** Bridge hardware; returns where each string ends behind its saddle. */
function bridge(m, M, g, h) {
  const H = m.thick
  const b = m.bridge
  const sH = h.string(b.x)
  const zs = Array.from({ length: m.strings }, (_, i) => stringY(m, i, b.x))
  const half = Math.abs(zs[0]) + 0.5
  const ends = []
  if (b.type === 'tom') {
    const parts = [box(0.36, 0.2, half * 2 + 0.3, b.x, sH - 0.2, 0)]
    for (const s of [-1, 1]) parts.push(cyl(0.15, sH - 0.3 - H, b.x, H, s * (half + 0.05)), cyl(0.26, 0.07, b.x, H + 0.12, s * (half + 0.05), 20))
    zs.forEach((z) => parts.push(box(0.16, 0.1, 0.24, b.x, sH - 0.07, z)))
    g.add(mesh(mergeGeometries(parts), M.hw))
    const t = m.tailpiece
    const cap = new THREE.CapsuleGeometry(0.22, half * 2 - 0.2, 6, 16).rotateX(Math.PI / 2).translate(t.x, H + 0.32, 0)
    const studs = [-1, 1].map((s) => cyl(0.16, 0.32, t.x, H, s * (half - 0.05)))
    g.add(mesh(mergeGeometries([cap, ...studs].map((x) => x.toNonIndexed())), M.hw))
    zs.forEach((z) => ends.push(new THREE.Vector3(t.x - 0.1, H + 0.5, z * 1.0)))
  } else if (b.type === 'wrap') {
    const ang = Math.atan(b.slant ?? 0)
    const grp = new THREE.Group()
    grp.position.set(b.x, sH - 0.21, 0)
    grp.rotation.y = ang
    grp.add(mesh(new THREE.CapsuleGeometry(0.21, half * 2, 6, 16).rotateX(Math.PI / 2), M.hw))
    for (const s of [-1, 1]) grp.add(mesh(cyl(0.15, sH - 0.21 - H, 0, -(sH - 0.21 - H), s * (half + 0.12)), M.hw))
    g.add(grp)
    for (let i = 0; i < m.strings; i++) ends.push(new THREE.Vector3(saddleX(m, i) + 0.28, sH - 0.25, zs[i]))
  } else if (b.type === 'trem') {
    const parts = [box(1.7, 0.06, half * 2 + 0.2, b.x + 0.35, H + 0.03, 0)]
    zs.forEach((z) => parts.push(box(0.5, sH - 0.02 - (H + 0.06), 0.3, b.x + 0.12, (sH - 0.02 + H + 0.06) / 2, z)))
    zs.forEach((z) => parts.push(cyl(0.07, 0.04, b.x - 0.5, H + 0.06, z * 1.1, 10)))
    g.add(mesh(mergeGeometries(parts), M.chrome))
    zs.forEach((z) => ends.push(new THREE.Vector3(b.x + 0.55, H + 0.2, z)))
  } else if (b.type === 'bass') {
    const parts = [box(1.9, 0.07, half * 2 + 0.5, b.x + 0.4, H + 0.035, 0), box(0.08, 0.5, half * 2 + 0.5, b.x + 1.33, H + 0.25, 0)]
    zs.forEach((z) => parts.push(new THREE.CylinderGeometry(0.13, 0.13, 0.62, 14).rotateZ(Math.PI / 2).translate(b.x + 0.1, sH - 0.15, z)))
    g.add(mesh(mergeGeometries(parts), M.chrome))
    zs.forEach((z) => ends.push(new THREE.Vector3(b.x + 1.28, H + 0.32, z)))
  }
  return ends
}

const KNOB = {
  tophat: [[0, 0], [0.43, 0], [0.43, 0.1], [0.35, 0.15], [0.32, 0.55], [0.28, 0.6], [0, 0.6]],
  fender: [[0, 0], [0.36, 0], [0.36, 0.34], [0.3, 0.46], [0.15, 0.52], [0, 0.53]],
  dome: [[0, 0], [0.38, 0], [0.38, 0.12], [0.33, 0.35], [0.2, 0.48], [0, 0.52]],
}

function controls(m, M, g) {
  const H = m.thick
  const onGuard = (x, y) => m.guard && inside(m.guard.outline, x, y)
  for (const [x, y] of m.knobs.at) {
    const lathe = new THREE.LatheGeometry(KNOB[m.knobs.style].map(([r, hh]) => new THREE.Vector2(r, hh)), 36)
    const y0 = H + (onGuard(x, y) ? 0.09 : 0)
    lathe.translate(x, y0, y)
    g.add(mesh(lathe, M.knob))
    // a metal insert on the cap so dark knobs don't read as holes from above
    if (m.knobs.style === 'tophat') g.add(mesh(cyl(0.2, 0.012, x, y0 + 0.6, y, 24), M.hw, false))
  }
  if (m.toggle) {
    const [x, y] = m.toggle
    g.add(mesh(cyl(0.3, 0.05, x, H, y, 24), m.binding ? M.cream : M.black))
    g.add(mesh(cyl(0.13, 0.1, x, H + 0.05, y), M.hw))
    const tip = new THREE.Vector3(x - 0.18, H + 0.82, y)
    g.add(rod(new THREE.Vector3(x, H + 0.12, y), tip, 0.04, M.hw))
    g.add(mesh(new THREE.SphereGeometry(0.12, 16, 12).scale(1, 1.3, 1).translate(tip.x, tip.y, tip.z), M.bone))
  }
  if (m.jack) {
    const [x, y] = m.jack
    g.add(mesh(cyl(0.32, 0.05, x, H + 0.09, y, 24), M.chrome))
    g.add(mesh(cyl(0.14, 0.06, x, H + 0.1, y, 16), M.black))
  }
}

function inside(pts, x, y) {
  let c = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]
    const [xj, yj] = pts[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}

// --- strings -----------------------------------------------------------------

function vibratingString(m, i, h, mat) {
  const r = GAUGE[m.strings][i]
  const geo = new THREE.CylinderGeometry(1, 1, 1, 7, 72, true)
  const pos = geo.attributes.position
  const nor = geo.attributes.normal
  const n = pos.count
  const u = new Float32Array(n)
  const cy = new Float32Array(n)
  const cz = new Float32Array(n)
  for (let k = 0; k < n; k++) {
    u[k] = pos.getY(k) + 0.5
    cy[k] = pos.getZ(k)
    cz[k] = pos.getX(k)
    nor.setXYZ(k, 0, cy[k], cz[k])
  }
  const bx = saddleX(m, i)
  const set = (from = 0, amp = 0) => {
    for (let k = 0; k < n; k++) {
      const x = u[k] * bx
      const d = amp && x > from ? amp * Math.sin((Math.PI * (x - from)) / (bx - from)) : 0
      pos.setXYZ(k, x, h.string(x) + cy[k] * r, stringY(m, i, x) + cz[k] * r + d)
    }
    pos.needsUpdate = true
  }
  set()
  geo.computeBoundingSphere()
  const me = new THREE.Mesh(geo, mat)
  me.castShadow = true
  me.frustumCulled = false
  return { mesh: me, set, r, bx }
}

export function buildInstrument(m, accent) {
  const root = new THREE.Group()
  const M = materials(m)
  const h = heights(m)
  body(m, M, root)
  neck(m, M, root, h)
  const postEnds = head(m, M, root, h)
  pickups(m, M, root, h)
  const tailEnds = bridge(m, M, root, h)
  controls(m, M, root)

  const strings = []
  for (let i = 0; i < m.strings; i++) {
    const wound = m.strings === 4 || i < 3
    const mat = wound ? M.wound : M.plain
    const s = vibratingString(m, i, h, mat)
    root.add(s.mesh)
    strings.push(s)
    const nut = new THREE.Vector3(0, h.string(0), stringY(m, i, 0))
    root.add(rod(nut, postEnds[i], s.r * 0.9, mat))
    const sad = new THREE.Vector3(s.bx, h.string(s.bx), stringY(m, i, s.bx))
    root.add(rod(sad, tailEnds[i], s.r * 0.9, mat))
  }

  // chord shape: finger dots and muted-string marks
  const fingers = new THREE.Group()
  root.add(fingers)
  const dotMat = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.35, roughness: 0.4 })
  const muteMat = new THREE.MeshBasicMaterial({ color: '#e5452f' })
  const dotGeo = new THREE.SphereGeometry(0.16, 20, 14)
  const xGeo = mergeGeometries([
    new THREE.BoxGeometry(0.4, 0.05, 0.06).rotateY(Math.PI / 4),
    new THREE.BoxGeometry(0.4, 0.05, 0.06).rotateY(-Math.PI / 4),
  ])
  function setChord(frets, fingerX) {
    fingers.clear()
    frets?.forEach((f, i) => {
      if (f > 0) {
        const x = fingerX(f)
        const d = new THREE.Mesh(dotGeo, dotMat)
        d.position.set(x, h.string(x) + 0.08, stringY(m, i, x))
        d.castShadow = true
        fingers.add(d)
      } else if (f < 0) {
        const x = new THREE.Mesh(xGeo, muteMat)
        x.position.set(0.5, h.string(0.5) + 0.1, stringY(m, i, 0.5))
        fingers.add(x)
      }
    })
  }

  // strum zone: a dashed frame over the body
  const sx0 = m.fbEnd + 0.2
  const sx1 = m.bridge.x - 0.35
  const zh = Math.abs(stringY(m, 0, sx1)) + 0.5
  const zy = h.string(sx0) + 0.02
  const frame = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(sx0, zy, -zh),
      new THREE.Vector3(sx1, zy, -zh),
      new THREE.Vector3(sx1, zy, zh),
      new THREE.Vector3(sx0, zy, zh),
    ]),
    new THREE.LineDashedMaterial({ color: '#ffffff', dashSize: 0.25, gapSize: 0.2, transparent: true, opacity: 0.35 }),
  )
  frame.computeLineDistances()
  root.add(frame)

  const bounds = new THREE.Box3().setFromObject(root)
  return {
    root,
    strings,
    heights: h,
    bounds,
    setChord,
    dispose() {
      root.traverse((o) => {
        o.geometry?.dispose()
        const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
        ms.forEach((mm) => {
          mm.map?.dispose()
          mm.dispose()
        })
      })
    },
  }
}
