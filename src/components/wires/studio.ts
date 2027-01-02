// REUSE-CHECKED: RoomEnvironment|PMREM -> PrintScene uses two plain lamps; shiny metal and plastic need a room to reflect. Shared by the page and the picture script.

import { DirectionalLight, Mesh, NeutralToneMapping, PCFSoftShadowMap, PlaneGeometry, PMREMGenerator, Scene, ShadowMaterial, WebGLRenderer } from 'three'
import type { Object3D } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

/** A small photo studio: soft room light, one lamp with a shadow, and a table that shows only the shadow. */
export function makeStudio(canvas?: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.toneMapping = NeutralToneMapping
  renderer.toneMappingExposure = 1
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap
  const scene = new Scene()
  const maker = new PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const env = maker.fromScene(room, 0.03)
  scene.environment = env.texture
  scene.environmentIntensity = 0.55
  const lamp = new DirectionalLight('#fff8ee', 2)
  lamp.castShadow = true
  lamp.shadow.mapSize.set(2048, 2048)
  lamp.shadow.radius = 5
  lamp.shadow.normalBias = 0.04
  const table = new Mesh(new PlaneGeometry(600, 600), new ShadowMaterial({ opacity: 0.28 }))
  table.rotation.x = -Math.PI / 2
  table.receiveShadow = true
  scene.add(lamp, lamp.target, table)

  /** Point the lamp at something this many mm wide. */
  const light = (size: number) => {
    lamp.position.set(-size * 0.12, size * 0.9, size * 0.5)
    const c = lamp.shadow.camera
    c.left = c.bottom = -size * 0.62
    c.right = c.top = size * 0.62
    c.near = 0.1
    c.far = size * 2.5
    c.updateProjectionMatrix()
  }
  const close = () => {
    env.dispose()
    maker.dispose()
    table.geometry.dispose()
    table.material.dispose()
    lamp.shadow.map?.dispose()
    renderer.dispose()
  }
  return { renderer, scene, table, light, close, show: (o: Object3D) => scene.add(o) }
}
