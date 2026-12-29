import type { HouseWalk } from "../../houseWalks.ts";
import { block, blocks, box, Frame, railing, turnedShaft, type Finish, type Part, type Pt, type Sink, type Vec } from "../../kit/index.ts";
import { brickArch, orange, rock, single, south, stones, strip, toned } from "./kappaAlphaThetaFront.ts";
import { greens, leaves } from "./kappaAlphaThetaYard.ts";

// The two roof terraces, their leaded windows and the paved court between them at Kappa Alpha Theta.
// Piers, gaps and decks agree between the chapter's views and the 2020 scan.

type Edge = readonly [west: number, east: number, north: number, south: number];

/** A brick pier on the terrace wall under a slab of rough stone. */
function pier(sink: Sink, brick: Finish, [west, east, north, south]: Edge, foot: number, top: number) {
  const f = new Frame([0, 0, south], 0, 1), deep = north - south;
  block(sink, brick, f, [west, east], [foot, top - 0.13], [deep, 0], { back: true, top: false, bottom: false });
  const lip = 0.05, long = Math.max(east - west, south - north), n = sink.far ? 1 : Math.max(1, Math.round(long / 0.6));
  const wide = east - west >= south - north;
  for (let i = 0; i < n; i++) {
    const cut = (a: number, b: number, k: number) => a + ((b - a) * k) / n;
    const [u0, u1] = wide ? [cut(west - lip, east + lip, i), cut(west - lip, east + lip, i + 1)] : [west - lip, east + lip];
    const [w0, w1] = wide ? [deep - lip, lip] : [cut(deep - lip, lip, i), cut(deep - lip, lip, i + 1)];
    toned(sink, i + west * 3 + south, 0.14);
    block(sink, rock, f, [u0, u1], [top - 0.13 - (i % 2) * 0.012, top - (i % 3) * 0.014], [w0, w1 + (wide ? (i % 2) * 0.015 : 0)], { back: true });
  }
  sink.tone = [1, 1, 1];
}

/** A flat iron bar bent along a line, seen from both sides. */
function iron(sink: Sink, f: Frame, line: readonly Pt[], wide = 0.016) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, p = (-(b[1] - a[1]) / long) * wide / 2, q = ((b[0] - a[0]) / long) * wide / 2;
    const ring: Pt[] = [[a[0] - p, a[1] - q], [b[0] - p, b[1] - q], [b[0] + p, b[1] + q], [a[0] + p, a[1] + q]];
    for (const s of [-1, 1]) sink.face("black", ring.map(([u, v]) => f.at(u, v, s * 0.007)), [f.nx * s, 0, f.nz * s]);
  }
}
/** The rail between two piers: a top bar, two uprights and a scroll panel in the middle. */
function gapRail(sink: Sink, f: Frame, from: number, to: number, foot: number, top: number) {
  if (sink.far) return;
  sink.quiet = true;
  const mid = (from + to) / 2, half = 0.105;
  block(sink, "black", f, [from, to], [top - 0.02, top + 0.012], [-0.018, 0.018], { back: true });
  for (const u of [(from + mid - half) / 2, (to + mid + half) / 2, mid - half, mid + half]) block(sink, "black", f, [u - 0.008, u + 0.008], [foot, top], [-0.008, 0.008], { back: true, top: false });
  // An S of two spirals, one the other's half turn.
  const centre = (foot + top) / 2, reach = (top - foot) / 2 - 0.11;
  const spiral = Array.from({ length: 16 }, (_, i): Pt => { const a = 2 + i * 0.58, r = 0.093 - i * 0.0052; return [Math.sin(a) * -r, reach - Math.cos(a) * -r]; });
  for (const s of [-1, 1]) iron(sink, f, ([[0, 0], ...spiral] as Pt[]).map(([u, v]): Pt => [mid + u * s, centre + v * s]));
  sink.quiet = false;
}

