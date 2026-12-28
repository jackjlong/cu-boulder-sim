import { blocks, paintedWood, stucco, wallShingles, type Finish, type Frame, type Pt, type Sink, type Vec } from "../../kit/index.ts";

// Finishes of the Alpha Phi house and the small shapes its parts share. Colours were read from the daylight photographs.

/** Mixed brown, orange and burnt bricks in buff mortar. */
export const brick = blocks({
  high: 0.068, long: 0.207, gap: 0.0125, rough: 0.2, vary: 0.2, joint: [0.5, 0.41, 0.32],
  mix: [
    { color: [0.225, 0.099, 0.061], share: 5 }, { color: [0.315, 0.147, 0.09], share: 2 },
    { color: [0.155, 0.073, 0.051], share: 3 }, { color: [0.08, 0.053, 0.046], share: 2 },
  ],
});
/** Bricks on edge: sills, copings and the ledges of the chimneys. */
export const brickOnEdge = blocks({ ...brick, high: 0.085, long: 0.075, mix: brick.mix.slice(0, 3) });
/** Asphalt shingles in several browns, with a few that read red or grey. */
export const roofing = blocks({
  lay: "lapped", high: 0.143, long: 0.24, gap: 0.006, rough: 0, vary: 0.17, joint: [0.028, 0.022, 0.02],
  mix: [
    { color: [0.085, 0.062, 0.054], share: 5 }, { color: [0.125, 0.077, 0.062], share: 3 },
    { color: [0.105, 0.095, 0.092], share: 2 }, { color: [0.05, 0.041, 0.039], share: 3 },
  ],
  butt: 0.009, ragged: 0.003, sheen: 0.93, grain: 0.4, relief: 0.5, grainWide: 0.35, grainHigh: 0.35, drift: 0.16, warp: 0.03,
});
export const timber = paintedWood([0.052, 0.034, 0.029]);
/** Pale lead between the panes. */
export const lead = paintedWood([0.24, 0.23, 0.2]);
export const cheek = blocks({ ...wallShingles([0.068, 0.045, 0.038], { exposure: 0.19 }), long: 0.24 });
export const cream = stucco([0.47, 0.4, 0.29]);
export const flags = blocks({
  high: 0.62, long: 0.8, gap: 0.018, rough: 0.25, vary: 0.13, broken: true, joint: [0.17, 0.115, 0.09],
  mix: [{ color: [0.43, 0.2, 0.135], share: 4 }, { color: [0.5, 0.265, 0.19], share: 3 }, { color: [0.36, 0.165, 0.115], share: 2 }],
});
/** Takes its colour from `sink.tone`, for single bricks and leaves. */
export const tinted = stucco([0.8, 0.8, 0.8], { coarse: 0.3, worn: 0 });
export const tint = (sink: Sink, [r, g, b]: Vec, k = 1) => { sink.tone = [(r * k) / 0.8, (g * k) / 0.8, (b * k) / 0.8]; };

/** A steady random number for the nth thing. */
export const chance = (n: number) => Math.abs(Math.sin(n * 127.1 + 3.7) * 43758.5453) % 1;

/** One brick's colour, in the shares of the wall. */
export function brickTone(sink: Sink, n: number) {
  const pick = chance(n) * 12, { color } = pick < 5 ? brick.mix[0] : pick < 7 ? brick.mix[1] : pick < 10 ? brick.mix[2] : brick.mix[3];
  tint(sink, color, 0.85 + chance(n + 0.5) * 0.3);
}

/** A squared timber on a frame from one point to another, standing out from `back` to `front`. */
export function strip(sink: Sink, finish: Finish, f: Frame, [u0, v0]: Pt, [u1, v1]: Pt, wide: number, front: number, back = 0) {
  const r = wide / 2 / Math.hypot(u1 - u0, v1 - v0), a = (v0 - v1) * r, b = (u1 - u0) * r;
  const ring: Pt[] = [[u0 - a, v0 - b], [u1 - a, v1 - b], [u1 + a, v1 + b], [u0 + a, v0 + b]];
  sink.face(finish, ring.map(([u, v]) => f.at(u, v, front)), f.out);
  if (sink.far) return;
  ring.forEach(([u, v], i) => {
    const [x, y] = ring[(i + 1) % 4];
    sink.face(finish, [f.at(u, v, back), f.at(x, y, back), f.at(x, y, front), f.at(u, v, front)]);
  });
}

