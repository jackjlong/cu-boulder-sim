import { IcosahedronGeometry, Vector3 } from "three";
import {
  beside, block, blocks, curtain, facing, Frame, glassDoors, panel, punched, row, storefront, turnedShaft, type At, type Edges, type FaceSpec, type Finish, type Mass, type Part, type Pt, type Row, type ScanPlane, type Sink, type Vec,
} from "../../kit/index.ts";
import { lit } from "../../kit/lit.ts";

// Pieces that only the halls east and south of the Leeds School need: painted boards, leaning stone walls, partial
// parapets and domes.

/** One plain colour without joints. `sink.tone` tints it. */
export const paint = blocks({ high: 60, long: 90, gap: 0, rough: 0, vary: 0, joint: [0.72, 0.72, 0.7], mix: [{ color: [0.72, 0.72, 0.7], share: 1 }] });
type Tone = Vec;
export const WHITE: Tone = [1, 1, 1], RED: Tone = [0.62, 0.075, 0.05], YELLOW: Tone = [1.1, 0.66, 0.1], SAND: Tone = [0.8, 0.66, 0.5];

/** Warm smooth concrete of the 1970s, with the seams of its form panels. */
export const warmConcrete = blocks({
  high: 1.22, long: 2.44, gap: 0.006, rough: 0, vary: 0.025, joint: [0.44, 0.335, 0.21],
  mix: [{ color: [0.57, 0.44, 0.28], share: 3 }, { color: [0.545, 0.42, 0.265], share: 1 }],
});

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const along = (a: Pt, b: Pt, t: number): Pt => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

/** Redder thin slabs than the kit's, as at the planetarium. */
export const redSlabs = blocks({
  high: 0.075, long: 0.55, gap: 0.009, rough: 0.65, vary: 0.16, broken: true, joint: [0.13, 0.08, 0.06],
  mix: [{ color: [0.4, 0.2, 0.125], share: 5 }, { color: [0.29, 0.14, 0.095], share: 2.5 }, { color: [0.5, 0.31, 0.19], share: 1.6 }, { color: [0.64, 0.49, 0.35], share: 1 }],
});
/** Cooler rose slabs, as on the older halls by Regent Drive. */
export const roseSlabs = blocks({
  high: 0.085, long: 0.5, gap: 0.012, rough: 0.8, vary: 0.17, broken: true, joint: [0.15, 0.1, 0.08],
  mix: [{ color: [0.41, 0.265, 0.2], share: 5 }, { color: [0.31, 0.19, 0.145], share: 2.6 }, { color: [0.48, 0.35, 0.265], share: 2 }, { color: [0.54, 0.44, 0.34], share: 0.8 }],
});
/** The buff and pink ashlar of the 1960s to 1980s halls around Kittredge pond: long rough stones in uneven tones. */
export const kittredgeStone = blocks({
  high: 0.15, long: 0.62, gap: 0.021, rough: 1.15, vary: 0.2, broken: true, joint: [0.22, 0.165, 0.115],
  mix: [{ color: [0.53, 0.4, 0.27], share: 5 }, { color: [0.61, 0.49, 0.35], share: 2.8 }, { color: [0.42, 0.245, 0.17], share: 1.2 }, { color: [0.5, 0.33, 0.235], share: 2 }, { color: [0.56, 0.44, 0.255], share: 1.2 }],
});
/** The bigger rose stones of the terrace walls. */
export const terraceStone = blocks({
  high: 0.155, long: 0.5, gap: 0.016, rough: 1.7, vary: 0.2, broken: true, joint: [0.4, 0.31, 0.25],
  mix: [{ color: [0.57, 0.37, 0.28], share: 5 }, { color: [0.47, 0.27, 0.2], share: 2.4 }, { color: [0.63, 0.45, 0.35], share: 2.4 }, { color: [0.62, 0.53, 0.41], share: 1.2 }],
});
/** Pale pine boards under the eaves. */
export const pine = blocks({ high: 60, long: 0.13, gap: 0.006, rough: 0, vary: 0.09, joint: [0.26, 0.15, 0.07], mix: [{ color: [0.6, 0.37, 0.18], share: 3 }, { color: [0.55, 0.33, 0.155], share: 1 }] });
/** Rose and tan ashlar in thinner courses, as on Kittredge Central (2013). */
export const centralStone = blocks({
  high: 0.13, long: 0.52, gap: 0.013, rough: 0.7, vary: 0.13, broken: true, joint: [0.27, 0.2, 0.155],
  mix: [{ color: [0.44, 0.285, 0.215], share: 5 }, { color: [0.375, 0.215, 0.165], share: 3 }, { color: [0.51, 0.37, 0.28], share: 2.2 }, { color: [0.31, 0.165, 0.13], share: 1.2 }],
});
/** Tile roofs of the Kittredge halls: deep eaves with a white board and brown soffits. */
export const whiteEaves = { over: 0.95, overRake: 1, thick: 0.34, edge: paint, soffit: pine, gutter: "copper", caps: "tiles" } as const satisfies Partial<Edges>;

/** Pale blinds behind glass. */
export const blinds = blocks({ high: 60, long: 0.09, gap: 0.012, rough: 0, vary: 0.05, joint: [0.2, 0.25, 0.23], mix: [{ color: [0.36, 0.43, 0.385], share: 1 }] });

