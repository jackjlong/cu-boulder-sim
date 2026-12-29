import { block, box, facing, Frame, paintedRail, turnedShaft, type Part, type Pt, type Sink, type Vec } from "../kit/index.ts";
import type { Elevation, Site } from "../site.ts";
import { plain } from "./kit.ts";
import { strip } from "./metal.ts";

// The curb follows the game road. The high walk tapers into the aprons
// at each end and leaves the doorstep levels on the west undisturbed.
const curb = -461.796, west = -468.119, edge = -464.426;
const plaza = -463.418, outer = -462.706;
const rampTop = 62.55, rampToe = 67.92;
const fox = [69.786, 74.522], shops = [101.653, 105.174];
const rail = paintedRail(0x272527), collar = paintedRail(0x3e3c3d);
const joint = plain([0.153, 0.15, 0.143]), lip = plain([0.453, 0.442, 0.409]);
const clamp = (t: number) => Math.max(0, Math.min(t, 1));
const blend = (a: number, b: number, t: number) => a + (b - a) * t;
const up: Vec = [0, 1, 0];

// Keep the surveyed large tree, with space for the path to pass west of it.
// Its crown overlaps the Peckish roof. The tree in front of 1125 was a guess.
export const terraceTrees: Pick<Site, "clearPlanted" | "trees"> = {
  clearPlanted: [{ x: -465.5, z: 97.1, r: 0.8 }],
  trees: [{ x: -467.25, z: 110, height: 14.45, crown: 6.28 }],
};

function levelsForWalk(base: Elevation) {
  // The ground falls toward the road. Fit the risers to the remaining
  // difference in elevation so neither the steps nor the pavement floats.
  const lower: Elevation = (x, z) => base(x, z) + 0.042;
  const top: Elevation = (x, z) => {
    const end = clamp(Math.min((z - 48.74) / 2.84, (117.35 - z) / 3.094));
    const gap = clamp((Math.abs(z - 96.695) - 0.15) / 2.847);
    return lower(x, z) + (0.151 + gap * 0.182) * end * clamp((x - west) / (edge - west));
  };
  const ramp: Elevation = (x, z) => blend(top(x, z), lower(x, z), clamp((z - rampTop) / (rampToe - rampTop)));
  const landing: Elevation = (x, z) => blend(top(edge, z), lower(-462.107, z), (x - edge) / (-462.107 - edge));
  return { lower, top, ramp, landing };
}

// Panels of cast concrete. Set the thin joints just above their common
// edges. A small mesh pitch follows the sloping street without grading it.
function paving(sink: Sink, floor: Elevation, a: number, b: number, x0: number, x1: number, x2 = x1) {
  const rows = Math.max(1, Math.round((b - a) / 1.385));
  const cols = Math.max(1, Math.round(((x1 + x2) / 2 - x0) / 1.623));
  const p = (i: number, j: number, dx = 0, dz = 0, dy = 0): Vec => {
    const x = blend(x0, blend(x1, x2, j / rows), i / cols), z = blend(a, b, j / rows);
    return [x + dx, floor(x, z) + dy, z + dz];
  };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    sink.face("concrete", [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)], up);
    if (sink.far) continue;
    const v = (dx: number, dz: number) => p(i, j, dx, dz, 0.003);
    sink.face(joint, [v(0, 0), v(0, 0.009), p(i + 1, j, 0, 0.009, 0.003), p(i + 1, j, 0, 0, 0.003)], up);
    sink.face(joint, [v(0, 0), v(0.009, 0), p(i, j + 1, 0.009, 0, 0.003), p(i, j + 1, 0, 0, 0.003)], up);
  }
}

type Place = Parameters<Part>[0];
type Levels = ReturnType<typeof levelsForWalk>;

