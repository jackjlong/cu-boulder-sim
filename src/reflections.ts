import { PerspectiveCamera, type MeshStandardMaterial } from "three";
import type { Node } from "three/webgpu";
import { Fn, If, abs, cameraPosition, float, max, mix, normalWorld, positionWorld, pow, reflect, smoothstep, texture, vec2, vec3, vertexColor } from "three/tsl";
import type { CampusWorld } from "./campus.ts";
import { quadGlass } from "./halls/norlin.ts";
import { TONE_ONE } from "./kit/mesh.ts";
import { sideTarget, type createPipeline } from "./surfaces/index.ts";

type Glass = MeshStandardMaterial & { emissiveNode: Node<"vec3"> };

/** The quad seen once from Norlin's west windows. All the panes sample
 * this shared, stationary view along the camera's reflected ray. */
export function quadView(campus: CampusWorld, draw: ReturnType<typeof createPipeline>["drawTo"]) {
  // Every hall of the kit draws its windows with these three: one plain, two for the change to the far version.
  const glass = new Set<Glass>();
  campus.scene.traverse((child) => {
    const { material } = child as { material?: Glass };
    if (material?.name === "kit-glass") glass.add(material);
  });
  const target = sideTarget(768, 512);
  // A drawn picture cannot sample itself, so the glass holds this one while the quad is drawn.
  const blank = sideTarget(1, 1);
  const picture = texture(target.texture);
  const probe = new PerspectiveCamera(106, 1.5, 0.3, 14500);
  probe.position.set(-36.7, campus.elevationAt(-37, -1) + 4.2, -1);
  probe.rotation.y = Math.PI / 2;
  const [west, east, north, south] = quadGlass;
  for (const material of glass) {
    const plain = material.emissiveNode;
    // Over the sky and tree line that every window shares.
    material.emissiveNode = Fn(() => {
      const seen = vec3(plain).toVar();
      const { x, z } = positionWorld;
      If(x.greaterThan(west).and(x.lessThan(east)).and(z.greaterThan(north)).and(z.lessThan(south)).and(normalWorld.x.lessThan(-0.9)), () => {
        const ray = reflect(positionWorld.sub(cameraPosition).normalize(), normalWorld).toVar();
        const across = vec2(ray.z.div(-1.5), ray.y).div(max(0.05, ray.x.negate()).mul(2.654)).toVar();
        const edge = max(abs(across.x), abs(across.y));
        const strength = pow(float(1).sub(abs(ray.x)), 2)
          .mul(0.2)
          .add(0.14)
          .mul(float(1).sub(smoothstep(0.42, 0.5, edge)));
        // Row zero of a drawn picture is its top. A far window is only partly glass.
        const quad = picture.sample(vec2(across.x.add(0.5), float(0.5).sub(across.y))).level(float(0)).rgb;
        seen.assign(mix(seen, quad, strength.mul(1.7).min(1).mul(vertexColor().r.div(TONE_ONE))));
      });
      return seen;
    })() as unknown as Node<"vec3">;
  }
  function capture() {
    picture.value = blank.texture;
    draw(target, probe);
    picture.value = target.texture;
  }
  return { target, probe, capture };
}
