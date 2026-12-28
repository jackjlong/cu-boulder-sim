import { block, type Finish, type Frame, type Sink, type Vec } from "../../kit/index.ts";

// The white two-storey portico on the west front of Chi Psi. Widths and heights come from the laser scan, and mouldings and
// carving from the front and oblique photographs. The leaves are simplified, and the ceiling's height is a guess.

const white: Finish = "whitePaint";
const HALF = 6.025; // photo estimate of half the frieze span
const LIP = 0.375; // scan: 12.8 m across the cornice
const ENTABLATURE = 1.22;
const PEDESTAL = { half: 0.345, high: 0.74, cut: 0.1 };
const CAPITAL = 0.62;

/** Middles of the eight front columns, left to right. */
export const columnOffsets: readonly number[] = [-5.79, -4.96, -2.3, -1.48, 1.48, 2.3, 4.96, 5.79];
/** From the outer edge of the roof back to the middle of the front columns. */
export const columnInset = 0.75;
/** The two pairs that stand against the brick behind the outer pairs. */
export const wallColumns = { offsets: [-5.79, -4.96, 4.96, 5.79] as readonly number[], out: 0.31 };

type Row = readonly [height: number, radius: number];

/** A smooth round skin on an upright axis. Flutes cut into the radius between narrow ribs. */
function turned(sink: Sink, f: Frame, rows: readonly Row[], sides: number, flutes = 0) {
  const count = flutes ? flutes * 3 : sides;
  const spots = Array.from({ length: count + 1 }, (_, i) => {
    if (!flutes) return { a: (i / count) * 2 * Math.PI, cut: 1, lean: 0 };
    const part = i % 3; // a rib, then the two sides of the hollow
    return { a: ((Math.floor(i / 3) + [0, 0.36, 0.72][part]) / flutes) * 2 * Math.PI, cut: part ? 0.91 : 1, lean: [0, 0.6, -0.6][part] };
  });
  const normals = rows.map((_, r) => {
    const [h0, r0] = rows[Math.max(0, r - 1)], [h1, r1] = rows[Math.min(rows.length - 1, r + 1)];
    const size = Math.hypot(h1 - h0, r1 - r0), across = (h1 - h0) / size, up = (r0 - r1) / size;
    return spots.map(({ a, lean }): Vec => {
      const u = Math.sin(a + lean) * across, w = Math.cos(a + lean) * across;
      return [f.right[0] * u + f.out[0] * w, up, f.right[2] * u + f.out[2] * w];
    });
  });
  sink.skin(white, rows.map(([h, r]) => spots.map(({ a, cut }) => f.at(Math.sin(a) * r * cut, h, Math.cos(a) * r * cut))), normals);
}

/** A side outline of [out, up] points pulled along the frame. It runs from the bottom outward and up. */
function extrude(sink: Sink, f: Frame, half: number, line: readonly Row[], ends = true) {
  for (let i = 1; i < line.length; i++) {
    const [w0, v0] = line[i - 1], [w1, v1] = line[i];
    sink.face(white, [f.at(-half, v0, w0), f.at(half, v0, w0), f.at(half, v1, w1), f.at(-half, v1, w1)]);
  }
  if (!ends) return;
  const back = line.map(([w, v]) => [w, v] as const).reverse();
  for (const s of [-1, 1]) sink.face(white, back.map(([w, v]) => f.at(s * half, v, w)), [f.right[0] * s, 0, f.right[2] * s]);
}

/** Two rings of curling leaves, a scroll under each corner and a hollow-sided slab. The frame stands at the neck. */
function capital(sink: Sink, f: Frame) {
  turned(sink, f, [[-0.05, 0.229], [-0.02, 0.262], [0.02, 0.229], [0.36, 0.232], [0.54, 0.297]], 12);
  sink.quiet = true;
  for (const [foot, reach, high, shift] of [[0.02, 0.222, 0.22, 0], [0.16, 0.227, 0.26, 22.5]])
    for (let i = 0; i < 8; i++) {
      const g = f.turned(i * 45 + shift);
      const leaf = [[0, 0.01, 0.075], [0.6, 0.02, 0.085], [0.95, 0.06, 0.06], [0.86, 0.1, 0.03], [1.04, 0.045, 0.05]];
      for (let k = 1; k < leaf.length; k++) {
        const [[v0, w0, a], [v1, w1, b]] = [leaf[k - 1], leaf[k]];
        const y0 = foot + v0 * high, y1 = foot + v1 * high;
        sink.face(white, [g.at(-a, y0, reach + w0), g.at(a, y0, reach + w0), g.at(b, y1, reach + w1), g.at(-b, y1, reach + w1)]);
      }
    }
  for (let i = 0; i < 4; i++) {
    const scroll = Array.from({ length: 9 }, (_, k): Row => [0.35 + 0.07 * Math.sin((k * Math.PI) / 4), 0.465 - 0.07 * Math.cos((k * Math.PI) / 4)]);
    const corner = f.turned(45 + i * 90);
    extrude(sink, corner, 0.035, scroll);
    extrude(sink, corner, 0.028, [[0.216, 0.32], [0.315, 0.42], [0.315, 0.5]], false); // stalk
    extrude(sink, f.turned(i * 90), 0.05, [[0.25, 0.45], [0.308, 0.5], [0.308, CAPITAL - 0.01]]); // flower in the middle of a side
  }
  sink.quiet = false;
  const slab = Array.from({ length: 4 }, (_, i) => [[-0.29, 0.34], [0, 0.283], [0.29, 0.34]].map(([u, w]) => [f.turned(-i * 90), u, w] as const)).flat();
  const low = slab.map(([g, u, w]) => g.at(u, 0.54, w)), high = slab.map(([g, u, w]) => g.at(u, CAPITAL, w));
  low.forEach((p, i) => sink.face(white, [p, low[(i + 1) % 12], high[(i + 1) % 12], high[i]]));
  sink.sheet(white, [f.at(0, 0.54), ...low], low.flatMap((_, i) => [0, i + 1, ((i + 1) % 12) + 1]), [0, -1, 0]);
}

