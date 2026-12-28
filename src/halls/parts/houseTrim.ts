import { block, Frame, stucco, type Finish, type Pt, type Sink, type Vec } from "../../kit/index.ts";

// Mouldings, flat brick arches, shutters and raised letters for the brick chapter houses on University Hill.

/** Points of a moulding from the bottom up: [metres out from the wall, height]. */
export type Profile = readonly (readonly [out: number, y: number])[];

/** Unit way out of each stretch of a line that runs left to right as seen from outside. */
const outs = (path: readonly Pt[]) => path.slice(1).map(([bx, bz], i): Pt => {
  const [ax, az] = path[i], long = Math.hypot(bx - ax, bz - az);
  return [-(bz - az) / long, (bx - ax) / long];
});

/** Pulls a moulding along walls and turns its corners. `path` holds map points, left to right as seen from outside, and heights are
 * scene heights. */
export function moulding(sink: Sink, finish: Finish, path: readonly Pt[], profile: Profile) {
  const ways = outs(path);
  const lines = profile.map(([out, y]) => path.map(([x, z], i): Vec => {
    const p = ways[Math.max(0, i - 1)], q = ways[Math.min(ways.length - 1, i)], k = out / (1 + p[0] * q[0] + p[1] * q[1]);
    return [x + (p[0] + q[0]) * k, y, z + (p[1] + q[1]) * k];
  }));
  for (let j = 1; j < lines.length; j++)
    for (let i = 1; i < path.length; i++) sink.face(finish, [lines[j - 1][i - 1], lines[j - 1][i], lines[j][i], lines[j][i - 1]]);
}

/** A row of dentils on the same path. `out` runs from the back of a tooth to its face. */
export function dentils(sink: Sink, finish: Finish, path: readonly Pt[], [y0, y1]: Pt, out: Pt, gap = 0.12) {
  if (sink.far) return;
  sink.quiet = true;
  outs(path).forEach(([nx, nz], i) => {
    const [ax, az] = path[i], long = Math.hypot(path[i + 1][0] - ax, path[i + 1][1] - az), f = new Frame([ax, 0, az], nx, nz);
    for (let n = Math.floor((long - gap / 2) / gap), k = 0; k <= n; k++) {
      const u = (long - n * gap) / 2 + k * gap, t = gap * 0.29;
      block(sink, finish, f, [u - t, u + t], [y0, y1], out, { top: false });
    }
  });
  sink.quiet = false;
}

/** Bricks and stones of an arch differ in tone, not in finish. */
const cut = stucco([0.52, 0.46, 0.365], { coarse: 0.35, worn: 0.6 });
const shade = (k: number, tone: Vec): Vec => [tone[0] * k, tone[1] * k, tone[2] * k];

/** A flat arch of splayed bricks with a stone at each end and a keystone. The frame stands in the middle of the wall face, at the
 * top of the casing. `half` is the half width of the opening there. */
export function jackArch(sink: Sink, f: Frame, half: number, high = 0.31, brick: Vec = [0.42, 0.17, 0.12]) {
  const lean = 0.27;
  const at = (u: number, v: number, w: number) => f.at(u * (1 + (lean * v) / half), v, w);
  const piece = (a: number, b: number, v0: number, v1: number, w: number) => {
    const ring = [[a, v0], [b, v0], [b, v1], [a, v1]] as const;
    sink.face(cut, ring.map(([u, v]) => at(u, v, w)), f.out);
    if (w > 0.01) ring.forEach(([u, v], i) => {
      const [p, q] = ring[(i + 1) % 4];
      sink.face(cut, [at(u, v, w), at(u, v, 0), at(p, q, 0), at(p, q, w)]);
    });
  };
  const end = 0.17, key = 0.1;
  if (!sink.far) {
    sink.quiet = true;
    sink.tone = [0.8, 0.72, 0.64];
    for (const s of [-1, 1]) {
      sink.tone = [0.8, 0.72, 0.64];
      piece(...([s * key, s * (half + 0.01 - end)].sort((a, b) => a - b) as [number, number]), 0, high, 0.003);
      const room = half - end - key, n = Math.max(3, Math.round(room / 0.076));
      for (let i = 0; i < n; i++) {
        const a = key + (room * (i + 0.07)) / n, b = key + (room * (i + 0.93)) / n, split = i % 2 ? 0.62 : 0.36;
        for (const [v0, v1, k] of [[0, high * split - 0.005, i], [high * split + 0.005, high, i + 31]]) {
          sink.tone = shade(0.86 + 0.3 * Math.abs(Math.sin(k * 7.68 + half)), brick);
          piece(...([s * a, s * b].sort((p, q) => p - q) as [number, number]), v0, v1, 0.006);
        }
      }
    }
    sink.quiet = false;
  }
  sink.tone = [1, 1, 1];
  const face = sink.far ? 0.005 : 0.022;
  piece(-half - 0.02, -half - 0.02 + end, 0, high, face);
  piece(half + 0.02 - end, half + 0.02, 0, high, face);
  piece(-key, key, -0.004, high + 0.07, face + 0.012);
}