// Rows in plan run from north to south. The outside edge of the low
// wall supports the rails. The camera is allowed to look across them.
function barrier({ sink, low }: Place, surface: Elevation, a: Pt, b: Pt, bays: number, wall = true) {
  const dx = b[0] - a[0], dz = b[1] - a[1], long = Math.hypot(dx, dz);
  const frame = new Frame([b[0], 0, b[1]], dz, -dx);
  const at = (d: number, w = 0): Pt => {
    const [x, , z] = frame.at(d, 0, w);
    return [x, z];
  };
  const h = (d: number) => surface(...at(d));
  low([at(0, -0.101), at(long, -0.101), at(long, 0.089), at(0, 0.089)]);
  const width = long / bays;
  for (let i = 0; i <= bays; i++) {
    const u = width * i, v = u + width;
    const g = frame.shift(u, h(u));
    block(sink, rail, g, [-0.042, 0.042], [-0.045, 1.164], [-0.042, 0.042], { back: true });
    if (!sink.far) for (const y of [0.023, 1.142])
      block(sink, collar, g, [-0.056, 0.056], [y, y + 0.035], [-0.056, 0.056], { back: true });
    if (i === bays) break;
    if (wall) {
      for (const side of [-1, 1]) {
        const w = side * 0.087;
        const pt = (d: number, dy: number) => frame.at(d, h(d) + dy, w);
        sink.face(lip, [pt(u, -0.593), pt(u, 0.038), pt(v, 0.038), pt(v, -0.593)], [frame.nx * side, 0, frame.nz * side]);
        if (!sink.far && side === 1) {
          const end = (d: number, dy: number) => frame.at(d, h(d) + dy, w + 0.003);
          sink.face(joint, [end(u, -0.475), end(u, 0.038), end(u + 0.011, 0.038), end(u + 0.011, -0.475)], frame.out);
        }
      }
      const cap = (d: number, w: number) => frame.at(d, h(d) + 0.038, w);
      sink.face(lip, [cap(u, -0.087), cap(u, 0.087), cap(v, 0.087), cap(v, -0.087)], up);
      if (!i) block(sink, lip, g, [0, 0.012], [-0.51, 0.039], [-0.087, 0.087], { back: true });
      if (i === bays - 1) block(sink, lip, frame.shift(v, h(v)), [-0.012, 0], [-0.51, 0.039], [-0.087, 0.087], { back: true });
    }
    for (const height of [0.469, 1.03]) {
      const count = sink.far ? 3 : 14;
      strip(sink, rail, frame, Array.from({ length: count + 1 }, (_, k) => {
        const t = k / count, d = u + width * t;
        return [d, h(d) + height + 0.062 * Math.cos(2 * Math.PI * t)];
      }), 0.023);
    }
    if (sink.far || width < 1) continue;
    // Swept braces below the top wave. Each panel meets at a central foot.
    for (const sign of [-1, 1]) {
      const bend = (path: Pt[]) => strip(sink, rail, frame, path.map(([t, y]) => {
        const d = u + width * (0.5 + t * sign);
        return [d, h(d) + y];
      }), 0.014);
      bend([[0, 0.057], [0.061, 0.327], [0.185, 0.578], [0.309, 0.725], [0.424, 0.741], [0.5, 0.664]]);
      bend([[0.376, 0.735], [0.337, 0.867], [0.362, 1.075]]);
    }
  }
}

