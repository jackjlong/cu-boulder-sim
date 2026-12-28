import { blocks } from "../../kit/finish.ts";
import type { Part } from "../../kit/hall.ts";
import { block, facing, Frame, turnedShaft, type Sink, type Vec } from "../../kit/mesh.ts";
import type { Pt } from "../../kit/plan.ts";
import type { Elevation, Specimen } from "../../site.ts";
import { court, sand, lotParking, type Box } from "../../hill/box.ts";
import { chapter } from "../../hill/chapter.ts";
import { greekStrokes, greekWidth } from "../../hill/greek.ts";
import { letters } from "./south.ts";

// The yard of the party house on Pleasant Street, at true size and place: one unit is one metre, x east and z south of
// the campus origin. scripts/ground/hill.ts levels the courts and paints the walks. What is measured and what is
// estimated: docs/research/party-house.md.

// ---- What stands on it ----

/** One flat colour, for things too small to show a pattern. */
export const paint = (r: number, g: number, b: number) => blocks({ high: 40, long: 60, gap: 0, rough: 0, vary: 0, joint: [r, g, b], mix: [{ color: [r, g, b], share: 1 }] });
// Tones instead of finishes of their own keep the number of draws down.
export const coat = paint(0.5, 0.5, 0.5);
const redTimber: Vec = [0.36, 0.1, 0.075], darkTimber: Vec = [0.13, 0.062, 0.045], pipe: Vec = [1.3, 1.32, 1.34], bronze: Vec = [0.17, 0.12, 0.085], iron: Vec = [0.05, 0.05, 0.055];
export const leaves = blocks({
  high: 0.13, long: 0.16, gap: 0.02, rough: 1, vary: 0.3, broken: true, joint: [0.018, 0.035, 0.012],
  mix: [{ color: [0.05, 0.105, 0.028], share: 4 }, { color: [0.075, 0.15, 0.036], share: 3 }, { color: [0.035, 0.075, 0.024], share: 3 }],
});

export function toned(sink: Sink, tone: Vec, draw: () => void) {
  sink.tone = tone;
  draw();
  sink.tone = [1, 1, 1];
}
const square = (w: number, e: number, n: number, s: number): Pt[] => [[w, n], [e, n], [e, s], [w, s]];

/** Timber edging or a low wall whose top steps with the ground. */
const timbers = (from: Pt, to: Pt, up: number, thick = 0.2): Part => ({ sink, ground, low }) => {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const g = new Frame([from[0], 0, from[1]], -(to[1] - from[1]), to[0] - from[0]);
  const count = Math.max(1, Math.round(long / 4));
  toned(sink, redTimber, () => {
    for (let i = 0; i < count; i++) {
      const u0 = (long * i) / count, u1 = (long * (i + 1)) / count, ends = [g.at(u0, 0), g.at(u1, 0)].map(([x, , z]) => ground(x, z));
      block(sink, coat, g, [u0, u1], [Math.min(...ends) - 0.2, Math.max(...ends) + up], [-thick / 2, thick / 2], { back: true, bottom: false });
    }
  });
  low([g.at(0, 0, -thick / 2), g.at(long, 0, -thick / 2), g.at(long, 0, thick / 2), g.at(0, 0, thick / 2)].map(([x, , z]): Pt => [x, z]));
};

/** Bed in front of the porch, with three flagpoles, boulders and low plants. Photograph, 2014. */
const bed: Part = ({ sink, ground, low }) => {
  const [w, e, n, s] = [-695.1, -688.9, -105.9, -103.4];
  low(square(w, e, n, s));
  const f = facing((w + e) / 2, 0, s, 180), half = (e - w) / 2, y = ground((w + e) / 2, s);
  toned(sink, redTimber, () => {
    block(sink, coat, f, [-half, half], [y - 0.2, y + 0.45], [-0.2, 0], { back: true });
    for (const u of [-half, half - 0.2]) block(sink, coat, f, [u, u + 0.2], [y - 0.2, y + 0.45], [n - s, -0.2], { back: true });
  });
  toned(sink, [0.16, 0.1, 0.07], () => block(sink, coat, f, [-half + 0.2, half - 0.2], [y, y + 0.36], [n - s, -0.2], { left: false, right: false, front: false, bottom: false }));
  if (sink.far) return;
  for (const [u, r, h] of [[-1.75, 0.42, 0.55], [1.2, 0.5, 0.5]]) toned(sink, [0.95, 0.86, 0.74], () => turnedShaft(sink, "concrete", f.at(u, y + 0.3, -1.1), [[0, r], [h * 0.6, r * 0.86], [h, r * 0.35]], 7, true));
  for (const [u, r] of [[-2.6, 0.3], [-0.5, 0.42], [0.35, 0.28], [2.5, 0.34]]) turnedShaft(sink, leaves, f.at(u, y + 0.32, -0.85), [[0, r * 0.7], [r * 0.7, r], [r * 1.5, r * 0.45]], 7, true);
};