/** A square block with its corners cut off. */
function chamfered(sink: Sink, f: Frame, half: number, cut: number, v0: number, v1: number) {
  const side = half - cut, ring = [[-side, half], [side, half], [half, side], [half, -side], [side, -half], [-side, -half], [-half, -side], [-half, side]];
  ring.forEach(([u, w], i) => { const [x, y] = ring[(i + 1) % 8]; sink.face(white, [f.at(u, v0, w), f.at(x, v0, y), f.at(x, v1, y), f.at(u, v1, w)]); });
  sink.face(white, ring.map(([u, w]) => f.at(u, v1, w)), [0, 1, 0]);
}

function column(sink: Sink, f: Frame, high: number, front: boolean) {
  const { half, high: foot, cut } = PEDESTAL;
  const neck = high - CAPITAL;
  if (sink.far) block(sink, white, f, [-half, half], [0, foot], [-half, half], { back: true, bottom: false });
  else {
    chamfered(sink, f, half, cut, 0, 0.1);
    chamfered(sink, f, half - 0.025, cut, 0.1, foot - 0.06);
    chamfered(sink, f, half, cut, foot - 0.06, foot);
  }
  if (sink.far) {
    turned(sink, f, [[foot, 0.275], [neck, 0.229], [high, 0.35]], 6);
    return;
  }
  turned(sink, f, [[foot, 0.328], [foot + 0.05, 0.342], [foot + 0.1, 0.297], [foot + 0.15, 0.293], [foot + 0.18, 0.312], [foot + 0.22, 0.27]], 12);
  // The shaft swells a little: most of its taper is in the upper two thirds.
  const from = foot + 0.2;
  turned(sink, f, [[from, 0.275], ...(front ? [[from + (neck - from) * 0.35, 0.27] as const] : []), [neck - 0.03, 0.229]], 0, 20);
  capital(sink, f.shift(0, neck));
}

/** Mouldings from the bottom of the beam to the roof edge: [out from the frieze, up]. */
const profile: readonly Row[] = [
  [-0.03, 0], [-0.03, 0.1], [0, 0.1], [0, 0.2], [0.05, 0.23], [0.05, 0.27], [0, 0.27], [0, 0.7], [0.05, 0.74], [0.05, 0.92],
  [0.3, 0.92], [0.3, 1.02], [0.315, 1.02], [0.325, 1.08], [0.36, 1.13], [LIP, 1.15], [LIP, 1.19],
];
const farProfile: readonly Row[] = [[-0.03, 0], [0, 0.74], [0.3, 0.92], [LIP, 1.19]];
const bracket: readonly Row[] = [[0.04, 0.745], [0.11, 0.755], [0.15, 0.8], [0.23, 0.815], [0.265, 0.85], [0.265, 0.92], [0.04, 0.92]];

/** Iron rail on the roof edge. `from` and `to` run along the frame, whose face is the line of the rail. */
function balustrade(sink: Sink, f: Frame, from: number, to: number, panels: readonly number[]) {
  for (const [v, t] of [[0.08, 0.018], [0.8, 0.016], [1.0, 0.026]]) block(sink, white, f, [from, to], [v - t, v + t], [-t, t], { back: true, left: false, right: false });
  const bar = (u: number, t: number) => block(sink, white, f, [u - t, u + t], [0, 1], [-t, t], { back: true, top: false, bottom: false });
  const count = Math.round((to - from) / (sink.far ? 1.1 : 0.115));
  for (let i = 0; i <= count; i++) {
    const u = from + ((to - from) * i) / count;
    if (sink.far || panels.every((p) => Math.abs(u - p) > 0.13)) bar(u, sink.far ? 0.02 : 0.011);
  }
  if (sink.far) return;
  for (const p of panels) {
    for (const s of [-0.11, 0.11]) bar(p + s, 0.016);
    // Three pairs of opposed curls between the heavier stiles of each iron panel.
    for (const v of [0.2, 0.44, 0.68]) for (const s of [-1, 1]) {
      const point = (i: number, edge: number) => {
        const a = i * Math.PI / 5, r = 0.111 - i * 0.006 + edge * 0.01;
        return f.at(p + s * (0.042 + 0.56 * r * Math.sin(a)), v + s * r * Math.cos(a));
      };
      for (let i = 0; i < 13; i++) {
        const strip = [point(i, 1), point(i + 1, 1), point(i + 1, -1), point(i, -1)];
        for (const d of [-1, 1]) sink.face(white, strip, [f.out[0] * d, 0, f.out[2] * d]);
      }
    }
  }
}

