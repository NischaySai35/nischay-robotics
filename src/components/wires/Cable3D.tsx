// REUSE-CHECKED: Canvas|3d viewer|OrbitControls -> PrintScene shows uploaded parts on a print bed; this shows the cable being ordered. Loaded only when the cable builder opens.

import { useEffect, useRef } from 'react'
import { Box3, PerspectiveCamera, Vector3 } from 'three'
import type { Group } from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { buildCable, dispose } from '@/components/wires/plugModels'
import type { CableLook } from '@/components/wires/plugModels'
import { makeStudio } from '@/components/wires/studio'

type Stage = { set: (look: CableLook) => void; close: () => void }

function openStage(box: HTMLElement, onLost: () => void): Stage {
  const studio = makeStudio()
  const { renderer, scene } = studio
  const canvas = renderer.domElement
  box.append(canvas)
  canvas.style.cssText = 'display:block;width:100%;height:100%;cursor:grab'
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))

  const camera = new PerspectiveCamera(24, 2, 1, 4000)
  camera.position.set(0, 1, 0.95)
  const controls = new OrbitControls(camera, canvas)
  controls.enableZoom = false
  controls.enablePan = false
  // Stay above the table.
  controls.maxPolarAngle = Math.PI * 0.46
  // Phones: swipe sideways to turn, up and down still scrolls the page.
  canvas.style.touchAction = 'pan-y'

  let cable: Group | null = null
  const bounds = new Box3()
  let waiting = 0
  const draw = () => {
    waiting ||= requestAnimationFrame(() => {
      waiting = 0
      renderer.render(scene, camera)
    })
  }
  /** Keep the direction the customer turned to; step back until the whole cable fits. */
  let fitting = false
  const fit = () => {
    if (!cable || fitting) return
    fitting = true
    const dir = camera.position.clone().sub(controls.target).normalize()
    bounds.getCenter(controls.target)
    const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new Vector3(i & 1 ? bounds.max.x : bounds.min.x, i & 2 ? bounds.max.y : bounds.min.y, i & 4 ? bounds.max.z : bounds.min.z))
    for (let d = 15; d < 3000; d *= 1.01) {
      camera.position.copy(controls.target).addScaledVector(dir, d)
      camera.lookAt(controls.target)
      camera.updateMatrixWorld()
      if (corners.every((c) => ((p) => Math.abs(p.x) < 0.94 && Math.abs(p.y) < 0.9 && p.z < 1)(c.clone().project(camera)))) break
    }
    controls.update()
    fitting = false
    draw()
  }
  // Turned end-on the cable looks longer, so fit again while turning.
  controls.addEventListener('change', fit)

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = box
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    fit()
  }
  const watch = new ResizeObserver(resize)
  watch.observe(box)
  canvas.addEventListener('webglcontextlost', onLost)

  return {
    set(look) {
      if (cable) {
        scene.remove(cable)
        dispose(cable)
      }
      cable = buildCable(look)
      studio.show(cable)
      cable.updateMatrixWorld(true)
      bounds.setFromObject(cable)
      studio.light(bounds.max.x - bounds.min.x)
      fit()
    },
    close() {
      cancelAnimationFrame(waiting)
      watch.disconnect()
      canvas.removeEventListener('webglcontextlost', onLost)
      controls.dispose()
      if (cable) dispose(cable)
      studio.close()
      canvas.remove()
    },
  }
}

/** The cable in 3D. Drag to turn it. Calls onFail when this device cannot draw it. */
export default function Cable3D({ look, label, onFail }: { look: CableLook; label: string; onFail: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const stage = useRef<Stage | null>(null)
  const fail = useRef(onFail)
  const key = JSON.stringify(look)

  useEffect(() => {
    try {
      stage.current = openStage(box.current!, () => fail.current())
    } catch {
      fail.current()
    }
    return () => {
      stage.current?.close()
      stage.current = null
    }
  }, [])

  useEffect(() => {
    stage.current?.set(JSON.parse(key) as CableLook)
  }, [key])

  return <div ref={box} role="img" aria-label={label} className="h-full w-full overflow-hidden" />
}
