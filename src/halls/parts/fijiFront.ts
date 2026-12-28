import { block, facing, type Finish, type Frame, type Part, type Pt, type Sink, type Vec } from "../../kit/index.ts";
import { aluminium, doorWood, red, roofing, timber, white } from "./fijiFinishes.ts";
import { downpipe, hang, porch } from "./fijiPorch.ts";
import { bar, solid } from "./fijiShapes.ts";

// Everything fixed to the street front above and behind the porch. On both frames `u` is the survey's z and `v` a scene height.
const brick = facing(porch.wall, 0, 0, 270);
export const gableWall = -542.6;
const gable = facing(gableWall, 0, 0, 270);
type Span = readonly [number, number];

/** Top of the front gable's roof above a point of the wall. */
export const middle = 117.21, peak = 26.54, slope = 0.857;
const rakeAt = (z: number) => peak - slope * Math.abs(z - middle);

/** A strip that follows a line on a wall, `wide` across and standing `out` from it. */
function strap(sink: Sink, finish: Finish, f: Frame, line: readonly Pt[], wide: (share: number) => number, [w0, w1]: Span) {
  const n = line.length - 1;
  const edge = line.map(([u, v], i): [Pt, Pt] => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(n, i + 1)]], long = Math.hypot(b[0] - a[0], b[1] - a[1]), half = wide(i / n) / 2;
    const [du, dv] = [(-(b[1] - a[1]) / long) * half, ((b[0] - a[0]) / long) * half];
    return [[u + du, v + dv], [u - du, v - dv]];
  });
  for (let i = 0; i < n; i++) {
    const [[a, b], [c, d]] = [edge[i], edge[i + 1]];
    sink.face(finish, [f.at(...a, w1), f.at(...b, w1), f.at(...d, w1), f.at(...c, w1)], f.out);
    for (const [p, q, s] of [[a, c, 1], [b, d, -1]] as const) {
      const o = [a[0] - b[0], a[1] - b[1]], x = f.right;
      sink.face(finish, [f.at(...p, w0), f.at(...q, w0), f.at(...q, w1), f.at(...p, w1)], [x[0] * o[0] * s, o[1] * s, x[2] * o[0] * s]);
    }
  }
}

/** Rounds a line through its points. */
const smooth = (p: readonly Pt[], cuts = 4): Pt[] => p.slice(1).flatMap((_, i) => {
  const [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]];
  return Array.from({ length: cuts + (i === p.length - 2 ? 1 : 0) }, (_, k): Pt => {
    const t = k / cuts;
    return [0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)) as unknown as Pt;
  });
});

/** Red boards around an opening, with a deep one over it and a cap on that. */
function casing(sink: Sink, [u0, u1]: Span, [v0, v1]: Span, hole: { u: Span; v: Span }) {
  block(sink, red, gable, [u0, hole.u[0]], [v0, hole.v[1]], [0, 0.035], { top: false });
  block(sink, red, gable, [hole.u[1], u1], [v0, hole.v[1]], [0, 0.035], { top: false });
  block(sink, red, gable, [u0, u1], [hole.v[1], v1], [0, 0.04]);
  block(sink, red, gable, [u0 - 0.03, u1 + 0.03], [v1, v1 + 0.04], [0, 0.075]);
  if (hole.v[0] - v0 > 0.02) block(sink, red, gable, [u0, u1], [v0, hole.v[0]], [0, 0.05]);
}

