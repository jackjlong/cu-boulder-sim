import { block, facing, turnedShaft, type Finish, type Frame, type Mass, type Part, type Pt, type Row, type Sink, type Vec } from "../../kit/index.ts";
import { matches, places } from "../../kit/hall.ts";
import { lit } from "../../kit/lit.ts";
import { bearingOf, inside, sidesOf } from "../../kit/plan.ts";

// Parts that only the halls around the Norlin Quad need.

/** Strokes of the capitals on a grid 1 high: a width, then lines of points. Written for this file, after no typeface. */
const round = (x: number, y: number, rx: number, ry: number, from: number, to: number, steps = 7): [number, number][] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [x + Math.sin(a) * rx, y + Math.cos(a) * ry];
  });
type Letter = readonly [wide: number, ...lines: (readonly (readonly [number, number])[])[]];
const letters: Record<string, Letter> = {
  A: [0.74, [[0, 0], [0.37, 1], [0.74, 0]], [[0.13, 0.36], [0.61, 0.36]]],
  B: [0.5, [[0, 0], [0, 1], [0.22, 1], ...round(0.22, 0.76, 0.23, 0.24, 30, 180, 4), [0, 0.52]], [[0.22, 0.52], ...round(0.24, 0.26, 0.26, 0.26, 20, 180, 5), [0, 0]]],
  C: [0.78, round(0.46, 0.5, 0.46, 0.5, 45, -225, 9)],
  D: [0.72, [[0.24, 0], [0, 0], [0, 1], [0.24, 1], ...round(0.24, 0.5, 0.48, 0.5, 20, 180, 7)]],
  E: [0.46, [[0.46, 0], [0, 0], [0, 1], [0.46, 1]], [[0, 0.52], [0.4, 0.52]]],
  F: [0.44, [[0, 0], [0, 1], [0.44, 1]], [[0, 0.52], [0.38, 0.52]]],
  G: [0.82, [...round(0.46, 0.5, 0.46, 0.5, 45, -220, 9), [0.8, 0.12], [0.8, 0.44], [0.56, 0.44]]],
  H: [0.68, [[0, 0], [0, 1]], [[0.68, 0], [0.68, 1]], [[0, 0.52], [0.68, 0.52]]],
  I: [0, [[0, 0], [0, 1]]],
  K: [0.6, [[0, 0], [0, 1]], [[0.56, 1], [0, 0.42]], [[0.18, 0.6], [0.62, 0]]],
  L: [0.46, [[0, 1], [0, 0], [0.46, 0]]],
  M: [0.88, [[0, 0], [0.1, 1], [0.44, 0.1], [0.78, 1], [0.88, 0]]],
  N: [0.72, [[0, 0], [0, 1], [0.72, 0], [0.72, 1]]],
  O: [0.92, round(0.46, 0.5, 0.46, 0.5, 0, 360, 12)],
  P: [0.48, [[0, 0], [0, 1], [0.22, 1], ...round(0.22, 0.74, 0.26, 0.26, 30, 180, 4), [0, 0.48]]],
  R: [0.56, [[0, 0], [0, 1], [0.22, 1], ...round(0.22, 0.75, 0.25, 0.25, 30, 180, 4), [0, 0.5]], [[0.22, 0.5], [0.58, 0]]],
  S: [0.5, [...round(0.25, 0.75, 0.23, 0.25, 60, -160, 6), ...round(0.25, 0.26, 0.25, 0.26, 20, 245, 6)]],
  T: [0.62, [[0, 1], [0.62, 1]], [[0.31, 1], [0.31, 0]]],
  U: [0.66, [[0, 1], [0, 0.32], ...round(0.33, 0.32, 0.33, 0.32, 250, 110, 5), [0.66, 0.32], [0.66, 1]]],
  V: [0.7, [[0, 1], [0.35, 0], [0.7, 1]]],
  W: [1.06, [[0, 1], [0.27, 0], [0.53, 0.96], [0.79, 0], [1.06, 1]]],
  "0": [0.62, round(0.31, 0.5, 0.31, 0.5, 0, 360, 10)],
  "1": [0.24, [[0, 0.8], [0.16, 1], [0.16, 0]]],
  "2": [0.54, [...round(0.27, 0.72, 0.26, 0.28, -80, 130, 6), [0, 0], [0.54, 0]]],
  "8": [0.56, round(0.28, 0.76, 0.23, 0.24, 0, 360, 8), round(0.28, 0.26, 0.28, 0.26, 0, 360, 8)],
  "9": [0.58, [...round(0.29, 0.68, 0.29, 0.32, 80, 440, 9), [0.56, 0.5], [0.24, 0]]],
  ".": [0.04, [[0, 0], [0.04, 0.02]]],
  Y: [0.66, [[0, 1], [0.33, 0.5], [0.66, 1]], [[0.33, 0.5], [0.33, 0]]],
};
const GAP = 0.24, SPACE = 0.62;
const lengthOf = (text: string) => [...text].reduce((sum, c) => sum + (c === " " ? SPACE : letters[c][0] + GAP), -GAP);

