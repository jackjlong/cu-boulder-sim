import { attribute, cameraPosition, cameraViewMatrix, cos, float, Fn, positionPrevious, sin, smoothstep, varying, vec2, vec3, vec4 } from "three/tsl";
import { BufferAttribute, BufferGeometry, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, type PerspectiveCamera } from "three/webgpu";
import type { F, V3 } from "./frame.ts";
import { SurfaceMaterial } from "./material.ts";
import { leaves } from "./trees/foliage.ts";
import type { Planting } from "./trees/forest.ts";
import { randomFrom } from "./trees/grow.ts";

// Leaves that have come down, on the lawns and walks round every broadleaf tree. How many is a guess from photographs of
// the quad in autumn: a few to the square metre under a turning crown, and stray ones under a green tree.

/** Leaves are drawn this far from the eye, in metres, and shrink away over the last third. */
const REACH = 40;
const MOST = 14000;
/** Numbers for one leaf: place and turn, then colour and size. */
const EACH = 8;

/** One leaf, a metre long: folded a little along the middle, with its tip and its edges curled up. */
function leafShape() {
  const spine = [[0, 0, -0.5], [0, -0.02, -0.16], [0, 0, 0.2], [0, 0.13, 0.5]];
  const sides = [[0.27, 0.1, -0.14], [0.21, 0.13, 0.2]];
  const points = [...spine, ...sides, ...sides.map(([x, y, z]) => [-x, y, z])].flat();
  const right = [0, 1, 4, 1, 5, 4, 1, 2, 5, 2, 3, 5];
  const index = [...right, ...right.map((i) => (i > 3 ? i + 2 : i)).reverse()];
  const shape = new BufferGeometry();
  shape.setAttribute("position", new BufferAttribute(new Float32Array(points), 3));
  shape.setIndex(index);
  shape.computeVertexNormals();
  return shape;
}

export type LitterOptions = {
  trees: Planting[];
  height: (x: number, z: number) => number;
  /** 0 to 1: whether grass grows there. A leaf lies on top of the blades. */
  cover: (x: number, z: number) => number;
  /** Where nothing can fall. */
  roofed?: (x: number, z: number) => boolean;
};

/** The leaves under one tree. The same tree always drops the same ones. */
export function fallen(tree: Planting, { height, cover, roofed }: Omit<LitterOptions, "trees">) {
  if (!["ash", "maple", "locust", "elm", "oak", "linden"].includes(tree.species)) return new Float32Array(0);
  const random = randomFrom(Math.abs(Math.round(tree.x * 31 + tree.z * 1709)) + 11);
  const crown = tree.radius ?? tree.height * 0.36;
  const turned = tree.turned ?? 0;
  const count = Math.min(700, Math.round(Math.PI * crown * crown * (1.8 + turned * 9)));
  const { summer, autumn } = leaves[tree.species];
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    // Thick below the crown and thin outside it, and carried a little east by the wind off the mountains.
    const away = crown * (0.12 + 1.55 * random() ** 1.3);
    const x = tree.x + Math.cos(angle) * away + random() * 1.2;
    const z = tree.z + Math.sin(angle) * away;
    const [turn, dry, light] = [random() * Math.PI * 2, random(), 0.65 + random() * 0.5];
    const size = (tree.species === "maple" || tree.species === "oak" ? 0.085 : 0.066) * (0.7 + random() * 0.6);
    if (roofed?.(x, z)) continue;
    // Some fall green, most gold, and those that have lain a while are brown.
    const tone = [0, 1, 2].map((k) => light * (dry < 0.12 ? summer[k] * 1.6 : dry < 0.6 ? autumn[k] * 0.8 : [0.21, 0.115, 0.05][k]));
    out.push(x, height(x, z) + (cover(x, z) > 0.5 ? 0.03 : 0.003), z, turn, ...tone, size);
  }
  return new Float32Array(out);
}

export function createLitter({ trees, ...ground }: LitterOptions) {
  const geometry = new InstancedBufferGeometry();
  const shape = leafShape();
  geometry.setIndex(shape.index);
  for (const name of ["position", "normal"]) geometry.setAttribute(name, shape.getAttribute(name));
  const place = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
  const look = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
  geometry.setAttribute("place", place);
  geometry.setAttribute("look", look);
  geometry.instanceCount = 0;

  const at = attribute<"vec4">("place", "vec4");
  const own = attribute<"vec4">("look", "vec4");
  const turn = at.w;
  // Every leaf leans its own way.
  const lean = vec2(sin(turn.mul(7.3)), cos(turn.mul(5.1))).mul(0.3);
  const spun = (v: V3) => vec3(v.x.mul(cos(turn)).sub(v.z.mul(sin(turn))), v.y, v.x.mul(sin(turn)).add(v.z.mul(cos(turn)))) as unknown as V3;
  const local = attribute<"vec3">("position", "vec3");
  const positionNode = Fn(() => {
    const size = own.w.mul(smoothstep(REACH, REACH * 0.66, at.xz.sub(cameraPosition.xz).length()));
    const tilted = vec3(local.x, local.y.add(local.x.mul(lean.x)).add(local.z.mul(lean.y)).add(0.12), local.z) as unknown as V3;
    const p = at.xyz.add(spun(tilted).mul(size));
    positionPrevious.assign(p);
    return p;
  })();
  const flat = attribute<"vec3">("normal", "vec3");
  const normal = varying(spun(vec3(flat.x.sub(lean.x), flat.y, flat.z.sub(lean.y)) as unknown as V3));
  const colorNode = varying(own.xyz) as unknown as V3;
  const material = new SurfaceMaterial("leaves", { name: "fallen-leaves", side: DoubleSide }, {
    colorNode,
    positionNode,
    normalNode: cameraViewMatrix.mul(vec4(normal.normalize(), 0)).xyz.normalize(),
    roughnessNode: float(0.75),
    throughNode: colorNode.mul(0.5) as V3,
    glareNode: float(0.4) as F,
  });
  const mesh = new Mesh(geometry, material);
  mesh.name = "fallen-leaves";
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;

  // Leaves are worked out for a tree when the eye first comes near it, a few trees a frame.
  const known = new Map<Planting, Float32Array>();
  const spot = { x: Infinity, z: Infinity };
  let waiting = false;
  return {
    mesh,
    update(camera: PerspectiveCamera) {
      const { x, z } = camera.position;
      const moved = Math.hypot(x - spot.x, z - spot.z);
      if (moved < 4 && !waiting) return;
      if (moved >= 4) Object.assign(spot, { x, z });
      const near = trees.filter((tree) => Math.hypot(tree.x - spot.x, tree.z - spot.z) < REACH + 10);
      let fresh = moved > 30 ? Infinity : 4;
      let count = 0;
      waiting = false;
      for (const tree of near) {
        let list = known.get(tree);
        if (!list) {
          if (fresh-- <= 0) {
            waiting = true;
            continue;
          }
          known.set(tree, (list = fallen(tree, ground)));
        }
        for (let i = 0; i < list.length && count < MOST; i += EACH) {
          if (Math.hypot(list[i] - spot.x, list[i + 2] - spot.z) > REACH + 4) continue;
          place.array.set(list.subarray(i, i + 4), count * 4);
          look.array.set(list.subarray(i + 4, i + 8), count++ * 4);
        }
      }
      geometry.instanceCount = count;
      mesh.visible = count > 0;
      for (const list of [place, look]) {
        list.clearUpdateRanges();
        list.addUpdateRange(0, count * 4);
        list.needsUpdate = true;
      }
    },
  };
}
