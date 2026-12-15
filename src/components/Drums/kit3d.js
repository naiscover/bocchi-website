// Nijika's kit in 3D, in inches, seen from the drum throne: kick in the
// middle, snare and hi-hat on the left, rack toms on the kick, floor tom on
// the right, crash and ride above. Y is up and +Z points at the drummer.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
const Y = V(0, 1, 0)

/** Fine lathe rings for the cymbals, as a stripe texture along the profile. */
function lathe() {
  const c = document.createElement('canvas')
  c.width = 4
  c.height = 1024
  const g = c.getContext('2d')
  for (let y = 0; y < c.height; y++) {
    const v = 205 + Math.random() * 40 - (y % 5 === 0 ? 45 : 0)
    g.fillStyle = `rgb(${v},${v},${v})`
    g.fillRect(0, y, 4, 1)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

function materials(shell, accent) {
  const phys = (o) => new THREE.MeshPhysicalMaterial(o)
  const rings = lathe()
  return {
    // lacquered wood with a little metallic flake under a mirror clearcoat
    shell: phys({ color: shell, roughness: 0.25, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.02 }),
    head: phys({ color: '#f3efe6', roughness: 0.62, sheen: 0.4, sheenColor: '#ffffff', clearcoat: 0.1 }),
    reso: phys({ color: '#121212', roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.05 }),
    chrome: new THREE.MeshStandardMaterial({ color: '#e8eaec', metalness: 1, roughness: 0.05 }),
    black: phys({ color: '#161616', roughness: 0.45, clearcoat: 0.4 }),
    brass: phys({ color: '#d9ae55', metalness: 1, roughness: 0.2, map: rings, bumpMap: rings, bumpScale: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.1 }),
    felt: new THREE.MeshStandardMaterial({ color: '#8a2d2a', roughness: 0.95 }),
    ripple: new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
  }
}

function mesh(geo, mat) {
  const m = new THREE.Mesh(geo, mat)
  m.castShadow = true
  m.receiveShadow = true
  return m
}

/** A cylinder from a to b. */
function tubeGeo(a, b, r) {
  const d = b.clone().sub(a)
  const g = new THREE.CylinderGeometry(r, r, d.length(), 14)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d.clone().normalize()))
  g.translate(...a.clone().add(b).multiplyScalar(0.5).toArray())
  return g
}

/** A drum on its own axis (+Y = batter head), centred on the origin. */
function drum(r, depth, mats, { hoop = mats.chrome, bottom = mats.head, lugs } = {}) {
  const g = new THREE.Group()
  const h = depth / 2
  g.add(mesh(new THREE.CylinderGeometry(r, r, depth, 72, 1, true), mats.shell))

  const top = mesh(new THREE.CircleGeometry(r * 0.99, 72).rotateX(-Math.PI / 2).translate(0, h + 0.08, 0), mats.head)
  g.add(top)
  g.add(mesh(new THREE.CircleGeometry(r * 0.99, 72).rotateX(Math.PI / 2).translate(0, -h - 0.08, 0), bottom))

  // hoops: a band with a rolled lip, top and bottom
  const band = []
  for (const s of [1, -1]) {
    band.push(new THREE.CylinderGeometry(r + 0.17, r + 0.17, 0.62, 72, 1, true).translate(0, s * (h - 0.05), 0))
    band.push(new THREE.TorusGeometry(r + 0.13, 0.11, 8, 96).rotateX(Math.PI / 2).translate(0, s * (h + 0.25), 0))
  }
  g.add(mesh(mergeGeometries(band), hoop))

  // lugs and tension rods
  const n = lugs ?? (r > 9 ? 10 : r > 6.8 ? 8 : 6)
  const hw = []
  const lugLen = Math.min(depth * 0.45, 3)
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2
    const [cx, cz] = [Math.cos(a), Math.sin(a)]
    hw.push(new THREE.CapsuleGeometry(0.24, lugLen, 4, 10).scale(1, 1, 0.8).translate(cx * (r + 0.3), 0, cz * (r + 0.3)))
    for (const s of [1, -1]) {
      hw.push(new THREE.CylinderGeometry(0.07, 0.07, h - lugLen / 2, 8).translate(cx * (r + 0.32), s * (h / 2 + lugLen / 4), cz * (r + 0.32)))
      hw.push(new THREE.CylinderGeometry(0.17, 0.17, 0.2, 8).translate(cx * (r + 0.32), s * (h + 0.4), cz * (r + 0.32)))
    }
  }
  g.add(mesh(mergeGeometries(hw), mats.chrome))
  return { group: g, target: top }
}

