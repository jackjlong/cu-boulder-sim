import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh } from "three";
import { concrete, metal } from "../surfaces/index.ts";
import type { Ring, Site } from "../site.ts";

// Retaining walls that belong to no hall. The line is where the scan drops from one level to the other, the top is the
// ground behind it. Thickness, cap and guard rail are plain guesses.

type Spot = [x: number, z: number, top: number];
interface Wall {
  /** The low side is on the right of someone who walks along the line. */
  line: Spot[];
  foot: number;
  thick: number;
  rail?: boolean;
}
const walls: Wall[] = [
  // West yard of the East District Energy Plant.
  {
    line: [
      [933.6, 383.6, -9.05], [919, 383.6, -9.2], [915.4, 379.6, -9.4], [915.4, 374, -10.3], [915.4, 367, -11.35], [915.4, 362, -12.45],
      [915.4, 357, -13], [915.4, 352, -13.7], [915.4, 347.5, -14.7],
    ],
    foot: -15.7, thick: 1.1, rail: true,
  },
];

/** Points beside the line, with the corners joined. */
function beside(line: Spot[], by: number): Spot[] {
  return line.map(([x, z, y], i) => {
    const turn = (p: Spot, q: Spot) => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
    };
    const m = turn(line[Math.max(0, i - 1)], line[Math.max(1, i)]),
      n = turn(line[Math.min(line.length - 2, i)], line[Math.min(line.length - 1, i + 1)]);
    const k = by / (1 + m[0] * n[0] + m[1] * n[1]);
    return [x + (m[0] + n[0]) * k, z + (m[1] + n[1]) * k, y];
  });
}
type Corner = [by: number, up: number, fixed?: boolean];
/** A profile drawn along the line. A `fixed` corner has its own height, the others follow the top. */
function strip(profile: Corner[], line: Spot[], to: number[]) {
  const rows = profile.map(([by, up, fixed]) => beside(line, by).map(([x, z, y]) => [x, fixed ? up : y + up, z]));
  for (let k = 1; k < rows.length; k++)
    for (let i = 1; i < line.length; i++) for (const c of [rows[k - 1][i - 1], rows[k][i - 1], rows[k - 1][i], rows[k - 1][i], rows[k][i - 1], rows[k][i]]) to.push(...c);
  for (const end of [0, line.length - 1]) for (let k = 2; k < rows.length; k++) to.push(...rows[0][end], ...rows[k - 1][end], ...rows[k][end]);
}
const mesh = (position: number[], material: Mesh["material"]) => {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.computeVertexNormals();
  const out = new Mesh(geometry, material);
  out.castShadow = out.receiveShadow = true;
  return out;
};
const outline = ({ line, thick }: Wall): Ring[] => {
  const [a, b] = [beside(line, -thick / 2), beside(line, thick / 2)];
  return line.slice(1).map((_, i) => [a[i], a[i + 1], b[i + 1], b[i]].map(([x, z]) => ({ x, z })));
};

export const wallSite: Site = {
  name: "Ground walls",
  low: walls.flatMap(outline),
  clear: walls.map(({ line }) => [Math.min(...line.map((p) => p[0])) - 1.5, Math.max(...line.map((p) => p[0])) + 1.5, Math.min(...line.map((p) => p[1])) - 1.5, Math.max(...line.map((p) => p[1])) + 1.5] as const),
  build() {
    const group = new Group();
    group.name = "ground-walls";
    const stone: number[] = [],
      steel: number[] = [];
    for (const { line, foot, thick, rail } of walls) {
      const h = thick / 2;
      strip([[-h, foot, true], [-h, 0], [h, 0], [h, foot, true]], line, stone);
      if (!rail) continue;
      for (const up of [0.12, 0.4, 0.68, 0.96, 1.07]) {
        const r = up === 1.07 ? 0.03 : 0.012;
        strip([[-r, up - r], [-r, up + r], [r, up + r], [r, up - r], [-r, up - r]], line, steel);
      }
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1], line[i]];
        const parts = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.8);
        for (let k = i > 1 ? 1 : 0; k <= parts; k++) {
          const [x, z, y] = [0, 1, 2].map((n) => a[n] + ((b[n] - a[n]) * k) / parts);
          const r = 0.022;
          const c = [[-r, -r], [r, -r], [r, r], [-r, r], [-r, -r]];
          for (let n = 1; n < 5; n++) {
            const [p, q] = [c[n - 1], c[n]].map(([dx, dz]) => [x + dx, z + dz]);
            for (const [[u, v], up] of [[p, 0], [p, 1.07], [q, 0], [q, 0], [p, 1.07], [q, 1.07]] as const) steel.push(u, y + up, v);
          }
        }
      }
    }
    group.add(mesh(stone, concrete({ color: 0xc4b9a8, boards: false, side: DoubleSide })), mesh(steel, metal({ color: 0x4a4038, side: DoubleSide })));
    return { group };
  },
};
