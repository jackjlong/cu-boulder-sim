import { BufferAttribute, BufferGeometry, CircleGeometry, CylinderGeometry, Matrix4, Quaternion, SphereGeometry, Vector3 } from "three";
import type { Builder, Flat } from "./build.ts";
import type { P3 } from "./collider.ts";
import type { Skin } from "./skins.ts";

// Stairs, rails, lamps and furniture. Sizes are in metres. Everything here is loose: the light grid lights it.

const up = new Vector3(0, 1, 0);
const a = new Vector3();
const c = new Vector3();
const turn = new Quaternion();
const one = new Vector3(1, 1, 1);

const pipes = new Map<string, BufferGeometry>();
function pipe(sides: number, open: boolean) {
  const key = sides + (open ? "o" : "c");
  let shape = pipes.get(key);
  if (!shape) pipes.set(key, (shape = new CylinderGeometry(1, 1, 1, sides, 1, open).toNonIndexed()));
  return shape;
}

/** Draws in the piece's own space: x to its right, z to its back, y up from the floor. */
export class Piece {
  readonly b: Builder;
  readonly place: Matrix4;
  constructor(b: Builder, x: number, y: number, z: number, yaw = 0) {
    this.b = b;
    this.place = new Matrix4().makeRotationY(yaw).setPosition(x, y, z);
  }
  private to(p: P3): P3 {
    a.set(...p).applyMatrix4(this.place);
    return [a.x, a.y, a.z];
  }
  box(skin: Skin, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, skip = "") {
    const put = (key: string, corners: P3[]) => !skip.includes(key) && this.b.face(skin, corners.map((p) => this.to(p)));
    put("w", [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]);
    put("e", [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]]);
    put("d", [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]);
    put("u", [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]]);
    put("n", [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]]);
    put("s", [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]);
    return this;
  }
  tube(skin: Skin, points: readonly P3[], radius: number, sides = 6) {
    tube(this.b, skin, points.map((p) => this.to(p)), radius, sides);
    return this;
  }
  /** An upright drum. */
  drum(skin: Skin, x: number, z: number, y0: number, y1: number, radius: number, sides = 18, wide = 1) {
    const m = new Matrix4().makeScale(radius * wide, y1 - y0, radius).setPosition(x, (y0 + y1) / 2, z).premultiply(this.place);
    this.b.add(skin, pipe(sides, false), m);
    return this;
  }
  /** A thin sheet through rows of points, seen from both sides. */
  sheet(skin: Skin, rows: readonly (readonly P3[])[], thick = 0.012) {
    const shape = sheet(rows, thick);
    this.b.add(skin, shape, this.place);
    return this;
  }
  /** Stops the walker. */
  block(x0: number, x1: number, z0: number, z1: number, high = 1.6) {
    const corners = [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]].map(([x, z]) => this.to([x, 0, z]));
    this.b.shapes.fence("block", corners, high);
    return this;
  }
}

function sheet(rows: readonly (readonly P3[])[], thick: number) {
  const position: number[] = [];
  const normal: number[] = [];
  const point = (p: P3) => new Vector3(...p);
  const smooth = rows.map((row, i) =>
    row.map((_, j) => {
      const du = point(row[Math.min(j + 1, row.length - 1)]).sub(point(row[Math.max(j - 1, 0)]));
      const dv = point(rows[Math.min(i + 1, rows.length - 1)][j]).sub(point(rows[Math.max(i - 1, 0)][j]));
      return du.cross(dv).normalize();
    }),
  );
  for (const side of [1, -1])
    for (let i = 1; i < rows.length; i++)
      for (let j = 1; j < rows[i].length; j++) {
        const quad = [[i - 1, j - 1], [i - 1, j], [i, j], [i, j - 1]];
        const order = side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
        for (const k of order) {
          const [r, s] = quad[k];
          const n = smooth[r][s];
          const p = point(rows[r][s]).addScaledVector(n, (side * thick) / 2);
          position.push(p.x, p.y, p.z);
          normal.push(n.x * side, n.y * side, n.z * side);
        }
      }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  shape.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
  return shape;
}

