import { houseWalks } from "../../houseWalks.ts";
import { block, blocks, box, facing, railing, stucco, type Finish, type Frame, type Part, type Pt, type Sink, type Vec } from "../../kit/index.ts";
import { FLOOR } from "./gammaPortico.ts";
import { rod } from "./gammaWalls.ts";

// Porch, bowed steps, brick piers and the curved walk of Gamma Phi Beta. Porch edges and pier heights come from the 2020 laser scan and
// from two photographs taken on the sidewalk.

const plum = blocks({
  high: 0.0675, long: 0.212, gap: 0.0105, rough: 0.03, vary: 0.2, joint: [0.27, 0.225, 0.18],
  mix: [{ color: [0.17, 0.052, 0.036], share: 4 }, { color: [0.215, 0.072, 0.048], share: 3 }, { color: [0.115, 0.04, 0.034], share: 2 }],
});
/** Bricks on end, in courses that finish level with the porch floor. */
const rim = blocks({ ...plum, high: FLOOR / 160, long: 0.0775, vary: 0.24 });
/** Rough edges of the stone treads, and the darker steps at the sidewalk. */
const flag = stucco([0.36, 0.265, 0.18], { coarse: 1.4, worn: 1.4 }), wet = stucco([0.15, 0.14, 0.125], { coarse: 0.7, worn: 1.5 });
const leaf = stucco([0.2, 0.2, 0.2], { coarse: 0.6, worn: 0 }), bark = stucco([0.16, 0.125, 0.1], { coarse: 1.5, worn: 0.5 });

/** Porch front out from the brick, its two ends, and the bowed steps: radii from a point just inside the wall, and their tops. */
const FRONT = 3, ENDS: Pt = [-4.77, 4.58], PIERS: readonly Pt[] = [[-2.72, -1.92], [1.95, 2.7]], PIER_FRONT = 3.36;
const radii = [3.3, 3.73, 4.18, 4.63], tops = [FLOOR, 15.82, 15.62, 15.425], HUB = -0.03;
/** Level of the walk where it leaves the two steps at the sidewalk. */
export const START = 14.55;

export const sidewalk = houseWalks.filter(({ house }) => house === "Gamma Phi Beta")[0];
const curve = houseWalks.filter(({ house }) => house === "Gamma Phi Beta")[1];

/** Steady scatter from 0 to 1. */
const chance = (n: number) => Math.abs(Math.sin(n * 127.1 + 11.7) * 43758.5453) % 1;

/** The small tree beside the porch: a few bent limbs under a loose round crown. */
function tree(sink: Sink, [x, z]: Pt, foot: number) {
  const top: Vec = [x, foot + 0.95, z], crown: Vec = [x, 17.2, z];
  rod(sink, bark, [x, foot, z], top, 0.045);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, r = 0.55 + 0.35 * chance(i), y = 16.7 + 0.8 * chance(i + 9), elbow: Vec = [x + Math.sin(a) * r * 0.45, top[1] + 0.35, z + Math.cos(a) * r * 0.45];
    rod(sink, bark, top, elbow, 0.026);
    rod(sink, bark, elbow, [x + Math.sin(a) * r, y, z + Math.cos(a) * r], 0.015);
  }
  const count = sink.far ? 60 : 900, size = sink.far ? 0.3 : 0.075;
  sink.quiet = !sink.far;
  for (let i = 0; i < count; i++) {
    // Even around the crown and thicker toward its skin.
    const up = 1 - (2 * (i + 0.5)) / count, a = i * 2.39996, r = 0.55 + 0.45 * Math.sqrt(chance(i)), flat = Math.sqrt(1 - up * up);
    const wave = 1 + 0.16 * Math.sin(a * 1.3 + 4 * up), p: Vec = [crown[0] + Math.sin(a) * flat * 1.2 * r * wave, crown[1] + up * 0.95 * r + 0.08 * Math.sin(3 * a), crown[2] + Math.cos(a) * flat * 1.25 * r * wave];
    const t = chance(i + 3) * 6.283, b = (chance(i + 5) - 0.5) * 1.8, s = size * (0.7 + 0.6 * chance(i + 7)), light = 0.6 + 0.35 * r + 0.3 * chance(i + 11);
    const [d, e]: Vec[] = [[Math.cos(t) * s, Math.sin(b) * s, Math.sin(t) * s], [-Math.sin(t) * s * 0.55, Math.cos(b) * s * 0.3, Math.cos(t) * s * 0.55]];
    sink.tone = [0.42 * light, 0.72 * light, 0.26 * light];
    sink.face(leaf, [[-1, 0], [0, -1], [1, 0], [0, 1]].map(([j, k]): Vec => [p[0] + d[0] * j + e[0] * k, p[1] + d[1] * j + e[1] * k, p[2] + d[2] * j + e[2] * k]), [flat * Math.sin(a), 0.6 + up, flat * Math.cos(a)]);
  }
  sink.tone = [1, 1, 1];
  sink.quiet = false;
}