/** Cut capitals, drawn as dark strokes a hair in front of the stone. `at` is the middle of the line and `wide` its length. */
export const carved = (o: { text: string; at: Pt; y: number; high: number; wide?: number; faces: number | string; finish?: Finish; stroke?: number; tone?: Vec }): Part => ({ sink }) => {
  if (sink.far) return;
  const f = facing(o.at[0], o.y, o.at[1], bearingOf(o.faces));
  const total = lengthOf(o.text), across = o.wide ? o.wide / total : o.high, t = (o.stroke ?? 0.055) * o.high;
  let pen = -total / 2;
  sink.quiet = true;
  sink.tone = o.tone ?? [0.3, 0.27, 0.24];
  for (const c of o.text) {
    if (c === " ") { pen += SPACE; continue; }
    const [wide, ...lines] = letters[c];
    for (const line of lines)
      for (let i = 1; i < line.length; i++) {
        const [x0, y0] = [(pen + line[i - 1][0]) * across, line[i - 1][1] * o.high], [x1, y1] = [(pen + line[i][0]) * across, line[i][1] * o.high];
        const long = Math.hypot(x1 - x0, y1 - y0);
        if (long < 1e-6) continue;
        const [dx, dy] = [(x1 - x0) / long, (y1 - y0) / long], e = t * 0.45;
        // Upright strokes are wider than level ones, as with a chisel.
        const w = t * (0.62 + 0.38 * Math.abs(dy));
        const p = (x: number, y: number, s: number) => f.at(x - dy * w * s, y + dx * w * s, 0.02);
        sink.face(o.finish ?? "limestone", [p(x0 - dx * e, y0 - dy * e, -1), p(x1 + dx * e, y1 + dy * e, -1), p(x1 + dx * e, y1 + dy * e, 1), p(x0 - dx * e, y0 - dy * e, 1)], f.out);
      }
    pen += wide + GAP;
  }
  sink.tone = [1, 1, 1];
  sink.quiet = false;
};

/** A ring of flat faces between two heights, for turrets, lantern bodies and spires. */
export function drum(sink: Sink, finish: Finish, [x, z]: Pt, rows: readonly (readonly [y: number, radius: number])[], sides: number, turn = 0) {
  const p = (i: number, [y, r]: readonly [number, number]): Vec => {
    const a = ((turn + (360 * (i + 0.5)) / sides) * Math.PI) / 180;
    return [x + Math.sin(a) * r, y, z - Math.cos(a) * r];
  };
  for (let k = 1; k < rows.length; k++)
    for (let i = 0; i < sides; i++) {
      const a = ((turn + (360 * (i + 1)) / sides) * Math.PI) / 180, [y0, r0] = rows[k - 1], [y1, r1] = rows[k];
      const front: Vec = Math.abs(y1 - y0) < 1e-6 ? [0, r1 < r0 ? 1 : -1, 0] : [Math.sin(a), (r0 - r1) / (y1 - y0), -Math.cos(a)];
      const ring = [p(i, rows[k - 1]), p(i + 1, rows[k - 1]), p(i + 1, rows[k]), p(i, rows[k])].filter((_, n) => (n < 2 ? r0 > 1e-4 || n === 0 : r1 > 1e-4 || n === 2));
      sink.face(finish, ring, front);
    }
}

