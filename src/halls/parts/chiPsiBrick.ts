import { block, blocks, type Finish, type Frame, type Pt, type Sink } from "../../kit/index.ts";

// Brickwork of the Chi Psi lodge, 1080 14th Street. Courses are 73 mm, counted off two photographs. Colours are read beside
// the white paint in the same light. Arches, panels and corner bricks follow the straight-on front and the two oblique views.

type Colour = readonly [number, number, number];
/** Thin brown-red bricks with some orange and some charcoal ones, in wide pale joints. */
const reds: readonly { color: Colour; share: number }[] = [
  { color: [0.204, 0.101, 0.065], share: 5 }, { color: [0.257, 0.14, 0.084], share: 3 },
  { color: [0.15, 0.086, 0.059], share: 3 }, { color: [0.099, 0.068, 0.053], share: 1.6 },
];
const tans: readonly { color: Colour; share: number }[] = [
  { color: [0.43, 0.32, 0.2], share: 4 }, { color: [0.36, 0.255, 0.155], share: 3 }, { color: [0.28, 0.19, 0.115], share: 1.4 },
];
const laid = { high: 0.073, long: 0.216, gap: 0.012, rough: 0.05, vary: 0.13 };
export const red = blocks({ ...laid, joint: [0.45, 0.385, 0.31], mix: reds });
/** The pale brick of the corners, the chimney tops and the whole foot of the house. */
export const tan = blocks({ ...laid, joint: [0.47, 0.4, 0.32], mix: tans });
/** The same brick where rain and soil have darkened it. */
export const soiled = blocks({ ...laid, joint: [0.36, 0.3, 0.235], mix: tans.map(({ color: [r, g, b], share }) => ({ color: [r * 0.78, g * 0.74, b * 0.7], share })) });
/** Bricks on end. The height puts a joint at the floor line, scene height 15.25. */
export const tanUpright = blocks({ ...laid, high: 15.25 / 70, long: 0.073, joint: [0.47, 0.4, 0.32], mix: tans });
/** Its joints fall at 22.643 and 24.219, the feet of the two upright courses on the third floor. */
export const redUpright = blocks({ ...laid, high: 0.1969, long: 0.073, joint: [0.45, 0.385, 0.31], mix: reds });

/** One plain colour for bricks drawn singly. `tone` makes it red, charcoal or mortar. */
const LEVEL = 0.36;
export const single = blocks({ high: 60, long: 90, gap: 0, rough: 0, vary: 0, joint: [LEVEL, LEVEL, LEVEL], mix: [{ color: [LEVEL, LEVEL, LEVEL], share: 1 }] });
const toned = ([r, g, b]: Colour, k = 1): Colour => [(r / LEVEL) * k, (g / LEVEL) * k, (b / LEVEL) * k];
const MORTAR = toned([0.43, 0.365, 0.295]);
const noise = (n: number) => Math.abs(Math.sin(n * 127.1 + 3.7) * 43758.5453) % 1;
const total = reds.reduce((sum, { share }) => sum + share, 0);
function brick(n: number): Colour {
  let pick = noise(n) * total, i = 0;
  while (i < reds.length - 1 && pick > reds[i].share) pick -= reds[i++].share;
  return toned(reds[i].color, 0.93 + noise(n + 0.5) * 0.16);
}
const plain: Colour = [1, 1, 1];