/** A path moved to its right by `by` metres, with square corners. */
export function shifted(path: readonly Pt[], by: number): Pt[] {
  const normals = path.slice(1).map((b, i) => {
    const [dx, dz] = [b[0] - path[i][0], b[1] - path[i][1]], l = Math.hypot(dx, dz);
    return [dz / l, -dx / l] as const;
  });
  return path.map((p, i): Pt => {
    const m = normals[Math.max(0, i - 1)], n = normals[Math.min(normals.length - 1, i)];
    const k = by / Math.max(0.3, 1 + m[0] * n[0] + m[1] * n[1]);
    return [p[0] - (m[0] + n[0]) * k, p[1] - (m[1] + n[1]) * k];
  });
}

/** A parapet along part of a roof. The path runs clockwise on the map, so the outside is on its left. */
export const rim = (o: { path: readonly Pt[]; from: number; to: number; thick?: number; out?: number; finish: Finish }): Part => ({ sink }) => {
  const { from, to, thick = 0.35, out = 0, finish } = o;
  const path = out ? shifted(o.path, -out) : o.path;
  const normals = path.slice(1).map((b, i) => {
    const [dx, dz] = [b[0] - path[i][0], b[1] - path[i][1]], l = Math.hypot(dx, dz);
    return [dz / l, -dx / l] as const;
  });
  const back = shifted(path, thick);
  const at = ([x, z]: Pt, y: number): Vec => [x, y, z];
  normals.forEach(([nx, nz], i) => {
    const [a, b, c, d] = [path[i], path[i + 1], back[i + 1], back[i]];
    sink.face(finish, [at(a, from), at(b, from), at(b, to), at(a, to)], [nx, 0, nz]);
    sink.face(finish, [at(a, to), at(b, to), at(c, to), at(d, to)], [0, 1, 0]);
    sink.face(finish, [at(d, from), at(c, from), at(c, to), at(d, to)], [-nx, 0, -nz]);
  });
  for (const [i, j, s] of [[0, 1, 1], [path.length - 1, path.length - 2, 1]] as const)
    sink.face(finish, [at(path[i], from), at(back[i], from), at(back[i], to), at(path[i], to)], [(path[i][0] - path[j][0]) * s, 0, (path[i][1] - path[j][1]) * s]);
};

/**
 * A wall that leans back. `foot` and `head` run from left to right as seen from outside. The stone starts on a concrete
 * footing that follows the ground, `rise` above it. `ends` closes the left and right ends down to the ground.
 */
export const batter = (o: {
  foot: readonly [Pt, Pt]; head: readonly [Pt, Pt]; top: number; finish: Finish; footing?: Finish; rise?: number; strips?: number; ends?: readonly [boolean, boolean]; end?: Finish;
}): Part => ({ sink, ground }) => {
  const { foot, head, top, finish, footing = warmConcrete, rise = 0.35, ends = [true, true], end = footing } = o;
  const n = sink.far ? 1 : (o.strips ?? 5);
  const f = new Frame([0, 0, 0], -(foot[1][1] - foot[0][1]), foot[1][0] - foot[0][0]);
  const mid = along(head[0], head[1], 0.5), low = along(foot[0], foot[1], 0.5);
  const s = (low[0] - mid[0]) * f.nx + (low[1] - mid[1]) * f.nz > 0 ? 1 : -1;
  const out: Vec = [f.nx * s, 0.3, f.nz * s];
  const y0 = (p: Pt) => ground(p[0], p[1]);
  // One normal for the whole wall, or the halves show as wedges.
  const lean = Math.hypot(low[0] - mid[0], low[1] - mid[1]), rose = Math.max(0.2, top - y0(low) - rise), size = Math.hypot(lean, rose);
  const even: Vec = [(f.nx * s * rose) / size, lean / size, (f.nz * s * rose) / size];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [along(foot[0], foot[1], i / n), along(foot[0], foot[1], (i + 1) / n), along(head[0], head[1], (i + 1) / n), along(head[0], head[1], i / n)];
    const [ya, yb] = [y0(a) + rise, y0(b) + rise];
    // Two halves, because foot and head need not be parallel.
    const [A, B, C, D]: Vec[] = [[a[0], ya, a[1]], [b[0], yb, b[1]], [c[0], top, c[1]], [d[0], top, d[1]]];
    sink.face(finish, [A, B, C], out, even);
    sink.face(finish, [A, C, D], out, even);
    const lip = 0.08;
    const p = (q: Pt, y: number): Vec => [q[0] + f.nx * s * lip, y, q[1] + f.nz * s * lip];
    sink.face(footing, [p(a, ya - rise - 0.6), p(b, yb - rise - 0.6), p(b, yb), p(a, ya)], [f.nx * s, 0, f.nz * s]);
    if (!sink.far) sink.face(footing, [p(a, ya), p(b, yb), B, A], [0, 1, 0]);
  }
  [0, 1].forEach((i) => {
    if (!ends[i]) return;
    const a = foot[i], d = head[i], other = foot[1 - i];
    sink.face(end, [[a[0], y0(a) - 0.6, a[1]], [d[0], y0(a) - 0.6, d[1]], [d[0], top, d[1]], [a[0], y0(a) + rise, a[1]]], [a[0] - other[0], 0, a[1] - other[1]]);
  });
};

