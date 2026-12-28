import { block, box, facing, railing, turnedShaft, type Frame, type Part, type Pt, type Sink } from "../../kit/index.ts";
import { lit } from "../../kit/lit.ts";
import { blackPaint, brick, brickArch, buffStone, chance, line, plain, round, strip, tint, tinted, white } from "./chiOmegaTrim.ts";

// What stands on the street front of Chi Omega: the stone door arch, the balcony over it, the letters, and the tower window under its
// broken pediment. Places were read from two photographs with solved cameras, which agree to a few centimetres.

export const door = { x: -168.2, z: 324.57 };
const floor = 11.15;

/** A coil that starts on its outer end, in turns. */
const coil = (u: number, v: number, r: number, from: number, turns: number, n: number, end = 0.25): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = ((from + turns * 360 * t) * Math.PI) / 180, k = r * (1 - (1 - end) * t); return [u + k * Math.cos(a), v + k * Math.sin(a)]; });
const iron = (sink: Sink, f: Frame, points: readonly Pt[], w: number, wide = 0.014) => line(sink, blackPaint, f, points, wide, w + 0.006, w - 0.006);

function entrance(sink: Sink) {
  const f = facing(door.x, 0, door.z, 90);
  // Stone: imposts, keystone and the ledge of the balcony, which the keystone meets.
  block(sink, buffStone, f, [-2.87, 2.65], [14.44, 14.6], [0, 0.25]);
  // Black door with six panels in a white frame.
  block(sink, blackPaint, f, [-0.535, 0.535], [floor + 0.02, 13.21], [-0.3, -0.26], { bottom: false });
  if (sink.far) return;
  for (const s of [-1, 1]) {
    block(sink, buffStone, f, s < 0 ? [-1, -0.7] : [0.7, 1], [13.2, 13.31], [0, 0.1]);
    block(sink, buffStone, f, s < 0 ? [-0.98, -0.7] : [0.7, 0.98], [floor, floor + 0.28], [0, 0.08], { bottom: false });
  }
  const key: Pt[] = [[-0.09, 13.95], [0.09, 13.95], [0.17, 14.45], [-0.17, 14.45]];
  sink.face(buffStone, key.map(([u, v]) => f.at(u, v, 0.13)), f.out);
  key.forEach(([u, v], i) => { const [p, q] = key[(i + 1) % 4]; sink.face(buffStone, [f.at(u, v, 0), f.at(p, q, 0), f.at(p, q, 0.13), f.at(u, v, 0.13)]); });
  for (const s of [-1, 1]) for (const [v0, v1] of [[11.36, 11.98], [12.14, 12.78], [12.9, 13.1]]) {
    const [u0, u1] = s < 0 ? [-0.44, -0.06] : [0.06, 0.44];
    for (const [a, b] of [[[u0, v0], [u1, v0]], [[u1, v0], [u1, v1]], [[u1, v1], [u0, v1]], [[u0, v1], [u0, v0]]] as const) strip(sink, blackPaint, f, [a[0], a[1]], [b[0], b[1]], 0.024, -0.244, -0.262);
    block(sink, blackPaint, f, [u0 + 0.05, u1 - 0.05], [v0 + 0.05, v1 - 0.05], [-0.26, -0.248]);
  }
  tint(sink, [0.5, 0.36, 0.15]);
  block(sink, tinted, f, [-0.49, -0.45], [12.05, 12.28], [-0.26, -0.21]);
  tint(sink, [0.2, 0.17, 0.14]);
  block(sink, tinted, f, [-0.72, 0.72], [floor, floor + 0.03], [-0.3, 0.02], { bottom: false });
  plain(sink);
  // White frame, the bar with the house number, and the fanlight behind black scrolls.
  for (const s of [-1, 1]) block(sink, white, f, s < 0 ? [-0.62, -0.535] : [0.535, 0.62], [floor, 13.22], [-0.3, -0.22], { bottom: false });
  block(sink, white, f, [-0.62, 0.62], [13.21, 13.35], [-0.3, -0.2]);
  line(sink, white, f, round(0, 13.33, 0.6, 0, 180, 12), 0.1, -0.21, -0.3);
  sink.face("glass", round(0, 13.35, 0.56, 0, 180, 12).map(([u, v]) => f.at(u, v, -0.285)), f.out);
  sink.quiet = true;
  iron(sink, f, round(0, 13.35, 0.5, 0, 180, 12), -0.25);
  iron(sink, f, [[0, 13.35], [0, 13.85]], -0.25);
  for (const s of [-1, 1]) {
    iron(sink, f, coil(s * 0.13, 13.62, 0.12, s > 0 ? 200 : -20, -s * 1.4, 12), -0.25);
    iron(sink, f, coil(s * 0.33, 13.5, 0.11, s > 0 ? 160 : 20, -s * 1.4, 12), -0.25);
  }
  const digits: Record<string, readonly Pt[]> = { 1: [[-0.022, 0.075], [0, 0.098], [0, 0]], 0: [[-0.028, 0.02], [-0.028, 0.08], [0, 0.1], [0.028, 0.08], [0.028, 0.02], [0, 0], [-0.028, 0.02]] };
  [..."1011"].forEach((c, i) => line(sink, blackPaint, f.shift(-0.14 + i * 0.09, 13.23), digits[c], 0.016, -0.196, -0.2));
  sink.quiet = false;
  // Narrow windows on both sides, under tapered stones and behind ironwork.
  for (const z of [322.52, 326.52]) {
    const g = f.shift(door.z - z), stone: Pt[] = [[-0.25, 13.36], [0.25, 13.36], [0.33, 13.58], [-0.33, 13.58]];
    sink.face(buffStone, stone.map(([u, v]) => g.at(u, v, 0.035)), g.out);
    stone.forEach(([u, v], i) => { const [p, q] = stone[(i + 1) % 4]; sink.face(buffStone, [g.at(u, v, 0), g.at(p, q, 0), g.at(p, q, 0.035), g.at(u, v, 0.035)]); });
    sink.quiet = true;
    for (let i = 0; i < 4; i++) { const v = 11.93 + i * 0.39, s = i % 2 ? 1 : -1; iron(sink, g, coil(0, v, 0.13, s * 90, s * 1.3, 11), 0); iron(sink, g, [[0, v - 0.13], [0, v - 0.26]], 0); }
    for (const u of [-0.14, 0.14]) iron(sink, g, [[u, 11.74], [u, 13.28]], 0);
    sink.quiet = false;
    lantern(sink, f.shift(z > door.z ? -1.35 : 1.35, 12.63));
  }
  // Door entry panel.
  block(sink, "steel", f, [-1.16, -1.06], [12.35, 12.55], [0, 0.04]);
}

