import { block, blocks, paintedWood, stucco, type Finish, type Frame, type Pt, type Sink, type Vec } from "../../kit/index.ts";

// The half-timbering of the Delta Gamma house: posts, beams, curved braces, bargeboards and the letters.
export const timber: Finish = paintedWood([0.042, 0.08, 0.076]), green: Finish = paintedWood([0.035, 0.095, 0.075]), plaster: Finish = stucco([0.66, 0.64, 0.6], { coarse: 1.6 });
/** Bargeboards have weathered to a greyer green than the posts. */
const board: Finish = paintedWood([0.07, 0.083, 0.078], { worn: 1.6 });
const grey: Finish = paintedWood([0.27, 0.31, 0.35]);
/** Buff sandstone with split faces, in uneven courses of about 17 cm. */
export const ashlar = blocks({
  high: 0.17, long: 0.36, gap: 0.012, rough: 0.85, vary: 0.16, broken: true, joint: [0.36, 0.28, 0.2],
  mix: [{ color: [0.46, 0.315, 0.205], share: 4 }, { color: [0.39, 0.25, 0.16], share: 3 }, { color: [0.53, 0.39, 0.27], share: 3 }, { color: [0.32, 0.2, 0.13], share: 1 }],
});

/** An upright or level timber. It stands a little proud of the plaster. */
export const post = (sink: Sink, f: Frame, u: Pt, v: Pt, out = 0.035, finish: Finish = timber) =>
  block(sink, finish, f, u, v, [0, out], sink.far ? { left: false, right: false, top: false, bottom: false } : {});

/** A slanting timber between two points of a wall. */
export function brace(sink: Sink, f: Frame, [u, v]: Pt, [x, y]: Pt, wide: number, out = 0.035, finish: Finish = timber) {
  const r = wide / (2 * Math.hypot(x - u, y - v)), a = (v - y) * r, b = (x - u) * r;
  const corners: Pt[] = [[u - a, v - b], [x - a, y - b], [x + a, y + b], [u + a, v + b]];
  sink.face(finish, corners.map(([i, j]) => f.at(i, j, out)), f.out);
  if (sink.far) return;
  const mid = f.at((u + x) / 2, (v + y) / 2, 0);
  for (const k of [0, 2]) {
    const [i, j] = corners[k], [m, n] = corners[k + 1], here = f.at((i + m) / 2, (j + n) / 2, 0);
    sink.face(finish, [f.at(i, j, 0), f.at(m, n, 0), f.at(m, n, out), f.at(i, j, out)], [here[0] - mid[0], here[1] - mid[1], here[2] - mid[2]]);
  }
}
/** A brace that leaves the post steeply and bends out to the roof, from one point to another. */
export function curved(sink: Sink, f: Frame, [u, v]: Pt, wide: number, high: number, thick = 0.13) {
  const n = 5, at = (i: number): Pt => { const t = i / n, k = 2 * t * (1 - t); return [u + wide * (k * 0.2 + t * t), v + high * (k * 0.72 + t * t)]; };
  for (let i = 0; i < n; i++) brace(sink, f, at(i), at(i + 1), thick);
}

type Gable = { /** Top of the roof at the ridge, and the two feet, on the plane of the boards. */ apex: Pt; feet: readonly [Pt, Pt]; deep: number; drop?: number };
/** Moulded bargeboards with a level cut at the foot and a pendant at the peak. `f` stands on their back. */
export function barge(sink: Sink, f: Frame, { apex, feet, deep, drop = 0 }: Gable) {
  for (const foot of feet) {
    const s = Math.sign(foot[0] - apex[0]), wide = Math.abs(foot[0] - apex[0]), fall = (apex[1] - foot[1]) / wide;
    const rise = (deep * Math.hypot(1, fall)), under: Vec = [-s * f.right[0], -1, -s * f.right[2]];
    // Three layers, each narrower and further out, make the moulding.
    for (const [share, w] of sink.far ? [[1, 0.06]] : [[1, 0.045], [0.52, 0.075], [0.2, 0.11]]) {
      const lip = Math.min(rise * share, 0.13), cut: Pt = [foot[0], foot[1] - lip], heel: Pt = [foot[0] - (s * (rise * share - lip)) / fall, foot[1] - lip], low: Pt = [apex[0], apex[1] - rise * share];
      const back = share < 1 ? 0.04 : -0.06, p = ([u, v]: Pt, w: number) => f.at(u, v, w);
      sink.face(board, [apex, foot, cut, heel, low].map((q) => p(q, w)), f.out);
      sink.face(board, [p(low, w), p(heel, w), p(heel, back), p(low, back)], under);
      if (sink.far) continue;
      sink.face(board, [p(cut, w), p(heel, w), p(heel, back), p(cut, back)], [0, -1, 0]);
      sink.face(board, [p(foot, w), p(cut, w), p(cut, back), p(foot, back)], [s * f.right[0], 0, s * f.right[2]]);
      // The back, seen from under the eave.
      if (share === 1) sink.face(board, [apex, foot, cut, heel, low].map((q) => p(q, back)), [-f.nx, 0, -f.nz]);
    }
  }
  if (!drop) return;
  const [u, v] = apex;
  block(sink, board, f, [u - 0.11, u + 0.11], [v - drop, v - 0.12], [0, 0.17]);
  if (sink.far) return;
  for (const [r, y0, y1, w] of [[0.15, 0.02, 0.1, 0.21], [0.13, 0.1, 0.17, 0.19], [0.09, 0.17, 0.27, 0.15]]) block(sink, board, f, [u - r, u + r], [v - drop - y1, v - drop - y0], [0.17 - w, w]);
}

