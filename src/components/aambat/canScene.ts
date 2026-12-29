import * as THREE from 'three'
import { createFountain } from './sodaFountain'

/**
 * Three aluminium cans on a turntable. Shapes follow the silhouette in
 * 04-packaging-cans.svg (100 artwork px = 1 unit); the labels are that same
 * artwork unwrapped into flat 360-degree sleeves (public/aambat/3d).
 */

const LABELS = ['kokum', 'raw-mango', 'tamarind'].map(n => `/aambat/3d/label-${n}.webp`)
const ART_HEIGHT = 474
const STEP = (Math.PI * 2) / 3
const REST_TILT = 0.04
const OPEN_TILT = 0.34
/** Where the drinking hole sits on the lid. */
const MOUTH = new THREE.Vector3(0, 2.212, 0.44)
/** Soda and foam colours, lighter versions of each flavour's own. */
const SODA = [['#d84f86', '#fbe3eb'], ['#d9e64a', '#fbfde0'], ['#f29a35', '#fff0dc']]

export interface CanScene {
  select: (index: number) => void
  turn: (direction: 1 | -1) => void
  setOpen: (open: boolean) => void
  setActive: (active: boolean) => void
  dispose: () => void
}

/** Silhouette points: neck curve, straight wall, base curve. */
function bodyProfile() {
  const path = new THREE.Path()
  path.moveTo(212, 466)
  path.bezierCurveTo(218, 450, 240, 446, 240, 424)
  path.lineTo(240, 62)
  path.bezierCurveTo(240, 40, 216, 34, 213, 14)
  return path.getPoints(24).map(p => new THREE.Vector2((p.x - 120) / 100, (237 - p.y) / 100))
}

function labelGeometry() {
  const geometry = new THREE.LatheGeometry(bodyProfile(), 128)
  const { position, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    uv.setY(i, 1 - (237 - position.getY(i) * 100) / ART_HEIGHT)
  }
  return geometry
}

const lathe = (points: [number, number][]) =>
  new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 96)

/** Rolled rim, recessed lid. */
const lidGeometry = () => lathe([
  [0.93, 2.23], [0.95, 2.25], [0.975, 2.27], [0.985, 2.31], [0.975, 2.345], [0.95, 2.36], [0.92, 2.35],
  [0.905, 2.32], [0.89, 2.2], [0.87, 2.16], [0.84, 2.155], [0.82, 2.17], [0.8, 2.2], [0.77, 2.205], [0, 2.205],
])

const baseGeometry = () => lathe([
  [0, -2.18], [0.55, -2.22], [0.72, -2.32], [0.78, -2.36], [0.84, -2.365], [0.89, -2.34], [0.92, -2.29],
])

function tabGeometry() {
  const shape = new THREE.Shape()
  shape.absellipse(0, 0, 0.2, 0.34, 0, Math.PI * 2, false, 0)
  const hole = new THREE.Path()
  hole.absellipse(0, -0.13, 0.115, 0.13, 0, Math.PI * 2, true, 0)
  shape.holes.push(hole)
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.015, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.014, bevelSegments: 3, curveSegments: 32,
  })
  geometry.rotateX(-Math.PI / 2)
  geometry.rotateY(Math.PI) // ring at the back, nose over the opening
  geometry.translate(0, 0, -0.16)
  return geometry
}

/** Seeded so the droplets are the same on every visit. */
function random(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

/** Fine condensation, as real beads on the surface so each one catches the light. */
function dropletMesh(seed: number, material: THREE.Material) {
  const next = random(seed)
  const count = 420
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), material, count)
  const item = new THREE.Object3D()
  for (let i = 0; i < count; i++) {
    const angle = next() * Math.PI * 2
    const y = -1.8 + next() * 3.5
    const size = 0.007 + next() ** 5 * 0.026
    item.position.set(Math.sin(angle) * 1.2, y, Math.cos(angle) * 1.2)
    item.rotation.set(0, angle, 0)
    item.scale.set(size, size * (1 + next() * 0.35), size * 0.5)
    item.updateMatrix()
    mesh.setMatrixAt(i, item.matrix)
  }
  return mesh
}