/** A square brick pier with a thick stone slab on it. */
function pier(sink: Sink, stone: Finish, [x0, x1]: Pt, [z0, z1]: Pt, foot: number, top: number) {
  const f = facing((x0 + x1) / 2, 0, (z0 + z1) / 2, 90), u = (z1 - z0) / 2, w = (x1 - x0) / 2;
  block(sink, plum, f, [-u, u], [foot, top - 0.095], [-w, w], { back: true, top: false, bottom: false });
  block(sink, stone, f, [-u - 0.045, u + 0.045], [top - 0.095, top], [-w - 0.045, w + 0.045], { back: true });
}

export const gammaGrounds = (f: Frame, stone: Finish): Part => (site) => {
  const { sink, ground, low, step } = site, on = (u: number, w: number): Pt => [f.at(u, 0, w)[0], f.at(u, 0, w)[2]];
  const upright = { bottom: false, top: false }, band = FLOOR - FLOOR / 160, [left, right] = ENDS, foot = 14.6;

  // Porch: dark brick with its top course on end, and a stone floor.
  const floor: readonly Pt[] = [[left, 0], [4.48, 0], [4.48, 1.12], [right, 1.12], [right, FRONT], [left, FRONT]];
  for (const [y0, y1, finish] of [[foot, band, plum], [band, FLOOR, sink.far ? plum : rim]] as const) {
    block(sink, finish, f, [left, right], [y0, y1], [0, FRONT], upright);
    if (y1 !== FLOOR) continue;
    // The same bricks show as a border around the floor.
    block(sink, finish, f, [left, right], [y0, y1], [FRONT - 0.2, FRONT], { front: false, bottom: false });
    for (const u of [left, right - 0.2]) block(sink, finish, f, [u, u + 0.2], [y0, y1], [u > 0 ? 1.12 : 0, FRONT - 0.2], { front: false, left: false, right: false, bottom: false });
  }
  sink.face(flag, [f.at(left + 0.2, FLOOR - 0.003, 0), f.at(right - 0.2, FLOOR - 0.003, 0), f.at(right - 0.2, FLOOR - 0.003, FRONT - 0.2), f.at(left + 0.2, FLOOR - 0.003, FRONT - 0.2)], [0, 1, 0]);
  step(floor.map(([u, w]) => on(u, w)), () => FLOOR);

  // Bowed steps. Each tread is a rough stone slab on bricks set on end.
  const arc = (r: number, w = FRONT - 0.02, n = sink.far ? 6 : 28) => { const a = Math.acos((w - HUB) / r); return Array.from({ length: n + 1 }, (_, i): Pt => { const t = -a + (2 * a * i) / n; return [Math.sin(t) * r, HUB + Math.cos(t) * r]; }); };
  radii.forEach((r, i) => {
    const y = tops[i], down = i === 3 ? 14.9 : tops[i + 1] - 0.02, edge = arc(r), body = arc(r - 0.025);
    sink.face(flag, edge.map(([u, w]) => f.at(u, y, w)), [0, 1, 0]);
    for (let k = 1; k < edge.length; k++) {
      const [a, b, c, d] = [edge[k - 1], edge[k], body[k - 1], body[k]], out: Vec = [f.right[0] * (a[0] + b[0]) + f.nx * (a[1] + b[1]), 0, f.right[2] * (a[0] + b[0]) + f.nz * (a[1] + b[1])];
      // The broken stone edge wanders a little.
      const rough = sink.far ? 0 : 0.012 * chance(k * 3 + i * 41), at = ([u, w]: Pt, v: number, s = 1) => f.at(u * s, v, w * s);
      sink.face(flag, [at(a, y - 0.07), at(b, y - 0.07), at(b, y), at(a, y)], out);
      if (sink.far) { sink.face(plum, [at(c, down), at(d, down), at(d, y - 0.07), at(c, y - 0.07)], out); continue; }
      sink.quiet = true;
      sink.face(flag, [at(a, y - 0.05, 1 + rough), at(b, y - 0.05, 1 + rough), at(b, y - 0.012, 1 + rough), at(a, y - 0.012, 1 + rough)], out);
      sink.quiet = false;
      sink.face(flag, [at(c, y - 0.07), at(d, y - 0.07), at(b, y - 0.07), at(a, y - 0.07)], [0, -1, 0]);
      sink.face(rim, [at(c, down), at(d, down), at(d, y - 0.07), at(c, y - 0.07)], out);
    }
  });
  const reach = (x: number, z: number) => { const u = (x - f.origin[0]) * f.right[0] + (z - f.origin[2]) * f.right[2], w = (x - f.origin[0]) * f.nx + (z - f.origin[2]) * f.nz; return Math.hypot(u, w - HUB); };
  const walk = ground(...on(0, 4.9)) + 0.03, span = radii[3] - radii[0];
  step(arc(radii[3], FRONT - 0.05, 12).map(([u, w]) => on(u, w)), (x, z) => Math.min(FLOOR, FLOOR - ((FLOOR - walk) * (reach(x, z) - radii[0] + span / 3)) / (span * 4 / 3)), (x, z) => tops[Math.min(3, radii.filter((r) => reach(x, z) > r).length)]);

  // Two piers at the head of the steps, iron rails back to the walls, and two handrails.
  for (const [a, b] of PIERS) {
    const [x0, z1] = on(a, 2.72), [x1, z0] = on(b, PIER_FRONT);
    pier(sink, stone, [x0, x1], [z0, z1], 14.9, 16.93);
    low(box(x0, x1, z0, z1));
  }
  const line = (...points: Pt[]) => points.map(([u, w]): [number, number, number] => [on(u, w)[0], FLOOR, on(u, w)[1]]);
  railing({ path: line([PIERS[1][1], 2.9], [right - 0.1, 2.9], [right - 0.1, 1.14]), high: 0.84, gap: 0.112, finish: "paintedRail" })(site);
  railing({ path: line([PIERS[0][0], 2.9], [left + 0.1, 2.9], [left + 0.1, 0.02]), high: 0.84, gap: 0.112, finish: "paintedRail" })(site);
  if (!sink.far) for (const u of [-1.72, -0.55]) {
    const w0 = 3.12, w1 = 4.32, y0 = 16.93, y1 = 16.36, bar = (a: Vec, b: Vec, t: number) => rod(sink, "paintedRail", a, b, t);
    bar(f.at(u, y0, w0 - 0.05), f.at(u, y1, w1 + 0.03), 0.02);
    bar(f.at(u, FLOOR - 0.1, w0), f.at(u, y0 - 0.02, w0), 0.017);
    bar(f.at(u, tops[3], w1), f.at(u, y1, w1), 0.017);
    low([[u - 0.03, w0], [u + 0.03, w0], [u + 0.03, w1], [u - 0.03, w1]].map(([a, b]) => on(a, b)));
  }

  // Stone lintel over the louvred vent in the north side of the porch.
  const flank = f.shift(right, 0, 1.5).turned(-90);
  block(sink, stone, flank, [-0.4, 0.4], [15.54, 15.71], [0, 0.02]);
  if (!sink.far) {
    sink.quiet = true;
    block(sink, "dark", flank, [-0.36, 0.36], [14.98, 15.54], [0, 0.004]);
    for (let y = 15; y < 15.52; y += 0.062) sink.face(plum, [flank.at(-0.35, y, 0.035), flank.at(0.35, y, 0.035), flank.at(0.35, y + 0.055, 0.008), flank.at(-0.35, y + 0.055, 0.008)], [0, 0.4, flank.nz]);
    sink.quiet = false;
  }

  // Along the sidewalk: five piers, and low walls between three of them that hold up the lawn.
  const row: readonly (readonly [Pt, Pt, number])[] = [
    [[-153.95, -153.42], [461.82, 462.35], 14.9], [[-153.95, -153.42], [465.4, 465.93], 15.01], [[-153.98, -153.42], [472.45, 473.05], 15.58], [[-153.98, -153.42], [480, 480.56], 15.46], [[-154.35, -153.8], [485.2, 485.74], 15.9],
  ];
  for (const [xs, zs, top] of row) {
    pier(sink, stone, xs, zs, ground(xs[1], zs[0]) - 0.35, top);
    low(box(xs[0] - 0.03, xs[1] + 0.03, zs[0] - 0.03, zs[1] + 0.03));
  }
  for (const [z0, z1, top] of [[465.93, 472.45, 14.95], [473.05, 480, 15.2]]) {
    const g = facing(-153.68, 0, (z0 + z1) / 2, 90), half = (z1 - z0) / 2, ends = { back: true, left: false, right: false };
    block(sink, plum, g, [-half, half], [13.9, top - 0.07], [-0.13, 0.13], { ...ends, top: false, bottom: false });
    block(sink, stone, g, [-half, half], [top - 0.07, top], [-0.17, 0.17], ends);
    low(box(-153.83, -153.53, z0, z1));
  }

  // Two worn concrete steps between the first piers, then the walk. It stays level until the lawn has come up to it.
  for (const [edge, end, y, from] of [[-153.12, 464.8, 14.38, 14], [-153.52, 464.42, START, 14]] as const) {
    const ring: Pt[] = [[edge - 0.12, 462.35], [edge, 462.7], [edge, end - 0.35], [edge - 0.1, end - 0.1], [edge - 0.35, end], [-154.3, end], [-154.3, 462.35]];
    sink.face(wet, ring.map(([x, z]): Vec => [x, y, z]), [0, 1, 0]);
    for (let i = 0; i < 5; i++) { const [a, b] = [ring[i], ring[i + 1]]; sink.face(wet, [[a[0], from, a[1]], [b[0], from, b[1]], [b[0], y, b[1]], [a[0], y, a[1]]], [b[1] - a[1], 0, a[0] - b[0]]); }
  }
  const slope = (x: number) => 14.25 + ((START - 14.25) * (-153.02 - x)) / 0.5;
  step(box(-154.3, -153.02, 462.35, 464.7), (x) => Math.min(START, slope(x)), (x) => (x > -153.12 ? 14.25 : x > -153.52 ? 14.38 : START));
  const { path, half } = curve, bends: Pt[] = [];
  // Rounds the corners of the mapped line.
  for (let i = 0; i < path.length - 1; i++) for (let k = 0; k < 6; k++) {
    const p = [path[Math.max(0, i - 1)], path[i], path[i + 1], path[Math.min(path.length - 1, i + 2)]], t = k / 6;
    bends.push([0, 1].map((d) => 0.5 * (2 * p[1][d] + (p[2][d] - p[0][d]) * t + (2 * p[0][d] - 5 * p[1][d] + 4 * p[2][d] - p[3][d]) * t * t + (3 * p[1][d] - p[0][d] - 3 * p[2][d] + p[3][d]) * t ** 3)) as unknown as Pt);
  }
  bends.push([...path[path.length - 1]] as unknown as Pt);
  const sides = bends.map(([x, z], i) => {
    const a = bends[Math.max(0, i - 1)], b = bends[Math.min(bends.length - 1, i + 1)], long = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Pt = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long];
    return [-1, 1].map((s): Pt => [x + n[0] * half * s, z + n[1] * half * s]);
  });
  const level = (x: number, z: number) => (x < -153.55 && z < 467.5 ? Math.max(START, ground(x, z) + 0.035) : ground(x, z) + 0.035);
  const lay = (p: Pt, down = 0): Vec => [p[0], level(...p) - down, p[1]];
  sink.tone = [1.02, 0.95, 0.84];
  for (let i = 1; i < bends.length; i++) {
    const [[a, b], [c, d]] = [sides[i - 1], sides[i]];
    if (bends[i][0] > -153.6) { sink.face("concrete", [lay(a), lay(c), lay(d), lay(b)], [0, 1, 0]); continue; }
    const m = bends[i - 1], n = bends[i];
    for (const [p, q, r, s] of [[a, c, n, m], [m, n, d, b]]) sink.face("concrete", [lay(p), lay(q), lay(r), lay(s)], [0, 1, 0]);
    for (const [p, q, s] of [[a, c, -1], [b, d, 1]] as const) sink.face("concrete", [lay(p), lay(q), lay(q, 0.35), lay(p, 0.35)], [(p[0] - m[0]) * 1, 0 * s, p[1] - m[1]]);
    if (level(...m) >= START && ground(...m) + 0.02 < START) step([a, c, d, b], () => START);
    if (!sink.far && i % 4 === 0) {
      sink.quiet = true;
      const at = (p: Pt, k: number): Vec => [p[0] + (n[0] - m[0]) * k, level(...p) + 0.002, p[1] + (n[1] - m[1]) * k];
      sink.face("dark", [at(a, 0), at(b, 0), at(b, 0.03), at(a, 0.03)], [0, 1, 0]);
      sink.quiet = false;
    }
  }
  sink.tone = [1, 1, 1];
  if (!sink.far) {
    // Joints of the sidewalk slabs.
    sink.quiet = true;
    const [[x, z0], [, z1]] = sidewalk.path, h = sidewalk.half;
    for (let z = z0 + 0.8; z < z1; z += 1.5) sink.face("dark", [[x - h, ground(x - h, z) + 0.033, z], [x + h, ground(x + h, z) + 0.033, z], [x + h, ground(x + h, z) + 0.033, z + 0.012], [x - h, ground(x - h, z) + 0.033, z + 0.012]], [0, 1, 0]);
    sink.quiet = false;
  }
  tree(sink, [-157.85, 470.8], ground(-157.85, 470.8) - 0.05);
  low(box(-157.93, -157.77, 470.72, 470.88));
};