/** Colorado, United States and chapter flags hang still. Plain fields, because the devices are too small to read. */
const flags: Part = ({ sink, ground }) => {
  const y = ground(-692, -103.8) + 0.3;
  ([[-694, 7.6, [[0.06, 0.1, 0.36], [1.3, 1.3, 1.3], [0.06, 0.1, 0.36]]], [-692, 8.2, [[0.9, 0.06, 0.08], [1.3, 1.3, 1.3], [0.9, 0.06, 0.08], [1.3, 1.3, 1.3], [0.9, 0.06, 0.08]]], [-690, 7.6, [[0.05, 0.05, 0.05], [1.35, 0.85, 0.1], [0.05, 0.05, 0.05]]]] as [number, number, Vec[]][]).forEach(([x, high, stripes]) => {
    const f = facing(x, y, -103.85, 180);
    turnedShaft(sink, "steel", f.at(0, 0), [[0, 0.075], [high, 0.04]], sink.far ? 4 : 8);
    if (!sink.far) toned(sink, [1.2, 0.8, 0.25], () => turnedShaft(sink, coat, f.at(0, high), [[0, 0.03], [0.05, 0.09], [0.12, 0.09], [0.17, 0.02]], 8, true));
    stripes.forEach((tone, i) => toned(sink, tone, () => {
      const a = 0.05 + (i * 0.34) / stripes.length, b = 0.05 + ((i + 1) * 0.34) / stripes.length, w = (k: number) => (k % 2 ? 0.07 : -0.05);
      for (const side of [-1, 1]) sink.face(coat, [f.at(a, high - 1.65, w(i)), f.at(b, high - 1.55, w(i + 1)), f.at(b, high - 0.12, w(i + 1)), f.at(a, high - 0.12, w(i))], [0, 0, side]);
    }));
  });
};

const pergola: Box = [-705.5, -701.6, -111.2, -107];
/** Dark timber pergola over a concrete pad, two metal picnic tables and a bench. Photographs, 2014. */
const shelter: Part = ({ sink, ground, low }) => {
  const [w, e, n, s] = pergola, y = Math.max(ground(w, n), ground(e, s), ground(w, s)) + 0.06;
  const f = facing((w + e) / 2, y, (n + s) / 2, 180), a = (e - w) / 2, b = (s - n) / 2;
  block(sink, "concrete", f, [-a - 0.2, a + 0.2], [-0.5, 0], [-b - 0.2, b + 0.2], { back: true, bottom: false });
  toned(sink, darkTimber, () => {
    for (const u of [-a + 0.15, a - 0.15]) {
      for (const v of [-b + 0.15, b - 0.15]) {
        block(sink, coat, f, [u - 0.1, u + 0.1], [0, 2.45], [v - 0.1, v + 0.1], { back: true, bottom: false });
        const [x, , z] = f.at(u, 0, v);
        low(square(x - 0.12, x + 0.12, z - 0.12, z + 0.12));
      }
      block(sink, coat, f, [u - 0.06, u + 0.06], [2.4, 2.65], [-b - 0.35, b + 0.35], { back: true });
    }
    if (sink.far) block(sink, coat, f, [-a - 0.4, a + 0.4], [2.65, 2.8], [-b - 0.2, b + 0.2], { back: true });
    else for (let i = 0; i <= 10; i++) {
      const v = -b + (2 * b * i) / 10;
      block(sink, coat, f, [-a - 0.45, a + 0.45], [2.65, 2.82], [v - 0.03, v + 0.03], { back: true });
    }
  });
  for (const v of [-1, 0.95]) {
    const [x, , z] = f.at(-0.25, 0, v);
    low(square(x - 0.95, x + 0.95, z - 0.75, z + 0.75));
    if (!sink.far) picnic(sink, x, y, z);
  }
};
function picnic(sink: Sink, x: number, y: number, z: number) {
  const f = facing(x, y, z, 180);
  toned(sink, iron, () => {
    block(sink, coat, f, [-0.92, 0.92], [0.72, 0.76], [-0.38, 0.38], { back: true });
    for (const w of [-0.65, 0.65]) block(sink, coat, f, [-0.92, 0.92], [0.42, 0.46], [w - 0.13, w + 0.13], { back: true });
    for (const u of [-0.6, 0.6]) {
      block(sink, coat, f, [u - 0.03, u + 0.03], [0, 0.05], [-0.7, 0.7], { back: true, bottom: false });
      block(sink, coat, f, [u - 0.03, u + 0.03], [0.05, 0.72], [-0.06, 0.06], { back: true, top: false, bottom: false });
      block(sink, coat, f, [u - 0.03, u + 0.03], [0.37, 0.42], [-0.7, 0.7], { back: true });
    }
  });
}