/** Black coach lantern on the wall. */
function lantern(sink: Sink, f: Frame) {
  const [x, y, z] = f.at(0, 0, 0.21);
  lit.lamps.push({ x, y: y + 0.2, z, style: "wall" });
  block(sink, blackPaint, f, [-0.06, 0.06], [0.12, 0.44], [0, 0.03]);
  block(sink, blackPaint, f, [-0.015, 0.015], [0.4, 0.43], [0.03, 0.2]);
  lanternHead(sink, [x, y, z], 1);
}
/** Four tapered panes in a black frame under a small roof. It is 0.56 m high at `k` 1. */
export function lanternHead(sink: Sink, [x, y, z]: readonly [number, number, number], k: number) {
  tint(sink, [0.56, 0.47, 0.33]);
  turnedShaft(sink, tinted, [x, y, z], [[0.09 * k, 0.085 * k], [0.36 * k, 0.14 * k]], 6);
  plain(sink);
  turnedShaft(sink, blackPaint, [x, y, z], [[0, 0.012 * k], [0.04 * k, 0.03 * k], [0.06 * k, 0.09 * k], [0.095 * k, 0.095 * k]], 6);
  turnedShaft(sink, blackPaint, [x, y, z], [[0.35 * k, 0.17 * k], [0.38 * k, 0.17 * k], [0.47 * k, 0.07 * k], [0.51 * k, 0.05 * k], [0.55 * k, 0.012 * k]], 6);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3, at = (r: number, v: number): readonly [number, number, number] => [x + Math.cos(a) * r * k, y + v * k, z + Math.sin(a) * r * k], t = 0.009 * k;
    const [p, q] = [at(0.09, 0.09), at(0.146, 0.36)], s = [-Math.sin(a) * t, Math.cos(a) * t];
    sink.face(blackPaint, [[p[0] - s[0], p[1], p[2] - s[1]], [p[0] + s[0], p[1], p[2] + s[1]], [q[0] + s[0], q[1], q[2] + s[1]], [q[0] - s[0], q[1], q[2] - s[1]]], [Math.cos(a), -0.2, Math.sin(a)]);
  }
}

