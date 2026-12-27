import { BufferGeometry, Float32BufferAttribute, Group, Mesh, ShapeUtils, Vector2, type Material } from "three";

// Building parts for Leeds: walls with real openings, moulded stone, tile roofs and rails.
// Every part goes into one list of triangles for each material, so the whole building is a few draws.

export type P2 = [number, number];
export type P3 = [number, number, number];

const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a: P3): P3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const lerp = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const move = (a: P3, d: P3, s: number): P3 => [a[0] + d[0] * s, a[1] + d[1] * s, a[2] + d[2] * s];

/** A flat wall. `a` runs along it, `y` is world height and `d` stands out from it. */
export interface Face {
  at: (a: number, y: number, d: number) => P3;
  out: P3;
}
export const facing = {
  S: (z: number): Face => ({ at: (a, y, d) => [a, y, z + d], out: [0, 0, 1] }),
  N: (z: number): Face => ({ at: (a, y, d) => [a, y, z - d], out: [0, 0, -1] }),
  E: (x: number): Face => ({ at: (a, y, d) => [x + d, y, a], out: [1, 0, 0] }),
  W: (x: number): Face => ({ at: (a, y, d) => [x - d, y, a], out: [-1, 0, 0] }),
};
/** A wall at any angle. `turn` is 0 for south and grows toward east. `a` is counted from the point given. */
export const turned = (x: number, z: number, turn: number): Face => {
  const s = Math.sin(turn);
  const c = Math.cos(turn);
  return { at: (a, y, d) => [x + c * a + s * d, y, z - s * a + c * d], out: [s, 0, c] };
};

export interface Opening {
  /** Middle, clear width, sill and head. */
  a: number;
  w: number;
  y0: number;
  y1: number;
  /** A round head rises by half the width above `y1`. */
  round?: boolean;
  /** How far the glass stands back. */
  set?: number;
  cols?: number;
  /** Heights of the level bars, or how many equal rows. */
  rows?: number | number[];
  /** Solid dark metal between these heights. */
  panels?: P2[];
  /** Draw the panels as deep boxes of this finish, with a cornice and a stepped recess, between jointed jambs. */
  boxed?: string;
  trim?: Trim | null;
  /** What the sides of the opening are made of, if not the trim or the wall. */
  lining?: string;
  /** Bars of a round head: a half circle on a level bar at the spring, with three spokes. */
  fan?: boolean;
  /** Leave the hole open, with nothing in it. */
  clear?: boolean;
  bars?: string;
  /** Width of the outer sash. */
  sash?: number;
}
export interface Trim {
  mat: string;
  /** Width beside the opening. */
  side: number;
  /** Height above it, with a crown when `crown` is set. */
  head: number;
  crown?: boolean;
  /** How far it stands out. */
  proud: number;
  /** Projecting sill, or a plain fourth side when left out. */
  sill?: number;
  foot?: number;
}

type Batch = { position: number[]; normal: number[] };

export class Kit {
  private batches = new Map<string, Batch>();
  /** False for the light copy that stands in from far away. */
  readonly fine: boolean;
  constructor(fine = true) {
    this.fine = fine;
  }

