import { tube } from "../engineeringDetail.ts";
import { block, blocks, facing, hallSite, steps, turnedShaft, type Finish, type Part, type Pt, type Sink, type Vec } from "../kit/index.ts";
import type { Elevation, Ring } from "../site.ts";

// The Mary Rippon Outdoor Theatre, in the court of Hellems. Stone benches climb a round dish toward the hall, and the
// stage is a terrace of flagstones in the south.
// Dish, rim and terrace: laser scan, 2020. One set of circles fits the dish within 3 cm.
// Benches, aisles and the two light towers by the gable: photograph of December 2025, camera solved, good to 0.4 m.
// Round steps of the terrace, and the truss over it: photographs of 2007, 2018 and 2026, sizes judged.
// The black deck in those photographs is set up for plays. The scan has none, so it is left out.
// Guess: the step along both sides of the terrace.

const deg = Math.PI / 180;
/** The middle of the dish. */
const mid: Pt = [-162, 168.5];
/** A place `r` metres from the middle, at an angle from north toward the east. */
const at = (r: number, a: number, [x, z] = mid): Pt => [x + r * Math.sin(a), z - r * Math.cos(a)];
const between = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));
const many = <T>(n: number, make: (i: number) => T) => Array.from({ length: n }, (_, i) => make(i));
/** Stones differ a little. Always the same number for the same stone. */
const chance = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

type Edge = (r: number) => number;
const ROWS = 20, FIRST = 9.8, APART = 0.83, DEEP = 0.42;
/** Inner and outer edge of all rows together. */
const INNER = FIRST - DEEP / 2, OUTER = FIRST + (ROWS - 1) * APART + DEEP / 2;
/** The rows end at the walks beside the stage, and higher up in front of the wings of the hall. */
const west: Edge = (r) => -Math.min(62 * deg, Math.asin(Math.min(1, 16.6 / r)));
const east: Edge = (r) => Math.min(62 * deg, Math.asin(Math.min(1, 14.8 / r)));
/** One edge of the eastern aisle. Both aisles lead out from the middle, and from the seventh row on straight north. */
const aisle = (r: number, edge: -1 | 1) => (r < 14.5 ? 30 * deg + edge * Math.asin(0.75 / r) : Math.asin((7.25 + edge * 0.75) / r));
/** The three blocks of rows, each with its left and right edge. */
const sections: readonly (readonly [Edge, Edge])[] = [
  [west, (r) => -aisle(r, 1)],
  [(r) => -aisle(r, -1), (r) => aisle(r, -1)],
  [(r) => aisle(r, 1), east],
];
/** Paving reaches a little past the last stones on every side. */
const RIM = 27.1, PIT = 9.35;
/** How far the paving of the pit and the flagstones lie over the ground. */
const THIN = 0.05, THICK = 0.075;
const pavedWest: Edge = (r) => west(r) - 0.5 / r, pavedEast: Edge = (r) => east(r) + 0.5 / r;

/** The outline of a piece of the dish. */
function patch([r0, r1]: Pt, [left, right]: readonly [Edge, Edge], n = 10): Pt[] {
  const rs = many(n + 1, (i) => r0 + ((r1 - r0) * i) / n);
  const arc = (r: number, a: number, b: number) => many(n - 1, (i) => at(r, a + ((b - a) * (i + 1)) / n));
  return [...rs.map((r) => at(r, left(r))), ...arc(r1, left(r1), right(r1)), ...rs.reverse().map((r) => at(r, right(r))), ...arc(r0, right(r0), left(r0))];
}

// The terrace. Its front is round, and it climbs half a metre to the back, where it joins the ground.
const stage: Pt = [-162.5, 168];
const ROUND = 5.8, TREAD = 0.7, RISE = 0.315, WIDE_TO = 171.8, NARROW = 4, BACK = 176.6;
const terrace = (z: number) => 5.64 + 0.0625 * between(z - 164, 0, 8);
/** How far a place lies outside the terrace. */
function outside(x: number, z: number) {
  const dx = Math.abs(x - stage[0]);
  return z < stage[1] ? Math.hypot(dx, stage[1] - z) - ROUND : Math.max(dx - (z < WIDE_TO ? ROUND : NARROW), z - BACK);
}
/** Half its width at each line across it. */
const across = [162.2, 162.45, 163, 164, 165.2, 166.6, 168].map((z): Pt => [z, Math.sqrt(Math.max(0, ROUND ** 2 - (stage[1] - z) ** 2))]);
across.push([WIDE_TO, ROUND], [WIDE_TO, NARROW], [172, NARROW], [BACK, NARROW]);

