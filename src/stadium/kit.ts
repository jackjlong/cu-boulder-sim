import { BufferGeometry, Float32BufferAttribute, Group, Mesh, ShapeUtils, Vector2, type Material } from "three";
import type { P2, P3 } from "./plan.ts";

// A small mesh builder. Everything is written in world metres into one list of triangles for each material.

type Bucket = { point: number[]; normal: number[]; uv?: number[] };

export type Hole = {
  /** Along the wall from its first end, and height. */
  s: number;
  y0: number;
  y1: number;
  w: number;
  /** Round head, inside `y1`. */
  arch?: boolean;
  /** How far the glass or door sits back. */
  deep?: number;
  /** What fills it. Nothing leaves it open right through. */
  fill?: string | null;
  /** Upright and level bars. */
  bars?: readonly [across: number, up: number];
  bar?: string;
  /** Stone sill and surround. */
  sill?: string;
  trim?: string;
  /** Material of the sides. The wall's own when left out. */
  jamb?: string;
};

export class Kit {
  readonly buckets = new Map<string, Bucket>();
  /** `far` leaves out rails, bars and the depth of windows, for the model seen from across campus. */
  readonly far: boolean;
  constructor(far = false) {
    this.far = far;
  }
  private bucket(mat: string) {
    let b = this.buckets.get(mat);
    if (!b) this.buckets.set(mat, (b = { point: [], normal: [] }));
    return b;
  }
  get triangles() {
    let n = 0;
    for (const { point } of this.buckets.values()) n += point.length / 9;
    return n;
  }