/** The bronze buffalo of 2015 stands in front of the house on a stone slab. Its exact spot is an estimate. */
const buffalo: Part = ({ sink, ground, low }) => {
  const [x, z] = [-692, -100.6], y = ground(x, z), f = facing(x, y, z, 180);
  low(square(x - 1.05, x + 1.05, z - 0.5, z + 0.5));
  block(sink, "concrete", f, [-1.05, 1.05], [-0.2, 0.32], [-0.5, 0.5], { back: true, bottom: false });
  if (sink.far) return toned(sink, bronze, () => block(sink, coat, f, [-0.75, 0.8], [0.6, 1.35], [-0.2, 0.2], { back: true }));
  // Rings along the body from tail to brow: place, middle height, half height and half width.
  const rings = [[-0.8, 0.98, 0.1, 0.07], [-0.68, 1, 0.24, 0.17], [-0.35, 0.99, 0.27, 0.2], [0, 1.03, 0.32, 0.23], [0.32, 1.12, 0.41, 0.25], [0.55, 1.08, 0.36, 0.22], [0.72, 0.95, 0.27, 0.18], [0.9, 0.84, 0.2, 0.13], [1.02, 0.76, 0.1, 0.08]];
  const n = 10, skin: Vec[][] = [], normals: Vec[][] = [];
  for (const [u, mid, high, wide] of rings) {
    const angles = Array.from({ length: n + 1 }, (_, i) => (i / n) * Math.PI * 2);
    skin.push(angles.map((a) => f.at(u, 0.32 + mid - 0.32 + Math.sin(a) * high, Math.cos(a) * wide)));
    normals.push(angles.map((a): Vec => [0, Math.sin(a), Math.cos(a)]));
  }
  toned(sink, bronze, () => {
    sink.skin(coat, skin, normals);
    for (const [u, w] of [[-0.6, 0.11], [-0.5, -0.11], [0.32, 0.12], [0.45, -0.12]]) turnedShaft(sink, coat, f.at(u, 0.32, w), [[0, 0.05], [0.3, 0.045], [0.6, 0.1]], 6);
    for (const w of [-1, 1]) sink.face(coat, [f.at(0.82, 1, w * 0.1), f.at(0.9, 0.98, w * 0.11), f.at(0.88, 1.18, w * 0.24)], [0, 0.3, w]);
    // Beard and tail.
    turnedShaft(sink, coat, f.at(0.86, 0.45, 0), [[0, 0.01], [0.22, 0.08]], 6);
    turnedShaft(sink, coat, f.at(-0.84, 0.6, 0), [[0, 0.03], [0.12, 0.025], [0.42, 0.02]], 5);
  });
};