/** Brick piers over the ledge, with panels of iron scrolls between them. */
function balcony(sink: Sink) {
  const f = facing(door.x, 0, door.z, 90), foot = 14.6, top = 15.3;
  for (const [z, r] of [[325.5, 0.29], [323.6, 0.29], [322.1, 0.17]] as const) {
    const u = door.z - z;
    block(sink, brick, f, [u - r, u + r], [foot - 0.1, top], [-0.42, 0.14], { back: true, bottom: false });
    block(sink, buffStone, f, [u - r - 0.04, u + r + 0.04], [top, top + 0.13], [-0.46, 0.18], { back: true });
  }
  if (sink.far) return;
  const w = -0.13;
  for (const [u0, u1] of [[-2.86, -1.23], [-0.63, 0.67], [1.27, 2.29]]) {
    for (const v of [14.68, 15.26]) block(sink, blackPaint, f, [u0, u1], [v - 0.014, v + 0.014], [w - 0.016, w + 0.016], { back: true, left: false, right: false });
    const n = Math.round((u1 - u0) / 0.42), step = (u1 - u0) / n;
    for (let i = 0; i <= n; i++) block(sink, blackPaint, f, [u0 + i * step - 0.01, u0 + i * step + 0.01], [14.6, 15.26], [w - 0.01, w + 0.01], { back: true, top: false, bottom: false });
    sink.quiet = true;
    for (let i = 0; i < n; i++) {
      // A pair of coils back to back, one high and one low.
      const u = u0 + (i + 0.5) * step, s = i % 2 ? 1 : -1;
      iron(sink, f, coil(u - s * 0.075, 15.1, 0.125, s > 0 ? 0 : 180, s * 1.45, 13), w, 0.016);
      iron(sink, f, coil(u + s * 0.075, 14.84, 0.125, s > 0 ? 180 : 0, s * 1.45, 13), w, 0.016);
      iron(sink, f, [[u + s * 0.05, 15.1], [u - s * 0.05, 14.84]], w, 0.016);
    }
    sink.quiet = false;
  }
}

/** The chapter's letters, white on a black board over the balcony windows. */
function chapter(sink: Sink) {
  const f = facing(-170, 0, 324.55, 90), v = 16.52, high = 0.43;
  block(sink, blackPaint, f, [-0.55, 0.55], [16.43, 17.05], [0.05, 0.3], { back: true });
  const x = f.shift(-0.21, v, 0.3), o = f.shift(0.24, v, 0.3), out = 0.03;
  strip(sink, white, x, [-0.115, high - 0.02], [0.115, 0.02], 0.1, out);
  strip(sink, white, x, [0.115, high - 0.02], [-0.115, 0.02], 0.05, out);
  for (const s of [-1, 1]) for (const at of [0.018, high - 0.018]) strip(sink, white, x, [s * 0.125 - 0.075, at], [s * 0.125 + 0.075, at], 0.036, out);
  const n = sink.far ? 8 : 18, ring = (i: number, k: number): Pt => {
    // Heavy at its sides and thin over the top.
    const a = ((-62 + (304 * i) / n) * Math.PI) / 180;
    return [Math.cos(a) * (k ? 0.18 : 0.095), 0.245 + Math.sin(a) * (k ? 0.185 : 0.15)];
  };
  for (let i = 0; i < n; i++) sink.face(white, [ring(i, 0), ring(i, 1), ring(i + 1, 1), ring(i + 1, 0)].map(([u, y]) => o.at(u, y, out)), o.out);
  for (const s of [-1, 1]) {
    strip(sink, white, o, [s * 0.05, 0.024], [s * 0.2, 0.024], 0.048, out);
    strip(sink, white, o, [s * 0.19, 0.02], [s * 0.19, 0.1], 0.024, out);
  }
}