/** One shutter, flat on the wall. A plain panel with a cut-out sits over the slats. The frame stands at its foot, in the middle. */
export function shutter(sink: Sink, finish: Finish, f: Frame, wide: number, high: number, o: { panel?: number; cutOut?: readonly Pt[]; behind?: Finish } = {}) {
  const h = wide / 2, panel = o.panel ?? 0, face = 0.045, edge = 0.055;
  if (sink.far) return sink.face(finish, [f.at(-h, 0, 0.02), f.at(h, 0, 0.02), f.at(h, high, 0.02), f.at(-h, high, 0.02)], f.out);
  block(sink, finish, f, [-h, h], [0, high], [0, 0.022]);
  sink.quiet = true;
  for (const s of [-1, 1]) block(sink, finish, f, [s < 0 ? -h : h - edge, s < 0 ? -h + edge : h], [0, high], [0.022, face], { bottom: false });
  const inner = h - edge, sides = { left: false, right: false };
  const top = high - panel;
  for (const [a, b] of [[0, 0.09], [high - 0.06, high], ...(panel ? [[top - 0.03, top + 0.03]] : [])]) block(sink, finish, f, [-inner, inner], [a, b], [0.022, face - 0.002], sides);
  const slats = Math.round((top - 0.12) / 0.045);
  for (let i = 0; i < slats; i++) {
    const v = 0.09 + ((top - 0.12) * i) / slats, rise = (top - 0.12) / slats;
    sink.face(finish, [f.at(-inner, v, face - 0.006), f.at(inner, v, face - 0.006), f.at(inner, v + rise * 1.15, 0.023), f.at(-inner, v + rise * 1.15, 0.023)]);
  }
  if (panel) {
    block(sink, finish, f, [-inner + 0.03, inner - 0.03], [top + 0.06, high - 0.09], [0.022, 0.034], { bottom: false });
    if (o.cutOut && o.behind) sink.face(o.behind, o.cutOut.map(([u, v]) => f.at(u, (top + high) / 2 - 0.02 + v, 0.036)), f.out);
  }
  sink.quiet = false;
}

