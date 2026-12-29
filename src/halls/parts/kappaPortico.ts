import { block, turnedShaft, type Finish, type Frame, type Part, type Pt, type Sink, type Vec } from "../../kit/index.ts";
import { dentils, moulding, raised, type Profile } from "./houseTrim.ts";

// The two-storey portico of Kappa Kappa Gamma. Plan and heights come from the 2020 laser scan and the square-on front photograph,
// which agree within 5 cm. Depths behind the front columns are from the scan alone.

const HALF = 2.78; // middle to the face of the frieze
const FRIEZE = 3.05; // brick to the face of the frieze
const FOOT = 5.72, NECK = 11.12, BEAM = 11.62, CEILING = 12.2, DECK = 12.72;
/** Middles of the four columns, and how far they stand from the brick. */
export const columnSpots: readonly number[] = [-2.55, -1.52, 1.52, 2.55];
export const columnOut = 2.83;

const entablature: Profile = [
  [-0.07, BEAM], [-0.07, 11.69], [-0.035, 11.695], [-0.035, 11.765], [0, 11.77], [0, 11.82], [0.035, 11.845], [0.035, 11.865], [0, 11.87],
  [0, 12.24], [0.03, 12.27], [0.03, 12.33], [0.045, 12.335], [0.045, 12.47], [0.1, 12.49], [0.1, 12.5], [0.38, 12.5], [0.38, 12.475], [0.4, 12.475],
  [0.4, 12.6], [0.415, 12.62], [0.44, 12.69], [0.47, 12.735], [0.47, 12.81], [0.44, 12.815], [0.1, DECK],
];
const farEntablature: Profile = [[-0.04, BEAM], [0, 11.84], [0, 12.3], [0.4, 12.5], [0.47, 12.81], [0.1, DECK]];

/** One row of cut leaves under a taller row of plain ones, and a square slab: the order used here on the big columns and, smaller,
 * at the door. `r` is the radius at the neck and `high` runs from the neck to the top of the slab. */
export function leafCapital(sink: Sink, finish: Finish, f: Frame, r: number, high: number, slab: number) {
  const thick = high * 0.24, bell = high - thick;
  // The tall leaves touch, so together they make a bell with a scalloped rim. Each is a shallow hollow with a rib.
  const count = 14, spots = Array.from({ length: count * 4 + 1 }, (_, i) => ({ a: (i / (count * 4)) * 2 * Math.PI, dip: [1, 0.35, 0, 0.35][i % 4], lean: [0, 0.75, 0, -0.75][i % 4] }));
  const rows = [[0.3, 1.0, 0.02, 0], [0.62, 1.08, 0.05, -0.25], [0.84, 1.24, 0.08, -0.7], [0.97, 1.44, 0.12, -1.1], [1, 1.4, 0.1, -0.2]];
  const way = (a: number, up: number): Vec => { const k = Math.hypot(1, up); return [(f.right[0] * Math.sin(a) + f.nx * Math.cos(a)) / k, up / k, (f.right[2] * Math.sin(a) + f.nz * Math.cos(a)) / k]; };
  sink.skin(finish, rows.map(([v, wide, deep]) => spots.map(({ a, dip }) => { const d = r * (wide - deep * dip); return f.at(Math.sin(a) * d, v * bell, Math.cos(a) * d); })),
    rows.map(([, , , up]) => spots.map(({ a, lean }) => way(a + lean, up))));
  // A moulded slab, wider than the beam above it.
  block(sink, finish, f, [-slab * 0.88, slab * 0.88], [bell, bell + thick * 0.4], [-slab * 0.88, slab * 0.88], { back: true, top: false });
  block(sink, finish, f, [-slab * 0.95, slab * 0.95], [bell + thick * 0.4, bell + thick * 0.72], [-slab * 0.95, slab * 0.95], { back: true, top: false });
  block(sink, finish, f, [-slab, slab], [bell + thick * 0.72, high], [-slab, slab], { back: true });
  // Eight cut leaves: two folded halves with a ragged edge, and a tip that rolls over.
  sink.quiet = true;
  const line = [[0, 1.03, 0.3], [0.12, 1.08, 0.4], [0.2, 1.1, 0.3], [0.3, 1.13, 0.4], [0.4, 1.2, 0.3], [0.47, 1.34, 0.22], [0.46, 1.46, 0.17], [0.4, 1.47, 0.08]];
  for (let i = 0; i < 8; i++) {
    const g = f.turned(i * 45);
    for (let k = 1; k < line.length; k++) for (const s of [-1, 1]) {
      const [v0, w0, a] = line[k - 1], [v1, w1, b] = line[k], fold = 0.12;
      const strip = [g.at(0, v0 * bell, w0 * r), g.at(s * a * r, v0 * bell, (w0 - fold) * r), g.at(s * b * r, v1 * bell, (w1 - fold) * r), g.at(0, v1 * bell, w1 * r)];
      sink.face(finish, s > 0 ? strip : strip.reverse());
    }
  }
  sink.quiet = false;
}

