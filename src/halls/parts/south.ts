import { block, even, facing, Frame, from, gable, rect, row, scanned, turnedShaft, vent, type Edges, type FaceSpec, type Finish, type Mass, type Part, type Pt, type ScanPlane, type Vec } from "../../kit/index.ts";
import { bearingOf } from "../../kit/plan.ts";

// Parts that only the halls south of Norlin Library need. All of them draw little or nothing in the far version.

type Line = readonly (readonly [number, number])[];
const arc = (x: number, y: number, rx: number, ry: number, from: number, to: number, n = 8): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    return [x + rx * Math.cos(a), y + ry * Math.sin(a)];
  });
/** Plain capitals as strokes on a grid 1 high: a width, then lines. Drawn for this file. */
const capitals: Record<string, readonly [wide: number, ...lines: Line[]]> = {
  A: [0.7, [[0, 0], [0.35, 1], [0.7, 0]], [[0.12, 0.34], [0.58, 0.34]]],
  B: [0.54, [[0.26, 0.53], [0, 0.53], [0, 1], [0.26, 1], ...arc(0.26, 0.765, 0.23, 0.235, 90, -90, 5)], [[0, 0.53], [0, 0], [0.28, 0], ...arc(0.28, 0.265, 0.26, 0.265, -90, 90, 5)]],
  C: [0.72, arc(0.44, 0.5, 0.44, 0.5, 48, 312, 10)],
  D: [0.7, [[0, 0], [0, 1], [0.24, 1], ...arc(0.24, 0.5, 0.46, 0.5, 90, -90, 8), [0, 0]]],
  E: [0.5, [[0.5, 1], [0, 1], [0, 0], [0.5, 0]], [[0, 0.52], [0.43, 0.52]]],
  F: [0.48, [[0.48, 1], [0, 1], [0, 0]], [[0, 0.52], [0.4, 0.52]]],
  G: [0.78, [...arc(0.44, 0.5, 0.44, 0.5, 48, 320, 10), [0.78, 0.45], [0.5, 0.45]]],
  H: [0.66, [[0, 0], [0, 1]], [[0.66, 0], [0.66, 1]], [[0, 0.52], [0.66, 0.52]]],
  I: [0.02, [[0.01, 0], [0.01, 1]]],
  J: [0.42, [[0.42, 1], [0.42, 0.22], ...arc(0.21, 0.22, 0.21, 0.22, 0, -170, 5)]],
  K: [0.6, [[0, 0], [0, 1]], [[0.55, 1], [0, 0.4]], [[0.2, 0.61], [0.6, 0]]],
  L: [0.48, [[0, 1], [0, 0], [0.48, 0]]],
  M: [0.84, [[0, 0], [0.06, 1], [0.42, 0.18], [0.78, 1], [0.84, 0]]],
  N: [0.68, [[0, 0], [0, 1], [0.68, 0], [0.68, 1]]],
  O: [0.88, arc(0.44, 0.5, 0.44, 0.5, 0, 360, 14)],
  P: [0.52, [[0, 0], [0, 1], [0.26, 1], ...arc(0.26, 0.74, 0.26, 0.26, 90, -90, 5), [0, 0.48]]],
  R: [0.56, [[0, 0], [0, 1], [0.26, 1], ...arc(0.26, 0.75, 0.25, 0.25, 90, -90, 5), [0, 0.5]], [[0.26, 0.5], [0.56, 0]]],
  S: [0.54, [...arc(0.27, 0.755, 0.25, 0.245, 35, 270, 7), ...arc(0.27, 0.255, 0.27, 0.255, 90, -145, 7)]],
  T: [0.6, [[0, 1], [0.6, 1]], [[0.3, 1], [0.3, 0]]],
  U: [0.64, [[0, 1], [0, 0.32], ...arc(0.32, 0.32, 0.32, 0.32, 180, 360, 7), [0.64, 1]]],
  V: [0.68, [[0, 1], [0.34, 0], [0.68, 1]]],
  W: [1, [[0, 1], [0.25, 0], [0.5, 0.92], [0.75, 0], [1, 1]]],
  X: [0.64, [[0, 0], [0.64, 1]], [[0, 1], [0.64, 0]]],
  Y: [0.64, [[0, 1], [0.32, 0.48], [0.64, 1]], [[0.32, 0.48], [0.32, 0]]],
  "\u0394": [0.7, [[0, 0], [0.35, 1], [0.7, 0], [0, 0]]],
  "&": [0.7, [[0.7, 0], [0.16, 0.7], ...arc(0.31, 0.8, 0.17, 0.2, 200, -30, 6), [0.12, 0.42], ...arc(0.28, 0.24, 0.26, 0.24, 140, 300, 5), [0.68, 0.42]]],
};
const GAP = 0.22, SPACE = 0.55;

