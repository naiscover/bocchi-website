// Shared WebGL stage for the 3D instruments: renderer, a studio light
// environment (the softboxes are what the lacquer and chrome reflect), a key
// light with soft shadows on an invisible table, and camera helpers.
import * as THREE from 'three'

/** A dark photo studio with long softboxes, prefiltered for reflections. */
function studio(renderer) {
  const s = new THREE.Scene()
  s.background = new THREE.Color('#1b1917')
  const box = (w, h, pos, power, tint = '#ffffff') => {
    const mat = new THREE.MeshBasicMaterial({ color: tint, side: THREE.DoubleSide })
    mat.color.multiplyScalar(power)
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat)
    p.position.set(...pos)
    p.lookAt(0, 0, 0)
    s.add(p)
  }
  // long thin strips just off the mirror angle of the camera: each lays one
  // bright streak across the lacquer instead of washing the whole top out
  box(30, 0.9, [0, 9.9, -4.6], 7)
  box(30, 0.5, [0, 8.6, -7.4], 3)
  box(3, 16, [-11, 5, 2], 4, '#fff4e4') // tall warm strip, left
  box(3, 16, [11, 5, -2], 3.5, '#e8efff') // tall cool strip, right
  box(18, 8, [0, 12, 6], 1.6) // overhead fill
  box(30, 4, [0, 2, 14], 0.8) // low front bounce
  const pmrem = new THREE.PMREMGenerator(renderer)
  const tex = pmrem.fromScene(s, 0.015).texture
  pmrem.dispose()
  s.traverse((o) => {
    o.geometry?.dispose()
    o.material?.dispose()
  })
  return tex
}

export function createStage(canvas, { shadow = [30, 16], reach = 1 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  const scene = new THREE.Scene()
  const env = studio(renderer)
  scene.environment = env
  scene.environmentIntensity = 1

  const key = new THREE.DirectionalLight('#fff3e2', 1.9)
  key.position.set(-12, 34, 16).multiplyScalar(reach)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  const [sw, sd] = shadow
  Object.assign(key.shadow.camera, { left: -sw, right: sw, top: sd, bottom: -sd, near: 1, far: 120 * reach })
  key.shadow.bias = -0.0005
  key.shadow.normalBias = 0.02
  scene.add(key, key.target)
  const rim = new THREE.DirectionalLight('#c9d6ff', 0.6)
  rim.position.set(14, 12, -22)
  scene.add(rim, new THREE.HemisphereLight('#ffffff', '#2a2420', 0.55))

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.5 }))
  floor.position.y = -0.01
  floor.receiveShadow = true
  scene.add(floor)

  const camera = new THREE.PerspectiveCamera(26, 2, 1, 800)
  return {
    renderer,
    scene,
    camera,
    resize(c) {
      renderer.setSize(c.clientWidth, c.clientHeight, false)
      camera.aspect = c.clientWidth / c.clientHeight
      camera.updateProjectionMatrix()
    },
    dispose() {
      floor.geometry.dispose()
      floor.material.dispose()
      env.dispose()
      renderer.dispose()
    },
  }
}

/** Put the camera on a sphere around `target`. */
export function orbit(camera, target, dist, elevation, azimuth = 0) {
  camera.position.set(
    target.x + dist * Math.cos(elevation) * Math.sin(azimuth),
    target.y + dist * Math.sin(elevation),
    target.z + dist * Math.cos(elevation) * Math.cos(azimuth),
  )
  camera.lookAt(target)
  camera.updateMatrixWorld()
}

/** Closest camera distance at which every point projects inside the frame. */
export function fitDistance(camera, points, target, elevation, fill = 0.93) {
  const spill = (d) => {
    orbit(camera, target, d, elevation)
    return Math.max(...points.map((p) => {
      const q = p.clone().project(camera)
      return Math.max(Math.abs(q.x), Math.abs(q.y))
    }))
  }
  let [lo, hi] = [5, 600]
  for (let k = 0; k < 32; k++) {
    const mid = (lo + hi) / 2
    if (spill(mid) > fill) lo = mid
    else hi = mid
  }
  return hi
}

export const boxCorners = (b) => {
  const pts = []
  for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) pts.push(new THREE.Vector3(x, y, z))
  return pts
}

/** Follow the pointer anywhere on the page with a gentle camera sway. */
export function trackPointer(canvas, aim) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {}
  const move = (e) => {
    const r = canvas.getBoundingClientRect()
    aim.set(
      THREE.MathUtils.clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1),
      THREE.MathUtils.clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1),
    )
  }
  window.addEventListener('pointermove', move)
  return () => window.removeEventListener('pointermove', move)
}

export function cssColor(c) {
  const v = c.startsWith('var(') ? getComputedStyle(document.documentElement).getPropertyValue(c.slice(4, -1)).trim() : c
  return v || '#ff6fae'
}
