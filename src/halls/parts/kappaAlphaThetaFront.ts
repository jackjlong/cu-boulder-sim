import { block, blocks, Frame, paintedWood, type Finish, type Part, type Pt, type Sink, type Vec } from "../../kit/index.ts";
import { lit } from "../../kit/lit.ts";

// The stone doorway, sign and brick patterns of Kappa Alpha Theta, 1333 University Avenue. Positions are scene metres read
// from the chapter's front views, the view of the door and the CU magazine's picture of the slit window.

/** One even colour with a little grain, for single bricks and stones that take their own tone. */
export const single = (color: readonly [number, number, number], rough = 0.3) => blocks({ high: 30, long: 30, gap: 0, rough, vary: 0, joint: color, mix: [{ color, share: 1 }] });
export const tan = single([0.46, 0.25, 0.135]);
/** Split rose sandstone, laid in a few rough pieces wherever a wall ends or an opening starts. */
export const rock = single([0.4, 0.25, 0.195], 1.1);
export const orange = single([0.38, 0.125, 0.065]);
/** The pale green-white paint of the sign. */
const board = paintedWood([0.6, 0.68, 0.56]);

/** Looks at a wall that faces the street. Across is x and up is the scene height. */
export const south = (z: number) => new Frame([0, 0, z], 0, 1);

/** A steady number from 0 to 1 for the nth piece. */
export const chance = (n: number) => Math.abs(Math.sin(n * 127.1 + 3.7) * 43758.5453) % 1;
export const toned = (sink: Sink, n: number, spread = 0.25) => {
  const k = 1 + (chance(n) - 0.5) * 2 * spread, warm = 1 + (chance(n + 0.37) - 0.5) * 0.12;
  sink.tone = [k * warm, k, k / warm];
};
const plain = (sink: Sink) => { sink.tone = [1, 1, 1]; };

/** A few rough stones, each `[west, east, foot, top]`. */
export function stones(sink: Sink, f: Frame, list: readonly (readonly [number, number, number, number])[], out = 0.05, back = 0) {
  list.forEach(([a, b, c, d], i) => {
    const seed = i * 13 + Math.abs(a * 31 + c * 17);
    toned(sink, seed, 0.16);
    const w = out + 0.012 * chance(seed + 0.6), cut = Math.min(0.03, (d - c) * 0.2, (b - a) * 0.2);
    // Split stone: no corner is square, and the face swells from its edges to an off-centre ridge.
    const off = (k: number, size: number) => (chance(seed + k * 1.7) - 0.5) * Math.min(0.07, size * 0.3), wide = b - a, high = d - c;
    const outer: Pt[] = [[a + off(1, wide), c + off(2, high)], [b + off(3, wide), c + off(4, high)], [b + off(5, wide), d + off(6, high)], [a + off(7, wide), d + off(8, high)]];
    const peak = c + high * (0.35 + chance(seed + 0.2) * 0.35), inner: Pt[] = [[outer[0][0] + cut, peak], [outer[1][0] - cut, peak + off(9, high) * 0.5]];
    const p = ([u, v]: Pt, q: number) => f.at(u, v, q), low = w * 0.55;
    sink.face(rock, [p(outer[0], low), p(outer[1], low), p(inner[1], w), p(inner[0], w)], f.out);
    sink.face(rock, [p(inner[0], w), p(inner[1], w), p(outer[2], low), p(outer[3], low)], f.out);
    sink.face(rock, [p(outer[3], low), p(outer[0], low), p(inner[0], w)], f.out);
    sink.face(rock, [p(outer[1], low), p(outer[2], low), p(inner[1], w)], f.out);
    outer.forEach((q, k) => { const r = outer[(k + 1) % 4]; sink.face(rock, [p(q, back), p(r, back), p(r, low), p(q, low)]); });
  });
  plain(sink);
}

/** A straight strip on a wall, cut square across its length, with its edges. */
export function strip(sink: Sink, finish: Finish, f: Frame, [u0, v0]: Pt, [u1, v1]: Pt, wide: number, out: number, from = 0) {
  const long = Math.hypot(u1 - u0, v1 - v0), a = (-(v1 - v0) / long) * wide / 2, b = ((u1 - u0) / long) * wide / 2;
  const ring: Pt[] = [[u0 - a, v0 - b], [u1 - a, v1 - b], [u1 + a, v1 + b], [u0 + a, v0 + b]];
  sink.face(finish, ring.map(([u, v]) => f.at(u, v, out)), f.out);
  if (out - from < 0.004) return;
  ring.forEach((p, i) => { const q = ring[(i + 1) % 4]; sink.face(finish, [f.at(...p, from), f.at(...q, from), f.at(...q, out), f.at(...p, out)]); });
}