/** Lead strips in diamonds over an arched light. The lower part is square and the head is half a disc. */
function leading(sink: Sink, f: Frame, u: number, foot: number, spring: number, bar: number, half: number, mullion: boolean) {
  if (sink.far) return;
  const high = 0.215, across = 0.128, r = half;
  sink.quiet = true;
  sink.tone = [0.72, 0.76, 0.8];
  const seg = (a: Pt, b: Pt) => strip(sink, "steel", f, a, b, 0.007, 0.0015, 0);
  /** Clips v = v0 + s * slope * (x - u) to a box, and to the arch above its spring. */
  const clip = (c: number, s: number, x0: number, x1: number, y0: number, y1: number, round: boolean) => {
    const slope = (s * high) / across, y = (x: number) => c + slope * (x - u);
    let [a, b] = [x0, x1];
    const xs = [(y0 - c) / slope + u, (y1 - c) / slope + u].sort((p, q) => p - q);
    a = Math.max(a, xs[0]); b = Math.min(b, xs[1]);
    if (round) {
      const d = c - spring, A = 1 + slope * slope, B = 2 * slope * d, C = d * d - r * r, D = B * B - 4 * A * C;
      if (D <= 0) return;
      a = Math.max(a, u + (-B - Math.sqrt(D)) / (2 * A)); b = Math.min(b, u + (-B + Math.sqrt(D)) / (2 * A));
    }
    if (b - a > 0.02) seg([a, y(a)], [b, y(b)]);
  };
  const reach = (half * high) / across;
  for (const s of [-1, 1]) for (let c = foot - reach; c < spring + r + reach; c += high) {
    for (const [x0, x1] of mullion ? [[u - half, u - 0.035], [u + 0.035, u + half]] : [[u - half, u + half]]) clip(c, s, x0, x1, foot, bar - 0.03, false);
    clip(c, s, u - half, u + half, bar + 0.03, spring + r, true);
  }
  sink.tone = [1, 1, 1];
  sink.quiet = false;
}

/** A square downpipe along a line of points. */
function pipe(sink: Sink, path: readonly Vec[], half = 0.04) {
  if (sink.far) return;
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]], long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), d = [0, 1, 2].map((k) => (b[k] - a[k]) / long);
    const side: Vec = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [d[2] / Math.hypot(d[0], d[2]), 0, -d[0] / Math.hypot(d[0], d[2])];
    const other: Vec = [d[1] * side[2] - d[2] * side[1], d[2] * side[0] - d[0] * side[2], d[0] * side[1] - d[1] * side[0]];
    const p = (q: Vec, s: number, t: number, over: number): Vec => [0, 1, 2].map((k) => q[k] + side[k] * s * half + other[k] * t * half + d[k] * over) as unknown as Vec;
    for (const [s0, t0, s1, t1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]])
      sink.face("metal", [p(a, s0, t0, -half), p(a, s1, t1, -half), p(b, s1, t1, half), p(b, s0, t0, half)], [0, 1, 2].map((k) => side[k] * (s0 + s1) + other[k] * (t0 + t1)) as unknown as Vec);
  }
}