/** A cap of triangular pyramids over an icosahedron cut into `times` parts each way. Points below `floor` are left out. */
export const geodesic = (o: { at: Pt; centre: number; valley: number; peak: number; floor: number; times: number; turn?: number; tones?: readonly number[] }): Part => ({ sink }) => {
  const { at: [x, z], centre, valley, peak, floor, times, turn = 0 } = o;
  const p = new IcosahedronGeometry(1, times - 1).getAttribute("position");
  // An icosahedron from three stands on an edge. Turn a corner to the top, as the photographs show.
  const up = new Vector3(0, 1, 0), corner = new Vector3(-1, (1 + Math.sqrt(5)) / 2, 0).normalize();
  const tilt = new Vector3().crossVectors(corner, up).normalize(), angle = corner.angleTo(up);
  for (let i = 0; i < p.count; i += 3) {
    const c = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(p, i + k).applyAxisAngle(tilt, angle).applyAxisAngle(up, turn));
    const tip = c[0].clone().add(c[1]).add(c[2]).setLength(peak);
    if (tip.y + centre < floor - 1.2) continue;
    const place = (v: Vector3): Vec => [x + v.x, centre + v.y, z + v.z];
    const low = c.map((v) => place(v.clone().setLength(valley)));
    for (let k = 0; k < 3; k++) {
      const shade = 0.97 + 0.05 * (((i / 3) * 7 + k * 3) % 4) / 3;
      sink.tone = [0.93 * shade, 0.965 * shade, shade];
      sink.face(paint, [low[k], low[(k + 1) % 3], place(tip)], [tip.x, tip.y, tip.z]);
    }
  }
  // The small brass plates where the seams meet.
  if (!sink.far) {
    sink.quiet = true;
    const done = new Set<string>();
    for (let i = 0; i < p.count; i++) {
      const v = new Vector3().fromBufferAttribute(p, i).applyAxisAngle(tilt, angle).applyAxisAngle(up, turn), key = v.toArray().map((n) => n.toFixed(3)).join();
      if (done.has(key) || v.y * valley + centre < floor) continue;
      done.add(key);
      const a = new Vector3(0, 1, 0).cross(v).normalize().multiplyScalar(0.09), b = v.clone().cross(a), m = v.clone().multiplyScalar(valley + 0.05);
      if (a.length() < 0.01) continue;
      const c = ([[1, 0], [0, 1], [-1, 0], [0, -1]] as const).map(([s, t]): Vec => [x + m.x + a.x * s + b.x * t, centre + m.y + a.y * s + b.y * t, z + m.z + a.z * s + b.z * t]);
      sink.tone = [0.75, 0.52, 0.22];
      sink.face(paint, c, [v.x, v.y, v.z]);
    }
    sink.quiet = false;
  }
  sink.tone = [1, 1, 1];
};

/** A round observatory dome: ribbed white panels on a ring, with a raised shutter over the slit and a ladder beside it. */
export const slitDome = (o: { at: Pt; radius: number; foot: number; spring: number; slit: number; width?: number; past?: number; hatches?: readonly (readonly [bearing: number, up: number])[]; tone?: Tone }): Part => ({ sink }) => {
  const { at: [x, z], radius: R, foot, spring, slit, width = 1.35, past = 25, tone = [1.16, 1.16, 1.15] } = o;
  const rad = Math.PI / 180, around = sink.far ? 20 : 48, up = sink.far ? 5 : 12;
  const dir = (b: number, e: number): Vec => [Math.sin(b * rad) * Math.cos(e * rad), Math.sin(e * rad), -Math.cos(b * rad) * Math.cos(e * rad)];
  const on = (d: Vec, r: number): Vec => [x + d[0] * r, spring + d[1] * r, z + d[2] * r];
  sink.tone = tone;
  const lines: Vec[][] = [], normals: Vec[][] = [];
  // Bearings run against the clock so that the faces look outward.
  for (let j = 0; j <= up; j++) {
    lines.push([]); normals.push([]);
    for (let i = 0; i <= around; i++) {
      const d = dir((-i * 360) / around, (j * 90) / up);
      lines[j].push(on(d, R)); normals[j].push(d);
    }
  }
  sink.skin(paint, lines, normals);
  turnedShaft(sink, paint, [x, foot, z], [[0, R + 0.02], [spring - foot, R + 0.02]], around);
  turnedShaft(sink, paint, [x, spring - 0.2, z], [[0, R + 0.1], [0.16, R + 0.1], [0.16, R]], around);
  // The shutter runs from the ring over the top, `width` wide.
  const s: Vec = dir(slit, 0), side: Vec = [-s[2], 0, s[0]], end = 90 + past, bits = sink.far ? 5 : 16;
  const arch = (e: number, across: number, r: number): Vec => {
    const h = Math.sqrt(Math.max(0, r * r - across * across)), c = Math.cos(e * rad) * h;
    return [x + s[0] * c + side[0] * across, spring + Math.sin(e * rad) * h, z + s[2] * c + side[2] * across];
  };
  const out = (e: number): Vec => [s[0] * Math.cos(e * rad), Math.sin(e * rad), s[2] * Math.cos(e * rad)];
  const strip = (a: number, b: number, r: number, from: number, to: number, finish: Finish = paint) => {
    for (let i = 0; i < bits; i++) {
      const [e0, e1] = [from + ((to - from) * i) / bits, from + ((to - from) * (i + 1)) / bits];
      sink.face(finish, [arch(e0, a, r), arch(e0, b, r), arch(e1, b, r), arch(e1, a, r)], out((e0 + e1) / 2));
      if (!sink.far) for (const w of [a, b]) sink.face(finish, [arch(e0, w, r), arch(e1, w, r), arch(e1, w, R - 0.06), arch(e0, w, R - 0.06)], [side[0] * (w - (a + b) / 2), 0, side[2] * (w - (a + b) / 2)]);
    }
  };
  const h = width / 2;
  strip(-h, h, R + 0.13, 2, end);
  sink.face(paint, [arch(end, -h, R + 0.13), arch(end, h, R + 0.13), arch(end, h, R - 0.1), arch(end, -h, R - 0.1)], out(end + 90));
  if (!sink.far) {
    // Tracks on both sides run on down the back.
    for (const w of [-h - 0.06, h + 0.06]) strip(w - 0.05, w + 0.05, R + 0.2, 1, end + 30);
    // Dark gap where the shutter has slid back a little.
    sink.quiet = true;
    for (let i = 0; i < 24; i++) {
      const b = (i * 15 + slit + 7.5) % 360;
      if (Math.min(Math.abs(b - slit), 360 - Math.abs(b - slit)) < 14) continue;
      for (let j = 0; j < 8; j++) {
        const [e0, e1] = [j * 10, (j + 1) * 10], t = 0.03 / R / rad;
        const l = (e: number, k: number, r: number) => on(dir(b + (k * t) / Math.max(0.15, Math.cos(e * rad)), e), r);
        const mid = dir(b, e0 + 5);
        sink.tone = [0.93, 0.92, 0.88];
        sink.face(paint, [l(e0, -1, R + 0.025), l(e0, 1, R + 0.025), l(e1, 1, R + 0.025), l(e1, -1, R + 0.025)], mid);
      }
    }
    // Rungs of the ladder beside the shutter.
    sink.tone = [0.8, 0.8, 0.78];
    for (let e = 5; e < 86; e += 4) {
      const p = arch(e, h + 0.16, R + 0.16), q = arch(e, h + 0.56, R + 0.16), n = out(e), up1 = out(e + 90);
      const m = (v: Vec, k: number): Vec => [v[0] + up1[0] * k, v[1] + up1[1] * k, v[2] + up1[2] * k];
      sink.face(paint, [m(p, -0.018), m(q, -0.018), m(q, 0.018), m(p, 0.018)], n);
    }
    strip(h + 0.55, h + 0.6, R + 0.17, 3, 88);
    for (const [b, e] of o.hatches ?? []) {
      const c = on(dir(b, e), R + 0.03), n = dir(b, e), r: Vec = [Math.cos(b * rad), 0, Math.sin(b * rad)], v: Vec = [r[1] * n[2] - r[2] * n[1], r[2] * n[0] - r[0] * n[2], r[0] * n[1] - r[1] * n[0]];
      for (const [size, lift, shade] of [[0.42, 0, 0.8], [0.36, 0.03, 1.12]] as const) {
        sink.tone = [shade, shade, shade];
        sink.face(paint, ([[-1, -1.3], [1, -1.3], [1, 1.3], [-1, 1.3]] as const).map(([a, t]): Vec => [c[0] + n[0] * lift + (r[0] * a + v[0] * t) * size, c[1] + n[1] * lift + (r[1] * a + v[1] * t) * size, c[2] + n[2] * lift + (r[2] * a + v[2] * t) * size]), n);
      }
    }
    sink.quiet = false;
  }
  sink.tone = [1, 1, 1];
};

