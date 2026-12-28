import { block, blocks, box, Frame, type Finish, type Part, type Pt, type Sink, type Vec } from "../../kit/index.ts";
import { lit } from "../../kit/lit.ts";

// Eaves, gable stones, porch stonework and fence of Pi Beta Phi, 890 11th Street. Positions are scene metres from the
// street view and the scan.

/** One even colour with a little grain, for single stones and bricks that take their own tone. */
export const single = (color: readonly [number, number, number], rough = 0.3) => blocks({ high: 30, long: 30, gap: 0, rough, vary: 0, joint: color, mix: [{ color, share: 1 }] });
export const stone = single([0.4, 0.33, 0.27], 0.5);
const redBrick = single([0.3, 0.1, 0.062]);

export type Side = "n" | "e" | "s" | "w";
/** Looks at a wall from outside. Across is z on the west, x on the south, and the same turned round on the other two. Up is the scene height. */
export const onWall = (side: Side, at: number) =>
  side === "w" ? new Frame([at, 0, 0], -1, 0) : side === "e" ? new Frame([at, 0, 0], 1, 0) : side === "n" ? new Frame([0, 0, at], 0, -1) : new Frame([0, 0, at], 0, 1);

/** A steady number from 0 to 1 for the nth piece. */
export const chance = (n: number) => Math.abs(Math.sin(n * 127.1 + 3.7) * 43758.5453) % 1;
export const toned = (sink: Sink, n: number, spread = 0.2) => {
  const k = 1 + (chance(n) - 0.5) * 2 * spread, warm = 1 + (chance(n + 0.37) - 0.5) * 0.12;
  sink.tone = [k * warm, k, k / warm];
};

/** A flat shape standing out from a wall, with its edges. Corners run counter-clockwise as seen from outside. */
export function plate(sink: Sink, finish: Finish, f: Frame, ring: readonly Pt[], out: number, back = 0) {
  sink.face(finish, ring.map(([u, v]) => f.at(u, v, out)), f.out);
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; sink.face(finish, [f.at(...p, back), f.at(...q, back), f.at(...q, out), f.at(...p, out)]); });
}
/** A straight stroke of a letter. */
export function stroke(sink: Sink, finish: Finish, f: Frame, [u0, v0]: Pt, [u1, v1]: Pt, wide: number, out: number, back = 0) {
  const long = Math.hypot(u1 - u0, v1 - v0), a = (-(v1 - v0) / long) * wide / 2, b = ((u1 - u0) / long) * wide / 2;
  plate(sink, finish, f, [[u0 - a, v0 - b], [u1 - a, v1 - b], [u1 + a, v1 + b], [u0 + a, v0 + b]], out, back);
}

type Run = readonly [side: Side, wall: number, y: number, ...ranges: (readonly [from: number, to: number])[]];
/** The eaves between the wall dormers. They flare: the last stretch of roof is much flatter than the rest. */
export const eaves = ({ roofing, runs }: { roofing: Finish; runs: readonly Run[] }): Part => ({ sink }) => {
  for (const [side, at, y, ...ranges] of runs) {
    const f = onWall(side, at), out = 0.72, drop = 0.34, deep = 0.13;
    for (const [from, to] of ranges) {
      const [a, b] = side === "w" || side === "s" ? [from, to] : [-to, -from], low = y - drop, p = (u: number, v: number, w: number): Vec => f.at(u, v, w);
      sink.face(roofing, [p(a, low, out), p(b, low, out), p(b, y + 0.03, -0.04), p(a, y + 0.03, -0.04)], [0, 1, 0]);
      sink.face("metal", [p(a, low - deep, out), p(b, low - deep, out), p(b, low, out), p(a, low, out)], f.out);
      sink.face("metal", [p(a, low - deep, 0), p(b, low - deep, 0), p(b, low - deep, out), p(a, low - deep, out)], [0, -1, 0]);
      for (const u of [a, b]) sink.face("metal", [p(u, low - deep, 0), p(u, low - deep, out), p(u, low, out), p(u, y, 0)], u === a ? [-f.right[0], 0, -f.right[2]] : f.right);
      if (!sink.far) block(sink, "black", f, [a, b], [low - 0.1, low - 0.01], [out, out + 0.08]);
    }
  }
};