/** Outlines for the maps: the terrace, then the three blocks of rows. */
export const theaterRings: readonly Ring[] = [
  [...across.map(([z, half]): Pt => [stage[0] + half, z]), ...across.map(([z, half]): Pt => [stage[0] - half, z]).reverse()],
  ...sections.map((edges) => patch([INNER, OUTER], edges)),
].map((ring) => ring.map(([x, z]) => ({ x, z })));

/** True on the stones. */
function paved(x: number, z: number) {
  const r = Math.hypot(x - mid[0], z - mid[1]), a = Math.atan2(x - mid[0], mid[1] - z);
  return outside(x, z) <= 0 || (r > 6 && r < RIM && (r < PIT ? Math.abs(a) < 66 * deg : a > pavedWest(r) && a < pavedEast(r)));
}
/** True where no grass may grow. */
export const onTheater = (x: number, z: number) => x > -181 && x < -144 && z > 140 && z < 178 && (paved(x, z) || outside(x, z) < 1.4);

// Colours from the photographs in the sun: dark red slabs with split edges, and pale cast paving.
const stone = (color: Vec, rough: number): Finish => blocks({ high: 60, long: 90, gap: 0, rough, vary: 0, joint: color, mix: [{ color, share: 1 }] });
const worn = stone([0.43, 0.235, 0.185], 0.3), split = stone([0.35, 0.18, 0.14], 1.1);
const pier = blocks({ high: 0.095, long: 0.55, gap: 0.009, rough: 0.9, vary: 0.2, joint: [0.36, 0.29, 0.24], mix: [{ color: [0.37, 0.19, 0.145], share: 3 }, { color: [0.45, 0.25, 0.19], share: 2 }, { color: [0.3, 0.16, 0.13], share: 2 }] });
const flags = blocks({ high: 0.62, long: 1.05, gap: 0.014, rough: 0.35, vary: 0.13, joint: [0.5, 0.44, 0.38], mix: [{ color: [0.4, 0.22, 0.17], share: 3 }, { color: [0.46, 0.27, 0.205], share: 2 }, { color: [0.35, 0.19, 0.15], share: 2 }] });
const pale = blocks({ high: 1.5, long: 1.5, gap: 0.01, rough: 0.05, vary: 0.05, joint: [0.3, 0.26, 0.22], mix: [{ color: [0.5, 0.45, 0.39], share: 1 }] });
const iron: Finish = "black";

/** A stone over a small outline without hollows, with its sides in a finish of their own. */
function slab(sink: Sink, ring: readonly Pt[], [foot, top]: Pt, finish: Finish, sides = finish, under = false) {
  const x0 = ring.reduce((sum, [x]) => sum + x, 0) / ring.length, z0 = ring.reduce((sum, [, z]) => sum + z, 0) / ring.length;
  sink.face(finish, ring.map(([x, z]): Vec => [x, top, z]), [0, 1, 0]);
  if (under) sink.face(sides, ring.map(([x, z]): Vec => [x, foot, z]), [0, -1, 0]);
  ring.forEach(([x, z], i) => {
    const [u, w] = ring[(i + 1) % ring.length];
    sink.face(sides, [[x, foot, z], [u, foot, w], [u, top, w], [x, top, z]], [(x + u) / 2 - x0, 0, (z + w) / 2 - z0]);
  });
}
/** Corners of a stone between two radii and two angles. */
const wedge = ([r0, r1]: Pt, [a0, a1]: Pt, centre = mid): Pt[] => [at(r0, a0, centre), at(r0, a1, centre), at(r1, a1, centre), at(r1, a0, centre)];