/** A line of capitals on a wall. `at` is its middle, `y` the foot of the letters, `wide` stretches it to that length. */
export const letters = (o: { text: string; at: Pt; faces: number | string; y: number; high: number; wide?: number; finish?: Finish; tone?: Vec; stroke?: number; out?: number }): Part => ({ sink }) => {
  if (sink.far) return;
  const f = facing(o.at[0], o.y, o.at[1], bearingOf(o.faces)), { high, finish = "metal", tone = [1, 1, 1], stroke = 0.1, out = 0.025 } = o;
  const list = [...o.text];
  const long = (list.reduce((sum, c) => sum + (c === " " ? SPACE : capitals[c][0] + GAP), 0) - GAP) * high;
  // Extra length goes between the letters, so they keep their shape.
  const extra = o.wide ? (o.wide - long) / Math.max(1, list.length - 1) : 0;
  let pen = -(o.wide ?? long) / 2;
  sink.quiet = true;
  sink.tone = tone;
  for (const c of list) {
    if (c === " ") { pen += SPACE * high + extra; continue; }
    const [wide, ...lines] = capitals[c], t = (stroke * high) / 2;
    for (const line of lines)
      for (let i = 1; i < line.length; i++) {
        const [x0, y0, x1, y1] = [pen + line[i - 1][0] * high, line[i - 1][1] * high, pen + line[i][0] * high, line[i][1] * high];
        const l = Math.hypot(x1 - x0, y1 - y0);
        if (l < 1e-6) continue;
        const dx = ((x1 - x0) / l) * t, dy = ((y1 - y0) / l) * t;
        sink.face(finish, [f.at(x0 - dx * 0.6 + dy, y0 - dy * 0.6 - dx, out), f.at(x1 + dx * 0.6 + dy, y1 + dy * 0.6 - dx, out), f.at(x1 + dx * 0.6 - dy, y1 + dy * 0.6 + dx, out), f.at(x0 - dx * 0.6 - dy, y0 - dy * 0.6 + dx, out)], f.out);
      }
    pen += (wide + GAP) * high + extra;
  }
  sink.tone = [1, 1, 1];
  sink.quiet = false;
};

/** A pierced stone screen: a grid of bars with a small diamond on every crossing. `at` is the middle of its face. */
export const pierced = (o: { at: readonly Pt[]; faces: number | string; wide: number; y: readonly [number, number]; cell?: number; deep?: number; finish?: Finish }): Part => ({ sink }) => {
  const { wide, y: [y0, y1], cell = 0.21, deep = 0.08, finish = "limestone" } = o, t = 0.018, h = wide / 2;
  for (const [x, z] of o.at) {
    const f = facing(x, 0, z, bearingOf(o.faces));
    if (sink.far) { sink.face(finish, [f.at(-h, y0 + (y1 - y0) * 0.4, 0), f.at(h, y0 + (y1 - y0) * 0.4, 0), f.at(h, y1, 0), f.at(-h, y1, 0)], f.out); continue; }
    block(sink, finish, f, [-h, h], [y1 - 0.1, y1], [-deep, 0], { back: true });
    block(sink, finish, f, [-h, h], [y0, y0 + 0.08], [-deep, 0], { back: true });
    const n = Math.max(2, Math.round(wide / cell)), m = Math.max(2, Math.round((y1 - y0 - 0.18) / cell)), v0 = y0 + 0.08, v1 = y1 - 0.1;
    const u = (i: number) => -h + (wide * i) / n, v = (j: number) => v0 + ((v1 - v0) * j) / m;
    sink.quiet = true;
    for (let i = 0; i <= n; i++) block(sink, finish, f, [Math.max(-h, u(i) - t), Math.min(h, u(i) + t)], [v0, v1], [-deep + 0.02, -0.02], { back: true, top: false, bottom: false, left: i > 0, right: i < n });
    for (let j = 1; j < m; j++) block(sink, finish, f, [-h, h], [v(j) - t, v(j) + t], [-deep + 0.02, -0.02], { back: true, left: false, right: false });
    const r = cell * 0.32;
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const [a, b, c, d] = [Math.max(-h, u(i) - r), Math.min(h, u(i) + r), Math.max(v0, v(j) - r), Math.min(v1, v(j) + r)];
        for (const [w, s] of [[-0.015, 1], [-deep + 0.015, -1]] as const) sink.face(finish, [f.at(a, v(j), w), f.at(u(i), c, w), f.at(b, v(j), w), f.at(u(i), d, w)], [f.nx * s, 0, f.nz * s]);
      }
    sink.quiet = false;
  }
};