/** Painted lines that follow the ground. */
function line(sink: Sink, ground: Elevation, points: readonly Pt[], wide = 0.06) {
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]], long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(long / 1.5);
    const sx = (-(b[1] - a[1]) / long) * (wide / 2), sz = ((b[0] - a[0]) / long) * (wide / 2);
    const at = (t: number, s: number): Vec => {
      const x = a[0] + (b[0] - a[0]) * t + sx * s, z = a[1] + (b[1] - a[1]) * t + sz * s;
      return [x, ground(x, z) + 0.03, z];
    };
    for (let k = 0; k < n; k++) sink.face(coat, [at(k / n, -1), at((k + 1) / n, -1), at((k + 1) / n, 1), at(k / n, 1)], [0, 1, 0]);
  }
}

/** Two barbecues by the west deck and a bicycle rack by the court. Listed by the chapter. Places are estimates. */
const extras: Part = ({ sink, ground, low }) => {
  for (const x of [-703.6, -702.2]) {
    const z = -119, f = facing(x, ground(x, z), z, 180);
    low(square(x - 0.5, x + 0.5, z - 0.35, z + 0.35));
    if (sink.far) continue;
    toned(sink, iron, () => {
      block(sink, coat, f, [-0.4, 0.4], [0.1, 0.8], [-0.25, 0.25], { back: true });
      block(sink, coat, f, [-0.42, 0.42], [0.82, 1.1], [-0.28, 0.22], { back: true });
      for (const u of [-0.72, 0.42]) block(sink, coat, f, [u, u + 0.3], [0.76, 0.8], [-0.22, 0.22], { back: true });
    });
    block(sink, "steel", f, [-0.3, 0.3], [0.93, 0.96], [0.22, 0.27]);
  }
};