/** The scalloped boards of the big north gable, with an acorn at each point and small three-cornered holes. */
export function scallops(sink: Sink, f: Frame, gable: Gable, count = 6) {
  barge(sink, f, { ...gable, deep: gable.deep * 0.5 });
  if (sink.far) return;
  const { apex, deep } = gable;
  for (const foot of gable.feet) {
    const s = Math.sign(foot[0] - apex[0]), long = Math.hypot(foot[0] - apex[0], foot[1] - apex[1]);
    const d: Pt = [(foot[0] - apex[0]) / long, (foot[1] - apex[1]) / long], n: Pt = [-d[1] * -s, d[0] * -s];
    // A place `t` metres down the slope and `h` metres in from the top of the board.
    const at = (t: number, h: number, w: number) => f.at(apex[0] + d[0] * t + n[0] * h, apex[1] + d[1] * t + n[1] * h, w);
    const step = (long - 0.25) / count, from = deep * 0.45, w = 0.045;
    for (let i = 0; i < count; i++) {
      const a = 0.2 + i * step, half = step / 2 - 0.035, arch = 8;
      // The board between the straight edge and the arch, as thin wedges.
      const p = (k: number): Pt => { const c = -Math.cos((Math.PI * k) / arch); return [a + step / 2 + c * half, from + 0.05 + (deep - from) * (1 - Math.sin((Math.PI * k) / arch)) * 1.15]; };
      const inward = (h: number): Vec => { const far = at(a, h + 1, 0), here = at(a, h, 0); return [far[0] - here[0], far[1] - here[1], far[2] - here[2]]; };
      for (let k = 0; k < arch; k++) {
        const [t0, h0] = p(k), [t1, h1] = p(k + 1);
        sink.face(board, [at(t0, from, w), at(t1, from, w), at(t1, h1, w), at(t0, h0, w)], f.out);
        sink.face(board, [at(t0, h0, w), at(t1, h1, w), at(t1, h1, -0.05), at(t0, h0, -0.05)], inward(h0));
      }
      const tip = a + step, low = p(0)[1];
      // The point between two arches, with a hole above it and an acorn below.
      sink.face(board, [at(tip - 0.036, from, w), at(tip + 0.036, from, w), at(tip + 0.036, low, w), at(tip - 0.036, low, w)], f.out);
      sink.face(board, [at(tip - 0.036, low, w), at(tip + 0.036, low, w), at(tip + 0.036, low, -0.05), at(tip - 0.036, low, -0.05)], inward(low));
      sink.face("dark", [at(tip, from + 0.17, w + 0.004), at(tip - 0.07, from + 0.05, w + 0.004), at(tip + 0.07, from + 0.05, w + 0.004)], f.out);
      if (i === count - 1) continue;
      const rows = [[0, 0.022], [0.035, 0.026], [0.05, 0.06], [0.1, 0.066], [0.15, 0.045], [0.185, 0.008]], sides = 7;
      const ring = (k: number, j: number) => at(tip + Math.cos((j / sides) * 6.283) * rows[k][1], low + rows[k][0], Math.sin((j / sides) * 6.283) * rows[k][1]);
      for (let k = 1; k < rows.length; k++) for (let j = 0; j < sides; j++) {
        const mid = at(tip, low + (rows[k][0] + rows[k - 1][0]) / 2, 0), side = ring(k, j + 0.5);
        sink.face(board, [ring(k - 1, j), ring(k - 1, j + 1), ring(k, j + 1), ring(k, j)], [side[0] - mid[0], side[1] - mid[1], side[2] - mid[2]]);
      }
    }
  }
}

