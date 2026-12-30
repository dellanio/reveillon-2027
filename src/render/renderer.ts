/** Adapted from fantastic-game-starter/src/render/renderer.ts for Wobble's GLSL passes. */
import * as THREE from 'three'
export function createRenderer(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({canvas, powerPreference:'high-performance',antialias:false})
  renderer.toneMapping=THREE.NoToneMapping // compositing pass applies exposure once
  return renderer
}
export function fitToWindow(renderer:THREE.WebGLRenderer,camera:THREE.PerspectiveCamera) {
  const w=innerWidth,h=innerHeight
  renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(2300000/(w*h))))
  renderer.setSize(w,h,false)
  camera.aspect=w/h
  camera.updateProjectionMatrix()
}
