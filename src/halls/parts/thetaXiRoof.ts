import { block, type Finish, type Frame, type Pt, type Sink, type Vec } from "../../kit/index.ts";

// The steep shingled storey of Theta Xi. Its foot swings out over the wall below, which the kit's straight planes cannot do.

export type Trim = { cover: Finish; steep: Finish; navy: Finish; cream: Finish; paint: Finish };
/** Points down a slope as [out from the wall, height over the main floor]. */
export type Slope = readonly Pt[];

const side = (f: Frame, s: number): Vec => [f.right[0] * s, 0, f.right[2] * s];

/** The steep face from `a` to `b`. `rakes` names the ends that stand free, -1 for the left one. */
export function steepFace(sink: Sink, f: Frame, slope: Slope, [a, b]: readonly [number, number], { steep, navy, cream }: Trim, rakes: readonly number[]) {
  const line = sink.far ? slope.filter((_, i) => i === 0 || i === slope.length - 1 || i === 3) : slope;
  for (let i = 1; i < line.length; i++) {
    const [w0, v0] = line[i - 1], [w1, v1] = line[i];
    sink.face(steep, [f.at(a, v0, w0), f.at(b, v0, w0), f.at(b, v1, w1), f.at(a, v1, w1)]);
  }
  // A board follows each free edge, with a pale return behind it to the wall.
  const inner = line.map(([w, v], i): Pt => {
    const [p, q] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
    const dw = q[0] - p[0], dv = q[1] - p[1], long = Math.hypot(dw, dv);
    return [w - (dv / long) * 0.16, v + (dw / long) * 0.16];
  });
  for (const s of rakes) {
    const u = s < 0 ? a : b, back = u - s * 0.34;
    for (let i = 1; i < line.length; i++) {
      const at = ([w, v]: Pt, x = u) => f.at(x, v, w);
      sink.face(navy, [at(line[i - 1]), at(line[i]), at(inner[i]), at(inner[i - 1])], side(f, s));
      sink.face(cream, [at(inner[i - 1]), at(inner[i]), at(inner[i], back), at(inner[i - 1], back)], [-f.nx, -0.4, -f.nz]);
    }
  }
}

/** The boxed eave at the foot of the slope: gutter, level soffit and a wide board on the wall. */
export function boxedEave(sink: Sink, f: Frame, foot: Pt, [a, b]: readonly [number, number], wall: readonly [number, number], { navy, cream }: Trim) {
  const [out, top] = foot, low = top - 0.17;
  block(sink, navy, f, [a, b], [low, top], [out - 0.1, out], { bottom: true });
  sink.face(cream, [f.at(a, low + 0.02, 0), f.at(b, low + 0.02, 0), f.at(b, low + 0.02, out - 0.1), f.at(a, low + 0.02, out - 0.1)], [0, -1, 0]);
  for (const s of [-1, 1]) {
    const u = s < 0 ? a : b;
    sink.face(cream, [f.at(u, low + 0.02, -0.02), f.at(u, low + 0.02, out - 0.1), f.at(u, top, out - 0.1), f.at(u, top + 0.42, -0.02)], side(f, s));
  }
  block(sink, cream, f, wall, [low - 0.31, low + 0.02], [0, 0.03]);
  if (sink.far) return;
  block(sink, cream, f, wall, [low - 0.33, low - 0.29], [0, 0.055]);
  block(sink, cream, f, wall, [low - 0.05, low + 0.02], [0, 0.075]);
}

/** The upper roof runs a little past the top of the steep face. `pitch` is its rise for each metre in, and `deep` how far in it goes. */
export function brow(sink: Sink, f: Frame, [out, top]: Pt, pitch: number, deep: number, [a, b]: readonly [number, number], { cover, navy, cream }: Trim) {
  const back = top + deep * pitch;
  sink.face(cover, [f.at(a, top, out), f.at(b, top, out), f.at(b, back, out - deep), f.at(a, back, out - deep)]);
  block(sink, navy, f, [a, b], [top - 0.16, top], [out - 0.03, out], { top: false });
  sink.face(cream, [f.at(a, top - 0.14, out - deep), f.at(b, top - 0.14, out - deep), f.at(b, top - 0.14, out - 0.03), f.at(a, top - 0.14, out - 0.03)], [0, -1, 0]);
  for (const s of [-1, 1]) {
    const u = s < 0 ? a : b;
    sink.face(navy, [f.at(u, top - 0.16, out), f.at(u, top, out), f.at(u, back, out - deep), f.at(u, back - 0.16, out - deep)], side(f, s));
  }
}

/** Half the width of a bay, and how far its front stands out from the wall below. */
export const BAY = { half: 1.13, out: 0.35 };