/** An upright wall light: a white tube with black ends. `y` is its foot. */
export const sconce = (o: { at: readonly Pt[]; faces: number | string; y: number; high?: number; wide?: number }): Part => ({ sink }) => {
  if (sink.far) return;
  const high = o.high ?? 0.6, h = (o.wide ?? 0.2) / 2;
  for (const [x, z] of o.at) {
    const f = facing(x, o.y, z, bearingOf(o.faces));
    sink.tone = [1.25, 1.25, 1.25];
    block(sink, "limestone", f, [-h, h], [high * 0.12, high * 0.88], [0, h * 1.8], { top: false, bottom: false });
    sink.tone = [1, 1, 1];
    for (const [a, b] of [[0, 0.13], [0.3, 0.34], [0.66, 0.7], [0.87, 1]]) block(sink, "black", f, [-h - 0.01, h + 0.01], [high * a, high * b], [0, h * 1.8 + 0.01]);
  }
};

/** An oval stone on a wall with a raised rim. `at` is its middle. */
export const oval = (o: { at: Pt; faces: number | string; y: number; wide: number; high: number; finish?: Finish; out?: number }): Part => ({ sink }) => {
  const f = facing(o.at[0], o.y, o.at[1], bearingOf(o.faces)), finish = o.finish ?? "limestone", out = o.out ?? 0.16, n = sink.far ? 8 : 22;
  const p = (i: number, k: number, w: number) => { const a = (i / n) * 2 * Math.PI; return f.at((Math.cos(a) * o.wide * k) / 2, (Math.sin(a) * o.high * k) / 2, w); };
  const rows = sink.far ? [[1, out * 0.5]] : [[1, 0], [1, out * 0.7], [0.93, out], [0.82, out], [0.76, out * 0.35], [0.4, out * 0.7]];
  for (let j = 1; j < rows.length; j++)
    for (let i = 0; i < n; i++) {
      const [k0, w0] = rows[j - 1], [k1, w1] = rows[j];
      sink.face(finish, [p(i, k0, w0), p(i + 1, k0, w0), p(i + 1, k1, w1), p(i, k1, w1)]);
    }
  const [k, w] = rows[rows.length - 1];
  sink.face(finish, Array.from({ length: n }, (_, i) => p(i, k, w)), f.out);
};

/** A plain block on a wall or in the open. `at` is the middle of its back edge. */
export const slab = (o: { at: Pt; faces: number | string; wide: number; y: readonly [number, number]; deep: number; finish: Finish; far?: boolean; tone?: Vec; stops?: boolean }): Part => ({ sink, low }) => {
  const f = facing(o.at[0], 0, o.at[1], bearingOf(o.faces)), h = o.wide / 2;
  if (o.stops) low([[-h, 0], [h, 0], [h, o.deep], [-h, o.deep]].map(([u, w]): Pt => [f.at(u, 0, w)[0], f.at(u, 0, w)[2]]));
  if (sink.far && o.far === false) return;
  sink.tone = o.tone ?? [1, 1, 1];
  block(sink, o.finish, f, [-h, h], o.y, [0, o.deep], { back: true });
  sink.tone = [1, 1, 1];
};

