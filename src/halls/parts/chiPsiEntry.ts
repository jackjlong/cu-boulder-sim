import { block, turnedShaft, type Finish, type Frame, type Pt, type Sink } from "../../kit/index.ts";
import { sweep, type Outline } from "./chiPsiTrim.ts";

// The white door porch of the Chi Psi lodge, 1080 14th Street. Widths and heights are read from the chapter's straight-on
// front, its night view and the 2004 press photograph of the lettering. Depths come from crossing the sight lines of the
// two oblique photographs, and are good to about 0.2 m.

const white = "whitePaint";
/** The door wall stands this far behind the brick. From afar the kit closes a void with a dark pane, so there it stands just in front. */
const BACK = -0.08, FAR_BACK = 0.02;
/** The porch in plan: a narrow part in front of a wider one, as half widths and distances from the brick. */
const FRONT = { half: 1.4, out: 1.5 }, REAR = { half: 2.03, out: 1.02 };
/** Middles of the round columns, right side: one under the front part and one under the wider part. */
export const porchColumns = { at: [[1.24, 1.34], [1.86, 0.86]] as readonly Pt[], radius: 0.15 };
/** Foot of the lintel and top of the cornice, which carries the pediment. */
const LINTEL = 2.98, SHELF = 3.64;

type Path = readonly Pt[];
type Deep = readonly [back: number, front: number];
const arc = (u: number, v: number, r: number, from: number, to: number, steps: number, end = r): Pt[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180, q = r + ((end - r) * i) / steps;
    return [u + Math.cos(a) * q, v + Math.sin(a) * q];
  });
const flip = (path: Path, side: number): Pt[] => path.map(([u, v]) => [u * side, v]);

/** A flat piece with thickness between two edges. `left` and `right` are as seen when walking along it. */
function strip(sink: Sink, finish: Finish, f: Frame, left: Path, right: Path, [w0, w1]: Deep) {
  const p = (path: Path, i: number, w: number) => f.at(path[i][0], path[i][1], w), n = left.length - 1;
  for (let i = 0; i < n; i++) {
    const j = i + 1;
    sink.face(finish, [p(left, i, w1), p(right, i, w1), p(right, j, w1), p(left, j, w1)]);
    sink.face(finish, [p(right, i, w1), p(right, i, w0), p(right, j, w0), p(right, j, w1)]);
    sink.face(finish, [p(left, i, w0), p(left, i, w1), p(left, j, w1), p(left, j, w0)]);
  }
  sink.face(finish, [p(left, 0, w0), p(right, 0, w0), p(right, 0, w1), p(left, 0, w1)]);
  sink.face(finish, [p(left, n, w1), p(right, n, w1), p(right, n, w0), p(left, n, w0)]);
}

/** The points of a path moved to its left. */
function beside(path: Path, by: (i: number) => number): Pt[] {
  return path.map(([u, v], i) => {
    const unit = (a: Pt, b: Pt): Pt => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const next = i < path.length - 1 ? unit(path[i], path[i + 1]) : unit(path[i - 1], path[i]), last = i ? unit(path[i - 1], path[i]) : next;
    // Corners are mitred, and very sharp ones cut short.
    const x = last[0] + next[0], y = last[1] + next[1], k = by(i) / Math.max(0.7, (x * x + y * y) / 2);
    return [u - y * k, v + x * k];
  });
}
const line = (sink: Sink, finish: Finish, f: Frame, path: Path, wide: number | ((i: number) => number), deep: Deep) => {
  const half = (i: number) => (typeof wide === "number" ? wide : wide(i)) / 2;
  strip(sink, finish, f, beside(path, half), beside(path, (i) => -half(i)), deep);
};
const box = (u0: number, u1: number, v0: number, v1: number): Pt[] => [[(u0 + u1) / 2, v0], [u0, v0], [u0, v1], [u1, v1], [u1, v0], [(u0 + u1) / 2, v0]];

