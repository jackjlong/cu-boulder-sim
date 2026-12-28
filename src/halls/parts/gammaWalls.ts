import { block, facing, turnedShaft, type Finish, type Frame, type Part, type Pt, type Sink, type Vec } from "../../kit/index.ts";
import { moulding, raised, shutter, type Profile } from "./houseTrim.ts";

// Courses, corner blocks, eaves, gable boards and wall fittings of Gamma Phi Beta. Heights come from three photographs whose cameras
// were solved against the 2020 laser scan. They agree within 5 cm on the front.

export type GammaPaint = { brick: Finish; ends: Finish; header: Finish; white: Finish; black: Finish; red: Finish; grey: Finish; siding: Finish; tile: Finish; joint: Finish; stone: Finish };

/** Brick faces, as map lines and heights shared by all parts. */
export const EAST = -160.7, WEST = -168.15, RIDGE = -164.84, SOUTH = 491.35, NORTH = 450.05;
export const BIG = { x: -159.58, south: 472.15, north: 463.66, ridge: 467.92, top: 24.25, slope: 0.4245, front: 0.53, eave: 4.98 };
export const SMALL = { x: -160.28, south: 456.15, north: 450.05, ridge: 453.05, top: 23.8, slope: 0.438, front: 0.43, eave: 3.95 };

/** Around the front from the south-west corner to the north-west one, left to right as seen from outside. */
const round: readonly Pt[] = [[WEST, SOUTH], [EAST, SOUTH], [EAST, BIG.south], [BIG.x, BIG.south], [BIG.x, BIG.north], [EAST, BIG.north], [EAST, SMALL.south], [SMALL.x, SMALL.south], [SMALL.x, NORTH], [WEST, NORTH]];
const ledge = (y0: number, y1: number, out: number): Profile => [[0, y0], [out, y0], [out, y1], [0, y1]];
const flush = (y0: number, y1: number): Profile => [[0.004, y0], [0.004, y1]];

/** Header and soldier courses, and the corner blocks of three courses with one sunk course between them. */
export const courses = (p: GammaPaint): Part => ({ sink }) => {
  moulding(sink, p.header, round, ledge(19.33, 19.43, 0.03));
  moulding(sink, p.header, round, ledge(15.71, 15.82, 0.03));
  if (sink.far) return;
  sink.quiet = true;
  moulding(sink, p.ends, round, flush(19.13, 19.33));
  moulding(sink, p.ends, round, flush(18.25, 18.45));
  const corners: readonly (readonly [Pt, Pt, Pt])[] = [
    [[EAST, SOUTH], [-1, 0], [0, -1]], [[BIG.x, BIG.south], [-1, 0], [0, -1]], [[BIG.x, BIG.north], [0, 1], [-1, 0]], [[SMALL.x, NORTH], [0, 1], [-1, 0]],
  ];
  for (const [[x, z], a, b] of corners)
    for (let i = 0; i < 22; i++) {
      const y = 15.82 + i * 0.27, top = Math.min(21.63, y + 0.2025);
      if (y > 21.55 || (top > 19.13 && y < 19.43)) continue;
      const [p0, q] = i % 2 ? [0.48, 0.64] : [0.64, 0.48], path: Pt[] = [[x + a[0] * p0, z + a[1] * p0], [x, z], [x + b[0] * q, z + b[1] * q]];
      moulding(sink, p.brick, path, ledge(y, top, 0.022));
      // Ends of the two arms.
      for (const [d, long, e] of [[a, p0, b], [b, q, a]] as const) {
        const at = (w: number, v: number): Vec => [x + d[0] * long - e[0] * w, v, z + d[1] * long - e[1] * w];
        sink.face(p.brick, [at(0, y), at(0.022, y), at(0.022, top), at(0, top)], [d[0], 0, d[1]]);
      }
    }
  sink.quiet = false;
};

