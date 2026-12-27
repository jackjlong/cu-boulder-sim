import type { Builder, Flat } from "../build.ts";
import type { P3 } from "../collider.ts";
import type { Skin } from "../skins.ts";

/** An opening in a wall: its middle along the wall, width, sill and top. A round one ends in half a circle. */
export interface Gap { at: number; w: number; low: number; high: number; round?: boolean }

/** Outline of an opening, along the wall and up. */
export function outline({ at, w, low, high, round }: Gap, steps = 16): Flat[] {
  const r = w / 2;
  if (!round) return [[at - r, low], [at + r, low], [at + r, high], [at - r, high]];
  const spring = high - r;
  return [[at - r, low], [at + r, low], ...Array.from({ length: steps + 1 }, (_, i): Flat => [at + Math.cos((i / steps) * Math.PI) * r, spring + Math.sin((i / steps) * Math.PI) * r])];
}

/** Level boxes that fill an opening without crossing its edge. `hollow` can only cut boxes. */
export function slices({ at, w, low, high, round }: Gap, steps = 12): [from: number, to: number, low: number, high: number][] {
  const r = w / 2;
  if (!round) return [[at - r, at + r, low, high]];
  const spring = high - r, out: [number, number, number, number][] = [[at - r, at + r, low, spring]];
  for (let i = 0; i < steps - 1; i++) {
    const half = Math.sqrt(r * r - (((i + 1) / steps) * r) ** 2);
    out.push([at - half, at + half, spring + (i / steps) * r, spring + ((i + 1) / steps) * r]);
  }
  return out;
}

/** One side of an upright wall. Places on it are given along the wall in world metres, up, and out toward the room. */
export class Face {
  readonly b: Builder;
  readonly axis: "x" | "z";
  readonly at: number;
  readonly face: 1 | -1;
  private readonly side: 1 | -1;
  constructor(b: Builder, axis: "x" | "z", at: number, face: 1 | -1) {
    [this.b, this.axis, this.at, this.face] = [b, axis, at, face];
    this.side = (axis === "z" ? face : -face) as 1 | -1;
  }
  point(s: number, y: number, d = 0): P3 {
    const out = this.at + d * this.face;
    return this.axis === "z" ? [s, y, out] : [out, y, s];
  }
  /** The wall itself, with openings of any shape. */
  wall(skin: Skin, from: number, to: number, low: number, high: number, gaps: readonly Gap[] = [], stop: "wall" | null = "wall") {
    const { b, axis, at, side } = this;
    const flip = (ring: readonly Flat[]) => ring.map(([s, y]): Flat => [s * side, y]);
    b.panel(skin, axis === "z" ? [0, 0, at] : [at, 0, 0], axis === "z" ? [side, 0, 0] : [0, 0, side], [0, 1, 0], flip([[from, low], [to, low], [to, high], [from, high]]), gaps.map((g) => flip(outline(g))), { stop: stop ?? undefined });
    return this;
  }
  box(skin: Skin, s0: number, s1: number, y0: number, y1: number, d0: number, d1: number, stop?: "wall" | "block") {
    const [a, c] = [this.at + d0 * this.face, this.at + d1 * this.face].sort((p, q) => p - q);
    if (this.axis === "z") this.b.box(skin, s0, s1, y0, y1, a, c, { stop });
    else this.b.box(skin, a, c, y0, y1, s0, s1, { stop });
    return this;
  }
  /** A flat loose polygon, counter-clockwise as seen from the room. `s` runs along the wall. */
  private quad(skin: Skin, corners: readonly (readonly [s: number, y: number, d: number])[]) {
    const ring = corners.map(([s, y, d]) => this.point(s, y, d));
    this.b.face(skin, this.side > 0 ? ring : ring.reverse());
  }
  /** A frame round an opening: a flat band `wide`, standing `out` from the wall, and a lining that goes back to `deep`.
   * `inset` lets the band cover the edge of the opening. A doorway has no foot. */
  frame(skin: Skin, gap: Gap, wide: number, out: number, deep: number, { foot = true, inset = 0 } = {}) {
    const inner = outline({ ...gap, w: gap.w - inset * 2, low: gap.low + (foot ? inset : 0), high: gap.high - inset });
    const outer = outline({ ...gap, w: gap.w + wide * 2, low: gap.low - (foot ? wide : 0), high: gap.high + wide });
    inner.forEach(([s0, y0], i) => {
      if (!foot && i === 0) return;
      const j = (i + 1) % inner.length, [s1, y1] = inner[j], [a0, b0] = outer[i], [a1, b1] = outer[j];
      this.quad(skin, [[a0, b0, out], [a1, b1, out], [s1, y1, out], [s0, y0, out]]);
      this.quad(skin, [[s0, y0, out], [s1, y1, out], [s1, y1, -deep], [s0, y0, -deep]]);
      if (out > 0) this.quad(skin, [[a0, b0, 0], [a1, b1, 0], [a1, b1, out], [a0, b0, out]]);
    });
    return this;
  }
  /** Upright and level bars in an opening. They end at its curve. */
  bars(skin: Skin, gap: Gap, uprights: readonly number[], levels: readonly number[], d: number, size = 0.05) {
    const { at, w, low, high, round } = gap, r = w / 2, h = size / 2;
    const head = (s: number) => (round ? high - r + Math.sqrt(Math.max(0, r * r - (s - at) ** 2)) : high);
    const half = (y: number) => (round && y > high - r ? Math.sqrt(Math.max(0, r * r - (y - high + r) ** 2)) : r);
    for (const s of uprights) this.box(skin, s - h, s + h, low, head(s), d - h, d + h);
    for (const y of levels) this.box(skin, at - half(y), at + half(y), y - h, y + h, d - h, d + h);
    return this;
  }
  /** A flat sheet that fills an opening. */
  sheet(skin: Skin, gap: Gap, d: number, into: "loose" | "glass" = "loose") {
    const ring = outline(gap).map(([s, y]) => this.point(s, y, d));
    this.b.face(skin, this.side > 0 ? ring : ring.reverse(), into);
    return this;
  }
}

/** A hanging ring, open in the middle. Loose: it adds no collision. Used for the wood and blue rings over the serving counters. */
export function hangingRing(b: Builder, skin: Skin, x: number, z: number, inner: number, outer: number, low: number, high: number, steps = 28) {
  const p = (i: number, r: number, y: number): P3 => {
    const a = (i / steps) * 2 * Math.PI;
    return [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
  };
  for (let i = 0; i < steps; i++) {
    const j = i + 1;
    b.face(skin, [p(j, outer, low), p(i, outer, low), p(i, outer, high), p(j, outer, high)]);
    b.face(skin, [p(i, inner, low), p(j, inner, low), p(j, inner, high), p(i, inner, high)]);
    b.face(skin, [p(i, inner, low), p(i, outer, low), p(j, outer, low), p(j, inner, low)]);
    b.face(skin, [p(j, inner, high), p(j, outer, high), p(i, outer, high), p(i, inner, high)]);
  }
}
