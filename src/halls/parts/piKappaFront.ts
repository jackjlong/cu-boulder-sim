import { block, clapboard, type Finish, type Frame, type Part, type Pt, type Sink, type Vec } from "../../kit/index.ts";
import { at, cream, darkStone, house, letterBlue, northOf, put, roofing, southOf, trim, way, white, type Span } from "./piKappaFrame.ts";
import { bar } from "./fijiShapes.ts";

// Everything fixed to the walls of the front block. The front is solved from three photographs whose cameras agree with the
// laser scan, and the south side from one.
export const wall = { front: -0.96, south: -5.7, north: 7.1, back: -11.19, floor: 1 } as const;
export const doorway = 0.71;
const front = house.shift(0, 0, wall.front), south = southOf(wall.south), north = northOf(wall.north);

/** Lead bars of an upper sash: uprights that turn into crossing pointed arches, as at every old window of this house. */
export function leads(sink: Sink, f: Frame, [u0, u1]: Span, [v0, v1]: Span, w: number, bays: number, extra?: number) {
  if (sink.far) return;
  sink.quiet = true;
  const wide = (u1 - u0) / bays, spring = v0 + (v1 - v0) * 0.42, half = 0.006, grey: Finish = "steel";
  const strip = (a: Pt, b: Pt) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), s = (-(b[1] - a[1]) / long) * half, t = ((b[0] - a[0]) / long) * half;
    sink.face(grey, [f.at(a[0] + s, a[1] + t, w), f.at(b[0] + s, b[1] + t, w), f.at(b[0] - s, b[1] - t, w), f.at(a[0] - s, a[1] - t, w)], f.out);
  };
  for (let i = 0; i <= bays; i++) {
    const u = u0 + i * wide;
    if (i > 0 && i < bays) strip([u, v0], [u, spring]);
    for (const s of [-1, 1]) {
      if (i + s < 0 || i + s > bays) continue;
      const point = (t: number): Pt => [u + s * wide * t * t, spring + (v1 - spring) * t];
      for (let k = 0; k < 3; k++) strip(point(k / 3), point((k + 1) / 3));
    }
  }
  // The lower bar of the storm window.
  if (extra) block(sink, white, f, [u0, u1], [extra - 0.02, extra + 0.02], [w, w + 0.02], { left: false, right: false });
  sink.quiet = false;
}

/** Leads of a sash given by its middle, its width and its foot and top. */
const sash = (sink: Sink, f: Frame, middle: number, wide: number, [v0, v1]: Span, bays = 4, storm = false) =>
  leads(sink, f, [middle - wide / 2 + 0.06, middle + wide / 2 - 0.06], [(v0 + v1) / 2 + 0.025, v1 - 0.06], -0.075, bays, storm ? v0 + (v1 - v0) * 0.3 : undefined);

/** Rough lintels and sills: [from, to, foot, top] on each wall. */
const stones: [Frame, readonly (readonly [number, number, number, number])[]][] = [
  [front, [
    [-3.75, -2.37, 4.66, 4.77], [-0.87, 0.04, 5.29, 5.4], [0.24, 1.23, 4.66, 4.77], [1.45, 2.34, 5.3, 5.41], [3.82, 5.2, 4.66, 4.77],
    [-3.87, -2.29, 3.33, 3.58], [-3.87, -2.28, 1.29, 1.39], [3.79, 5.36, 3.33, 3.58], [3.8, 5.38, 1.29, 1.39],
  ]],
  [south, [
    [-10.16, -8.8, 4.67, 4.78], [-7.04, -5.36, 5.86, 6.1], [-7.06, -5.36, 3.7, 3.81], [-2.86, -1.44, 4.67, 4.78],
    [-10.5, -8.2, 2.1, 2.22], [-6.56, -5.78, 3.04, 3.27], [-6.56, -5.76, 1.9, 2.01], [-2.9, -1.4, 3.3, 3.55], [-2.9, -1.4, 1.29, 1.39],
  ]],
  // A guess, after two partial photographs.
  [north, [[2.3, 4, 3.33, 3.58], [2.3, 4, 1.29, 1.39], [2.46, 3.84, 4.67, 4.78], [7.75, 8.95, 3.2, 3.42], [7.75, 8.95, 1.45, 1.55], [7.9, 8.8, 4.95, 5.05]]],
];