/** Brick sills, shutters, and the stacked panels under the two windows of the recess. */
export const dress = (p: GammaPaint, upper: readonly Pt[], tall: readonly Pt[], short: readonly Pt[], small: readonly Pt[]): Part => ({ sink }) => {
  const on = (list: readonly Pt[], foot: number, half: number, high?: number, low = foot) => {
    for (const [x, z] of list) {
      const f = facing(x, 0, z, 90);
      if (!sink.far) block(sink, p.header, f, [-half, half], [foot - 0.1, foot], [0, 0.035]);
      if (!high) continue;
      for (const s of [-1, 1]) {
        const g = f.shift(s * (0.67 + 0.05 + 0.3075), low);
        shutter(sink, p.black, g, 0.615, high);
        if (!sink.far) { sink.quiet = true; block(sink, p.black, g, [-0.255, 0.255], [high * 0.47 - 0.035, high * 0.47 + 0.035], [0.02, 0.044], { left: false, right: false }); sink.quiet = false; }
      }
    }
  };
  on(upper, 19.53, 0.7, 1.32, 19.52);
  on(tall, 16.22, 0.7, 2.01);
  on(short, 16.86, 0.7, 1.36);
  on(small, 17.11, 0.52);
  for (const [x, z] of short) {
    const f = facing(x, 0, z, 90), [cols, rows, half, foot, top] = [7, 11, 0.68, 15.9, 16.735], wide = (half * 2) / cols, tall = (top - foot) / rows;
    sink.face(sink.far ? p.tile : p.joint, [f.at(-half, foot, 0.006), f.at(half, foot, 0.006), f.at(half, top, 0.006), f.at(-half, top, 0.006)], f.out);
    if (sink.far) continue;
    sink.quiet = true;
    for (let i = 0; i < cols * rows; i++) {
      const u = -half + (i % cols) * wide + 0.007, v = foot + Math.floor(i / cols) * tall + 0.0065, k = 0.82 + 0.36 * (Math.abs(Math.sin(i * 12.9 + z) * 4375.85) % 1);
      sink.tone = [k, k, k];
      sink.face(p.tile, [f.at(u, v, 0.011), f.at(u + wide - 0.014, v, 0.011), f.at(u + wide - 0.014, v + tall - 0.013, 0.011), f.at(u, v + tall - 0.013, 0.011)], f.out);
    }
    sink.tone = [1, 1, 1];
    sink.quiet = false;
  }
};

// Boards under the eaves, the fascia and a white gutter. The line it follows is the brick, or 0.16 inside the frieze of the portico.
const gutter: Profile = [
  [-0.3, 21.89], [0.6, 21.89], [0.6, 21.84], [0.625, 21.84], [0.625, 21.95], [0.66, 21.95], [0.7, 21.965], [0.725, 22.0], [0.732, 22.05], [0.755, 22.06], [0.755, 22.1], [0.735, 22.1], [0.7, 22.05], [0.6, 22.06], [0.45, 22.1],
];
const farGutter: Profile = [[-0.3, 21.89], [0.62, 21.86], [0.755, 22.0], [0.755, 22.1], [0.6, 22.08]];
const board: Profile = [[0, 21.63], [0.03, 21.63], [0.03, 21.89]];
export const PORTICO = { out: 1.86, half: 4.7 };
export const DOOR = 476.63;
const eaves: readonly (readonly Pt[])[] = [
  [[-162, SOUTH], [EAST, SOUTH], [EAST, DOOR + PORTICO.half - 0.16], [EAST + PORTICO.out - 0.16, DOOR + PORTICO.half - 0.16], [EAST + PORTICO.out - 0.16, DOOR - PORTICO.half + 0.16], [BIG.x, DOOR - PORTICO.half + 0.16]],
  [[BIG.x, BIG.ridge - 3.27], [BIG.x, BIG.north], [EAST, BIG.north], [EAST, SMALL.south], [SMALL.x, SMALL.south], [SMALL.x, SMALL.south - 0.75]],
  [[SMALL.x, NORTH + 0.75], [SMALL.x, NORTH], [-161.6, NORTH]],
  // The long roof reaches a quarter metre further over its west wall.
  [[WEST - 0.25, 484], [WEST - 0.25, SOUTH], [-167, SOUTH]],
];
const friezes: readonly (readonly Pt[])[] = [
  [[WEST, SOUTH], [EAST, SOUTH], [EAST, DOOR + PORTICO.half]], [[BIG.x, BIG.north], [EAST, BIG.north], [EAST, SMALL.south], [SMALL.x, SMALL.south]], [[SMALL.x, NORTH], [WEST, NORTH]], [[WEST, 484], [WEST, SOUTH]],
];

