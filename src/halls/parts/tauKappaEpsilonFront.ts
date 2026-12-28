import { block, box, turnedShaft, type Finish, type Frame, type Part, type Pt, type Sink, type Vec } from "../../kit/index.ts";
import { onWall, plate, stroke } from "./piBetaPhiFront.ts";

// The flared skirts, porch hood, letters and trim on the front of Tau Kappa Epsilon, 1127 Broadway. Positions are scene
// metres from the 2025 chapter guide's picture and an aerial, both solved to a camera against the scan.

/** On an east wall `u` runs north, so a stretch from `south` to `north` in z is this. */
const span = (south: number, north: number) => [-south, -north] as const;

/** A line of corners moved out by the same distance on every wall. Its two ends slide along the house wall behind them. */
function moved(line: readonly Pt[], out: number): Pt[] {
  const way = line.slice(1).map(([x, z], i): Pt => {
    const dx = x - line[i][0], dz = z - line[i][1], long = Math.hypot(dx, dz);
    return [-dz / long, dx / long];
  });
  return line.map(([x, z], i): Pt => {
    if (!i) return [x, z + out / way[0][1]];
    if (i === way.length) return [x, z + out / way[i - 1][1]];
    const [ax, az] = way[i - 1], [bx, bz] = way[i], k = out / (1 + ax * bx + az * bz);
    return [x + (ax + bx) * k, z + (az + bz) * k];
  });
}

type Skirt = { line: readonly Pt[]; top: number; foot: number; out: number; finish: Finish; trim: Finish; soffit: Finish; mould: Finish };
/** The wall between two storeys of a bay flares out over the windows below and ends in a red-brown band. `line` holds the
 * corners from left to right as seen from outside. */
export const skirt = ({ line, top, foot, out, finish, trim, soffit, mould }: Skirt): Part => ({ sink }) => {
  const rows = (sink.far ? [0, 1] : [0, 0.4, 0.72, 1]).map((t): [Pt[], number] => [moved(line, 0.012 + out * t ** 1.7), top + (foot - top) * t]);
  const at = ([ring, y]: [Pt[], number], i: number): Vec => [ring[i][0], y, ring[i][1]];
  const strip = (what: Finish, low: [Pt[], number], high: [Pt[], number], up = 0) => {
    for (let i = 1; i < line.length; i++) {
      const dx = line[i][0] - line[i - 1][0], dz = line[i][1] - line[i - 1][1];
      sink.face(what, [at(low, i - 1), at(low, i), at(high, i), at(high, i - 1)], up ? [0, up, 0] : [-dz, 0, dx]);
    }
  };
  for (let k = 1; k < rows.length; k++) strip(finish, rows[k], rows[k - 1]);
  const band = moved(line, out + 0.035), wall = moved(line, 0);
  strip(trim, [band, foot - 0.1], [band, foot + 0.012]);
  if (sink.far) return;
  strip(trim, [band, foot + 0.012], [moved(line, out - 0.01), foot + 0.012], 1);
  strip(soffit, [wall, foot - 0.1], [band, foot - 0.1], -1);
  // A thin moulding under the sills, where the flare starts.
  const lip = moved(line, 0.05);
  strip(mould, [lip, top - 0.05], [lip, top + 0.01]);
  strip(mould, [lip, top + 0.01], [wall, top + 0.01], 1);
  strip(mould, [wall, top - 0.05], [lip, top - 0.05], -1);
};

/** Pale boards on the corners of the square bay and raised panels under its windows. `walls` are `[frame, from, to, panels]`. */
export const boards = ({ finish, walls, foot, top }: { finish: Finish; foot: number; top: number; walls: readonly (readonly [f: Frame, from: number, to: number, panels: readonly (readonly [number, number])[]])[] }): Part => ({ sink }) => {
  if (sink.far) return;
  sink.quiet = true;
  for (const [f, from, to, panels] of walls) {
    for (const [a, b] of [[from, from + 0.13], [to - 0.13, to]]) block(sink, finish, f, [a, b], [foot, top], [0, 0.022], { top: false, bottom: false });
    for (const [a, b] of panels) plate(sink, finish, f, [[a, foot + 0.16], [b, foot + 0.16], [b, foot + 0.6], [a, foot + 0.6]], 0.018);
  }
  sink.quiet = false;
};

type Hood = { x: number; z: number; half: number; out: number; roof: Finish; trim: Finish; paint: Finish; floor: number };
/** The round porch: a bowed hood on two posts over a concrete floor of the same shape. The posts and the floor are a guess,
 * because the photographs stop above them. */