export function tube(b: Builder, skin: Skin, points: readonly P3[], radius: number, sides = 6) {
  for (let i = 1; i < points.length; i++) {
    a.set(...points[i - 1]);
    c.set(...points[i]).sub(a);
    const long = c.length();
    if (long < 1e-5) continue;
    turn.setFromUnitVectors(up, c.divideScalar(long));
    a.addScaledVector(c, long / 2);
    b.add(skin, pipe(sides, points.length > 2), new Matrix4().compose(a, turn, one.clone().set(radius, long + (points.length > 2 ? radius * 0.7 : 0), radius)));
  }
}

/** A straight beam with an upright cross-section. `lift` moves it up from its line. */
export function beam(b: Builder, skin: Skin, from: P3, to: P3, wide: number, high: number, lift = 0) {
  const dx = to[0] - from[0];
  const dz = to[2] - from[2];
  const flat = Math.hypot(dx, dz);
  if (flat < 1e-6) {
    b.box(skin, from[0] - wide / 2, from[0] + wide / 2, Math.min(from[1], to[1]), Math.max(from[1], to[1]), from[2] - high / 2, from[2] + high / 2);
    return;
  }
  const sx = (-dz / flat) * (wide / 2);
  const sz = (dx / flat) * (wide / 2);
  const p = (end: P3, side: number, top: number): P3 => [end[0] + sx * side, end[1] + lift + top * high, end[2] + sz * side];
  const f = [p(from, 1, 0), p(from, -1, 0), p(from, -1, 1), p(from, 1, 1)];
  const t = [p(to, 1, 0), p(to, -1, 0), p(to, -1, 1), p(to, 1, 1)];
  b.face(skin, [f[0], t[0], t[3], f[3]]);
  b.face(skin, [t[1], f[1], f[2], t[2]]);
  b.face(skin, [f[3], t[3], t[2], f[2]]);
  b.face(skin, [f[1], t[1], t[0], f[0]]);
  b.face(skin, [f[1], f[0], f[3], f[2]]);
  b.face(skin, [t[0], t[1], t[2], t[3]]);
}

/** One flight of steps. The walker goes up a smooth ramp over the step edges. */
export interface Flight {
  /** Middle of the lowest edge, on the lower floor. */
  foot: P3;
  /** The way up: one of the four directions. */
  way: "n" | "s" | "e" | "w";
  wide: number;
  steps: number;
  rise: number;
  run: number;
  tread: Skin;
  riser?: Skin;
  /** Light strip on each step edge. */
  nose?: Skin;
  /** Closed sides and underside. Leave out for steps that stand on something solid. */
  body?: Skin;
  /** Depth of the body under the step edges. */
  deep?: number;
  /** Open steps without risers. */
  slab?: number;
}
export const ways = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] } as const;

