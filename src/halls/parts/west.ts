import type { Finish } from "../../kit/finish.ts";
import { block, facing, type Part, type Pt } from "../../kit/index.ts";

// Pieces that only the halls of the west side need.

/** A plain block on a wall. `at` is a point on the wall, `u` runs to the right as seen from outside, `out` away from it. */
export const slab = (o: { at: Pt; faces: number; u: readonly [number, number]; y: readonly [number, number]; out: readonly [number, number]; finish: Finish; far?: boolean }): Part => ({ sink }) => {
  if (o.far === false && sink.far) return;
  block(sink, o.finish, facing(o.at[0], 0, o.at[1], o.faces), o.u, o.y, o.out, { back: o.out[0] > 0.01 });
};

/** Large flat stones up a corner, on both of its walls, every `step` metres. `faces` names the two walls. Left out from afar. */
export const quoins = (o: { at: Pt; faces: readonly [left: number, right: number]; from: number; to: number; step?: number; high?: number; wide?: number; finish?: Finish }): Part => ({ sink }) => {
  if (sink.far) return;
  const { step = 0.95, high = 0.42, wide = 0.55, finish = "panels" } = o;
  for (let y = o.from; y + high <= o.to; y += step)
    // The left wall ends at this corner, and the right one starts there.
    for (const [faces, u] of [[o.faces[0], [-wide, 0.012]], [o.faces[1], [-0.012, wide]]] as const) block(sink, finish, facing(o.at[0], 0, o.at[1], faces), u, [y, y + high], [0, 0.012]);
};

/** A light metal guard of crossed bars in `count` square fields, flat against an opening. */
export const lattice = (o: { at: Pt; faces: number; wide: number; count: number; y: number; high: number; out?: number; finish?: Finish }): Part => ({ sink }) => {
  if (sink.far) return;
  const f = facing(o.at[0], 0, o.at[1], o.faces), { out = 0, finish = "steel" } = o, t = 0.02, field = o.wide / o.count;
  for (const y of [o.y, o.y + o.high - 2 * t]) block(sink, finish, f, [-o.wide / 2, o.wide / 2], [y, y + 2 * t], [out - t, out + t], { back: true });
  for (let i = 0; i <= o.count; i++) block(sink, finish, f, [-o.wide / 2 + field * i - t, -o.wide / 2 + field * i + t], [o.y, o.y + o.high], [out - t, out + t], { back: true, top: false });
  for (let i = 0; i < o.count; i++) {
    const a = -o.wide / 2 + field * i, b = a + field, lo = o.y + 2 * t, hi = o.y + o.high - 2 * t;
    for (const [y0, y1] of [[lo, hi], [hi, lo]] as const)
      for (const side of [1, -1]) sink.face(finish, [f.at(a, y0 - t, out + t * side * 0.5), f.at(b, y1 - t, out + t * side * 0.5), f.at(b, y1 + t, out + t * side * 0.5), f.at(a, y0 + t, out + t * side * 0.5)], [f.nx * side, 0, f.nz * side]);
  }
};