/** Everything on a projecting bay but its walls and window: flared foot, casing, eave and pointed gable. The frame stands in its middle. */
export function bay(sink: Sink, f: Frame, y: (scene: number) => number, { cover, navy, cream, paint }: Trim) {
  const { half, out } = BAY, right = side(f, 1), left = side(f, -1);
  // The shingles swing out at the foot, like the roof they stand on.
  const rows = ([[18.2, 0], [18.05, 0.01], [17.9, 0.035], [17.78, 0.075], [17.66, 0.13]] as const).filter((_, i) => !sink.far || i % 4 === 0);
  for (let i = 1; i < rows.length; i++) {
    const [y0, d0] = rows[i], [y1, d1] = rows[i - 1], h0 = half + d0 * 0.6, h1 = half + d1 * 0.6;
    sink.face(paint, [f.at(-h0, y(y0), out + d0), f.at(h0, y(y0), out + d0), f.at(h1, y(y1), out + d1), f.at(-h1, y(y1), out + d1)]);
    for (const [s, n] of [[-1, left], [1, right]] as const)
      sink.face(paint, [f.at(s * h0, y(y0), out + d0), f.at(s * h0, y(y0), -0.4), f.at(s * h1, y(y1), -0.4), f.at(s * h1, y(y1), out + d1)], n);
  }
  // Eave with a level soffit, and a strip of roof up to the gable.
  const reach = 1.45, w = 0.75, low = y(20.14), top = y(20.28), up = y(20.47), face = 0.38;
  block(sink, navy, f, [-reach, reach], [low, top], [-0.6, w], { top: false, bottom: false });
  sink.face(cream, [f.at(-reach + 0.03, low + 0.02, w - 0.03), f.at(reach - 0.03, low + 0.02, w - 0.03), f.at(reach - 0.03, low + 0.02, -0.5), f.at(-reach + 0.03, low + 0.02, -0.5)], [0, -1, 0]);
  sink.face(cover, [f.at(-reach, top, w), f.at(reach, top, w), f.at(1.08, up, face), f.at(-1.08, up, face)]);
  for (const s of [-1, 1]) sink.face(cover, [f.at(s * reach, top, w), f.at(s * reach, top, -0.6), f.at(s * 1.08, up, -0.6), f.at(s * 1.08, up, face)], [s * f.right[0], 1, s * f.right[2]]);
  block(sink, cream, f, [-half - 0.02, half + 0.02], [y(19.9), low + 0.02], [out - 0.1, out + 0.025], { top: false });
  // Pointed gable in its navy boards.
  const foot = y(20.36), peak = y(21.9), wide = 1.06, front = 0.54, k = (peak - foot) / wide;
  sink.face(paint, [f.at(-wide + 0.02, foot, face), f.at(wide - 0.02, foot, face), f.at(0, peak - 0.03, face)], f.out);
  const slant = 0.16 * Math.hypot(1, k);
  for (const s of [-1, 1]) {
    const n: Vec = [s * k * f.right[0], 1, s * k * f.right[2]];
    // The gable roof runs back until the main roof covers it.
    sink.face(cover, [f.at(s * wide, foot, front), f.at(0, peak, front), f.at(0, peak, -2.35), f.at(s * wide, foot, -0.5)], n);
    sink.face(navy, [f.at(s * wide, foot, front), f.at(0, peak, front), f.at(0, peak - slant, front), f.at(s * (wide - slant / k), foot, front)], f.out);
    if (!sink.far) sink.face(navy, [f.at(s * (wide - slant / k), foot, front), f.at(0, peak - slant, front), f.at(0, peak - slant, face), f.at(s * (wide - slant / k), foot, face)], [-n[0], -1, -n[2]]);
  }
  if (sink.far) return;
  // Navy casing beside and under the window.
  for (const s of [-1, 1]) block(sink, navy, f, [s < 0 ? -0.88 : 0.7, s < 0 ? -0.7 : 0.88], [y(18.13), y(19.9)], [out, out + 0.035], { top: false });
  block(sink, navy, f, [-0.7, 0.7], [y(18.13), y(18.25)], [out, out + 0.035]);
  block(sink, navy, f, [-0.92, 0.92], [y(18.1), y(18.14)], [out, out + 0.05]);
}

/** Θ and Ξ, white boards that stand on the shingles. */
export function letters(sink: Sink, f: Frame, y: (scene: number) => number) {
  const white: Finish = "paintedWood", out = 0.035;
  const g = f.shift(56.915, y(19.465), -0.2), n = sink.far ? 4 : 10;
  // Θ is two half rings joined by straight sides.
  const ring = (half: number, high: number): Pt[] => {
    const line: Pt[] = [];
    for (const [s, from] of [[1, 0], [-1, Math.PI]] as const)
      for (let i = 0; i <= n; i++) { const a = from + (i / n) * Math.PI; line.push([half * Math.cos(a), s * (high - half) + half * Math.sin(a)]); }
    return line;
  };
  const outer = ring(0.305, 0.405), inner = ring(0.205, 0.305);
  outer.forEach((p, i) => {
    const j = (i + 1) % outer.length, at = ([u, v]: Pt, w = out) => g.at(u, v, w);
    sink.face(white, [at(p), at(outer[j]), at(inner[j]), at(inner[i])], f.out);
    if (sink.far) return;
    const mid: Vec = [f.right[0] * (p[0] + outer[j][0]), p[1] + outer[j][1], f.right[2] * (p[0] + outer[j][0])];
    sink.face(white, [at(p), at(outer[j]), at(outer[j], -0.12), at(p, -0.12)], mid);
    sink.face(white, [at(inner[i]), at(inner[j]), at(inner[j], -0.12), at(inner[i], -0.12)], [-mid[0], -mid[1], -mid[2]]);
  });
  block(sink, white, g, [-0.145, 0.145], [-0.035, 0.035], [-0.12, out]);
  // The bars of Ξ step out with the slope behind them.
  const x = f.shift(57.715);
  for (const [mid, half, w] of [[18.98, 0.315, -0.17], [18.7, 0.23, -0.12], [18.355, 0.325, -0.05]] as const) block(sink, white, x, [-half, half], [y(mid) - 0.036, y(mid) + 0.036], [w - 0.16, w]);
}