const gravel: Vec = [0.95, 0.86, 0.74], mulch: Vec = [0.2, 0.11, 0.07];
/** Fence, hedge and red timbers round the two street sides, open at both walks. Photographs, 2005 to 2014. */
const FENCE = -96.1, SIDE = -675.1;
const runs: readonly (readonly [from: Pt, to: Pt])[] = [
  [[-719.2, FENCE], [-699.7, FENCE]], [[-696.7, FENCE], [-684.6, FENCE]], [[-681.8, FENCE], [SIDE, FENCE]], [[SIDE, FENCE], [SIDE, -121.5]],
];
const fence: Part = ({ sink, ground, low }) => {
  runs.forEach(([a, b], r) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(long / 2.45));
    // The frame looks at the street, which is south or east.
    const f = new Frame([a[0], 0, a[1]], r === 3 ? 1 : 0, r === 3 ? 0 : 1), sign = 1;
    const at = (u: number, w = 0): Pt => { const p = f.at(u * sign, 0, w); return [p[0], p[2]]; };
    low([at(0, -0.08), at(long, -0.08), at(long, 0.08), at(0, 0.08)]);
    const foot = (u: number, w = 0) => ground(...at(u, w));
    for (let i = 0; i <= n; i++) {
      const u = (long * i) / n, y = foot(u);
      // The corner post is drawn once.
      if (!(r === 3 && i === 0)) toned(sink, pipe, () => turnedShaft(sink, coat, f.at(u, y - 0.15), [[0, 0.092], [1.3, 0.088], [1.36, 0.06]], sink.far ? 5 : 10, true));
      if (i === n) continue;
      const v = (long * (i + 1)) / n, y1 = foot(v);
      toned(sink, pipe, () => { for (const h of sink.far ? [0.95] : [0.3, 0.68, 1.06]) pole(sink, f.at(u, y + h), f.at(v, y1 + h), 0.056, sink.far ? 4 : 8); });
    }
    // The hedge grows through the fence from behind, cut level a little under the top rail.
    const parts = Math.max(1, Math.round(long / 0.62));
    for (let i = 0; i < parts; i++) {
      const [u, v] = [(long * i) / parts, (long * (i + 1)) / parts], y = foot((u + v) / 2, -0.4);
      const wave = Math.sin(i * 2.3 + r) * 0.05, deep = Math.sin(i * 1.7 + r * 2) * 0.06;
      block(sink, leaves, f, [u, v], [y - 0.1, y + 0.95 + wave], [-0.85 - deep, -0.12 + deep], { back: true, bottom: false });
      if (sink.far) continue;
      sink.quiet = true;
      for (let k = 0; k < 5; k++) sprig(sink, f.at(u + ((v - u) * (k + 0.5)) / 5, y + 0.95 + wave, -0.5 + Math.sin(i * 7 + k * 3) * 0.3), 0.09 + Math.abs(Math.sin(i * 3 + k)) * 0.07);
      for (let k = 0; k < 3; k++) sprig(sink, f.at(u + ((v - u) * (k + 0.5)) / 3, y + 0.35 + Math.abs(Math.sin(i * 5 + k * 2)) * 0.45, -0.1 + deep), 0.1, f.out);
      sink.quiet = false;
    }
    // Two courses of red timber along the walk, and bark up to the fence.
    const beams = Math.max(1, Math.round(long / 2.44));
    for (let i = 0; i < beams; i++) {
      const [u, v] = [(long * i) / beams, (long * (i + 1)) / beams], top = Math.max(foot(u, 0.6), foot(v, 0.6));
      toned(sink, i % 2 ? redTimber : [0.42, 0.13, 0.1], () => block(sink, coat, f, [u, v - 0.015], [top - 0.3, top + 0.16], [0.5, 0.7], { back: true, bottom: false }));
      toned(sink, mulch, () => block(sink, coat, f, [u, v], [top - 0.3, top + 0.1], [-0.3, 0.5], { bottom: false, front: false, left: false, right: false }));
    }
  });
};
/** A round pole between two places. */
function pole(sink: Sink, a: Vec, b: Vec, r: number, sides = 8) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], long = Math.hypot(...d), flat = Math.hypot(d[0], d[2]) || 1e-6;
  const p: Vec = [-d[2] / flat, 0, d[0] / flat], q: Vec = [(-d[1] * d[0]) / flat / long, flat / long, (-d[1] * d[2]) / flat / long];
  const ring = (at: Vec) => Array.from({ length: sides + 1 }, (_, i): Vec => { const t = (i / sides) * Math.PI * 2, [c, s] = [Math.cos(t) * r, Math.sin(t) * r]; return [at[0] + p[0] * c + q[0] * s, at[1] + q[1] * s, at[2] + p[2] * c + q[2] * s]; });
  const out = Array.from({ length: sides + 1 }, (_, i): Vec => { const t = (i / sides) * Math.PI * 2, [c, s] = [Math.cos(t), Math.sin(t)]; return [p[0] * c + q[0] * s, q[1] * s, p[2] * c + q[2] * s]; });
  sink.skin(coat, [ring(a), ring(b)], [out, out]);
}
/** A few leaves that break the cut face of a hedge. */
function sprig(sink: Sink, [x, y, z]: Vec, r: number, out: Vec = [0, 1, 0]) {
  const turn = (x * 7.3 + z * 11.1) % 3.14, [c, s] = [Math.cos(turn) * r, Math.sin(turn) * r];
  const up = out[1] ? r * 1.5 : r * 0.7, lean = out[1] ? 0 : r * 0.8;
  for (const [a, b] of [[c, s], [-s, c]]) sink.face(leaves, [[x - a, y - 0.02, z - b], [x + a, y - 0.02, z + b], [x + a * 0.5 + out[0] * lean, y + up, z + b * 0.5 + out[2] * lean], [x - a * 0.6 + out[0] * lean, y + up * 0.8, z - b * 0.6 + out[2] * lean]], [out[0] * 0.5, 0.85, out[2] * 0.5]);
}