/** Letters and figures cut from flat pieces, each a convex outline in a box one high. */
const stem = (u: number, wide = 0.16): Pt[][] => [
  [[u, 0], [u + wide, 0], [u + wide, 1], [u, 1]],
  [[u - 0.09, 0], [u + wide + 0.09, 0], [u + wide + 0.09, 0.05], [u - 0.09, 0.05]], [[u - 0.09, 0.95], [u + wide + 0.09, 0.95], [u + wide + 0.09, 1], [u - 0.09, 1]],
];
const ring = (x: number, y: number, r: number, from: number, to: number, t = 0.13, stretch = 1): Pt[][] => {
  const n = Math.max(3, Math.round(Math.abs(to - from) / 24)), p = (i: number, d: number): Pt => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    return [x + Math.sin(a) * (r - d), y + Math.cos(a) * (r * stretch - d)];
  };
  return Array.from({ length: n }, (_, i) => [p(i, 0), p(i + 1, 0), p(i + 1, t), p(i, t)]);
};
const glyphs: Record<string, readonly [wide: number, ...pieces: Pt[][]]> = {
  "\u039a": [0.98, ...stem(0.1), [[0.26, 0.4], [0.7, 0.96], [0.79, 0.96], [0.34, 0.36]], [[0.4, 0.53], [0.74, 0], [0.94, 0], [0.5, 0.65]], [[0.62, 0.95], [0.93, 0.95], [0.93, 1], [0.62, 1]], [[0.67, 0], [1, 0], [1, 0.05], [0.67, 0.05]]],
  "\u0393": [0.8, ...stem(0.1), [[0.26, 0.94], [0.8, 0.94], [0.8, 1], [0.26, 1]], [[0.75, 0.72], [0.8, 0.72], [0.8, 0.94], [0.7, 0.94]]],
  "\u03a6": [0.92, ...stem(0.38), ...ring(0.46, 0.5, 0.44, 0, 360, 0.11, 0.75)],
  "\u0392": [0.76, ...stem(0.1), ...ring(0.4, 0.745, 0.255, 0, 180, 0.1), ...ring(0.42, 0.265, 0.29, 0, 180, 0.12, 0.93),
    [[0.26, 0.95], [0.4, 0.95], [0.4, 1], [0.26, 1]], [[0.26, 0.49], [0.42, 0.49], [0.42, 0.54], [0.26, 0.54]], [[0.26, 0], [0.42, 0], [0.42, 0.05], [0.26, 0.05]]],
  "1": [0.34, [[0.16, 0], [0.32, 0], [0.32, 1], [0.16, 1]], [[0, 0.72], [0.16, 0.8], [0.16, 1], [0, 0.88]]],
  "3": [0.56, ...ring(0.27, 0.74, 0.26, -70, 170), ...ring(0.27, 0.28, 0.28, 10, 250)],
  "4": [0.62, [[0.36, 0], [0.5, 0], [0.5, 1], [0.36, 1]], [[0, 0.24], [0.62, 0.24], [0.62, 0.36], [0, 0.36]], [[0, 0.36], [0.14, 0.36], [0.42, 1], [0.36, 1]]],
  "5": [0.58, [[0.06, 0.86], [0.54, 0.86], [0.54, 1], [0.06, 1]], [[0.04, 0.5], [0.17, 0.5], [0.19, 0.86], [0.06, 0.86]], ...ring(0.27, 0.32, 0.31, -60, 230)],
  "9": [0.6, ...ring(0.29, 0.68, 0.29, 0, 360, 0.13, 1.1), ...ring(0.29, 0.34, 0.29, 90, 230, 0.13, 1.17), [[0.45, 0.34], [0.58, 0.34], [0.58, 0.7], [0.45, 0.7]]],
};
/** Raised characters centred on the frame, which stands at their foot. */
export function raised(sink: Sink, finish: Finish, f: Frame, text: string, high: number, { out = 0.03, gap = 0.12, tone = [1, 1, 1] }: { out?: number; gap?: number; tone?: Vec } = {}) {
  if (sink.far) return;
  const list = [...text].map((c) => glyphs[c]);
  let pen = -(list.reduce((sum, [wide]) => sum + wide + gap, -gap) * high) / 2;
  sink.quiet = true;
  sink.tone = tone;
  for (const [wide, ...pieces] of list) {
    for (const piece of pieces) {
      const at = (i: number, w: number) => f.at(pen + piece[i % piece.length][0] * high, piece[i % piece.length][1] * high, w);
      sink.face(finish, piece.map((_, i) => at(i, out)), f.out);
      const middle = piece.reduce<Pt>(([u, v], [p, q]) => [u + p / piece.length, v + q / piece.length], [0, 0]);
      piece.forEach(([u, v], i) => {
        const [p, q] = piece[(i + 1) % piece.length], a = (u + p) / 2 - middle[0], b = (v + q) / 2 - middle[1];
        sink.face(finish, [at(i, out), at(i, 0), at(i + 1, 0), at(i + 1, out)], [f.right[0] * a, b, f.right[2] * a]);
      });
    }
    pen += (wide + gap) * high;
  }
  sink.tone = [1, 1, 1];
  sink.quiet = false;
}