/** A painted board on two posts, or on a wall when `posts` is false. `y` is its lower edge. */
export const board = (o: { at: Pt; faces: number; y: number; wide: number; high: number; tone?: Tone; frame?: Finish; posts?: boolean; deep?: number }): Part => ({ sink, ground, low }) => {
  const { at: [x, z], faces, y, wide, high, tone = RED, frame = "black", posts = false, deep = 0.08 } = o;
  const f = facing(x, 0, z, faces), h = wide / 2;
  block(sink, frame, f, [-h, h], [y, y + high], [posts ? -deep : 0, deep], { back: posts });
  sink.tone = tone;
  for (const w of posts ? [deep + 0.012, -deep - 0.012] : [deep + 0.012])
    sink.face(paint, [f.at(-h + 0.06, y + 0.06, w), f.at(h - 0.06, y + 0.06, w), f.at(h - 0.06, y + high - 0.06, w), f.at(-h + 0.06, y + high - 0.06, w)], [f.nx * w, 0, f.nz * w]);
  sink.tone = [1, 1, 1];
  if (!posts) return;
  const g = ground(x, z);
  for (const s of [-1, 1]) block(sink, frame, f, [s * h - 0.05, s * h + 0.05], [g - 0.2, y + high + 0.05], [-0.05, 0.05], { back: true, bottom: false });
  low([[-h, -0.1], [h, -0.1], [h, 0.1], [-h, 0.1]].map(([u, w]): Pt => [f.at(u, 0, w)[0], f.at(u, 0, w)[2]]));
};

/** A low stone seat or planter wall with a slab on top. The top is level, or follows the ground when `top` is left out. */
export const seat = (o: { from: Pt; to: Pt; thick?: number; high?: number; top?: number; finish?: Finish; cap?: Finish }): Part => ({ sink, ground, low }) => {
  const { from: a, to: b, thick = 0.62, high = 0.5, finish = redSlabs, cap = "panels" } = o;
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), f = new Frame([a[0], 0, a[1]], -(b[1] - a[1]), b[0] - a[0]);
  const [ya, yb] = [ground(...a), ground(...b)], top = o.top ?? Math.max(ya, yb) + high, h = thick / 2;
  block(sink, finish, f, [0, long], [Math.min(ya, yb) - 0.4, top - 0.08], [-h, h], { back: true, bottom: false, top: false });
  block(sink, cap, f, [-0.05, long + 0.05], [top - 0.08, top], [-h - 0.05, h + 0.05], { back: true });
  low([[0, -h], [long, -h], [long, h], [0, h]].map(([u, w]): Pt => [f.at(u, 0, w)[0], f.at(u, 0, w)[2]]));
};