function fittings(sink: Sink) {
  for (const [f, list] of stones) for (const [a, b, c, d] of list) block(sink, darkStone, f, [a, b], [c, d], [0, d - c > 0.15 ? 0.07 : 0.1]);
  for (const x of [-3.03, 4.5]) sash(sink, front, x, 1.08, [4.77, 6.41], 4, true);
  for (const x of [-3.07, 4.56]) sash(sink, front, x, 1.3, [1.39, 3.24], 4, true);
  sash(sink, front, 1.875, 0.6, [5.41, 6.42], 2);
  leads(sink, front, [-0.64, -0.24], [5.5, 6.3], -0.075, 2);
  for (const x of [-9.48, -2.15]) sash(sink, south, x, 1.08, [4.78, 6.41]);
  sash(sink, south, -2.15, 1, [1.39, 3.24]);
  sash(sink, north, 3.15, 1.3, [1.39, 3.24]);
  sash(sink, north, 3.15, 1.08, [4.78, 6.41]);
  // A dark course over the pale foundation, broken by basement openings.
  for (const [f, spans] of [[south, [[-11.1, -9.75], [-8.75, -6.75], [-5.7, wall.front]]], [north, [[-wall.front, -wall.back]]]] as [Frame, Span[]][])
    for (const span of spans) block(sink, trim, f, span, [0.8, 0.95], [0, 0.035]);
  for (const x of [-9.25, -6.22]) block(sink, "dark", south, [x - 0.5, x + 0.5], [0.3, 1], [0, 0.03]);
}