/** Bricks set on edge around the head of an arch. */
export function brickArch(sink: Sink, f: Frame, u: number, spring: number, r: number, wide: number, finish: Finish = tan) {
  const n = Math.round((Math.PI * r) / 0.078);
  const at = (i: number, q: number, w: number): Vec => f.at(u + Math.cos((i * Math.PI) / n) * q, spring + Math.sin((i * Math.PI) / n) * q, w);
  if (sink.far) return;
  sink.quiet = true;
  sink.tone = [1.25, 1.55, 1.95];
  for (let i = 0; i < n; i++) sink.face(finish, [at(i, r, 0.004), at(i, r + wide, 0.004), at(i + 1, r + wide, 0.004), at(i + 1, r, 0.004)], f.out);
  for (let i = 0; i < n; i++) {
    toned(sink, i + u, 0.22);
    const a = i + 0.07, b = i + 0.93;
    sink.face(finish, [at(a, r, 0.013), at(a, r + wide, 0.013), at(b, r + wide, 0.013), at(b, r, 0.013)], f.out);
  }
  plain(sink);
  sink.quiet = false;
}

type Profile = readonly (readonly [radius: number, out: number])[];
/** Runs a profile up one jamb, around the arch and down the other, in separate stones. */
function doorway(sink: Sink, finish: Finish, f: Frame, u: number, foot: number, spring: number, profile: Profile, jambs: boolean, arcs = 20) {
  type Station = readonly [side: number, rise: number, v: number];
  const line: Station[] = [], courses = 5;
  if (jambs) for (let i = 0; i < courses; i++) line.push([-1, 0, foot + ((spring - foot) * i) / courses]);
  for (let i = 0; i <= arcs; i++) line.push([-Math.cos((i * Math.PI) / arcs), Math.sin((i * Math.PI) / arcs), spring]);
  if (jambs) for (let i = courses - 1; i >= 0; i--) line.push([1, 0, foot + ((spring - foot) * i) / courses]);
  const at = ([c, s, v]: Station, [r, w]: readonly [number, number]) => f.at(u + c * r, v + s * r, w);
  for (let i = 1; i < line.length; i++) {
    toned(sink, line[i - 1][1] || line[i][1] ? Math.floor((i - (jambs ? courses : 0) - 1) / 2) + 40 : i * 7, 0.09);
    for (let j = 1; j < profile.length; j++) sink.face(finish, [at(line[i - 1], profile[j]), at(line[i], profile[j]), at(line[i], profile[j - 1]), at(line[i - 1], profile[j - 1])]);
  }
  plain(sink);
}

// Slab letters on a height of 1, drawn as straight strokes: from, to and width.
type Stroke = readonly [Pt, Pt, number];
const slab = (u: number, v: number, half: number): Stroke => [[u - half, v], [u + half, v], 0.075];
const ring = (rx: number, ry: number, u: number, v: number, n = 20): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => [u + Math.cos((i / n) * 2 * Math.PI) * rx, v + Math.sin((i / n) * 2 * Math.PI) * ry]);
const kappa: Stroke[] = [[[0.24, 0], [0.24, 1], 0.24], [[0.34, 0.4], [0.92, 0.97], 0.09], [[0.5, 0.55], [0.95, 0.02], 0.23], slab(0.24, 0.0375, 0.23), slab(0.24, 0.9625, 0.23), slab(0.95, 0.0375, 0.19), slab(0.9, 0.9625, 0.19)];
const alpha: Stroke[] = [[[0.17, 0.02], [0.53, 0.98], 0.09], [[0.52, 1], [0.9, 0.02], 0.24], [[0.27, 0.3], [0.78, 0.3], 0.07], slab(0.16, 0.0375, 0.16), slab(0.9, 0.0375, 0.21)];
const theta: Stroke[] = [[[0.38, 0.5], [0.76, 0.5], 0.07], [[0.39, 0.4], [0.39, 0.6], 0.045], [[0.75, 0.4], [0.75, 0.6], 0.045]];
const three: Pt[] = [[0.06, 0.82], [0.2, 0.98], [0.42, 0.94], [0.48, 0.76], [0.38, 0.6], [0.2, 0.54], [0.42, 0.46], [0.52, 0.26], [0.4, 0.05], [0.16, 0], [0, 0.16]];