/** A bronze wall lantern with six sides that narrow downward. `y` is the foot of the glass. */
export const lantern = (o: { at: readonly Pt[]; faces: number | string; y: number; high: number; radius?: number; out?: number }): Part => ({ sink }) => {
  if (sink.far) return;
  const way = bearingOf(o.faces), r = o.radius ?? 0.24, out = o.out ?? 0.42, { y, high } = o;
  for (const [x, z] of o.at) {
    const f = facing(x, 0, z, way), c = f.at(0, 0, out), p: Pt = [c[0], c[2]];
    lit.lamps.push({ x: p[0], y: y + high * 0.45, z: p[1], style: "wall" });
    block(sink, "metal", f, [-0.05, 0.05], [y + high * 0.25, y + high * 0.75], [0, 0.05]);
    block(sink, "metal", f, [-0.02, 0.02], [y + high * 0.98, y + high * 0.98 + 0.045], [0, out], { left: true });
    block(sink, "metal", f, [-0.02, 0.02], [y + 0.03, y + 0.07], [0, out]);
    sink.quiet = true;
    sink.tone = [1.2, 1.1, 0.92];
    drum(sink, "limestone", p, [[y, r * 0.52], [y + high * 0.82, r * 0.94]], 6, way);
    sink.tone = [1, 1, 1];
    sink.quiet = false;
    drum(sink, "metal", p, [[y - 0.16, 0.001], [y - 0.05, r * 0.3], [y, r * 0.62], [y + 0.04, r * 0.62]], 6, way);
    drum(sink, "metal", p, [[y + high * 0.8, r * 1.04], [y + high * 0.86, r * 1.12], [y + high * 0.9, r * 0.9], [y + high * 1.12, r * 0.3], [y + high * 1.25, 0.001]], 6, way);
    for (let i = 0; i < 6; i++) {
      const a = ((way + 60 * (i + 0.5)) * Math.PI) / 180, t = 0.014;
      const q = (v: number, k: number, s: number): Vec => [p[0] + Math.sin(a) * k + Math.cos(a) * t * s, v, p[1] - Math.cos(a) * k + Math.sin(a) * t * s];
      sink.face("metal", [q(y, r * 0.54, -1), q(y, r * 0.54, 1), q(y + high * 0.82, r * 0.97, 1), q(y + high * 0.82, r * 0.97, -1)], [Math.sin(a), 0, -Math.cos(a)]);
    }
  }
};

/** The west entrance photo shows two evergreen clumps. Vary the shoots by pot. */
function shrub(sink: Sink, x: number, y: number, z: number, r: number) {
  for (let i = 0; i < 42; i++) {
    const angle = i * 2.4 + z, c = Math.cos(angle), s = Math.sin(angle);
    const spread = Math.sqrt(i / 42), reach = r * spread * 0.76;
    const rise = r * (1.2 - 0.68 * spread ** 2 + 0.16 * Math.sin(7 * i + z));
    const point = (t: number, side = 0, lift = 0): Vec =>
      [x + c * reach * t - s * side, y + rise * t + lift, z + s * reach * t + c * side];
    // Overlapping sprays with a folded centre and brighter growing tips.
    for (let j = 0; j < 4; j++) {
      const t = j * 0.2, width = r * (0.17 - j * 0.018);
      const light = (0.6 + j * 0.21) * (1 + 0.24 * Math.cos(i * 4));
      sink.tone = [0.064 * light, 0.127 * light, 0.038 * light];
      for (const side of [-1, 1]) {
        const leaf = [point(t), point(t + 0.32, side * width, -0.03), point(t + 0.44)];
        sink.face("whitePaint", leaf);
        sink.face("whitePaint", leaf.reverse());
      }
    }
  }
  sink.tone = [1, 1, 1];
}

