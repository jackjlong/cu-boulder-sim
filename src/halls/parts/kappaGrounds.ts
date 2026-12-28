import { block, blocks, stucco, turnedShaft, type Finish, type Frame, type Part, type Pt, type Sink, type Vec } from "../../kit/index.ts";

// Terrace, front steps and the planted entrance at the sidewalk of Kappa Kappa Gamma. Levels and step edges come from the scan.
// The planter walls are fitted to a summer panorama, whose bent lines give their order and shape but no exact sizes.

export const porchTop = 5.72, terraceTop = 5.68;
/** Fronts of the porch floor and of the four stone treads below it, in metres from the brick. */
const treads = [3.05, 3.5, 3.95, 4.4, 4.9];
export const stepFoot = treads[4];
const PIER: Pt = [1.2, 3.05], PIER_FRONT = 3.8, TERRACE: Pt = [-10.6, 7.95], TERRACE_FRONT = 3.3;
/** First riser at the sidewalk. The game's lawn rises a little sooner than the real one, so these stand half a metre forward. */
export const entrance = { foot: 15.95, tread: 0.55, rise: 0.16, count: 5, level: 4.42 };

const plum = blocks({
  high: 0.0675, long: 0.212, gap: 0.01, rough: 0.03, vary: 0.2, joint: [0.27, 0.235, 0.21],
  mix: [{ color: [0.125, 0.042, 0.036], share: 4 }, { color: [0.17, 0.056, 0.042], share: 3 }, { color: [0.085, 0.034, 0.034], share: 2 }],
});
/** Bricks on end. A course is `high` metres, chosen so that whole ones end at the top of the wall. */
const soldiers = (high: number) => blocks({ ...plum, high, long: 0.0775, vary: 0.24 });
const split = blocks({
  high: 0.15, long: 0.38, gap: 0.012, rough: 0.55, vary: 0.24, joint: [0.13, 0.11, 0.08],
  mix: [{ color: [0.4, 0.33, 0.22], share: 4 }, { color: [0.31, 0.25, 0.17], share: 2 }, { color: [0.47, 0.41, 0.3], share: 2 }],
});
const soil = stucco([0.055, 0.04, 0.028], { coarse: 2 });
const leaf = stucco([0.2, 0.2, 0.2], { coarse: 0.6, worn: 0 });
const pot = stucco([0.4, 0.38, 0.34], { coarse: 0.6 });

/** Steady scatter from 0 to 1. */
const chance = (n: number) => Math.abs(Math.sin(n * 127.1 + 11.7) * 43758.5453) % 1;

/** Small turned leaves around a point. `reach` is how far they spread on each axis. */
export function tuft(sink: Sink, at: (u: number, v: number, w: number) => Vec, seed: number, count: number, [ru, rv, rw]: Vec, size: number, tone: Vec, petal = false) {
  for (let i = 0; i < count; i++) {
    const r = (k: number) => chance(seed * 31 + i * 7 + k), a = r(0) * 6.283, b = r(1) * 6.283;
    const [u, v, w] = [(r(2) - 0.5) * 2 * ru, (r(3) - 0.5) * 2 * rv, (r(4) - 0.5) * 2 * rw];
    const s = size * (0.7 + 0.6 * r(5)), light = 0.72 + 0.5 * r(6);
    const [p, q] = [[Math.cos(a) * s, Math.sin(b) * s * 0.5, Math.sin(a) * s], [-Math.sin(a) * s * 0.7, Math.cos(b) * s * 0.35, Math.cos(a) * s * 0.7]];
    sink.tone = [tone[0] * light, tone[1] * light, tone[2] * light];
    const spot = (j: number, k: number) => at(u + p[0] * j + q[0] * k, v + p[1] * j + q[1] * k, w + p[2] * j + q[2] * k);
    // Use one blade with the same center and area as a diamond. Keep the rounder petals.
    sink.face(leaf, petal ? [spot(-1, 0), spot(0, -1), spot(1, 0), spot(0, 1)]
      : [spot(-1.15, -0.58), spot(1.15, -0.58), spot(0, 1.16)], [0, 1, 0]);
  }
  sink.tone = [1, 1, 1];
}