/** The arched board on the corner, cream with a dark rim and gold line, on two stone feet. Photographs, 2005. */
const board: Part = ({ sink, ground, low }) => {
  const [x, z] = [-677.4, -98.4], y = ground(x, z), f = facing(x, y, z, 157), half = 1.12;
  low([f.at(-1.2, 0, -0.2), f.at(1.2, 0, -0.2), f.at(1.2, 0, 0.2), f.at(-1.2, 0, 0.2)].map(([a, , b]): Pt => [a, b]));
  for (const u of [-0.75, 0.75]) {
    toned(sink, gravel, () => block(sink, "concrete", f, [u - 0.2, u + 0.2], [-0.2, 0.62], [-0.2, 0.2], { back: true, bottom: false }));
    toned(sink, iron, () => block(sink, coat, f, [u - 0.05, u + 0.05], [0.62, 0.9], [-0.05, 0.05], { back: true }));
  }
  const outline = (grow: number, w: number): Vec[] => [f.at(-half - grow, 0.86 - grow, w), f.at(half + grow, 0.86 - grow, w), ...Array.from({ length: 13 }, (_, i): Vec => { const t = 1 - i / 6; return f.at(t * (half + grow), 1.42 + grow + 0.42 * (1 - t * t), w); })];
  const face = (grow: number, w: number, tone: Vec) => toned(sink, tone, () => { sink.face(coat, outline(grow, w), f.out); sink.face(coat, outline(grow, -w), [-f.nx, 0, -f.nz]); });
  const [a, b] = [outline(0.07, -0.05), outline(0.07, 0.05)];
  toned(sink, iron, () => a.forEach((p, i) => { const j = (i + 1) % a.length; sink.face(coat, [b[i], p, a[j], b[j]], [p[0] - x, p[1] - y - 1.3, p[2] - z]); }));
  face(0.07, 0.05, iron);
  if (sink.far) return;
  face(0.03, 0.056, [1.2, 0.8, 0.25]);
  face(0, 0.06, [1.2, 1.16, 1]);
  const own: Pt = [x + f.nx * 0.045, z + f.nz * 0.045];
  const line = (text: string, up: number, high: number, most: number) => {
    // A long name is set smaller, so that it stays on the board.
    const size = Math.min(high, (most / text.length) * 1.32);
    letters({ text, at: own, faces: 157, y: y + up + (high - size) / 2, high: size, stroke: 0.17, finish: coat, tone: iron, out: 0.02 })({ sink } as never);
  };
  line(chapter.name, 1.4, 0.24, 1.86);
  line(chapter.sign[0], 1.17, 0.12, 1.7);
  line(chapter.sign[1], 0.98, 0.12, 1.7);
};