/** The part of a convex shape inside another one. Both run counter-clockwise. */
function clip(shape: readonly Pt[], region: readonly Pt[]): Pt[] {
  let ring = [...shape];
  for (let i = 0; i < region.length && ring.length; i++) {
    const [ax, ay] = region[i], [bx, by] = region[(i + 1) % region.length];
    const side = ([x, y]: Pt) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    ring = ring.flatMap((p, k): Pt[] => {
      const q = ring[(k + 1) % ring.length], a = side(p), b = side(q);
      const cut = (): Pt => [p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)];
      return a >= 0 ? (b < 0 ? [p, cut()] : [p]) : b >= 0 ? [cut()] : [];
    });
  }
  return ring;
}
const size = (ring: readonly Pt[]) => Math.abs(ring.reduce((sum, [x, y], i) => { const [p, q] = ring[(i + 1) % ring.length]; return sum + x * q - p * y; }, 0)) / 2;
/** A rectangle of brick, `turn` degrees off level, about its lower left corner. */
const tile = (x: number, y: number, long: number, high: number, turn: number): Pt[] => {
  const c = Math.cos((turn * Math.PI) / 180), s = Math.sin((turn * Math.PI) / 180);
  return ([[0, 0], [long, 0], [long, high], [0, high]] as const).map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]);
};
const JOINT = 0.012, HIGH = 0.073;

/** Size of the hole over a first-floor window: half its width, which is also its height, and how deep it is sunk. */
export const ARCH = { half: 0.69, deep: 0.1 };

/**
 * The blind arch over a first-floor window. `f` stands on the wall at the middle of the window head. A ring of bricks lies
 * flush with the wall, a second ring lies in the recess, and slanting bricks fill it around a dark diamond.
 */
export function blindArch(sink: Sink, f: Frame, seed: number) {
  if (sink.far) return;
  const { half: r, deep } = ARCH, outer = r + 0.212, inner = r - 0.105;
  const put = (shape: readonly Pt[], w: number, tone: Colour) => {
    if (size(shape) < 2e-4) return;
    sink.tone = tone;
    sink.face(single, shape.map(([u, v]) => f.at(u, v, w)), f.out);
  };
  const point = (a: number, q: number): Pt => [Math.cos(a) * q, Math.sin(a) * q];
  const ring = (from: number, to: number, count: number, w: number, salt: number) => {
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI) / count, b = ((i + 1) * Math.PI) / count, gap = 0.0055 / from;
      put([point(a, from), point(a, to), point(b, to), point(b, from)], w, MORTAR);
      put([point(a + gap, from), point(a + gap, to - 0.01), point(b - gap, to - 0.01), point(b - gap, from)], w + 0.004, brick(seed + salt + i));
    }
  };
  sink.quiet = true;
  ring(r, outer, 31, 0.004, 0);
  ring(inner, r, 27, 0.002 - deep, 100);
  // The field: on each half the bricks climb outward, so the two sides meet in a V.
  const foot = 0.098, steps = 9;
  const reach = Math.sqrt(inner ** 2 - foot ** 2);
  put([[-reach, foot], [reach, foot], ...Array.from({ length: 2 * steps + 1 }, (_, i) => point((i * Math.PI) / (2 * steps), inner)).filter(([, v]) => v > foot)], 0.002 - deep, MORTAR);
  for (const s of [-1, 1]) {
    const rim = Array.from({ length: steps + 1 }, (_, i) => point((i * Math.PI) / (2 * steps), inner - 0.008)).filter(([, v]) => v > foot + 0.02);
    const region: Pt[] = [[0.004, foot + 0.006], [Math.sqrt((inner - 0.008) ** 2 - foot ** 2), foot + 0.006], ...rim];
    const across = 0.216;
    for (let row = -7; row < 7; row++) for (let k = -2; k < 5; k++) {
      // Along the slope and up from it.
      const p = k * across + (row % 2 ? across / 2 : 0), q = row * HIGH + 0.02, c = Math.SQRT1_2;
      const shape = clip(tile((p - q) * c, (p + q) * c + foot, across - JOINT, HIGH - JOINT, 45), region);
      put(shape.map(([u, v]): Pt => [u * s, v]), 0.006 - deep, brick(seed + 200 + row * 13 + k * 7 + s));
    }
  }
  // The diamond: four dark bricks set round a half brick, like a pinwheel.
  const long = 0.187, wide = 0.082, full = long + wide, top = inner - 0.012;
  const base: Pt = [0, top - full * Math.SQRT2];
  put(tile(base[0], base[1] - 0.008, full + 0.006, full + 0.006, 45), 0.008 - deep, MORTAR);
  const local = (x: number, y: number, l: number, h: number, n: number) => {
    const c = Math.SQRT1_2;
    put(tile(base[0] + (x - y) * c, base[1] + (x + y) * c, l - JOINT, h - JOINT, 45), 0.012 - deep, toned([0.105, 0.07, 0.057], 0.9 + noise(seed + n) * 0.35));
  };
  local(0, 0, long, wide, 1); local(long, 0, wide, long, 2); local(wide, long, long, wide, 3); local(0, wide, wide, long, 4); local(wide, wide, long - wide, long - wide, 5);
  // Brick ends stand along the window head.
  put([[-r + 0.02, 0], [r - 0.02, 0], [r - 0.02, foot], [-r + 0.02, foot]], 0.009 - deep, MORTAR);
  for (let i = 0; i < 18; i++) {
    const u = -r + 0.03 + (i * (2 * r - 0.06)) / 18;
    put([[u, 0], [u + 0.066, 0], [u + 0.066, foot - 0.01], [u, foot - 0.01]], 0.013 - deep, brick(seed + 400 + i));
  }
  sink.quiet = false;
  // A plain pale keystone, and a pale block at each foot of the arch.
  sink.tone = [0.74, 0.7, 0.64];
  const key: Pt[] = [[-0.083, r - 0.01], [0.083, r - 0.01], [0.116, r + 0.335], [-0.116, r + 0.335]];
  sink.face("buff", key.map(([u, v]) => f.at(u, v, 0.03)), f.out);
  key.forEach(([u, v], i) => { const [x, y] = key[(i + 1) % 4]; sink.face("buff", [f.at(u, v, 0.03), f.at(u, v, i ? 0 : -deep), f.at(x, y, i ? 0 : -deep), f.at(x, y, 0.03)]); });
  for (const s of [-1, 1]) block(sink, "buff", f, s > 0 ? [r, r + 0.27] : [-r - 0.27, -r], [-0.235, 0.012], [0, 0.014]);
  sink.tone = plain;
}

