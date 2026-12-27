import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial } from "three";
import { breezeTime } from "../../breeze.ts";
import type { Props } from "../../site.ts";

/** The United States flag on a pole, moving with the same breeze as the trees. `at` is the hoist and `y` the top of the cloth. */
export function flag(at: readonly [x: number, z: number], y: number, long = 2.84, high = 1.52): Props {
  const [x0, z0] = at, across = 25, down = 13;
  const place: number[] = [], tint: number[] = [];
  const cloth = (t: number, v: number) => [x0 + t * long, y - v * high - 0.46 * t * t, z0 + 0.243 * Math.sin(t * 9 - v)];
  const quad = (points: number[][], color: readonly number[]) => {
    for (const i of [0, 1, 2, 0, 2, 3]) { place.push(...points[i]); tint.push(...color); }
  };
  const [blue, red, white] = [[0.014, 0.045, 0.136], [0.429, 0.023, 0.034], [0.896, 0.863, 0.737]];
  for (let j = 0; j < down; j++)
    for (let i = 0; i < across; i++)
      quad([cloth(i / across, j / down), cloth((i + 1) / across, j / down), cloth((i + 1) / across, (j + 1) / down), cloth(i / across, (j + 1) / down)], i < 10 && j < 7 ? blue : j % 2 ? white : red);
  // Fifty stars as small diamonds, on both sides of the cloth.
  for (let j = 0; j < 9; j++)
    for (let i = 0; i < 6 - (j % 2); i++) {
      const [x, h, z] = cloth((i + 0.5 + (j % 2) / 2) / 15, ((j + 0.5) * 7) / 117);
      for (const s of [-0.015, 0.015]) quad([[x - 0.035, h, z + s], [x, h - 0.035, z + s], [x + 0.035, h, z + s], [x, h + 0.035, z + s]], white);
    }
  const shape = new BufferGeometry(), points = new Float32BufferAttribute(place, 3);
  shape.setAttribute("position", points);
  shape.setAttribute("color", new Float32BufferAttribute(tint, 3));
  shape.computeVertexNormals();
  const mesh = new Mesh(shape, new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.8 }));
  mesh.castShadow = true;
  // The cloth never leaves its pole, so the outline of the still cloth with some room is enough to cull it.
  shape.computeBoundingSphere();
  shape.boundingSphere!.radius += 0.5;
  const group = new Group();
  group.name = "Old Main flag";
  group.add(mesh);
  let last = 0;
  return {
    group,
    cull: "none",
    animate: () => {
      const now = breezeTime.value;
      if (now === last) return;
      last = now;
      for (let i = 0; i < points.count; i++) {
        const t = (place[i * 3] - x0) / long, v = (y - place[i * 3 + 1] - 0.46 * t * t) / high, phase = 9 * t - v;
        points.setZ(i, place[i * 3 + 2] + 0.243 * t * (Math.sin(phase - 4.9 * now) - Math.sin(phase)) + 0.08 * t * Math.sin(4 * t - now * 2.2));
      }
      points.needsUpdate = true;
    },
  };
}