const benches: Part = ({ sink, ground, low }) => {
  sections.forEach(([left, right], section) => {
    low(patch([INNER, OUTER], [left, right]));
    for (let row = 0; row < ROWS; row++) {
      const r = FIRST + row * APART, span = right(r) - left(r), n = Math.max(1, Math.round((span * r) / (sink.far ? 4.5 : 1.78)));
      const level = (a: number) => {
        const [x, z] = at(r, a);
        return ground(x, z) + THICK;
      };
      for (let i = 0; i < n; i++) {
        const a0 = left(r) + (span * i) / n, a1 = left(r) + (span * (i + 1)) / n, y = level((a0 + a1) / 2), seam = sink.far ? 0 : 0.011 / r;
        const tone = 0.9 + 0.2 * chance(row * 97 + i * 13 + section * 41);
        sink.tone = [tone, tone * (0.97 + 0.05 * chance(i * 7 + row * 31)), tone];
        slab(sink, wedge([r - DEEP / 2, r + DEEP / 2], [a0 + seam, a1 - seam]), [y + 0.33, y + 0.43], worn, split, !sink.far);
        sink.tone = [1, 1, 1];
        if (sink.far) continue;
        // A stack of stones under every seam, and under both ends.
        for (const [a, inward] of i ? [[a0, 0]] : [[left(r), 1], [right(r), -1]]) {
          const half = 0.19 / r, by = a + inward * half * 1.15, foot = level(by);
          slab(sink, wedge([r - 0.17, r + 0.17], [by - half, by + half]), [foot - 0.1, y + 0.331], pier);
        }
      }
    }
  });
};

/** Paving that follows the ground. */
function drape(sink: Sink, ground: Elevation, finish: Finish, [r0, r1]: Pt, [left, right]: readonly [Edge, Edge], over: number) {
  const down = Math.round((r1 - r0) / (sink.far ? 1.8 : 0.45)), wide = Math.round(((right(r1) - left(r1)) * r1) / (sink.far ? 2.6 : 0.7));
  const points = many(down + 1, (i) => {
    const r = r0 + ((r1 - r0) * i) / down;
    return many(wide + 1, (k): Vec => {
      const [x, z] = at(r, left(r) + ((right(r) - left(r)) * k) / wide);
      return [x, ground(x, z) + over, z];
    });
  });
  // The slope is gentle. Lit and laid as if level, the joints stay straight.
  sink.skin(finish, points, points.map((row) => row.map((): Vec => [0, 1, 0])));
  if (sink.far) return;
  const rim = (line: readonly Vec[], out: (p: Vec) => Vec) => line.slice(1).forEach((b, i) => {
    const a = line[i];
    sink.face(finish, [a, b, [b[0], b[1] - 0.15, b[2]], [a[0], a[1] - 0.15, a[2]]], out(a));
  });
  rim(points[down], ([x, , z]) => [x - mid[0], 0, z - mid[1]]);
  rim(points.map((row) => row[0]), ([x, , z]) => [z - mid[1], 0, mid[0] - x]);
  rim(points.map((row) => row[wide]), ([x, , z]) => [mid[1] - z, 0, x - mid[0]]);
}

const paving: Part = ({ sink, ground, step }) => {
  const pit: readonly [Edge, Edge] = [() => -66 * deg, () => 66 * deg], rows = [pavedWest, pavedEast] as const;
  sink.quiet = true;
  drape(sink, ground, pale, [7, PIT + 0.02], pit, THIN);
  drape(sink, ground, flags, [PIT, RIM], rows, THICK);
  sink.quiet = false;
  step(patch([6, PIT], pit), (x, z) => ground(x, z) + THIN);
  step(patch([PIT, RIM], rows), (x, z) => ground(x, z) + THICK);
};

/** Long low steps, one for every row. */
const aisles: Part = ({ sink, ground, step }) => {
  for (const side of [-1, 1]) {
    const edge = (i: number) => PIT + i * APART;
    const tread = (i: number): Pt[] => [[i, -1], [i, 1], [i + 1, 1], [i + 1, -1]].map(([k, by]) => at(edge(k), side * aisle(edge(k), by as -1 | 1)));
    const tops = many(ROWS, (i) => Math.max(...tread(i).map(([x, z]) => ground(x, z))) + THICK + 0.02);
    tops.forEach((top, i) => slab(sink, tread(i), [top - 0.3, top], pale));
    const row = (x: number, z: number) => between((Math.hypot(x - mid[0], z - mid[1]) - PIT) / APART, 0, ROWS - 1e-6);
    const line = (by: -1 | 1) => many(ROWS + 1, (i) => at(edge(i), side * aisle(edge(i), by)));
    // The walker goes along the front edges of the steps.
    const climb = (x: number, z: number) => {
      const i = Math.floor(row(x, z));
      return tops[i] + ((tops[i + 1] ?? ground(x, z) + THICK) - tops[i]) * (row(x, z) - i);
    };
    step([...line(-1), ...line(1).reverse()], climb, (x, z) => tops[Math.floor(row(x, z))]);
  }
};