/** A tapered pot with a clipped evergreen, as on both piers. */
function potted(sink: Sink, f: Frame, seed: number) {
  const [x, y, z] = f.origin;
  turnedShaft(sink, pot, [x, y, z], sink.far ? [[0, 0.215], [0.54, 0.355]] : [[0, 0.215], [0.03, 0.23], [0.42, 0.31], [0.44, 0.35], [0.54, 0.355], [0.54, 0.31]], sink.far ? 6 : 18);
  sink.tone = [0.12, 0.19, 0.1];
  turnedShaft(sink, leaf, [x, y, z], sink.far ? [[0.5, 0.3], [1.6, 0.012]] : [[0.5, 0.29], [0.62, 0.3], [1.05, 0.19], [1.6, 0.012]], sink.far ? 5 : 9, true);
  sink.tone = [1, 1, 1];
  if (sink.far) return;
  sink.quiet = true;
  for (let i = 0; i < 230; i++) {
    // Even scatter over the cone, thick enough to hide the core.
    const t = 1 - Math.sqrt(1 - (i + 0.5) / 230), h = 0.53 + t * 1.08, r = 0.315 * (1 - t) + 0.012, a = i * 2.39996 + seed;
    tuft(sink, (u, v, w) => f.at(Math.sin(a) * r + u, h + v, Math.cos(a) * r + w), seed + i, 1, [0.02, 0.02, 0.02], 0.062, [0.17, 0.29, 0.13]);
  }
  sink.quiet = false;
}

/** Curve of a planter wall beside the sidewalk steps: across from the middle of the walk, and out from the brick. */
const bend = (t: number): Pt => [3.6 - 2.35 * Math.sin(t), entrance.foot - 2.4 * (1 - Math.cos(t))];
const across = (out: number) => (out >= entrance.foot ? 3 : bend(Math.acos(Math.max(0, 1 - (entrance.foot - out) / 2.4)))[0]);
const PLANTER = 5.1, WALL_TOP = 4.5, WALL = 0.28;