  /** Corners counter-clockwise, seen from the side that shows. */
  tri(mat: string, a: P3, b: P3, c: P3) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) return;
    const { point, normal } = this.bucket(mat);
    point.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) normal.push(nx / l, ny / l, nz / l);
  }
  quad(mat: string, a: P3, b: P3, c: P3, d: P3) {
    this.tri(mat, a, b, c);
    this.tri(mat, a, c, d);
  }
  /** Seen from both sides. */
  sheet(mat: string, a: P3, b: P3, c: P3, d: P3) {
    this.quad(mat, a, b, c, d);
    this.quad(mat, d, c, b, a);
  }

  /** A block turned by `yaw`, with its middle at x, z. `skip` leaves out faces: t top, b bottom, n -z, s +z, w -x, e +x. */
  box(mat: string, x: number, z: number, y0: number, y1: number, w: number, d: number, yaw = 0, skip = "") {
    if (this.far && [w, d, y1 - y0].sort((a, b) => a - b)[1] < 0.45) return;
    const c = Math.cos(yaw), n = Math.sin(yaw);
    const p = (a: number, b: number, y: number): P3 => [x + (c * a * w) / 2 + (n * b * d) / 2, y, z - (n * a * w) / 2 + (c * b * d) / 2];
    if (!skip.includes("s")) this.quad(mat, p(-1, 1, y0), p(1, 1, y0), p(1, 1, y1), p(-1, 1, y1));
    if (!skip.includes("n")) this.quad(mat, p(1, -1, y0), p(-1, -1, y0), p(-1, -1, y1), p(1, -1, y1));
    if (!skip.includes("e")) this.quad(mat, p(1, 1, y0), p(1, -1, y0), p(1, -1, y1), p(1, 1, y1));
    if (!skip.includes("w")) this.quad(mat, p(-1, -1, y0), p(-1, 1, y0), p(-1, 1, y1), p(-1, -1, y1));
    if (!skip.includes("t")) this.quad(mat, p(-1, 1, y1), p(1, 1, y1), p(1, -1, y1), p(-1, -1, y1));
    if (!skip.includes("b")) this.quad(mat, p(-1, -1, y0), p(1, -1, y0), p(1, 1, y0), p(-1, 1, y0));
  }

  /** A bar from one point to another. `w` across, `h` deep, or a round tube with `sides`. */
  bar(mat: string, a: P3, b: P3, w: number, h = w, sides = 4, caps = true) {
    if (this.far) {
      if (Math.max(w, h) < 0.25) return;
      [sides, caps] = [4, false];
    }
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const l = Math.hypot(dx, dy, dz);
    if (l < 1e-6) return;
    const f: P3 = [dx / l, dy / l, dz / l];
    // Sideways stays level, so a square rail never leans.
    const flat = Math.hypot(f[0], f[2]);
    const r: P3 = flat > 1e-3 ? [-f[2] / flat, 0, f[0] / flat] : [1, 0, 0];
    const u: P3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const ring = (o: P3) => [...Array(sides).keys()].map((i): P3 => {
      const t = ((i + 0.5) * 2 * Math.PI) / sides;
      const k = sides === 4 ? Math.SQRT1_2 : 0.5;
      const p = Math.cos(t) * w * k, q = Math.sin(t) * h * k;
      return [o[0] + r[0] * p + u[0] * q, o[1] + r[1] * p + u[1] * q, o[2] + r[2] * p + u[2] * q];
    });
    const [p, q] = [ring(a), ring(b)];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      this.quad(mat, p[j], p[i], q[i], q[j]);
    }
    if (!caps) return;
    for (let i = 2; i < sides; i++) {
      this.tri(mat, p[0], p[i - 1], p[i]);
      this.tri(mat, q[0], q[i], q[i - 1]);
    }
  }

  /** Rail on posts along a line on the floor. */
  rail(mat: string, line: readonly P3[], { high = 1.07, mids = 1, gap = 2, size = 0.05, posts = true, sides = 4 } = {}) {
    if (this.far) return;
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      const l = Math.hypot(b[0] - a[0], b[2] - a[2], b[1] - a[1]);
      if (l < 0.05) continue;
      const up = (p: P3, h: number): P3 => [p[0], p[1] + h, p[2]];
      for (let k = 0; k <= mids; k++) this.bar(mat, up(a, (high * (k + 1)) / (mids + 1)), up(b, (high * (k + 1)) / (mids + 1)), size, size, sides, false);
      if (!posts) continue;
      const n = Math.max(1, Math.round(l / gap));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) {
        const p: P3 = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, a[2] + ((b[2] - a[2]) * k) / n];
        this.bar(mat, p, up(p, high), size, size, sides, false);
      }
    }
  }

  /** Iron fence with pickets. */
  fence(mat: string, a: P2, b: P2, y: (x: number, z: number) => number, high = 2.2, gap = 0.13) {
    if (this.far) return;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(l / 2.4));
    const at = (t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (let i = 0; i <= n; i++) {
      const [x, z] = at(i / n);
      const f = y(x, z);
      this.bar(mat, [x, f - 0.1, z], [x, f + high + 0.06, z], 0.065);
      if (i === n) break;
      const [x1, z1] = at((i + 1) / n);
      const f1 = y(x1, z1);
      for (const h of [0.14, high - 0.32, high - 0.12]) this.bar(mat, [x, f + h, z], [x1, f1 + h, z1], 0.035, 0.035, 4, false);
      const m = Math.round(l / n / gap);
      for (let k = 1; k < m; k++) {
        const [px, pz] = at((i + k / m) / n);
        const py = f + ((f1 - f) * k) / m;
        // Pickets are flat strips to the eye, so two crossed sheets are not needed: one square tube without ends.
        this.bar(mat, [px, py + 0.08, pz], [px, py + high, pz], 0.019, 0.019, 3, false);
      }
    }
  }

  /** A level plate with any outline, or an upright solid when `y0` is lower. Holes are cut right through. */
  plate(mat: string, outline: readonly P2[], y1: number, y0 = y1, side = mat, holes: readonly P2[][] = [], under = false) {
    const area = ShapeUtils.area(outline.map(([x, z]) => new Vector2(x, -z)));
    const ring = area < 0 ? [...outline].reverse() : [...outline];
    const inner = holes.map((h) => (ShapeUtils.area(h.map(([x, z]) => new Vector2(x, -z))) > 0 ? [...h].reverse() : [...h]));
    const all = [...ring, ...inner.flat()];
    const faces = ShapeUtils.triangulateShape(ring.map(([x, z]) => new Vector2(x, -z)), inner.map((h) => h.map(([x, z]) => new Vector2(x, -z))));
    const p = (i: number, y: number): P3 => [all[i][0], y, all[i][1]];
    for (const [a, b, c] of faces) {
      this.tri(mat, p(a, y1), p(b, y1), p(c, y1));
      if (under) this.tri(side, p(c, y0), p(b, y0), p(a, y0));
    }
    if (y0 < y1)
      for (const loop of [ring, ...inner])
        loop.forEach((a, i) => {
          const b = loop[(i + 1) % loop.length];
          this.quad(side, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]);
        });
  }

  /** One face of a wall from `a` to `b`, seen with `a` on the left, with openings set into it. `top` may slope. */
  wall(mat: string, a: P2, b: P2, y0: number | readonly [number, number], y1: number | readonly [number, number], holes: readonly Hole[] = []) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
    // Out of the wall, toward the viewer.
    const nx = -dz, nz = dx;
    const at = (s: number, y: number, out = 0): P3 => [a[0] + dx * s + nx * out, y, a[1] + dz * s + nz * out];
    const level = (v: number | readonly [number, number], s: number) => (typeof v === "number" ? v : v[0] + ((v[1] - v[0]) * s) / l);
    const face = (s0: number, s1: number, lo: number | null, hi: number | null) => {
      const A = at(s0, lo ?? level(y0, s0)), B = at(s1, lo ?? level(y0, s1)), C = at(s1, hi ?? level(y1, s1)), D = at(s0, hi ?? level(y1, s0));
      this.quad(mat, A, B, C, D);
    };
    const sorted = holes.filter((h) => h.s - h.w / 2 > -0.01 && h.s + h.w / 2 < l + 0.01).sort((p, q) => p.s - q.s || p.y0 - q.y0);
    const cuts = [0, l];
    for (const h of sorted) cuts.push(h.s - h.w / 2, h.s + h.w / 2);
    cuts.sort((p, q) => p - q);
    for (let i = 1; i < cuts.length; i++) {
      const [s0, s1] = [cuts[i - 1], cuts[i]];
      if (s1 - s0 < 1e-5) continue;
      const m = (s0 + s1) / 2;
      let from: number | null = null;
      for (const h of sorted.filter((h) => Math.abs(h.s - m) < h.w / 2)) {
        if (h.y0 > (from ?? level(y0, m)) + 1e-4) face(s0, s1, from, h.y0);
        from = h.y1;
      }
      if (from === null || from < level(y1, m) - 1e-4) face(s0, s1, from, null);
    }
    for (const h of sorted) this.opening(mat, h, at);
    return { at, l };
  }

  /** The sides, the filling and the trim of one opening. */
  private opening(mat: string, h: Hole, at: (s: number, y: number, out?: number) => P3) {
    const { s, y0, y1, w, arch, deep = 0.22, fill = "glass", bars, bar = "frame", sill, trim, jamb = mat } = h;
    const [l, r] = [s - w / 2, s + w / 2];
    const spring = arch ? y1 - w / 2 : y1;
    if (this.far) return this.quad(fill || "dark", at(l, y0), at(r, y0), at(r, y1), at(l, y1));
    const n = 12;
    const head: [number, number][] = arch
      ? [...Array(n + 1).keys()].map((i) => [s + (w / 2) * Math.cos((Math.PI * i) / n), spring + (w / 2) * Math.sin((Math.PI * i) / n)])
      : [[r, y1], [l, y1]];
    const rim: [number, number][] = [[l, y0], [r, y0], ...head];
    for (let i = 0; i < rim.length; i++) {
      const [p, q] = [rim[i], rim[(i + 1) % rim.length]];
      this.quad(jamb, at(p[0], p[1]), at(q[0], q[1]), at(q[0], q[1], -deep), at(p[0], p[1], -deep));
    }
    if (arch)
      // Fill the two corners above the round head.
      for (let i = 0; i < n; i++) {
        const [p, q] = [head[i], head[i + 1]];
        this.quad(mat, at(p[0], p[1]), at(p[0], y1), at(q[0], y1), at(q[0], q[1]));
      }
    if (fill) {
      const back = (p: [number, number]) => at(p[0], p[1], -deep);
      for (let i = 2; i < rim.length; i++) this.tri(fill, back(rim[0]), back(rim[i - 1]), back(rim[i]));
    }
    if (bars) {
      const t = 0.05, out = -deep + 0.035;
      const strip = (s0: number, s1: number, a: number, b: number) => this.slab(bar, at, s0, s1, a, b, -deep, out);
      const topAt = (x: number) => (arch ? spring + Math.sqrt(Math.max(0, (w / 2) ** 2 - (x - s) ** 2)) : y1);
      strip(l, l + t, y0, topAt(l + t));
      strip(r - t, r, y0, topAt(r - t));
      strip(l + t, r - t, y0, y0 + t);
      if (!arch) strip(l + t, r - t, y1 - t, y1);
      for (let i = 1; i < bars[0]; i++) strip(l + (w * i) / bars[0] - t / 2, l + (w * i) / bars[0] + t / 2, y0, topAt(l + (w * i) / bars[0]) - 0.01);
      for (let i = 1; i < bars[1]; i++) {
        const y = y0 + ((y1 - y0) * i) / bars[1];
        const half = arch && y > spring ? Math.sqrt(Math.max(0, (w / 2) ** 2 - (y - spring) ** 2)) : w / 2;
        strip(s - half, s + half, y - t / 2, y + t / 2);
      }
    }
    if (sill) this.slab(sill, at, l - 0.1, r + 0.1, y0 - 0.14, y0, -deep, 0.07);
    if (trim) {
      const t = 0.2;
      if (arch) {
        for (let i = 0; i < n; i++) {
          const o = (p: [number, number], k: number, out: number) => at(s + (p[0] - s) * k, spring + (p[1] - spring) * k, out);
          const k = (w / 2 + t * 1.3) / (w / 2);
          const [p, q] = [head[i], head[i + 1]];
          this.quad(trim, o(p, 1, 0.05), o(p, k, 0.05), o(q, k, 0.05), o(q, 1, 0.05));
          this.quad(trim, o(p, k, 0.05), o(p, k, 0), o(q, k, 0), o(q, k, 0.05));
          this.quad(trim, o(q, 1, 0.05), o(q, 1, 0), o(p, 1, 0), o(p, 1, 0.05));
        }
      } else this.slab(trim, at, l - t, r + t, y1, y1 + t, 0, 0.05);
      for (const [p, q] of [[l - t, l], [r, r + t]]) this.slab(trim, at, p, q, y0, spring, 0, 0.05);
    }
  }

  /** A thin block on a wall face, in the wall's own measures. */
  slab(mat: string, at: (s: number, y: number, out?: number) => P3, s0: number, s1: number, y0: number, y1: number, o0: number, o1: number, back = false) {
    if (Math.min(s1 - s0, y1 - y0) < (this.far ? 0.25 : 1e-4)) return;
    this.quad(mat, at(s0, y0, o1), at(s1, y0, o1), at(s1, y1, o1), at(s0, y1, o1));
    if (this.far && o1 - o0 < 0.6) return;
    this.quad(mat, at(s0, y1, o1), at(s1, y1, o1), at(s1, y1, o0), at(s0, y1, o0));
    this.quad(mat, at(s0, y0, o0), at(s1, y0, o0), at(s1, y0, o1), at(s0, y0, o1));
    this.quad(mat, at(s0, y0, o0), at(s0, y0, o1), at(s0, y1, o1), at(s0, y1, o0));
    this.quad(mat, at(s1, y0, o1), at(s1, y0, o0), at(s1, y1, o0), at(s1, y1, o1));
    if (back) this.quad(mat, at(s1, y0, o0), at(s0, y0, o0), at(s0, y1, o0), at(s1, y1, o0));
  }

  /** A roof plane with some thickness and dark soffit. Corners counter-clockwise from above. */
  roof(corners: readonly P3[], { mat = "tile", under = "soffit", thick = 0.22 } = {}) {
    const low = corners.map(([x, y, z]): P3 => [x, y - thick, z]);
    for (let i = 2; i < corners.length; i++) {
      this.tri(mat, corners[0], corners[i - 1], corners[i]);
      this.tri(under, low[0], low[i], low[i - 1]);
    }
    corners.forEach((a, i) => {
      const j = (i + 1) % corners.length;
      this.quad("gutter", low[i], low[j], corners[j], a);
    });
  }

  /** Gable roof over a box in plan. The ridge runs along x or z. */
  gable(x0: number, x1: number, z0: number, z1: number, eave: number, ridge: number, way: "x" | "z", over = 0.5, gableOver = 0.25) {
    const half = (way === "x" ? z1 - z0 : x1 - x0) / 2;
    const drop = ((ridge - eave) * over) / half;
    if (way === "x") {
      const m = (z0 + z1) / 2, a = x0 - gableOver, b = x1 + gableOver;
      this.roof([[a, eave - drop, z1 + over], [b, eave - drop, z1 + over], [b, ridge, m], [a, ridge, m]]);
      this.roof([[b, eave - drop, z0 - over], [a, eave - drop, z0 - over], [a, ridge, m], [b, ridge, m]]);
      this.ridge([a, ridge, m], [b, ridge, m]);
    } else {
      const m = (x0 + x1) / 2, a = z0 - gableOver, b = z1 + gableOver;
      this.roof([[x1 + over, eave - drop, b], [x1 + over, eave - drop, a], [m, ridge, a], [m, ridge, b]]);
      this.roof([[x0 - over, eave - drop, a], [x0 - over, eave - drop, b], [m, ridge, b], [m, ridge, a]]);
      this.ridge([m, ridge, a], [m, ridge, b]);
    }
  }
  /** Row of round cap tiles. */
  ridge(a: P3, b: P3) {
    this.bar("tile", [a[0], a[1] + 0.02, a[2]], [b[0], b[1] + 0.02, b[2]], 0.3, 0.2, 6);
  }

  meshes(materials: Record<string, Material>, name: string, { cast = true, flat = [] as string[] } = {}) {
    const group = new Group();
    group.name = name;
    for (const [key, { point, normal, uv }] of this.buckets) {
      if (!point.length) continue;
      const material = materials[key];
      if (!material) throw new Error("No stadium material " + key);
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new Float32BufferAttribute(point, 3));
      geometry.setAttribute("normal", new Float32BufferAttribute(normal, 3));
      if (uv) geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
      const mesh = new Mesh(geometry, material);
      mesh.name = name + "-" + key;
      mesh.castShadow = cast && !flat.includes(key);
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }
}