function entry(sink: Sink) {
  const f = front, floor = wall.floor, face = 0.05;
  // The dark frame: a beam across the wall, posts beside the door and panels under the side lights.
  block(sink, trim, f, [-0.43, 1.94], [3.12, 3.46], [0, 0.12]);
  if (sink.far) {
    block(sink, trim, f, [-0.33, 1.77], [floor, 3.12], [0, face]);
    return block(sink, white, f, [0.22, 1.19], [floor, 3.04], [0, face + 0.02]);
  }
  for (const [a, b] of [[-0.33, -0.23], [0.08, 0.22], [1.19, 1.28], [1.6, 1.77]]) block(sink, trim, f, [a, b], [floor, 3.12], [0, face + 0.02]);
  block(sink, trim, f, [-0.23, 1.6], [3.03, 3.12], [0, face]);
  for (const [a, b] of [[-0.23, 0.08], [1.28, 1.6]]) {
    sink.face("glass", [f.at(a, 1.74, 0.012), f.at(b, 1.74, 0.012), f.at(b, 3.03, 0.012), f.at(a, 3.03, 0.012)], f.out);
    block(sink, trim, f, [a, b], [floor, 1.74], [0, 0.025]);
    block(sink, trim, f, [a + 0.05, b - 0.05], [floor + 0.12, 1.62], [0, 0.04]);
  }
  // White door with one tall pane, a keypad and a lever.
  block(sink, white, f, [0.22, 1.19], [floor + 0.02, 3.03], [0, 0.045]);
  for (const [u, v] of [[[0.22, 0.28], [floor, 3.03]], [[1.13, 1.19], [floor, 3.03]], [[0.28, 1.13], [2.97, 3.03]]] as [Span, Span][]) block(sink, white, f, u, v, [0, 0.075]);
  for (const [u, v] of [[[0.38, 0.43], [1.9, 2.92]], [[0.98, 1.03], [1.9, 2.92]], [[0.43, 0.98], [1.9, 1.95]], [[0.43, 0.98], [2.87, 2.92]]] as [Span, Span][]) block(sink, white, f, u, v, [0.045, 0.06]);
  sink.face("glass", [f.at(0.43, 1.95, 0.049), f.at(0.98, 1.95, 0.049), f.at(0.98, 2.87, 0.049), f.at(0.43, 2.87, 0.049)], f.out);
  block(sink, "black", f, [1.06, 1.12], [2.08, 2.2], [0.045, 0.075]);
  block(sink, "metal", f, [1, 1.12], [1.97, 2], [0.045, 0.1]);
  block(sink, trim, f, [0.2, 1.21], [floor, floor + 0.03], [0, 0.1]);
  // Lanterns, the house number read downward, and a bell.
  for (const u of [-0.52, 2]) {
    block(sink, "black", f, [u - 0.03, u + 0.03], [2.78, 3], [0, 0.03]);
    block(sink, "black", f, [u - 0.02, u + 0.02], [3.02, 3.05], [0, 0.17]);
    block(sink, "black", f, [u - 0.075, u + 0.075], [2.96, 3.02], [0.09, 0.24]);
    block(sink, "glass", f, [u - 0.055, u + 0.055], [2.77, 2.96], [0.11, 0.22]);
    block(sink, "black", f, [u - 0.065, u + 0.065], [2.73, 2.77], [0.1, 0.23]);
    for (const [a, b] of [[-1, 0.1], [1, 0.1], [-1, 0.22], [1, 0.22]]) block(sink, "black", f, [u + a * 0.055 - 0.008, u + a * 0.055 + 0.008], [2.77, 2.96], [b, b + 0.012]);
  }
  sink.quiet = true;
  const one: [Span, Span][] = [[[-0.012, 0.012], [0, 0.12]]], four: [Span, Span][] = [[[0.012, 0.032], [0, 0.12]], [[-0.035, 0.012], [0.035, 0.053]], [[-0.035, -0.017], [0.053, 0.12]]];
  [one, four, four, one].forEach((digit, i) => {
    for (const [[a, b], [c, d]] of digit) block(sink, "black", f, [-0.755 + a, -0.755 + b], [2.82 - i * 0.157 + c, 2.82 - i * 0.157 + d], [0, 0.015]);
  });
  block(sink, white, f, [-0.62, -0.54], [2.05, 2.15], [0, 0.03]);
  sink.quiet = false;
}