/** A tapered clay pot with a rolled lip. */
export const pot = (o: { at: readonly Pt[]; y: number; radius?: number; high?: number }): Part => ({ sink, low }) => {
  const r = o.radius ?? 0.45, h = o.high ?? 0.8;
  if (!sink.far) for (const [x, z] of o.at) {
    turnedShaft(sink, "clay", [x, o.y, z], [
      [0, r * 0.65], [h * 0.05, r * 0.69], [h * 0.79, r * 0.94],
      [h * 0.82, r * 1.01], [h * 0.96, r * 1.04], [h * 0.99, r * 1.02],
      [h, r * 0.98], [h, r * 0.92], [h * 0.97, r * 0.89], [h * 0.88, r * 0.87],
    ], 32);
    turnedShaft(sink, "dark", [x, o.y, z], [[h * 0.88, r * 0.88], [h * 0.9, 0.01]], 32);
    shrub(sink, x, o.y + h * 0.89, z, r);
  }
  for (const [x, z] of o.at) low([[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]);
};

/** A block with its own frame: middle of its back edge, the way it faces, and its size. */
export const slab = (o: { at: Pt; faces: number | string; wide: number; y: readonly [number, number]; deep: number; finish: Finish; far?: boolean; tone?: Vec }): Part => ({ sink }) => {
  if (sink.far && o.far === false) return;
  if (o.tone) sink.tone = o.tone;
  block(sink, o.finish, facing(o.at[0], 0, o.at[1], bearingOf(o.faces)), [-o.wide / 2, o.wide / 2], o.y, [0, o.deep], { back: true });
  sink.tone = [1, 1, 1];
};

/** Runs drawing code with a frame, for one-off pieces. */
export const own = (at: Pt, faces: number | string, draw: (sink: Sink, f: Frame) => void, far = true): Part => ({ sink }) => {
  if (sink.far && !far) return;
  draw(sink, facing(at[0], 0, at[1], bearingOf(faces)));
};

type Span = readonly [from: number, to: number, top: number];
/** A run of battlements in front of or on a wall. `at` is where u is 0, and spans say how high each stretch stands. */
export const battlement = (o: {
  at: Pt; faces: number | string; foot: number; spans: readonly Span[]; deep: number; finish: Finish; cap?: Finish; high?: number; lip?: number;
  /** One plain stretch at this height in the far version. */ far?: number;
}): Part => ({ sink }) => {
  const f = facing(o.at[0], 0, o.at[1], bearingOf(o.faces)), { deep, finish, cap = "limestone", high = 0.13, lip = 0.06 } = o;
  const ends = [Math.min(...o.spans.map((s) => s[0])), Math.max(...o.spans.map((s) => s[1]))] as const;
  if (sink.far) {
    const list: readonly Span[] = o.far === undefined ? o.spans : [[ends[0], ends[1], o.far]];
    for (const [a, b, y] of list) {
      sink.face(finish, [f.at(a, o.foot, 0), f.at(b, o.foot, 0), f.at(b, y, 0), f.at(a, y, 0)], f.out);
      sink.face(finish, [f.at(a, o.foot, -deep), f.at(b, o.foot, -deep), f.at(b, y, -deep), f.at(a, y, -deep)], [-f.nx, 0, -f.nz]);
      sink.face(cap, [f.at(a, y, 0), f.at(b, y, 0), f.at(b, y, -deep), f.at(a, y, -deep)], [0, 1, 0]);
    }
    for (const u of ends) { const y = list.find(([a, b]) => a === u || b === u)![2]; sink.face(finish, [f.at(u, o.foot, 0), f.at(u, o.foot, -deep), f.at(u, y, -deep), f.at(u, y, 0)], [f.right[0] * (u === ends[0] ? -1 : 1), 0, f.right[2] * (u === ends[0] ? -1 : 1)]); }
    return;
  }
  o.spans.forEach(([a, b, y], i) => {
    const left = o.spans[i - 1], right = o.spans[i + 1];
    // Only the part of an end that stands above its neighbour shows.
    block(sink, finish, f, [a, b], [o.foot, y - high], [-deep, 0], { back: true, top: false, bottom: false, left: !left, right: !right });
    for (const [n, u, s] of [[left, a, -1], [right, b, 1]] as const)
      if (n && n[2] < y) sink.face(finish, [f.at(u, n[2] - high, 0), f.at(u, n[2] - high, -deep), f.at(u, y - high, -deep), f.at(u, y - high, 0)], [f.right[0] * s, 0, f.right[2] * s]);
    const l = left && left[2] > y ? 0 : lip, r = right && right[2] > y ? 0 : lip;
    block(sink, cap, f, [a - l, b + r], [y - high, y], [-deep - lip, lip], { back: true });
  });
};

/** A buttress in stages. Each stage is [top, how far out], from the ground up, and ends in a sloped cap. */
export const buttress = (o: { at: readonly Pt[]; faces: number | string; wide: number; stages: readonly (readonly [top: number, out: number])[]; finish?: Finish; cap?: Finish; foot?: number; solid?: boolean }): Part => ({ sink, ground, low }) => {
  const { finish = "redAshlar", cap = "limestone" } = o, h = o.wide / 2;
  for (const [x, z] of o.at) {
    const f = facing(x, 0, z, bearingOf(o.faces));
    let foot = o.foot ?? ground(f.at(0, 0, 0.5)[0], f.at(0, 0, 0.5)[2]) - 0.5;
    // From afar one plain stage as high as the last one.
    const stages = sink.far ? [[o.stages[o.stages.length - 1][0], o.stages[Math.max(0, o.stages.length - 2)][1]] as const] : o.stages;
    stages.forEach(([top, out], i) => {
      const next = stages[i + 1]?.[1] ?? 0, drop = Math.min(0.9, (out - next) * 1.25);
      block(sink, finish, f, [-h, h], [foot, top - drop], [0, out], { bottom: false, top: false });
      const p = (u: number, y: number, w: number) => f.at(u, y, w), e = sink.far ? 0 : 0.05;
      const [y0, y1] = [top - drop, top];
      sink.face(cap, [p(-h - e, y0, out + e), p(h + e, y0, out + e), p(h + e, y1, next), p(-h - e, y1, next)], [f.nx, 0.6, f.nz]);
      for (const s of [-1, 1]) sink.face(sink.far ? finish : cap, [p((h + e) * s, y0 - e * 3, next), p((h + e) * s, y0 - e * 3, out + e), p((h + e) * s, y0, out + e), p((h + e) * s, y1, next)], [f.right[0] * s, 0, f.right[2] * s]);
      if (!sink.far) sink.face(cap, [p(-h - e, y0 - 0.15, out + e), p(h + e, y0 - 0.15, out + e), p(h + e, y0, out + e), p(-h - e, y0, out + e)], f.out);
      foot = top - drop - 0.05;
    });
    const [, deep] = o.stages[0];
    if (o.solid !== false) low([[-h, 0], [h, 0], [h, deep], [-h, deep]].map(([u, w]) => [f.at(u, 0, w)[0], f.at(u, 0, w)[2]]));
  }
};

/** Flat ribs along lines of points, for tracery in front of glass. Points are [across, up] from the middle of the sill. */
export function ribs(sink: Sink, finish: Finish, f: Frame, lines: readonly (readonly (readonly [number, number])[])[], wide: number, out: number, thick = 0.07) {
  for (const line of lines)
    for (let i = 1; i < line.length; i++) {
      const [x0, y0] = line[i - 1], [x1, y1] = line[i], long = Math.hypot(x1 - x0, y1 - y0);
      if (long < 1e-6) continue;
      const nx = (-(y1 - y0) / long) * (wide / 2), ny = ((x1 - x0) / long) * (wide / 2);
      const p = (x: number, y: number, s: number, w: number) => f.at(x + nx * s, y + ny * s, w);
      sink.face(finish, [p(x0, y0, -1, out), p(x1, y1, -1, out), p(x1, y1, 1, out), p(x0, y0, 1, out)], f.out);
      for (const s of [-1, 1]) sink.face(finish, [p(x0, y0, s, out), p(x1, y1, s, out), p(x1, y1, s, out - thick), p(x0, y0, s, out - thick)], [f.right[0] * nx * s, ny * s, f.right[2] * nx * s]);
    }
}
/** Points around a circle, or a quarter or half of one. Degrees run from straight up toward the right. */
export const ring = (x: number, y: number, r: number, steps = 12, from = 0, to = 360): [number, number][] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [x + Math.sin(a) * r, y + Math.cos(a) * r];
  });