/** A solid with a flat top to stand on, such as a terrace or a stone seat. Its foot follows the ground down. */
export const slab = (o: { outline: readonly Pt[]; top: number; finish: Finish; paving?: Finish; /** Thickness of the slab on top. */ cap?: number; lip?: number; foot?: number; walk?: boolean }): Part => ({ sink, ground, step }) => {
  const { outline, top, finish, paving = "concrete", cap = 0.1, lip = 0.03 } = o, n = outline.length;
  const area = outline.reduce((s, [x, z], i) => s + x * outline[(i + 1) % n][1] - outline[(i + 1) % n][0] * z, 0), turn = area > 0 ? 1 : -1;
  const wide = shifted([outline[n - 1], ...outline, outline[0]], lip * -turn).slice(1, n + 1);
  const p = ([x, z]: Pt, y: number): Vec => [x, y, z];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, [a, b] = [outline[i], outline[j]], [c, d] = [wide[i], wide[j]];
    const out: Vec = [(b[1] - a[1]) * turn, 0, (a[0] - b[0]) * turn], foot = o.foot ?? Math.min(ground(...a), ground(...b)) - 0.4;
    sink.face(finish, [p(a, foot), p(b, foot), p(b, top - cap), p(a, top - cap)], out);
    sink.face(paving, [p(c, top - cap), p(d, top - cap), p(d, top), p(c, top)], out);
  }
  sink.face(paving, wide.map((q) => p(q, top)), [0, 1, 0]);
  if (o.walk !== false) step(outline, () => top);
};

/** A wall along a path whose top may slope, with a slab on it. Points are [x, top, z]. */
export const slopeWall = (o: { path: readonly (readonly [x: number, y: number, z: number])[]; thick: number; finish: Finish; cap?: Finish; high?: number; lip?: number; foot?: number; solid?: boolean }): Part => ({ sink, ground, low }) => {
  const { thick, finish, cap = "limestone", high = 0.13, lip = 0.05 } = o, h = thick / 2;
  const line = o.path.map(([x, , z]): Pt => [x, z]), sides = [-h, h, -h - lip, h + lip].map((by) => shifted(line, by));
  const foot = o.foot ?? Math.min(...line.map((q) => ground(...q))) - 0.4, last = line.length - 1;
  const at = (s: number, i: number, y: number): Vec => [sides[s][i][0], y, sides[s][i][1]];
  for (let i = 0; i < last; i++) {
    const [y0, y1] = [o.path[i][1], o.path[i + 1][1]], [dx, dz] = [line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]];
    [0, 1].forEach((s) => {
      const k = s ? 1 : -1, out: Vec = [-dz * k, 0, dx * k];
      sink.face(finish, [at(s, i, foot), at(s, i + 1, foot), at(s, i + 1, y1 - high), at(s, i, y0 - high)], out);
      sink.face(cap, [at(s + 2, i, y0 - high), at(s + 2, i + 1, y1 - high), at(s + 2, i + 1, y1), at(s + 2, i, y0)], out);
    });
    sink.face(cap, [at(2, i, y0), at(3, i, y0), at(3, i + 1, y1), at(2, i + 1, y1)], [0, 1, 0]);
    low([sides[0][i], sides[1][i], sides[1][i + 1], sides[0][i + 1]]);
  }
  for (const [i, j] of [[0, 1], [last, last - 1]]) {
    const out: Vec = [line[i][0] - line[j][0], 0, line[i][1] - line[j][1]], y = o.path[i][1];
    sink.face(finish, [at(0, i, foot), at(1, i, foot), at(1, i, y - high), at(0, i, y - high)], out);
    sink.face(cap, [at(2, i, y - high), at(3, i, y - high), at(3, i, y), at(2, i, y)], out);
  }
};

/** A sloping rail beside a stair: two pipes with short bars between them, on posts. Points are [x, floor, z]. */
export const ladderRail = (o: { path: readonly (readonly [x: number, y: number, z: number])[]; finish?: Finish }): Part => ({ sink }) => {
  if (sink.far) return;
  const { finish = "black" } = o, t = 0.022;
  for (let i = 1; i < o.path.length; i++) {
    const [a, b] = [o.path[i - 1], o.path[i]], long = Math.hypot(b[0] - a[0], b[2] - a[2]), f = new Frame([a[0], 0, a[2]], -(b[2] - a[2]), b[0] - a[0]);
    const y = (u: number) => a[1] + ((b[1] - a[1]) * u) / long;
    for (const h of [0.92, 0.72]) {
      for (const w of [-t, t]) sink.face(finish, [f.at(0, y(0) + h - t, w), f.at(long, y(long) + h - t, w), f.at(long, y(long) + h + t, w), f.at(0, y(0) + h + t, w)], [f.nx * w, 0, f.nz * w]);
      sink.face(finish, [f.at(0, y(0) + h + t, -t), f.at(long, y(long) + h + t, -t), f.at(long, y(long) + h + t, t), f.at(0, y(0) + h + t, t)], [0, 1, 0]);
    }
    const posts = Math.max(1, Math.round(long / 1.5)), bars = Math.max(posts, Math.round(long / 0.3));
    for (let k = 0; k <= posts; k++) { const u = (long * k) / posts; block(sink, finish, f, [u - t, u + t], [y(u) - 0.05, y(u) + 0.9], [-t, t], { back: true, top: false, bottom: false }); }
    sink.quiet = true;
    for (let k = 1; k < bars; k++) { const u = (long * k) / bars; block(sink, finish, f, [u - 0.009, u + 0.009], [y(u) + 0.72, y(u) + 0.92], [-0.009, 0.009], { back: true, top: false, bottom: false }); }
    sink.quiet = false;
  }
};

