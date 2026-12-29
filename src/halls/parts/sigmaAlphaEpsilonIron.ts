import { block, type Frame, type Pt, type Sink, type Vec } from "../../kit/index.ts";
import { arches } from "./sigmaAlphaEpsilonFront.ts";
import { front, iron, northwest, rear } from "./sigmaAlphaEpsilonTrim.ts";

// The ironwork of 1005 Broadway. The scan holds the landings of both fire escapes, and the northwest photograph their
// stairs, the two little balconies and the guards before the arched windows.

/** A thin square bar through a list of points. */
export function rod(sink: Sink, points: readonly Vec[], r = 0.01, finish = iron) {
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]], [x, y, z] = b.map((v, k) => v - a[k]), flat = Math.hypot(x, z), long = Math.hypot(flat, y) || 1;
    const side: Vec = flat < 1e-4 ? [1, 0, 0] : [-z / flat, 0, x / flat], up: Vec = flat < 1e-4 ? [0, 0, 1] : [(-x * y) / (flat * long), flat / long, (-z * y) / (flat * long)];
    const at = (p: Vec, s: number, t: number): Vec => [0, 1, 2].map((k) => p[k] + (side[k] * s + up[k] * t) * r) as unknown as Vec;
    const rim = [[-1, -1], [1, -1], [1, 1], [-1, 1]], out = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    for (let k = 0; k < 4; k++) {
      const [p, q] = [rim[k], rim[(k + 1) % 4]], n = [0, 1, 2].map((c) => side[c] * out[k][0] + up[c] * out[k][1]) as unknown as Vec;
      sink.face(finish, [at(a, p[0], p[1]), at(a, q[0], q[1]), at(b, q[0], q[1]), at(b, p[0], p[1])], n);
    }
  }
}

/** A shallow balcony of curled bars under a window. */
function balcony(sink: Sink, f: Frame) {
  const half = 0.77, deep = 0.32, y = 13.34;
  block(sink, iron, f, [-half, half], [y - 0.03, y + 0.02], [0, deep]);
  if (sink.far) return block(sink, iron, f, [-half, half], [y + 0.36, y + 0.44], [deep - 0.06, deep]);
  sink.quiet = true;
  const curl = [[0, 0.02], [0.055, 0.09], [0.06, 0.19], [0.02, 0.33], [-0.02, 0.44], [0.005, 0.51], [0.05, 0.525], [0.07, 0.49], [0.045, 0.465]] as const;
  for (let i = 0; i <= 11; i++) { const u = -half + 0.03 + (i * (2 * half - 0.06)) / 11; rod(sink, curl.map(([w, v]) => f.at(u, y + v, deep - 0.03 + w)), 0.0085); }
  for (const s of [-1, 1]) for (const w of [0.07, 0.18]) rod(sink, curl.map(([d, v]) => f.at(s * (half - 0.03 + d), y + v, w)), 0.0085);
  sink.quiet = false;
  const rail = y + 0.42, u = half - 0.05;
  rod(sink, [f.at(-u, rail, 0), f.at(-u, rail, deep - 0.05), f.at(u, rail, deep - 0.05), f.at(u, rail, 0)], 0.014);
  // Three scrolled brackets.
  for (const x of [-half + 0.04, 0, half - 0.04]) {
    block(sink, iron, f, [x - 0.02, x + 0.02], [y - 0.3, y - 0.03], [0, 0.03]);
    rod(sink, [f.at(x, y - 0.29, 0.03), f.at(x, y - 0.2, 0.07), f.at(x, y - 0.11, 0.15), f.at(x, y - 0.05, 0.28)], 0.013);
    rod(sink, Array.from({ length: 8 }, (_, i) => f.at(x, y - 0.1 + Math.sin(i) * 0.04, 0.08 + Math.cos(i) * 0.04)), 0.008);
  }
}

/** The bulging guard in front of an arched window. */
function guard(sink: Sink, f: Frame) {
  const half = 1.17, top = 9.63, low = 9.46, w = 0.21;
  const rail = (v: number, r: number, out = w) => rod(sink, [f.at(-half, v, 0), f.at(-half, v, out), f.at(half, v, out), f.at(half, v, 0)], r);
  rail(top, 0.016);
  rail(low, 0.011);
  rail(8.88, 0.013, 0.29);
  if (sink.far) return;
  sink.quiet = true;
  const n = 15, step = (2 * half) / n;
  for (let i = 0; i < n; i++) {
    const u = -half + step * (i + 0.5), s = i % 2 ? 1 : -1;
    rod(sink, Array.from({ length: 9 }, (_, k) => { const a = k * 0.85, r = 0.07 - k * 0.006; return f.at(u + s * Math.cos(a) * r, (top + low) / 2 + Math.sin(a) * r, w); }), 0.0075);
  }
  const belly = [[0, low], [-0.035, 9.38], [-0.02, 9.3], [0.05, 9.18], [0.15, 9.05], [0.17, 8.96], [0.13, 8.89], [0.08, 8.88], [0.06, 8.93], [0.09, 8.96]] as const;
  for (let i = 0; i <= 12; i++) rod(sink, belly.map(([d, v]) => f.at(-half + (i * 2 * half) / 12, v, w + d)), 0.0085);
  for (const s of [-1, 1]) for (const d of [0.04, 0.13]) rod(sink, belly.map(([o, v]) => f.at(s * (half + o), v, d)), 0.0085);
  sink.quiet = false;
}