/** Full court with a basket at each end, orange keys and the letters in the middle circle. Photograph of about 2018. */
const orange: Vec = [1.27, 0.72, 0.12];
const games: Part = ({ sink, ground, low }) => {
  const [w, e, n, s] = court, x = (w + e) / 2, mid = (n + s) / 2;
  const lay = (points: readonly Pt[], tone: Vec, up: number) => toned(sink, tone, () => sink.face(coat, points.map(([a, b]): Vec => [a, ground(x, mid) + up, b]), [0, 1, 0]));
  lay(square(w, e, n, s), [0.075, 0.077, 0.082], 0.012);
  for (const [end, way] of [[n + 0.55, 1], [s - 0.55, -1]] as const) {
    const y = ground(x, end), f = facing(x, y, end - way * 0.3, way > 0 ? 180 : 0), key = end + way * 4.6;
    low(square(x - 0.15, x + 0.15, end - 0.45, end + 0.1));
    lay(square(x - 1.83, x + 1.83, Math.min(end, key), Math.max(end, key)), orange, 0.018);
    toned(sink, iron, () => {
      block(sink, coat, f, [-0.09, 0.09], [-0.2, 3.1], [-0.09, 0.09], { back: true });
      for (const u of [-0.32, 0.32]) pole(sink, f.at(0, 2.6, 0.05), f.at(u, 3.1, 1), 0.03, 5);
      pole(sink, f.at(0, 3.05, 0), f.at(0, 3.5, 1), 0.04, 6);
    });
    toned(sink, [0.5, 0.56, 0.6], () => block(sink, coat, f, [-0.91, 0.91], [2.9, 3.97], [1, 1.03], { back: true }));
    if (sink.far) continue;
    toned(sink, pipe, () => {
      for (const [u0, u1, v0, v1] of [[-0.94, 0.94, 2.87, 2.92], [-0.94, 0.94, 3.95, 4], [-0.94, -0.89, 2.87, 4], [0.89, 0.94, 2.87, 4], [-0.3, 0.3, 3.05, 3.09], [-0.3, 0.3, 3.46, 3.5], [-0.3, -0.26, 3.05, 3.5], [0.26, 0.3, 3.05, 3.5]]) block(sink, coat, f, [u0, u1], [v0, v1], [1.03, 1.04]);
      line(sink, ground, [[x - 1.83, end], [x - 1.83, key], [x + 1.83, key], [x + 1.83, end]]);
      line(sink, ground, Array.from({ length: 13 }, (_, i): Pt => { const a = (i / 12) * Math.PI; return [x + Math.cos(a) * 1.83, key + way * Math.sin(a) * 1.83]; }));
      line(sink, ground, Array.from({ length: 21 }, (_, i): Pt => { const a = (i / 20) * Math.PI; return [x + Math.cos(a) * 6, end + way * (0.9 + Math.sin(a) * 6)]; }));
      // The net.
      for (let i = 0; i < 12; i++) { const at = (k: number, r: number, v: number) => f.at(Math.cos((k / 12) * Math.PI * 2) * r, v, 1.3 + Math.sin((k / 12) * Math.PI * 2) * r); for (const k of [1, -1]) pole(sink, at(i, 0.225, 3.05), at(i + k, 0.13, 2.62), 0.004, 3); }
    });
    toned(sink, [1.1, 0.35, 0.06], () => { for (let i = 0; i < 14; i++) { const at = (k: number) => f.at(Math.cos((k / 14) * Math.PI * 2) * 0.23, 3.05, 1.3 + Math.sin((k / 14) * Math.PI * 2) * 0.23); pole(sink, at(i), at(i + 1), 0.011, 5); } });
  }
  // Middle circle.
  const round = (r: number, count = 22): Pt[] => Array.from({ length: count }, (_, i): Pt => { const a = (i / count) * Math.PI * 2; return [x + Math.cos(a) * r, mid + Math.sin(a) * r]; });
  lay(round(0.86), pipe, 0.02);
  lay(round(0.8), orange, 0.024);
  if (!sink.far) {
    const word = chapter.letters.join(""), long = greekWidth(word), high = Math.min(0.75, 1.3 / long);
    const flat = ground(x, mid) + 0.028;
    // Read from the porch deck, which is to the east, so the letters stand with their feet that way.
    toned(sink, iron, () => greekStrokes(word).forEach(([a, b, c, d]) => {
      const p = (u: number, v: number): Pt => [x - (v - 0.5) * high, mid - (u - long / 2) * high];
      const [q, r] = [p(a, b), p(c, d)], l = Math.hypot(r[0] - q[0], r[1] - q[1]), [sx, sz] = [(-(r[1] - q[1]) / l) * high * 0.07, ((r[0] - q[0]) / l) * high * 0.07];
      sink.face(coat, [[q[0] - sx, flat, q[1] - sz], [r[0] - sx, flat, r[1] - sz], [r[0] + sx, flat, r[1] + sz], [q[0] + sx, flat, q[1] + sz]], [0, 1, 0]);
    }));
    toned(sink, pipe, () => line(sink, ground, [[w + 0.25, n + 0.25], [e - 0.25, n + 0.25], [e - 0.25, s - 0.25], [w + 0.25, s - 0.25], [w + 0.25, n + 0.25]]));
    toned(sink, [1.2, 0.85, 0.15], () => { for (let a = lotParking[0] + 1; a < lotParking[1]; a += 2.75) line(sink, ground, [[a, -132.6], [a, -128.2]], 0.1); });
  }
  // Sand for volleyball in a timber frame, with its net.
  const [sw, se, sn, ss] = sand, net = (sn + ss) / 2, level = ground((sw + se) / 2, net);
  toned(sink, [1.24, 1, 0.68], () => sink.face(coat, [[sw, level + 0.05, sn], [se, level + 0.05, sn], [se, level + 0.05, ss], [sw, level + 0.05, ss]], [0, 1, 0]));
  for (const px of [sw + 1.2, se - 1.2]) {
    low(square(px - 0.08, px + 0.08, net - 0.08, net + 0.08));
    toned(sink, darkTimber, () => turnedShaft(sink, coat, [px, level - 0.2, net], [[0, 0.06], [2.7, 0.06]], sink.far ? 4 : 8, true));
  }
  low(square(sw + 1.2, se - 1.2, net - 0.02, net + 0.02));
  if (sink.far) return;
  const top = level + 2.43, g = facing(se - 1.2, 0, net, 0), long = se - sw - 2.4;
  toned(sink, pipe, () => {
    for (const [a, b] of [[top - 0.07, top], [top - 1, top - 0.95]]) block(sink, coat, g, [0, long], [a, b], [-0.01, 0.01], { back: true });
    sink.quiet = true;
    for (let i = 1; i < 60; i++) block(sink, coat, g, [(long * i) / 60 - 0.004, (long * i) / 60 + 0.004], [top - 0.95, top - 0.07], [-0.003, 0.003], { back: true, left: false, right: false, top: false, bottom: false });
    for (let i = 1; i < 6; i++) block(sink, coat, g, [0, long], [top - 0.95 + i * 0.147 - 0.004, top - 0.95 + i * 0.147 + 0.004], [-0.003, 0.003], { back: true, left: false, right: false, top: false, bottom: false });
    sink.quiet = false;
  });
};
/** Dark mesh on steel posts round the courts, as tall as a person and a half. Photograph of about 2018. */
const screen: Part = ({ sink, ground, low }) => {
  const [w, , n] = sand, e = court[1], s = -111.9;
  const sides: readonly (readonly [Pt, Pt])[] = [[[w - 0.4, n - 0.4], [e + 0.2, n - 0.4]], [[w - 0.4, n - 0.4], [w - 0.4, sand[3] + 0.4]], [[w - 0.4, sand[3] + 0.4], [court[0] - 0.7, sand[3] + 0.4]]];
  void s;
  for (const [a, b] of sides) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), f = new Frame([a[0], 0, a[1]], -(b[1] - a[1]), b[0] - a[0]), count = Math.max(1, Math.round(long / 2.8));
    low([f.at(0, 0, -0.05), f.at(long, 0, -0.05), f.at(long, 0, 0.05), f.at(0, 0, 0.05)].map(([x, , z]): Pt => [x, z]));
    for (let i = 0; i <= count; i++) {
      const u = (long * i) / count, p = f.at(u, 0), y = ground(p[0], p[2]);
      turnedShaft(sink, "steel", [p[0], y - 0.1, p[2]], [[0, 0.035], [2.4, 0.035]], sink.far ? 4 : 7, true);
      if (i === count) continue;
      const v = (long * (i + 1)) / count, q = f.at(v, 0), y1 = ground(q[0], q[2]);
      toned(sink, [0.05, 0.06, 0.055], () => { for (const side of [1, -1]) sink.face(coat, [f.at(u, y + 0.06, side * 0.008), f.at(v, y1 + 0.06, side * 0.008), f.at(v, y1 + 2.2, side * 0.008), f.at(u, y + 2.2, side * 0.008)], [f.nx * side, 0, f.nz * side]); });
      pole(sink, f.at(u, y + 2.25), f.at(v, y1 + 2.25), 0.025, sink.far ? 3 : 6);
    }
  }
};