export function flight(b: Builder, { foot, way, wide, steps, rise, run, tread, riser = tread, nose, body, deep = 0.24, slab }: Flight): P3 {
  const [dx, dz] = ways[way];
  const h = wide / 2;
  // `s` runs up the stair, `t` to its left as you climb.
  const p = (s: number, t: number, y: number): P3 => [foot[0] + dx * s + dz * t, foot[1] + y, foot[2] + dz * s - dx * t];
  for (let i = 0; i < steps; i++) {
    const s = i * run;
    const y = i * rise;
    const top = y + rise;
    // The last step edge belongs to the floor above.
    const last = i === steps - 1;
    if (slab === undefined) b.face(riser, [p(s, h, y), p(s, -h, y), p(s, -h, top), p(s, h, top)]);
    if (last && slab === undefined) break;
    if (last) break;
    const flat = [p(s, h, top), p(s, -h, top), p(s + run, -h, top), p(s + run, h, top)];
    b.face(tread, flat);
    b.shapes.tread(flat);
    if (nose) b.face(nose, [p(s, h, top + 0.002), p(s, -h, top + 0.002), p(s + 0.035, -h, top + 0.002), p(s + 0.035, h, top + 0.002)]);
    if (slab !== undefined) {
      const e = s + run + 0.02;
      const under = top - slab;
      b.face(tread, [p(s, h, under), p(s, -h, under), p(s, -h, top), p(s, h, top)]);
      b.face(tread, [p(e, -h, under), p(e, h, under), p(e, h, top), p(e, -h, top)]);
      b.face(tread, [p(s, -h, under), p(s, h, under), p(e, h, under), p(e, -h, under)]);
      b.face(tread, [p(s, -h, under), p(e, -h, under), p(e, -h, top), p(s, -h, top)]);
      b.face(tread, [p(e, h, under), p(s, h, under), p(s, h, top), p(e, h, top)]);
    }
  }
  const length = (steps - 1) * run;
  const height = steps * rise;
  if (body) {
    const line = (s: number) => (s / run) * rise;
    for (const side of [1, -1]) {
      const edge = [p(0, side * h, 0), p(length, side * h, line(length) - deep), p(length, side * h, height), p(0, side * h, rise)] as P3[];
      b.face(body, side > 0 ? edge.reverse() : edge);
    }
    b.face(body, [p(0, -h, 0), p(0, h, 0), p(length, h, line(length) - deep), p(length, -h, line(length) - deep)]);
  }
  // The ramp starts a little before the first step and ends on the floor above, so the soles need those floors too.
  b.shapes.tread([p(-run, h, 0), p(-run, -h, 0), p(0, -h, 0), p(0, h, 0)]);
  b.shapes.face("floor", [p(-run * 0.9, h, 0), p(-run * 0.9, -h, 0), p(length, -h, height), p(length, h, height)]);
  return p(length, 0, height);
}

/** A railing along a line. The line runs along the floor or the step edges. */
export interface Rail {
  line: readonly P3[];
  high?: number;
  post: Skin;
  cap: Skin;
  /** Space between posts. */
  every?: number;
  /** Upright bars this far apart, or level cables. */
  bars?: number;
  cables?: number;
  /** A round handrail inside, lower than the top. */
  grip?: { skin: Skin; high: number; side: number };
  capSize?: readonly [wide: number, high: number];
  /** Where the bars stop above the line. */
  foot?: number;
}

export function rail(b: Builder, { line, high = 1.07, post, cap, every = 1.5, bars, cables, grip, capSize = [0.055, 0.045], foot = 0.09 }: Rail) {
  b.shapes.fence("block", line, 1.6);
  const lift = (p: P3, y: number): P3 => [p[0], p[1] + y, p[2]];
  for (let i = 1; i < line.length; i++) {
    const p = line[i - 1];
    const q = line[i];
    const flat = Math.hypot(q[0] - p[0], q[2] - p[2]);
    const at = (t: number): P3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
    beam(b, cap, p, q, capSize[0], capSize[1], high - capSize[1]);
    const posts = Math.max(1, Math.round(flat / every));
    for (let k = i === 1 ? 0 : 1; k <= posts; k++) {
      const [x, y, z] = at(k / posts);
      b.box(post, x - 0.022, x + 0.022, y - 0.02, y + high - capSize[1], z - 0.022, z + 0.022, { skip: "ud" });
    }
    if (bars) {
      beam(b, post, p, q, 0.035, 0.03, foot);
      const count = Math.max(1, Math.round(flat / bars));
      for (let k = 1; k < count; k++) {
        const [x, y, z] = at(k / count);
        b.box(post, x - 0.008, x + 0.008, y + foot, y + high - capSize[1], z - 0.008, z + 0.008, { skip: "ud" });
      }
    }
    if (cables) for (let y = foot; y < high - 0.08; y += cables) tube(b, post, [lift(p, y), lift(q, y)], 0.004, 3);
    if (grip) {
      const sx = (-(q[2] - p[2]) / (flat || 1)) * grip.side * 0.085;
      const sz = ((q[0] - p[0]) / (flat || 1)) * grip.side * 0.085;
      const g = (v: P3): P3 => [v[0] + sx, v[1] + grip.high, v[2] + sz];
      tube(b, grip.skin, [g(p), g(q)], 0.021, 8);
      for (let k = 0.5; k < posts; k++) {
        const v = at(k / posts);
        tube(b, post, [lift(v, grip.high - 0.05), g([v[0], v[1] - 0.02, v[2]])], 0.007, 4);
      }
    }
  }
}

