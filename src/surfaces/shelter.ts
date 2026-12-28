import { cameraPosition, cos, float, Fn, fract, interleavedGradientNoise, mix, normalWorldGeometry, positionWorld, renderGroup, screenCoordinate, sin, smoothstep, texture, uniform, vec2 } from "three/tsl";
import { Color, DoubleSide, RedFormat, HalfFloatType, LinearFilter, MeshBasicNodeMaterial, NoBlending, OrthographicCamera, RenderTarget, Vector3, type Node, type NodeBuilder, type Object3D, type Scene, type WebGPURenderer } from "three/webgpu";
import type { F } from "./frame.ts";
import { isLeafy } from "./material.ts";
import { drawOnce } from "./once.ts";
import { frameTick } from "./softShadow.ts";

// How much open sky a point sees. A height picture taken once from straight above is enough to dim the fill light under
// porches, along the foot of walls and in narrow courts, where screen space shade cannot reach.

export const target = new RenderTarget(1, 1, { type: HalfFloatType, format: RedFormat, depthBuffer: true });
target.texture.minFilter = target.texture.magFilter = LinearFilter;
const corner = uniform(new Vector3(0, 0, 1)).setGroup(renderGroup);
const ready = uniform(0).setGroup(renderGroup);

// Materials cannot write numbers below zero, so heights are stored this much higher.
const LIFT = 100;
const DIRECTIONS = 4;
const RINGS = [0.9, 2.6, 7.5];

/** Height of the highest roof or ground over a point. */
export const topOver = (at: Node<"vec2">) => texture(target.texture, at.sub(corner.xy).div(corner.z)).level(float(0)).r.sub(LIFT) as F;

/** 1 in the open, falling to about 0.15 deep under cover. */
export const skyOpen = Fn((_none: unknown, builder: NodeBuilder) => {
  // Leaves carry the shade of their own crown, and they cover a pixel many times over.
  if (isLeafy(builder.material)) return float(1);
  const n = normalWorldGeometry;
  const p = positionWorld.add(n.mul(0.3)).toVar();
  const upright = smoothstep(0.8, 0.3, n.y.abs());
  const noise = fract(interleavedGradientNoise(screenCoordinate.xy).add(frameTick.mul(0.61803))).toVar();
  const top = (at: Node<"vec2">) => texture(target.texture, at.sub(corner.xy).div(corner.z)).level(float(0)).r.sub(LIFT);
  // The picture only shows the roof of a porch. Under one, light comes in below the edge: more under a high or shallow roof.
  const over = top(p.xz).sub(p.y).toVar();
  const under = smoothstep(0.6, 1.4, over).toVar();
  const open = float(0).toVar();
  for (let i = 0; i < DIRECTIONS; i++) {
    const angle = noise.add(i).mul((2 * Math.PI) / DIRECTIONS);
    const flat = vec2(cos(angle), sin(angle)).toVar();
    // A wall only sees the half in front of it.
    const side = flat.x.mul(n.x).add(flat.y.mul(n.z));
    flat.assign(mix(flat, flat.sub(vec2(n.x, n.z).mul(side.min(0).mul(2))), upright));
    const blocked = float(0).toVar();
    const below = float(0).toVar();
    for (const ring of RINGS) {
      const r = float(ring).mul(fract(noise.mul(7.3).add(i * 0.37)).mul(0.9).add(0.55)).toVar();
      const rise = top(p.xz.add(flat.mul(r))).sub(p.y).toVar();
      const steep = rise.div(rise.mul(rise).add(r.mul(r)).sqrt()).max(0);
      const shut = smoothstep(0.2, 1.0, rise).toVar();
      blocked.assign(blocked.max(steep.mul(shut)));
      // The roof ends about halfway between this ring and the one before.
      below.assign(below.max(float(1).sub(shut).mul(over.div(over.mul(over).add(r.mul(r).mul(0.5)).sqrt()))));
    }
    open.addAssign(mix(float(1).sub(blocked.mul(mix(blocked, float(1), upright))), below, under));
  }
  const far = smoothstep(260, 160, positionWorld.sub(cameraPosition).length());
  // Past the edge of the picture everything counts as open.
  const inside = positionWorld.xz.sub(corner.xy).div(corner.z).sub(0.5).abs();
  const known = smoothstep(0.5, 0.49, inside.x.max(inside.y));
  return mix(1, mix(0.15, 1, open.div(DIRECTIONS)), far.mul(ready).mul(known));
})() as F;

/** Take the height picture. `solids` are the buildings and ground; leave trees out. Call again after moving `centre`. */
export function surveySky(renderer: WebGPURenderer, scene: Scene, solids: Object3D[], centre: { x: number; z: number }, span = 400, size = 1024) {
  target.setSize(size, size);
  const camera = new OrthographicCamera(-span / 2, span / 2, span / 2, -span / 2, 1, 900);
  camera.position.set(centre.x, 500, centre.z);
  camera.up.set(0, 0, -1);
  camera.lookAt(centre.x, 0, centre.z);
  camera.updateMatrixWorld();
  const height = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false, blending: NoBlending });
  height.colorNode = positionWorld.yyy.add(LIFT);
  const shown = scene.children.map((child) => child.visible);
  for (const child of scene.children) child.visible = solids.includes(child);
  const before = { override: scene.overrideMaterial, target: renderer.getRenderTarget(), colour: renderer.getClearColor(new Color() as never).clone(), alpha: renderer.getClearAlpha(), shadows: renderer.shadowMap.enabled };
  scene.overrideMaterial = height;
  renderer.shadowMap.enabled = false;
  renderer.setClearColor(new Color(0, 0, 0), 1);
  drawOnce(renderer, target, scene, camera);
  renderer.setRenderTarget(before.target);
  renderer.setClearColor(before.colour, before.alpha);
  renderer.shadowMap.enabled = before.shadows;
  scene.overrideMaterial = before.override;
  scene.children.forEach((child, i) => (child.visible = shown[i]));
  corner.value.set(centre.x - span / 2, centre.z - span / 2, span);
  ready.value = 1;
}
