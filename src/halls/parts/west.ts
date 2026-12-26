import { blocks, type Finish } from "../../kit/finish.ts";
import { block, facing, type Part, type Pt, type Row, type ScanPlane } from "../../kit/index.ts";

// Pieces that only the halls of the west side need.

/** The buff brick of Denison and Guggenheim, darker joints. Colours by eye from the photographs. */
export const buffBrick = blocks({
  high: 0.068, long: 0.21, gap: 0.011, rough: 0, vary: 0.14, joint: [0.24, 0.19, 0.13],
  mix: [{ color: [0.47, 0.36, 0.235], share: 5 }, { color: [0.41, 0.31, 0.195], share: 3 }, { color: [0.52, 0.42, 0.29], share: 2 }],
});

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

/** A buttress on a wall. Each stage is [height of its top, how far it stands out], from the bottom, with a sloped stone on it. */
export const buttress = (o: { at: Pt; faces: number; wide: number; foot: number; stages: readonly (readonly [top: number, out: number])[]; finish: Finish; cap?: Finish }): Part => ({ sink }) => {
  const f = facing(o.at[0], 0, o.at[1], o.faces), cap = o.cap ?? "limestone", h = o.wide / 2;
  let y = o.foot;
  o.stages.forEach(([top, out], i) => {
    const next = o.stages[i + 1]?.[1] ?? 0.02, low = top - (out - next) * 1.25;
    block(sink, o.finish, f, [-h, h], [y, low], [0, out], { bottom: false, top: false });
    const g = sink.far ? 0 : 0.03, p = (u: number, v: number, w: number) => f.at(u, v, w);
    sink.face(cap, [p(-h - g, low, out + g), p(h + g, low, out + g), p(h + g, top, next), p(-h - g, top, next)], [f.nx, 1, f.nz]);
    if (!sink.far) sink.face(cap, [p(-h - g, low - 0.12, out + g), p(h + g, low - 0.12, out + g), p(h + g, low, out + g), p(-h - g, low, out + g)], [f.nx, 0, f.nz]);
    for (const s of [-1, 1]) sink.face(cap, [p(s * (h + g), low - (g ? 0.12 : 0), 0), p(s * (h + g), low - (g ? 0.12 : 0), out + g), p(s * (h + g), low, out + g), p(s * (h + g), top, next), p(s * (h + g), top, 0)], [f.right[0] * s, 0, f.right[2] * s]);
    y = top - 0.02;
  });
};

/** Pieces of parapet with stone caps, for battlements and stepped gables. Each is [from, to, foot, top], metres along the wall from `at`. */
export const parapets = (o: { at: Pt; faces: number; pieces: readonly (readonly [u0: number, u1: number, y0: number, y1: number])[]; thick?: number; finish: Finish; cap?: Finish }): Part => ({ sink }) => {
  const f = facing(o.at[0], 0, o.at[1], o.faces), thick = o.thick ?? 0.32;
  for (const [u0, u1, y0, y1] of o.pieces) {
    block(sink, o.finish, f, [u0, u1], [y0, y1 - 0.12], [-thick, 0], { back: true, bottom: false, top: false });
    block(sink, o.cap ?? "limestone", f, [u0 - 0.04, u1 + 0.04], [y1 - 0.12, y1], [-thick - 0.04, 0.05], { back: true });
  }
};

/** Two pairs of scrolls and a flat stone on top of a round column, for Ionic capitals. `faces` is the way the scrolls look. */
export const ionic = (o: { at: readonly Pt[]; faces: number; top: number; radius: number; finish?: Finish }): Part => ({ sink }) => {
  const { radius: r, finish = "limestone" } = o;
  for (const at of o.at) {
    const f = facing(at[0], 0, at[1], o.faces), n = sink.far ? 6 : 14, v = r * 0.42, y = o.top - 0.14 - v;
    block(sink, finish, f, [-r * 1.3, r * 1.3], [o.top - 0.14, o.top], [-r * 1.25, r * 1.25], { back: true });
    for (const s of [-1, 1]) {
      const p = (k: number, w: number, q = 1) => f.at(s * r * 1.08 + Math.cos((k / n) * Math.PI * 2) * v * q, y + Math.sin((k / n) * Math.PI * 2) * v * q, w);
      for (let k = 0; k < n; k++) {
        const a = ((k + 0.5) / n) * Math.PI * 2, out = [f.right[0] * Math.cos(a), Math.sin(a), f.right[2] * Math.cos(a)] as const;
        sink.face(finish, [p(k, -r * 1.15), p(k + 1, -r * 1.15), p(k + 1, r * 1.15), p(k, r * 1.15)], out as never);
      }
      for (const w of [-1, 1]) {
        sink.face(finish, Array.from({ length: n }, (_, k) => p(k, w * r * 1.15)), [f.nx * w, 0, f.nz * w]);
        // The eye of the scroll stands out a little, so it catches the light.
        if (!sink.far) sink.face(finish, Array.from({ length: n }, (_, k) => p(k, w * (r * 1.15 + 0.03), 0.4)), [f.nx * w, 0, f.nz * w]);
      }
    }
  }
};

/** A classical cornice along a wall: a bed, blocks under the shelf, and the shelf. `y` is where it starts and `u` its two ends. */
export const cornice = (o: { at: Pt; faces: number; u: readonly [number, number]; y: number; high: number; out: number; step?: number; finish: Finish }): Part => ({ sink }) => {
  const f = facing(o.at[0], 0, o.at[1], o.faces), [a, b] = o.u, { y, high, out, finish, step = 0.6 } = o;
  block(sink, finish, f, [a, b], [y, y + high * 0.45], [0, out * 0.32]);
  block(sink, finish, f, [a - out, b + out], [y + high * 0.7, y + high], [0, out], { back: true });
  if (sink.far) return;
  const n = Math.max(1, Math.round((b - a) / step));
  for (let i = 0; i <= n; i++) {
    const u = a + 0.1 + ((b - a - 0.2) * i) / n;
    block(sink, finish, f, [u - 0.1, u + 0.1], [y + high * 0.45, y + high * 0.7], [0, out * 0.82], { top: false });
  }
};