/** A flat wall of glass in a frame, along x or z. `cuts` are the uprights, `bars` the level ones. It stops the walker. */
export function glazing(b: Builder, { frame, axis, at, from, to, low, high, cuts = [], bars = [], size = 0.05, deep = 0.1, stop = true, glass }: { frame: Skin; glass: Skin; axis: "x" | "z"; at: number; from: number; to: number; low: number; high: number; cuts?: readonly number[]; bars?: readonly number[]; size?: number; deep?: number; stop?: boolean }) {
  const box = (s0: number, s1: number, y0: number, y1: number) =>
    axis === "z" ? b.box(frame, s0, s1, y0, y1, at - deep / 2, at + deep / 2) : b.box(frame, at - deep / 2, at + deep / 2, y0, y1, s0, s1);
  const h = size / 2;
  box(from, from + size, low, high);
  box(to - size, to, low, high);
  box(from + size, to - size, low, low + size);
  box(from + size, to - size, high - size, high);
  for (const s of cuts) box(s - h, s + h, low + size, high - size);
  for (const y of bars) box(from + size, to - size, y - h, y + h);
  pane(b, glass, axis, at, from, to, low, high, stop);
}
export function pane(b: Builder, glass: Skin, axis: "x" | "z", at: number, from: number, to: number, low: number, high: number, stop = true) {
  const c: P3[] = axis === "z" ? [[from, low, at], [to, low, at], [to, high, at], [from, high, at]] : [[at, low, to], [at, low, from], [at, high, from], [at, high, to]];
  b.face(glass, c, "glass");
  if (stop) b.shapes.face("wall", c);
}

const disc = new CircleGeometry(1, 16).rotateX(Math.PI / 2).toNonIndexed();
/** A lamp set flush in a ceiling. */
export function strip(b: Builder, glow: Skin, x: number, y: number, z: number, long: number, way: "x" | "z", power = 1, wide = 0.09) {
  const u: P3 = way === "x" ? [long, 0, 0] : [0, 0, long];
  const v: P3 = way === "x" ? [0, 0, wide] : [-wide, 0, 0];
  b.lamp(glow, [x, y - 0.006, z], u, v, power * long);
}
export function downlight(b: Builder, glow: Skin, ring: Skin, x: number, y: number, z: number, power = 0.5, size = 0.075) {
  // Only the side that faces down is ever seen.
  b.add(ring, disc, new Matrix4().makeScale(size * 1.22, 1, size * 1.22).setPosition(x, y - 0.007, z));
  b.add(glow, disc, new Matrix4().makeScale(size, 1, size).setPosition(x, y - 0.012, z));
  b.lamp(glow, [x, y - 0.014, z], [size * 1.7, 0, 0], [0, 0, size * 1.7], power, [1, 0.93, 0.83], false);
}

// --- furniture. Seats face -z in their own space. ----------------------------------------------------------------

/** A curved shell seat: points of the side line from the front edge to the top, and half widths. */
function shell(piece: Piece, skin: Skin, line: readonly Flat[], halves: readonly number[], hollow = 0.02, thick = 0.014) {
  const across = [-1, -0.6, 0, 0.6, 1];
  piece.sheet(skin, line.map(([z, y], i) => across.map((s): P3 => {
    const lift = hollow * s * s;
    return [s * halves[i], y + (i < line.length / 2 ? lift : lift * 0.3), z - (i < line.length / 2 ? 0 : lift)];
  })), thick);
}

