import type { Builder, Flat, Hole } from "../build.ts";
import type { P3 } from "../collider.ts";
import { glazing, Piece, rail } from "../parts.ts";
import type { Skin } from "../skins.ts";
import { S } from "../../leeds/interior/plan.ts";
import { plate } from "../../leeds/interior/common.ts";
import { at, F, R } from "./plan.ts";

// Pieces that several rooms of the Recreation Center share.

/** An upright band that follows a curve, shaded as one smooth surface and seen from both sides. */
export const ribbon = (b: Builder, skin: Skin, line: readonly Flat[], low: number, high: number, thick = 0.02) =>
  new Piece(b, 0, 0, 0).sheet(skin, [at(line, low), at(line, high)], thick);

/** A level strip between two curves of the same length. `up` is the way it faces. */
export function shelf(b: Builder, skin: Skin, a: readonly Flat[], c: readonly Flat[], y: number, up: boolean) {
  for (let i = 1; i < a.length; i++) {
    const quad: P3[] = [[a[i - 1][0], y, a[i - 1][1]], [a[i][0], y, a[i][1]], [c[i][0], y, c[i][1]], [c[i - 1][0], y, c[i - 1][1]]];
    const [p, q, r] = quad;
    const faces = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]) > 0;
    b.face(skin, faces === up ? quad : quad.reverse());
  }
}

/** A curve moved sideways, to the left as you follow it from above with north up when `by` is above zero. */
export const beside = (line: readonly Flat[], by: number): Flat[] =>
  line.map((p, i) => {
    const [a, c] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
    const long = Math.hypot(c[0] - a[0], c[1] - a[1]);
    return [p[0] + ((c[1] - a[1]) / long) * by, p[1] - ((c[0] - a[0]) / long) * by];
  });

/** Grey railing of flat upright bars, as in every photo of the lobby. */
export const bars = (b: Builder, line: readonly P3[], every = 1.8, grip?: { skin: Skin; high: number; side: number }) =>
  rail(b, { line, post: R.bars, cap: R.bars, bars: 0.11, every, capSize: [0.06, 0.05], grip });

/** A real window: its hole in the inner wall, the lining, and black framed glass near the outer face. */
export function window(b: Builder, o: { axis: "x" | "z"; inner: number; outer: number; middle: number; wide: number; low: number; high: number; cuts?: number; bar?: number; lining?: Skin; frame?: Skin }): Hole {
  const hole: Hole = [o.middle - o.wide / 2, o.middle + o.wide / 2, o.low, o.high];
  const away = Math.sign(o.outer - o.inner);
  const glass = o.outer - away * 0.24;
  b.reveal(o.lining ?? R.white, o.axis, o.inner, glass, hole);
  // Some sills are low enough to step on. Nobody walks into the recess.
  const at = (along: number): P3 => (o.axis === "z" ? [along, o.low - 0.4, o.inner] : [o.inner, o.low - 0.4, along]);
  b.shapes.fence("block", [at(hole[0]), at(hole[1])], o.high - o.low + 0.4);
  const cuts = Array.from({ length: o.cuts ?? 1 }, (_, i) => hole[0] + (o.wide * (i + 1)) / ((o.cuts ?? 1) + 1));
  glazing(b, { frame: o.frame ?? S.frameBlack, glass: S.glass, axis: o.axis, at: glass, from: hole[0], to: hole[1], low: o.low, high: o.high, cuts, bars: o.bar ? [o.bar] : [], size: 0.06, deep: 0.1 });
  return hole;
}

/** The dark sign with a yellow floor number that hangs at every turn (photo). It reads from both sides. */
export function hangingSign(b: Builder, x: number, z: number, ceiling: number, lines: readonly string[], back: readonly string[] = lines) {
  const y = F + 2.55;
  b.box(R.black, x - 0.9, x + 0.9, y - 0.2, y + 0.2, z - 0.03, z + 0.03);
  for (const s of [-0.7, 0.7]) b.box(S.steel, x + s - 0.005, x + s + 0.005, y + 0.2, ceiling, z - 0.005, z + 0.005);
  for (const face of [1, -1] as const) {
    const dark = { back: "#2b2a2b", ink: "#e9e6df", size: 0.6 };
    plate(b, "z", z + face * 0.03, face, x - face * 0.15, y, face > 0 ? lines : back, 1.44, 0.36, dark, 200);
    plate(b, "z", z + face * 0.03, face, x + face * 0.74, y, ["2"], 0.3, 0.36, { back: "#b08d4a", ink: "#1c1b1a", size: 0.9 }, 200);
  }
}