function sign(sink: Sink, f: Frame, west: number, east: number, foot: number, top: number) {
  const c = 0.05, d = 0.018;
  const plate = (inset: number, w: number, tone: Vec, finish: Finish) => {
    const [a, b, e, g] = [west + inset, east - inset, foot + inset, top - inset];
    sink.tone = tone;
    sink.face(finish, ([[a + c, e], [b - c, e], [b, e + c], [b, g - c], [b - c, g], [a + c, g], [a, g - c], [a, e + c]] as Pt[]).map(([u, v]) => f.at(u, v, w)), f.out);
  };
  sink.tone = [0.92, 0.92, 0.92];
  block(sink, board, f, [west + 0.01, east - 0.01], [foot + 0.01, top - 0.01], [0, 0.05], { front: false });
  plate(0, 0.052, [1, 1, 1], board);
  if (sink.far) return plain(sink);
  plate(d, 0.0535, [1, 1, 1], "black");
  plate(d + 0.009, 0.055, [1, 1, 1], board);
  plain(sink);
  const high = 0.385, base = foot + 0.105;
  sink.quiet = true;
  // Read across the door view, where 236 pixels cover the width of the board.
  for (const [strokes, at] of [[kappa, 0.165], [alpha, 0.628], [theta, 1.035]] as const) {
    const u = west + at, p = ([x, y]: Pt): Pt => [u + x * high, base + y * high];
    strokes.forEach(([a, b, wide], i) => strip(sink, "black", f, p(a), p(b), wide * high, 0.068 + i * 0.0009, 0.055));
    if (strokes !== theta) continue;
    const outer = ring(0.55, 0.52, 0.57, 0.5).map(p), inner = ring(0.31, 0.435, 0.57, 0.5).map(p);
    for (let i = 1; i < outer.length; i++) {
      sink.face("black", [outer[i - 1], outer[i], inner[i], inner[i - 1]].map(([x, y]) => f.at(x, y, 0.068)), f.out);
      sink.face("black", [f.at(...outer[i - 1], 0.055), f.at(...outer[i], 0.055), f.at(...outer[i], 0.068), f.at(...outer[i - 1], 0.068)]);
      sink.face("black", [f.at(...inner[i], 0.055), f.at(...inner[i - 1], 0.055), f.at(...inner[i - 1], 0.068), f.at(...inner[i], 0.068)]);
    }
  }
  const mid = (west + east) / 2 + 0.03, tall = 0.125;
  strip(sink, "black", f, [mid - 0.19, foot - 0.17], [mid - 0.19, foot - 0.17 + tall], 0.022, 0.016);
  for (const u of [-0.115, 0.01, 0.135])
    for (let i = 1; i < three.length; i++) strip(sink, "black", f, [mid + u + three[i - 1][0] * tall * 1.15, foot - 0.17 + three[i - 1][1] * tall], [mid + u + three[i][0] * tall * 1.15, foot - 0.17 + three[i][1] * tall], 0.021, 0.015 + (i % 2) * 0.001);
  sink.quiet = false;
}

