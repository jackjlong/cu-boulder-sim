import type { Finish } from "./finish.ts";
import { keyOf } from "./finish.ts";

// Every hall is written into one vertex list with one index list per finish. Finished meshes share the vertices, so a
// single extra draw can throw the shadow of the whole hall.

export type Vec = readonly [number, number, number];

class Numbers<T extends Float32Array | Uint32Array | Uint8Array> {
  length = 0;
  list: T;
  constructor(list: T) {
    this.list = list;
  }
  room(more: number) {
    if (this.length + more <= this.list.length) return;
    const wider = new (this.list.constructor as new (n: number) => T)(Math.max(this.list.length * 2, this.length + more));
    wider.set(this.list);
    this.list = wider;
  }
  done() {
    return this.list.slice(0, this.length) as T;
  }
}

type Batch = { finish: Finish; index: Numbers<Uint32Array>; casts: boolean };

/** Where parts put their faces. `far` asks for the light version. */
export class Sink {
  readonly far: boolean;
  position = new Numbers(new Float32Array(1 << 14));
  normal = new Numbers(new Float32Array(1 << 14));
  color = new Numbers(new Uint8Array(1 << 14));
  batches = new Map<string, Batch>();
  /** Set around a small part whose shadow nobody would miss. */
  quiet = false;
  /** Multiplies the finish, for stones and tiles that differ from their neighbours. */
  tone: Vec = [1, 1, 1];
  constructor(far = false) {
    this.far = far;
  }

  private batch(finish: Finish) {
    const key = keyOf(finish) + (this.quiet ? "/quiet" : "");
    let batch = this.batches.get(key);
    if (!batch) this.batches.set(key, (batch = { finish, index: new Numbers(new Uint32Array(1 << 10)), casts: !this.quiet }));
    return batch.index;
  }

  /** A flat convex face. Points run counter-clockwise seen from the front, or in any order when `front` is given. */
  face(finish: Finish, points: readonly Vec[], front?: Vec, normal?: Vec) {
    const count = points.length;
    if (count < 3) return;
    // Newell's sum also copes with points on a straight line.
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < count; i++) {
      const a = points[i], b = points[(i + 1) % count];
      nx += (a[1] - b[1]) * (a[2] + b[2] - 2 * points[0][2]);
      ny += (a[2] - b[2]) * (a[0] + b[0] - 2 * points[0][0]);
      nz += (a[0] - b[0]) * (a[1] + b[1] - 2 * points[0][1]);
    }
    const size = Math.hypot(nx, ny, nz);
    if (size < 1e-7) return;
    nx /= size; ny /= size; nz /= size;
    const flip = !!front && nx * front[0] + ny * front[1] + nz * front[2] < 0;
    if (flip) { nx = -nx; ny = -ny; nz = -nz; }
    const n = normal ?? [nx, ny, nz];
    const start = this.add(points, n);
    const index = this.batch(finish);
    index.room((count - 2) * 3);
    for (let i = 1; i < count - 1; i++) {
      index.list[index.length++] = start;
      index.list[index.length++] = start + (flip ? i + 1 : i);
      index.list[index.length++] = start + (flip ? i : i + 1);
    }
  }

  /** Any triangles over a list of points that share one normal. */
  sheet(finish: Finish, points: readonly Vec[], triangles: readonly number[], normal: Vec) {
    const start = this.add(points, normal);
    const index = this.batch(finish);
    index.room(triangles.length);
    for (let i = 0; i < triangles.length; i += 3) {
      const [a, b, c] = [points[triangles[i]], points[triangles[i + 1]], points[triangles[i + 2]]];
      const x = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
      const y = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
      const z = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      const flip = x * normal[0] + y * normal[1] + z * normal[2] < 0;
      index.list[index.length++] = start + triangles[i];
      index.list[index.length++] = start + triangles[i + (flip ? 2 : 1)];
      index.list[index.length++] = start + triangles[i + (flip ? 1 : 2)];
    }
  }

  /** Rows of points joined into a smooth skin, such as a column. Each row has the same number of points. */
  skin(finish: Finish, rows: readonly (readonly Vec[])[], normals: readonly (readonly Vec[])[]) {
    const wide = rows[0].length;
    const index = this.batch(finish);
    let start = 0;
    rows.forEach((row, r) => {
      const at = this.position.length / 3;
      if (!r) start = at;
      row.forEach((p, i) => this.add([p], normals[r][i]));
    });
    index.room((rows.length - 1) * (wide - 1) * 6);
    for (let r = 0; r < rows.length - 1; r++)
      for (let i = 0; i < wide - 1; i++) {
        const a = start + r * wide + i, b = a + 1, c = a + wide, d = c + 1;
        for (const v of [a, b, d, a, d, c]) index.list[index.length++] = v;
      }
  }

  private add(points: readonly Vec[], n: Vec) {
    const start = this.position.length / 3;
    this.position.room(points.length * 3);
    this.normal.room(points.length * 3);
    this.color.room(points.length * 4);
    const { position, normal, color, tone } = this;
    for (const p of points) {
      for (let k = 0; k < 3; k++) {
        position.list[position.length++] = p[k];
        normal.list[normal.length++] = n[k];
        color.list[color.length++] = Math.min(255, tone[k] * 200);
      }
      color.list[color.length++] = 255;
    }
    return start;
  }

  get triangles() {
    let sum = 0;
    for (const { index } of this.batches.values()) sum += index.length / 3;
    return sum;
  }
}

/** Vertex colours are stored against this, so a tone can also brighten. */
export const TONE_ONE = 200 / 255;