/** Closes the cut end of a gutter run. `turn` is the way along the wall that the end looks. */
function endOf(sink: Sink, finish: Finish, [x, z]: Pt, out: Pt, along: Pt) {
  const at = (w: number, y: number): Vec => [x + out[0] * w, y, z + out[1] * w];
  sink.face(finish, [at(0, 21.89), at(0.6, 21.84), at(0.7, 21.96), at(0.755, 22.06), at(0.755, 22.1), at(0, 22.1)], [along[0], 0, along[1]]);
}

/** A board that hangs below a sloping roof edge, from its low end to the ridge. Points are [across, height]. */
function rake(sink: Sink, white: Finish, f: Frame, low: Pt, high: Pt, front: number) {
  const line = (d: number, w: number) => [f.at(low[0], low[1] - d, w), f.at(high[0], high[1] - d, w)];
  const strip = (d0: number, w0: number, d1: number, w1: number, way: Vec) => { const [a, b] = line(d0, w0), [c, d] = line(d1, w1); sink.face(white, [a, b, d, c], way); };
  strip(0.3, front + 0.015, -0.01, front + 0.015, f.out);
  strip(0.3, front + 0.015, 0.3, front - 0.02, [0, -1, 0]);
  strip(0.3, front - 0.02, 0.08, front - 0.02, [-f.nx, 0, -f.nz]);
  if (sink.far) return;
  sink.quiet = true;
  strip(0.09, front + 0.015, 0.07, front + 0.04, [0, -1, 0]);
  strip(0.07, front + 0.04, -0.015, front + 0.05, f.out);
  strip(-0.015, front + 0.05, -0.02, front, [0, 1, 0]);
  sink.quiet = false;
}

/** One front gable: frieze board, shingled triangle, boxed ends and rake boards. `f` stands on the brick under the ridge at height 0. */
function gable(sink: Sink, p: GammaPaint, f: Frame, g: typeof BIG, [left, right]: Pt, shingles: Finish, boxes: Pt) {
  const roof = (u: number) => g.top - Math.abs(u) * g.slope, under = (u: number) => roof(u) - 0.12;
  block(sink, p.white, f, [left, right], [21.63, 22.23], [0, 0.05], { left: false, right: false });
  sink.face(shingles, [f.at(left, 22.23, 0.03), f.at(right, 22.23, 0.03), f.at(right, under(right), 0.03), f.at(0, under(0), 0.03), f.at(left, under(left), 0.03)], f.out);
  for (const s of [-1, 1]) {
    rake(sink, p.white, f, [s * g.eave, roof(g.eave)], [0, roof(0)], g.front);
    if (sink.far) continue;
    // The lines between the soffit boards.
    sink.quiet = true;
    for (let u = 0.12; u < g.eave - 0.2; u += 0.13) {
      const y0 = under(u) + 0.008, w0 = 0.04, w1 = g.front - 0.03;
      if (u > boxes[s < 0 ? 0 : 1]) break;
      sink.face(p.grey, [f.at(s * u - 0.004, y0, w0), f.at(s * u + 0.004, y0, w0), f.at(s * u + 0.004, y0, w1), f.at(s * u - 0.004, y0, w1)], [0, -1, 0]);
    }
    sink.quiet = false;
  }
  // Each end of the overhang is boxed down to the gutter.
  for (const s of [-1, 1]) {
    const inner = boxes[s < 0 ? 0 : 1];
    if (!inner) continue;
    const w = g.front - 0.005;
    sink.face(p.white, [f.at(s * inner, 22.07, w), f.at(s * g.eave, 22.07, w), f.at(s * g.eave, roof(g.eave), w), f.at(s * inner, roof(inner), w)], f.out);
    sink.face(p.white, [f.at(s * inner, 22.07, 0.03), f.at(s * inner, 22.07, w), f.at(s * inner, roof(inner), w), f.at(s * inner, roof(inner), 0.03)], [f.right[0] * -s, 0, f.right[2] * -s]);
  }
}