/** A moulded chair on four steel legs. */
export function chair(piece: Piece, seat: Skin, legs: Skin, solid = true) {
  shell(piece, seat, [[-0.23, 0.435], [-0.2, 0.452], [0.02, 0.44], [0.17, 0.455], [0.215, 0.53], [0.235, 0.66], [0.255, 0.81]], [0.2, 0.215, 0.225, 0.215, 0.215, 0.225, 0.205], 0.018);
  for (const s of [-1, 1]) {
    piece.tube(legs, [[s * 0.23, 0, -0.24], [s * 0.18, 0.44, -0.16]], 0.009, 5);
    piece.tube(legs, [[s * 0.23, 0, 0.27], [s * 0.18, 0.44, 0.14]], 0.009, 5);
  }
  piece.tube(legs, [[-0.18, 0.43, -0.15], [0.18, 0.43, -0.15]], 0.008, 4);
  if (solid) piece.block(-0.23, 0.23, -0.24, 0.27);
}

/** A counter stool with a low back and a steel sled. */
export function stool(piece: Piece, seat: Skin, edge: Skin, legs: Skin, high = 0.66) {
  shell(piece, edge, [[-0.2, high - 0.012], [0.05, high - 0.02], [0.17, high + 0.005], [0.225, high + 0.085]], [0.2, 0.21, 0.21, 0.19], 0.012, 0.018);
  shell(piece, seat, [[-0.195, high + 0.012], [0.05, high + 0.004], [0.165, high + 0.028], [0.212, high + 0.095]], [0.185, 0.195, 0.195, 0.175], 0.012, 0.026);
  for (const s of [-1, 1]) piece.tube(legs, [[s * 0.15, high - 0.02, -0.12], [s * 0.215, 0.012, -0.22], [s * 0.215, 0.012, 0.22], [s * 0.15, high - 0.02, 0.12]], 0.008, 5);
  piece.tube(legs, [[-0.19, 0.22, -0.193], [0.19, 0.22, -0.193]], 0.008, 5);
}

/** A wide shell on a swivel base, as in the Caruso lounge. */
export function lounger(piece: Piece, hide: Skin, legs: Skin) {
  shell(piece, hide, [[-0.36, 0.41], [-0.3, 0.42], [-0.05, 0.37], [0.13, 0.37], [0.25, 0.47], [0.33, 0.66], [0.4, 0.88]], [0.27, 0.32, 0.36, 0.36, 0.36, 0.34, 0.28], 0.075, 0.03);
  piece.drum(legs, 0, 0.02, 0.06, 0.36, 0.027, 10);
  for (let i = 0; i < 4; i++) {
    const t = Math.PI / 4 + (i * Math.PI) / 2;
    piece.tube(legs, [[0, 0.075, 0.02], [Math.cos(t) * 0.36, 0.018, 0.02 + Math.sin(t) * 0.36]], 0.014, 5);
  }
  piece.block(-0.32, 0.32, -0.34, 0.38);
}

/** A round cafe or side table on one foot. */
export function roundTable(piece: Piece, top: Skin, legs: Skin, radius: number, high: number, edge = top) {
  piece.drum(edge, 0, 0, high - 0.025, high - 0.004, radius, 28);
  piece.drum(top, 0, 0, high - 0.004, high, radius * 0.995, 28);
  piece.drum(legs, 0, 0, 0.014, high - 0.025, 0.025 + radius * 0.03, 10);
  piece.drum(legs, 0, 0, 0, 0.014, radius * 0.62, 24);
  if (high > 0.3) piece.block(-radius * 0.8, radius * 0.8, -radius * 0.8, radius * 0.8);
}