const platform: Part = ({ sink, ground, step }) => {
  const [cx] = stage, foot = 4.4;
  for (let i = 1; i < across.length; i++) {
    const [[z0, h0], [z1, h1]] = [across[i - 1], across[i]];
    for (const side of [-1, 1]) sink.face("sandstoneThin", [[cx + side * h0, foot, z0], [cx + side * h1, foot, z1], [cx + side * h1, terrace(z1), z1], [cx + side * h0, terrace(z0), z0]], [side, 0, z0 === z1 ? 9 : z1 <= stage[1] ? (z0 + z1) / 2 - stage[1] : 0]);
    if (z1 > z0) sink.face(flags, [[cx - h0, terrace(z0), z0], [cx + h0, terrace(z0), z0], [cx + h1, terrace(z1), z1], [cx - h1, terrace(z1), z1]], [0, 1, 0]);
  }
  sink.face("sandstoneThin", [[cx - NARROW, foot, BACK], [cx + NARROW, foot, BACK], [cx + NARROW, terrace(BACK), BACK], [cx - NARROW, terrace(BACK), BACK]], [0, 0, 1]);
  // Two round steps in front. To the sides they run into the bank.
  for (const k of [1, 2]) {
    const outer = ROUND + k * TREAD, end = 80 * deg, n = Math.round((2 * end * outer) / 1.5);
    for (let i = 0; i < n; i++) {
      const seam = 0.008 / outer, tone = 0.92 + 0.16 * chance(i * 17 + k * 71);
      sink.tone = [tone, tone, tone];
      slab(sink, wedge([outer - TREAD - 0.25, outer], [-end + (2 * end * i) / n + seam, -end + (2 * end * (i + 1)) / n - seam], stage), [foot, 5.64 - k * RISE], worn, "sandstoneThin");
    }
    sink.tone = [1, 1, 1];
  }
  // One step along each side, halfway up.
  const half = (x: number, z: number) => (ground(x, z) + terrace(z)) / 2;
  const sides = many(3, (i): Pt => [167 + i * 1.6, 168.6 + i * 1.6]);
  for (const side of [-1, 1]) for (const [z0, z1] of sides) {
    const [x0, x1] = [cx + side * (ROUND - 0.05), cx + side * (ROUND + 0.5)];
    slab(sink, [[x0, z0 + 0.01], [x1, z0 + 0.01], [x1, z1 - 0.01], [x0, z1 - 0.01]], [foot, half(x1, (z0 + z1) / 2)], worn, "sandstoneThin");
  }
  const reach = ROUND + 3 * TREAD;
  step([[cx - reach, 159.5], [cx + reach, 159.5], [cx + reach, BACK], [cx - reach, BACK]], (x, z) => terrace(z) - (RISE / TREAD) * Math.max(0, outside(x, z)), (x, z) => {
    const out = outside(x, z);
    if (out <= 0) return terrace(z);
    if (z < 166.5) return Math.max(ground(x, z), out < 2 * TREAD ? 5.64 - RISE * Math.ceil(out / TREAD) : 0);
    return out < 0.5 && z < WIDE_TO ? half(x, z) : ground(x, z);
  });
};

/** A square mast of four legs with rungs between them. */
function mast(sink: Sink, [x, z]: Pt, [y0, y1]: Pt, half: number, leg: number, every: number, braced: boolean) {
  const corner = (k: number, y: number): Vec => [x + half * [-1, 1, 1, -1][k % 4], y, z + half * [-1, -1, 1, 1][k % 4]];
  for (let k = 0; k < 4; k++) tube(sink, iron, corner(k, y0), corner(k, y1), leg);
  const n = Math.round((y1 - y0) / (sink.far ? every * 3 : every));
  sink.quiet = true;
  for (let i = 1; i <= n; i++) for (let k = 0; k < 4; k++) {
    const y = y0 + ((y1 - y0) * i) / n;
    tube(sink, iron, corner(k, y), corner(k + 1, y), leg * 0.6);
    if (braced && !sink.far) tube(sink, iron, corner(k + (i % 2), y - (y1 - y0) / n), corner(k + 1 - (i % 2), y), leg * 0.5);
  }
  sink.quiet = false;
}
const around = ([x, z]: Pt, half: number): Pt[] => [[x - half, z - half], [x + half, z - half], [x + half, z + half], [x - half, z + half]];