/** Eaves, friezes, both front gables and the boarded triangles at the two ends of the house. */
export const roofEdges = (p: GammaPaint, plain: Finish): Part => ({ sink }) => {
  for (const path of eaves) moulding(sink, p.white, path, sink.far ? farGutter : gutter);
  for (const path of friezes) moulding(sink, p.white, path, board);
  endOf(sink, p.white, eaves[0][0], [0, 1], [-1, 0]);
  endOf(sink, p.white, eaves[1][0], [1, 0], [0, 1]);
  endOf(sink, p.white, eaves[1][5], [1, 0], [0, -1]);
  endOf(sink, p.white, eaves[2][0], [1, 0], [0, 1]);
  endOf(sink, p.white, eaves[2][2], [0, -1], [-1, 0]);
  endOf(sink, p.white, eaves[3][2], [0, 1], [1, 0]);
  const big = facing(BIG.x, 0, BIG.ridge, 90), little = facing(SMALL.x, 0, SMALL.ridge, 90);
  gable(sink, p, big, BIG, [-4.23, 4.26], p.siding, [3.34, 3.4]);
  gable(sink, p, little, { ...SMALL } as typeof BIG, [-3.1, 3], p.siding, [2.55, 2.55]);
  // The ends of the long roof, whose ridge is not over the middle.
  const under = (x: number) => 24.26 - (x > RIDGE ? 0.475 * (x - RIDGE) : 0.537 * (RIDGE - x)) - 0.12;
  for (const [z, way] of [[SOUTH, 180], [NORTH, 0]] as const) {
    const f = facing(0, 0, z, way), w = 0.03, at = (x: number, y: number): Vec => [x, y, z + f.nz * w];
    sink.face(plain, [at(WEST, 21.89), at(EAST, 21.89), at(EAST, under(EAST)), at(RIDGE, under(RIDGE)), at(WEST, under(WEST))], f.out);
  }
  const south = facing(RIDGE, 0, SOUTH, 180), north = facing(RIDGE, 0, NORTH, 0), peak: Pt = [0, 24.26];
  rake(sink, p.white, south, [4.74, 22.01], peak, 0.8);
  rake(sink, p.white, south, [-4.24, 21.98], peak, 0.8);
  rake(sink, p.white, north, [4.24, 21.98], peak, 0.9);
  rake(sink, p.white, north, [-3.9, 22.41], peak, 0.9);
  if (sink.far) return;
  sink.quiet = true;
  // Board joints under the level eaves that a walker sees.
  const seams = (x: number, from: number, to: number) => { for (let z = from; z < to; z += 0.13) sink.face(p.grey, [[x + 0.03, 21.888, z], [x + 0.6, 21.888, z], [x + 0.6, 21.888, z + 0.008], [x + 0.03, 21.888, z + 0.008]], [0, -1, 0]); };
  seams(EAST, SMALL.south + 0.8, BIG.north - 0.7);
  seams(EAST, 482.1, SOUTH);
  seams(BIG.x, BIG.north + 0.1, BIG.ridge - 3.3);
  for (let x = EAST + 0.1; x < BIG.x + 0.6; x += 0.13) sink.face(p.grey, [[x, 21.888, BIG.north - 0.03], [x + 0.008, 21.888, BIG.north - 0.03], [x + 0.008, 21.888, BIG.north - 0.6], [x, 21.888, BIG.north - 0.6]], [0, -1, 0]);
  sink.quiet = false;
  sign(sink, p, big);
};

/** A thin square bar between two points. */
export function rod(sink: Sink, finish: Finish, a: Vec, b: Vec, t: number) {
  const d = [0, 1, 2].map((k) => b[k] - a[k]), long = Math.hypot(d[0], d[1], d[2]), flat = Math.hypot(d[0], d[2]);
  const side: Vec = flat < 1e-6 ? [1, 0, 0] : [-d[2] / flat, 0, d[0] / flat];
  const up: Vec = [(d[1] * side[2] - d[2] * side[1]) / long, (d[2] * side[0] - d[0] * side[2]) / long, (d[0] * side[1] - d[1] * side[0]) / long];
  const at = (p: Vec, i: number, j: number): Vec => [0, 1, 2].map((k) => p[k] + (side[k] * i + up[k] * j) * t) as unknown as Vec;
  for (const [i, j, k, l] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) {
    const n = [0, 1, 2].map((m) => side[m] * (i + k) + up[m] * (j + l)) as unknown as Vec;
    sink.face(finish, [at(a, i, j), at(a, k, l), at(b, k, l), at(b, i, j)], n);
  }
}