/** A square table on one post with a flat foot. */
export function postTable(piece: Piece, top: Skin, edge: Skin, legs: Skin, wide = 0.76, deep = wide, high = 0.74) {
  const [w, d] = [wide / 2, deep / 2];
  piece.box(edge, -w, w, high - 0.032, high - 0.002, -d, d);
  piece.box(top, -w + 0.004, w - 0.004, high - 0.002, high, -d + 0.004, d - 0.004, "d");
  piece.drum(legs, 0, 0, 0.02, high - 0.03, 0.045, 14);
  piece.box(legs, -0.27, 0.27, 0, 0.02, -0.27, 0.27, "d");
  piece.block(-w, w, -d, d);
}

/** A plain table on four legs, or on two slab ends when `slab` is set. */
export function table(piece: Piece, top: Skin, legs: Skin, wide: number, deep: number, high: number, { slab = 0, edge = top }: { slab?: number; edge?: Skin } = {}) {
  const [w, d] = [wide / 2, deep / 2];
  const thick = slab || 0.03;
  piece.box(edge, -w, w, high - thick, high - 0.002, -d, d);
  piece.box(top, -w, w, high - 0.002, high, -d, d, "dwens");
  if (slab) for (const s of [-1, 1]) piece.box(legs, s < 0 ? -w : w - slab, s < 0 ? -w + slab : w, 0, high - slab, -d, d, "ud");
  else
    for (const s of [-1, 1])
      for (const t of [-1, 1]) piece.tube(legs, [[s * (w - 0.06), 0, t * (d - 0.06)], [s * (w - 0.06), high - 0.03, t * (d - 0.06)]], 0.017, 7);
  piece.block(-w, w, -d, d);
}

/** A straight sofa on a steel sled. */
export function sofa(piece: Piece, cloth: Skin, legs: Skin, wide = 1.5) {
  const w = wide / 2;
  piece.box(cloth, -w, w, 0.2, 0.33, -0.36, 0.34);
  piece.box(cloth, -w + 0.09, w, 0.335, 0.45, -0.36, 0.2);
  piece.box(cloth, -w, w, 0.33, 0.74, 0.2, 0.34, "d");
  piece.box(cloth, -w, -w + 0.09, 0.33, 0.6, -0.36, 0.2, "d");
  for (const s of [-1, 1]) piece.tube(legs, [[s * (w - 0.1), 0.2, -0.3], [s * (w - 0.1), 0.01, -0.3], [s * (w - 0.1), 0.01, 0.3], [s * (w - 0.1), 0.2, 0.3]], 0.012, 5);
  piece.block(-w, w, -0.36, 0.34);
}

const ball = new SphereGeometry(1, 12, 8);
/** A pot plant with arching leaves. `turnBy` keeps two plants from looking alike. */
export function plant(piece: Piece, leaf: Skin, pot: Skin, soil: Skin, high: number, potHigh: number, potWide: number, turnBy = 0) {
  piece.drum(pot, 0, 0, 0, potHigh, potWide / 2, 20);
  piece.drum(soil, 0, 0, potHigh - 0.02, potHigh + 0.002, potWide * 0.44, 16);
  const count = Math.round(14 + high * 14);
  for (let i = 0; i < count; i++) {
    const t = i * 2.39996 + turnBy;
    const r = ((i * 0.618) % 1) * 0.6 + 0.4;
    const tall = (high - potHigh) * (0.55 + 0.45 * (1 - r) + 0.12 * Math.sin(i * 7.1));
    const out = (high - potHigh) * 0.62 * r;
    const w = 0.02 + 0.026 * high;
    const [cx, sz] = [Math.cos(t), Math.sin(t)];
    const rows = [0, 0.35, 0.7, 0.9, 1].map((k): P3[] => {
      const x = out * k * k + 0.02;
      const y = potHigh + tall * (1.25 * k - 0.38 * k * k * k * (r + 0.25));
      const half = w * Math.sin(Math.PI * Math.min(0.97, 0.12 + k * 0.86));
      return [-1, 1].map((s): P3 => [x * cx - s * half * sz, y, x * sz + s * half * cx]);
    });
    piece.sheet(leaf, rows, 0.003);
  }
}
export { ball };