function entrance(sink: Sink) {
  const f = brick, floor = porch.floor, back = -0.14;
  if (sink.far) {
    block(sink, white, f, [114.16, 115.88], [floor, 19.17], [back, -0.1]);
    block(sink, doorWood, f, [114.93, 115.8], [floor, 18.92], [-0.1, -0.09]);
    return block(sink, "glass", f, [114.34, 114.7], [17.5, 18.98], [-0.1, -0.09]);
  }
  // Frame: jambs, the post between the side light and the door, head and threshold.
  for (const [a, b] of [[114.16, 114.34], [114.7, 114.93], [115.8, 115.88]]) block(sink, white, f, [a, b], [floor, 19.17], [back, 0.02]);
  block(sink, white, f, [114.34, 115.8], [18.94, 19.17], [back, 0.01]);
  block(sink, timber, f, [114.9, 115.83], [floor, floor + 0.04], [back, 0.04]);
  // Side light over a sunk panel.
  sink.face("glass", [f.at(114.34, 17.5, -0.1), f.at(114.7, 17.5, -0.1), f.at(114.7, 18.94, -0.1), f.at(114.34, 18.94, -0.1)], f.out);
  block(sink, white, f, [114.34, 114.7], [17.42, 17.5], [back, -0.02]);
  block(sink, white, f, [114.34, 114.7], [floor, 17.42], [back, -0.06]);
  for (const [a, b] of [[114.34, 114.4], [114.64, 114.7]]) block(sink, white, f, [a, b], [floor, 17.42], [-0.06, -0.03]);
  for (const v of [floor, 17.34]) block(sink, white, f, [114.4, 114.64], [v, v + 0.08], [-0.06, -0.03]);
  // Six-panel door, brass knob and lock.
  block(sink, doorWood, f, [114.93, 115.8], [floor + 0.04, 18.94], [back, -0.1]);
  for (const [v0, v1] of [[16.98, 17.55], [17.72, 18.42], [18.54, 18.8]])
    for (const u of [115.05, 115.41]) {
      block(sink, timber, f, [u - 0.015, u + 0.285], [v0 - 0.015, v1 + 0.015], [-0.1, -0.097]);
      block(sink, doorWood, f, [u + 0.02, u + 0.25], [v0 + 0.02, v1 - 0.02], [-0.1, -0.085]);
    }
  block(sink, "copper", f, [115.0, 115.045], [17.68, 17.725], [-0.1, -0.03]);
  block(sink, "copper", f, [115.0, 115.045], [17.86, 17.9], [-0.1, -0.08]);
}

const digits: Record<string, readonly (readonly [Span, Span])[]> = {
  1: [[[-0.013, 0.013], [0, 0.18]], [[-0.035, -0.013], [0.135, 0.158]]],
  4: [[[0.016, 0.04], [0, 0.18]], [[-0.045, 0.016], [0.055, 0.079]], [[-0.045, -0.021], [0.079, 0.18]]],
};

/** Wall-mounted things under the porch roof. */
function entryFittings(sink: Sink) {
  const f = brick;
  block(sink, timber, f, [114.03, 116], [19.18, 19.43], [0, 0.05]);
  if (sink.far) return;
  sink.quiet = true;
  [..."1114"].forEach((d, i) => {
    for (const [[a, b], [c, e]] of digits[d]) block(sink, "black", f, [113.91 + a, 113.91 + b], [18.82 - i * 0.232 + c, 18.82 - i * 0.232 + e], [0, 0.015]);
  });
  sink.quiet = false;
  block(sink, "black", f, [113.66, 114.06], [17.76, 17.98], [0, 0.12]);
  block(sink, "black", f, [113.65, 114.07], [17.98, 18.04], [0, 0.135]);
  // Two flood lights hang from the beam.
  for (const u of [117.2, 117.6]) block(sink, white, facing(porch.front, 0, 0, 270), [u - 0.05, u + 0.05], [19.58, 19.68], [0, 0.12]);
}

function balconyDoor(sink: Sink) {
  const u: Span = [118.08, 119], v: Span = [20.28, 22.27], back = -0.09, leaf = -0.06;
  block(sink, white, gable, u, v, [back, leaf], { left: false, right: false });
  sink.face("glass", [gable.at(118.2, 21.2, leaf + 0.004), gable.at(118.88, 21.2, leaf + 0.004), gable.at(118.88, 22.13, leaf + 0.004), gable.at(118.2, 22.13, leaf + 0.004)], gable.out);
  if (sink.far) return;
  sink.quiet = true;
  for (const a of [118.427, 118.653]) block(sink, white, gable, [a - 0.012, a + 0.012], [21.2, 22.13], [leaf, leaf + 0.018]);
  for (const b of [21.51, 21.82]) block(sink, white, gable, [118.2, 118.88], [b - 0.012, b + 0.012], [leaf, leaf + 0.018]);
  // Crossed boards on the lower half.
  const [w, low, high] = [leaf + 0.012, 20.46, 21.08];
  for (const [p, q] of [[low, high], [high, low]]) bar(sink, white, gable.at(118.2, p, w), gable.at(118.88, q, w), 0.024, 0.075);
  for (const b of [low - 0.09, high]) block(sink, white, gable, [118.12, 118.96], [b, b + 0.08], [leaf, leaf + 0.02]);
  sink.quiet = false;
  block(sink, "metal", gable, [118.9, 118.94], [21.1, 21.14], [leaf, leaf + 0.07]);
}