/** Letters, round window and the two lamps on the big gable. */
function sign(sink: Sink, p: GammaPaint, f: Frame) {
  sink.quiet = true;
  block(sink, p.white, f, [-4.23, 3.3], [21.925, 21.955], [0.05, 0.075], { left: false, right: false });
  block(sink, p.white, f, [-4.23, 3.3], [22.19, 22.24], [0.05, 0.085], { left: false, right: false });
  sink.quiet = false;
  block(sink, p.white, f, [-0.39, 0.75], [21.75, 22.17], [0.05, 0.095]);
  raised(sink, p.black, f.shift(0.18, 21.785, 0.095), "\u0393\u03a6\u0392", 0.35, { out: 0.03, gap: 0.1 });

  const c = f.shift(0.14, 22.98), n = 28, ring = (r: number, w: number, i: number) => c.at(Math.sin((i / n) * 2 * Math.PI) * r, Math.cos((i / n) * 2 * Math.PI) * r, w);
  const way = (i: number, s: number): Vec => { const a = ((i + 0.5) / n) * 2 * Math.PI; return [f.right[0] * Math.sin(a) * s, Math.cos(a) * s, f.right[2] * Math.sin(a) * s]; };
  for (let i = 0; i < n; i++) {
    const band = (r0: number, w0: number, r1: number, w1: number, front: Vec) => sink.face(p.white, [ring(r0, w0, i), ring(r0, w0, i + 1), ring(r1, w1, i + 1), ring(r1, w1, i)], front);
    band(0.42, 0.03, 0.42, 0.08, way(i, 1));
    band(0.42, 0.08, 0.3, 0.08, f.out);
    band(0.3, 0.08, 0.3, 0.055, way(i, -1));
    band(0.3, 0.055, 0.255, 0.055, f.out);
    band(0.255, 0.055, 0.255, 0.035, way(i, -1));
  }
  sink.face("glass", Array.from({ length: n }, (_, i) => ring(0.26, 0.036, i)), f.out);
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI) / 3, [cu, cv] = [Math.cos(a), Math.sin(a)], t = 0.014;
    sink.face(p.white, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => c.at(cu * 0.26 * i - cv * t * j, cv * 0.26 * i + cu * t * j, 0.05)), f.out);
  }
  for (const [u, v] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) block(sink, p.white, c, u ? [u > 0 ? 0.31 : -0.48, u > 0 ? 0.48 : -0.31] : [-0.055, 0.055], v ? [v > 0 ? 0.31 : -0.48, v > 0 ? 0.48 : -0.31] : [-0.055, 0.055], [0.03, 0.095]);

  sink.quiet = true;
  for (const u of [0.69, -0.62]) {
    const g = f.shift(u, 22.7);
    block(sink, p.black, g, [-0.05, 0.05], [-0.05, 0.05], [0.03, 0.055]);
    rod(sink, p.black, g.at(0, 0, 0.05), g.at(0, 0.23, 0.42), 0.011);
    rod(sink, p.black, g.at(0, 0.23, 0.42), g.at(0, 0.2, 0.48), 0.011);
    turnedShaft(sink, p.black, g.at(0, 0, 0.48), [[0.03, 0.045], [0.06, 0.042], [0.18, 0.04], [0.21, 0.015]], 8, true);
  }
  sink.quiet = false;
}