/** Rose and cream slabs, longer and lighter than those by Regent Drive, as on the Wolf Law Building (2006). */
export const lawStone = blocks({
  high: 0.105, long: 0.52, gap: 0.019, rough: 1.15, vary: 0.22, broken: true, joint: [0.1, 0.06, 0.045],
  mix: [{ color: [0.49, 0.315, 0.225], share: 5 }, { color: [0.36, 0.195, 0.14], share: 3 }, { color: [0.57, 0.41, 0.29], share: 2.4 }, { color: [0.64, 0.54, 0.41], share: 1.4 }],
});
/** The same stone set upright, for the flat arches over windows. */
export const lawUprights = blocks({
  high: 60, long: 0.1, gap: 0.012, rough: 0.6, vary: 0.2, joint: [0.12, 0.075, 0.055],
  mix: [{ color: [0.5, 0.34, 0.245], share: 5 }, { color: [0.4, 0.23, 0.17], share: 2 }, { color: [0.58, 0.44, 0.32], share: 2 }],
});
/** A round pier or drum in flat stone facets, so that the courses keep their size. */
export const drum = (o: { at: Pt; radius: number; top: number; finish: Finish; cap?: Finish; sides?: number }): Part => ({ sink, ground, low }) => {
  const { at: [x, z], radius, top, finish, cap = finish, sides = 16 } = o, n = sink.far ? 8 : sides, foot = ground(x, z) - 0.4, high = 0.14;
  const p = (i: number, r: number, y: number): Vec => [x + Math.cos((i / n) * 2 * Math.PI) * r, y, z + Math.sin((i / n) * 2 * Math.PI) * r];
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * 2 * Math.PI, out: Vec = [Math.cos(a), 0, Math.sin(a)];
    sink.face(finish, [p(i, radius, foot), p(i + 1, radius, foot), p(i + 1, radius, top - high), p(i, radius, top - high)], out);
    sink.face(cap, [p(i, radius + 0.07, top - high), p(i + 1, radius + 0.07, top - high), p(i + 1, radius + 0.07, top), p(i, radius + 0.07, top)], out);
  }
  sink.face(cap, Array.from({ length: n }, (_, i) => p(i, radius + 0.07, top)), [0, 1, 0]);
  low(Array.from({ length: 12 }, (_, i): Pt => [x + Math.cos((i / 12) * 2 * Math.PI) * radius, z + Math.sin((i / 12) * 2 * Math.PI) * radius]));
};

const GLYPHS: Record<string, readonly (readonly [number, number, number, number])[]> = {
  A: [[0, 0, 0.35, 1], [0.35, 1, 0.7, 0], [0.14, 0.35, 0.56, 0.35]], B: [[0, 0, 0, 1], [0, 1, 0.45, 0.95], [0.45, 0.95, 0.45, 0.55], [0, 0.52, 0.55, 0.52], [0.55, 0.52, 0.55, 0.05], [0, 0, 0.55, 0.05]],
  D: [[0, 0, 0, 1], [0, 1, 0.5, 0.85], [0.5, 0.85, 0.62, 0.5], [0.62, 0.5, 0.5, 0.15], [0.5, 0.15, 0, 0]], F: [[0, 0, 0, 1], [0, 1, 0.5, 1], [0, 0.52, 0.42, 0.52]],
  G: [[0.62, 0.85, 0.35, 1], [0.35, 1, 0.05, 0.75], [0.05, 0.75, 0.05, 0.25], [0.05, 0.25, 0.35, 0], [0.35, 0, 0.65, 0.12], [0.65, 0.12, 0.65, 0.45]], I: [[0, 0, 0, 1]], L: [[0, 0, 0, 1], [0, 0, 0.5, 0]],
  N: [[0, 0, 0, 1], [0, 1, 0.6, 0], [0.6, 0, 0.6, 1]], O: [[0.35, 0, 0.05, 0.3], [0.05, 0.3, 0.05, 0.7], [0.05, 0.7, 0.35, 1], [0.35, 1, 0.68, 0.7], [0.68, 0.7, 0.68, 0.3], [0.68, 0.3, 0.35, 0]],
  U: [[0, 1, 0, 0.25], [0, 0.25, 0.3, 0], [0.3, 0, 0.6, 0.25], [0.6, 0.25, 0.6, 1]], W: [[0, 1, 0.22, 0], [0.22, 0, 0.45, 0.8], [0.45, 0.8, 0.68, 0], [0.68, 0, 0.9, 1]],
};
/** Cut letters on a wall, drawn as thin strokes. `at` is the middle and `y` the foot of the line. */
export const letters = (o: { text: string; at: Pt; faces: number; y: number; high: number; out?: number; tone?: Tone }): Part => ({ sink }) => {
  if (sink.far) return;
  const { text, at: [x, z], faces, y, high, out = 0.02, tone = SAND } = o, f = facing(x, 0, z, faces), gap = 0.24;
  const wide = (c: string) => (c === " " ? 0.45 : Math.max(0.12, ...GLYPHS[c].flatMap(([a, , b]) => [a, b])));
  let u = (-high * [...text].reduce((s, c) => s + wide(c) + gap, -gap)) / 2;
  sink.tone = tone; sink.quiet = true;
  for (const c of text) {
    for (const [a, b, d, e] of GLYPHS[c] ?? []) {
      const l = Math.hypot(d - a, e - b), t = 0.055, nx = (-(e - b) / l) * t, ny = ((d - a) / l) * t;
      const p = (s: number, v: number) => f.at(u + s * high, y + v * high, out);
      sink.face(paint, [p(a + nx, b + ny), p(d + nx, e + ny), p(d - nx, e - ny), p(a - nx, b - ny)], [f.nx, 0, f.nz]);
    }
    u += (wide(c) + gap) * high;
  }
  sink.tone = WHITE; sink.quiet = false;
};

