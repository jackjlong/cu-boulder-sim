import type { Shapes } from "../interiors/collider.ts";
import type { Kit } from "./kit.ts";
import type { P2, P3 } from "./plan.ts";

// The paved courts between Champions, the club and the practice hall, and the walk along the club. Levels and edges are from the
// 2020 scan, paving and planting from CHMP-champions-aerial-ne. The number of steps follows from the levels.

type Area = readonly [west: number, east: number, north: number, south: number];
type Court = { area: Area; y: number; mat: string };
export const courts: Court[] = [
  { area: [446, 478, -161.8, -137], y: -12.7, mat: "plaza" },
  { area: [446, 462, -170.3, -161.8], y: -12.7, mat: "plaza" },
  { area: [468.4, 478, -176, -161.8], y: -12.7, mat: "plaza" },
  { area: [446, 468.4, -178.2, -170.3], y: -15.4, mat: "plaza" },
  { area: [461.6, 469.1, -182, -178.2], y: -15.4, mat: "plaza" },
  { area: [446, 455.6, -186, -178.2], y: -18, mat: "plaza" },
  { area: [446, 469.1, -204, -190], y: -20.3, mat: "paving" },
  { area: [461, 469.1, -190, -182], y: -20.3, mat: "paving" },
];
/** Flights and landings in one line, from the top. `way` is the side they fall to. */
type Stair = { area: Area; way: "n" | "e" | "w"; line: [along: number, y: number][] };
export const stairs: Stair[] = [
  { area: [462, 468.4, -171.6, -161.8], way: "n", line: [[-161.8, -12.7], [-165.2, -14.1], [-168.4, -14.1], [-171.6, -15.4]] },
  { area: [455.2, 461.6, -182, -178.2], way: "w", line: [[461.6, -15.4], [459.2, -16.7], [457.8, -16.7], [455.2, -18]] },
  { area: [455.6, 461, -186, -182], way: "e", line: [[455.6, -18], [461, -20.3]] },
];
const bed = { area: [446.2, 461, -190, -186] as Area, y: -19.05 };
/** Edges people could fall over, with a rail: height, then points. */
const edges: [y: number, line: P2[]][] = [
  [-12.7, [[448.2, -170.2], [461.9, -170.2], [461.9, -161.9]]],
  [-12.7, [[468.5, -161.9], [468.5, -175.9]]],
  [-15.4, [[448.2, -178.1], [461.7, -178.1]]],
  [-15.4, [[461.7, -181.9], [469, -181.9]]],
  [-18, [[448.2, -185.9], [455.6, -185.9]]],
];

const inside = ([w, e, n, s]: Area, x: number, z: number, by: number) => x > w - by && x < e + by && z > n - by && z < s + by;
/** Highest the ground may stand near the courts, so that it stays below every level within one step of its grid. */
export function courtLimit(x: number, z: number) {
  let most = Infinity;
  for (const { area, y } of courts) if (inside(area, x, z, 3)) most = Math.min(most, y - 0.12);
  for (const { area, line } of stairs) if (inside(area, x, z, 1)) most = Math.min(most, line.at(-1)![1] - 0.12);
  return most;
}