/** A pointed arch between two uprights. */
export const pointed = (x0: number, x1: number, spring: number, rise: number, steps = 3): [number, number][] => {
  const half = (x1 - x0) / 2, r = (rise * rise + half * half) / (2 * half), most = Math.asin(Math.min(1, rise / r));
  const left = Array.from({ length: steps + 1 }, (_, i): [number, number] => [x0 + r - r * Math.cos((most * i) / steps), spring + r * Math.sin((most * i) / steps)]);
  return [...left, ...left.slice(0, -1).reverse().map(([x, y]): [number, number] => [x0 + x1 - x, y])];
};
/** Four lobes in a ring, as in the heads of Gothic windows. */
export const quatrefoil = (x: number, y: number, r: number): [number, number][][] => [
  ring(x, y, r, 14),
  ...[45, 135, 225, 315].map((a): [number, number][] => { const c = Math.sin((a * Math.PI) / 180), d = Math.cos((a * Math.PI) / 180); return [[x + c * r, y + d * r], [x + c * r * 0.55, y + d * r * 0.55]]; }),
];

/** Outlines of the masses that stand on the ground, to stop the walker where a hall and its survey outline differ. */
export const standing = (masses: readonly Mass[]) => masses.filter(({ foot }) => foot === undefined).map(({ outline }) => outline.map(([x, z]) => ({ x, z })));