// Slab capitals and old-style figures, on a height of 1. Each has its width, then its strokes.
const serif = (u: number, half = 0.15): Path[] => [0.035, 0.965].map((v) => [[u - half, v], [u + half, v]]);
const glyphs: Record<string, readonly [wide: number, ...strokes: Path[]]> = {
  C: [0.78, arc(0.42, 0.5, 0.42, 48, 312, 12), [[0.7, 0.68], [0.7, 0.97]]],
  H: [0.88, [[0.17, 0], [0.17, 1]], [[0.71, 0], [0.71, 1]], [[0.17, 0.5], [0.71, 0.5]], ...serif(0.17), ...serif(0.71)],
  I: [0.34, [[0.17, 0], [0.17, 1]], ...serif(0.17)],
  P: [0.7, [[0.17, 0], [0.17, 1]], [[0.17, 0.93], ...arc(0.42, 0.69, 0.24, 90, -90, 8), [0.17, 0.45]], ...serif(0.17)],
  S: [0.64, [...arc(0.32, 0.73, 0.23, 25, 270, 9), ...arc(0.32, 0.27, 0.23, 90, -155, 9).slice(1)]],
  1: [0.3, [[0.02, 0.8], [0.17, 0.94], [0.17, 0]]],
  0: [0.5, arc(0, 0, 1, 90, 450, 14).map(([u, v]): Pt => [0.24 + u * 0.18, 0.5 + v * 0.45])],
  8: [0.5, arc(0.24, 0.72, 0.19, -90, 270, 10), arc(0.24, 0.27, 0.22, 90, 450, 10)],
};
/** Raised dark letters centred on `u`. */
function lettering(sink: Sink, f: Frame, text: string, u: number, v: number, high: number, w: number) {
  const gap = 0.14, wide = [...text].reduce((sum, c) => sum + glyphs[c][0] + gap, -gap);
  let pen = u - (wide * high) / 2;
  for (const c of text) {
    const [own, ...strokes] = glyphs[c];
    // Each stroke stands a hair further out than the one before, so that crossings do not flicker.
    strokes.forEach((path, i) => line(sink, "black", f, path.map(([x, y]): Pt => [pen + x * high, v + y * high]), (path.length === 2 && path[0][1] === path[1][1] ? 0.09 : 0.16) * high, [w, w + 0.02 + i * 0.0012]));
    pen += (own + gap) * high;
  }
}

type Bay = { u: number; r: number; door: boolean };
const CROWN = 2.3, GLASS = 0.85;
/** One arched light with its glazing bars over a panel. The middle one is the door. */
function light(sink: Sink, f: Frame, { u, r, door }: Bay) {
  const spring = CROWN - r, steps = sink.far ? 6 : 12;
  const arch = (radius: number, foot: number): Pt[] => [[u - radius, foot], ...arc(u, spring, radius, 180, 0, steps), [u + radius, foot]];
  sink.face("glass", arch(r, GLASS).map(([x, y]) => f.at(x, y, (sink.far ? FAR_BACK : BACK) + 0.035)), f.out);
  if (sink.far) return;
  const edge = r + (door ? 0.1 : 0.07), bar = r / 3, front = BACK + 0.06;
  line(sink, white, f, arch(r + 0.012, GLASS), 0.05, [BACK, BACK + 0.075]);
  block(sink, white, f, [u - r - 0.037, u + r + 0.037], [GLASS - 0.05, GLASS + 0.02], [BACK, BACK + 0.085]);
  line(sink, white, f, arch(edge + 0.03, 0.02), 0.05, [BACK, BACK + 0.09]);
  line(sink, "dark", f, arch(edge, 0.02), 0.012, [BACK, BACK + 0.012]);
  for (const s of [-1, 1]) block(sink, white, f, [u + s * bar - 0.011, u + s * bar + 0.011], [GLASS, spring], [BACK, front], { top: false, bottom: false });
  for (let i = 1; i <= 3; i++) {
    const v = GLASS + ((spring - GLASS) * i) / 3;
    block(sink, white, f, [u - r, u + r], [v - 0.011, v + 0.011], [BACK, front - 0.004], { left: false, right: false });
  }
  line(sink, white, f, arc(u, spring, bar, 180, 0, 8), 0.022, [BACK, front]);
  block(sink, white, f, [u - 0.011, u + 0.011], [spring + bar, CROWN], [BACK, front - 0.002], { top: false, bottom: false });
  // The small keystone over each arch reaches the panels above.
  strip(sink, white, f, [[u - 0.05, spring + edge + 0.03], [u - 0.075, 2.6]], [[u + 0.05, spring + edge + 0.03], [u + 0.075, 2.6]], [BACK, BACK + 0.115]);
  const half = edge - 0.09;
  line(sink, white, f, box(u - half, u + half, 0.16, 0.7), 0.028, [BACK, BACK + 0.025]);
  block(sink, white, f, [u - half + 0.06, u + half - 0.06], [0.22, 0.64], [BACK, BACK + 0.018]);
  if (door) {
    const at = u + edge - 0.05;
    block(sink, "metal", f, [at - 0.016, at + 0.016], [0.94, 1.2], [BACK, BACK + 0.012]);
    block(sink, "metal", f, [at - 0.012, at + 0.012], [1.03, 1.07], [BACK, BACK + 0.06]);
  }
}