/** Two scrolls lean on a keystone over the attic window. */
function ornament(sink: Sink) {
  const f = gable, key: Pt[] = [[117.18, 25.1], [117.24, 25.1], [117.29, 25.63], [117.14, 25.63]];
  sink.face(red, key.map(([a, b]) => f.at(a, b, 0.09)), f.out);
  for (const [i, j, s] of [[0, 3, -1], [1, 2, 1]]) sink.face(red, [f.at(...key[i], 0), f.at(...key[j], 0), f.at(...key[j], 0.09), f.at(...key[i], 0.09)], [0, 0, s]);
  block(sink, red, f, [117.12, 117.31], [25.63, 25.67], [0, 0.11]);
  const far = sink.far, half: Pt[] = far
    ? [[0.1, 25.4], [0.19, 25.12], [0.42, 24.93], [0.66, 24.87]]
    : [[0.2, 25.38], [0.205, 25.24], [0.23, 25.09], [0.33, 24.98], [0.47, 24.98], [0.6, 25], [0.7, 24.93], [0.7, 24.82], [0.6, 24.765], [0.51, 24.8], [0.49, 24.88], [0.55, 24.93], [0.625, 24.9], [0.62, 24.845], [0.575, 24.85]];
  for (const s of [-1, 1]) {
    const line = (far ? half : smooth(half, 3)).map(([d, y]): Pt => [middle + s * d, y]);
    strap(sink, red, f, line, (t) => (far ? 0.1 : 0.05 + 0.045 * Math.sin(Math.PI * Math.min(1, t * 1.5))), [0, 0.06]);
    if (far) continue;
    // The small upper curl, and the eye of the lower one.
    const curl = Array.from({ length: 13 }, (_, i): Pt => {
      const a = (i / 12) * 1.75 * Math.PI, r = 0.075 - 0.045 * (i / 12);
      return [middle + s * (0.13 + r * Math.cos(a)), 25.36 + r * Math.sin(a)];
    });
    strap(sink, red, f, curl, () => 0.034, [0, 0.055]);
    block(sink, red, f, [middle + s * 0.59 - 0.03, middle + s * 0.59 + 0.03], [24.845, 24.905], [0, 0.075]);
  }
}

/** Red S-shaped bracket, seen from the side, under the ends of the eaves. */
export function bracket(sink: Sink, z: number, top: number, wall = gableWall) {
  const side = facing(wall, 0, z - 0.05, 0); // `u` runs west to east, reversed: out of the house is to the right.
  if (sink.far) return;
  const line = smooth([[0.05, top - 0.8], [0.12, top - 0.77], [0.13, top - 0.68], [0.075, top - 0.58], [0.07, top - 0.42], [0.13, top - 0.28], [0.23, top - 0.2], [0.29, top - 0.1], [0.24, top - 0.03]], 3);
  strap(sink, red, side, line, (t) => 0.07 + 0.05 * Math.sin(Math.PI * t), [-0.1, 0]);
  strap(sink, red, facing(wall, 0, z + 0.05, 180), line.map(([u, v]): Pt => [-u, v]), (t) => 0.07 + 0.05 * Math.sin(Math.PI * t), [-0.001, 0]);
  solid(sink, red, [wall - 0.05, wall], [top - 0.85, top], [z - 0.05, z + 0.05]);
}