export const terraces = ({ brick, right, left, leftArches }: { brick: Finish; right: Edge; left: Edge; leftArches: readonly number[] }): Part => ({ sink, ground, floor, wall, low, step }) => {
  const site = { sink, ground, floor, wall, low, step };
  const thick = 0.3;
  {
    const [w, e, n, s] = right, foot = 3.43, top = 4.22, f = south(s - thick / 2);
    const piers: [number, number][] = [[w, -349.69], [-348.82, -348.06], [-347.21, -346.43], [-345.6, e]];
    piers.forEach(([a, b]) => pier(sink, brick, [a, b, s - thick, s], foot, top));
    piers.slice(1).forEach(([a], i) => gapRail(sink, f, piers[i][1], a, foot + 0.02, 4.13));
    for (const [a, b] of [[w, w + thick], [e - thick, e]]) {
      // The corner pier turns back along the side. A short one stands against the gable, with plain bars between.
      pier(sink, brick, [a, b, s - 1.0, s - thick], foot, top);
      pier(sink, brick, [a, b, n, n + 0.72], foot, top);
      const x = (a + b) / 2;
      railing({ path: [[x, foot - 0.03, n + 0.72], [x, foot - 0.03, s - 1.0]], high: 0.73, gap: 0.145, finish: "black", stops: false })(site);
    }
    for (const u of [-349.14, -347.55, -345.93]) {
      brickArch(sink, south(s), u, 2.265, 0.475, 0.115, orange);
      leading(sink, south(s - 0.146), u, 0.79, 2.265, 2.2, 0.42, true);
    }
    if (!sink.far) stones(sink, south(s), [
      [-348.66, -348.32, 2.03, 2.26], [-348.31, -348.04, 2.08, 2.27], [-348.42, -348.04, 1.94, 2.07], [-347.07, -346.72, 2.02, 2.26], [-346.7, -346.42, 2.05, 2.27], [-347.07, -346.8, 1.9, 2.01],
      [-345.45, -345.06, 2.08, 2.25], [-349.62, -349.45, 0.62, 0.72], [-349.95, -349.64, 3.88, 4.04], [-348.32, -348.08, 3.6, 3.72], [-345.55, -345.2, 3.55, 3.66], [-345.5, -345.2, 3.86, 3.93],
    ], 0.03);
  }
  {
    const [w, e, n, s] = left, foot = 3.29, top = 4.09;
    // The gaps stand over the arches.
    const gaps = leftArches.map((u): [number, number] => [u - 0.43, u + 0.43]), f = south(s - thick / 2);
    let from = w;
    for (const [a, b] of [...gaps, [e, e] as [number, number]]) { pier(sink, brick, [from, a, s - thick, s], foot, top); from = b; }
    gaps.forEach(([a, b]) => gapRail(sink, f, a, b, foot + 0.02, 4));
    for (const [a, b] of [[w, w + thick], [e - thick, e]]) {
      pier(sink, brick, [a, b, s - 1.0, s - thick], foot, top);
      pier(sink, brick, [a, b, n, n + 0.85], foot, top);
      const side = new Frame([(a + b) / 2, 0, 0], a < -360 ? -1 : 1, 0), at = (z: number) => (a < -360 ? z : -z);
      const [p, q] = [at(n + 0.85), at(s - 1.0)].sort((i, j) => i - j), third = (q - p) / 2;
      for (let i = 0; i < 2; i++) gapRail(sink, side, p + third * i, p + third * (i + 1), foot + 0.02, 4);
    }
    for (const u of leftArches) brickArch(sink, south(s), u, 2.17, 0.44, 0.11, orange);
    // Rainwater runs from the main eave and the valley, around each terrace and down its street corner.
    const g = (x: number, z: number) => ground(x, z) + 0.1;
    pipe(sink, [[-357.7, 5.95, n + 0.32], [-357.7, 5.75, n + 0.06], [-357.7, 3.2, n + 0.06], [e + 0.06, 3.16, n + 0.12], [e + 0.06, 3.1, s - 0.1], [e + 0.06, g(e, s), s - 0.1]]);
    const [w2, , , s2] = right, z = right[2] + 0.07;
    pipe(sink, [[-351.02, 6.2, z + 0.06], [-350.95, 5.95, z], [-350.68, 5.75, z], [-350.68, 3.34, z], [w2 - 0.06, 3.3, z + 0.1], [w2 - 0.06, 3.26, s2 - 0.12], [w2 - 0.06, g(w2, s2), s2 - 0.12]]);
  }
};