const thinned = new WeakSet<Row>();
/** A row that the far version draws as flat panes, a tenth of the triangles. Needs `distant` among the hall's parts. */
export const thin = (row: Row): Row => {
  const own = { ...row, far: false };
  thinned.add(own);
  return own;
};
/** The flat panes of every `thin` row, for the far version only. */
export const distant = (masses: readonly Mass[]): Part => ({ sink, floor }) => {
  if (!sink.far) return;
  const boxes = masses.map(({ outline, foot, roof }) => ({ outline, foot: foot ?? -Infinity, top: "y" in roof ? roof.y : "eave" in roof ? roof.eave : Infinity }));
  masses.forEach((mass, m) => {
    for (const side of sidesOf(mass.outline)) {
      const spec = [...(mass.faces ?? [])].reverse().find(({ on }) => matches(on, side));
      const f = facing(side.a[0], 0, side.a[1], (Math.atan2(side.nx, -side.nz) * 180) / Math.PI);
      for (const row of spec?.rows ?? []) {
        if (!thinned.has(row)) continue;
        const { w, h, surround, head, fill } = row.put;
        for (const sill of [row.sill].flat() as number[])
          for (const u of places(row.at, side)) {
            const y = floor + sill, p = f.at(u, 0, 0.15);
            if (u < w / 2 || u > side.length - w / 2 || boxes.some((b, i) => i !== m && inside(b.outline, p[0], p[2]) && y > b.foot && y + h * 0.6 < b.top)) continue;
            const quad = (finish: Finish, e: number, low: number, high: number, out: number) => {
              // Curved heads lose their corners.
              const cut = head && head !== "flat" ? w * 0.3 : 0;
              const ring: [number, number][] = [[-w / 2 - e, low], [w / 2 + e, low], [w / 2 + e, high - cut], ...(cut ? [[w * 0.22, high], [-w * 0.22, high]] as [number, number][] : []), [-w / 2 - e, high - cut]];
              sink.face(finish, ring.map(([a, b]) => f.at(u + a, b, out)), f.out);
            };
            if (surround) quad(surround.finish ?? "limestone", surround.wide ?? 0.2, y - 0.16, y + h + (surround.head ?? surround.wide ?? 0.2), 0.07);
            quad(fill?.kind === "doors" || fill?.kind === "blind" ? (fill.finish ?? "metal") : "glass", 0, y, y + h, 0.14);
          }
      }
    }
  });
};