export const entrance = ({ x, z, foot, spring }: { x: number; z: number; foot: number; spring: number }): Part => ({ sink }) => {
  const f = south(z);
  sign(sink, f, x - 0.89, x + 0.8, 2.95, 3.54);
  if (sink.far) return;
  // A moulded hood over the arch, flat piers under it, and a splay that runs back to the frame of the door.
  const buff = single([0.52, 0.41, 0.29], 0.12);
  doorway(sink, buff, f, x, foot, spring, [[1.07, 0], [1.07, 0.06], [1.045, 0.09], [1.0, 0.095], [0.965, 0.07], [0.95, 0.04], [0.9, 0.032]], false);
  doorway(sink, buff, f, x, foot, spring, [[0.98, 0], [0.98, 0.03], [0.87, 0.03], [0.84, 0], [0.665, -0.24], [0.64, -0.25]], true);
  doorway(sink, "black", f, x, foot, spring, [[0.65, -0.25], [0.65, -0.2], [0.59, -0.2], [0.59, -0.27]], true, 20);
  for (const s of [-1, 1]) {
    toned(sink, s + 9, 0.08);
    block(sink, buff, f, [x + s * 1.06 - 0.085, x + s * 1.06 + 0.085], [spring - 0.09, spring + 0.005], [0, 0.1]);
    plain(sink);
  }
  const r = 0.595, back = -0.265;
  const leaf: Pt[] = [[x - r, foot], [x + r, foot], ...Array.from({ length: 21 }, (_, i): Pt => [x + r * Math.cos((i * Math.PI) / 20), spring + r * Math.sin((i * Math.PI) / 20)])];
  sink.tone = [1.5, 1.3, 1.05];
  sink.face("wood", leaf.map(([u, v]) => f.at(u, v, back)), f.out);
  plain(sink);
  sink.quiet = true;
  for (const u of [-0.42, -0.25, -0.085, 0.085, 0.25, 0.42]) block(sink, "dark", f, [x + u - 0.003, x + u + 0.003], [foot + 0.32, spring + Math.sqrt(r * r - u * u) - 0.05], [back, back + 0.002], { left: false, right: false, top: false, bottom: false });
  // Four slits, the inner pair taller. Then the handle, letter plate, kick plate and sill.
  for (const [u, top] of [[-0.245, 1.59], [-0.08, 1.72], [0.085, 1.72], [0.25, 1.59]] as const) {
    block(sink, "wood", f, [x + u - 0.047, x + u + 0.047], [1.14, top + 0.015], [back, back + 0.02]);
    block(sink, "glass", f, [x + u - 0.032, x + u + 0.032], [1.16, top], [back + 0.02, back + 0.022]);
  }
  block(sink, "black", f, [x + 0.45, x + 0.53], [0.92, 1.2], [back, back + 0.035]);
  block(sink, "steel", f, [x + 0.36, x + 0.51], [0.885, 0.91], [back, back + 0.06]);
  block(sink, "steel", f, [x - 0.17, x + 0.18], [0.36, 0.44], [back, back + 0.012]);
  block(sink, "steel", f, [x - 0.44, x + 0.44], [foot + 0.07, foot + 0.27], [back, back + 0.008]);
  block(sink, "concrete", f, [x - 0.66, x + 0.66], [foot, foot + 0.045], [back, -0.02]);

  // Lantern on the right, fed by a conduit from a small round light.
  const lamp = x + 1.25, wall = f.shift(lamp, 1.78);
  block(sink, "black", wall, [-0.05, 0.05], [0.22, 0.42], [0, 0.02]);
  block(sink, "black", wall, [-0.012, 0.012], [0.36, 0.385], [0, 0.17]);
  const cage = (v: number, h: number, k: number): Vec => wall.at(Math.cos((k * Math.PI) / 3) * h, v, 0.17 + Math.sin((k * Math.PI) / 3) * h);
  for (const [finish, rows] of [["black", [[0, 0.02], [0.05, 0.055]]], ["glass", [[0.05, 0.055], [0.27, 0.085]]], ["black", [[0.27, 0.11], [0.3, 0.1], [0.38, 0.035], [0.45, 0.012]]]] as [Finish, [number, number][]][])
    for (let j = 1; j < rows.length; j++) for (let k = 0; k < 6; k++) sink.face(finish, [cage(...rows[j - 1], k + 1), cage(...rows[j - 1], k), cage(...rows[j], k), cage(...rows[j], k + 1)]);
  for (let k = 0; k < 6; k++) { const p = cage(0.16, 0.074, k); block(sink, "black", new Frame(p, 0, 1), [-0.006, 0.006], [-0.11, 0.11], [-0.006, 0.006]); }
  block(sink, "steel", f, [lamp - 0.008, lamp + 0.008], [2.22, 2.86], [0, 0.016]);
  block(sink, "steel", f, [lamp - 0.05, lamp + 0.05], [2.86, 2.96], [0, 0.05]);
  sink.quiet = false;
  const [lx, ly, lz] = wall.at(0, 0.15, 0.3);
  lit.lamps.push({ x: lx, y: ly, z: lz, style: "wall" });

  stones(sink, f, [
    [x - 1.5, x - 1.02, 1.3, 1.53], [x - 1.58, x - 1.1, 1.08, 1.29], [x - 1.52, x - 1.0, 0.82, 1.07], [x - 1.58, x - 1.05, 0.55, 0.81], [x - 1.45, x - 1.0, 0.3, 0.54],
    [x + 1.02, x + 1.36, 1.22, 1.48], [x + 1.02, x + 1.5, 0.98, 1.21], [x + 1.34, x + 1.62, 2.42, 2.66],
    // Beside the window over the sign.
    [x - 0.78, x - 0.5, 3.86, 4.06], [x + 0.46, x + 0.98, 3.92, 4.06], [x - 0.82, x - 0.5, 5.2, 5.34], [x + 0.47, x + 0.95, 5.17, 5.29],
  ], 0.012);
};