/** The cafe chair of the arcade: bent wood with a slot in its back, on steel legs. */
export function slotChair(p: Piece) {
  p.box(R.ply, -0.21, 0.21, 0.43, 0.448, -0.22, 0.2);
  for (const [a, c] of [[-0.21, -0.035], [0.035, 0.21]] as const) p.sheet(R.ply, [[0.448, 0.2], [0.52, 0.225], [0.72, 0.24], [0.88, 0.27]].map(([y, z]): P3[] => [[a, y, z], [c, y, z]]), 0.012);
  p.sheet(R.ply, [[0.76, 0.245], [0.88, 0.27]].map(([y, z]): P3[] => [[-0.035, y, z], [0.035, y, z]]), 0.012);
  for (const s of [-1, 1]) p.tube(S.steel, [[s * 0.23, 0, -0.24], [s * 0.18, 0.43, -0.18]], 0.009, 5).tube(S.steel, [[s * 0.23, 0, 0.27], [s * 0.18, 0.43, 0.16]], 0.009, 5);
  p.block(-0.23, 0.23, -0.24, 0.27);
}

/** A treadmill, 2 m long. The runner faces -z. Hood, belt and console follow the weight-room photo loosely. */
export function treadmill(p: Piece) {
  p.box(R.machine, -0.43, 0.43, 0.04, 0.18, -0.98, 0.98).box(R.black, -0.28, 0.28, 0.18, 0.195, -0.72, 0.94);
  p.box(R.machine, -0.4, 0.4, 0.18, 0.42, -0.98, -0.62).box(R.silver, -0.38, 0.38, 0.4, 0.43, -0.96, -0.64);
  for (const s of [-1, 1]) {
    p.box(R.silver, s * 0.36 - 0.045, s * 0.36 + 0.045, 0.18, 0.22, -0.7, 0.94);
    p.tube(R.silver, [[s * 0.38, 0.2, -0.78], [s * 0.36, 1.14, -0.64], [s * 0.32, 1.08, -0.08]], 0.028, 7);
    p.box(R.black, s * 0.3 - 0.04, s * 0.3 + 0.04, 1.08, 1.14, -0.22, 0.02);
  }
  p.box(R.machine, -0.38, 0.38, 1.1, 1.22, -0.74, -0.52)
    .box(R.machine, -0.28, 0.28, 1.22, 1.64, -0.7, -0.62)
    .box(S.screen, -0.24, 0.24, 1.28, 1.58, -0.62, -0.616)
    .box(R.black, -0.18, 0.18, 1.18, 1.24, -0.58, -0.5);
  p.block(-0.45, 0.45, -0.98, 0.98);
}
/** An upright bicycle. */
export function spinner(p: Piece) {
  p.box(R.machine, -0.28, 0.28, 0, 0.07, -0.58, -0.48).box(R.machine, -0.28, 0.28, 0, 0.07, 0.42, 0.52).box(R.machine, -0.08, 0.08, 0.05, 0.13, -0.52, 0.46);
  p.drum(R.machine, 0, -0.08, 0.12, 0.52, 0.2, 16).box(R.silver, -0.09, 0.09, 0.13, 0.62, -0.46, 0.06);
  p.tube(R.silver, [[0, 0.1, 0.24], [0, 0.95, 0.3]], 0.035, 8).tube(R.silver, [[0, 0.5, -0.36], [0, 1.18, -0.42]], 0.035, 8);
  p.box(R.black, -0.13, 0.13, 0.95, 1.03, 0.15, 0.43).box(R.machine, -0.2, 0.2, 1.18, 1.42, -0.46, -0.41).box(S.screen, -0.17, 0.17, 1.21, 1.39, -0.41, -0.407);
  p.tube(R.black, [[-0.24, 1.12, -0.14], [-0.2, 1.1, -0.42], [0.2, 1.1, -0.42], [0.24, 1.12, -0.14]], 0.016, 6).tube(R.black, [[-0.18, 0.2, -0.1], [0.18, 0.52, -0.1]], 0.014, 5);
  p.block(-0.3, 0.3, -0.6, 0.54);
}
/** An elliptical trainer. The rider faces -z. Shape is read from the lobby and gym photographs. */
export function elliptical(p: Piece) {
  p.box(R.machine, -0.34, 0.34, 0.02, 0.1, -0.92, 0.88);
  for (const s of [-1, 1]) p.box(R.silver, s * 0.3 - 0.03, s * 0.3 + 0.03, 0.08, 0.14, -0.88, 0.84);
  p.box(R.machine, -0.05, 0.05, 0.14, 0.62, 0.42, 0.84).box(R.silver, -0.07, 0.07, 0.32, 0.44, 0.58, 0.68);
  for (const s of [-1, 1]) {
    p.tube(R.silver, [[s * 0.16, 0.18, 0.55], [s * 0.18, 0.22, -0.15], [s * 0.2, 0.2, -0.55]], 0.025, 6);
    p.box(R.black, s * 0.2 - 0.08, s * 0.2 + 0.08, 0.18, 0.22, -0.62, -0.38);
    p.tube(R.silver, [[s * 0.22, 0.2, -0.2], [s * 0.28, 1.18, -0.08], [s * 0.22, 1.42, -0.28]], 0.022, 6);
  }
  p.tube(R.silver, [[0, 0.1, -0.64], [0, 1.21, -0.35]], 0.045, 8);
  p.box(R.machine, -0.22, 0.22, 1.18, 1.32, -0.42, -0.28)
    .box(R.machine, -0.2, 0.2, 1.32, 1.68, -0.4, -0.32)
    .box(S.screen, -0.16, 0.16, 1.38, 1.62, -0.32, -0.316);
  p.block(-0.36, 0.36, -0.94, 0.9);
}
/** A cable tower with its weight stack. */
export function tower(p: Piece) {
  for (const s of [-1, 1]) p.box(R.silver, s * 0.52 - 0.05, s * 0.52 + 0.05, 0, 2.1, -0.06, 0.06).tube(S.steel, [[s * 0.42, 0.1, 0], [s * 0.42, 2.05, 0]], 0.012, 5);
  p.box(R.silver, -0.57, 0.57, 2.02, 2.14, -0.06, 0.06).box(R.machine, -0.6, 0.6, 0, 0.07, -0.5, 0.5);
  for (let i = 0; i < 9; i++) p.box(R.black, -0.17, 0.17, 0.1 + i * 0.07, 0.16 + i * 0.07, -0.09, 0.09);
  p.box(R.black, -0.2, 0.2, 0.5, 0.58, -0.5, -0.12).block(-0.6, 0.6, -0.5, 0.5);
}