export function plaza(kit: Kit, ground: (x: number, z: number) => number) {
  const ring = ([w, e, n, s]: Area): P2[] => [[w, s], [e, s], [e, n], [w, n]];
  // Walls and steps go down to the lowest court.
  for (const { area, y, mat } of courts) kit.plate(mat, ring(area), y, y - 5.2, "sandstone");
  for (const { area: [w, e, n, s], way, line } of stairs)
    for (let i = 1; i < line.length; i++) {
      const [[a, ya], [b, yb]] = [line[i - 1], line[i]];
      const foot = line.at(-1)![1] - 2.8;
      const count = kit.far || ya === yb ? 1 : Math.round((ya - yb) / 0.165);
      for (let k = 0; k < count; k++) {
        const [p, q] = [a + ((b - a) * k) / count, a + ((b - a) * (k + 1)) / count];
        const y = kit.far && ya !== yb ? (ya + yb) / 2 : ya + ((yb - ya) * (k + (ya === yb ? 0 : 1))) / count;
        if (way === "n") kit.box("step", (w + e) / 2, (p + q) / 2, foot, y, e - w, Math.abs(q - p), 0, "b");
        else kit.box("step", (p + q) / 2, (n + s) / 2, foot, y, Math.abs(q - p), s - n, 0, "b");
      }
      const at = (t: number, y: number, side: number): P3 => (way === "n" ? [side < 0 ? w + 0.12 : e - 0.12, y, t] : [t, y, side < 0 ? n + 0.12 : s - 0.12]);
      for (const side of [-1, 1]) kit.rail("black", [at(a, ya, side), at(b, yb, side)], { high: 0.95, mids: 1, gap: 1.4 });
    }
  for (const [y, line] of edges) {
    kit.rail("black", line.map(([x, z]): P3 => [x, y, z]), { high: 1.07, mids: 4, gap: 1.8 });
    for (let i = 1; i < line.length; i++) kit.bar("precast", [line[i - 1][0], y + 0.04, line[i - 1][1]], [line[i][0], y + 0.04, line[i][1]], 0.34, 0.14);
  }
  // Planting between the landing and the lower court.
  kit.plate("precast", ring(bed.area), bed.y, bed.y - 2, "sandstone");
  const [w, e, n, s] = bed.area;
  kit.plate("mulch", ring([w + 0.3, e - 0.3, n + 0.3, s - 0.3]), bed.y + 0.05);
  walkByClub(kit, ground);
}

/** Pale walk with brick panels and a planted strip. It lies on the triangles of the drawn ground, 3 m apart, so nothing pokes through. */
function walkByClub(kit: Kit, ground: (x: number, z: number) => number) {
  const p = (x: number, z: number): P3 => [x, ground(x, z) + 0.035, z];
  const cell = (mat: string, x: number, z: number) => {
    kit.tri(mat, p(x, z), p(x, z + 3), p(x + 3, z));
    kit.tri(mat, p(x + 3, z + 3), p(x + 3, z), p(x, z + 3));
  };
  for (let z = -138; z < 15; z += 3) {
    const k = Math.round(z / 3);
    for (const x of [450, 453]) cell("plaza", x, z);
    cell(z < -90 || k % 2 ? "plaza" : "paving", 456, z);
    if (z < -90) cell("plaza", 459, z);
    // Beds with gaps to cross them. North of the middle bay they are single squares.
    const planted = z < -90 ? k % 3 === 0 : ((k % 5) + 5) % 5 < 4;
    cell(planted ? "mulch" : "plaza", z < -90 ? 462 : 459, z);
  }
}

/** What carries and stops the walker in the courts. Rails are too high for a jump, which would end behind the walls or in the planting bed. */
export function plazaShapes(s: Shapes) {
  const rails = [["wall", 1], ["block", 1.7]] as const;
  for (const { area: [w, e, n, so], y } of courts) s.face("floor", [[w, y, so], [e, y, so], [e, y, n], [w, y, n]]);
  for (const { area: [w, e, n, so], way, line } of stairs)
    for (let i = 1; i < line.length; i++) {
      const [[a, ya], [b, yb]] = [line[i - 1], line[i]];
      const at = (t: number, y: number, side: number): P3 => (way === "n" ? [side < 0 ? w : e, y, t] : [t, y, side < 0 ? n : so]);
      s.face("floor", [at(a, ya, -1), at(a, ya, 1), at(b, yb, 1), at(b, yb, -1)]);
      const low = line.at(-1)![1] - 0.3;
      for (const side of [-1, 1]) for (const [stop, high] of rails) s.face(stop, [at(a, low, side), at(b, low, side), at(b, yb + high, side), at(a, ya + high, side)]);
    }
  // Down to the lower court, or a way leads in under the landing above it.
  for (const [y, line] of edges) for (const [stop, high] of rails) s.fence(stop, line.map(([x, z]): P3 => [x, y - 5.6, z]), 5.6 + high);
  s.fence("wall", [[461, -21, -182], [461.7, -21, -181.9]], 5.6);
  // The practice hall, which stands south of its survey outline.
  s.fence("wall", [[468.4, -21, -176], [478, -21, -176]], 13);
  const [w, e, n, so] = bed.area;
  s.box("wall", w, e, -21, bed.y + 1, n, so);
}
