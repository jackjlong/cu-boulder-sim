import { block, blocks, clapboard, paintedWood, stucco, type Finish, type Frame, type Pt, type Sink, type Vec } from "../../kit/index.ts";

// Finishes of the Chi Omega house and the small shapes its parts share. Colours were read from the daylight photographs, against
// the white of the trim.

/** Red-brown bricks, some burnt darker, in tan mortar. */
export const brick = blocks({
  high: 0.07, long: 0.212, gap: 0.0115, rough: 0.03, vary: 0.2, joint: [0.41, 0.31, 0.235],
  mix: [
    { color: [0.232, 0.103, 0.065], share: 5 }, { color: [0.31, 0.148, 0.093], share: 3 },
    { color: [0.162, 0.077, 0.054], share: 3 }, { color: [0.098, 0.054, 0.045], share: 1 },
  ],
});
/** The plainer, redder brick of the 1962 addition. */
export const newerBrick = blocks({ ...brick, vary: 0.12, joint: [0.33, 0.26, 0.21], mix: [{ color: [0.225, 0.092, 0.062], share: 5 }, { color: [0.265, 0.115, 0.076], share: 3 }, { color: [0.175, 0.075, 0.054], share: 2 }] });
/** Darker bricks on edge: sills, arches and the strips over the windows. */
export const brickOnEdge = blocks({ ...brick, high: 0.105, long: 0.075, mix: [{ color: [0.185, 0.083, 0.055], share: 4 }, { color: [0.235, 0.105, 0.067], share: 3 }, { color: [0.13, 0.064, 0.047], share: 2 }] });
/** Burnt bricks of the foot of the walls. */
export const darkBrick = blocks({ ...brick, joint: [0.27, 0.21, 0.17], mix: [{ color: [0.15, 0.072, 0.052], share: 4 }, { color: [0.2, 0.09, 0.06], share: 3 }, { color: [0.1, 0.055, 0.045], share: 2 }] });
/** Thick grey shingles, laid like slates. */
export const roofing = blocks({
  lay: "lapped", high: 0.2, long: 0.3, gap: 0.008, rough: 0, vary: 0.16, joint: [0.03, 0.03, 0.031],
  mix: [
    { color: [0.132, 0.131, 0.13], share: 5 }, { color: [0.17, 0.167, 0.163], share: 3 },
    { color: [0.095, 0.096, 0.099], share: 3 },
  ],
  butt: 0.014, ragged: 0.002, sheen: 0.94, grain: 0.4, relief: 0.5, grainWide: 0.35, grainHigh: 0.35, drift: 0.13, warp: 0.02,
});
export const white = paintedWood([0.76, 0.75, 0.72]);
/** Wide lap boards on the sides of the dormers. */
export const cheek = clapboard([0.66, 0.67, 0.68], { exposure: 0.2 });
export const brown = paintedWood([0.095, 0.056, 0.046]);
export const blackPaint = paintedWood([0.022, 0.023, 0.026]);
/** Buff sandstone of the door arch, lintels and ledges. */
export const buffStone = stucco([0.42, 0.325, 0.24], { coarse: 0.8 });
/** Smooth red sandstone of the sign wall, and the split stone of its cap and the steps. */
export const redPanel = stucco([0.3, 0.158, 0.115], { coarse: 1.4 });
export const redStone = blocks({
  high: 0.6, long: 1.1, gap: 0.009, rough: 0.55, vary: 0.13, joint: [0.13, 0.075, 0.055],
  mix: [{ color: [0.35, 0.175, 0.125], share: 4 }, { color: [0.41, 0.215, 0.155], share: 2 }, { color: [0.29, 0.14, 0.1], share: 2 }],
});
/** Takes its colour from `sink.tone`, for boulders, single bricks and petals. */
export const tinted = stucco([0.8, 0.8, 0.8], { coarse: 1.1, worn: 0.6 });
export const tint = (sink: Sink, [r, g, b]: Vec, k = 1) => { sink.tone = [(r * k) / 0.8, (g * k) / 0.8, (b * k) / 0.8]; };
export const plain = (sink: Sink) => { sink.tone = [1, 1, 1]; };