// The right half of the broken pediment, above the cornice: the middle of the swan-neck moulding, then its volute.
const neck: Path = [[1.66, 0.05], [1.56, 0.09], [1.45, 0.18], [1.32, 0.31], [1.17, 0.46], [1.03, 0.62], [0.9, 0.77]];
const eye: Pt = [0.56, 0.72];

function pediment(sink: Sink, f: Frame) {
  for (const s of [-1, 1]) {
    const path = flip([...neck, ...arc(eye[0], eye[1], 0.235, 45, sink.far ? 270 : 420, sink.far ? 5 : 18, sink.far ? 0.17 : 0.085)], s);
    const taper = (i: number) => (i < neck.length ? 0.13 : 0.13 - (0.075 * (i - neck.length + 1)) / (path.length - neck.length));
    // The moulding runs back to the block behind it.
    line(sink, white, f, path, taper, [REAR.out - FRONT.out, 0.27]);
    // The carved field below, which dips between the volute and the pedestal.
    const top = flip([...neck, [0.74, 0.86], [0.56, 0.9], [0.4, 0.84], [0.36, 0.6], [0.3, 0.45], [0.2, 0.5], [0, 0.5]], s), foot = top.map(([u]): Pt => [u, 0]);
    strip(sink, white, f, s > 0 ? foot : top, s > 0 ? top : foot, [0, 0.13]);
    if (sink.far) continue;
    // A raised fillet follows the upper edge. `flip` turns left into right.
    line(sink, white, f, beside(path, (i) => -s * taper(i) * 0.36), (i) => taper(i) * 0.28, [0.27, 0.31]);
    line(sink, white, f, arc(eye[0] * s, eye[1], 0.045, 90, -270, 12), 0.089, [0, 0.3]);
    sink.quiet = true;
    for (let i = 1; i < neck.length; i++) for (const t of [0, 0.34, 0.67]) {
      const [a, b] = [neck[i - 1], neck[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d: Pt = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      const u = a[0] + (b[0] - a[0]) * t + d[1] * -0.06, v = a[1] + (b[1] - a[1]) * t + d[0] * 0.06;
      if (v > 0.05) line(sink, white, f, flip([[u, v], [u - d[1] * 0.045, v + d[0] * 0.045]], s), 0.034, [0.13, 0.2]);
    }
    // Leaves and fruit in low relief. Their exact pattern is a guess.
    for (let i = 0; i < 34; i++) {
      const u = 0.33 + ((i * 0.618034) % 1) * 0.95, roof = Math.min(0.42, 1.36 - u) - 0.09, v = 0.06 + ((i * 0.381966 * 1.7) % 1) * Math.max(0.05, roof - 0.06);
      const turn = i * 2.4, long = 0.055 + (i % 3) * 0.012, slim = long * 0.55, tip = f.at(u * s, v, 0.152 + (i % 4) * 0.007);
      const ring = [0, 1, 2, 3].map((k) => { const a = turn + (k * Math.PI) / 2, q = k % 2 ? slim : long; return f.at(u * s + Math.cos(a) * q, v + Math.sin(a) * q, 0.13); });
      ring.forEach((p, k) => sink.face(white, [p, ring[(k + 1) % 4], tip]));
    }
    sink.quiet = false;
  }
  // The pedestal in the gap. An urn stood here once and is gone in later pictures.
  const side: Pt[] = [[0.21, 0], [0.2, 0.08], [0.14, 0.24], [0.115, 0.42], [0.125, 0.6]];
  strip(sink, white, f, flip(side, -1), side, [0, 0.31]);
  block(sink, white, f, [-0.16, 0.16], [0.6, 0.67], [0, 0.35]);
}

const mouldings: Outline = [
  [0, LINTEL], [0, 3.06], [0.015, 3.065], [0.015, 3.13], [0.05, 3.14], [0.05, 3.17], [0, 3.18], [0, 3.42], [0.03, 3.43], [0.03, 3.505],
  [0.08, 3.51], [0.12, 3.535], [0.2, 3.545], [0.2, 3.6], [0.235, 3.61], [0.27, 3.632], [0.27, SHELF], [-0.3, SHELF + 0.01],
];
const farMouldings: Outline = [[0, LINTEL], [0, 3.5], [0.27, 3.6], [0.27, SHELF], [-0.3, SHELF]];

/** The beam round the porch, its ceiling, and the solid block above that carries the pediment. */
function canopy(sink: Sink, f: Frame) {
  const { half: a, out: near } = FRONT, { half: b, out: far } = REAR;
  sweep(sink, white, f, [[-b, 0], [-b, far], [-a, far], [-a, near], [a, near], [a, far], [b, far], [b, 0]], sink.far ? farMouldings : mouldings);
  for (const [half, w0, w1] of [[b, -0.1, far], [a, far, near]])
    sink.face(white, [f.at(-half, LINTEL, w0), f.at(half, LINTEL, w0), f.at(half, LINTEL, w1), f.at(-half, LINTEL, w1)], [0, -1, 0]);
  // The sides of the block swing out to the cornice in a hollow curve that runs back to the brick.
  const g = f.shift(0, SHELF), high = 0.98, middle = 1.4;
  const curve: Path = [[middle, high], [1.41, 0.76], [1.45, 0.53], [1.55, 0.31], [1.71, 0.16], [1.95, 0.06], [2.24, 0.02]];
  const own = sink.far ? [curve[0], curve[3], curve[6]] : curve, foot = own.map(([u]): Pt => [u, 0]);
  strip(sink, white, g, own, foot, [0, far - 0.05]);
  strip(sink, white, g, flip([...own].reverse(), -1), flip([...foot].reverse(), -1), [0, far - 0.05]);
  block(sink, white, g, [-middle, middle], [0, high], [0, far + 0.03]);
  if (sink.far) return;
  block(sink, white, g, [-middle - 0.03, middle + 0.03], [high - 0.045, high + 0.01], [0, far + 0.065]);
  // A flat lamp in the ceiling.
  sink.tone = [1.25, 1.22, 1.1];
  block(sink, white, f, [-0.13, 0.13], [LINTEL - 0.03, LINTEL], [0.6, 0.72], { top: false });
  sink.tone = [1, 1, 1];
}

/** A plain round column with a square foot and head. */
function post(sink: Sink, f: Frame) {
  const r = porchColumns.radius, [x, y, z] = f.origin;
  if (sink.far) { turnedShaft(sink, white, [x, y, z], [[0, r], [LINTEL, r * 0.86]], 6); return; }
  block(sink, white, f, [-r * 1.38, r * 1.38], [0, 0.09], [-r * 1.38, r * 1.38], { back: true, bottom: false });
  const rows = [[0.09, 1.3], [0.12, 1.34], [0.16, 1.28], [0.18, 1.1], [0.21, 1.08], [0.24, 1], [1.1, 0.985], [2, 0.92], [2.72, 0.85], [2.74, 0.94], [2.77, 0.94], [2.78, 0.86], [2.86, 0.86], [2.9, 1.1], [2.92, 1.14]];
  smoothShaft(sink, f, rows.map(([v, k]) => [v, k * r]));
  block(sink, white, f, [-r * 1.22, r * 1.22], [2.92, LINTEL], [-r * 1.22, r * 1.22], { back: true, top: false });
}
/** White paint counts as a boarded finish in the kit, which lays it in flat facets. Paint on a turned post is smooth. */
function smoothShaft(sink: Sink, f: Frame, rows: readonly (readonly number[])[]) {
  const sides = 18, around = Array.from({ length: sides + 1 }, (_, i) => (i / sides) * 2 * Math.PI);
  sink.skin(white, rows.map(([v, r]) => around.map((a) => f.at(Math.sin(a) * r, v, Math.cos(a) * r))), rows.map((_, i) => {
    const [v0, r0] = rows[Math.max(0, i - 1)], [v1, r1] = rows[Math.min(rows.length - 1, i + 1)], l = Math.hypot(v1 - v0, r1 - r0) || 1;
    const flat = (v1 - v0) / l, up = (r0 - r1) / l;
    return around.map((a) => { const u = Math.sin(a) * flat, w = Math.cos(a) * flat; return [f.right[0] * u + f.out[0] * w, up, f.right[2] * u + f.out[2] * w] as const; });
  }));
}

/** The dentils, carving and letters on the front of the beam. The frame stands 0.17 m behind its face. */
function frieze(sink: Sink, f: Frame) {
  sink.quiet = true;
  for (let i = 0; i < 26; i++) {
    const u = 0.27 + (i >> 1) * 0.078, s = i % 2 ? 1 : -1;
    block(sink, white, f, [s * u - 0.025, s * u + 0.025], [3.435, 3.505], [0.195, 0.24], { top: false });
  }
  sink.quiet = false;
  // The keystone, with a leaf up each side of a plain rib, and the piece of cornice that breaks forward over it.
  strip(sink, white, f, [[-0.135, 3], [-0.19, 3.45]], [[0.135, 3], [0.19, 3.45]], [0, 0.27]);
  block(sink, white, f, [-0.22, 0.22], [3.45, 3.53], [0, 0.31]);
  block(sink, white, f, [-0.26, 0.26], [3.53, SHELF + 0.002], [0, 0.385]);
  block(sink, white, f, [-0.02, 0.02], [3.02, 3.44], [0.27, 0.29]);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const v = 3.03 + i * 0.075;
    line(sink, white, f, flip([[0.035, v], [0.08, v + 0.025], [0.115 + i * 0.008, v + 0.075]], s), (k) => 0.04 - k * 0.014, [0.27, 0.288]);
  }
  lettering(sink, f, "CHI", -0.46, 3.212, 0.178, 0.17);
  lettering(sink, f, "PSI", 0.44, 3.212, 0.178, 0.17);
  // A small square flower at each end.
  sink.quiet = true;
  for (const s of [-1, 1]) {
    block(sink, white, f, [s * 1.27 - 0.075, s * 1.27 + 0.075], [3.225, 3.375], [0.17, 0.182]);
    for (let i = 0; i < 4; i++) line(sink, white, f, [[s * 1.27, 3.3], [s * 1.27 + Math.cos(i * Math.PI / 2 + 0.78) * 0.06, 3.3 + Math.sin(i * Math.PI / 2 + 0.78) * 0.06]], 0.035, [0.18, 0.196 + i * 0.001]);
  }
  sink.quiet = false;
}

/**
 * Fills a void 3.05 m wide and 3.25 m high whose foot is the origin of `f`, and sets the porch in front of it.
 * The photographs show one door leaf in the middle arch. The wall beside the arches is mostly hidden, so its trim is a guess.
 */
export function lodgeEntry(sink: Sink, f: Frame) {
  const jamb = 1.49, hole = 1.53, back = sink.far ? FAR_BACK : BACK;
  block(sink, white, f, [-hole, hole], [0, 3.25], [back - 0.02, back], { left: false, right: false, top: false, bottom: false });
  block(sink, "concrete", f, [-hole, hole], [0, 0.02], [back, 0.03], { bottom: false });
  for (const s of [-1, 1]) {
    const across = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
    block(sink, white, f, across(jamb, 1.7), [0, LINTEL], [back, 0.04], { top: false, bottom: false });
    block(sink, white, f, across(1.68, 2.02), [0, LINTEL], [0, 0.17], { top: false, bottom: false });
    for (const [u, w] of porchColumns.at) post(sink, f.shift(s * u, 0, w));
    if (sink.far) continue;
    // Plinth, neck ring and head of the flat pillar on the brick.
    for (const [v0, v1, w] of [[0, 0.2, 0.2], [2.74, 2.77, 0.185], [2.88, LINTEL, 0.2]])
      block(sink, white, f, across(1.68 - (w - 0.17), 2.02 + (w - 0.17)), [v0, v1], [0, w], { bottom: v0 > 0, top: v1 < LINTEL });
  }
  for (const bay of [{ u: -1.04, r: 0.31, door: false }, { u: 0, r: 0.4, door: true }, { u: 1.04, r: 0.31, door: false }]) light(sink, f, bay);
  canopy(sink, f);
  pediment(sink, f.shift(0, SHELF, FRONT.out));
  if (sink.far) return;
  for (const [a, b] of [[-1.42, -0.5], [-0.42, 0.42], [0.5, 1.42]]) line(sink, white, f, box(a, b, 2.65, 2.93), 0.026, [BACK, BACK + 0.022]);
  lettering(sink, f, "1080", 0, 2.71, 0.16, BACK);
  frieze(sink, f.shift(0, 0, FRONT.out - 0.17));
}
