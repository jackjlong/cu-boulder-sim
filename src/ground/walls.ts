import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh } from "three";
import low from "./low.json" with { type: "json" };
import { concrete, limestone, metal, plain, sandstone } from "../surfaces/index.ts";
import type { Elevation, Ring, Site } from "../site.ts";
import { buildCourts, courtRooms, courtSteps, courtStops, walkCourts, type Heaps } from "./courts.ts";

// Walls and steps outdoors that belong to no hall. Retaining walls stand where the scan drops from one level to the
// other. Garden walls and flights of steps come from the scan too, through scripts/ground/measure_low.py. Thickness,
// stone, caps and rails are plain guesses.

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
  // Regent Drive climbs above the service road beside it, north of Fiske. West of the wall people cross the street over the bank.
  {
    line: [
      [589.5, 536.5, -4.65], [595.9, 534.3, -4.75], [600.5, 532.5, -4.95], [610.8, 528.7, -5.4], [620.1, 524.5, -5.85], [630.7, 518.4, -6.4], [640.4, 511.1, -7], [654.1, 499.7, -7.9], [657.1, 497.3, -8.1],
    ],
    foot: -9.2, thick: 1.4, rail: true,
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
/** Garden walls: campus sandstone under a pale cap. */
const garden: Spot[][] = low.walls.map(([ax, az, bx, bz, ya, yb]) => {
  const k = 0.12 / Math.hypot(bx - ax, bz - az);
  return [[ax - (bx - ax) * k, az - (bz - az) * k, ya], [bx + (bx - ax) * k, bz + (bz - az) * k, yb]];
});
const GARDEN = 0.42;
/** Flights of steps from the scan. Macky draws its red front stair itself. */
export const flights = low.steps.filter(([ax, az, bx, bz]) => Math.hypot((ax + bx) / 2 + 162.6, (az + bz) / 2 + 107.7) > 0.5);

/** One flight as steps of about 15 cm, each a block that reaches down into the slope. */
function flight([ax, az, bx, bz, ya, yb, wide]: number[], ground: Elevation, stone: number[], steel: number[]) {
  // From the top down.
  if (yb > ya) [ax, az, ya, bx, bz, yb] = [bx, bz, yb, ax, az, ya];
  const long = Math.hypot(bx - ax, bz - az);
  const [dx, dz] = [(bx - ax) / long, (bz - az) / long];
  const count = Math.max(2, Math.round((ya - yb) / 0.155));
  const half = wide / 2;
  const at = (along: number, side: number, y: number) => [ax + dx * along - dz * side, y, az + dz * along + dx * side] as const;
  const quad = (a: readonly number[], b: readonly number[], c: readonly number[], d: readonly number[]) => stone.push(...a, ...b, ...c, ...c, ...b, ...d);
  for (let i = 0; i < count; i++) {
    const [from, to] = [(long * i) / count, (long * (i + 1)) / count];
    const y = ya - ((ya - yb) * i) / count;
    const foot = Math.min(y, ground(ax + dx * to, az + dz * to)) - 0.35;
    quad(at(from, -half, y), at(from, half, y), at(to, -half, y), at(to, half, y));
    quad(at(to, -half, y), at(to, half, y), at(to, -half, foot), at(to, half, foot));
    for (const side of [-half, half]) quad(at(from, side, y), at(to, side, y), at(from, side, foot), at(to, side, foot));
  }
  if (ya - yb < 0.7) return;
  for (const side of [-half + 0.08, half - 0.08]) {
    const [x0, , z0] = at(-0.25, side, 0),
      [x1, , z1] = at(long + 0.25, side, 0);
    const line: Spot[] = [[x0, z0, ya], [x1, z1, yb]];
    strip([[-0.022, 0.86], [-0.022, 0.905], [0.022, 0.905], [0.022, 0.86], [-0.022, 0.86]], line, steel);
    const posts = Math.max(1, Math.ceil(long / 1.7));
    for (let k = 0; k <= posts; k++) {
      const [x, y, z] = at((long * k) / posts, side, ya - ((ya - yb) * k) / posts);
      const r = 0.02;
      for (const [p, q] of [[[-r, -r], [r, -r]], [[r, -r], [r, r]], [[r, r], [-r, r]], [[-r, r], [-r, -r]]])
        steel.push(x + p[0], y - 0.2, z + p[1], x + p[0], y + 0.88, z + p[1], x + q[0], y - 0.2, z + q[1], x + q[0], y - 0.2, z + q[1], x + p[0], y + 0.88, z + p[1], x + q[0], y + 0.88, z + q[1]);
    }
  }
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
  // A piece that stands on paving may be a bench or a sign that was there on one day, so it stops nobody.
  low: [...walls, ...garden.map((line, i) => ({ line, foot: 0, thick: low.walls[i][8] ?? GARDEN })).filter((_, i) => low.walls[i][7] < 0.4)].flatMap(outline).concat(courtStops),
  walk: walkCourts,
  clear: [...courtRooms, ...walls.map(({ line }) => [Math.min(...line.map((p) => p[0])) - 1.5, Math.max(...line.map((p) => p[0])) + 1.5, Math.min(...line.map((p) => p[1])) - 1.5, Math.max(...line.map((p) => p[1])) + 1.5] as const)],
  build(ground) {
    const group = new Group();
    group.name = "ground-walls";
    const stone: number[] = [],
      cap: number[] = [],
      treads: number[] = [];
    const heaps: Heaps = { pale: [], timber: [], steel: [], roof: [], panel: [], yellow: [], blue: [], rubble: [], floor: [] };
    const { steel, rubble } = heaps;
    buildCourts(heaps, ground);
    garden.forEach((line, i) => {
      const foot = low.walls[i][6] - 0.5,
        h = (low.walls[i][8] ?? GARDEN) / 2;
      strip([[-h, foot, true], [-h, -0.09], [h, -0.09], [h, foot, true]], line, rubble);
      strip([[-h - 0.05, -0.09], [-h - 0.05, 0], [h + 0.05, 0], [h + 0.05, -0.09], [-h - 0.05, -0.09]], line, cap);
    });
    for (const steps of [...flights, ...courtSteps]) flight(steps, ground, treads, steel);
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
    group.add(mesh(rubble, sandstone({ side: DoubleSide })), mesh([...cap, ...heaps.pale], limestone({ side: DoubleSide })), mesh([...treads, ...heaps.floor], concrete({ boards: false, side: DoubleSide })), mesh(stone, concrete({ color: 0xc4b9a8, boards: false, side: DoubleSide })), mesh(steel, metal({ color: 0x4a4038, side: DoubleSide })));
    group.add(
      mesh(heaps.timber, plain({ color: 0x4a3a2c, side: DoubleSide })),
      mesh(heaps.roof, metal({ color: 0x9a9c9a, side: DoubleSide })),
      mesh(heaps.panel, metal({ color: 0x1d2c4a, side: DoubleSide })),
      mesh(heaps.yellow, plain({ color: 0xe0b83a, side: DoubleSide })),
      mesh(heaps.blue, plain({ color: 0x3f7fb5, side: DoubleSide })),
    );
    return { group };
  },
};