/** Size of the sunk panel below a first-floor window. */
export const PANEL = { half: 0.69, high: 0.6, deep: 0.05 };

/** The bricks of that panel: a border of brick ends round slanting ones, in rings about a small diamond. `f` stands at the middle of its foot. */
export function brickPanel(sink: Sink, f: Frame, seed: number) {
  if (sink.far) return;
  const { half, high, deep } = PANEL, w = 0.005 - deep;
  const put = (shape: readonly Pt[], tone: Colour) => {
    if (size(shape) < 2e-4) return;
    sink.tone = tone;
    sink.face(single, shape.map(([u, v]) => f.at(u, v, w)), f.out);
  };
  sink.quiet = true;
  const box = (u0: number, u1: number, v0: number, v1: number): Pt[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const count = 19, pitch = (2 * half) / count, foot = 0.075, head = 0.1, side = 0.092;
  for (let i = 0; i < count; i++) {
    const u = -half + i * pitch;
    put(box(u + 0.004, u + pitch - 0.004, 0.004, foot - 0.005), brick(seed + i));
    put(box(u + 0.004, u + pitch - 0.004, high - head + 0.005, high - 0.004), brick(seed + 30 + i));
  }
  const rows = 6, step = (high - foot - head) / rows;
  for (const s of [-1, 1]) for (let i = 0; i < rows; i++)
    put(box(...(s > 0 ? [half - side + 0.005, half - 0.004] as const : [0.004 - half, side - 0.005 - half] as const), foot + i * step + 0.004, foot + (i + 1) * step - 0.004), brick(seed + 60 + i * s));
  const wide = half - side - 0.006, tall = (high - foot - head) / 2 - 0.004, mid = foot + tall + 0.004;
  const c = Math.SQRT1_2, pick = HIGH + 0.003;
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    const flip = (shape: readonly Pt[]) => { const ring = shape.map(([u, v]): Pt => [u * s, mid + v * t]); return s * t < 0 ? ring.reverse() : ring; };
    // Ring k lies between two slanting lines. A cross joint splits every second one.
    for (let k = 2; k < 14; k++) {
      const a = (k - 0.5) * pick + JOINT / 2, b = (k + 0.5) * pick - JOINT / 2;
      const cut = k % 2 ? 0.05 : -0.06, region = box(0.004, wide, 0.004, tall);
      for (const [q0, q1] of [[-1.2, cut - JOINT / 2], [cut + JOINT / 2, 1.2]]) {
        const at = (p: number, q: number): Pt => [(p - q) * c, (p + q) * c];
        put(flip(clip([at(a, q0), at(b, q0), at(b, q1), at(a, q1)], region)), brick(seed + 80 + k * 5 + s * 3 + t + q0));
      }
    }
  }
  for (const [i, j] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) {
    const at = (p: number, q: number): Pt => [(p - q) * c, mid + (p + q) * c], g = JOINT / 2, d = 1.5 * pick;
    put(clip([at(i * d + g, j * d + g), at((i + 1) * d - g, j * d + g), at((i + 1) * d - g, (j + 1) * d - g), at(i * d + g, (j + 1) * d - g)], box(-wide, wide, mid - tall, mid + tall)), brick(seed + 150 + i * 2 + j));
  }
  sink.quiet = false;
  sink.tone = plain;
}
/** What shows between those bricks. Its own finish, because the kit draws the back of the panel. */
export const mortar: Finish = blocks({ high: 60, long: 90, gap: 0, rough: 0, vary: 0, joint: [0.43, 0.365, 0.295], mix: [{ color: [0.43, 0.365, 0.295], share: 1 }] });