/** Corbel stones that carry the overhang at the foot of each west gable. */
export const gableStones = (gables: readonly { x: number; from: number; to: number; y: number; out: number; right?: boolean }[]): Part => ({ sink }) => {
  if (sink.far) return;
  gables.forEach(({ x, from, to, y, out, right = true }, i) => {
    const f = onWall("w", x), run = Math.min(0.5, out);
    const shape = (corner: number, s: number): Pt[] => {
      const ring: Pt[] = [[corner - s * run, y - 0.27], [corner, y - 0.27], [corner + s * out, y - 0.1], [corner + s * out, y], [corner - s * run, y]];
      return s > 0 ? ring : ring.reverse();
    };
    toned(sink, i * 2, 0.12);
    plate(sink, stone, f, shape(from, -1), 0.05, -0.3);
    toned(sink, i * 2 + 1, 0.12);
    if (right) plate(sink, stone, f, shape(to, 1), 0.05, -0.3);
  });
  sink.tone = [1, 1, 1];
};

/** Bricks standing on end over the windows, as in the magazine's picture of the chimney. Each head is `[z, top, width]`. */
export const soldiers = ({ x, heads }: { brick: Finish; x: number; heads: readonly (readonly [number, number, number])[] }): Part => ({ sink }) => {
  if (sink.far) return;
  const f = onWall("w", x);
  sink.quiet = true;
  for (const [z, top, wide] of heads) {
    const n = Math.round((wide + 0.36) / 0.073), from = z - (n * 0.073) / 2;
    sink.tone = [1.1, 2.6, 3.4];
    plate(sink, redBrick, f, [[from, top + 0.055], [from + n * 0.073, top + 0.055], [from + n * 0.073, top + 0.265], [from, top + 0.265]], 0.003);
    for (let i = 0; i < n; i++) {
      toned(sink, i + z, 0.3);
      const a = from + i * 0.073 + 0.005, b = a + 0.063;
      sink.face(redBrick, [f.at(a, top + 0.06, 0.007), f.at(b, top + 0.06, 0.007), f.at(b, top + 0.26, 0.007), f.at(a, top + 0.26, 0.007)], f.out);
    }
  }
  sink.tone = [1, 1, 1];
  sink.quiet = false;
};