/** A box with measured roof planes. */
export const under = (name: string, outline: readonly Pt[], planes: readonly ScanPlane[], more: Omit<Mass, "name" | "outline" | "roof"> & { edges?: Edges; flatAt?: number } = {}): Mass => {
  const { edges, flatAt, ...rest } = more;
  return { name, outline, roof: scanned(planes, { over: 0.35, overRake: 0.1, edge: "limestone", ...(flatAt === undefined ? {} : { flatAt }), ...edges }), ...rest };
};

/** A narrow strip of tile that caps the edge of a flat roof. It draws the wall under it, so its windows go here. */
export const capped = (name: string, outline: readonly Pt[], edge: Pt, falls: number, eave: number, faces: readonly FaceSpec[] = [], more: Omit<Mass, "name" | "outline" | "roof" | "faces"> & { pitch?: number; edges?: Edges } = {}): Mass => {
  const { pitch = 23.5, edges, ...rest } = more;
  return under(name, outline, [[edge[0], eave, edge[1], pitch, falls]], { ...rest, faces, edges: { over: 0.18, overRake: 0.02, gutter: null, thick: 0.12, ...edges } });
};

/** The campus chimney with square openings under a small tile gable. The gable runs along the longer side. */
export type Stack = { at: Pt; size: readonly [wide: number, deep: number]; foot: number; top: number; openings: readonly [wide: number, deep: number]; hole?: number; walls?: Finish; /** Round heads. */ round?: boolean; /** Degrees clockwise. */ turn?: number };
const eaveOf = ({ size: [wide, deep], top }: Stack) => top - (Math.min(wide, deep) / 2 + 0.12) * 0.4 - 0.08;
const holeWide = (n: number, long: number) => Math.min(0.62, (long / n) * 0.52);
export const stack = (o: Stack): Mass => {
  const { size: [wide, deep], openings: [a, b] } = o, along = wide >= deep, eave = eaveOf(o);
  const put = (n: number, long: number) => vent({ w: holeWide(n, long), h: o.hole ?? 0.85, deep: 0.35, ...(o.round ? { head: "round" as const, rise: holeWide(n, long) / 2 } : {}) });
  return from(eave - 1.12, {
    name: "chimney", outline: rect(o.at[0], o.at[1], wide, deep, o.turn), foot: o.foot, walls: o.walls,
    roof: gable({ eave, pitch: 21.8, along: (along ? 90 : 0) + (o.turn ?? 0), over: 0.12, overRake: 0.1, thick: 0.1, edge: "limestone", gutter: null }),
    faces: [{ on: [0, 2], rows: a ? [{ ...row(0, even(a, 0.2, 0.2), put(a, wide - 0.4)), far: false }] : [] }, { on: [1, 3], rows: b ? [{ ...row(0, even(b, 0.2, 0.2), put(b, deep - 0.4)), far: false }] : [] }],
  });
};
/** The openings of those chimneys in the far version, laid on the wall so that they do not cut it up. */
export const stackHoles = (list: readonly Stack[]): Part => ({ sink }) => {
  if (!sink.far) return;
  for (const o of list) for (const [turn, n, long, off] of [[0, o.openings[0], o.size[0], o.size[1]], [90, o.openings[1], o.size[1], o.size[0]], [180, o.openings[0], o.size[0], o.size[1]], [270, o.openings[1], o.size[1], o.size[0]]] as const) {
    const f = facing(o.at[0], eaveOf(o) - 1.12, o.at[1], turn + (o.turn ?? 0)).shift(0, 0, off / 2 + 0.03), h = holeWide(n, long - 0.4) / 2, y = o.hole ?? 0.85;
    for (let i = 0; i < n; i++) {
      const u = -long / 2 + 0.2 + ((long - 0.4) * (i + 0.5)) / n;
      sink.face("dark", [f.at(u - h, 0, 0), f.at(u + h, 0, 0), f.at(u + h, y, 0), f.at(u - h, y, 0)], f.out);
    }
  }
};