export type Bay = { half: number; foot: number; /** Top of the wall where the roof meets it. */ eave: number; ridge: number; low: { v: number; h: number }; high: { v: number; h: number }; w: number };
/** The front of a two-storey dormer bay. `f` stands on its middle, with heights of the scene. */
export function bayFront(sink: Sink, f: Frame, { half, foot, eave, ridge, low, high, w }: Bay, box = true) {
  const r = w / 2, beam = high.v + high.h, edge = 0.15, inner = 0.13;
  for (const s of [-1, 1]) {
    post(sink, f, s < 0 ? [-half, -half + edge] : [half - edge, half], [foot, eave + 0.05], 0.045);
    post(sink, f, s < 0 ? [-r - inner, -r] : [r, r + inner], [low.v - 0.08, beam]);
  }
  post(sink, f, [-half + edge, half - edge], [beam, beam + 0.17]);
  post(sink, f, [-r, r], [low.v + low.h, low.v + low.h + 0.2]);
  post(sink, f, [-r, r], [high.v - 0.1, high.v], 0.05);
  post(sink, f, [-r, r], [low.v - 0.08, low.v], 0.05);
  // The peak: a king post with a curved brace on each side.
  post(sink, f, [-0.075, 0.075], [beam + 0.17, ridge - 0.2]);
  for (const s of [-1, 1]) {
    if (!sink.far) curved(sink, f, [s * 0.06, beam + 0.15], s * half * 0.74, (ridge - beam) * 0.34);
    post(sink, f, s < 0 ? [-r * 0.36 - 0.07, -r * 0.36 + 0.07] : [r * 0.36 - 0.07, r * 0.36 + 0.07], [low.v + low.h + 0.2, high.v - 0.1]);
  }
  if (sink.far) return;
  block(sink, timber, f, [-r - 0.09, r + 0.09], [high.v - 0.04, high.v + 0.015], [0, 0.09]);
  // Wooden pegs at the joints.
  sink.quiet = true;
  for (const v of [beam + 0.085, low.v + low.h + 0.1]) for (const u of [-half + 0.1, half - 0.1, -r - 0.06, r + 0.06, -0.05, 0.05]) block(sink, timber, f, [u - 0.014, u + 0.014], [v - 0.014, v + 0.014], [0.03, 0.065], { bottom: false });
  sink.quiet = false;
  if (box) for (const [y0, y1, out] of [[-0.02, 0.1, 0.13], [-0.1, -0.02, 0.09], [-0.2, -0.1, 0.02]]) block(sink, timber, f, [-half - out, half + out], [foot + y0, foot + y1], [-0.7, out]);
}

/** A carved downpipe head under a swan neck. `f` stands on the wall at the pipe. */
export function pipe(sink: Sink, f: Frame, foot: number, head: number, gutter: number, reach: number) {
  if (sink.far) return;
  block(sink, timber, f, [-0.05, 0.05], [foot, head], [0.05, 0.15]);
  for (const [r, y0, y1, w] of [[0.2, 0.2, 0.28, 0.3], [0.17, 0.08, 0.2, 0.26], [0.11, -0.04, 0.08, 0.2], [0.075, -0.14, -0.04, 0.17]]) block(sink, timber, f, [-r, r], [head + y0, head + y1], [0, w]);
  const bend: Pt[] = [[0.13, head + 0.28], [0.16, head + 0.42], [reach * 0.6, gutter - 0.16], [reach, gutter]];
  for (let i = 1; i < bend.length; i++) {
    const [a, b] = [bend[i - 1], bend[i]];
    for (const s of [-1, 1]) sink.face(timber, [f.at(s * 0.045, a[1], a[0] - 0.05), f.at(s * 0.045, a[1], a[0] + 0.05), f.at(s * 0.045, b[1], b[0] + 0.05), f.at(s * 0.045, b[1], b[0] - 0.05)], [s * f.right[0], 0, s * f.right[2]]);
    sink.face(timber, [f.at(-0.045, a[1], a[0] + 0.05), f.at(0.045, a[1], a[0] + 0.05), f.at(0.045, b[1], b[0] + 0.05), f.at(-0.045, b[1], b[0] + 0.05)], [f.nx, -0.4, f.nz]);
  }
  for (const v of [head - 1, head - 2.6]) if (v > foot + 0.2) block(sink, timber, f, [-0.09, 0.09], [v, v + 0.05], [0, 0.16]);
}

/** The letters on the street gable, cut from flat grey board and set off the wall. Sizes and places from the corner photograph. */
export function letters(sink: Sink, f: Frame) {
  const w = 0.1, bar = (a: Pt, b: Pt, wide: number) => brace(sink, f, a, b, wide, w, grey);
  // Delta, heavier on its right side.
  bar([-1.8 + 0.09, 19.98], [-1.2, 20.8], 0.13); bar([-1.24, 20.84], [-0.72, 19.98], 0.21); bar([-1.8, 20.05], [-0.64, 20.05], 0.14);
  // Gamma with small feet.
  bar([-0.1, 20.0], [-0.1, 20.92], 0.21); bar([-0.37, 20.0], [0.17, 20.0], 0.07);
  bar([-0.37, 20.89], [0.58, 20.89], 0.1); bar([0.54, 20.9], [0.54, 20.6], 0.09);
}