/** A flat place to build on: `u` runs to the right as seen from outside, `v` up and `w` out toward the viewer. */
export class Frame {
  readonly origin: Vec;
  /** Outward direction in plan. */
  readonly nx: number;
  readonly nz: number;
  constructor(origin: Vec, nx: number, nz: number) {
    this.origin = origin;
    const size = Math.hypot(nx, nz);
    this.nx = nx / size;
    this.nz = nz / size;
  }
  at(u: number, v: number, w = 0): Vec {
    const [x, y, z] = this.origin;
    return [x + this.nz * u + this.nx * w, y + v, z - this.nx * u + this.nz * w];
  }
  get out(): Vec {
    return [this.nx, 0, this.nz];
  }
  get right(): Vec {
    return [this.nz, 0, -this.nx];
  }
  /** The same frame moved along itself. */
  shift(u: number, v = 0, w = 0) {
    return new Frame(this.at(u, v, w), this.nx, this.nz);
  }
  /** Turned about the upright axis, in degrees. Positive turns the face toward its own left. */
  turned(degrees: number) {
    const a = (degrees * Math.PI) / 180;
    return new Frame(this.origin, this.nx * Math.cos(a) - this.nz * Math.sin(a), this.nx * Math.sin(a) + this.nz * Math.cos(a));
  }
}

/** A frame that faces a compass bearing in degrees: 0 north, 90 east, 180 south, 270 west. */
export const facing = (x: number, y: number, z: number, bearing: number) =>
  new Frame([x, y, z], Math.sin((bearing * Math.PI) / 180), -Math.cos((bearing * Math.PI) / 180));

type Sides = { front?: boolean; back?: boolean; left?: boolean; right?: boolean; top?: boolean; bottom?: boolean };

/** A block on a frame. The back is left out unless asked for. */
export function block(sink: Sink, finish: Finish, f: Frame, [u0, u1]: readonly [number, number], [v0, v1]: readonly [number, number], [w0, w1]: readonly [number, number], sides: Sides = {}) {
  const { front = true, back = false, left = true, right = true, top = true, bottom = true } = sides;
  if (front) sink.face(finish, [f.at(u0, v0, w1), f.at(u1, v0, w1), f.at(u1, v1, w1), f.at(u0, v1, w1)]);
  if (back) sink.face(finish, [f.at(u1, v0, w0), f.at(u0, v0, w0), f.at(u0, v1, w0), f.at(u1, v1, w0)]);
  if (left) sink.face(finish, [f.at(u0, v0, w0), f.at(u0, v0, w1), f.at(u0, v1, w1), f.at(u0, v1, w0)]);
  if (right) sink.face(finish, [f.at(u1, v0, w1), f.at(u1, v0, w0), f.at(u1, v1, w0), f.at(u1, v1, w1)]);
  if (top) sink.face(finish, [f.at(u0, v1, w1), f.at(u1, v1, w1), f.at(u1, v1, w0), f.at(u0, v1, w0)]);
  if (bottom) sink.face(finish, [f.at(u0, v0, w0), f.at(u1, v0, w0), f.at(u1, v0, w1), f.at(u0, v0, w1)]);
}

/** Finishes laid in courses or boards. Their pattern runs along a flat face, so a round shaft of them is built from flat ones. */
const plainRound = new Set<Finish>(["limestone", "buff", "concrete", "clay", "clayDark", "gravel", "metal", "black", "paintedRail", "steel", "copper", "verdigris", "wood", "paintedWood", "glass", "glassHome", "glassOffice", "dark"]);
const staysRound = (finish: Finish) => (typeof finish === "string" ? plainRound.has(finish) : finish.rough < 0.05 && Math.min(finish.high, finish.long) > 20);

/** A round shaft. `rows` are heights with the radius there. */
export function turnedShaft(sink: Sink, finish: Finish, [x, y, z]: Vec, rows: readonly (readonly [height: number, radius: number])[], sides = 16, cap = false) {
  const skin: Vec[][] = [], normals: Vec[][] = [];
  const row = (h: number, r: number, slope: number) => {
    const points: Vec[] = [], out: Vec[] = [];
    for (let i = 0; i <= sides; i++) {
      const a = (-i / sides) * Math.PI * 2;
      const c = Math.cos(a), s = Math.sin(a), k = Math.hypot(1, slope);
      points.push([x + c * r, y + h, z + s * r]);
      out.push([c / k, slope / k, s / k]);
    }
    skin.push(points);
    normals.push(out);
  };
  for (let i = 0; i < rows.length - 1; i++) {
    const [h0, r0] = rows[i], [h1, r1] = rows[i + 1];
    // Slope of the side gives the tilt of its normal. A flat step points straight up or down.
    const rise = h1 - h0;
    const slope = Math.abs(rise) < 1e-6 ? (r1 < r0 ? 1e6 : -1e6) : (r0 - r1) / rise;
    skin.length = normals.length = 0;
    row(h0, r0, slope);
    row(h1, r1, slope);
    if (staysRound(finish)) sink.skin(finish, skin, normals);
    else for (let k = 0; k < sides; k++) sink.face(finish, [skin[0][k], skin[0][k + 1], skin[1][k + 1], skin[1][k]], [0, 1, 2].map((d) => normals[0][k][d] + normals[0][k + 1][d]) as unknown as Vec);
  }
  if (cap) {
    const [h, r] = rows[rows.length - 1];
    const ring = Array.from({ length: sides }, (_, i): Vec => [x + Math.cos((i / sides) * 2 * Math.PI) * r, y + h, z + Math.sin((i / sides) * 2 * Math.PI) * r]);
    sink.face(finish, ring, [0, 1, 0]);
  }
}