/** Fine level joints on a face of large stones, from one corner to the next as seen from outside, left to right. */
export const joints = (o: { from: Pt; to: Pt; y: number; step: number; count: number; finish?: Finish }): Part => ({ sink }) => {
  if (sink.far) return;
  const [x0, z0] = o.from, [x1, z1] = o.to, long = Math.hypot(x1 - x0, z1 - z0), f = new Frame([x0, 0, z0], -(z1 - z0), x1 - x0);
  sink.quiet = true;
  sink.tone = [0.45, 0.43, 0.4];
  for (let i = 0; i < o.count; i++) {
    const y = o.y + i * o.step;
    sink.face(o.finish ?? "limestone", [f.at(0.01, y, 0.008), f.at(long - 0.01, y, 0.008), f.at(long - 0.01, y + 0.025, 0.008), f.at(0.01, y + 0.025, 0.008)], f.out);
  }
  sink.tone = [1, 1, 1];
  sink.quiet = false;
};

/** A paved deck above the ground. Each patch is an outline with a height at every corner. `skirt` closes its sides down to the ground. */
export const deck = (o: { patches: readonly (readonly (readonly [x: number, y: number, z: number])[])[]; finish?: Finish; tone?: Vec; skirt?: Finish; skirts?: readonly (readonly [patch: number, side: number])[] }): Part => ({ sink, ground, step }) => {
  o.patches.forEach((ring, n) => {
    sink.tone = o.tone ?? [1, 1, 1];
    sink.face(o.finish ?? "concrete", ring, [0, 1, 0]);
    sink.tone = [1, 1, 1];
    for (const [patch, side] of o.skirts ?? []) if (patch === n) {
      const a = ring[side], b = ring[(side + 1) % ring.length], foot = Math.min(ground(a[0], a[2]), ground(b[0], b[2])) - 0.4;
      const cx = ring.reduce((t, p) => t + p[0], 0) / ring.length, cz = ring.reduce((t, p) => t + p[2], 0) / ring.length;
      sink.face(o.skirt ?? "concrete", [[a[0], foot, a[2]], [b[0], foot, b[2]], b, a], [(a[0] + b[0]) / 2 - cx, 0, (a[2] + b[2]) / 2 - cz]);
    }
    // The plane through three corners. Patches are flat.
    const [p, q, r] = ring, ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    step(ring.map(([x, , z]): Pt => [x, z]), (x, z) => p[1] - (nx * (x - p[0]) + nz * (z - p[2])) / ny);
  });
};

/** Steps that fan out around a point. Bearings run clockwise from north. The top is a level disc sector. */
export const fanSteps = (o: { at: Pt; radius: number; from: number; to: number; top: number; bottom: number; count: number; tread: number; finish?: Finish; inner?: number }): Part => ({ sink, step }) => {
  const { at: [cx, cz], radius, from: a0, to: a1, top, bottom, count, tread, finish = "concrete" } = o, rise = (top - bottom) / count, n = sink.far ? 4 : Math.max(4, Math.round((a1 - a0) / 9));
  const p = (r: number, i: number, y: number): Vec => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [cx + Math.sin(a) * r, y, cz - Math.cos(a) * r]; };
  const reach = radius + (count - 1) * tread;
  for (let i = 0; i < n; i++) {
    const mid = ((a0 + ((a1 - a0) * (i + 0.5)) / n) * Math.PI) / 180, away: Vec = [Math.sin(mid), 0, -Math.cos(mid)];
    if (sink.far) sink.face(finish, [p(radius, i, top), p(radius, i + 1, top), p(reach, i + 1, bottom), p(reach, i, bottom)], [0, 1, 0]);
    else for (let k = 0; k < count; k++) {
      const r = radius + k * tread, y = top - rise * k;
      sink.face(finish, [p(r, i, y - rise), p(r, i + 1, y - rise), p(r, i + 1, y), p(r, i, y)], away);
      if (k < count - 1) sink.face(finish, [p(r, i, y - rise), p(r, i + 1, y - rise), p(r + tread, i + 1, y - rise), p(r + tread, i, y - rise)], [0, 1, 0]);
    }
  }
  const ring = Array.from({ length: n + 1 }, (_, i): Pt => { const [x, , z] = p(reach + 0.05, i, 0); return [x, z]; });
  step([...ring, ...Array.from({ length: n + 1 }, (_, i): Pt => { const [x, , z] = p(radius - 0.3, n - i, 0); return [x, z]; })], (x, z) =>
    Math.max(bottom, Math.min(top, top - ((Math.hypot(x - cx, z - cz) - radius) / tread) * rise - rise * 0.5)));
};