/** A shaft with cut corners, such as a square tower that turns to eight sides. Rows are [height, half its width, half the
 * width of its straight sides]. `faces` gives the finish between a row and the next: straight sides, then cut corners.
 * `bare` leaves out this much of the straight sides, measured from their middle, where a mass already draws them. */
export const cutShaft = (sink: Sink, [x, z]: Pt, rows: readonly (readonly [y: number, half: number, flat: number])[], faces: readonly (readonly [Finish, Finish?])[], top?: Finish, bare = 0) => {
  const ringOf = ([y, h, a]: readonly [number, number, number]): Vec[] => [[-a, -h], [a, -h], [h, -a], [h, a], [a, h], [-a, h], [-h, a], [-h, -a]].map(([u, w]) => [x + u, y, z + w]);
  for (let i = 1; i < rows.length; i++) {
    const [low, high] = [ringOf(rows[i - 1]), ringOf(rows[i])], [flat, cut = flat] = faces[i - 1];
    for (let k = 0; k < 8; k++) {
      const n = (k + 1) % 8, a = (k * Math.PI) / 4, tilt = rows[i][0] - rows[i - 1][0] < 0.01 ? (rows[i][1] < rows[i - 1][1] ? 9 : -9) : 0.2;
      if (bare && k % 2 === 0) {
        // Only the strips beside the part the mass draws.
        const f = facing(x, 0, z, k * 45), [[y0, h0, a0], [y1, h1, a1]] = [rows[i - 1], rows[i]];
        for (const s of [-1, 1]) if (Math.max(a0, a1) > bare + 0.01) sink.face(flat, [f.at(bare * s, y0, h0), f.at(a0 * s, y0, h0), f.at(a1 * s, y1, h1), f.at(bare * s, y1, h1)].filter((_, j) => j !== 2 || a1 > bare + 0.01), f.out);
        continue;
      }
      const corners = [low[k], low[n], high[n], high[k]].filter((p, j, all) => !all.some((q, m) => m < j && Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.005));
      if (corners.length > 2) sink.face(k % 2 ? cut : flat, corners, [Math.sin(a), tilt, -Math.cos(a)]);
    }
  }
  if (top) sink.face(top, ringOf(rows[rows.length - 1]), [0, 1, 0]);
};

const hooded = new WeakSet<Row>();
/** Marks a row of openings that gets a peaked stone hood from `hoods`. */
export const withHood = (row: Row): Row => {
  hooded.add(row);
  return row;
};
/** Peaked stone hoods with short legs, over arched windows. */
export const hoods = (masses: readonly Mass[], o: { wide?: number; peak?: number; leg?: number; out?: number } = {}): Part => ({ sink, floor }) => {
  const { wide = 0.23, peak = 0.4, leg = 0.45, out = 0.07 } = o;
  for (const mass of masses)
    for (const side of sidesOf(mass.outline)) {
      const spec = [...(mass.faces ?? [])].reverse().find(({ on }) => matches(on, side));
      const f = facing(side.a[0], 0, side.a[1], (Math.atan2(side.nx, -side.nz) * 180) / Math.PI);
      for (const row of spec?.rows ?? []) {
        if (!hooded.has(row)) continue;
        const { w, h, rise = 0.3, head } = row.put, r = w / 2, big = r + wide;
        for (const sill of [row.sill].flat() as number[])
          for (const u of places(row.at, side)) {
            const top = floor + sill + h, spring = top - rise;
            const curve = head === "point" ? 0.62 : 0.8;
            const inner: [number, number][] = [[-r, spring - leg], [-r, spring], [-r * 0.6, spring + rise * curve], [0, top], [r * 0.6, spring + rise * curve], [r, spring], [r, spring - leg]];
            const shoulder = head === "point" ? spring + rise * 0.72 : top + 0.12;
            const outer: [number, number][] = [[-big, spring - leg], [-big, spring + 0.1], [-big * 0.6, shoulder + 0.04], [0, top + peak], [big * 0.6, shoulder + 0.04], [big, spring + 0.1], [big, spring - leg]];
            const p = ([a, b]: [number, number], e: number) => f.at(u + a, b, e);
            for (let i = 1; i < 7; i++) {
              sink.face("limestone", [p(inner[i - 1], out), p(inner[i], out), p(outer[i], out), p(outer[i - 1], out)], f.out);
              if (sink.far) continue;
              const [a, b] = [outer[i - 1], outer[i]], nu = a[1] - b[1], nv = b[0] - a[0];
              sink.face("limestone", [p(a, 0), p(b, 0), p(b, out), p(a, out)], [f.right[0] * nu, nv, f.right[2] * nu]);
            }
          }
      }
    }
};

