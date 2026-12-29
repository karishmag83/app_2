import * as THREE from 'three'

const COUNT = 1500
const FOAM = 190
const GRAVITY = 6.5
const FLOW_SECONDS = 4.2
const FLOOR = -2.36

/** A small burst of soda from the opened can: droplets that rise, arc and fall, and foam at the mouth. */
export function createFountain(scene: THREE.Scene) {
  const material = new THREE.MeshPhysicalMaterial({ roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.68, emissiveIntensity: 0.28 })
  const foamMaterial = new THREE.MeshStandardMaterial({ roughness: 0.4, emissiveIntensity: 0.35 })
  const sphere = new THREE.SphereGeometry(1, 10, 7)
  const drops = new THREE.InstancedMesh(sphere, material, COUNT)
  const foam = new THREE.InstancedMesh(sphere, foamMaterial, FOAM)
  drops.frustumCulled = foam.frustumCulled = false
  drops.visible = foam.visible = false
  scene.add(drops, foam)

  const pool = Array.from({ length: COUNT }, () => ({ position: new THREE.Vector3(), velocity: new THREE.Vector3(), size: 0, alive: false }))
  const bubbles = Array.from({ length: FOAM }, () => {
    const angle = Math.random() * Math.PI * 2
    const reach = Math.sqrt(Math.random())
    return { x: Math.cos(angle) * reach * 0.25, z: Math.sin(angle) * reach * 0.21, lift: (1 - reach * reach) * 0.07, size: 0.014 + Math.random() ** 2 * 0.026, phase: Math.random() * 6 }
  })
  const item = new THREE.Object3D()
  const up = new THREE.Vector3(0, 1, 0)
  const heading = new THREE.Vector3()
  let time = Infinity
  let owed = 0

  const stop = () => {
    time = Infinity
    drops.visible = foam.visible = false
    pool.forEach(p => { p.alive = false })
  }

  return {
    start(color: string, foamColor: string) {
      material.color.set(color)
      foamMaterial.color.set(foamColor)
      material.emissive.set(color)
      foamMaterial.emissive.set(foamColor)
      time = 0
      owed = 0
      drops.visible = foam.visible = true
    },
    stop,
    /** Advances the soda; `mouth` is the opening in world space. Returns whether anything still moves. */
    update(dt: number, mouth: THREE.Vector3) {
      if (time === Infinity) return false
      time = Math.min(time + dt, FLOW_SECONDS + 60)
      // A quick burst first, then a softer fizz that dies away
      const flow = Math.max(0, 1 - time / FLOW_SECONDS)
      owed += dt * 900 * flow
      const speed = 2.1 + 2.3 * flow ** 1.4
      let alive = 0
      pool.forEach((p, i) => {
        if (!p.alive && owed >= 1) {
          owed--
          const angle = Math.random() * Math.PI * 2
          // Most of it is a tight jet; the rest sprays outwards in finer drops
          const jet = Math.random() < 0.6
          const spread = jet ? Math.random() * 0.22 : 0.2 + Math.random() * 0.75
          const start = jet ? 0.05 : 0.12
          p.position.set(mouth.x + Math.cos(angle) * start, mouth.y, mouth.z + Math.sin(angle) * start)
          p.velocity.set(Math.cos(angle) * spread, speed * (jet ? 0.72 + Math.random() * 0.28 : 0.45 + Math.random() * 0.45), Math.sin(angle) * spread)
          p.size = (jet ? 0.011 : 0.007) + Math.random() ** 4 * 0.026
          p.alive = true
        }
        if (p.alive) {
          p.velocity.y -= GRAVITY * dt
          p.position.addScaledVector(p.velocity, dt)
          const overCan = Math.hypot(p.position.x, p.position.z) < 1.18
          if (p.velocity.y < 0 && p.position.y < (overCan ? mouth.y - 0.05 : FLOOR)) p.alive = false
        }
        if (p.alive) {
          alive++
          item.position.copy(p.position)
          item.quaternion.setFromUnitVectors(up, heading.copy(p.velocity).normalize())
          item.scale.set(p.size, p.size * (1 + Math.min(p.velocity.length() * 0.55, 2.2)), p.size)
        } else {
          item.scale.setScalar(0)
        }
        item.updateMatrix()
        drops.setMatrixAt(i, item.matrix)
      })
      item.quaternion.identity()
      const swell = Math.min(time * 2.5, 1) * (0.75 + 0.25 * flow)
      bubbles.forEach((b, i) => {
        item.position.set(mouth.x + b.x, mouth.y + (b.lift + Math.sin(time * 5 + b.phase) * 0.012 * flow) * swell, mouth.z + b.z)
        item.scale.setScalar(b.size * swell)
        item.updateMatrix()
        foam.setMatrixAt(i, item.matrix)
      })
      drops.instanceMatrix.needsUpdate = foam.instanceMatrix.needsUpdate = true
      if (flow === 0 && alive === 0) {
        drops.visible = false
        return false // the foam stays, and keeps following the can when it is turned
      }
      return true
    },
    dispose() {
      sphere.dispose()
      material.dispose()
      foamMaterial.dispose()
    },
  }
}