  private batch(mat: string) {
    let batch = this.batches.get(mat);
    if (!batch) this.batches.set(mat, (batch = { position: [], normal: [] }));
    return batch;
  }
  /** One triangle, turned to face `out`. */
  tri(mat: string, a: P3, b: P3, c: P3, out?: P3) {
    const n = cross(sub(b, a), sub(c, a));
    const size = Math.hypot(...n);
    if (size < 1e-9) return;
    const flip = out && dot(n, out) < 0;
    const s = (flip ? -1 : 1) / size;
    const { position, normal } = this.batch(mat);
    if (flip) position.push(...a, ...c, ...b);
    else position.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) normal.push(n[0] * s, n[1] * s, n[2] * s);
  }
  /** One triangle with a normal of its own, for leaves and grass. */
  blade(mat: string, a: P3, b: P3, c: P3, normal: P3) {
    const n = unit(normal);
    const batch = this.batch(mat);
    if (dot(cross(sub(b, a), sub(c, a)), n) < 0) batch.position.push(...a, ...c, ...b);
    else batch.position.push(...a, ...b, ...c);
    batch.normal.push(...n, ...n, ...n);
  }
  /** Four corners in order round the edge. */
  quad(mat: string, a: P3, b: P3, c: P3, d: P3, out?: P3) {
    this.tri(mat, a, b, c, out);
    this.tri(mat, a, c, d, out);
  }
  /** A quad with its own normals, for round things. */
  soft(mat: string, corners: [P3, P3, P3, P3], normals: [P3, P3, P3, P3]) {
    const { position, normal } = this.batch(mat);
    const n = cross(sub(corners[1], corners[0]), sub(corners[2], corners[0]));
    const m = dot(n, n) > 1e-14 ? n : cross(sub(corners[2], corners[0]), sub(corners[3], corners[0]));
    const order = dot(m, normals[0]) + dot(m, normals[2]) >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    for (const i of order) {
      position.push(...corners[i]);
      normal.push(...normals[i]);
    }
  }
  /** A flat polygon in space, convex. */
  fan(mat: string, points: P3[], out?: P3) {
    for (let i = 2; i < points.length; i++) this.tri(mat, points[0], points[i - 1], points[i], out);
  }
  /** Any outline on a wall face, with holes. */
  sheet(mat: string, face: Face, outline: P2[], holes: P2[][] = [], d = 0) {
    const ring = (points: P2[], solid: boolean) => {
      const list = points.map(([x, y]) => new Vector2(x, y));
      return ShapeUtils.isClockWise(list) === solid ? list.reverse() : list;
    };
    const shape = ring(outline, true);
    const cuts = holes.map((hole) => ring(hole, false));
    const all = [...shape, ...cuts.flat()].map(({ x, y }) => face.at(x, y, d));
    for (const [a, b, c] of ShapeUtils.triangulateShape(shape, cuts)) this.tri(mat, all[a], all[b], all[c], face.out);
  }
  /** Flat ground or roof from an outline of x and z. */
  floor(mat: string, outline: P2[], y: number | ((x: number, z: number) => number), holes: P2[][] = [], down = false) {
    const high = typeof y === "number" ? () => y : y;
    const list = (points: P2[]) => points.map(([x, z]) => new Vector2(x, z));
    const shape = list(outline);
    const cuts = holes.map(list);
    if (ShapeUtils.isClockWise(shape)) shape.reverse();
    for (const cut of cuts) if (!ShapeUtils.isClockWise(cut)) cut.reverse();
    const all = [...shape, ...cuts.flat()].map(({ x, y: z }): P3 => [x, high(x, z), z]);
    for (const [a, b, c] of ShapeUtils.triangulateShape(shape, cuts)) this.tri(mat, all[a], all[b], all[c], [0, down ? -1 : 1, 0]);
  }

  /** A box lined up with the world. `skip` leaves out hidden sides, such as "d" for the underside. */
  box(mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, skip = "") {
    this.block(mat, facing.S(0), x0, x1, y0, y1, z0, z1, skip);
  }
  /** A box on a wall. The side against the wall is left out when it starts there. */
  block(mat: string, face: Face, a0: number, a1: number, y0: number, y1: number, d0: number, d1: number, skip = d0 <= 0 ? "b" : "") {
    const p = (a: number, y: number, d: number) => face.at(a, y, d);
    const along = unit(sub(p(1, 0, 0), p(0, 0, 0)));
    const back: P3 = [-along[0], -along[1], -along[2]];
    const has = (side: string) => !skip.includes(side);
    if (a1 < a0) [a0, a1] = [a1, a0];
    if (y1 < y0) [y0, y1] = [y1, y0];
    if (d1 < d0) [d0, d1] = [d1, d0];
    if (has("f")) this.quad(mat, p(a0, y0, d1), p(a1, y0, d1), p(a1, y1, d1), p(a0, y1, d1), face.out);
    if (has("b")) this.quad(mat, p(a0, y0, d0), p(a1, y0, d0), p(a1, y1, d0), p(a0, y1, d0), [-face.out[0], 0, -face.out[2]]);
    if (has("l")) this.quad(mat, p(a0, y0, d0), p(a0, y0, d1), p(a0, y1, d1), p(a0, y1, d0), back);
    if (has("r")) this.quad(mat, p(a1, y0, d0), p(a1, y0, d1), p(a1, y1, d1), p(a1, y1, d0), along);
    if (has("u")) this.quad(mat, p(a0, y1, d0), p(a1, y1, d0), p(a1, y1, d1), p(a0, y1, d1), [0, 1, 0]);
    if (has("d")) this.quad(mat, p(a0, y0, d0), p(a1, y0, d0), p(a1, y0, d1), p(a0, y0, d1), [0, -1, 0]);
  }
  /** Any outline on a wall face, pushed out from depth `d0` to `d1`. */
  slab(mat: string, face: Face, outline: P2[], d0: number, d1: number, holes: P2[][] = [], back = false) {
    this.sheet(mat, face, outline, holes, d1);
    const inside = (ring: P2[], hole: boolean) => {
      const turn = ShapeUtils.area(ring.map(([x, y]) => new Vector2(x, y))) > 0 !== hole ? 1 : -1;
      ring.forEach((p, i) => {
        const q = ring[(i + 1) % ring.length];
        const n = unit(sub(face.at((q[1] - p[1]) * turn, (p[0] - q[0]) * turn, 0), face.at(0, 0, 0)));
        this.quad(mat, face.at(p[0], p[1], d0), face.at(q[0], q[1], d0), face.at(q[0], q[1], d1), face.at(p[0], p[1], d1), n);
      });
    };
    inside(outline, false);
    for (const hole of holes) inside(hole, true);
    if (back) {
      const behind: Face = { at: face.at, out: [-face.out[0], -face.out[1], -face.out[2]] };
      this.sheet(mat, behind, outline, holes, d0);
    }
  }

  /** A square bar between two points. */
  bar(mat: string, a: P3, b: P3, w: number, h = w, ends = true) {
    const along = unit(sub(b, a));
    let side = cross(along, [0, 1, 0]);
    side = Math.hypot(...side) < 1e-6 ? [1, 0, 0] : unit(side);
    const up = cross(side, along);
    const at = (p: P3, s: number, u: number) => move(move(p, side, (s * w) / 2), up, (u * h) / 2);
    const ring: P2[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const out: P3[] = [[-up[0], -up[1], -up[2]], side, up, [-side[0], -side[1], -side[2]]];
    ring.forEach(([s, u], i) => {
      const [t, v] = ring[(i + 1) % 4];
      this.quad(mat, at(a, s, u), at(a, t, v), at(b, t, v), at(b, s, u), out[i]);
    });
    if (!ends) return;
    this.quad(mat, at(a, -1, -1), at(a, 1, -1), at(a, 1, 1), at(a, -1, 1), [-along[0], -along[1], -along[2]]);
    this.quad(mat, at(b, -1, -1), at(b, 1, -1), at(b, 1, 1), at(b, -1, 1), along);
  }
  /** A round rod through a list of points. */
  rod(mat: string, path: P3[], r: number, sides = 6, ends = false) {
    const rings = path.map((p, i) => {
      const along = unit(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]));
      let side = cross(along, [0, 1, 0]);
      side = Math.hypot(...side) < 1e-4 ? [1, 0, 0] : unit(side);
      const up = cross(side, along);
      return Array.from({ length: sides + 1 }, (_, k) => {
        const t = (k / sides) * Math.PI * 2;
        const n = unit(move([side[0] * Math.cos(t), side[1] * Math.cos(t), side[2] * Math.cos(t)], up, Math.sin(t)));
        return { p: move(p, n, r), n };
      });
    });
    for (let i = 1; i < rings.length; i++)
      for (let k = 0; k < sides; k++) {
        const [a, b, c, d] = [rings[i - 1][k], rings[i - 1][k + 1], rings[i][k + 1], rings[i][k]];
        this.soft(mat, [a.p, b.p, c.p, d.p], [a.n, b.n, c.n, d.n]);
      }
    if (!ends) return;
    for (const [ring, p, q] of [
      [rings[0], path[0], path[1]],
      [rings.at(-1)!, path.at(-1)!, path.at(-2)!],
    ] as const)
      this.fan(mat, ring.slice(0, sides).map((v) => v.p), sub(p, q));
  }
  /** A turned shape about an upright axis from a list of radius and height. Smooth across, sharp along. */
  turn(mat: string, x: number, z: number, profile: P2[], sides = 24, from = 0, sweep = Math.PI * 2, smooth = false) {
    const ring = (r: number, y: number, t: number): P3 => [x + Math.sin(t) * r, y, z + Math.cos(t) * r];
    // Outward is to the right of the direction the profile is listed in, when it is listed from the foot up.
    const slopes = profile.slice(1).map(([r, y], i) => {
      const [r0, y0] = profile[i];
      const l = Math.hypot(r - r0, y - y0) || 1;
      return [(y - y0) / l, (r0 - r) / l] as P2;
    });
    for (let i = 1; i < profile.length; i++) {
      const [r0, y0] = profile[i - 1];
      const [r1, y1] = profile[i];
      const own = slopes[i - 1];
      const mean = (s?: P2): P2 => (smooth && s ? [(own[0] + s[0]) / 2, (own[1] + s[1]) / 2] : own);
      const low = mean(slopes[i - 2]);
      const high = mean(slopes[i]);
      for (let k = 0; k < sides; k++) {
        const t0 = from + (sweep * k) / sides;
        const t1 = from + (sweep * (k + 1)) / sides;
        const n = (s: P2, t: number): P3 => unit([Math.sin(t) * s[0], s[1], Math.cos(t) * s[0]]);
        this.soft(mat, [ring(r0, y0, t0), ring(r0, y0, t1), ring(r1, y1, t1), ring(r1, y1, t0)], [n(low, t0), n(low, t1), n(high, t1), n(high, t0)]);
      }
    }
  }

  /**
   * Run a moulding along a line on the ground. The line goes clockwise seen from above, so walls stand to its right
   * and the moulding to its left. `profile` lists how far out and how high, from the lowest edge up.
   */
  run(mat: string, line: P2[], profile: P2[], { closed = false, ends = !closed, y = 0 }: { closed?: boolean; ends?: boolean; y?: number } = {}) {
    const n = line.length;
    const legs = line.map((p, i) => {
      const q = line[(i + 1) % n];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l] as P2;
    });
    const mitre = line.map((_, i): P2 => {
      const a = closed || i > 0 ? legs[(i - 1 + n) % n] : legs[i];
      const b = closed || i < n - 1 ? legs[i] : legs[i - 1];
      const k = 1 + a[0] * b[0] + a[1] * b[1];
      return k < 0.05 ? b : [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
    });
    const at = (i: number, [d, h]: P2): P3 => [line[i][0] + mitre[i][0] * d, y + h, line[i][1] + mitre[i][1] * d];
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n;
      for (let k = 1; k < profile.length; k++) {
        const [p, q] = [profile[k - 1], profile[k]];
        // Outward is to the right of the profile, as in `turn`.
        const o: P3 = [legs[i][0] * (q[1] - p[1]), p[0] - q[0], legs[i][1] * (q[1] - p[1])];
        this.quad(mat, at(i, p), at(j, p), at(j, q), at(i, q), o);
      }
    }
    if (!ends) return;
    for (const [i, s] of [
      [0, -1],
      [n - 1, 1],
    ]) {
      const leg = legs[Math.min(i, n - 2)];
      const along: P3 = [-leg[1] * s, 0, leg[0] * s];
      const flat = profile.map(([d, h]) => new Vector2(d, h));
      if (!ShapeUtils.isClockWise(flat)) for (const [a, b, c] of ShapeUtils.triangulateShape(flat, [])) this.tri(mat, at(i, profile[a]), at(i, profile[b]), at(i, profile[c]), along);
      else {
        const back = [...profile].reverse();
        for (const [a, b, c] of ShapeUtils.triangulateShape(back.map(([d, h]) => new Vector2(d, h)), [])) this.tri(mat, at(i, back[a]), at(i, back[b]), at(i, back[c]), along);
      }
    }
  }
  /** Run a moulding round an opening on a wall. `path` goes counterclockwise seen from outside when `a` runs right. */
  frame(mat: string, face: Face, path: P2[], profile: P2[], closed = false) {
    const n = path.length;
    const area = ShapeUtils.area(path.map(([x, y]) => new Vector2(x, y)));
    const turn = area < 0 ? -1 : 1;
    const legs = path.map((p, i) => {
      const q = path[(i + 1) % n];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return [((q[1] - p[1]) / l) * turn, (-(q[0] - p[0]) / l) * turn] as P2;
    });
    const mitre = path.map((_, i): P2 => {
      const a = closed || i > 0 ? legs[(i - 1 + n) % n] : legs[i];
      const b = closed || i < n - 1 ? legs[i] : legs[i - 1];
      const k = Math.max(0.2, 1 + a[0] * b[0] + a[1] * b[1]);
      return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
    });
    const origin = face.at(0, 0, 0);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n;
      for (let k = 1; k < profile.length; k++) {
        const [t0, d0] = profile[k - 1];
        const [t1, d1] = profile[k];
        const at = (v: number, t: number, d: number) => face.at(path[v][0] + mitre[v][0] * t, path[v][1] + mitre[v][1] * t, d);
        // The profile is listed from the opening outward, so it faces out where depth holds and back where it rises.
        const o = sub(face.at(legs[i][0] * (d0 - d1), legs[i][1] * (d0 - d1), t1 - t0), origin);
        this.quad(mat, at(i, t0, d0), at(j, t0, d0), at(j, t1, d1), at(i, t1, d1), o);
      }
    }
  }

  /** A wall with windows and doors. */
  wall(mat: string, face: Face, outline: P2[], openings: Opening[] = []) {
    const holes = openings.map((o) => (this.fine || o.clear ? ringOf(o) : []));
    this.sheet(mat, face, outline, holes.filter((h) => h.length));
    for (const o of openings) this.window(mat, face, o);
  }
  /** Sides, glass, bars and surround of one opening. */
  window(wall: string, face: Face, o: Opening) {
    const { a, w, y0, y1, set = 0.2, cols = 2, rows = 1, panels = [], boxed, trim, clear, bars = "frame", sash = 0.055 } = o;
    const [a0, a1] = [a - w / 2, a + w / 2];
    if (!this.fine) {
      if (clear) return;
      const pane: P2[] = o.round ? ringOf(o, 6) : [[a0, y0], [a1, y0], [a1, y1], [a0, y1]];
      this.sheet("glass", face, pane, [], 0.05);
      for (const [p0, p1] of panels) this.sheet(boxed ?? bars, face, [[a0, p0], [a1, p0], [a1, p1], [a0, p1]], [], 0.07);
      if (trim && !o.round)
        this.sheet(trim.mat, face, [[a0 - trim.side, y0 - (trim.foot ?? trim.side)], [a1 + trim.side, y0 - (trim.foot ?? trim.side)], [a1 + trim.side, y1 + trim.head], [a0 - trim.side, y1 + trim.head]], [], 0.03);
      return;
    }
    const ring = ringOf(o);
    const lining = o.lining ?? trim?.mat ?? wall;
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length];
      const n = sub(face.at(p[1] - q[1], q[0] - p[0], 0), face.at(0, 0, 0));
      this.quad(lining, face.at(p[0], p[1], 0), face.at(q[0], q[1], 0), face.at(q[0], q[1], -set), face.at(p[0], p[1], -set), n);
    });
    if (trim) this.surround(face, o, trim);
    if (clear) return;
    this.sheet("glass", face, ring, [], -set + 0.02);
    // Sash and bars.
    const front = -set + 0.075;
    this.frame(bars, face, ring, [[-sash, 0.02 - set], [-sash, front], [0, front]], true);
    const line = (y: number, thick: number) => this.block(bars, face, a0, a1, y - thick / 2, y + thick / 2, -set, front - 0.015, "blr");
    const levels = Array.isArray(rows) ? rows : Array.from({ length: rows - 1 }, (_, i) => y0 + ((i + 1) * (y1 - y0)) / rows);
    for (const y of levels) line(y, 0.04);
    const top = o.round ? y1 + w / 2 - 0.02 : y1;
    for (let i = 1; i < cols; i++) {
      const at = a0 + (i * w) / cols;
      const roof = o.fan ? y1 : o.round ? y1 + Math.sqrt(Math.max(0, (w / 2) ** 2 - (at - a) ** 2)) : top;
      this.block(bars, face, at - 0.02, at + 0.02, y0, roof, -set, front - 0.015, "bud");
    }
    if (o.fan) {
      const [inner, face0] = [w / 4, front - 0.015];
      const at = (t: number, r: number): P2 => [a + Math.cos(t) * r, y1 + Math.sin(t) * r];
      this.frame(bars, face, Array.from({ length: 13 }, (_, i) => at((Math.PI * i) / 12, inner)), [[-0.02, -set], [-0.02, face0], [0.02, face0], [0.02, -set]]);
      for (const t of [Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) this.seam(bars, face, at(t, inner), at(t, w / 2 - 0.02), face0, 0.04);
    }
    for (const [p0, p1] of panels) {
      if (boxed) {
        this.spandrel(boxed, face, o, p0, p1);
        for (const y of [p0, p1]) line(y, 0.07);
        continue;
      }
      this.sheet(bars, face, [[a0, p0], [a1, p0], [a1, p1], [a0, p1]], [], front - 0.03);
      for (const y of [p0, p1]) line(y, 0.07);
      // Raised mouldings: one frame inside another.
      const plate = front - 0.03;
      for (const inset of [0.12, 0.24]) this.frame(bars, face, [[a0 + inset, p0 + inset], [a1 - inset, p0 + inset], [a1 - inset, p1 - inset], [a0 + inset, p1 - inset]], [[0, plate], [0, plate + 0.025], [0.035, plate + 0.025], [0.035, plate]], true);
    }
  }
  /** A metal box between two windows, one above the other. It fills the opening nearly to the wall face. */
  private spandrel(mat: string, face: Face, { a, w, set = 0.2, trim }: Opening, p0: number, p1: number) {
    const [a0, a1] = [a - w / 2, a + w / 2];
    const plate = -0.05;
    const [l, r, foot, head] = [a0 + 0.12, a1 - 0.12, p0 + 0.13, p1 - 0.4];
    // The plate and its underside, then a recess that steps back twice.
    this.sheet(mat, face, [[a0, p0], [a1, p0], [a1, p1], [a0, p1]], [[[l, foot], [r, foot], [r, head], [l, head]]], plate);
    this.quad(mat, face.at(a0, p0, -set), face.at(a1, p0, -set), face.at(a1, p0, plate), face.at(a0, p0, plate), [0, -1, 0]);
    const [step, deep] = [0.1, 0.035];
    const [i0, i1, j0, j1] = [l + step * 2, r - step * 2, foot + step * 2, head - step * 2];
    const [mid, back] = [plate - deep, plate - deep * 2];
    this.sheet(mat, face, [[i0, j0], [i1, j0], [i1, j1], [i0, j1]], [], back);
    this.frame(mat, face, [[i0, j0], [i1, j0], [i1, j1], [i0, j1]], [[0, back], [step, back], [step, mid], [step * 2, mid], [step * 2, plate]], true);
    // Three courses of cornice under the upper window, each further out.
    for (const [y0, y1, d] of [[0.27, 0.19, -0.03], [0.19, 0.07, 0], [0.07, 0, 0.04]]) this.block(mat, face, a0, a1, p1 - y0, p1 - y1, -set, d, "blr");
    if (!trim) return;
    // The stone jambs are jointed level with the head and the foot of the box.
    const { side, proud } = trim;
    for (const y of [p0, p1])
      for (const s of [-1, 1]) {
        const at = (t: number) => a + s * (w / 2 + t);
        const edge = at(-0.003);
        this.quad("joint", face.at(edge, y - 0.006, -set), face.at(edge, y - 0.006, proud * 0.55), face.at(edge, y + 0.006, proud * 0.55), face.at(edge, y + 0.006, -set), sub(face.at(-s, 0, 0), face.at(0, 0, 0)));
        this.seam("joint", face, [at(0), y], [at(side * 0.22), y], proud * 0.55 + 0.004);
        this.seam("joint", face, [at(side * 0.26), y], [at(side), y], proud + 0.004);
      }
  }
  private surround(face: Face, o: Opening, { mat, side, head, crown, proud, sill, foot }: Trim) {
    const [a0, a1] = [o.a - o.w / 2, o.a + o.w / 2];
    // From the opening out: a small step, a flat band and a raised outer edge.
    const shape = (wide: number): P2[] => [[0, -0.05], [0, proud * 0.55], [wide * 0.22, proud * 0.55], [wide * 0.26, proud], [wide, proud], [wide, 0]];
    if (o.round) {
      const arc = ringOf(o, 24);
      // Drop the sill edge: the ring starts at the foot of the right side after the first two points.
      const path = [...arc.slice(1), arc[0]];
      this.frame(mat, face, path, shape(side));
      return;
    }
    if (sill === undefined) this.frame(mat, face, [[a0, o.y0], [a1, o.y0], [a1, o.y1], [a0, o.y1]], shape(side), true);
    else {
      const jamb = shape(side);
      this.frame(mat, face, [[a1, o.y0], [a1, o.y1], [a0, o.y1], [a0, o.y0]], jamb);
      const drop = foot ?? 0.14;
      const nose = proud + 0.05;
      const [l, r] = [a0 - side - 0.03, a1 + side + 0.03];
      // The top of the sill falls away from the glass.
      this.slope(mat, face, l, r, o.y0 - drop, o.y0 - 0.03, o.y0, 0, nose, sill);
    }
    if (head > side + 0.01) {
      const base = o.y1 + side;
      const [l, r] = [a0 - side, a1 + side];
      const top = o.y1 + head;
      const mid = crown ? top - 0.12 : top;
      this.block(mat, face, l, r, base, mid, 0, proud, "bd");
      if (crown) {
        // A small bed and the square cap over it.
        const steps: [number, number, number][] = [[mid, mid + 0.04, 0.02], [mid + 0.04, top, 0.055]];
        for (const [y0, y1, d] of steps) this.block(mat, face, l - d, r + d, y0, y1, 0, proud + d, "b");
      }
    }
  }
  /** A thin flat line on a wall face, such as the joint between two stones. */
  seam(mat: string, face: Face, [a0, y0]: P2, [a1, y1]: P2, d: number, wide = 0.012) {
    const l = Math.hypot(a1 - a0, y1 - y0) || 1;
    const [s, t] = [((y0 - y1) / l) * (wide / 2), ((a1 - a0) / l) * (wide / 2)];
    this.quad(mat, face.at(a0 - s, y0 - t, d), face.at(a1 - s, y1 - t, d), face.at(a1 + s, y1 + t, d), face.at(a0 + s, y0 + t, d), face.out);
  }
  /** A ledge whose top falls outward. */
  slope(mat: string, face: Face, a0: number, a1: number, y0: number, front: number, back: number, d0: number, d1: number, _drip = 0) {
    const p = face.at;
    this.quad(mat, p(a0, y0, d1), p(a1, y0, d1), p(a1, front, d1), p(a0, front, d1), face.out);
    this.quad(mat, p(a0, front, d1), p(a1, front, d1), p(a1, back, d0), p(a0, back, d0), [0, 1, 0]);
    this.quad(mat, p(a0, y0, d0), p(a1, y0, d0), p(a1, y0, d1), p(a0, y0, d1), [0, -1, 0]);
    const along = sub(p(1, 0, 0), p(0, 0, 0));
    this.quad(mat, p(a0, y0, d0), p(a0, y0, d1), p(a0, front, d1), p(a0, back, d0), [-along[0], 0, -along[2]]);
    this.quad(mat, p(a1, y0, d0), p(a1, y0, d1), p(a1, front, d1), p(a1, back, d0), along);
  }

  // ---- Roofs -----------------------------------------------------------------

  /** One tiled plane with its underside. */
  tiles(points: P3[], thick = 0.1, mat = "tile") {
    this.fan(mat, points, [0, 1, 0]);
    if (!thick || !this.fine) return;
    this.fan("soffit", points.map(([x, y, z]): P3 => [x, y - thick, z]), [0, -1, 0]);
  }
  /** The rounded ends of the cover tiles along an eave that runs east to west or north to south. `up` points up the slope. */
  covers(a: P3, b: P3, up: P3) {
    if (!this.fine) return;
    const axis = Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2]) ? 0 : 2;
    const [from, to] = a[axis] < b[axis] ? [a, b] : [b, a];
    const step = 0.23;
    const slope = unit(up);
    const side = unit(sub(to, from));
    let n = cross(side, slope);
    if (n[1] < 0) n = [-n[0], -n[1], -n[2]];
    const seg = 4;
    for (let k = Math.ceil(from[axis] / step - 0.5); (k + 0.5) * step < to[axis]; k++) {
      const p = lerp(from, to, ((k + 0.5) * step - from[axis]) / (to[axis] - from[axis]));
      const ring = (s: number, r: number, lift: number) =>
        Array.from({ length: seg + 1 }, (_, i) => {
          const t = (Math.PI * i) / seg;
          const o = move([side[0] * Math.cos(t), side[1] * Math.cos(t), side[2] * Math.cos(t)], n, Math.sin(t));
          return { p: move(move(move(p, slope, s), o, r), n, lift), n: o };
        });
      const low = ring(-0.07, 0.092, 0);
      const high = ring(0.36, 0.08, -0.05);
      for (let i = 0; i < seg; i++) this.soft("tile", [low[i].p, low[i + 1].p, high[i + 1].p, high[i].p], [low[i].n, low[i + 1].n, high[i + 1].n, high[i].n]);
      // The mouth of the tile, closed a little way in.
      this.fan("mouth", low.map((v) => move(v.p, slope, 0.012)), [-slope[0], -slope[1], -slope[2]]);
    }
  }
  /** Rounded cap tiles along a ridge or hip. */
  caps(a: P3, b: P3, r = 0.13) {
    if (!this.fine) return;
    const along = unit(sub(b, a));
    const side = unit(cross(along, [0, 1, 0]));
    const up = cross(side, along);
    const long = Math.hypot(...sub(b, a));
    const count = Math.max(1, Math.round(long / 0.4));
    const seg = 5;
    for (let k = 0; k < count; k++) {
      const [s0, s1] = [(k * long) / count, ((k + 1) * long) / count + 0.04];
      const ring = (s: number, size: number, lift: number) =>
        Array.from({ length: seg + 1 }, (_, i) => {
          const t = (Math.PI * i) / seg;
          const o = move([side[0] * Math.cos(t), side[1] * Math.cos(t), side[2] * Math.cos(t)], up, Math.sin(t));
          return { p: move(move(move(a, along, s), o, size), up, lift - 0.05), n: o };
        });
      const low = ring(s0, r, 0.03);
      const high = ring(s1, r * 0.86, 0.01);
      for (let i = 0; i < seg; i++) this.soft("tile", [low[i].p, low[i + 1].p, high[i + 1].p, high[i].p], [low[i].n, low[i + 1].n, high[i + 1].n, high[i].n]);
      this.fan("mouth", low.map((v) => v.p), [-along[0], -along[1], -along[2]]);
    }
  }
  /**
   * The edge of a tiled roof: a band against the wall, a boxed underside, a gutter and the ends of the tiles.
   * `line` runs along the wall, clockwise from above. `top` is where the tile meets the wall plane.
   * `slim` leaves out the band and box, for roofs whose stone runs right up to the gutter.
   */
  eave(line: P2[], top: number, pitch: number, over: number, { closed = false, band = 0.3, gutter = "copper", ends = false, slim = false } = {}) {
    const edge = top - pitch * over;
    if (slim && this.fine) this.run("soffit", line, [[0, top - 0.1], [over, edge - 0.04]], { closed, ends: false });
    if (!this.fine) {
      this.run(slim ? gutter : "fascia", line, [[0, top - band], [over, edge - 0.14], [over + 0.1, edge]], { closed, ends: false });
      return;
    }
    // Band, bed mould and boxed underside.
    if (!slim) this.run("fascia", line, [[0, edge - band], [0.05, edge - band], [0.05, edge - 0.2], [0.1, edge - 0.16], [over - 0.02, edge - 0.16], [over - 0.02, edge - 0.02]], { closed, ends });
    // Half-round gutter with a rolled lip.
    const [c, y, r] = [over + 0.075, edge - 0.05, 0.085];
    const half = Array.from({ length: 6 }, (_, i): P2 => {
      const t = Math.PI + (Math.PI * i) / 5;
      return [c + Math.cos(t) * r, y + Math.sin(t) * r];
    });
    this.run(gutter, line, [...half, [c + r + 0.018, y + 0.012], [c + r - 0.012, y + 0.02], [c + r - 0.02, y - 0.02], [c, y - r * 0.6], [c - r, y]], { closed, ends });
    for (let i = 0; i < (closed ? line.length : line.length - 1); i++) {
      const [p, q] = [line[i], line[(i + 1) % line.length]];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const o: P2 = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
      const u: P2 = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
      // Inside corners cut the row short and outside corners let it run on.
      const at = (v: P2, s: number): P3 => [v[0] + o[0] * over + u[0] * s, edge, v[1] + o[1] * over + u[1] * s];
      const bend = (m: P2, n: P2, k: P2) => Math.sign((n[0] - m[0]) * (k[1] - n[1]) - (n[1] - m[1]) * (k[0] - n[0]));
      const prev = closed || i > 0 ? bend(line[(i - 1 + line.length) % line.length], p, q) : 0;
      const next = closed || i < line.length - 2 ? bend(p, q, line[(i + 2) % line.length]) : 0;
      this.covers(at(p, -prev * over + (prev > 0 ? 0.17 : 0.05)), at(q, next * over - (next > 0 ? 0.17 : 0.05)), [-o[0], pitch, -o[1]]);
      const straps = Math.max(1, Math.round(l / 0.9));
      for (let s = 0; s <= straps; s++) {
        const g = at(p, (l * s) / straps);
        this.bar(gutter, [g[0], edge + 0.0, g[2]], [g[0] + o[0] * 0.17, edge - 0.03, g[2] + o[1] * 0.17], 0.03, 0.008, false);
      }
    }
  }
  /**
   * The lowest courses of a tiled slope lie flatter than the rest: the scan shows them about a hand above the plane.
   * Lays that strip and gives the height and pitch the eave needs.
   */
  kick(line: P2[], top: number, pitch: number, over: number, lift = 0.22, back = 0.75): [number, number] {
    const [low, high] = [top - pitch * over + lift, top + pitch * back + 0.015];
    this.run("tile", line, [[over, low], [-back, high]], { ends: false });
    // Hip tiles carry on over the outside corners.
    for (let i = 1; i < line.length - 1; i++) {
      const [[ax, az], [bx, bz], [cx, cz]] = [line[i - 1], line[i], line[i + 1]];
      if ((bx - ax) * (cz - bz) - (bz - az) * (cx - bx) <= 0) continue;
      const [l, m] = [Math.hypot(bx - ax, bz - az), Math.hypot(cx - bx, cz - bz)];
      const [ox, oz] = [(bz - az) / l + (cz - bz) / m, -(bx - ax) / l - (cx - bx) / m];
      this.caps([bx + ox * (over + 0.02), low + 0.02, bz + oz * (over + 0.02)], [bx - ox * back, high, bz - oz * back]);
    }
    const flat = (high - low) / (over + back);
    return [low + flat * over, flat];
  }
  /** A sloping gable edge: the band under it, the metal drip and a row of verge tiles. Faces `out` from the wall. */
  rake(face: Face, a: P2, b: P2, over: number, band = 0.34, board = "fascia") {
    const [l, h] = [Math.hypot(b[0] - a[0], b[1] - a[1]), 0.16];
    const n: P2 = [(-(b[1] - a[1]) / l) * Math.sign(b[0] - a[0]), (b[0] - a[0]) * Math.sign(b[0] - a[0]) / l];
    const at = ([p, y]: P2, s: number, d: number) => face.at(p + n[0] * s, y + n[1] * s, d);
    const strip = (mat: string, s0: number, s1: number, d0: number, d1: number) => {
      this.quad(mat, at(a, s0, d1), at(b, s0, d1), at(b, s1, d1), at(a, s1, d1), face.out);
      this.quad(mat, at(a, s0, d0), at(b, s0, d0), at(b, s0, d1), at(a, s0, d1), [0, -1, 0]);
      this.quad(mat, at(a, s1, d0), at(b, s1, d0), at(b, s1, d1), at(a, s1, d1), [0, 1, 0]);
      const along = sub(at(b, 0, 0), at(a, 0, 0));
      this.quad(mat, at(b, s0, d0), at(b, s0, d1), at(b, s1, d1), at(b, s1, d0), along);
      this.quad(mat, at(a, s0, d0), at(a, s0, d1), at(a, s1, d1), at(a, s1, d0), [-along[0], -along[1], -along[2]]);
    };
    strip(board, -band, -0.03, 0, over * 0.8);
    if (!this.fine) return;
    if (over > 0.15) strip(board, -h, -0.03, over * 0.8, over * 0.92);
    strip("copper", -0.045, 0.025, 0, over + 0.02);
  }

  // ---- Rails -----------------------------------------------------------------

  /** The Koelbel rail: a round top bar, a second bar below it, pickets, and posts bent over the edge of the wall. */
  rail(line: P3[], { high = 1, post = 1.5, picket = 0.125, mat = "iron", drop = 0.35 } = {}) {
    if (!this.fine) {
      for (let i = 1; i < line.length; i++) this.bar(mat, [line[i - 1][0], line[i - 1][1] + high, line[i - 1][2]], [line[i][0], line[i][1] + high, line[i][2]], 0.05, 0.05, false);
      return;
    }
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      const long = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const up = (p: P3, h: number): P3 => [p[0], p[1] + h, p[2]];
      this.rod(mat, [up(a, high), up(b, high)], 0.024, 6);
      this.bar(mat, up(a, high - 0.14), up(b, high - 0.14), 0.025, 0.03, false);
      this.bar(mat, up(a, 0.12), up(b, 0.12), 0.025, 0.03, false);
      const posts = Math.max(1, Math.round(long / post));
      for (let k = i > 1 ? 1 : 0; k <= posts; k++) {
        const p = lerp(a, b, k / posts);
        this.bar(mat, up(p, -drop), up(p, high), 0.042, 0.042, false);
      }
      const n = Math.round(long / picket);
      for (let k = 1; k < n; k++) {
        const p = lerp(a, b, k / n);
        this.bar(mat, up(p, 0.12), up(p, high - 0.14), 0.013, 0.013, false);
      }
    }
  }
  /** A plain round handrail on posts. */
  handrail(line: P3[], { high = 0.92, mat = "steel", post = 1.6, mid = false } = {}) {
    const up = (p: P3, h: number): P3 => [p[0], p[1] + h, p[2]];
    this.rod(mat, line.map((p) => up(p, high)), 0.022, this.fine ? 7 : 3, true);
    if (mid) this.rod(mat, line.map((p) => up(p, high * 0.55)), 0.014, this.fine ? 5 : 3);
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      const posts = Math.max(1, Math.round(Math.hypot(...sub(b, a)) / post));
      for (let k = i > 1 ? 1 : 0; k <= posts; k++) {
        const p = lerp(a, b, k / posts);
        this.rod(mat, [p, up(p, high)], 0.02, this.fine ? 6 : 3);
      }
    }
  }

  get triangles() {
    let count = 0;
    for (const { position } of this.batches.values()) count += position.length / 9;
    return count;
  }
  /** One mesh for each material used. */
  finish(name: string, materials: Record<string, Material>) {
    const group = new Group();
    group.name = name;
    for (const [mat, { position, normal }] of this.batches) {
      const material = materials[mat];
      if (!material) throw new Error("Leeds has no material called " + mat);
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
      geometry.setAttribute("normal", new Float32BufferAttribute(normal, 3));
      const mesh = new Mesh(geometry, material);
      mesh.name = name + "-" + mat;
      mesh.castShadow = mat !== "glass" && mat !== "mouth";
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    this.batches.clear();
    return group;
  }
}

/** The clear hole of an opening, counterclockwise when `a` runs right. */
export function ringOf(o: Opening, steps = 16): P2[] {
  const [a0, a1] = [o.a - o.w / 2, o.a + o.w / 2];
  if (!o.round) return [[a0, o.y0], [a1, o.y0], [a1, o.y1], [a0, o.y1]];
  return [
    [a0, o.y0],
    [a1, o.y0],
    ...Array.from({ length: steps + 1 }, (_, i): P2 => {
      const t = (Math.PI * i) / steps;
      return [o.a + Math.cos(t) * (o.w / 2), o.y1 + Math.sin(t) * (o.w / 2)];
    }),
  ];
}
export const rect = (a0: number, a1: number, y0: number, y1: number): P2[] => [[a0, y0], [a1, y0], [a1, y1], [a0, y1]];
