import { IcosahedronGeometry, Vector3 } from "three";
import { block, blocks, facing, Frame, type Finish, type Part, type Pt, type Vec } from "../kit/index.ts";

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