/**
 * Pale bricks toothed into one side of an outer corner, flush with the red ones. `side` is 1 when the wall runs to the right of
 * the corner. Three courses run long and six short, from the foot at `v0` up to `v1`.
 */
export function quoin(sink: Sink, f: Frame, side: number, v0: number, v1: number) {
  const out = sink.far ? 0.02 : 0.006, turn = 9 * HIGH;
  const put = (from: number, to: number, a: number, b: number) =>
    sink.face(tan, [f.at(side * from, a, out), f.at(side * to, a, out), f.at(side * to, b, out), f.at(side * from, b, out)], f.out);
  put(-0.005, 0.32, v0, v1);
  if (sink.far) return;
  // Teeth start on a course, which the wall counts from scene height 0.
  const first = Math.ceil((f.origin[1] + v0) / HIGH) * HIGH - f.origin[1];
  for (let v = first + 3 * HIGH; v < v1; v += turn) put(0.32, 0.4, v, Math.min(v1, v + 3 * HIGH));
}

/** Rain marks: the wall again, a little darker, in two narrow strips below the ends of a sill. */
export function streaks(sink: Sink, f: Frame, half: number, long: number, seed: number) {
  if (sink.far) return;
  sink.quiet = true;
  for (const s of [-1, 1]) {
    const u = s * (half - 0.05 - noise(seed + s) * 0.05), reach = long * (0.6 + noise(seed + s * 3) * 0.4);
    for (const [wide, part, k] of [[0.09, 1, 0.94], [0.05, 0.62, 0.88]]) {
      sink.tone = [k, k * 0.99, k * 0.97];
      const out = wide < 0.06 ? 0.005 : 0.003;
      sink.face(red, [f.at(u - wide / 2, -reach * part, out), f.at(u + wide / 2, -reach * part, out), f.at(u + wide / 2, 0, out), f.at(u - wide / 2, 0, out)], f.out);
    }
  }
  sink.quiet = false;
  sink.tone = plain;
}