/** The stone fan, the herringbone between the slits, the raised diamonds and the rough stones at the foot of both gables. */
export const brickwork = ({ leftGable, rightGable }: { leftGable: { x: number; z: number }; rightGable: { x: number; z: number } }): Part => ({ sink }) => {
  const f = south(leftGable.z), g = south(rightGable.z), { x } = leftGable, middle = rightGable.x;
  const roof = (u: number) => 11.45 - 1.366 * Math.abs(u - middle);
  const lines: [Pt, Pt][] = [];
  const lean = 0.905 / 1.275; // sideways for each metre up: the lines cross every 0.64 m
  for (let k = -3; k <= 3; k++) for (const s of [-1, 1]) {
    const u = middle + k * 0.905, foot = 6.13;
    // Up to a hand's width under the roof edge.
    let top = foot;
    while (roof(u + s * lean * (top + 0.02 - foot)) - 0.27 > top) top += 0.02;
    if (top > foot + 0.2) lines.push([[u, foot], [u + s * lean * (top - foot), top]]);
  }
  const inWindow = (u: number, v: number) => Math.abs(u - middle) < 0.56 && v > 6.76 && v < 8.24;
  if (sink.far) {
    for (const [a, b] of lines) {
      const n = Math.ceil((b[1] - a[1]) / 0.32);
      for (let i = 0; i < n; i++) {
        const p = (t: number): Pt => [a[0] + ((b[0] - a[0]) * t) / n, a[1] + ((b[1] - a[1]) * t) / n];
        if (!inWindow(...p(i + 0.5))) strip(sink, tan, g, p(i), p(i + 1), 0.09, 0.03, 0.03);
      }
    }
    for (const [u, v] of [[-1.02, 7.56], [-0.72, 7.96], [0, 9.2], [0.82, 7.85], [1.08, 7.7]] as Pt[]) strip(sink, rock, f, [x + u * 0.2, 6.65], [x + u, v], 0.11, 0.04, 0.04);
    return;
  }
  sink.quiet = true;
  lines.forEach(([a, b], n) => {
    const course = 0.068, count = Math.floor((b[1] - a[1]) / course);
    for (let i = 0; i <= count; i++) {
      const v = a[1] + i * course, u = a[0] + Math.sign(b[0] - a[0]) * lean * i * course;
      if (inWindow(u, v + 0.03) || (n % 2 && i === 0)) continue;
      toned(sink, n * 53 + i, 0.2);
      block(sink, tan, g, [u - 0.05, u + 0.05], [v, v + 0.057], [0, 0.03]);
    }
  });
  // A row of bricks on edge follows the roof of both gables.
  for (const [frame, u0, peak, slope, reach] of [[g, middle, 11.45, 1.366, 3.2], [f, -352.5, 9.57, 1.25, 2.02]] as const) for (const s of [-1, 1]) {
    const c = 1 / Math.hypot(1, slope), n = Math.floor(reach / (0.078 * c));
    for (let i = 1; i < n; i++) {
      toned(sink, i + s * 91 + u0, 0.28);
      const across = i * 0.078 * c, at: Pt = [u0 + s * across, peak - 0.2 - slope * across];
      const [dx, dy] = [s * c * 0.033, -slope * c * 0.033];
      const [ex, ey] = [-s * slope * c * 0.1, -c * 0.1];
      sink.face(i % 3 ? orange : tan, ([[at[0] - dx, at[1] - dy], [at[0] + dx, at[1] + dy], [at[0] + dx + ex, at[1] + dy + ey], [at[0] - dx + ex, at[1] - dy + ey]] as Pt[]).map(([u, v]) => frame.at(u, v, 0.012)), frame.out);
    }
  }
  // Herringbone between the two slits: bricks on a slant in four columns over pale mortar.
  const [w, e, lo, hi] = [x - 0.245, x + 0.245, 3.56, 4.68];
  sink.tone = [1.2, 1.55, 2];
  block(sink, tan, f, [w, e], [lo, hi], [0, 0.005], { left: false, right: false });
  const cols = 4, wide = (e - w) / cols, step = 0.078;
  for (let i = 0; i < cols; i++) for (let j = -2; j * step < hi - lo; j++) {
    const s = i % 2 ? -1 : 1, v = lo + j * step, u = w + i * wide, left = s > 0 ? 0 : wide * 0.85, right = s > 0 ? wide * 0.85 : 0;
    toned(sink, i * 31 + j, 0.2);
    const cap = (y: number) => Math.max(lo, Math.min(hi, y));
    sink.face(tan, ([[u + 0.004, cap(v + left)], [u + wide - 0.004, cap(v + right)], [u + wide - 0.004, cap(v + right + step * 0.86)], [u + 0.004, cap(v + left + step * 0.86)]] as Pt[]).map(([a, b]) => f.at(a, b, 0.012)), f.out);
  }
  sink.quiet = false;

  // Each ray is a row of thin split stones. Offsets from the middle of the window and scene heights.
  const head = 6.56;
  const rays: [Pt, Pt][] = [
    [[-0.35, 6.58], [-1.02, 7.58]], [[-0.275, 6.58], [-0.54, 6.92]], [[-0.2, 6.62], [-0.48, 7.05]], [[-0.135, 6.65], [-0.71, 7.97]],
    [[-0.07, 6.67], [-0.125, 6.85]], [[-0.028, 6.67], [-0.05, 9.27]], [[0.048, 6.67], [0.035, 9.27]], [[0.1, 6.67], [0.13, 6.84]],
    [[0.155, 6.65], [0.225, 6.87]], [[0.215, 6.63], [0.8, 7.86]], [[0.285, 6.6], [0.41, 6.87]], [[0.345, 6.58], [1.08, 7.72]],
  ];
  rays.forEach(([a, b], n) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let t = 0;
    for (let i = 0; t < long - 0.02; i++) {
      const piece = Math.min(long - t, 0.14 + chance(n * 17 + i) * 0.17), p = (s: number): Pt => [x + a[0] + ((b[0] - a[0]) * s) / long, a[1] + ((b[1] - a[1]) * s) / long];
      toned(sink, n * 23 + i, 0.2);
      strip(sink, rock, f, p(t + 0.006), p(t + piece - 0.006), 0.068, 0.03 + chance(n + i * 5) * 0.022);
      t += piece;
    }
  });
  plain(sink);
  stones(sink, f, [
    [x - 0.56, x - 0.245, 6.47, 6.56], [x - 0.52, x - 0.245, 6.39, 6.465], [x - 0.7, x - 0.245, 6.31, 6.385], [x + 0.245, x + 0.45, 6.45, 6.56], [x + 0.245, x + 0.6, 6.39, 6.445],
    [x + 0.28, x + 0.72, 4.52, 4.72], [x - 0.62, x - 0.26, 1.83, 1.95], [x + 0.26, x + 0.56, 1.84, 1.92],
  ], 0.016);
  sink.tone = [1, 0.95, 0.9];
  // The flat arch of three bricks over the upper slit.
  sink.face(orange, [f.at(x - 0.245, head, 0.014), f.at(x + 0.245, head, 0.014), f.at(x + 0.12, head + 0.075, 0.014), f.at(x - 0.12, head + 0.075, 0.014)], f.out);
  plain(sink);

  // Rough stones step out to carry the foot of each roof edge.
  const kneeler = (frame: Frame, wall: number, s: number, top: number) => stones(sink, frame, ([
    [-0.27, 0.06, top - 0.2, top + 0.02], [-0.2, 0.36, top - 0.37, top - 0.2], [-0.06, 0.24, top - 0.56, top - 0.38], [0.0, 0.18, top - 0.72, top - 0.57],
  ] as const).map(([a, b, c, d]) => (s > 0 ? [wall + a, wall + b, c, d] as const : [wall - b, wall - a, c, d] as const)), 0.07, -0.3);
  kneeler(f, -354.65, 1, 6.36);
  kneeler(g, -350.85, 1, 6.36);
  kneeler(g, -344.1, -1, 6.36);
  stones(sink, g, [
    [middle - 0.82, middle - 0.49, 7.96, 8.18], [middle - 0.74, middle - 0.49, 7.8, 7.94], [middle + 0.49, middle + 0.74, 7.9, 8.12], [middle - 0.72, middle - 0.49, 6.78, 6.98], [middle + 0.49, middle + 0.72, 6.74, 6.92],
    ...[-348.62, -346.34].flatMap((u) => [[u - 0.8, u - 0.49, 5.3, 5.52], [u + 0.49, u + 0.8, 5.33, 5.54], [u + 0.49, u + 0.7, 5.16, 5.31]] as const),
  ], 0.014);
};
