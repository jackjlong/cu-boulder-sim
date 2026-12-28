import {
  block, blocks, box, facing, steps, turnedShaft, type Finish, type Frame, type Part, type Pt, type Sink, type Vec,
} from "../../kit/index.ts";
import { houseWalks } from "../../houseWalks.ts";
import type { Elevation } from "../../site.ts";
import { frontWalk } from "./frontWalk.ts";
import { slateWall, stepBrown } from "./alphaSigmaPhiTrim.ts";

// The raised terrace, both front flights and the walls along the sidewalk at 1019 14th Street. The scan gives the levels
// and the ends of the flights, and the front and north-corner photographs the coping and the painted rock.

export const terrace = { floor: 19.27, west: -372.9, east: -370, north: 303.3, south: 316.02 };
const door = 305.935, half = 1.465, edge = -370.5;
/** Foot of the upper flight, and top and foot of the flight at the sidewalk. */
const upper = 18.52, lower = { top: 18.17, foot: 17.58, from: -365.62, z: 305.9, half: 0.92 };

const rock = blocks({
  high: 0.15, long: 0.4, broken: true, gap: 0.013, rough: 1.4, vary: 0.12, joint: [0.12, 0.125, 0.135],
  mix: [{ color: [0.2, 0.212, 0.235], share: 5 }, { color: [0.235, 0.245, 0.262], share: 3 }, { color: [0.165, 0.178, 0.2], share: 2 }],
});
const coping = blocks({ high: 60, long: 90, gap: 0.0001, rough: 1.1, vary: 0, joint: [0.2, 0.05, 0.035], mix: [{ color: [0.36, 0.105, 0.075], share: 1 }] });

/** The survey smooths the terrace and flights into one slope. Lower it under what is built here. */
export const terraceGrade = (base: Elevation): Elevation => (x, z) => {
  const y = base(x, z);
  if (x > -374 && x < -369.1 && z > 303.5 && z < 315.8) return Math.min(y, 18.4);
  if (x >= -369.1 && x < -368.3 && z > 303.9 && z < 308) return Math.min(y, 18.42);
  if (x > -365.85 && x < -364.4 && Math.abs(z - lower.z) < 1.3) return Math.min(y, 17.6);
  return y;
};

/** A plastered wall on painted rock, under a rough red coping. */
function lowWall(sink: Sink, [x0, x1, z0, z1]: readonly [number, number, number, number], foot: number, top: number, sill = 19) {
  const f = facing((x0 + x1) / 2, 0, (z0 + z1) / 2, 180), u = (x1 - x0) / 2, w = (z1 - z0) / 2;
  const slab = (finish: Finish, more: number, y0: number, y1: number, bottom = false) =>
    block(sink, finish, f, [-u - more, u + more], [y0, y1], [-w - more, w + more], { back: true, bottom, top: finish === coping });
  slab(rock, 0.03, foot, Math.min(sill, top - 0.12));
  if (sill < top - 0.12) slab(slateWall, 0, sill, top - 0.12);
  if (sink.far) return slab(coping, 0.05, top - 0.12, top);
  // Broken stones of uneven length and thickness.
  const long = Math.max(x1 - x0, z1 - z0), along = x1 - x0 > z1 - z0, count = Math.max(1, Math.round(long / 1.05));
  let from = -0.05;
  for (let i = 0; i < count; i++) {
    const to = i === count - 1 ? long + 0.05 : ((i + 1 + 0.22 * Math.sin(i * 5.3)) * long) / count;
    const more = 0.05 + 0.014 * Math.sin(i * 7.7), y = top + 0.012 * Math.sin(i * 3.1);
    const [a, b, c, d] = along ? [x0 + from, x0 + to, z0 - more, z1 + more] : [x0 - more, x1 + more, z0 + from, z0 + to];
    const g = facing((a + b) / 2, 0, (c + d) / 2, 180), p = (b - a) / 2 - 0.0015, q = (d - c) / 2 - 0.0015;
    sink.tone = [1 + 0.1 * Math.sin(i * 2.9), 1, 1];
    // The upper edge is knocked off.
    block(sink, coping, g, [-p, p], [top - 0.12, y - 0.03], [-q, q], { back: true, top: false });
    const low = [[-p, q], [p, q], [p, -q], [-p, -q]].map(([s, t]) => g.at(s, y - 0.03, t)), high = [[-p + 0.02, q - 0.025], [p - 0.02, q - 0.025], [p - 0.02, -q + 0.025], [-p + 0.02, -q + 0.025]].map(([s, t]) => g.at(s, y, t));
    sink.face(coping, high, [0, 1, 0]);
    for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; sink.face(coping, [low[k], low[j], high[j], high[k]], [low[k][0] + low[j][0] - a - b, 0.05, low[k][2] + low[j][2] - c - d]); }
    from = to;
  }
  sink.tone = [1, 1, 1];
}

/** A round pipe through a list of points. */
export function pipe(sink: Sink, finish: Finish, points: readonly Vec[], r = 0.024) {
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]], d = b.map((v, k) => v - a[k]), long = Math.hypot(...d), [x, y, z] = d.map((v) => v / long);
    const flat = Math.hypot(x, z) || 1, side: Vec = Math.hypot(x, z) < 1e-3 ? [1, 0, 0] : [-z / flat, 0, x / flat];
    const up: Vec = [side[1] * z - side[2] * y, side[2] * x - side[0] * z, side[0] * y - side[1] * x];
    const spoke = (k: number): Vec => { const t = (k * Math.PI) / 4, c = Math.cos(t), s = Math.sin(t); return [0, 1, 2].map((n) => side[n] * c + up[n] * s) as unknown as Vec; };
    const rows = [a, b].map((p) => Array.from({ length: 9 }, (_, k): Vec => { const q = spoke(k); return [p[0] + q[0] * r, p[1] + q[1] * r, p[2] + q[2] * r]; }));
    const normals = [a, b].map(() => Array.from({ length: 9 }, (_, k) => spoke(k)));
    sink.skin(finish, rows, normals);
  }
}