/** A bench on a curve with a loose black back: the lounge seat of the photo. It sits on part of a circle round the piece. */
export function arcSeat(p: Piece, radius: number, spread: number) {
  const n = 8;
  const ring = (r: number, y: number): P3[] => Array.from({ length: n + 1 }, (_, i) => {
    const a = Math.PI / 2 + spread * (0.5 - i / n);
    return [r * Math.cos(a), y, r * Math.sin(a)];
  });
  p.sheet(R.taupe, [ring(radius - 0.02, 0.3), ring(radius - 0.05, 0.4), ring(radius + 0.05, 0.445), ring(radius + 0.45, 0.445), ring(radius + 0.62, 0.42), ring(radius + 0.6, 0.31), ring(radius - 0.02, 0.3)], 0.012);
  p.sheet(R.cushion, [ring(radius + 0.4, 0.45), ring(radius + 0.45, 0.62), ring(radius + 0.52, 0.8), ring(radius + 0.58, 0.82), ring(radius + 0.6, 0.76), ring(radius + 0.52, 0.45)], 0.014);
  for (const i of [1, n - 1]) {
    const [a, c] = [ring(radius + 0.05, 0)[i], ring(radius + 0.55, 0)[i]];
    p.tube(S.steel, [[a[0], 0.31, a[2]], [a[0], 0.01, a[2]], [c[0], 0.01, c[2]], [c[0], 0.31, c[2]]], 0.011, 5);
  }
  const front = ring(radius, 0), back = ring(radius + 0.62, 0);
  for (let i = 1; i <= n; i++) {
    const to = (q: P3): P3 => { const v = p.place.elements; return [v[0] * q[0] + v[8] * q[2] + v[12], v[13], v[2] * q[0] + v[10] * q[2] + v[14]]; };
    p.b.shapes.fence("block", [to(front[i - 1]), to(front[i])], 1.6);
    p.b.shapes.fence("block", [to(back[i - 1]), to(back[i])], 1.6);
    if (i === 1) p.b.shapes.fence("block", [to(front[0]), to(back[0])], 1.6);
    if (i === n) p.b.shapes.fence("block", [to(front[n]), to(back[n])], 1.6);
  }
}
/** A round stool like a flattened ball with a pale top. */
export function pouf(p: Piece, r = 0.42) {
  for (const [y0, y1, k] of [[0.02, 0.08, 0.8], [0.08, 0.16, 0.95], [0.16, 0.28, 1], [0.28, 0.35, 0.95], [0.35, 0.39, 0.84]]) p.drum(R.taupe, 0, 0, y0, y1, r * k, 26);
  p.drum(S.white, 0, 0, 0.39, 0.4, r * 0.7, 26).block(-r * 0.8, r * 0.8, -r * 0.8, r * 0.8);
}