type Flight = { from: readonly [u: number, y: number]; to: readonly [u: number, y: number]; lane: Pt };
type Landing = { u: Pt; y: number; out: number };
/** Iron landings and steep stairs. `open` lists the sides of a landing without a rail. */
function landing(sink: Sink, f: Frame, { u: [a, b], y, out }: Landing, open: string) {
  block(sink, iron, f, [a, b], [y - 0.16, y], [0, out]);
  if (sink.far) return;
  const corner = { l: a + 0.02, r: b - 0.02 }, posts: Pt[] = [[corner.l, out - 0.02], [corner.r, out - 0.02], [corner.l, 0.03], [corner.r, 0.03]];
  for (const [u, w] of posts) rod(sink, [f.at(u, y, w), f.at(u, y + 1.02, w)], 0.02);
  for (const v of [0.52, 1.02]) {
    if (!open.includes("f")) rod(sink, [f.at(corner.l, y + v, out - 0.02), f.at(corner.r, y + v, out - 0.02)], 0.016);
    if (!open.includes("l")) rod(sink, [f.at(corner.l, y + v, 0), f.at(corner.l, y + v, out - 0.02)], 0.016);
    if (!open.includes("r")) rod(sink, [f.at(corner.r, y + v, 0), f.at(corner.r, y + v, out - 0.02)], 0.016);
  }
  // Struts back to the wall.
  for (const u of [a + 0.06, b - 0.06]) rod(sink, [f.at(u, y - 0.75, 0.01), f.at(u, y - 0.14, out - 0.12)], 0.022);
}
function flight(sink: Sink, f: Frame, { from: [u0, y0], to: [u1, y1], lane: [a, b] }: Flight) {
  const long = Math.hypot(u1 - u0, y1 - y0), slip = 0.08 / Math.abs((y0 - y1) / long);
  for (const w of [a, b]) for (const n of [-1, 1]) {
    const e = w + n * 0.018;
    sink.face(iron, [f.at(u0 - slip, y0, e), f.at(u1 - slip, y1, e), f.at(u1 + slip, y1, e), f.at(u0 + slip, y0, e)], [f.nx * n, 0, f.nz * n]);
  }
  if (sink.far) return sink.face(iron, [f.at(u0, y0, a), f.at(u1, y1, a), f.at(u1, y1, b), f.at(u0, y0, b)], [0, 1, 0]);
  const count = Math.round((y0 - y1) / 0.215);
  for (let i = 1; i < count; i++) { const t = i / count, u = u0 + (u1 - u0) * t, y = y0 + (y1 - y0) * t; block(sink, iron, f, [u - 0.11, u + 0.11], [y - 0.028, y], [a, b], { left: true, right: true, back: false, front: false }); }
  for (const w of [a, b]) for (const v of [0.48, 0.92]) rod(sink, [f.at(u0, y0 + v, w), f.at(u1, y1 + v, w)], 0.015);
  for (const w of [a, b]) for (const t of [0.05, 0.5, 0.95]) { const u = u0 + (u1 - u0) * t, y = y0 + (y1 - y0) * t; rod(sink, [f.at(u, y, w), f.at(u, y + 0.92, w)], 0.015); }
}

export function ironwork(sink: Sink) {
  for (const u of [-2.84, 2.87]) balcony(sink, front.shift(u));
  for (const u of arches) guard(sink, front.shift(u));
  // Northwest end: the top door, a short stair forward, then back and down past the chimney.
  const n = northwest;
  landing(sink, n, { u: [3.95, 5.25], y: 16.42, out: 1.15 }, "l");
  flight(sink, n, { from: [3.95, 16.42], to: [3.3, 15.32], lane: [0.08, 0.62] });
  landing(sink, n, { u: [2.05, 3.32], y: 15.32, out: 1.22 }, "r");
  flight(sink, n, { from: [3.1, 15.32], to: [4.4, 13.5], lane: [0.66, 1.2] });
  landing(sink, n, { u: [3.6, 5.1], y: 13.5, out: 1.25 }, "lr");
  flight(sink, n, { from: [5.1, 13.5], to: [7.9, 9.2], lane: [0.68, 1.23] });
  // Rear, near the southeast corner. The ladders are too small to see in the one aerial, so their form is a guess.
  for (const y of [16.45, 13.55]) landing(sink, rear, { u: [8.05, 9.32], y, out: 0.95 }, "");
  if (sink.far) return;
  for (const [from, to, u] of [[16.4, 13.55, 9.02], [13.45, 10.6, 8.35]] as const) {
    for (const s of [-1, 1]) rod(sink, [rear.at(u + s * 0.21, to, 0.82), rear.at(u + s * 0.21, from, 0.82)], 0.016);
    for (let y = to + 0.25; y < from; y += 0.3) rod(sink, [rear.at(u - 0.21, y, 0.82), rear.at(u + 0.21, y, 0.82)], 0.011);
  }
}