export const kappaGrounds = (f: Frame, stone: Finish): Part => ({ sink, ground, low, step }) => {
  const under = (u: number, w: number) => { const [x, , z] = f.at(u, 0, w); return ground(x, z); };
  const ring = ([u0, u1]: Pt, [w0, w1]: Pt): Pt[] => [[u0, w0], [u1, w0], [u1, w1], [u0, w1]].map(([u, w]) => { const [x, , z] = f.at(u, 0, w); return [x, z]; });
  const upright = { bottom: false, top: false };

  // Terrace: plum brick, a course on end, a stone coping and a concrete floor.
  const [left, right] = TERRACE, course = soldiers(5.57 / 30);
  for (const [a, b] of [[left, -PIER[1]], [PIER[1], right]] as Pt[]) {
    const ends = { left: a === left, right: b === right }, foot = Math.min(under(a, TERRACE_FRONT), under(b, TERRACE_FRONT)) - 0.4;
    block(sink, plum, f, [a, b], [foot, 5.384], [0, TERRACE_FRONT], { ...upright, ...ends });
    block(sink, sink.far ? plum : course, f, [a, b], [5.384, 5.57], [0, TERRACE_FRONT], { ...upright, ...ends });
    block(sink, stone, f, [a - (ends.left ? 0.05 : 0), b + (ends.right ? 0.05 : 0)], [5.57, terraceTop], [TERRACE_FRONT - 0.3, TERRACE_FRONT + 0.05], ends);
    sink.face("concrete", [f.at(a, terraceTop - 0.004, 0), f.at(b, terraceTop - 0.004, 0), f.at(b, terraceTop - 0.004, TERRACE_FRONT - 0.2), f.at(a, terraceTop - 0.004, TERRACE_FRONT - 0.2)], [0, 1, 0]);
    const p = ends.left ? a : b;
    block(sink, stone, f, p < 0 ? [p - 0.05, p + 0.25] : [p - 0.25, p + 0.05], [5.57, terraceTop], [0, TERRACE_FRONT - 0.3], { front: false, left: p < 0, right: p > 0 });
    low(ring([a, b], [TERRACE_FRONT - 0.15, TERRACE_FRONT + 0.05]));
    low(ring([p - 0.1, p + 0.1], [0, TERRACE_FRONT]));
    step(ring([a, b], [-0.3, TERRACE_FRONT]), () => terraceTop);
  }

  // Porch floor and the two piers under the columns, all in the same brick with its edge course on end.
  const edge = soldiers(porchTop / 30), band = porchTop - porchTop / 30, foot = under(0, stepFoot) - 0.3;
  sink.face(plum, [f.at(-PIER[1], porchTop, 0), f.at(PIER[1], porchTop, 0), f.at(PIER[1], porchTop, treads[0]), f.at(-PIER[1], porchTop, treads[0])], [0, 1, 0]);
  const drop = (u: Pt, w: Pt, y: number, sides: object) => {
    block(sink, plum, f, u, [y, band], w, { ...upright, ...sides });
    block(sink, sink.far ? plum : edge, f, u, [band, porchTop], w, { ...upright, ...sides });
  };
  drop([-PIER[0], PIER[0]], [0, treads[0]], 5.4, { left: false, right: false });
  for (const s of [-1, 1]) {
    const u: Pt = s < 0 ? [-PIER[1], -PIER[0]] : PIER;
    drop(u, [0, PIER_FRONT], foot, {});
    sink.face(plum, [f.at(u[0], porchTop, treads[0]), f.at(u[1], porchTop, treads[0]), f.at(u[1], porchTop, PIER_FRONT), f.at(u[0], porchTop, PIER_FRONT)], [0, 1, 0]);
    low(ring(u, [3.12, PIER_FRONT]));
    low(ring(s < 0 ? [-PIER[1] - 0.05, -PIER[1] + 0.05] : [PIER[1] - 0.05, PIER[1] + 0.05], [TERRACE_FRONT, PIER_FRONT]));
    potted(sink, f.shift(2.1 * s, porchTop, 3.44), s * 5 + 9);
  }
  step(ring([-PIER[1], PIER[1]], [-0.4, treads[0]]), () => porchTop);
  for (const s of [-1, 1]) step(ring(s < 0 ? [-PIER[1], -PIER[0]] : PIER, [treads[0], PIER_FRONT]), () => porchTop);

  // Four stone treads. The upper two fit between the piers, the lower two wrap in front of them.
  const bottom = under(0, stepFoot + 0.05), rise = (porchTop - bottom) / 5, wide: Pt[] = [[-PIER[0], PIER[0]], [-PIER[0], PIER[0]], [-2.06, 2.18], [-2.95, 3.08]];
  wide.forEach((u, i) => {
    const y = porchTop - rise * (i + 1), back = i < 2 ? treads[i] : PIER_FRONT - (i === 2 ? 0 : 0.02);
    block(sink, stone, f, u, [foot, y], [Math.min(back, treads[i]), treads[i + 1]], { bottom: false });
    if (i > 1 && !sink.far) for (const s of [-1, 1]) {
      // A saw cut in line with the walk, seen in the photograph.
      sink.quiet = true;
      block(sink, "dark", f, [s * 1.27 - 0.006, s * 1.27 + 0.006], [y - rise, y + 0.001], [treads[i], treads[i + 1] + 0.001], { left: false, right: false, bottom: false });
      sink.quiet = false;
    }
    if (i > 1) step(ring(u, [PIER_FRONT, treads[i + 1]]), () => y);
  });
  const out = (x: number, z: number) => (x - f.origin[0]) * f.nx + (z - f.origin[2]) * f.nz;
  step(ring([-PIER[0], PIER[0]], [treads[0] - 0.05, stepFoot]), (x, z) => Math.min(porchTop, porchTop - (rise * (out(x, z) - treads[0])) / 0.4625), (x, z) => {
    const w = out(x, z);
    return porchTop - rise * treads.filter((edge) => w > edge).length;
  });

  // Sidewalk steps between two planter walls that bend in toward the walk.
  const { foot: start, tread, rise: lift, count, level } = entrance, last = start - tread * (count - 1);
  const top = (i: number) => level - lift * (count - 1 - i);
  for (let i = 0; i < count; i++) {
    const w1 = start - tread * i, w0 = i === count - 1 ? last - 1.4 : w1 - tread, a = across(w1), y = top(i), cuts = [w1, (w1 + Math.max(w0, last - 0.6)) / 2, Math.max(w0, last - 0.6)];
    sink.face("concrete", [f.at(-a, y - lift - (i ? 0 : 0.3), w1), f.at(a, y - lift - (i ? 0 : 0.3), w1), f.at(a, y, w1), f.at(-a, y, w1)]);
    for (let k = 1; k < cuts.length; k++) {
      const [p, q] = [across(cuts[k - 1]), across(cuts[k])];
      sink.face("concrete", [f.at(-p, y, cuts[k - 1]), f.at(p, y, cuts[k - 1]), f.at(q, y, cuts[k]), f.at(-q, y, cuts[k])], [0, 1, 0]);
    }
  }
  // The walk stays level until the lawn has come up to it.
  let meet = last - 0.6;
  while (meet > stepFoot + 1 && under(0, meet) < level) meet -= 0.1;
  const half = across(last - 0.6);
  block(sink, "concrete", f, [-half, half], [level - 0.5, level], [meet, last - 0.6], { front: false, bottom: false });
  step(ring([-half, half], [meet, last]), () => level);
  step(ring([-2.6, 2.6], [last, start]), (_, z) => level - ((out(f.origin[0], z) - last) * lift) / tread, (_, z) => level - lift * Math.ceil((out(f.origin[0], z) - last) / tread - 1e-6));

  const rim = soldiers(WALL_TOP / 24), low0 = under(0, start) - 0.35;
  for (const s of [-1, 1]) {
    const n = sink.far ? 4 : 11;
    const line: Pt[] = [[PLANTER, start], ...Array.from({ length: n + 1 }, (_, i) => bend((i / n) * (Math.PI / 2))), [1.25, last - 0.55]];
    const ways = line.map((_, i): Pt => {
      const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      // Toward the planting: away from the walk and back from the street.
      return [-(b[1] - a[1]) / long, (b[0] - a[0]) / long];
    });
    const at = ([u, w]: Pt, y: number) => f.at(u * s, y, w), back = line.map(([u, w], i): Pt => [u + ways[i][0] * WALL, w + ways[i][1] * WALL]);
    const bed: Pt[] = line.map((_, i): Pt => { const t = i / (line.length - 1); return [4.95 - 3.1 * t * t, 15.4 - 2.9 * Math.sin((t * Math.PI) / 2)]; });
    for (let i = 1; i < line.length; i++) {
      const [p, q, r, t] = [line[i - 1], line[i], back[i], back[i - 1]];
      const side = (u: Pt, v: Pt, y0: number, y1: number, finish: Finish, sign: number) => sink.face(finish, [at(u, y0), at(v, y0), at(v, y1), at(u, y1)], [-sign * ways[i][0] * f.right[0] * s - sign * ways[i][1] * f.nx, 0, -sign * ways[i][0] * f.right[2] * s - sign * ways[i][1] * f.nz]);
      side(p, q, low0, WALL_TOP * 23 / 24, plum, 1);
      side(p, q, WALL_TOP * 23 / 24, WALL_TOP, sink.far ? plum : rim, 1);
      side(t, r, 4, WALL_TOP, plum, -1);
      sink.face(sink.far ? plum : rim, [at(p, WALL_TOP), at(q, WALL_TOP), at(r, WALL_TOP), at(t, WALL_TOP)], [0, 1, 0]);
      sink.face(soil, [at(t, 4.43), at(r, 4.43), at(bed[i], 4.4), at(bed[i - 1], 4.4)], [0, 1, 0]);
    }
    const cap = line.length - 1;
    sink.face(plum, [at(line[cap], 4), at(back[cap], 4), at(back[cap], WALL_TOP), at(line[cap], WALL_TOP)], [-f.nx, 0, -f.nz]);
    for (let i = 1; i < line.length; i += 2) {
      const a = line[i - 1], b = line[Math.min(cap, i + 1)], c = back[Math.min(cap, i + 1)], d = back[i - 1];
      low([a, b, c, d].map((p) => { const [x, , z] = at(p, 0); return [x, z]; }));
    }
    low([[PLANTER, start - 0.3], [1.55, last - 0.4], [1.9, 12.5], [4.95, 15.2]].map(([u, w]) => { const [x, , z] = f.at(u * s, 0, w); return [x, z]; }));
    // Pier with a pale pyramid cap.
    const g = f.shift((PLANTER + 0.2) * s, 0, start - 0.16);
    block(sink, plum, g, [-0.26, 0.26], [low0, 4.62], [-0.26, 0.26], { back: true, ...upright });
    block(sink, stone, g, [-0.34, 0.34], [4.62, 4.68], [-0.34, 0.34], { back: true, top: false });
    for (let k = 0; k < 4; k++) { const h = g.turned(k * 90); sink.face(stone, [h.at(-0.34, 4.68, 0.34), h.at(0.34, 4.68, 0.34), h.at(0, 4.8, 0)]); }
    low(ring([(PLANTER + 0.2) * s - 0.3, (PLANTER + 0.2) * s + 0.3], [start - 0.46, start + 0.14]));
    // Split block along the sidewalk, as far as the lot runs.
    const [from, to] = s < 0 ? [-10.4, -5.55] : [5.55, 16.4];
    for (let u = from; u < to - 0.1; u += 2.7) {
      // The scan places the caps at 3.99 east and 4.03 west. Keep them above the smoothed bank.
      const v = Math.min(to, u + 2.7), bank = Math.max(under(u, start - 0.4), under(v, start - 0.4));
      const y = Math.max(s < 0 ? 3.99 : 4.03, bank + 0.2);
      block(sink, split, f, [u, v], [y - 0.75, y - 0.06], [start - 0.42, start + 0.02], { back: true, ...upright });
      block(sink, stone, f, [u, v], [y - 0.06, y], [start - 0.44, start + 0.05], { back: true });
      low(ring([u, v], [start - 0.42, start + 0.02]));
    }
    if (sink.far) continue;
    // Louvred lights in the brick, red geraniums over chartreuse vine, and dusty green between them.
    sink.quiet = true;
    for (const i of [3, 7]) {
      const [p, q] = [line[i], line[i + 1]], m: Pt = [(p[0] + q[0]) / 2 - ways[i][0] * 0.006, (p[1] + q[1]) / 2 - ways[i][1] * 0.006], long = Math.hypot(q[0] - p[0], q[1] - p[1]), [du, dw] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long];
      const y = i === 3 ? 4 : 4.16, spot = (d: number, v: number) => at([m[0] + du * d, m[1] + dw * d], v);
      sink.face("black", [spot(-0.115, y), spot(0.115, y), spot(0.115, y + 0.085), spot(-0.115, y + 0.085)], [f.nx, 0, f.nz]);
    }
    for (let i = 1; i < line.length - 1; i++)
      for (let k = 0; k < 3; k++) {
        const t = k / 3, a = back[i], b = back[i + 1] ?? a, p: Pt = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], q: Pt = [p[0] * 0.55 + bed[i][0] * 0.45, p[1] * 0.55 + bed[i][1] * 0.45], seed = i * 17 + k * 5 + s * 3;
        const spot = (c: Pt, y: number) => (u: number, v: number, w: number) => f.at(c[0] * s + u, y + v, c[1] + w);
        tuft(sink, spot(p, 4.56), seed, 20, [0.22, 0.09, 0.2], 0.07, [1.0, 1.25, 0.14]);
        tuft(sink, spot(q, 4.64), seed + 40, 16, [0.24, 0.14, 0.26], 0.065, [0.3, 0.56, 0.22]);
        if ((i + k) % 2) for (const d of [-1, 1]) tuft(sink, spot([q[0] + d * 0.12, q[1] + d * 0.1 * chance(seed)], 4.84 + 0.05 * d), seed + 80 + d, 7, [0.045, 0.035, 0.045], 0.036, [1.27, 0.08, 0.06], true);
      }
    sink.quiet = false;
  }
};
