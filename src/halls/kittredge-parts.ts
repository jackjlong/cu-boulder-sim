import { IcosahedronGeometry, Vector3 } from "three";
import { block, blocks, facing, Frame, turnedShaft, type Edges, type Finish, type Part, type Pt, type Vec } from "../kit/index.ts";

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
/** The buff and pink ashlar of the 1960s to 1980s halls around Kittredge pond. */
export const kittredgeStone = blocks({
  high: 0.17, long: 0.48, gap: 0.016, rough: 0.75, vary: 0.13, broken: true, joint: [0.3, 0.235, 0.17],
  mix: [{ color: [0.53, 0.405, 0.28], share: 5 }, { color: [0.6, 0.49, 0.355], share: 3 }, { color: [0.44, 0.255, 0.18], share: 0.9 }, { color: [0.51, 0.345, 0.25], share: 1.6 }, { color: [0.55, 0.45, 0.275], share: 1 }],
});
/** Rose and tan ashlar in thinner courses, as on Kittredge Central (2013). */
export const centralStone = blocks({
  high: 0.13, long: 0.52, gap: 0.013, rough: 0.7, vary: 0.13, broken: true, joint: [0.27, 0.2, 0.155],
  mix: [{ color: [0.47, 0.315, 0.23], share: 5 }, { color: [0.4, 0.235, 0.17], share: 3 }, { color: [0.54, 0.4, 0.295], share: 2.4 }, { color: [0.33, 0.175, 0.13], share: 1.1 }],
});
/** Tile roofs of the Kittredge halls: deep eaves with a white board and brown soffits. */
export const whiteEaves = { over: 0.95, overRake: 1, thick: 0.34, edge: paint, soffit: "boarding", gutter: "copper", caps: "tiles" } as const satisfies Partial<Edges>;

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