/** One flat colour of paint, in linear reflectance. */
export const paint = (r: number, g: number, b: number): Finish => blocks({ high: 60, long: 90, gap: 0.001, rough: 0, vary: 0, joint: [r, g, b], mix: [{ color: [r, g, b], share: 1 }] });

/** Boards in the point of a gable, with a tie beam, a post and two braces, as on the Victorian houses. `half` is half the width at its foot. */
export const gableBoards = (o: { at: Pt; faces: number; foot: number; apex: number; half: number; out: number; panel: Finish; frame: Finish }): Part => ({ sink }) => {
  const f = facing(o.at[0], 0, o.at[1], o.faces), { foot, apex, half, out } = o;
  sink.face(o.panel, [f.at(-half, foot, out), f.at(half, foot, out), f.at(0, apex, out)], [f.nx, 0, f.nz]);
  if (sink.far) return;
  block(sink, o.frame, f, [-half + 0.05, half - 0.05], [foot - 0.16, foot], [0, out + 0.05]);
  block(sink, o.frame, f, [-0.06, 0.06], [foot - 0.45, apex - 0.08], [out - 0.02, out + 0.06], { back: true });
  for (const s of [-1, 1]) {
    const p = (u: number, v: number) => f.at(u * s, v, out + 0.02);
    sink.face(o.frame, [p(half - 0.02, foot), p(half - 0.24, foot), p(0.04, apex - 0.34), p(0.04, apex - 0.08)], [f.nx, 0, f.nz]);
    // Braces from the wall to the beam.
    block(sink, o.frame, f, [s * (half - 0.15) - 0.05, s * (half - 0.15) + 0.05], [foot - 0.95, foot - 0.16], [0, out * 0.45]);
  }
};

/** A flat stone strip up a wall, with teeth on one or both sides. `teeth` is -1 for the left, 1 for the right, 0 for both. */
export const strip = (o: { at: Pt; faces: number; wide: number; y: readonly [number, number]; teeth?: -1 | 0 | 1; step?: number; tooth?: number; out?: number; finish?: Finish }): Part => ({ sink }) => {
  const f = facing(o.at[0], 0, o.at[1], o.faces), { teeth = 0, step = 0.95, tooth = 0.24, out = 0.03, finish = "limestone" } = o, h = o.wide / 2, [y0, y1] = o.y;
  block(sink, finish, f, [-h, h], [y0, y1], [0, out], { bottom: false });
  if (sink.far) return;
  for (let y = y0 + 0.2; y + step * 0.5 < y1; y += step)
    for (const s of teeth === 0 ? [-1, 1] : [teeth]) block(sink, finish, f, s < 0 ? [-h - tooth, -h] : [h, h + tooth], [y, y + step * 0.48], [0, out], { left: s < 0, right: s > 0 });
};

/** A plan in its own axes for a house that stands turned: `u` to the right and `v` down from `from`, turned clockwise by `turn` degrees. */
export const turned = (from: Pt, turn: number) => {
  const c = Math.cos((turn * Math.PI) / 180), s = Math.sin((turn * Math.PI) / 180);
  const at = (u: number, v: number): Pt => [from[0] + u * c - v * s, from[1] + u * s + v * c];
  return {
    at,
    /** Sides 0 to 3 face up, right, down and left. */
    part: (u0: number, u1: number, v0: number, v1: number): Pt[] => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)],
    bearing: (side: number) => (side * 90 + turn + 360) % 360,
    /** Places along a side, from positions in `u` or `v`. */
    us: (v: number, ...list: number[]): Row["at"] => (_, on) => list.map((u) => on(...at(u, v))),
    vs: (u: number, ...list: number[]): Row["at"] => (_, on) => list.map((v) => on(...at(u, v))),
    plane: (u: number, y: number, v: number, slope: number, side: number): ScanPlane => [at(u, v)[0], y, at(u, v)[1], slope, (side * 90 + turn + 360) % 360],
  };
};

/** Half timber on a wall: posts, rails and braces, each brace as two points. Heights are scene heights. */
export const halfTimber = (o: { at: Pt; faces: number; posts: readonly (readonly [u: number, y0: number, y1: number])[]; rails: readonly (readonly [y: number, u0: number, u1: number])[]; braces?: readonly (readonly [u0: number, y0: number, u1: number, y1: number])[]; wide?: number; finish: Finish }): Part => ({ sink }) => {
  const f = facing(o.at[0], 0, o.at[1], o.faces), h = (o.wide ?? 0.2) / 2;
  for (const [y, u0, u1] of o.rails) block(sink, o.finish, f, [u0, u1], [y - h, y + h], [0, 0.05]);
  if (sink.far) return;
  for (const [u, y0, y1] of o.posts) block(sink, o.finish, f, [u - h, u + h], [y0, y1], [0, 0.04], { top: false, bottom: false });
  for (const [u0, y0, u1, y1] of o.braces ?? []) sink.face(o.finish, [f.at(u0 - h, y0, 0.03), f.at(u0 + h, y0, 0.03), f.at(u1 + h, y1, 0.03), f.at(u1 - h, y1, 0.03)], [f.nx, 0, f.nz]);
};