const curve = (cx: number, cy: number, rx: number, ry: number, from: number, to: number, n: number): Pt[] =>
  Array.from({ length: n + 1 }, (_, i): Pt => { const a = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const digits: Record<string, Pt[][]> = {
  "8": [curve(0.3, 0.76, 0.22, 0.23, 0, 360, 10), curve(0.3, 0.27, 0.28, 0.27, 0, 360, 10)],
  "9": [curve(0.3, 0.7, 0.27, 0.29, 0, 360, 10), [[0.57, 0.7], [0.5, 0.28], [0.22, 0.01]]],
  "0": [curve(0.3, 0.5, 0.28, 0.5, 0, 360, 12)],
};

type Porch = { brick: Finish; x: number; floor: number; north: number; south: number; from: number; to: number; deep: number; head: number; key: number; stairX: number; stairZ: number };
/** The stepped stone frame of the porch, its base blocks and house number, and the keystone of the stair window. */
export const porchFront = ({ x, floor, north, south, from, to, deep, head, key, stairX, stairZ }: Porch): Part => ({ sink, ground, low, step }) => {
  const f = onWall("w", x), middle = (from + to) / 2;
  step(box(x - 0.02, x + deep, from, to), () => floor, () => floor);
  for (const [a, b] of [[north - 0.06, from], [to, south + 0.06]]) {
    low(box(x - 0.12, x, a, b));
    block(sink, stone, f, [a, b], [ground(x, a) - 0.3, floor + 0.02], [-0.3, 0.12]);
  }
  if (sink.far) return;
  // The opening's brick sill lies level with the porch floor. A stone edge and a skim of concrete cover it.
  block(sink, stone, f, [from, to], [floor - 0.02, floor + 0.008], [-0.14, 0.125], { back: true });
  block(sink, "concrete", f, [from, to], [floor - 0.02, floor + 0.006], [-0.47, -0.14], { front: false, back: true, bottom: false });
  // The head of the opening curves down into both sides.
  const rx = 0.5, ry = 0.36;
  for (const s of [-1, 1]) {
    const edge = s < 0 ? from : to, arc = curve(edge - s * rx, head - ry - 0.004, rx, ry, s < 0 ? 171 : 9, 90, 7);
    // The corner comes first: the shape is filled from there.
    plate(sink, stone, f, [[edge, head], ...(s < 0 ? arc.reverse() : arc)], 0.025, -0.28);
  }
  // Each stone is `[from, to, foot, top]` for the left half. The right half mirrors it.
  const half: [number, number, number, number][] = [
    [-0.42, 0, 44.32, 44.72], [-0.34, 0, 44.73, 45.08], [-0.4, 0.38, 45.09, 45.27], [-0.05, 0.6, 45.28, 45.62], [0.61, 1.2, 45.09, 45.42], [0.61, 1.2, 45.43, 45.93],
  ];
  half.forEach(([a, b, c, d], i) => {
    for (const s of [-1, 1]) {
      const [u0, u1] = s < 0 ? [from + a, from + b] : [to - b, to - a];
      toned(sink, i * 3 + s, 0.13);
      plate(sink, stone, f, [[u0 + 0.004, c], [u1 - 0.004, c], [u1 - 0.004, d], [u0 + 0.004, d]], 0.025);
    }
  });
  toned(sink, 91, 0.1);
  plate(sink, stone, f, [[from + 0.39, 45.09], [from + 0.6, 45.09], [from + 0.6, 45.27], [from + 0.39, 45.27]], 0.025);
  plate(sink, stone, f, [[to - 0.6, 45.09], [to - 0.39, 45.09], [to - 0.39, 45.27], [to - 0.6, 45.27]], 0.025);
  // A darker square stands over the middle.
  plate(sink, stone, f, [[from + 1.21, 45.09], [to - 1.21, 45.09], [to - 1.21, 45.42], [from + 1.21, 45.42]], 0.045);
  sink.tone = [0.6, 0.5, 0.45];
  plate(sink, stone, f, [[from + 1.21, 45.43], [to - 1.21, 45.43], [to - 1.21, 45.93], [from + 1.21, 45.93]], 0.01);
  toned(sink, 17, 0.1);
  plate(sink, stone, onWall("w", stairX), [[stairZ - 0.11, key + 0.02], [stairZ + 0.11, key + 0.02], [stairZ + 0.15, key + 0.55], [stairZ - 0.15, key + 0.55]], 0.06);
  sink.tone = [1, 1, 1];
  sink.quiet = true;
  const inner = onWall("w", x + deep), high = 0.14;
  // The plain red door has a small barred window high up and a metal plate at its foot.
  const leaf = -DOOR.deep + 0.02, [u0, u1, v0, v1] = [middle - 0.27, middle + 0.27, floor + 1.27, floor + 1.71];
  block(sink, "black", inner, [u0 - 0.03, u1 + 0.03], [v0 - 0.03, v1 + 0.03], [leaf, leaf + 0.012]);
  sink.face("glass", [inner.at(u0, v0, leaf + 0.016), inner.at(u1, v0, leaf + 0.016), inner.at(u1, v1, leaf + 0.016), inner.at(u0, v1, leaf + 0.016)], inner.out);
  for (const u of [middle - 0.09, middle + 0.09]) block(sink, "black", inner, [u - 0.008, u + 0.008], [v0, v1], [leaf + 0.016, leaf + 0.026]);
  block(sink, "black", inner, [u0, u1], [(v0 + v1) / 2 - 0.008, (v0 + v1) / 2 + 0.008], [leaf + 0.016, leaf + 0.025]);
  block(sink, "steel", inner, [middle - 0.38, middle + 0.38], [floor + 0.05, floor + 0.27], [leaf, leaf + 0.008]);
  // The house number shines on the door, over its window.
  sink.tone = [1, 0.8, 0.48];
  "890".split("").forEach((digit, i) => {
    for (const line of digits[digit]) for (let k = 1; k < line.length; k++) {
      const p = ([u, v]: Pt): Pt => [middle - 0.22 + i * 0.17 + u * high, floor + 1.8 + v * high];
      stroke(sink, "whitePaint", inner, p(line[k - 1]), p(line[k]), 0.024, leaf + 0.012 + (k % 2) * 0.001, leaf);
    }
  });
  sink.tone = [1, 1, 1];
  sink.quiet = false;
};

/** How far the porch door stands behind its wall. */
export const DOOR = { deep: 0.12 };

const lampGlass = single([0.55, 0.47, 0.35], 0.02);
/** A black iron lantern with glass sides, on a west wall or hung from the porch ceiling at `ceiling`, `into` metres behind the wall. */
export const lantern = ({ x, z, y, ceiling, into = 0 }: { x: number; z: number; y: number; ceiling?: number; into?: number }): Part => ({ sink }) => {
  if (sink.far) return;
  const f = onWall("w", x), c = ceiling ? -into : 0.16, high = 0.27, r = 0.08;
  const bar = (u: number, w: number, half: number) => block(sink, "black", f, [z + u - half, z + u + half], [y, y + high], [c + w - half, c + w + half], { back: true, top: false, bottom: false });
  const [px, py, pz] = f.at(z, y + 0.1, c);
  lit.lamps.push({ x: px, y: py, z: pz, style: "wall" });
  sink.quiet = true;
  block(sink, lampGlass, f, [z - r, z + r], [y, y + high], [c - r, c + r], { back: true, top: false, bottom: false });
  for (const u of [-r, r]) for (const w of [-r, r]) bar(u, w, 0.011);
  for (const [u, w] of [[0, r], [0, -r], [r, 0], [-r, 0]]) bar(u, w, 0.006);
  block(sink, "black", f, [z - r - 0.02, z + r + 0.02], [y - 0.03, y], [c - r - 0.02, c + r + 0.02], { back: true });
  // A hipped cap with a knob.
  const wide = r + 0.05, foot = y + high, top = foot + 0.12, ring = (half: number, v: number): Vec[] => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([u, w]) => f.at(z + u * half, v, c + w * half));
  const under = ring(wide, foot), over = ring(0.025, top);
  under.forEach((p, i) => { const j = (i + 1) % 4; sink.face("black", [p, under[j], over[j], over[i]]); });
  sink.face("black", [...under].reverse(), [0, -1, 0]);
  block(sink, "black", f, [z - 0.018, z + 0.018], [top - 0.01, ceiling ?? top + 0.05], [c - 0.018, c + 0.018], { back: true });
  if (!ceiling) {
    block(sink, "black", f, [z - 0.05, z + 0.05], [y - 0.02, foot + 0.05], [0, 0.02]);
    block(sink, "black", f, [z - 0.014, z + 0.014], [foot - 0.02, foot + 0.01], [0.02, c]);
  }
  sink.quiet = false;
};

/** The low iron fence along the sidewalk: thin pickets between two rails, with a post every four metres. */
export const fence = ({ x, runs }: { x: number; runs: readonly (readonly [number, number])[] }): Part => ({ sink, ground, low }) => {
  for (const [from, to] of runs) low(box(x - 0.05, x + 0.05, from, to));
  if (sink.far) return;
  const high = 0.96, gap = 0.152;
  for (const [from, to] of runs) {
    const bays = Math.max(1, Math.round((to - from) / 3.9)), long = (to - from) / bays;
    for (let i = 0; i < bays; i++) {
      const z = from + i * long, foot = ground(x, z), next = ground(x, z + long), y = (u: number) => foot + ((next - foot) * u) / long, f = onWall("w", x).shift(z);
      for (const v of [0.13, high - 0.1]) for (const w of [-1, 1]) {
        sink.face("black", [f.at(0, foot + v - 0.016, w * 0.014), f.at(long, next + v - 0.016, w * 0.014), f.at(long, next + v + 0.016, w * 0.014), f.at(0, foot + v + 0.016, w * 0.014)], [f.nx * w, 0, 0]);
        if (w > 0) sink.face("black", [f.at(0, foot + v + 0.016, -0.014), f.at(long, next + v + 0.016, -0.014), f.at(long, next + v + 0.016, 0.014), f.at(0, foot + v + 0.016, 0.014)], [0, 1, 0]);
      }
      const n = Math.round(long / gap);
      sink.quiet = true;
      for (let k = 1; k < n; k++) { const u = (long * k) / n; block(sink, "black", f, [u - 0.008, u + 0.008], [y(u) + 0.05, y(u) + high], [-0.008, 0.008], { back: true, top: false, bottom: false }); }
      sink.quiet = false;
      for (const u of i === bays - 1 ? [0, long] : [0]) block(sink, "black", f, [u - 0.03, u + 0.03], [y(u) - 0.2, y(u) + 1.06], [-0.03, 0.03], { back: true, bottom: false });
    }
  }
};