function column(sink: Sink, white: Finish, stone: Finish, f: Frame) {
  const [x, y, z] = f.origin, neck = NECK - FOOT;
  if (sink.far) {
    turnedShaft(sink, white, [x, y, z], [[0, 0.27], [0.3, 0.225], [neck, 0.2], [BEAM - FOOT, 0.29]], 6);
    return;
  }
  block(sink, stone, f, [-0.33, 0.33], [0.01, 0.16], [-0.33, 0.33], { back: true, bottom: false });
  block(sink, white, f, [-0.3, 0.3], [0.16, 0.25], [-0.3, 0.3], { back: true, bottom: false });
  turnedShaft(sink, white, [x, y, z], [
    [0.25, 0.285], [0.275, 0.298], [0.31, 0.298], [0.335, 0.283], [0.335, 0.262], [0.36, 0.252], [0.375, 0.262], [0.375, 0.272], [0.4, 0.274], [0.42, 0.26],
    [0.42, 0.24], [0.45, 0.228], [2.1, 0.226], [3.6, 0.216], [neck - 0.02, 0.198], [neck, 0.215], [neck + 0.06, 0.215], [neck + 0.08, 0.2],
  ], 24);
  leafCapital(sink, white, f.shift(0, neck + 0.08), 0.2, BEAM - NECK - 0.08, 0.33);
}

/** White wood rail on the roof edge. Posts, plain balusters, and a panel of crossed bars in the middle of each length. The frame
 * faces out along the line of the rail, and heights are scene heights. */
export function crossRail(sink: Sink, white: Finish, f: Frame, from: number, to: number, [foot, top]: Pt, crosses: readonly Pt[], gap = 0.15) {
  for (const [a, b, t] of [[foot + 0.07, foot + 0.13, 0.03], [top - 0.06, top, 0.05]]) block(sink, white, f, [from, to], [a, b], [-t, t], { back: true, left: false, right: false });
  const v0 = foot + 0.13, v1 = top - 0.06, ends = { back: true, top: false, bottom: false };
  if (sink.far) {
    for (let n = Math.round((to - from) / 0.6), i = 1; i < n; i++) sink.face(white, [[-0.02, v0], [0.02, v0], [0.02, v1], [-0.02, v1]].map(([u, v]) => f.at(from + ((to - from) * i) / n + u, v)), f.out);
    return;
  }
  sink.quiet = true;
  const plain = [from, ...crosses.flat(), to];
  for (let i = 0; i < plain.length; i += 2) {
    const a = plain[i], b = plain[i + 1], n = Math.max(1, Math.round((b - a) / gap));
    for (let k = i ? 0 : 1; k <= n - (i + 2 < plain.length ? 0 : 1); k++) {
      const u = a + ((b - a) * k) / n;
      block(sink, white, f, [u - 0.017, u + 0.017], [v0, v1], [-0.017, 0.017], ends);
    }
  }
  for (const [a, b] of crosses)
    for (const s of [0, 1]) {
      const [p, q] = s ? [b, a] : [a, b], long = Math.hypot(q - p, v1 - v0), t = 0.021, du = (-(v1 - v0) / long) * t, dv = ((q - p) / long) * t;
      const strip = [[p - du, v0 - dv], [q - du, v1 - dv], [q + du, v1 + dv], [p + du, v0 + dv]].map(([u, v]) => [Math.min(b, Math.max(a, u)), Math.min(v1, Math.max(v0, v))]);
      for (const w of [-0.014, 0.014]) sink.face(white, strip.map(([u, v]) => f.at(u, v, w)), [f.nx * w, 0, f.nz * w]);
      for (const d of [-1, 1]) sink.face(white, [f.at(p + du * d, v0, -0.014), f.at(q + du * d, v1, -0.014), f.at(q + du * d, v1, 0.014), f.at(p + du * d, v0, 0.014)], [f.right[0] * d * du, dv * d, f.right[2] * d * du]);
    }
  sink.quiet = false;
}