/** A lathed cymbal: domed bell, gentle bow, fine rings. Bell up at the origin. */
function cymbal(r, mats, { bell = 0.24, bow = 0.36 } = {}) {
  const pts = [V(0.35, 1.0, 0), V(r * 0.12, 0.98, 0), V(r * bell * 0.85, 0.82, 0), V(r * bell, 0.5, 0), V(r * (bell + 0.06), 0.4, 0)]
  for (let i = 1; i <= 24; i++) {
    const t = i / 24
    pts.push(V(r * (bell + 0.06) + t * r * (0.94 - bell), (0.4 * (1 - t) ** 1.25) * (bow / 0.36), 0))
  }
  const g = new THREE.Group()
  const disc = mesh(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p.x, p.y)), 128), mats.brass)
  disc.material = mats.brass.clone()
  disc.material.side = THREE.DoubleSide
  disc.material.map.repeat.set(1, 1)
  g.add(disc)
  // felt and wing nut on the top
  g.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 16).translate(0, 1.2, 0), mats.felt))
  g.add(mesh(new THREE.CylinderGeometry(0.22, 0.32, 0.4, 10).translate(0, 1.55, 0), mats.chrome))
  return { group: g, target: disc }
}

/** A tripod stand: legs on the floor, centre tube up to `top`. */
function tripodGeo(base, top, spread = 8, collar = 9) {
  const c = V(base.x, collar, base.z)
  const gs = [tubeGeo(V(base.x, 2, base.z), top, 0.34), tubeGeo(V(base.x, collar - 1, base.z), c.clone().setY(collar + 2), 0.48)]
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6
    const foot = V(base.x + Math.cos(a) * spread, 0.25, base.z + Math.sin(a) * spread)
    gs.push(tubeGeo(c, foot, 0.22))
    gs.push(new THREE.SphereGeometry(0.42, 10, 8).scale(1, 0.6, 1).translate(foot.x, 0.25, foot.z))
  }
  return gs
}