/** The hood over the door: a small bell-cast gable with returns, on two thin posts, and a round arch cut in its front. */
function hood(sink: Sink) {
  const mid = 0.68, out = 0.74, back = wall.front, tip = 1.4, low = 3.44, kink: Pt = [1.08, 3.58], peak = 4.25, under = 3.27;
  const p = (s: number, [u, y]: Pt, w: number) => at(mid + s * u, y, w);
  for (const s of [-1, 1]) {
    sink.face(roofing, [p(s, [0, peak], out), p(s, kink, out), p(s, kink, back), p(s, [0, peak], back)], [0, 1, 0]);
    sink.face(roofing, [p(s, kink, out), p(s, [tip, low], out), p(s, [tip, low], back), p(s, kink, back)], [0, 1, 0]);
    // Edge along the side, and the return on the front with its own little slope.
    sink.face(roofing, [p(s, [tip, low], out), p(s, [tip, low], back), p(s, [tip, under], back), p(s, [tip, under], out)], way(s, 0, 0));
    sink.face(roofing, [p(s, [tip, low], out), p(s, [0.6, low - 0.02], out), p(s, [0.57, under], out), p(s, [tip, under], out)], way(0, 0, 1));
    sink.face(roofing, [p(s, [tip, low], out), p(s, [0.6, low - 0.02], out), p(s, [0.78, 3.6], out - 0.22), p(s, kink, out - 0.22)], [0, 1, 0]);
    sink.face(roofing, [p(s, [0.6, low - 0.02], out), p(s, [0.57, under], out), p(s, [0.57, under], out - 0.22), p(s, [0.78, 3.6], out - 0.22)], way(-s, 0, 0));
    sink.face(cream, [p(s, [tip, under], out), p(s, [0.52, under], out), p(s, [0.52, under], back), p(s, [tip, under], back)], [0, -1, 0]);
    // Rake board of the open gable.
    const a = p(s, [0, peak - 0.055], out), b = p(s, [kink[0], kink[1] - 0.055], out);
    bar(sink, roofing, a, b, 0.05, 0.13);
  }
  // Cream board between the rakes and the arch, and the barrel behind it.
  const r = 0.52, n = sink.far ? 4 : 14, board = out - 0.05;
  const arc = Array.from({ length: n + 1 }, (_, i): Pt => { const a = (i / n) * Math.PI; return [-r * Math.cos(a), 3.28 + r * Math.sin(a)]; });
  const rim = ([u]: Pt): Pt => [u * 1.6, 4.14 - Math.abs(u * 1.6) * 0.62];
  for (let i = 0; i < n; i++) {
    const [a, b] = [arc[i], arc[i + 1]];
    sink.face(cream, [p(1, a, board), p(1, b, board), p(1, rim(b), board), p(1, rim(a), board)], way(0, 0, 1));
    sink.face(cream, [p(1, a, board), p(1, b, board), p(1, b, back), p(1, a, back)], way(-(a[0] + b[0]), -1.2, 0));
  }
  put(sink, clapboard([0.62, 0.57, 0.47], { exposure: 0.09 }), [mid - r - 0.05, mid + r + 0.05], [3.4, 3.85], [back, back + 0.02]);
  for (const u of [-0.33, 1.67]) put(sink, trim, [u - 0.055, u + 0.055], [wall.floor, under], [0.4, 0.51], { top: false, bottom: false });
}

/** Blue letters on the wall, in the photograph of 2025. */
function letters(sink: Sink) {
  const f = front, w: Span = [0.02, 0.06], stroke = (u: Span, v: Span) => block(sink, letterBlue, f, u, v, w, { back: true });
  // Pi
  stroke([-1.94, -1.3], [5.815, 5.885]);
  for (const u of [-1.86, -1.5]) { stroke([u, u + 0.12], [5.35, 5.815]); stroke([u - 0.075, u + 0.195], [5.288, 5.35]); }
  // Kappa: a stem, and two slanting strokes with feet.
  stroke([-1.88, -1.76], [4.49, 4.965]);
  for (const [a, b] of [[4.433, 4.49], [4.965, 5.022]]) { stroke([-1.95, -1.69], [a, b]); stroke([-1.6, -1.35], [a, b]); }
  const slant = (a: Pt, b: Pt) => bar(sink, letterBlue, f.at(...a, 0.04), f.at(...b, 0.04), 0.04, 0.1);
  slant([-1.78, 4.69], [-1.47, 4.98]);
  slant([-1.7, 4.77], [-1.46, 4.475]);
  // Phi: a stem through a ring.
  const mid = -1.65, y = 3.897, n = sink.far ? 8 : 20;
  stroke([mid - 0.05, mid + 0.05], [3.65, 4.145]);
  for (const v of [3.598, 4.145]) stroke([mid - 0.125, mid + 0.125], [v, v + 0.052]);
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map((k) => (k / n) * 2 * Math.PI), ring = (t: number, u: number, v: number, d: number): Vec => f.at(mid + u * Math.cos(t), y + v * Math.sin(t), d);
    sink.face(letterBlue, [ring(a, 0.228, 0.19, w[1]), ring(b, 0.228, 0.19, w[1]), ring(b, 0.13, 0.13, w[1]), ring(a, 0.13, 0.13, w[1])], f.out);
    if (!sink.far) sink.face(letterBlue, [ring(a, 0.228, 0.19, w[1]), ring(b, 0.228, 0.19, w[1]), ring(b, 0.228, 0.19, w[0]), ring(a, 0.228, 0.19, w[0])], way(Math.cos((a + b) / 2), Math.sin((a + b) / 2), 0));
  }
}