/** The raised landing, its two steps, the paving, and what stands around the door. */
export const entryCourt = ({ brick, floor, west, east, back, edge, walk }: { brick: Finish; floor: number; west: number; east: number; back: number; edge: number; walk: HouseWalk }): Part => ({ sink, ground, low, step }) => {
  const f = south(edge), middle = -356.3, bottom = ground(middle, edge + 0.45) + 0.02, rise = (floor - bottom) / 2, tread = 0.36, end = -354.95;
  block(sink, "concrete", f, [west, east], [bottom - 0.5, floor], [back - edge - 0.35, 0], { bottom: false });
  block(sink, "concrete", f, [west + 0.12, end], [bottom - 0.5, floor - rise], [0, tread], { bottom: false });
  step(box(west, east, back - 0.1, edge), () => floor, () => floor);
  // The walker climbs a slope over the two risers. The shoes stand on the treads.
  step(box(west + 0.12, end, edge, edge + tread * 2), (_, z) => floor - (rise * (z - edge)) / tread, (_, z) => (z < edge + tread ? floor - rise : bottom));
  low(box(end, east, edge - 0.02, edge + 0.06));
  low(box(-357.81, -357.19, back + 0.95, back + 1.35)); // the stone seat
  low(box(-357.74, -357.36, back + 0.23, back + 0.61)); // the pot
  // The street view shows a garden wall that closes the court west of the terrace, with a gate through it. Its depth is a guess.
  for (const [a, b] of [[-370.6, -369.3], [-368.2, -365.4]]) {
    const g = new Frame([0, 0, -229.4], 0, 1), foot = ground(b, -229.4) - 0.3;
    block(sink, brick, g, [a, b], [foot, 2.18], [-0.15, 0.15], { back: true, bottom: false });
    block(sink, brick, g, [a - 0.02, b + 0.02], [2.18, 2.26], [-0.18, 0.18], { back: true });
    low(box(a, b, -229.55, -229.25));
  }
  if (sink.far) return;
  sink.quiet = true;
  block(sink, "concrete", f, [west, east], [floor - 0.045, floor], [0, 0.02], { bottom: true });
  block(sink, "concrete", f, [west + 0.12, end], [floor - rise - 0.045, floor - rise], [tread, tread + 0.02]);
  sink.quiet = false;

  // Brick paving on both sides of the concrete walk, and in front of the left terrace.
  const [[x, from], [, to]] = [walk.path[0], walk.path[walk.path.length - 1]];
  const paving = (x0: number, x1: number, z0: number, z1: number) => {
    const n = Math.ceil(Math.abs(z1 - z0) / 0.5), m = Math.ceil((x1 - x0) / 0.8);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const a = (k: number) => z0 + ((z1 - z0) * k) / n, u = (k: number) => x0 + ((x1 - x0) * k) / m, p = (k: number, l: number): Vec => [u(k), ground(u(k), a(l)) + 0.024, a(l)];
      sink.face(pavers, [p(j, i), p(j + 1, i), p(j + 1, i + 1), p(j, i + 1)], [0, 1, 0]);
    }
  };
  paving(x - walk.half, x - 0.83, from, to);
  paving(x + 0.83, x + walk.half, from, to);

  // A carved stone seat and a red pot stand left of the door. Sizes are estimates.
  const seat = new Frame([-357.5, floor, back + 1.15], 0, 1), stone = single([0.5, 0.42, 0.32], 0.4);
  block(sink, stone, seat, [-0.31, 0.31], [0.38, 0.46], [-0.2, 0.2], { back: true });
  for (const u of [-0.17, 0.17]) { block(sink, stone, seat, [u - 0.09, u + 0.09], [0, 0.06], [-0.16, 0.16], { back: true }); turnedShaft(sink, "buff", seat.at(u, 0, 0), [[0.06, 0.08], [0.16, 0.055], [0.3, 0.1], [0.38, 0.12]], 10); }
  sink.tone = [1.6, 0.25, 0.22];
  turnedShaft(sink, "clay", [-357.55, floor, back + 0.42], [[0, 0.11], [0.1, 0.15], [0.32, 0.19], [0.36, 0.19]], 14);
  sink.tone = [1, 1, 1];
  leaves(sink, [-357.55, floor + 0.3, back + 0.42], 0.24, 0.42, 170, greens);
};
const pavers: Finish = blocks({
  high: 0.15, long: 0.3, gap: 0.008, rough: 0.05, vary: 0.12, joint: [0.13, 0.085, 0.065],
  mix: [{ color: [0.37, 0.18, 0.13], share: 4 }, { color: [0.3, 0.135, 0.1], share: 2 }, { color: [0.42, 0.24, 0.18], share: 1 }],
});