/** The gutters turn the corner and end on the front, under a small roof of their own. */
function returns(sink: Sink) {
  const out = -543.15, tip = out - 0.1, inner = -541.45, top = 22.92, high = 23.23;
  hang(sink, [[inner, 112.93], [out, 112.93], [out, 114.38]], top);
  hang(sink, [[out, 119.99], [out, 121.49], [inner, 121.49]], top);
  for (const [z0, z1, s] of [[112.93, 114.38, 1], [121.49, 119.99, -1]]) {
    const low = top - 0.01, end = z1 + s * 0.03, at = z1 - s * 0.32;
    solid(sink, white, [out, gableWall], [22.8, 22.9], [Math.min(z0, z1), Math.max(z0, z1)]);
    sink.face(roofing, [[tip, low, z0], [tip, low, end], [gableWall, high, at], [gableWall, high, z0]], [0, 1, 0]);
    sink.face(roofing, [[tip, low, end], [gableWall, low, end], [gableWall, high, at]], [0, 1, 0]);
  }
  for (const z of [113.44, 120.99]) bracket(sink, z, 22.8);
  for (const z of [113.31, 121.11]) downpipe(sink, [[-543.05, 22.83, z], [-543.02, 22.68, z], [-542.66, 22.32, z], [-542.66, 20.28, z]]);
}

/** Red rake boards in two steps on both gables, the ends of the shingles over them, and a white bead against the wall. */
function rakes(sink: Sink) {
  for (const [face, wall, s] of [[-543.1, gableWall, -1], [-529.69, -530.18, 1]])
    for (const z of [113.1, 121.32]) {
      const up = (at: number, out: number, y: number): Vec => [face + s * out, rakeAt(at) + y, at], eave = z < middle ? 112.95 : 121.47, inset = s * (wall - face) + 0.02;
      bar(sink, red, up(z, 0.004, -0.1), up(middle, 0.004, -0.1), 0.02, 0.153);
      bar(sink, red, up(z, 0.02, -0.05), up(middle, 0.02, -0.05), 0.04, 0.075);
      bar(sink, roofing, up(eave, 0.02, 0.008), up(middle, 0.02, 0.008), 0.09, 0.025);
      if (!sink.far) bar(sink, white, up(z, inset, -0.255), up(middle, inset, -0.255), 0.04, 0.06);
    }
}

/** Plain white block letters on the balcony rail, as in photographs from December 2020 to February 2022. */
function letters(sink: Sink) {
  const f = facing(-544.83, 0, 0, 270), put = (u: Span, v: Span) => block(sink, white, f, u, v, [0, 0.045], { back: true });
  put([116.09, 116.33], [20.07, 21.1]); // F
  put([116.33, 116.92], [20.88, 21.1]);
  put([116.33, 116.67], [20.57, 20.76]);
  put([117, 117.24], [20.07, 21.1]); // I
  put([117.47, 118.17], [20.92, 21.12]); // J
  put([117.68, 117.92], [20.27, 20.92]);
  put([117.44, 117.92], [20.07, 20.27]);
  put([118.49, 118.74], [20.07, 21.1]); // I
}

export const streetFront: Part = ({ sink }) => {
  entrance(sink);
  entryFittings(sink);
  casing(sink, [115.35, 116.45], [21.31, 22.79], { u: [115.42, 116.39], v: [21.46, 22.41] });
  casing(sink, [118, 119.12], [20.24, 22.79], { u: [118.08, 119], v: [20.28, 22.27] });
  casing(sink, [116.55, 117.89], [23.7, 24.68], { u: [116.68, 117.76], v: [23.76, 24.49] });
  balconyDoor(sink);
  ornament(sink);
  returns(sink);
  rakes(sink);
  letters(sink);
  if (sink.far) return;
  sink.quiet = true;
  for (let i = 0; i < 9; i++) block(sink, white, gable, [116.62 + i * 0.145, 116.66 + i * 0.145], [23.61, 23.69], [0, 0.05]);
  sink.quiet = false;
  block(sink, "black", gable, [119.23, 119.33], [22.1, 22.33], [0, 0.13]);
  // An electric conduit crosses the gable on its way down.
  const pipe: Pt[] = [[118.1, 25.52], [118.1, 23.55], [117.39, 22.86], [117.39, 20.25]];
  for (let i = 1; i < pipe.length; i++) bar(sink, aluminium, gable.at(...pipe[i - 1], 0.025), gable.at(...pipe[i], 0.025), 0.034);
};
