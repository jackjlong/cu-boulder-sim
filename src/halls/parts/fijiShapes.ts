import { block, facing, type Finish, type Pt, type Sink, type Vec } from "../../kit/index.ts";

// Small shapes the FIJI house needs besides the kit's own. Everything here takes campus metres.
type Span = readonly [from: number, to: number];
type Sides = Parameters<typeof block>[6];
const west = facing(0, 0, 0, 270);

/** A box between two values of x, y and z. */
export const solid = (sink: Sink, finish: Finish, [x0, x1]: Span, y: Span, z: Span, sides: Sides = {}) =>
  block(sink, finish, west, z, y, [-x1, -x0], { back: true, ...sides });

/** A straight bar from one point to another. `high` is measured across the bar. */
export function bar(sink: Sink, finish: Finish, a: Vec, b: Vec, wide: number, high = wide) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), d = [0, 1, 2].map((k) => (b[k] - a[k]) / long);
  const flat = Math.hypot(d[0], d[2]);
  const s: Vec = flat < 1e-3 ? [0, 0, 1] : [-d[2] / flat, 0, d[0] / flat];
  const u: Vec = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]];
  const at = (p: Vec, i: number, j: number) => [0, 1, 2].map((k) => p[k] + (s[k] * i * wide + u[k] * j * high) / 2) as unknown as Vec;
  for (const i of [-1, 1]) {
    sink.face(finish, [at(a, i, -1), at(b, i, -1), at(b, i, 1), at(a, i, 1)], s.map((v) => v * i) as unknown as Vec);
    sink.face(finish, [at(a, -1, i), at(b, -1, i), at(b, 1, i), at(a, 1, i)], u.map((v) => v * i) as unknown as Vec);
    const p = i < 0 ? a : b;
    sink.face(finish, [at(p, -1, -1), at(p, 1, -1), at(p, 1, 1), at(p, -1, 1)], d.map((v) => v * i) as unknown as Vec);
  }
}

/** Distance out from a line, and height. */
export type Cut = readonly [out: number, y: number];

/** Runs a profile along a line in plan and mitres it at the corners. The line goes from left to right as seen from
 * outside, and the profile from its lowest point up over the outside. */
export function sweep(sink: Sink, finish: Finish, line: readonly Pt[], cut: readonly Cut[], ends = true) {
  const ways = line.slice(1).map(([x, z], i): Pt => {
    const dx = x - line[i][0], dz = z - line[i][1], long = Math.hypot(dx, dz);
    return [-dz / long, dx / long];
  });
  const mitre = line.map((_, i): Pt => {
    const p = ways[Math.max(0, i - 1)], q = ways[Math.min(ways.length - 1, i)], k = 1 + p[0] * q[0] + p[1] * q[1];
    return [(p[0] + q[0]) / k, (p[1] + q[1]) / k];
  });
  const at = (i: number, [out, y]: Cut): Vec => [line[i][0] + mitre[i][0] * out, y, line[i][1] + mitre[i][1] * out];
  ways.forEach(([nx, nz], i) => {
    for (let j = 1; j < cut.length; j++) {
      const [a, b] = [cut[j - 1], cut[j]], rise = b[1] - a[1], run = b[0] - a[0];
      sink.face(finish, [at(i, a), at(i + 1, a), at(i + 1, b), at(i, b)], [nx * rise, -run, nz * rise]);
    }
  });
  if (!ends || sink.far) return;
  const last = line.length - 1;
  sink.face(finish, cut.map((c) => at(0, c)), [-ways[0][1], 0, ways[0][0]]);
  sink.face(finish, cut.map((c) => at(last, c)), [ways[last - 1][1], 0, -ways[last - 1][0]]);
}