/** A stone wall along a line of points whose top can slope, with a cap. Points are [x, top, z]. */
export const parapet = (o: { path: readonly (readonly [x: number, y: number, z: number])[]; thick?: number; foot?: number; finish?: Finish; cap?: Finish }): Part => ({ sink, ground, low }) => {
  const { thick = 0.5, finish = "sandstone", cap = "limestone" } = o, h = thick / 2, lip = 0.05;
  for (let i = 1; i < o.path.length; i++) {
    const [x0, y0, z0] = o.path[i - 1], [x1, y1, z1] = o.path[i], long = Math.hypot(x1 - x0, z1 - z0), f = new Frame([x0, 0, z0], -(z1 - z0), x1 - x0);
    const foot = o.foot ?? Math.min(ground(x0, z0), ground(x1, z1)) - 0.4, a = -h * 0.9, b = long + h * 0.9;
    if (sink.far) {
      for (const [w, s] of [[-h, -1], [h, 1]] as const) sink.face(finish, [f.at(a, foot, w), f.at(b, foot, w), f.at(b, y1, w), f.at(a, y0, w)], [f.nx * s, 0, f.nz * s]);
      sink.face(cap, [f.at(a, y0, -h), f.at(b, y1, -h), f.at(b, y1, h), f.at(a, y0, h)], [0, 1, 0]);
    } else for (const [w, s] of [[-h, -1], [h, 1]] as const) {
      sink.face(finish, [f.at(a, foot, w), f.at(b, foot, w), f.at(b, y1 - 0.1, w), f.at(a, y0 - 0.1, w)], [f.nx * s, 0, f.nz * s]);
      sink.face(cap, [f.at(a, y0 - 0.1, w + lip * s), f.at(b, y1 - 0.1, w + lip * s), f.at(b, y1, w + lip * s), f.at(a, y0, w + lip * s)], [f.nx * s, 0, f.nz * s]);
    }
    if (!sink.far) for (const [u, y, s] of [[a, y0, -1], [b, y1, 1]] as const) {
      sink.face(finish, [f.at(u, foot, -h), f.at(u, foot, h), f.at(u, y - 0.1, h), f.at(u, y - 0.1, -h)], [f.right[0] * s, 0, f.right[2] * s]);
      sink.face(cap, [f.at(u, y - 0.1, -h - lip), f.at(u, y - 0.1, h + lip), f.at(u, y, h + lip), f.at(u, y, -h - lip)], [f.right[0] * s, 0, f.right[2] * s]);
    }
    if (!sink.far) sink.face(cap, [f.at(a, y0, -h - lip), f.at(b, y1, -h - lip), f.at(b, y1, h + lip), f.at(a, y0, h + lip)], [0, 1, 0]);
    low([[a, -h], [b, -h], [b, h], [a, h]].map(([u, w]): Pt => { const p = f.at(u, 0, w); return [p[0], p[2]]; }));
  }
};

/** Stone buttresses that step back as they rise. Each stage is [top, depth], from the ground up, with a sloped cap. */
export const buttresses = (o: { at: readonly Pt[]; faces: number | string; wide: number; stages: readonly (readonly [top: number, deep: number])[]; plinth?: number; finish?: Finish; cap?: Finish }): Part => ({ sink, ground, low }) => {
  const h = o.wide / 2, { finish = "sandstone", cap = "limestone" } = o;
  for (const [x, z] of o.at) {
    const f = facing(x, 0, z, bearingOf(o.faces)), foot = ground(x, z) - 0.5, deepest = o.stages[0][1];
    low([[-h, 0], [h, 0], [h, deepest], [-h, deepest]].map(([u, w]): Pt => { const p = f.at(u, 0, w); return [p[0], p[2]]; }));
    if (o.plinth !== undefined && !sink.far) block(sink, cap, f, [-h - 0.05, h + 0.05], [o.plinth, o.plinth + 0.16], [0, deepest + 0.05]);
    if (o.plinth !== undefined && !sink.far) block(sink, finish, f, [-h - 0.05, h + 0.05], [foot, o.plinth], [0, deepest + 0.05], { bottom: false });
    o.stages.forEach(([top, deep], i) => {
      const from = i ? o.stages[i - 1][0] : foot, next = o.stages[i + 1]?.[1] ?? 0, rise = Math.min(0.55, (deep - next) * 1.5);
      block(sink, finish, f, [-h, h], [from, top], [0, deep], { top: false, bottom: false });
      const lip = sink.far ? 0 : 0.03, a = -h - lip, b = h + lip, d = deep + lip;
      sink.face(cap, [f.at(a, top, d), f.at(b, top, d), f.at(b, top + rise, next), f.at(a, top + rise, next)]);
      if (!sink.far) for (const [u, k] of [[a, -1], [b, 1]] as const) sink.face(cap, [f.at(u, top, next), f.at(u, top, d), f.at(u, top + rise, next)], [f.right[0] * k, 0, f.right[2] * k]);
    });
  }
};

