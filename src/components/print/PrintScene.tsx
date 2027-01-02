// REUSE-CHECKED: Canvas|3d viewer|OrbitControls -> DropletField is a full-screen shader; this shows the customer's parts on the print bed.

import { useEffect, useMemo } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { BufferAttribute, BufferGeometry, Vector3 } from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { BED } from '@/content/print'
import type { Tri } from '@/lib/print/mesh'

export type Shown = { key: string; partId: string; mesh: Tri; lines?: Float32Array; hex: string; x: number; y: number; bed: number; dim: boolean }

const GAP = 30

const geometryCache = new WeakMap<Float32Array, BufferGeometry>()
function geometryOf(data: Float32Array, normals: boolean) {
  let g = geometryCache.get(data)
  if (!g) {
    g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(data, 3))
    if (normals) g.computeVertexNormals()
    geometryCache.set(data, g)
  }
  return g
}

/** Mouse: drag to turn. Phone: swipe sideways to turn, up and down still scrolls the page. */
function Controls({ beds, height, zoom }: { beds: number; height: number; zoom: number }) {
  const { camera, gl, invalidate, size } = useThree()
  const controls = useMemo(() => {
    const c = new OrbitControls(camera, gl.domElement)
    c.enableZoom = false
    c.enablePan = false
    c.maxPolarAngle = Math.PI * 0.55
    return c
  }, [camera, gl])

  useEffect(() => {
    gl.domElement.style.touchAction = 'pan-y'
    const draw = () => invalidate()
    controls.addEventListener('change', draw)
    return () => {
      controls.removeEventListener('change', draw)
      controls.dispose()
    }
  }, [controls, gl, invalidate])

  useEffect(() => {
    const wide = beds * BED + (beds - 1) * GAP
    const shape = Math.max(0.5, Math.min(1.35, size.width / size.height))
    const away = (Math.max(wide / shape, BED, height * 1.3) * (shape < 1.2 || beds > 1 ? 1.75 : 1.55) + 40) / zoom
    const from = new Vector3().subVectors(camera.position, controls.target)
    if (from.length() < 20) from.set(-0.35, -1, 0.75)
    // The front edge looks bigger, so aim a little in front of the middle.
    controls.target.set(0, -0.11 * BED, height * 0.35)
    camera.position.copy(controls.target).addScaledVector(from.normalize(), away)
    controls.update()
    invalidate()
  }, [beds, height, zoom, size.width, size.height, camera, controls, invalidate])
  return null
}

export default function PrintScene({ shown, beds, height, zoom, isDark, onPick }: { shown: readonly Shown[]; beds: number; height: number; zoom: number; isDark: boolean; onPick: (partId: string) => void }) {
  const at = (bed: number) => (bed - (beds - 1) / 2) * (BED + GAP)
  const line = isDark ? '#6d6a7a' : '#b9b4a8'
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ fov: 35, near: 1, far: 8000, up: [0, 0, 1], position: [0, 0, 1] }}
      onCreated={({ camera }) => camera.up.set(0, 0, 1)}
      role="img"
      aria-label="Your parts on the print bed"
    >
      <ambientLight intensity={1.1} />
      <directionalLight position={[-200, -300, 500]} intensity={2.1} />
      <directionalLight position={[300, 200, 200]} intensity={0.7} />
      <Controls beds={beds} height={height} zoom={zoom} />
      {Array.from({ length: beds }, (_, b) => (
        <group key={b} position={[at(b), 0, 0]}>
          <mesh position={[0, 0, -0.6]}>
            <planeGeometry args={[BED, BED]} />
            <meshBasicMaterial color={isDark ? '#23212c' : '#ece8df'} />
          </mesh>
          <gridHelper args={[BED, 9, line, line]} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.3]} />
        </group>
      ))}
      {shown.map((s) => (
        <group key={s.key} position={[at(s.bed) + s.x, s.y, 0]}>
          <mesh
            geometry={geometryOf(s.mesh, true)}
            dispose={null}
            onClick={(e) => {
              e.stopPropagation()
              if (e.delta < 6) onPick(s.partId)
            }}
          >
            <meshStandardMaterial color={s.hex} roughness={0.62} side={2} transparent={s.dim} opacity={s.dim ? 0.55 : 1} />
          </mesh>
          {s.lines && s.lines.length > 0 && (
            <lineSegments geometry={geometryOf(s.lines, false)} dispose={null}>
              <lineBasicMaterial color={isDark ? '#c9c4d6' : '#8d8798'} transparent opacity={0.45} />
            </lineSegments>
          )}
        </group>
      ))}
    </Canvas>
  )
}