/** A yellow glass lantern on a wall bracket under a pointed metal hood. `y` is the foot of the glass. */
export const lantern = (o: { at: Pt; faces: number; y: number }): Part => ({ sink }) => {
  if (sink.far) return;
  const f = facing(o.at[0], 0, o.at[1], o.faces), g = f.shift(0, 0, 0.36), { y } = o, [lx, ly, lz] = g.at(0, y + 0.36, 0);
  lit.lamps.push({ x: lx, y: ly, z: lz, style: "wall" });
  sink.tone = [1.25, 1.02, 0.1];
  block(sink, paint, g, [-0.2, 0.2], [y, y + 0.72], [-0.2, 0.2], { back: true });
  sink.tone = WHITE;
  for (const h of [y - 0.05, y + 0.1]) block(sink, "black", g, [-0.215, 0.215], [h, h + 0.035], [-0.215, 0.215], { back: true });
  const p = (u: number, w: number) => g.at(u, y + 0.72, w), tip = g.at(0, y + 1.2, 0), c = ([[-0.25, 0.25], [0.25, 0.25], [0.25, -0.25], [-0.25, -0.25]] as const).map(([u, w]) => p(u, w));
  for (let i = 0; i < 4; i++) sink.face("steel", [c[i], c[(i + 1) % 4], tip], [tip[0] - g.at(0, 0, 0)[0], 0.5, 0]);
  block(sink, "steel", f, [-0.025, 0.025], [y + 1.18, y + 1.24], [0, 0.4], { back: true });
};

// The Kittredge residence halls of 1963: bays of buff ashlar with small black windows, deep recesses with wide ones,
// long black clerestories, and white slatted bridges over open passages. Heights are scene heights.
const sash = { kind: "sash", finish: "black", frame: 0.06 } as const;
/** Places along a wall that runs with x or z, given as scene coordinates. */
export const spots = (axis: "x" | "z", list: readonly number[]): At => beside(...list.map((v) => (axis === "x" ? [v, 0] : [0, v]) as [number, number]));
export const roomWindow = punched({ w: 0.9, h: 1.1, deep: 0.14, surround: null, sill: null, fill: { ...sash, lights: [2, 1] } });
/** A rail with pickets along a frame, at `y` and `w` metres in front. */
const guard = (sink: Sink, f: Frame, u0: number, u1: number, y: number, w: number) => {
  block(sink, "black", f, [u0, u1], [y + 0.98, y + 1.04], [w - 0.03, w + 0.03], { back: true });
  sink.quiet = true;
  block(sink, "black", f, [u0, u1], [y + 0.1, y + 0.13], [w - 0.012, w + 0.012], { back: true });
  const n = Math.round((u1 - u0) / 0.14);
  for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; block(sink, "black", f, [u - 0.009, u + 0.009], [y + 0.13, y + 0.98], [w - 0.009, w + 0.009], { back: true, top: false, bottom: false }); }
  sink.quiet = false;
};
type Side = { faces: number; plane: number; sills: readonly number[]; small?: readonly number[]; recess?: readonly number[]; balcony?: readonly number[]; foot: number; top: number; wide?: number; buried?: (v: number, sill: number) => boolean };
type Wing = { name: string; at: readonly [west: number, east: number, north: number, south: number]; planes: readonly ScanPlane[]; faces?: FaceSpec[]; edges?: object } & Partial<Omit<Mass, "outline" | "roof" | "faces" | "name">>;
/** Building blocks for one residence hall. `parts` collects what the sides and gables add in front of or behind their walls. */
export const residence = (floor: number) => {
  const parts: Part[] = [], up = (y: number) => y - floor;
  const wing = ({ name, at: [w, e, n, s], planes, edges, ...rest }: Wing): Mass => ({ name, outline: [[w, n], [e, n], [e, s], [w, s]], roof: { kind: "planes", planes, ...whiteEaves, ...edges }, ...rest });
  /** A roof raised above the middle of a wing: a black clerestory between stone ends. */
  const raised = (o: Omit<Wing, "faces"> & { along: "x" | "z"; glass: readonly [number, number]; sill: number; h?: number }): Mass => {
    const { along, glass: [a, b], sill, h = 0.75, ...rest } = o, [w, e, n, s] = o.at, v = along === "x" ? [w, e] : [n, s];
    return wing({ ...rest, faces: [{ on: along === "x" ? ["n", "s"] : ["e", "w"], bases: [{ to: up(sill - 0.06), finish: "black", out: 0.02 }], rows: [clerestory(along, Math.max(a, v[0] + 0.4), Math.min(b, v[1] - 0.4), up(sill), h)] }] });
  };
  /**
   * Windows of one side. `plane` is the wall and `faces` its bearing; the lists are scene x or z. `sills` are the storeys
   * from the top down, and `buried` says which windows lie below the ground. A recess runs from `foot` to `top`, one metre
   * deep. A balcony is a wider recess with a glazed door at its left.
   */
  const side = (o: Side): Row[] => {
    const { faces, plane, sills, small = [], recess = [], balcony = [], foot, top, wide = 2, buried = () => false } = o, axis = faces % 180 ? "z" : "x", deep = 1, broad = 3.7;
    const rows: Row[] = sills.flatMap((s) => { const list = small.filter((v) => !buried(v, s)); return list.length ? [row(up(s), spots(axis, list), roomWindow)] : []; });
    for (const [list, w] of [[recess, wide], [balcony, broad]] as const)
      if (list.length) rows.push({ ...row(up(foot), spots(axis, list), panel({ w, h: top - foot, deep, surround: null, sill: null, fill: { kind: "blind", finish: kittredgeStone } })), far: false });
    if (recess.length + balcony.length) parts.push(({ sink }) => {
      for (const v of [...recess, ...balcony]) {
        const open = balcony.includes(v), f = axis === "x" ? facing(v, 0, plane, faces) : facing(plane, 0, v, faces), h = (open ? broad : wide) / 2, back = sink.far ? 0.03 : -deep + 0.08;
        const l = -h + 0.03, r = open ? l + 1.95 : h - 0.03;
        sills.forEach((s, i) => {
          if (buried(v, s)) return;
          const door = open && i === 0, y = door ? s - 0.95 : s - 0.08, t = Math.min(top - 0.06, s + 1.16), n = door ? 2 : 3;
          if (sink.far) { sink.face("black", [f.at(l, y, back), f.at(r, y, back), f.at(r, t, back), f.at(l, t, back)]); return; }
          block(sink, "black", f, [l, r], [y, t], [-deep, back], { bottom: false });
          for (let k = 0; k < n; k++) {
            const a = l + 0.08 + ((r - l - 0.08) * k) / n, b = a + (r - l - 0.08) / n - 0.08;
            sink.face("glass", [f.at(a, y + 0.1, back + 0.02), f.at(b, y + 0.1, back + 0.02), f.at(b, t - 0.09, back + 0.02), f.at(a, t - 0.09, back + 0.02)]);
          }
          if (door) { block(sink, "black", f, [-h, h], [y - 0.24, y - 0.04], [-deep, 0.06]); guard(sink, f, -h + 0.03, h - 0.03, y - 0.04, 0.02); }
        });
      }
    });
    return rows;
  };
  /** The end of a wing: a glazed door onto a balcony at `y`, and a door with two side lights under it. */
  const gable = (o: { faces: number; plane: number; at: number; y?: number; door?: number }): Row[] => {
    const { faces, plane, at, y, door } = o, axis = faces % 180 ? "z" : "x", rows: Row[] = [];
    if (y !== undefined) {
      rows.push(row(up(y + 0.05), spots(axis, [at]), storefront({ w: 2.3, h: 2.1, cols: 2, deep: 0.8, stone: 0.08, stoneFinish: "black", surround: null, fill: { ...sash, lights: [1, 1] } })));
      parts.push(({ sink }) => {
        const f = axis === "x" ? facing(at, 0, plane, faces) : facing(plane, 0, at, faces);
        block(sink, "concrete", f, [-1.8, 1.8], [y - 0.16, y], [0, 1.25]);
        if (sink.far) return;
        guard(sink, f, -1.76, 1.76, y, 1.2);
        for (const u of [-1.76, 1.76]) guard(sink, facing(...f.at(u, 0, 0.6), faces + 90 * Math.sign(u)), -0.58, 0.58, y, 0);
      });
    }
    if (door !== undefined) rows.push(row(up(door), spots(axis, [at]), glassDoors({ w: 1.1, h: 2.2, deep: 0.35, surround: null, doors: { leaves: 1, leaf: 2.1, finish: "black" } })), row(up(door + 0.9), spots(axis, [at - 1.35, at + 1.35]), roomWindow));
    return rows;
  };
  return { parts, up, wing, raised, side, gable };
};
/** A long row of black windows under a raised roof, from `from` to `to`. */
export const clerestory = (axis: "x" | "z", from: number, to: number, sill: number, h: number): Row =>
  row(sill, spots(axis, [(from + to) / 2]), curtain({ w: Math.abs(to - from), h, cols: Math.max(2, Math.round(Math.abs(to - from) / 1.35)), rows: 1, stone: 0.07, deep: 0.1, stoneFinish: "black", fill: { ...sash, frame: 0.03 } }));