// Three risers across each break. The walker follows the continuous
// pitch, while the soles and rendered tread noses share one profile.
function stairs({ sink, step }: Place, levels: Levels, [a, b]: number[], x: number) {
  const run = 1.059, depth = run / 3;
  const h = (z: number, t: number) => blend(levels.top(x, z), levels.lower(x + run, z), t / 3);
  const surface: Elevation = (px, z) => h(z, (px - x) / depth);
  const treads: Elevation = (px, z) => h(z, Math.min(3, 1 + Math.floor((px - x) / depth)));
  step(box(x, x + run, a, b), surface, treads);
  for (let i = 0; i < 3; i++) {
    const p = (z: number, j: number, t: number): Vec => [x + depth * j, h(z, t), z];
    sink.face(lip, [p(a, i, i), p(b, i, i), p(b, i, i + 1), p(a, i, i + 1)], [1, 0, 0]);
    sink.face("concrete", [p(a, i, i + 1), p(b, i, i + 1), p(b, i + 1, i + 1), p(a, i + 1, i + 1)], up);
    const nose = (z: number, y: number) => [p(z, i, i)[0] + 0.011, h(z, i) + y, z] as const;
    sink.face("concrete", [nose(a, 0.003), nose(b, 0.003), nose(b, -0.017), nose(a, -0.017)], [1, 0, 0]);
    for (const z of [a, b]) sink.face(lip, [p(z, i, i + 1), p(z, i + 1, i + 1), p(z, i + 1, 3), p(z, i, 3)], [0, 0, z === a ? -1 : 1]);
  }
}

function walk({ sink, step }: Place, { lower, top, ramp, landing }: Levels) {
  const stretch = (a: number, b: number, start: number, end = start, base = west, surface = top) => {
    const area: Pt[] = [[base, a], [start, a], [end, b], [base, b]];
    step(area, surface);
    paving(sink, surface, a, b, base, start, end);
  };
  const street = -461.852;
  stretch(46.5, 120.2, curb, curb, edge, lower);
  // A narrow edge down to the asphalt.
  for (let z = 46.5; z < 120.2; z += 1.2) {
    const b = Math.min(z + 1.2, 120.2);
    const side = (z: number, dy = 0): Vec => [curb, lower(curb, z) + dy, z];
    sink.face(lip, [side(z), side(b), side(b, -0.097), side(z, -0.097)], [1, 0, 0]);
    sink.face(lip, [side(z, 0.006), side(b, 0.006), [street, lower(street, b) + 0.006, b], [street, lower(street, z) + 0.006, z]], up);
  }
  stretch(46.5, 48.74, edge);
  stretch(48.74, 51.58, edge);
  stretch(51.58, fox[0], edge);
  stretch(59.55, rampTop, edge, outer, edge);
  stretch(rampTop, rampToe, outer, outer, edge, ramp);
  stretch(fox[0], 80.22, plaza);
  stretch(80.22, 84.48, plaza, edge);
  const joins = [84.48, 93.848, 96.545, 96.845, 99.542, 114.256, 117.35, 120.2];
  for (let i = 1; i < joins.length; i++) stretch(joins[i - 1], joins[i], edge);
  // Keep the unconfirmed run in front of the restaurant open.
  stretch(94.15, 99.73, -462.107, -462.107, edge, landing);
}

function guards(site: Place, { top, lower, ramp, landing }: Levels) {
  const guard = (x: number, z: number, end: number, bays: number, to = x, height = top, wall = true) =>
    barrier(site, height, [x, z], [to, end], bays, wall);
  guard(edge, 48.742, 59.55, 5);
  guard(edge, 59.55, rampTop, 2, outer);
  guard(outer, rampTop, rampToe, 3, outer, ramp);
  guard(edge, rampTop, fox[0], 4);
  guard(edge, fox[0], fox[0], 1, plaza);
  guard(plaza, fox[1], 80.22, 3);
  guard(plaza, 80.22, 84.48, 2, edge);
  guard(edge, 84.48, 94.15, 4);
  guard(edge, 99.73, shops[0], 1);
  guard(edge, shops[1], 117.352, 6);
  const { sink, low } = site;
  for (const [lo, hi, x] of [[...fox, plaza], [...shops, edge]]) {
    for (const z of [lo, hi]) {
      const y = top(x, z), side = z === lo ? -1 : 1;
      const f = facing(x, y, z + side * 0.101, 180);
      block(sink, lip, f, [-0.094, 1.099], [-0.526, 0.038], [-0.108, 0.108], { back: true });
      low(box(x - 0.091, x + 1.087, z + side * 0.101 - 0.099, z + side * 0.101 + 0.099));
    }
  }
  // Side faces where the broad approach meets the lower sidewalk.
  for (const z of [94.15, 99.73]) {
    const face = facing(edge, 0, z, 180);
    low(box(edge, -462.456, z - 0.074, z + 0.074));
    const end = -462.418 - edge;
    const cap = (u: number, w: number, dy: number) => face.at(u, landing(edge + u, z) + dy, w);
    sink.face(lip, [cap(0, -0.072, 0.061), cap(0, 0.072, 0.061), cap(end, 0.072, 0.061), cap(end, -0.072, 0.061)], up);
    for (const d of [-0.072, 0.072]) sink.face(lip,
      [cap(0, d, 0.061), cap(0, d, -0.377), cap(end, d, -0.377), cap(end, d, 0.061)], [0, 0, d]);
    sink.face(lip, [cap(end, -0.072, 0.061), cap(end, -0.072, -0.15), cap(end, 0.072, -0.15), cap(end, 0.072, 0.061)], [1, 0, 0]);
    sink.face("concrete", [
      [edge, top(edge, z), z], [edge, lower(edge, z), z], [-462.107, lower(-462.107, z), z],
    ], [0, 0, z === 94.15 ? -1 : 1]);
  }
}