/** Moulded rings over an arch, or a whole round frame. Rings are [inner radius, outer radius, how far out]. Angles in degrees from the left. */
export function hoop(sink: Sink, finish: Finish, f: Frame, [u, y]: readonly [number, number], rings: readonly (readonly [number, number, number])[], from = 0, to = 180, steps = 14) {
  const n = sink.far ? Math.max(4, Math.round(steps / 2)) : steps, a = (i: number) => ((from + ((to - from) * i) / n) * Math.PI) / 180;
  const p = (i: number, r: number, w: number) => f.at(u - Math.cos(a(i)) * r, y + Math.sin(a(i)) * r, w);
  rings.forEach(([r0, r1, out], k) => {
    for (let i = 0; i < n; i++) {
      const m = (a(i) + a(i + 1)) / 2, away: Vec = [-f.right[0] * Math.cos(m), Math.sin(m), -f.right[2] * Math.cos(m)];
      sink.face(finish, [p(i, r0, out), p(i + 1, r0, out), p(i + 1, r1, out), p(i, r1, out)], f.out);
      if (sink.far) continue;
      const next = rings[k + 1]?.[2] ?? 0, last = rings[k - 1]?.[2] ?? 0;
      if (out > next) sink.face(finish, [p(i, r1, next), p(i + 1, r1, next), p(i + 1, r1, out), p(i, r1, out)], away);
      if (out > last) sink.face(finish, [p(i, r0, last), p(i + 1, r0, last), p(i + 1, r0, out), p(i, r0, out)], [-away[0], -away[1], -away[2]]);
    }
  });
}

/** An oval "limestone" shield with a raised rim. */
export function shield(sink: Sink, f: Frame, u: number, y: number, rx: number, ry: number, scroll: boolean) {
  const n = sink.far ? 10 : 20, p = (i: number, k: number, w: number) => { const a = (i * 2 * Math.PI) / n; return f.at(u + Math.sin(a) * rx * k, y + Math.cos(a) * ry * k * (Math.cos(a) < 0 ? 1.06 : 0.96), w); };
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) * 2 * Math.PI) / n, side = [f.right[0] * Math.sin(a), Math.cos(a), f.right[2] * Math.sin(a)] as const;
    sink.face("limestone", [p(i, 1, 0), p(i + 1, 1, 0), p(i + 1, 1, 0.13), p(i, 1, 0.13)], side);
    sink.face("limestone", [p(i, 1, 0.13), p(i + 1, 1, 0.13), p(i + 1, 0.8, 0.1), p(i, 0.8, 0.1)], f.out);
    if (!sink.far) sink.face("limestone", [p(i, 0.8, 0.1), p(i + 1, 0.8, 0.1), p(i + 1, 0.78, 0.05), p(i, 0.78, 0.05)], [-side[0], -side[1], -side[2]]);
  }
  sink.face("limestone", Array.from({ length: n }, (_, i) => p(i, 0.79, sink.far ? 0.1 : 0.05)), f.out);
  if (!scroll || sink.far) return;
  for (const s of [-1, 1]) for (const [du, dy, w, h] of [[0.72, 0.62, 0.11, 0.09], [0.98, 0.1, 0.07, 0.16], [0.8, -0.55, 0.08, 0.13], [0.3, 0.98, 0.14, 0.07]]) block(sink, "limestone", f, [u + s * du * rx - w, u + s * du * rx + w], [y + dy * ry - h, y + dy * ry + h], [0, 0.17]);
  block(sink, "limestone", f, [u - 0.1, u + 0.1], [y - ry * 1.12, y - ry * 0.95], [0, 0.17]);
}