export const porch = ({ x, z, half, out, roof, trim, paint, floor }: Hood): Part => ({ sink, ground, low, step }) => {
  // Fuller than an ellipse, as the scan shows it.
  const n = sink.far ? 6 : 18, power = 2 / 2.4;
  const bow = (grow: number): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => {
    const a = (Math.PI * i) / n;
    return [x + Math.sin(a) ** power * (out + grow), z + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** power * (half + grow)];
  });
  const edge = bow(0), inner = bow(-0.07), rim = 15.75, high: Vec = [x, 16.15, z];
  const ring = (points: readonly Pt[], y: number) => points.map(([px, pz]): Vec => [px, y, pz]);
  const away = (i: number): Vec => [(edge[i][1] - edge[i - 1][1]) * -1, 0, edge[i][0] - edge[i - 1][0]];
  const belt = (what: Finish, points: readonly Pt[], y0: number, y1: number) => {
    const a = ring(points, y0), b = ring(points, y1);
    for (let i = 1; i <= n; i++) sink.face(what, [a[i - 1], a[i], b[i], b[i - 1]], away(i));
  };
  const over = ring(edge, rim);
  for (let i = 1; i <= n; i++) sink.face(roof, [high, over[i - 1], over[i]], [0, 1, 0]);
  belt(trim, edge, rim - 0.13, rim);
  belt(paint, inner, 15.28, rim - 0.13);
  sink.face(paint, ring(inner, 15.28), [0, -1, 0]);
  if (!sink.far) {
    const a = ring(inner, rim - 0.13), b = ring(edge, rim - 0.13);
    for (let i = 1; i <= n; i++) sink.face(trim, [a[i - 1], a[i], b[i], b[i - 1]], [0, -1, 0]);
  }
  for (const s of [-1, 1]) {
    const at: Pt = [x + out - 0.42, z + s * (half - 0.38)];
    turnedShaft(sink, paint, [at[0], floor, at[1]], sink.far ? [[0, 0.1], [2.29, 0.09]] : [[0, 0.15], [0.09, 0.15], [0.09, 0.115], [0.16, 0.1], [2.1, 0.085], [2.14, 0.11], [2.2, 0.135], [2.29, 0.135]], sink.far ? 5 : 12);
    low(box(at[0] - 0.12, at[0] + 0.12, at[1] - 0.12, at[1] + 0.12));
  }
  const slab = [...bow(-0.05)];
  step([...slab], () => floor, () => floor);
  sink.face("concrete", ring(slab, floor), [0, 1, 0]);
  belt("concrete", slab, ground(x + out, z) - 0.3, floor);
};

/** ΤΚΕ in dark red strokes on the wall over the hood. */
export const letters = ({ x, z, y, finish }: { x: number; z: number; y: number; finish: Finish }): Part => ({ sink }) => {
  if (sink.far) return;
  const f = onWall("e", x), high = 0.63, thick = 0.095, out = 0.09, back = 0.045;
  const draw = (middle: number, lines: readonly (readonly [Pt, Pt])[]) => {
    for (const [a, b] of lines) stroke(sink, finish, f, [middle + a[0], y + a[1]], [middle + b[0], y + b[1]], thick, out, back);
  };
  const h = thick / 2;
  draw(-z - 0.42, [[[-0.17, high - h], [0.17, high - h]], [[0, 0], [0, high - thick]]]);
  draw(-z, [[[-0.11, 0], [-0.11, high]], [[-0.06, high * 0.42], [0.17, high - 0.02]], [[-0.02, high * 0.5], [0.18, 0.02]]]);
  draw(-z + 0.42, [[[-0.11, 0], [-0.11, high]], [[-0.063, high - h], [0.15, high - h]], [[-0.063, high / 2], [0.12, high / 2]], [[-0.063, h], [0.15, h]]]);
};

type Corner = { x: number; siding: Finish; trim: Finish; pipe: Finish; ground?: number };
/** The dark ledge at the foot of the front gable, the shingled wedge under its corner and the downpipe with its funnel. */
export const gableCorner = ({ x, siding, trim, pipe }: Corner): Part => ({ sink, ground }) => {
  const f = onWall("e", x);
  // It runs from the square bay to the other one.
  block(sink, trim, f, span(89.4, 85.6), [18.05, 18.19], [0, 0.2]);
  if (sink.far) return;
  // The wedge leans out from the wall to carry the corner of the roof.
  const foot = f.at(-85.68, 16.5, 0.02), left = f.at(-86.34, 18.05, 0.17), right = f.at(-85.62, 18.05, 0.17);
  sink.face(siding, [foot, right, left], f.out);
  const edge = (w: number, v: number): Vec[] => [f.at(-85.75, 16.5 + v, 0.03 + w), f.at(-86.41, 18.05 + v, 0.18 + w)];
  const [a, b] = edge(0.02, 0), [c, d] = [f.at(-85.67, 16.5, 0.05), f.at(-86.33, 18.05, 0.2)];
  sink.face(trim, [a, c, d, b], f.out);
  sink.face(trim, [f.at(-85.75, 16.5, 0), a, b, f.at(-86.41, 18.05, 0)], [0, -0.3, 1]);
  // Level stubs of the band on both sides of the hood.
  block(sink, trim, f, span(85.95, 85.6), [15.77, 15.87], [0, 0.06]);
  block(sink, trim, f, span(89.05, 88.7), [15.77, 15.87], [0, 0.06]);
  const at = -85.64, w = 0.2;
  block(sink, pipe, f, [at - 0.045, at + 0.045], [16.7, 18.5], [w - 0.03, w + 0.06], { back: true, top: false });
  const funnel = (half: number, y: number, r: number): Vec[] => [[-half, -r], [half, -r], [half, r], [-half, r]].map(([u, v]) => f.at(at + u, y, w + 0.015 + v));
  const wide = funnel(0.105, 16.76, 0.09), narrow = funnel(0.055, 16.5, 0.05);
  const sides: Vec[] = [[-1, 0, 0], [0, 0, -1], [1, 0, 0], [0, 0, 1]];
  wide.forEach((p, i) => { const j = (i + 1) % 4; sink.face(pipe, [narrow[i], narrow[j], wide[j], p], sides[i]); });
  sink.face("dark", wide, [0, 1, 0]);
  block(sink, pipe, f, [at - 0.045, at + 0.045], [ground(x + 0.2, 85.64) + 0.1, 16.5], [w - 0.03, w + 0.06], { back: true, top: false });
};

/** A small shelf on brackets over the attic window. */
export const shelf = ({ x, z, half, y, finish }: { x: number; z: number; half: number; y: number; finish: Finish }): Part => ({ sink }: { sink: Sink }) =>
  block(sink, finish, onWall("e", x), [-z - half, -z + half], [y, y + 0.045], [0, 0.16]);