/** `f` faces the street from the brick, in the middle of the door, with its origin at height 0. */
export const kappaPortico = (f: Frame, white: Finish, stone: Finish, gold: Finish): Part => ({ sink, wall }) => {
  for (const u of columnSpots) {
    column(sink, white, stone, f.shift(u, FOOT, columnOut));
    const [x, , z] = f.at(u, 0, columnOut), r = 0.26;
    wall([[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]);
  }
  const on = (u: number, w: number): Pt => [f.at(u, 0, w)[0], f.at(u, 0, w)[2]];
  const path = [on(-HALF, 0), on(-HALF, FRIEZE), on(HALF, FRIEZE), on(HALF, 0)];
  moulding(sink, white, path, sink.far ? farEntablature : entablature);
  dentils(sink, white, path, [12.345, 12.455], [0.045, 0.095], 0.115);
  const roof = [f.at(-HALF - 0.1, DECK, 0), f.at(-HALF - 0.1, DECK, FRIEZE + 0.1), f.at(HALF + 0.1, DECK, FRIEZE + 0.1), f.at(HALF + 0.1, DECK, 0)];
  sink.face("gravel", roof, [0, 1, 0]);

  // Beams over the columns, one back to the wall at each end, and the ceiling between them.
  const edge = HALF - 0.07, side = 2.37, back = FRIEZE - 0.44, hidden = { front: false, left: false, right: false, top: false };
  block(sink, white, f, [-edge, edge], [BEAM, CEILING], [back, FRIEZE - 0.07], { ...hidden, back: true });
  for (const s of [-1, 1]) block(sink, white, f, s < 0 ? [-edge, -side] : [side, edge], [BEAM, CEILING], [0, back], { ...hidden, right: s < 0, left: s > 0 });
  sink.face(white, [f.at(-side, CEILING, 0), f.at(side, CEILING, 0), f.at(side, CEILING, back), f.at(-side, CEILING, back)], [0, -1, 0]);
  if (!sink.far) {
    sink.quiet = true;
    block(sink, white, f, [-side, side], [CEILING - 0.12, CEILING], [0, 0.05], { left: false, right: false });
    sink.quiet = false;
  }
  raised(sink, gold, f.shift(-0.02, 11.885, FRIEZE), "\u039a\u039a\u0393", 0.3, { out: 0.03, gap: 0.16 });

  // The rail stands on the deck a little behind the frieze and runs back to the shingles.
  const line = 3.0, corner = 2.91, posts: Pt = [DECK - 0.04, 13.76], rails: Pt = [DECK, 13.69];
  const front = f.shift(0, 0, line);
  const post = (u: number, w: number, t = 0.075) => block(sink, white, f.shift(u, 0, w), [-t, t], posts, [-t, t], { back: true, bottom: false });
  for (const u of [-corner, 0, corner]) post(u, line);
  for (const s of [-1, 1]) {
    crossRail(sink, white, front, s < 0 ? -corner + 0.07 : 0.07, s < 0 ? -0.07 : corner - 0.07, rails, [s < 0 ? [-1.79, -1.08] : [1.08, 1.79]]);
    // Left and right as seen from outside swap on the two flanks.
    const flank = f.shift(corner * s, 0, 0).turned(-90 * s), [from, to] = s > 0 ? [-line + 0.07, 1.1] : [-1.1, line - 0.07];
    crossRail(sink, white, flank, from, to, rails, s > 0 ? [[-2.2, -1.4]] : [[1.4, 2.2]]);
  }
};