/** A bridge between wings: a white floor band, then upright white slats before dark glass. The passage below stays open. */
export const slatBridge = (o: { name: string; at: readonly [west: number, east: number, north: number, south: number]; planes: readonly ScanPlane[]; along: "x" | "z"; clear: readonly [number, number]; under: number; sill: number; head: number; floor: number; edges?: object }): Mass => {
  const { name, at: [w, e, n, s], planes, along, clear: [a, b], under, sill, head, floor, edges } = o, long = b - a - 0.3;
  return {
    name, outline: [[w, n], [e, n], [e, s], [w, s]], foot: under, soffit: "concrete", walls: paint, roof: { kind: "planes", planes, ...whiteEaves, over: 0.5, ...edges },
    faces: [{ on: along === "x" ? ["n", "s"] : ["e", "w"], rows: [row(sill - floor, spots(along, [(a + b) / 2]), curtain({ w: long, h: head - sill, cols: Math.round(long / 0.51), rows: 1, stone: 0.13, deep: 0.28, stoneFinish: paint, fill: { ...sash, frame: 0.02, lights: [1, 1] } }))] }],
  };
};
/** A stone chimney with a slab on top and dark openings under it. */
export const stack = (o: { at: readonly [west: number, east: number, north: number, south: number]; foot: number; top: number }): Part => ({ sink }) => {
  const { at: [w, e, n, s], foot, top } = o, f = facing((w + e) / 2, 0, (n + s) / 2, 180), u = (e - w) / 2, d = (s - n) / 2;
  block(sink, kittredgeStone, f, [-u, u], [foot, top - 0.14], [-d, d], { back: true, bottom: false, top: false });
  block(sink, "limestone", f, [-u - 0.09, u + 0.09], [top - 0.14, top], [-d - 0.09, d + 0.09], { back: true });
  if (sink.far) return;
  for (const side of [90, 270]) { const g = facing(side === 90 ? e : w, 0, (n + s) / 2, side); for (const v of [-d * 0.42, d * 0.42]) block(sink, "dark", g, [v - 0.16, v + 0.16], [top - 0.72, top - 0.22], [0, 0.01], { bottom: false, left: false, right: false, top: false }); }
};