const walk = houseWalks.find(({ house }) => house === "Alpha Sigma Phi")!;
export const frontYard: Part = (site) => {
  const { sink, step, low } = site, { floor, west, east, north, south } = terrace;
  // Floor of the terrace, and the upper flight with its brown paint.
  const slab = facing(west, 0, 0, 90);
  block(sink, "concrete", slab, [-south, -north], [floor - 0.2, floor], [0, edge - 0.36 - west], { bottom: false });
  step(box(west, edge, north, south), () => floor);
  const flight = steps({ at: [edge - 0.36, door], faces: "e", wide: half * 2, top: floor, landing: 0.36, bottom: upper, tread: 0.375, finish: stepBrown, cheeks: null, rails: null });
  flight(site);
  block(sink, "concrete", slab.shift(-door), [-half - 0.1, half + 0.1], [upper - 0.3, upper], [edge - west + 1.45, edge - west + 2.2], { bottom: false });
  step(box(edge + 1.4, edge + 2.2, door - half - 0.1, door + half + 0.1), () => upper);
  const walls = [
    [east - 0.6, east, door + half, south], [west + 0.02, east - 0.6, south - 0.45, south],
    [east - 0.6, east, north, door - half], [west + 0.02, east - 0.6, north, north + 0.42],
  ] as const;
  for (const wall of walls) {
    lowWall(sink, wall, 18.1, 19.92);
    low(box(...wall));
  }
  // Each side of the flight ends in a lower block, and the letter box stands on the north one.
  for (const [z0, z1] of [[door + half, door + half + 0.52], [door - half - 0.52, door - half]] as const) {
    lowWall(sink, [east, east + 0.68, z0, z1], 18.1, 19.42, 19.3);
    low(box(east, east + 0.68, z0, z1));
  }
  frontWalk({ ...walk, path: [[edge + 2.1, lower.z], [lower.from - 0.5, lower.z]] })(site);

  // The short flight at the sidewalk stands half a metre farther out than in the scan, where the game's ground meets it.
  steps({ at: [lower.from - 0.7, lower.z], faces: "e", wide: lower.half * 2, top: lower.top, landing: 0.7, bottom: lower.foot, tread: 0.31, riser: 0.143, cheeks: null, rails: null })(site);
  for (const [z0, z1, back] of [[lower.z + lower.half, 311.6, true], [301.6, lower.z - lower.half, false]] as const) {
    const f = facing(-364.33, 0, 0, 90), top = (z: number) => (z > 306 ? 18.32 : 18.16);
    block(sink, "concrete", f, [-z1, -z0], [17, top(z1)], [-0.2, 0], { back: true, bottom: false });
    low(box(-364.53, -364.33, z0, z1));
    // The walls turn back along both sides of the flight, and the south one again at its far end.
    const inner = back ? z0 : z1 - 0.18;
    block(sink, "concrete", f, [-inner - 0.18, -inner], [17, top(z1)], [-1.75, -0.2], { bottom: false });
    low(box(-366.1, -364.53, inner, inner + 0.18));
    if (back) block(sink, "concrete", f, [-z1, -z1 + 0.2], [17, top(z1)], [-2.4, -0.2], { back: true, bottom: false });
  }
  if (sink.far) return;
  for (const s of [-1, 1]) {
    const z = lower.z + s * (lower.half - 0.09), a = lower.from - 0.35, b = lower.from + 1.25;
    pipe(sink, "steel", [[a, lower.top, z], [a, lower.top + 0.92, z], [a + 0.1, lower.top + 0.97, z], [b, lower.foot + 0.93, z], [b + 0.05, lower.foot + 0.85, z], [b + 0.05, lower.foot - 0.05, z]]);
  }
  letterBox(sink, facing(east + 0.36, 19.42, door - half - 0.26, 90));
};

function letterBox(sink: Sink, f: Frame) {
  const arch: Pt[] = [[-0.13, 0], [0.13, 0], ...Array.from({ length: 9 }, (_, i): Pt => { const a = (i * Math.PI) / 8; return [Math.cos(a) * 0.13, 0.2 + Math.sin(a) * 0.12]; })];
  sink.face("black", arch.map(([u, v]) => f.at(u, v, 0.24)), f.out);
  sink.face("black", arch.map(([u, v]) => f.at(u, v, -0.24)), [-f.nx, 0, -f.nz]);
  for (let i = 1; i < arch.length; i++) {
    const [a, b] = [arch[i], arch[(i + 1) % arch.length]];
    sink.face("black", [f.at(a[0], a[1], -0.24), f.at(b[0], b[1], -0.24), f.at(b[0], b[1], 0.24), f.at(a[0], a[1], 0.24)], [f.right[0] * (a[0] + b[0]), a[1] + b[1] - 0.3, f.right[2] * (a[0] + b[0])]);
  }
  turnedShaft(sink, "steel", f.at(0, 0.3, 0.24), [[0, 0.012], [0.03, 0.012]], 6);
}