/** `f` faces the street from the brick, with its origin on the porch floor in the middle of the door. `top` is the roof
 * deck above that floor. The metal cap sits just under the rail. */
export function portico(sink: Sink, f: Frame, depth: number, top: number) {
  const frieze = depth - LIP, base = top - ENTABLATURE;
  for (const u of columnOffsets) column(sink, f.shift(u, 0, depth - columnInset), base, true);
  for (const u of wallColumns.offsets) column(sink, f.shift(u, 0, wallColumns.out), base, false);

  // Mouldings turn both corners and stop at the brick.
  const path = ([o, v]: Row) => [f.at(-HALF - o, base + v, 0), f.at(-HALF - o, base + v, frieze + o), f.at(HALF + o, base + v, frieze + o), f.at(HALF + o, base + v, 0)];
  const lines = (sink.far ? farProfile : profile).map(path);
  for (let i = 1; i < lines.length; i++)
    for (let k = 0; k < 3; k++) sink.face(white, [lines[i - 1][k], lines[i - 1][k + 1], lines[i][k + 1], lines[i][k]]);
  sink.face(white, lines[lines.length - 1], [0, 1, 0]);

  // Beams over the columns, and the sunk ceiling between them.
  const edge = HALF - 0.03, side = 4.6, back = frieze - 0.75, ceiling = base + 0.5;
  const under = { front: false, left: false, right: false, top: false };
  block(sink, white, f, [-edge, edge], [base, ceiling], [back, frieze - 0.03], { ...under, back: true });
  block(sink, white, f, [-edge, -side], [base, ceiling], [0, back], { ...under, right: true });
  block(sink, white, f, [side, edge], [base, ceiling], [0, back], { ...under, left: true });
  sink.face(white, [f.at(-side, ceiling, 0), f.at(side, ceiling, 0), f.at(side, ceiling, back), f.at(-side, ceiling, back)], [0, -1, 0]);

  const front = f.shift(0, 0, frieze), left = f.shift(-HALF).turned(90), right = f.shift(HALF).turned(-90);
  if (!sink.far) {
    sink.quiet = true;
    const brackets = (g: Frame, from: number, to: number) => {
      const count = Math.round((to - from) / 0.385);
      for (let i = 0; i <= count; i++) extrude(sink, g.shift(from + ((to - from) * i) / count, base), 0.1, bracket);
    };
    brackets(front, -HALF + 0.2, HALF - 0.2);
    brackets(left, 0.25, frieze - 0.2);
    brackets(right, 0.2 - frieze, -0.25);
    sink.quiet = false;
  }
  const rail = top - 0.03;
  balustrade(sink, front.shift(0, rail), -HALF, HALF, columnOffsets.filter((u) => Math.abs(u) !== 4.96));
  balustrade(sink, left.shift(0, rail), 0, frieze, []);
  balustrade(sink, right.shift(0, rail), -frieze, 0, []);
}

/** A white rail between two pedestals, in crossed panels about half a metre wide. The frame runs along the line of the rail. */
export function crossRail(sink: Sink, f: Frame, from: number, to: number) {
  if (sink.far) return;
  const high = 0.7, foot = 0.08, count = Math.max(1, Math.round((to - from) / 0.5)), wide = (to - from) / count;
  const bar = (u0: number, v0: number, u1: number, v1: number, t: number, deep: number) => {
    const l = Math.hypot(u1 - u0, v1 - v0), x = (-(v1 - v0) / l) * t, y = ((u1 - u0) / l) * t;
    const edge = (s: number, w: number) => [f.at(u0 + x * s, v0 + y * s, w), f.at(u1 + x * s, v1 + y * s, w)] as const;
    const [a, b] = edge(-1, deep), [c, d] = edge(1, deep), [p, q] = edge(-1, -deep), [r, s] = edge(1, -deep);
    sink.face(white, [a, b, d, c]);
    sink.face(white, [q, p, r, s]);
    sink.face(white, [c, d, s, r]);
    sink.face(white, [b, a, p, q]);
  };
  for (const [v, t] of [[foot, 0.014], [high, 0.022]]) bar(from, v, to, v, t, t);
  for (let i = 0; i <= count; i++) bar(from + i * wide, i % count ? foot : 0, from + i * wide, high, 0.013, 0.013);
  for (let i = 0; i < count; i++) {
    const a = from + i * wide, b = a + wide;
    bar(a, foot, b, high, 0.01, 0.008);
    bar(a, high, b, foot, 0.01, 0.0095);
    bar(a, (foot + high) / 2, b, (foot + high) / 2, 0.009, 0.007);
  }
}