/** Downspouts and pipes painted like the brick, two floodlights, the hydrant plate and bell, a wall box and the outdoor unit. */
export const fittings = (p: GammaPaint): Part => ({ sink, ground, low }) => {
  const wall = (x: number, z: number) => facing(x, 0, z, 90);
  for (const [x, z] of [[BIG.x, 471.32], [BIG.x, 464.6], [EAST, 490.95]]) {
    const f = wall(x, z), foot = ground(x + 0.1, z);
    block(sink, p.red, f, [-0.05, 0.05], [foot, 21.42], [0.025, 0.105], { bottom: false });
    if (sink.far) continue;
    for (const [y0, y1, w] of [[21.38, 21.44, 0.075], [21.44, 21.58, 0.11], [21.58, 21.62, 0.13]]) block(sink, p.red, f, [-w, w], [y0, y1], [0, 0.09 + w * 0.7]);
    // White elbow from the gutter.
    block(sink, p.white, f, [-0.045, 0.045], [21.6, 21.89], [0.05, 0.13]);
    for (const y of [16.9, 18.7, 20.4]) block(sink, p.red, f, [-0.075, 0.075], [y, y + 0.04], [0, 0.11]);
  }
  if (sink.far) return;
  sink.quiet = true;
  const f = wall(BIG.x, 467.82);
  block(sink, p.red, f, [-0.018, 0.018], [16.13, 21.63], [0, 0.04]);
  block(sink, p.red, f, [-2.3, 0.9], [19.455, 19.485], [0.035, 0.065]);
  block(sink, p.red, f.shift(0.56), [-0.05, 0.05], [15, 16.2], [0, 0.1]);
  // Thin pipes under the portico, seen in the old picture of the entrance.
  for (const z of [475.03, 481.63]) block(sink, p.red, wall(EAST, z), [-0.014, 0.014], [19.48, 21.83], [0, 0.03]);
  block(sink, p.red, wall(EAST, 474.6), [-0.45, 0.45], [19.455, 19.48], [0.035, 0.06]);
  sink.quiet = false;
  for (const [x, z] of [[BIG.x, 464.2], [SMALL.x, 450.6]]) {
    const g = wall(x, z);
    block(sink, "black", g, [-0.05, 0.05], [17.8, 17.92], [0, 0.07]);
    for (const s of [-1, 1]) turnedShaft(sink, "black", g.at(s * 0.09, 17.82, 0.13), [[0, 0.05], [0.12, 0.035]], 8, true);
  }
  block(sink, p.white, wall(BIG.x, 468.83), [-0.13, 0.13], [15.84, 15.94], [0, 0.036]);
  block(sink, p.red, wall(BIG.x, 470.88), [-0.05, 0.05], [16.95, 17.13], [0, 0.07]);
  // Black box on the wall beside the porch rail.
  const box = wall(BIG.x, 471.02);
  block(sink, p.black, box, [-0.36, 0.16], [16.9, 17.34], [0.1, 0.62], { back: true });
  sink.face(p.black, [box.at(-0.39, 17.34, 0.66), box.at(0.19, 17.34, 0.66), box.at(0.19, 17.44, 0.1), box.at(-0.39, 17.44, 0.1)], [0, 1, 0]);
  for (const s of [-0.39, 0.19]) sink.face(p.black, [box.at(s, 17.34, 0.1), box.at(s, 17.34, 0.66), box.at(s, 17.44, 0.1)], [0, 0, s < 0 ? 1 : -1]);
  // Heat pump on the lawn, its fan toward the north.
  const y = ground(-159.1, 465) - 0.05, unit = facing(-159.12, y, 464.86, 0);
  block(sink, p.white, unit, [-0.42, 0.42], [0.05, 0.72], [-0.36, 0], { back: true });
  const fan = Array.from({ length: 16 }, (_, i) => unit.at(0.1 + Math.cos((i / 8) * Math.PI) * 0.25, 0.39 + Math.sin((i / 8) * Math.PI) * 0.25, 0.006));
  sink.face("dark", fan, unit.out);
  sink.quiet = true;
  for (let i = -4; i <= 4; i++) block(sink, p.white, unit, [0.1 - Math.sqrt(0.0625 - (i * 0.05) ** 2), 0.1 + Math.sqrt(0.0625 - (i * 0.05) ** 2)], [0.385 + i * 0.05, 0.395 + i * 0.05], [0.006, 0.014], { left: false, right: false });
  sink.quiet = false;
  low([[-159.54, 464.86], [-158.7, 464.86], [-158.7, 465.22], [-159.54, 465.22]]);
};