const clay = plain([0.328, 0.105, 0.063]), soil = plain([0.063, 0.03, 0.015]);
const leaves = [plain([0.153, 0.224, 0.056]), plain([0.046, 0.104, 0.029])];

function furniture({ sink, low }: Place, { top }: Levels) {
  for (const [x, z] of [[-465.241, 69.371], [-465.207, 86.352]]) {
    low(box(x - 0.364, x + 0.364, z - 0.364, z + 0.364));
    const center = facing(x, top(x, z), z, 90);
    turnedShaft(sink, rail, center.origin, [[-0.028, 0.28], [0.071, 0.328], [0.869, 0.327], [0.944, 0.365],
      [0.982, 0.365], [1.048, 0.218], [0.94, 0.201], [0.934, 0.001]], 20);
    if (sink.far) continue;
    for (let k = 0; k < 32; k++) block(sink, collar, center.turned(11.25 * k), [-0.024, 0.024], [0.057, 0.916], [0.317, 0.351]);
  }
  const x = -465.318, z = 52.949, pair = facing(x, top(x, z), z, 270);
  low(box(x - 0.349, x + 0.349, z - 0.682, z + 0.682));
  block(sink, rail, pair, [-0.671, 0.671], [-0.043, 0.946], [-0.305, 0.304], { back: true });
  for (const u of [-0.327, 0.327]) {
    const g = pair.shift(u);
    block(sink, collar, g, [-0.307, 0.307], [0.061, 0.775], [0.297, 0.318], { back: true });
    block(sink, "dark", g, [-0.237, 0.237], [0.783, 0.94], [0.303, 0.312]);
    block(sink, collar, g, [-0.33, 0.33], [0.957, 1.105], [-0.324, 0.344], { back: true });
  }
  const pot = facing(-464.321, top(-464.321, 81.918), 81.918, 90);
  low(box(-464.696, -463.946, 81.546, 82.291));
  turnedShaft(sink, clay, pot.origin, [[-0.041, 0.242], [0.41, 0.362], [0.425, 0.393], [0.514, 0.393], [0.519, 0.335]], 20);
  turnedShaft(sink, soil, pot.at(0, 0.462), [[0, 0.34], [0, 0.002]], 20);
  if (sink.far) return;
  for (let k = 0; k < 17; k++) {
    const g = pot.turned(k * 137.53), h = 0.598 + 0.05 * (k % 5);
    const p = g.at(0, 0.456), q = g.at(-0.051, h, 0.241), r = g.at(0.054, h, 0.246), t = g.at(0, h - 0.113, 0.375 + k % 3 * 0.048);
    for (const path of [[p, q, r], [q, t, r]]) {
      sink.face(leaves[k % 2], path, up);
      sink.face(leaves[k % 2], path, [0, -1, 0]);
    }
  }
}