/** The part of a polygon inside a convex one. Both run counter-clockwise. */
export function clip(shape: readonly Pt[], within: readonly Pt[]): Pt[] {
  let ring = [...shape];
  within.forEach(([ax, ay], i) => {
    const [bx, by] = within[(i + 1) % within.length];
    const side = ([x, y]: Pt) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    const next: Pt[] = [];
    ring.forEach((p, k) => {
      const q = ring[(k + 1) % ring.length], d = side(p), e = side(q);
      if (d >= 0) next.push(p);
      if (d * e < 0) next.push([p[0] + ((q[0] - p[0]) * d) / (d - e), p[1] + ((q[1] - p[1]) * d) / (d - e)]);
    });
    ring = next;
  });
  return ring;
}

/** Bricks laid in a zigzag inside a convex panel. */
export function herringbone(sink: Sink, f: Frame, panel: readonly Pt[], out: number) {
  const s = 0.069 * Math.SQRT1_2, us = panel.map(([u]) => u), vs = panel.map(([, v]) => v);
  tint(sink, brick.joint);
  sink.face(tinted, panel.map(([u, v]) => f.at(u, v, out)), f.out);
  const n = Math.ceil(Math.max(Math.max(...us) - Math.min(...us), Math.max(...vs) - Math.min(...vs)) / s) + 4;
  sink.quiet = true;
  for (let a = -4; a <= n; a++) for (let b = -n; b <= n; b++) {
    const phase = (((a - b) % 6) + 6) % 6;
    if (phase !== 0 && phase !== 5) continue;
    const da = phase ? 1 : 3, db = phase ? 3 : 1, g = 0.075;
    const corner = (p: number, q: number): Pt => [Math.min(...us) + (p - q) * s, Math.min(...vs) + (p + q) * s];
    const ring = clip([corner(a + g, b + g), corner(a + da - g, b + g), corner(a + da - g, b + db - g), corner(a + g, b + db - g)], panel);
    if (ring.length < 3) continue;
    brickTone(sink, a * 53 + b);
    sink.face(tinted, ring.map(([u, v]) => f.at(u, v, out + 0.005)), f.out);
  }
  sink.quiet = false;
  sink.tone = [1, 1, 1];
}

/** Climbing leaves over a patch of wall. `cover` is the share of the wall that they hide. */
export function ivy(sink: Sink, f: Frame, [u0, u1]: Pt, [v0, v1]: Pt, cover: number, seed: number, grows: (u: number, v: number) => boolean = () => true) {
  if (sink.far) return;
  sink.quiet = true;
  const count = (u1 - u0) * (v1 - v0) * 150 * cover;
  for (let i = 0; i < count; i++) {
    const r = (k: number) => chance(seed + i * 5 + k), u = u0 + r(0) * (u1 - u0), v = v0 + r(1) * (v1 - v0);
    if (!grows(u, v)) continue;
    const size = 0.045 + r(2) * 0.06, lean = r(3) - 0.5, leaf = f.shift(u, v, 0.03 + r(4) * 0.09).turned(lean * 90);
    tint(sink, [0.062, 0.125, 0.036], 0.35 + r(2.5) * 0.8);
    sink.face(tinted, [leaf.at(-size, -size * lean), leaf.at(size * lean, -1.35 * size, size * 0.6), leaf.at(size, size * lean), leaf.at(0.4 * size, 0.6 * size), leaf.at(-0.5 * size, 0.5 * size)], leaf.out);
  }
  sink.quiet = false;
  sink.tone = [1, 1, 1];
}