/** Tower window: scrolled consoles and a broken curved pediment with an urn, over an iron balcony. */
function towerWindow(sink: Sink, rail: (path: [number, number, number][]) => void) {
  const f = facing(-166.1, 0, 329.305, 90), W = (u: Pt, v: Pt, w: Pt) => block(sink, white, f, u, v, w);
  const both = ([a, b]: Pt, v: Pt, w: Pt) => { W([-b, -a], v, w); W([a, b], v, w); };
  both([0.54, 0.8], [13.8, 15.06], [0, 0.07]);
  W([-0.56, 0.56], [15, 15.12], [0, 0.09]);
  // Field and curved horns of the pediment: from the outer curve to a round opening in the middle.
  const n = sink.far ? 5 : 14, outer = (i: number, k = 0): Pt => { const a = (((77 - k * 2) * i) / n * Math.PI) / 180; return [(1.05 + k) * Math.cos(a), 15.3 + (0.93 + k) * Math.sin(a)]; };
  const inner = (i: number, k = 0): Pt => { const a = ((-90 + (148 * i) / n) * Math.PI) / 180; return [(0.4 + k) * Math.cos(a), 15.86 + (0.4 + k) * Math.sin(a)]; };
  for (const s of [-1, 1]) {
    const put = ([u, v]: Pt, w: number) => f.at(u * s, v, w);
    sink.face(white, [put([0, 15.3], 0.1), put(outer(0), 0.1), put(inner(0), 0.1)], f.out);
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [outer(i), outer(i + 1), inner(i + 1), inner(i)];
      sink.face(white, [put(a, 0.1), put(b, 0.1), put(c, 0.1), put(d, 0.1)], f.out);
      if (sink.far) continue;
      const up = (p: Pt, q: Pt, way: number, h = 0): [number, number, number] => [f.right[0] * s * (q[1] - p[1]) * -way + 0 * h, (q[0] - p[0]) * way, f.right[2] * s * (q[1] - p[1]) * -way];
      // The moulding along the curve stands out in three steps.
      for (const [k0, w0, k1, w1] of [[-0.13, 0.1, -0.12, 0.14], [-0.12, 0.14, -0.06, 0.17], [-0.06, 0.17, -0.045, 0.23], [-0.045, 0.23, 0.02, 0.25]] as const)
        sink.face(white, [put(outer(i, k0), w0), put(outer(i + 1, k0), w0), put(outer(i + 1, k1), w1), put(outer(i, k1), w1)], f.out);
      sink.face(white, [put(outer(i, 0.02), 0), put(outer(i + 1, 0.02), 0), put(outer(i + 1, 0.02), 0.25), put(outer(i, 0.02), 0.25)], up(a, b, -1));
      sink.face(white, [put(d, 0), put(c, 0), put(c, 0.13), put(d, 0.13)], up(d, c, 1));
      sink.face(white, [put(d, 0.13), put(c, 0.13), put(inner(i + 1, 0.05), 0.13), put(inner(i, 0.05), 0.13)], f.out);
    }
    // End of each horn, a curled knob over the opening.
    const tip = outer(n);
    if (!sink.far) line(sink, white, f, coil(s * (tip[0] + 0.04), tip[1] - 0.09, 0.075, s > 0 ? 60 : 120, s, 8, 0.4), 0.06, 0.25, 0);
  }
  if (sink.far) {
    both([0.5, 1.05], [15.12, 15.3], [0, 0.2]);
    block(sink, blackPaint, f, [-0.9, 0.9], [12.96, 13.02], [0, 0.66]);
    return;
  }
  both([0.53, 0.83], [14.42, 14.96], [0, 0.14]);
  both([0.56, 0.8], [14.34, 14.42], [0, 0.11]);
  both([0.59, 0.77], [14.27, 14.34], [0, 0.085]);
  both([0.6, 0.67], [14.44, 14.92], [0.14, 0.16]);
  both([0.7, 0.77], [14.44, 14.92], [0.14, 0.16]);
  both([0.52, 0.86], [14.96, 15.04], [0, 0.17]);
  both([0.52, 0.9], [15.04, 15.12], [0, 0.2]);
  both([0.52, 0.97], [15.12, 15.19], [0, 0.22]);
  both([0.52, 1.02], [15.19, 15.25], [0, 0.26]);
  both([0.52, 1.08], [15.25, 15.31], [0, 0.29]);
  W([-0.52, 0.52], [15.12, 15.31], [0, 0.12]);
  const [x, , z] = f.at(0, 0, 0.13);
  turnedShaft(sink, white, [x, 15.44, z], [[0, 0.07], [0.04, 0.07], [0.07, 0.03], [0.12, 0.05], [0.2, 0.105], [0.27, 0.11], [0.33, 0.07], [0.36, 0.075], [0.4, 0.045], [0.48, 0.012]], 12);
  // Pointed leads across the upper panes.
  sink.quiet = true;
  for (const c of [-0.25, 0.25]) for (let i = -1; i <= 1; i++) line(sink, white, f, [[c + i * 0.13 - 0.065, 14.32], [c + i * 0.13, 14.47], [c + i * 0.13 + 0.065, 14.32]], 0.013, -0.09, -0.105);
  sink.quiet = false;
  // Iron balcony on two scrolled brackets.
  block(sink, blackPaint, f, [-0.92, 0.92], [12.96, 13.01], [0, 0.66]);
  rail([f.at(-0.9, 13, 0.03), f.at(-0.9, 13, 0.64), f.at(0.9, 13, 0.64), f.at(0.9, 13, 0.03)].map((p) => [...p]));
  for (const u of [-0.72, 0.72]) {
    const g = f.shift(u).turned(90);
    line(sink, blackPaint, g, [[-0.02, 12.95], [-0.02, 12.55]], 0.03, 0.02, -0.02);
    line(sink, blackPaint, g, [[-0.03, 12.58], [-0.14, 12.62], [-0.3, 12.8], [-0.52, 12.92]], 0.03, 0.02, -0.02);
    line(sink, blackPaint, g, coil(-0.13, 12.8, 0.09, 180, -1.3, 9), 0.02, 0.012, -0.012);
  }
}