// The two bicycles lean against the guard rail. No fixed rack on the walk.
function cycles({ sink, low }: Place, { top }: Levels) {
  for (const [x, z, paint] of [[-463.693, 76.911, 0x2d485e], [-464.703, 88.193, 0x633933]]) {
    low(box(x - 0.292, x + 0.224, z - 0.923, z + 0.923));
    if (sink.far) continue;
    const f = facing(x, top(x, z), z, 90);
    const tubes = paintedRail(paint);
    const axles: Pt[] = [-0.532, 0.532].map(u => [u, 0.34 + top(x, z - u) - top(x, z)]);
    for (const [u, y] of axles) {
      const spoke = (i: number, r: number): Pt => [u + Math.cos(Math.PI * i / 14) * r, y + Math.sin(Math.PI * i / 14) * r];
      strip(sink, rail, f, Array.from({ length: 29 }, (_, k) => spoke(k, 0.323)), 0.021);
      strip(sink, "steel", f, Array.from({ length: 29 }, (_, k) => spoke(k, 0.292)), 0.008);
      for (let k = 0; k < 14; k++) strip(sink, "metal", f, [spoke(k, 0.289), spoke(k + 14, 0.289)], 0.0026);
    }
    const crank: Pt = [-0.081, 0.303], seat: Pt = [-0.229, 0.851];
    strip(sink, tubes, f, [axles[0], crank, [0.411, 0.712], [0.371, 0.847], seat, axles[0]], 0.021);
    strip(sink, tubes, f, [crank, seat], 0.021);
    strip(sink, rail, f, [axles[1], [0.377, 0.786], [0.35, 0.993], [0.435, 1.028]], 0.018);
    block(sink, rail, f, [-0.367, -0.133], [0.862, 0.921], [-0.086, 0.086], { back: true });
    block(sink, rail, f, [0.417, 0.446], [1.012, 1.045], [-0.262, 0.26], { back: true });
    for (const sign of [-1, 1]) {
      const g = f.shift(-0.081, 0.303, sign * 0.061);
      strip(sink, collar, g, [[0, 0], [sign * 0.134, sign * 0.093]], 0.014);
      block(sink, rail, g, [sign * 0.134 - 0.044, sign * 0.134 + 0.044], [sign * 0.093 - 0.012, sign * 0.093 + 0.012], [-0.046, 0.046], { back: true });
    }
  }
}

// Flush iron grates around the four trunks. The smaller three trees
// are already planted with the shared street furniture.
function wells({ sink }: Place, { top }: Levels) {
  if (sink.far) return;
  for (const [x, z, r] of [[-465.6, 49.1, 0.58], [-465.1, 65.5, 0.543], [-465.3, 78.1, 0.579], [-467.25, 110, 0.751]]) {
    const point = (u: number, v: number, h: number): Vec => [x + u, top(x + u, z + v) + h, z + v];
    const pad = (a: number, b: number, c: number, d: number, h: number) =>
      [point(a, c, h), point(a, d, h), point(b, d, h), point(b, c, h)];
    sink.face(joint, pad(-r, r, -r, r, 0.012), up);
    sink.face(soil, pad(-r + 0.028, r - 0.028, -r + 0.028, r - 0.028, 0.016), up);
    const opening = r > 0.7 ? 0.418 : 0.254;
    for (let i = -14; i <= 14; i++) {
      const u = (r - 0.051) * i / 14;
      const v = Math.sqrt(Math.max(0, opening * opening - u * u));
      for (const side of [-1, 1])
        sink.face(collar, pad(u - 0.012, u + 0.012, v * side, (r - 0.031) * side, 0.023), up);
    }
  }
}

export const upperWalk: Part = site => {
  const levels = levelsForWalk(site.ground);
  walk(site, levels);
  stairs(site, levels, fox, plaza);
  stairs(site, levels, shops, edge);
  guards(site, levels);
  furniture(site, levels);
  cycles(site, levels);
  wells(site, levels);
};