/** A steady random number for the nth thing. */
export const chance = (n: number) => Math.abs(Math.sin(n * 127.1 + 3.7) * 43758.5453) % 1;

/** A squared bar on a frame from one point to another, standing out from `back` to `front`. */
export function strip(sink: Sink, finish: Finish, f: Frame, [u0, v0]: Pt, [u1, v1]: Pt, wide: number, front: number, back = 0) {
  const r = wide / 2 / Math.hypot(u1 - u0, v1 - v0), a = (v0 - v1) * r, b = (u1 - u0) * r;
  const ring: Pt[] = [[u0 - a, v0 - b], [u1 - a, v1 - b], [u1 + a, v1 + b], [u0 + a, v0 + b]];
  sink.face(finish, ring.map(([u, v]) => f.at(u, v, front)), f.out);
  if (sink.far || front - back < 0.004) return;
  ring.forEach(([u, v], i) => {
    const [x, y] = ring[(i + 1) % 4];
    sink.face(finish, [f.at(u, v, back), f.at(x, y, back), f.at(x, y, front), f.at(u, v, front)]);
  });
}
/** Bars along a run of points. */
export function line(sink: Sink, finish: Finish, f: Frame, points: readonly Pt[], wide: number, front: number, back = 0) {
  for (let i = 1; i < points.length; i++) strip(sink, finish, f, points[i - 1], points[i], wide, front, back);
}
/** Points on a circle, by angle in degrees from the right, counter-clockwise. */
export const round = (u: number, v: number, r: number, from: number, to: number, n: number): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [u + r * Math.cos(a), v + r * Math.sin(a)]; });

/** The flat arc that stands on a line `half` to each side of `u` and rises `rise`: its centre height, radius and angle. */
export function flatArc(half: number, spring: number, rise: number) {
  const r = (half * half + rise * rise) / (2 * rise);
  return { r, v: spring + rise - r, a: (Math.asin(Math.min(1, half / r)) * 180) / Math.PI };
}

/** A ring of bricks on end over an arched opening. */
export function brickArch(sink: Sink, f: Frame, u: number, half: number, spring: number, rise: number, high = 0.21) {
  if (sink.far) return;
  const arc = flatArc(half, spring, rise), long = (arc.a * 2 * Math.PI * arc.r) / 180, n = Math.round(long / 0.076), step = (arc.a * 2) / n;
  sink.quiet = true;
  tint(sink, brick.joint, 0.8);
  const low = round(u, arc.v, arc.r, 90 + arc.a, 90 - arc.a, 12), top = round(u, arc.v, arc.r + high, 90 + arc.a, 90 - arc.a, 12);
  for (let i = 0; i < 12; i++) sink.face(tinted, [low[i], low[i + 1], top[i + 1], top[i]].map(([a, b]) => f.at(a, b, 0.006)), f.out);
  for (let i = 0; i < n; i++) {
    const a = 90 + arc.a - step * i, pick = brickOnEdge.mix[Math.floor(chance(u * 7 + i) * 3)].color, g = step * 0.07;
    tint(sink, pick, 0.85 + chance(u + i * 3) * 0.3);
    const [p, q] = [round(u, arc.v, arc.r + 0.006, a - g, a - step + g, 1), round(u, arc.v, arc.r + high - 0.004, a - g, a - step + g, 1)];
    sink.face(tinted, [p[0], p[1], q[1], q[0]].map(([x, y]) => f.at(x, y, 0.011)), f.out);
  }
  plain(sink);
  sink.quiet = false;
}

/** A square pipe or post between two heights. */
export const post = (sink: Sink, finish: Finish, f: Frame, u: number, [v0, v1]: Pt, r: number, w: number) =>
  block(sink, finish, f, [u - r, u + r], [v0, v1], [w - r, w + r], { back: true });