/** Buff stones that turn the square foot of the tower into its cut corners. */
function broaches(sink: Sink) {
  const x = -166.1, cut = 0.52, [low, mid, high] = [12.9, 13.08, 13.47];
  for (const [z, s] of [[327.45, 1], [331.15, -1]]) {
    const a = [x, z + s * cut] as const, b = [x - cut, z] as const, o = 0.012;
    sink.face(buffStone, [[x + o, low, a[1]], [x + o, low, z - s * o], [x + o, mid, z - s * o], [x + o, high, a[1]]], [1, 0, 0]);
    sink.face(buffStone, [[b[0], low, z - s * o], [x + o, low, z - s * o], [x + o, mid, z - s * o], [b[0], high, z - s * o]], [0, 0, -s]);
    sink.face(buffStone, [[x + o, high, a[1]], [b[0], high, z - s * o], [x + o, mid, z - s * o]], [1, 1, -s]);
  }
}

/** Black glazed pots beside the door, with green plants. */
function pots(sink: Sink, low: (ring: readonly Pt[]) => void) {
  for (const z of [325.55, 323.5]) {
    const x = -167.72;
    low(box(x - 0.25, x + 0.25, z - 0.25, z + 0.25));
    if (sink.far) continue;
    turnedShaft(sink, blackPaint, [x, floor, z], [[0, 0.15], [0.3, 0.235], [0.5, 0.26], [0.56, 0.255], [0.56, 0.21]], 14);
    sink.quiet = true;
    for (let i = 0; i < 90; i++) {
      const a = chance(i + z) * 2 * Math.PI, up = chance(i * 3 + z), r = 0.3 * Math.sqrt(1 - up * up * 0.85), s = 0.05 + chance(i) * 0.04;
      const f = facing(x + Math.cos(a) * r, floor + 0.58 + up * 0.34, z + Math.sin(a) * r, 90 + (a * 180) / Math.PI).turned((chance(i * 7) - 0.5) * 80);
      tint(sink, [0.075, 0.13, 0.04], 0.6 + chance(i * 11) * 0.6);
      sink.face(tinted, [f.at(-s, 0), f.at(0, -s, 0.03), f.at(s, 0), f.at(0, 1.4 * s, -0.02)], [f.nx, 0.6, f.nz]);
    }
    sink.quiet = false;
    plain(sink);
  }
}

export const front: Part = (site) => {
  const { sink, low } = site;
  entrance(sink);
  balcony(sink);
  chapter(sink);
  towerWindow(sink, (path) => railing({ path, high: 0.86, gap: 0.115, finish: blackPaint, stops: false })(site));
  broaches(sink);
  pots(sink, low);
  // Bricks on end over the arched windows.
  for (const [x, zs] of [[-164.85, [319.75, 315.61]], [-167.27, [335.8, 332.66]]] as const) for (const z of zs) brickArch(sink, facing(x, 0, z, 90), 0, 0.935, 13.165, 0.365);
  brickArch(sink, facing(-166.1, 0, 329.25, 90), 0, 0.565, 10.99, 0.56);
};