export const yardParts: readonly Part[] = [
  bed, flags, shelter, buffalo, fence, board, games, screen, extras,
  timbers([-719, -111.5], [-705.9, -111.5], 0.42),
];

/** Trees seen in the photographs. Kinds, places and sizes are read by eye. */
const upright = (x: number, height: number): Specimen => ({ x, z: -110.6, height, crown: 0.62, form: "conifer", species: "spruce" });
export const yardTrees: readonly Specimen[] = [
  // Two young maples and a locust inside the fence, which shade the lawn.
  { x: -716.9, z: -98.3, height: 8.5, crown: 2.5, species: "maple" }, { x: -704.4, z: -98.6, height: 8, crown: 2.2, species: "ash" },
  { x: -679.4, z: -102.6, height: 12.5, crown: 4.1, species: "maple" }, { x: -677.8, z: -113.8, height: 13.5, crown: 4.4, species: "ash" },
  // Aspens by the west deck, and the row of arborvitae on the timber wall behind the lawn.
  { x: -706.6, z: -113.4, height: 7.5, crown: 1.5, species: "ash" }, { x: -693.9, z: -102.2, height: 6, crown: 1.2, species: "ash" }, { x: -689.6, z: -102, height: 6.4, crown: 1.25, species: "ash" },
  ...[-718.2, -716.9, -715.6, -714.3, -713, -711.7, -710.4].map((x, i) => upright(x, 2.9 + ((i * 7) % 5) * 0.14)),
];

/** The sidewalk of Pleasant Street, at the walk to the front steps. Looks north at the house. */
export const houseArrival = { x: -697.9, z: -94.3, yaw: -0.2, pitch: 0.14 };
/** The west lawn, with nothing standing in it. */
export const westLawn: Box = [-718, -706.5, -109.4, -97.6];
