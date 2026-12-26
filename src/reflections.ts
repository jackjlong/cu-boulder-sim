import { HalfFloatType, type Mesh, PerspectiveCamera, RenderTarget } from "three";
import type { Node, WebGPURenderer } from "three/webgpu";
import {
  Fn,
  abs,
  float,
  max,
  min,
  mix,
  normalWorld,
  pow,
  reflect,
  smoothstep,
  texture,
  vec2,
  vec3,
} from "three/tsl";
import { sightline } from "./atmosphere.ts";
import type { CampusWorld } from "./campus.ts";
import type { SurfaceMaterial } from "./surfaces.ts";

/** The quad seen once from the west-facing windows. All the panes sample
 * this shared, stationary view along the camera's reflected ray. */
export function quadView(renderer: WebGPURenderer, campus: CampusWorld) {
  const glass = campus.scene.getObjectByName("norlin-glass") as Mesh;
  const material = glass.material as SurfaceMaterial;
  const target = new RenderTarget(768, 512, { type: HalfFloatType });
  const probe = new PerspectiveCamera(106, 1.5, 0.3, 14500);
  probe.position.set(-36.7, campus.elevationAt(-37, -1) + 4.2, -1);
  probe.rotation.y = Math.PI / 2;
  const plain = material.emissiveNode as Node<"vec3">;
  // Over the painted sky that every window shares.
  material.emissiveNode = Fn(() => {
    const ray = reflect(sightline.normalize(), normalWorld).toVar();
    const across = vec2(ray.z.div(-1.5), ray.y).div(max(0.05, ray.x.negate()).mul(2.654)).toVar();
    const edge = max(abs(across.x), abs(across.y));
    const strength = pow(float(1).sub(abs(ray.x)), 2)
      .mul(0.2)
      .add(0.14)
      .mul(float(1).sub(smoothstep(0.42, 0.5, edge)));
    // Row zero of a drawn picture is its top.
    const quad = texture(target.texture, vec2(across.x.add(0.5), float(0.5).sub(across.y))).rgb;
    return mix(vec3(plain), quad, min(1, strength.mul(1.7)));
  })();
  /** The picture cannot sample itself, so the glass is left out of it. */
  function capture() {
    glass.visible = false;
    renderer.setRenderTarget(target);
    renderer.render(campus.scene, probe);
    renderer.setRenderTarget(null);
    glass.visible = true;
  }
  return { glass, target, probe, capture };
}