/** A photo studio in miniature: two tall softboxes, an overhead light and a pink floor bounce. */
function studioEnvironment(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene()
  room.background = new THREE.Color(0x8a8085)
  const panel = (color: number, power: number, w: number, h: number, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }),
    )
    mesh.position.set(x, y, z)
    mesh.lookAt(0, 0, 0)
    room.add(mesh)
  }
  panel(0xffffff, 9, 1.6, 9, -6, 1.5, 4)
  panel(0xffffff, 5, 1, 8, 7, 1, 2)
  panel(0xffffff, 5, 7, 5, 0, 8, 1)
  panel(0xffffff, 1.5, 9, 7, 2, 2, 9) // broad front fill, so the colours stay clean across the can
  panel(0xf7d4df, 1.2, 14, 14, 0, -6, 0)
  panel(0x1c0a12, 1, 3, 10, -8, 0, -2)
  panel(0x1c0a12, 1, 3, 10, 8.5, 0, -2)
  const generator = new THREE.PMREMGenerator(renderer)
  const texture = generator.fromScene(room, 0.015).texture
  generator.dispose()
  room.traverse(o => {
    if (o instanceof THREE.Mesh) { o.geometry.dispose(); o.material.dispose() }
  })
  return texture
}

function shadowTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const fade = ctx.createRadialGradient(128, 128, 20, 128, 128, 128)
  fade.addColorStop(0, 'rgba(58,5,32,.62)')
  fade.addColorStop(0.5, 'rgba(58,5,32,.32)')
  fade.addColorStop(1, 'rgba(58,5,32,0)')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 256, 256)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export async function createCanScene(
  canvas: HTMLCanvasElement,
  options: { initial: number; reducedMotion: boolean; onSelect: (index: number) => void; onOpenChange: (open: boolean) => void },
): Promise<CanScene> {
  const loader = new THREE.TextureLoader()
  const labels = await Promise.all(LABELS.map(url => loader.loadAsync(url)))

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.toneMapping = THREE.NeutralToneMapping // keeps the brand colours true
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

  const scene = new THREE.Scene()
  const environment = studioEnvironment(renderer)
  scene.environment = environment
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60)
  const key = new THREE.DirectionalLight(0xffffff, 0.9)
  key.position.set(-3, 5, 6)
  scene.add(key)

  const metal = new THREE.MeshStandardMaterial({ color: 0xd9d6da, metalness: 1, roughness: 0.24, side: THREE.DoubleSide })
  const tabMetal = new THREE.MeshStandardMaterial({ color: 0xf4f2f5, metalness: 1, roughness: 0.12 })
  const water = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.3, clearcoat: 1, clearcoatRoughness: 0,
  })
  const dark = new THREE.MeshBasicMaterial({ color: 0x14060c })
  const shadowMap = shadowTexture()
  const shadowMaterial = new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false })
  const shapes = { label: labelGeometry(), lid: lidGeometry(), base: baseGeometry(), tab: tabGeometry(), hole: new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), lip: new THREE.TorusGeometry(1, 0.05, 10, 48).rotateX(Math.PI / 2), shadow: new THREE.PlaneGeometry(4, 3.2) }

  const cans = labels.map((map, i) => {
    map.colorSpace = THREE.SRGBColorSpace
    map.wrapS = THREE.RepeatWrapping
    map.anisotropy = renderer.capabilities.getMaxAnisotropy()
    const body = new THREE.Mesh(shapes.label, new THREE.MeshPhysicalMaterial({
      map, metalness: 0.12, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.16,
    }))
    body.rotation.y = Math.PI // the front of the sleeve is the middle of the texture
    const spin = new THREE.Group()
    spin.add(body, new THREE.Mesh(shapes.lid, metal), new THREE.Mesh(shapes.base, metal), dropletMesh(i * 97 + 11, water))
    const tab = new THREE.Mesh(shapes.tab, tabMetal)
    tab.position.set(0, 2.235, 0)
    const hole = new THREE.Group()
    hole.add(new THREE.Mesh(shapes.hole, dark), new THREE.Mesh(shapes.lip, tabMetal))
    hole.position.copy(MOUTH)
    hole.visible = false
    spin.add(tab, hole)
    const tilt = new THREE.Group()
    tilt.add(spin)
    const shadow = new THREE.Mesh(shapes.shadow, shadowMaterial)
    shadow.rotation.x = -Math.PI / 2
    shadow.position.set(0.12, -2.37, 0.1)
    const group = new THREE.Group()
    group.add(shadow, tilt)
    scene.add(group)
    return { group, tilt, spin, body, tab, hole, open: 0, angle: 0, velocity: 0, target: null as number | null }
  })

  const fountain = createFountain(scene)
  const mouth = new THREE.Vector3()
  let isOpen = false
  let poured = false
  let zoom = 0
  let distance = 10
  const frameCamera = () => {
    // Step back and look up a little while a can is open, to make room for the soda
    camera.position.set(0, 2.5 + zoom * 0.5, distance * (1 + zoom * 0.16))
    camera.lookAt(0, -0.12 + zoom * 0.5, 0)
  }

  let selected = options.initial
  let orbit = -selected * STEP
  let orbitTarget = orbit
  let spread = 3
  let tilt = REST_TILT
  let tiltTarget = REST_TILT
  let touched = options.reducedMotion
  let active = false
  let frame = 0
  let last = 0
  let clock = 0

  const place = () => {
    cans.forEach((can, i) => {
      const a = orbit + i * STEP
      can.group.position.set((Math.sin(a) / Math.sin(STEP)) * spread, 0, (Math.cos(a) - 1) * 1.5)
      const front = i === selected
      const sway = touched || !front ? 0 : Math.sin(clock * 0.8) * 0.45
      can.spin.rotation.y = can.angle + sway
      can.tilt.rotation.x = front ? tilt : REST_TILT
      // The tab levers up, then settles back once the lid has given way
      can.tab.rotation.x = Math.sin(Math.min(can.open * 1.15, 1) * Math.PI * 0.9) * 0.95
      const hole = THREE.MathUtils.clamp((can.open - 0.4) / 0.4, 0, 1)
      can.hole.visible = hole > 0
      can.hole.scale.set(0.27 * hole + 0.001, 1, 0.23 * hole + 0.001)
    })
    frameCamera()
  }

  const tick = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    clock += dt
    const ease = options.reducedMotion ? 1 : 1 - Math.exp(-dt * 6)
    orbit += (orbitTarget - orbit) * ease
    tilt += (tiltTarget - tilt) * ease
    let moving = Math.abs(orbitTarget - orbit) > 0.0005 || Math.abs(tiltTarget - tilt) > 0.0005
    const zoomTarget = isOpen ? 1 : 0
    zoom += (zoomTarget - zoom) * ease
    if (Math.abs(zoomTarget - zoom) > 0.0005) moving = true
    cans.forEach((can, i) => {
      const goal = isOpen && i === selected ? 1 : 0
      if (can.open !== goal) {
        can.open = options.reducedMotion ? goal : THREE.MathUtils.clamp(can.open + Math.sign(goal - can.open) * dt * 1.7, 0, 1)
        moving = true
      }
    })
    for (const can of cans) {
      if (can.target !== null) {
        can.angle += (can.target - can.angle) * ease
        if (Math.abs(can.target - can.angle) < 0.001) can.target = null
        moving = true
      } else if (!drag && Math.abs(can.velocity) > 0.01) {
        can.angle += can.velocity * dt
        can.velocity *= Math.exp(-dt * 2.6)
        moving = true
      }
    }
    place()
    if (isOpen) {
      const can = cans[selected]
      can.spin.updateWorldMatrix(true, false)
      can.spin.localToWorld(mouth.copy(MOUTH))
      if (!poured && can.open > 0.5) {
        poured = true
        if (!options.reducedMotion) fountain.start(SODA[selected][0], SODA[selected][1])
      }
      if (fountain.update(dt, mouth)) moving = true
    }
    renderer.render(scene, camera)
    frame = active && (moving || drag || !touched) ? requestAnimationFrame(tick) : 0
  }
  const wake = () => {
    if (frame || !active) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  /** Freeze the idle sway where it is, so taking over never makes the can jump. */
  const takeOver = () => {
    if (touched) return
    cans[selected].angle = cans[selected].spin.rotation.y
    touched = true
  }

  const setOpen = (open: boolean) => {
    if (open === isOpen) return
    takeOver()
    isOpen = open
    poured = false
    fountain.stop()
    tiltTarget = open ? OPEN_TILT : REST_TILT
    if (open) {
      const can = cans[selected]
      can.velocity = 0
      can.target = Math.round(can.angle / (Math.PI * 2)) * Math.PI * 2
    }
    options.onOpenChange(open)
    wake()
  }

  const select = (index: number) => {
    takeOver()
    if (index !== selected) setOpen(false)
    let delta = (-index * STEP - orbitTarget) % (Math.PI * 2)
    if (delta > Math.PI) delta -= Math.PI * 2
    if (delta < -Math.PI) delta += Math.PI * 2
    orbitTarget += delta
    if (index !== selected) {
      // Every can turns its name back to the front as the group moves round
      for (const can of cans) {
        can.velocity = 0
        can.target = Math.round(can.angle / (Math.PI * 2)) * Math.PI * 2
      }
    }
    selected = index
    options.onSelect(index)
    wake()
  }

  const turn = (direction: 1 | -1) => {
    takeOver()
    const can = cans[selected]
    can.velocity = 0
    can.target = (can.target ?? can.angle) + direction * (Math.PI / 3)
    wake()
  }

  let drag: { id: number; index: number; x: number; y: number; moved: number; time: number } | null = null
  const ray = new THREE.Raycaster()
  const hit = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect()
    ray.setFromCamera(new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), camera)
    const first = ray.intersectObjects(cans.map(c => c.body))[0]
    return first ? cans.findIndex(c => c.body === first.object) : -1
  }
  const down = (e: PointerEvent) => {
    if (drag || e.button !== 0) return
    const index = hit(e)
    takeOver()
    drag = { id: e.pointerId, index: index < 0 ? selected : index, x: e.clientX, y: e.clientY, moved: 0, time: performance.now() }
    cans[drag.index].target = null
    cans[drag.index].velocity = 0
    canvas.setPointerCapture(e.pointerId)
    canvas.style.cursor = 'grabbing'
    wake()
  }
  const move = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return
    const dx = e.clientX - drag.x
    const dy = e.clientY - drag.y
    const now = performance.now()
    const can = cans[drag.index]
    can.angle += dx * 0.011
    can.velocity = THREE.MathUtils.clamp((dx * 0.011) / Math.max((now - drag.time) / 1000, 0.008), -9, 9)
    if (e.pointerType === 'mouse') tiltTarget = THREE.MathUtils.clamp(tiltTarget + dy * 0.004, -0.2, 0.55)
    drag.moved += Math.abs(dx) + Math.abs(dy)
    drag.x = e.clientX
    drag.y = e.clientY
    drag.time = now
  }
  const up = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return
    const { index, moved, time } = drag
    drag = null
    canvas.style.cursor = 'grab'
    tiltTarget = isOpen ? OPEN_TILT : REST_TILT
    if (options.reducedMotion || performance.now() - time > 80) cans[index].velocity = 0
    if (e.type === 'pointerup' && moved < 6 && index !== selected) select(index)
    wake()
  }
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    // Distance at which the front can fills about four fifths of the height, or three quarters of a narrow width
    const slope = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    distance = Math.max(5.9 / (2 * slope), 3.3 / (2 * slope * camera.aspect)) + 1.2
    camera.updateProjectionMatrix()
    spread = THREE.MathUtils.clamp(slope * distance * camera.aspect * 0.66, 2, 3.3)
    place()
    renderer.render(scene, camera)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()

  return {
    select,
    turn,
    setOpen,
    setActive(next) {
      active = next
      if (next) wake()
      else {
        cancelAnimationFrame(frame)
        frame = 0
      }
    },
    dispose() {
      cancelAnimationFrame(frame)
      active = false
      observer.disconnect()
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      cans.forEach(c => c.body.material.dispose())
      scene.traverse(o => { if (o instanceof THREE.InstancedMesh) { o.geometry.dispose(); o.dispose() } })
      fountain.dispose()
      labels.forEach(t => t.dispose())
      Object.values(shapes).forEach(g => g.dispose())
      ;[metal, tabMetal, water, dark, shadowMaterial, shadowMap, environment].forEach(x => x.dispose())
      renderer.dispose()
    },
  }
}