/** The truss for the lights over the stage, on two lattice masts. */
const truss: Part = ({ sink, ground, low }) => {
  const z = 171.5, half = 0.24, [y0, y1] = [13.7, 14.15], ends = [stage[0] - 7.4, stage[0] + 7.4] as const;
  for (const x of ends) {
    mast(sink, [x, z], [ground(x, z) - 0.1, y1], half, 0.03, 0.55, true);
    low(around([x, z], half + 0.06));
  }
  const [x0, x1] = [ends[0] - half, ends[1] + half], n = sink.far ? 8 : 20, x = (i: number) => x0 + ((x1 - x0) * i) / n;
  for (const y of [y0, y1]) for (const dz of [-half, half]) tube(sink, iron, [x0, y, z + dz], [x1, y, z + dz], 0.03);
  sink.quiet = true;
  for (let i = 0; i < n; i++) {
    const up = i % 2 ? [y0, y1] : [y1, y0];
    for (const dz of [-half, half]) tube(sink, iron, [x(i), up[0], z + dz], [x(i + 1), up[1], z + dz], 0.016);
    if (!sink.far) for (const y of [y0, y1]) tube(sink, iron, [x(i), y, z - half], [x(i), y, z + half], 0.016);
  }
  sink.quiet = false;
  if (!sink.far) for (let i = 0; i < 9; i++) turnedShaft(sink, iron, [stage[0] - 5.6 + i * 1.4, y0 - 0.5, z + (i % 2 ? half : -half)], [[0, 0.14], [0.3, 0.11], [0.34, 0.03], [0.5, 0.03]], 10);
};

/** A platform for lights on a mast, one at each corner of the gable. */
const lightTowers: Part = ({ sink, ground, low }) => {
  for (const x of [-169.9, -155.1]) {
    const z = 139.25, floor = ground(x, z) + 7.9, f = facing(x, floor, z, 180);
    mast(sink, [x, z], [ground(x, z) - 0.1, floor], 0.46, 0.06, 0.36, false);
    low(around([x, z], 0.54));
    const [u, w] = [1.85, 0.75];
    block(sink, iron, f, [-u, u], [0, 0.32], [-w, w], { back: true });
    const corner = (k: number, y: number): Vec => f.at([-u, u, u, -u][k % 4], y, [w, w, -w, -w][k % 4]);
    for (const y of sink.far ? [1.9] : [0.75, 1.2, 1.9]) for (let k = 0; k < 4; k++) tube(sink, iron, corner(k, y), corner(k + 1, y), 0.025);
    for (const s of [-w, w]) for (let i = 0; i <= 6; i++) tube(sink, iron, f.at(-u + (i * u) / 3, 0.3, s), f.at(-u + (i * u) / 3, 1.9, s), i % 6 ? 0.018 : 0.03);
  }
};

/** From the pit up to the walk on both sides of the stage. */
const banks = [-170.5, -154.7].map((x) => steps({ at: [x, 166.3], faces: 0, wide: 2.4, top: 5.33, landing: 0.35, bottom: 4.74, tread: 0.36, riser: 0.2, finish: "buff", cheeks: null, rails: null }));

export const theaterSite = hallSite(
  { name: "Mary Rippon Theatre", floor: 4.7, masses: [], parts: [paving, benches, aisles, platform, ...banks, truss, lightTowers] },
  {
    // Surveyed trees beside the rows and behind the stage stay.
    clear: [paved, [stage[0] - 8.3, stage[0] + 8.3, 160, 173], [-172.5, -152.5, 137.5, 142.5]],
    grade: (base) => (x, z) => {
      const y = base(x, z);
      if (z < 159 || z > 178 || Math.abs(x - stage[0]) > 9) return y;
      const out = outside(x, z);
      // The scan has the stones themselves. Keep the ground under them, and the round steps free of the bank it made of them.
      if (out < 0) return y - 0.25 * Math.min(1, -out);
      return z < 164.8 && out < 2.6 ? Math.min(y, 4.7) : y;
    },
  },
);