/** An upright steel drum with a rim and a dark mouth. */
export const drum = (o: { at: Pt; radius: number; foot: number; top: number; collar?: number; finish?: Finish }): Part => ({ sink }) => {
  const { radius: r, foot, top, finish = "steel" } = o, high = top - foot, at: Vec = [o.at[0], foot, o.at[1]];
  if (sink.far) { turnedShaft(sink, finish, at, [[0, r], [high, r]], 8, true); return; }
  const c = o.collar === undefined ? undefined : o.collar - foot;
  turnedShaft(sink, finish, at, [[0, c ? r * 1.08 : r], ...(c ? [[c, r * 1.08], [c + 0.02, r * 1.22], [c + 0.14, r * 1.22], [c + 0.16, r]] as const : []), [high - 0.12, r], [high - 0.1, r + 0.07], [high, r + 0.07], [high, r - 0.06], [high - 0.25, r - 0.06]], 24);
  turnedShaft(sink, "dark", [at[0], top - 0.26, at[2]], [[0, r - 0.06], [0.01, r - 0.06]], 24, true);
};

/** A stone frame with a low pointed arch, laid over a square-headed opening. `at` is the middle of the sill on the wall face. */
export const tudor = (o: { at: readonly Pt[]; faces: number | string; y: number; w: number; h: number; rise: number; wide: number; deep: number; finish?: Finish }): Part => ({ sink }) => {
  const { w, h, rise, wide, finish = "limestone" } = o, out = 0.08, a = w / 2, spring = h - rise;
  const inner = [[-a, 0], [-a, spring], [-a + w * 0.045, spring + rise * 0.36], [-a + w * 0.16, spring + rise * 0.62], [0, h]], outer = [[-a - wide, 0], [-a - wide, spring], [-a - wide + w * 0.03, spring + rise * 0.36 + wide * 0.35], [-a + w * 0.12 - wide * 0.4, spring + rise * 0.62 + wide * 0.85], [0, h + wide * 1.06]];
  const both = (line: number[][]) => [...line, ...line.slice(0, -1).reverse().map(([u, v]) => [-u, v])];
  const p = both(inner), q = both(outer);
  for (const [x, z] of o.at) {
    const f = facing(x, o.y, z, bearingOf(o.faces));
    for (let i = 1; i < p.length; i++) {
      const [a0, a1, b0, b1] = [p[i - 1], p[i], q[i - 1], q[i]], mx = (a0[0] + a1[0]) / 2, my = (a0[1] + a1[1]) / 2;
      sink.face(finish, [f.at(a0[0], a0[1], out), f.at(a1[0], a1[1], out), f.at(b1[0], b1[1], out), f.at(b0[0], b0[1], out)], f.out);
      if (sink.far) continue;
      const side = (c0: number[], c1: number[], w0: number, s: number) => {
        const nx = (c1[1] - c0[1]) * s, ny = -(c1[0] - c0[0]) * s, k = nx * mx + ny * (my - h * 0.4) > 0 === (s > 0) ? 1 : -1;
        sink.face(finish, [f.at(c0[0], c0[1], w0), f.at(c1[0], c1[1], w0), f.at(c1[0], c1[1], out), f.at(c0[0], c0[1], out)], [f.right[0] * nx * k * s, ny * k * s, f.right[2] * nx * k * s]);
      };
      side(b0, b1, 0, 1);
      side(a0, a1, -o.deep, -1);
    }
  }
};