export function buildKit({ shell, accent }) {
  const mats = materials(shell, accent)
  const root = new THREE.Group()
  const stands = [] // chrome geometry, merged once at the end
  const pads = {}

  function add(id, part, { at, tiltX = 0, tiltZ = 0, r, kind, axis = 'y' }) {
    const pivot = new THREE.Group()
    pivot.position.copy(at)
    if (axis === 'z') pivot.rotation.x = Math.PI / 2
    else pivot.rotation.set(tiltX, 0, tiltZ)
    pivot.add(part.group)
    root.add(pivot)
    const ripple = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 72).rotateX(-Math.PI / 2), mats.ripple.clone())
    part.target.geometry.computeBoundingBox()
    ripple.position.y = part.target.geometry.boundingBox.max.y + 0.15
    ripple.renderOrder = 2
    pivot.add(ripple)
    pivot.traverse((o) => (o.userData.pad = id))
    pads[id] = { id, kind, r, pivot, group: part.group, target: part.target, ripple, base: pivot.rotation.clone(), basePos: pivot.position.clone(), hit: null }
    return pads[id]
  }

  // --- kick: 22" x 16", lying on its side, batter head toward the drummer
  const KICK = { r: 11, d: 16, at: V(0, 11.4, -6) }
  const kick = drum(KICK.r, KICK.d, mats, { hoop: mats.shell, bottom: mats.reso, lugs: 10 })
  add('kick', kick, { at: KICK.at, r: KICK.r, kind: 'drum', axis: 'z' })
  // spurs at the front, beater pedal at the back
  stands.push(tubeGeo(V(-8, 7, -12), V(-13, 0.3, -11), 0.25), tubeGeo(V(8, 7, -12), V(13, 0.3, -11), 0.25))
  stands.push(new THREE.BoxGeometry(3.6, 0.5, 10).rotateX(-0.12).translate(0, 1.1, 8.5))
  stands.push(tubeGeo(V(-1.9, 0.4, 3.6), V(-1.9, 6.4, 3.6), 0.28), tubeGeo(V(1.9, 0.4, 3.6), V(1.9, 6.4, 3.6), 0.28))
  stands.push(tubeGeo(V(-2.2, 6, 3.6), V(2.2, 6, 3.6), 0.3))
  const beater = new THREE.Group()
  beater.position.set(0, 6, 3.6)
  beater.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 7.6, 8).translate(0, 3.8, 0), mats.chrome))
  beater.add(mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.3, 20).rotateZ(Math.PI / 2).translate(0, 7.8, 0), mats.felt))
  beater.rotation.x = 0.45
  root.add(beater)
  pads.kick.beater = beater

  // --- rack toms on a post out of the kick
  const T1 = { r: 6, d: 8, at: V(-7.6, 30, -7.5), tiltX: 0.42, tiltZ: -0.14 }
  const T2 = { r: 6.5, d: 9, at: V(8, 30.4, -7.5), tiltX: 0.42, tiltZ: 0.14 }
  add('tom1', drum(T1.r, T1.d, mats), { ...T1, kind: 'drum' })
  add('tom2', drum(T2.r, T2.d, mats), { ...T2, kind: 'drum' })
  stands.push(tubeGeo(V(0, 21.8, -8), V(0, 27.5, -8.5), 0.42))
  stands.push(tubeGeo(V(0, 27, -8.5), V(-4.2, 28.4, -8.2), 0.28), tubeGeo(V(0, 27, -8.5), V(4.6, 28.6, -8.2), 0.28))

  // --- snare 14" x 5.5" on a basket stand, tipped toward the drummer
  const SN = { r: 7, d: 5.5, at: V(-12.5, 23, 9.5), tiltX: 0.14, tiltZ: -0.06 }
  add('snare', drum(SN.r, SN.d, mats, { lugs: 10 }), { ...SN, kind: 'drum' })
  stands.push(...tripodGeo(V(-12.5, 0, 9.5), V(-12.5, 19.8, 9.5), 7.5, 8))
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5
    stands.push(tubeGeo(V(-12.5, 19.6, 9.5), V(-12.5 + Math.cos(a) * 6.2, 20.4, 9.5 + Math.sin(a) * 6.2), 0.16))
  }

  // --- floor tom 16" x 15" on three legs
  const FL = { r: 8, d: 15, at: V(19.5, 15.2, 8.5) }
  add('floor', drum(FL.r, FL.d, mats), { ...FL, tiltX: 0.04, kind: 'drum' })
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.9
    const [cx, cz] = [Math.cos(a), Math.sin(a)]
    stands.push(tubeGeo(V(19.5 + cx * 8.6, 17, 8.5 + cz * 8.6), V(19.5 + cx * 10.5, 0.3, 8.5 + cz * 10.5), 0.26))
  }

  // --- hi-hat: two 14" cymbals on a pedal stand
  const HH = V(-26, 33.5, 6)
  const hat = new THREE.Group()
  const lower = cymbal(7, mats, { bow: 0.3 })
  lower.group.rotation.x = Math.PI
  lower.group.position.y = 0.9
  hat.add(lower.group)
  const upper = cymbal(7, mats, { bow: 0.3 })
  upper.group.position.y = 1.15
  hat.add(upper.group)
  hat.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 4, 8).translate(0, 2.5, 0), mats.chrome))
  add('hat', { group: hat, target: upper.target }, { at: HH, tiltX: 0.06, r: 7, kind: 'cym' })
  pads.hat.upper = upper.group
  stands.push(...tripodGeo(V(HH.x, 0, HH.z), V(HH.x, HH.y - 0.3, HH.z), 8, 10))
  stands.push(new THREE.BoxGeometry(3.2, 0.5, 9).rotateX(-0.16).translate(HH.x, 1.2, HH.z + 8))

  // --- crash 16" and ride 20" on boom stands
  const CR = { r: 8, at: V(-20, 46, -15), tiltX: 0.36, tiltZ: -0.2 }
  const RD = { r: 10, at: V(25, 40, -7), tiltX: 0.24, tiltZ: 0.16 }
  add('crash', cymbal(CR.r, mats, { bell: 0.2, bow: 0.42 }), { ...CR, kind: 'cym' })
  add('ride', cymbal(RD.r, mats, { bell: 0.27, bow: 0.5 }), { ...RD, kind: 'cym' })
  for (const [c, base] of [[CR, V(-27, 0, -14)], [RD, V(32, 0, -4)]]) {
    const knee = V(base.x, c.at.y - 8, base.z)
    stands.push(...tripodGeo(base, knee, 9, 10))
    stands.push(tubeGeo(knee, c.at.clone().add(V(0, -0.6, 0)), 0.26))
  }

  const hw = mesh(mergeGeometries(stands.map((g) => (g.index ? g.toNonIndexed() : g))), mats.chrome)
  root.add(hw)

  root.updateMatrixWorld(true)
  const bounds = new THREE.Box3().setFromObject(root)
  // a sparse cloud of real surface points, for a snug camera fit
  const points = []
  root.traverse((o) => {
    const pos = o.isMesh && o !== hw && !o.geometry.parameters?.innerRadius && o.geometry.attributes.position
    if (!pos) return
    const step = Math.max(1, Math.floor(pos.count / 160))
    for (let i = 0; i < pos.count; i += step) points.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld))
  })
  hw.geometry.computeBoundingBox()
  const hb = hw.geometry.boundingBox
  points.push(V(hb.min.x, 0, hb.min.z), V(hb.max.x, 0, hb.min.z), V(hb.min.x, 0, hb.max.z), V(hb.max.x, 0, hb.max.z))

  // Where to pop the comic sound effects and the key labels: each pad's top.
  const anchor = (id) => {
    const p = pads[id === 'openhat' ? 'hat' : id]
    return p.ripple.getWorldPosition(new THREE.Vector3())
  }

  function strike(id, velocity) {
    const p = pads[id === 'openhat' ? 'hat' : id]
    p.hit = { t: performance.now(), amp: velocity, open: id === 'openhat' }
  }

  function pulse() {
    const p = pads.kick
    if (!p.hit || performance.now() - p.hit.t > 400) p.hit = { t: performance.now(), amp: 0.3, soft: true }
  }

  /** Advance every pad's hit animation. */
  function update(now) {
    for (const p of Object.values(pads)) {
      if (!p.hit) continue
      const age = (now - p.hit.t) / 1000
      const { amp } = p.hit
      // a ring of the member colour spreads over the head
      const k = Math.min(1, age / 0.45)
      p.ripple.scale.setScalar(p.r * (1 + 0.3 * k))
      p.ripple.material.opacity = (1 - k) * 0.85 * Math.min(1, amp + 0.2)
      if (p.kind === 'cym') {
        const e = amp * Math.exp(-age * 2.4)
        p.pivot.rotation.x = p.base.x + 0.16 * e * Math.sin(age * 15)
        p.pivot.rotation.z = p.base.z + 0.1 * e * Math.cos(age * 11.5)
        if (p.upper) {
          const lift = p.hit.open ? 1.4 * Math.min(1, age * 20) * Math.exp(-Math.max(0, age - 0.35) * 4) : -0.12 * Math.exp(-age * 30)
          p.upper.position.y = 1.15 + lift
        }
        if (e < 0.002 && k >= 1) p.hit = null
      } else {
        const sink = 0.4 * amp * Math.exp(-age * 16) * Math.cos(age * 50)
        const n = V(0, 1, 0).applyEuler(p.base)
        p.pivot.position.copy(p.basePos).addScaledVector(n, -sink)
        if (p.beater && !p.hit.soft) {
          const swing = age < 0.04 ? age / 0.04 : Math.exp(-(age - 0.04) * 9)
          p.beater.rotation.x = 0.45 - 0.62 * swing
        }
        if (k >= 1 && age > 0.6) {
          p.pivot.position.copy(p.basePos)
          if (p.beater) p.beater.rotation.x = 0.45
          p.hit = null
        }
      }
    }
  }

  /** Which pad a ray hits, and how far out from its centre (0 → 1 at the rim). */
  function pick(raycaster) {
    const hits = raycaster.intersectObjects(Object.values(pads).map((p) => p.pivot), true)
    const h = hits.find((x) => x.object.userData.pad && x.object !== pads[x.object.userData.pad].ripple)
    if (!h) return null
    const p = pads[h.object.userData.pad]
    const local = p.group.worldToLocal(h.point.clone())
    return { id: p.id, edge: Math.min(1, Math.hypot(local.x, local.z) / p.r) }
  }

  function dispose() {
    root.traverse((o) => {
      o.geometry?.dispose()
      if (o.material) {
        o.material.map?.dispose()
        o.material.dispose()
      }
    })
    Object.values(mats).forEach((m) => m.dispose())
  }

  return { root, pads, bounds, points, anchor, strike, pulse, update, pick, dispose }
}