/** The street dormer: an arched light in a dark ring, a dark band under the rakes, and eaves that turn the corner. */
export const gable = { ridge: 0.69, peak: 10.33, slope: 0.43, eave: 9.38, face: -1.49, front: -0.82 } as const;
function dormer(sink: Sink) {
  const f = house.shift(0, 0, gable.face), mid = 0.72, spring = 9.155, n = sink.far ? 5 : 16;
  const ring = (i: number, r: number, h: number): Pt => { const a = (i / n) * Math.PI; return [mid - r * Math.cos(a), spring + h * Math.sin(a)]; };
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [ring(i, 0.545, 0.575), ring(i + 1, 0.545, 0.575), ring(i + 1, 0.35, 0.385), ring(i, 0.35, 0.385)];
    sink.face(trim, [a, b, c, d].map(([u, v]) => f.at(u, v, 0.06)), f.out);
    sink.face(trim, [f.at(...a, 0), f.at(...b, 0), f.at(...b, 0.06), f.at(...a, 0.06)], way((a[0] + b[0]) / 2 - mid, 0.3, 0));
    sink.face("glass", [f.at(mid, spring, 0.02), f.at(...d, 0.02), f.at(...c, 0.02)], f.out);
  }
  for (const [a, b] of [[-0.92, mid - 0.5], [mid + 0.5, 2.36]]) block(sink, trim, f, [a, b], [9.06, 9.3], [0, 0.04]);
  block(sink, trim, f, [mid - 0.545, mid + 0.545], [9.06, spring], [0, 0.06]);
  const { ridge, peak, slope, eave, face, front: tip } = gable;
  for (const s of [-1, 1]) {
    const side = (d: number, y: number, w: number) => at(ridge + s * d, y, w);
    bar(sink, trim, side(0, peak - 0.2, face + 0.02), side(1.6, peak - 0.2 - 1.6 * slope, face + 0.02), 0.04, 0.17);
    // Flat boards under the sides, and the returns on the front.
    sink.face(cream, [side(1.6, eave - 0.1, -4.6), side(2.18, eave - 0.1, -4.6), side(2.18, eave - 0.1, tip + 0.02), side(1.6, eave - 0.1, tip + 0.02)], [0, -1, 0]);
    sink.face(cream, [side(0.6, eave - 0.1, face), side(1.62, eave - 0.1, face), side(1.62, eave - 0.1, tip), side(0.6, eave - 0.1, tip)], [0, -1, 0]);
    const [a, b] = s < 0 ? [ridge - 2.2, ridge - 0.58] : [ridge + 0.6, ridge + 2.2];
    put(sink, trim, [a, b], [eave - 0.14, eave + 0.03], [tip - 0.06, tip + 0.01]);
    put(sink, trim, s < 0 ? [b - 0.04, b] : [a, a + 0.04], [eave - 0.14, eave + 0.03], [face, tip]);
    sink.face(roofing, [side(0.6, eave + 0.03, tip), side(2.2, eave + 0.03, tip), side(1.5, eave + 0.24, face), side(0.75, eave + 0.24, face)], [0, 1, 0]);
  }
  if (sink.far) return;
  leads(sink, f, [mid - 0.24, mid + 0.24], [spring + 0.01, spring + 0.27], 0.03, 3);
  for (const u of [-0.213, 0.71, 1.65]) leads(sink, f, [u - 0.33, u + 0.33], [8.55, 8.95], -0.055, 4);
}

export const streetFront: Part = ({ sink }) => {
  fittings(sink);
  entry(sink);
  hood(sink);
  letters(sink);
  dormer(sink);
};
