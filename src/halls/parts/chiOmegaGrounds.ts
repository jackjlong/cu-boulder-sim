import { hedges } from "../../hedge.ts";
import { houseWalks } from "../../houseWalks.ts";
import { block, box, Frame, railing, steps, turnedShaft, type Part, type Pt, type Sink, type Vec } from "../../kit/index.ts";
import type { Elevation, Props } from "../../site.ts";
import { lanternHead } from "./chiOmegaFront.ts";
import { blackPaint, brick, brickOnEdge, chance, line, plain, redPanel, redStone, strip, tint, tinted } from "./chiOmegaTrim.ts";
import { frontWalk } from "./frontWalk.ts";

// The red sandstone terrace and steps of Chi Omega, the curved sign wall with the chapter's name, the boulders, lamps and planting.
// The wall, terrace and steps are in the laser survey. Boulders and shrubs were placed from two photographs with solved cameras.

const terrace = 11.15, west = -168.2, east = -166, north = 321.92, south = 327.45;
/** The steps stop at an iron rail, 1.15 m short of the tower. */
const stair = { north: 322.05, south: 326.3, foot: 9.66 };

function porch(site: Parameters<Part>[0]) {
  const { sink, step } = site, ring = box(west, east, north, south);
  sink.face(redStone, ring.map(([x, z]): Vec => [x, terrace, z]), [0, 1, 0]);
  step(ring, () => terrace);
  // The part beside the steps stands on brick, under the edge of the slabs.
  const f = new Frame([east, 0, (stair.south + south) / 2], 1, 0), half = (south - stair.south) / 2;
  block(sink, brick, f, [-half, half], [9.3, terrace - 0.09], [-0.1, 0], { top: false, bottom: false });
  block(sink, redStone, f, [-half, half], [terrace - 0.09, terrace], [-0.1, 0.04]);
  steps({ at: [east, (stair.north + stair.south) / 2], faces: "e", wide: stair.south - stair.north, top: terrace, bottom: stair.foot, landing: 0.05, tread: 0.335, riser: 0.1656, finish: redStone, cheeks: null, rails: null })(site);
  const rail = (path: [number, number, number][]) => railing({ path, high: 1.03, gap: 0.125, finish: blackPaint })(site);
  const down = (z: number): [number, number, number][] => [[east, terrace, z], [-163.5, 9.82, z]];
  rail([[east - 0.05, terrace, south - 0.05], [east - 0.05, terrace, stair.south]]);
  rail(down(stair.south));
  rail([[west + 0.1, terrace, stair.north + 0.05], [east, terrace, stair.north + 0.05]]);
  rail(down(stair.north + 0.05));
}

const sign = { x: -162.6, z: 324.7, r: 5.6, thick: 0.34, from: 52.3, to: -53.7, top: 10.6, foot: 9.05 };
/** Stands on the outer face of the wall. The angle runs from east toward south, so the wall reads from left to right as it falls. */
const onSign = (degrees: number, out = 0) => { const a = (degrees * Math.PI) / 180, nx = Math.cos(a), nz = Math.sin(a); return new Frame([sign.x + nx * (sign.r + out), 0, sign.z + nz * (sign.r + out)], nx, nz); };

/** Capital letters with serifs, as strokes in a box 1 high: [points, width]. */
const glyphs: Record<string, readonly (readonly [readonly Pt[], number])[]> = {
  C: [[[[0.3, 0.78], [0.2, 0.95], [0.04, 0.98], [-0.14, 0.9]], 0.06], [[[-0.14, 0.9], [-0.25, 0.7], [-0.27, 0.5], [-0.25, 0.3], [-0.14, 0.1]], 0.14], [[[-0.14, 0.1], [0.04, 0.02], [0.2, 0.06], [0.31, 0.24]], 0.06], [[[0.29, 0.98], [0.29, 0.7]], 0.05]],
  H: [[[[-0.24, 0.02], [-0.24, 0.98]], 0.14], [[[0.24, 0.02], [0.24, 0.98]], 0.14], [[[-0.2, 0.52], [0.2, 0.52]], 0.06], ...[[-0.24, 0.02], [-0.24, 0.98], [0.24, 0.02], [0.24, 0.98]].map(([u, v]) => [[[u - 0.15, v], [u + 0.15, v]], 0.05] as const)],
  I: [[[[0, 0.02], [0, 0.98]], 0.14], [[[-0.15, 0.02], [0.15, 0.02]], 0.05], [[[-0.15, 0.98], [0.15, 0.98]], 0.05]],
  O: [[[[0.2, 0.86], [0, 0.98], [-0.2, 0.86]], 0.07], [[[-0.2, 0.88], [-0.31, 0.68], [-0.32, 0.5], [-0.31, 0.32], [-0.2, 0.12]], 0.13], [[[-0.2, 0.14], [0, 0.02], [0.2, 0.14]], 0.07], [[[0.2, 0.12], [0.31, 0.32], [0.32, 0.5], [0.31, 0.68], [0.2, 0.88]], 0.13]],
  M: [[[[-0.34, 0.02], [-0.32, 0.98]], 0.06], [[[-0.3, 0.98], [0, 0.06]], 0.13], [[[0, 0.06], [0.28, 0.98]], 0.06], [[[0.33, 0.98], [0.34, 0.02]], 0.13], [[[-0.46, 0.02], [-0.22, 0.02]], 0.05], [[[0.2, 0.02], [0.47, 0.02]], 0.05], [[[-0.44, 0.98], [-0.26, 0.98]], 0.05], [[[0.26, 0.98], [0.46, 0.98]], 0.05]],
  E: [[[[-0.16, 0.02], [-0.16, 0.98]], 0.14], [[[-0.3, 0.02], [0.28, 0.02]], 0.05], [[[-0.3, 0.98], [0.25, 0.98]], 0.05], [[[-0.12, 0.52], [0.14, 0.52]], 0.05], [[[0.27, 0], [0.3, 0.24]], 0.05], [[[0.25, 1], [0.25, 0.78]], 0.05], [[[0.14, 0.42], [0.14, 0.62]], 0.05]],
  A: [[[[-0.28, 0.02], [0.02, 0.98]], 0.06], [[[-0.02, 0.98], [0.27, 0.02]], 0.14], [[[-0.17, 0.34], [0.14, 0.34]], 0.05], [[[-0.4, 0.02], [-0.16, 0.02]], 0.05], [[[0.12, 0.02], [0.42, 0.02]], 0.05]],
};
glyphs.G = [...glyphs.C.slice(0, 2), [[[-0.14, 0.1], [0.04, 0.02], [0.24, 0.08]], 0.06], [[[0.24, 0.04], [0.24, 0.42]], 0.13], [[[0.1, 0.43], [0.37, 0.43]], 0.05], glyphs.C[3]];

function signWall(sink: Sink, low: (ring: readonly Pt[]) => void) {
  const { r, thick, from, to, top, foot } = sign, n = sink.far ? 10 : 20, turn = (from - to) / n, wide = 2 * r * Math.sin((turn * Math.PI) / 360) + 0.004;
  // Red panels between rough upright ribs, on a pale footing and under a cap of split stone.
  const rows = [[redPanel, -thick, 0, foot, top - 0.12], [redStone, -thick - 0.05, 0.06, top - 0.12, top], ["concrete", 0, 0.13, foot, 9.5]] as const;
  for (let i = 0; i < n; i++) {
    const f = onSign(from - (i + 0.5) * turn);
    const p = (u: number, v: number, w: number) => f.at(u * (1 + w / r), v, w);
    for (const [finish, w0, w1, v0, v1] of rows) {
      const h = wide / 2, k = finish === redStone && !sink.far ? (chance(i) - 0.5) * 0.02 : 0;
      sink.face(finish, [p(-h, v0, w1), p(h, v0, w1), p(h, v1, w1 + k), p(-h, v1, w1 + k)], f.out);
      sink.face(finish, [p(-h, v1, w0), p(h, v1, w0), p(h, v1, w1 + k), p(-h, v1, w1 + k)], [0, 1, 0]);
      if (finish !== "concrete") sink.face(finish, [p(-h, v0, w0), p(h, v0, w0), p(h, v1, w0), p(-h, v1, w0)], [-f.nx, 0, -f.nz]);
      if (finish === redStone) sink.face(finish, [p(-h, v0, 0), p(h, v0, 0), p(h, v0, w1), p(-h, v0, w1)], [0, -1, 0]);
    }
    if (i % 2 && !sink.far) low([p(-wide, 0, 0.1), p(wide, 0, 0.1), p(wide, 0, -thick), p(-wide, 0, -thick)].map(([x, , z]): Pt => [x, z]));
  }
  for (const [a, s] of [[from, 1], [to, -1]] as const) {
    const f = onSign(a).turned(-90 * s);
    // The two ends of the wall.
    block(sink, redPanel, f, s > 0 ? [0, thick] : [-thick, 0], [foot, top - 0.12], [-0.02, 0.012], { top: false, bottom: false });
    block(sink, redStone, f, s > 0 ? [-0.06, thick + 0.05] : [-thick - 0.05, 0.06], [top - 0.12, top], [-0.05, 0.05]);
  }
  if (!sink.far) for (let i = 0; i <= 10; i++) {
    const f = onSign(from - ((from - to) * i) / 10);
    // Each rib is split stone, a little different from the next.
    const u = 0.055 + chance(i + 40) * 0.015;
    block(sink, redStone, f, [-u, u], [foot, top - 0.12], [-0.05, 0.045 + chance(i) * 0.02], { top: false, bottom: false });
  }
  // The name is cut out of a black plate that stands clear of the stone, so the letters show the red behind it.
  const left = 20, right = -28.7, plate = sink.far ? 6 : 16, step = (left - right) / plate, out = 0.13;
  for (let i = 0; i < plate; i++) {
    const f = onSign(left - (i + 0.5) * step, out), h = (r + out) * Math.sin((step * Math.PI) / 360) + 0.001;
    block(sink, blackPaint, f, [-h, h], [10.12, 10.4], [-0.012, 0], { back: true, left: i === 0, right: i === plate - 1 });
  }
  if (sink.far) return;
  sink.quiet = true;
  tint(sink, [0.62, 0.36, 0.25]);
  [..."CHI OMEGA"].forEach((c, i) => {
    if (c === " ") return;
    const f = onSign(left + (right - left) * (0.115 + i * 0.0885), out - 0.004);
    for (const [points, wide] of glyphs[c]) line(sink, tinted, f, points.map(([u, v]): Pt => [u * 0.2, 10.16 + v * 0.2]), wide * 0.2, 0.0072, 0.0072);
  });
  plain(sink);
  sink.quiet = false;
}

type Rock = readonly [x: number, z: number, radius: number, high: number, kind: "red" | "buff"];
/** Boulders. The front ones come from the photographs. The order runs from south to north. */
const rocks: readonly Rock[] = [
  [-155.9, 337.6, 0.72, 0.75, "red"], [-157.3, 339.1, 0.5, 0.55, "red"], [-160.6, 335.1, 0.62, 0.7, "red"], [-160.9, 338.3, 0.45, 0.5, "red"],
  [-162.1, 327.9, 0.62, 0.5, "red"], [-162.9, 328.9, 0.5, 0.42, "red"],
  [-165.2, 331.3, 0.55, 0.5, "buff"], [-165.35, 330.1, 0.6, 0.55, "buff"], [-165.2, 328.9, 0.5, 0.6, "buff"], [-165.3, 327.9, 0.42, 0.45, "buff"],
  [-159.6, 319.2, 0.65, 0.55, "red"], [-161.2, 319.3, 0.75, 0.65, "red"], [-163, 319.4, 0.55, 0.45, "red"],
  [-160, 315.6, 0.55, 0.5, "buff"], [-161.4, 315.3, 0.48, 0.42, "buff"], [-160.7, 313.7, 0.6, 0.5, "buff"], [-163.2, 312.2, 0.6, 0.55, "buff"],
];
function boulder(sink: Sink, [x, z, radius, high, kind]: Rock, y: number, seed: number) {
  const n = sink.far ? 6 : 11, m = sink.far ? 2 : 4, turn = chance(seed) * 6;
  const at = (i: number, j: number): Vec => {
    // Flat sides and a broad top, with every corner pushed about.
    const a = turn + ((i % n) / n) * 2 * Math.PI, t = j / m, k = seed * 13 + (i % n) * 5 + j * 31;
    const wide = radius * [1.02, 1.08, 0.94, 0.68, 0.32][Math.round(t * 4)] * (0.84 + chance(k) * 0.3) * (1 + 0.22 * Math.cos(2 * (a - turn)));
    return [x + Math.cos(a) * wide, y - 0.12 + (high + 0.12) * [0, 0.34, 0.7, 0.93, 1][Math.round(t * 4)] + (j ? (chance(k + 2) - 0.5) * 0.12 * high : 0), z + Math.sin(a) * wide];
  };
  const color: Vec = kind === "red" ? [0.44, 0.22, 0.155] : [0.5, 0.385, 0.275];
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    tint(sink, color, 0.86 + chance(seed + i * 3 + j * 17) * 0.26);
    const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], out: Vec = [a[0] + b[0] - 2 * x, 0.5 + j * 0.4, a[2] + b[2] - 2 * z];
    sink.face(tinted, [a, b, c], out);
    sink.face(tinted, [a, c, d], out);
  }
  tint(sink, color, 1);
  sink.face(tinted, Array.from({ length: n }, (_, i) => at(i, m)), [0, 1, 0]);
  plain(sink);
}

/** Black yard lamps on slim posts, one on each side of the steps. */
const lamps: readonly Pt[] = [[-163.4, 320.43], [-163.5, 328.7]];

/** The brick wall on the north boundary. The survey has its top, and a photograph at dusk shows its brick and its piers. */
function boundary(site: Parameters<Part>[0]) {
  const { sink, ground, low } = site, z = 309, n = 6, x0 = -185.8, x1 = -165.2, long = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * long, y = Math.min(ground(a, z), ground(a + long, z)) - 0.3, top = 11.45 - i * 0.05, f = new Frame([a, 0, z], 0, 1);
    block(sink, brick, f, [0, long], [y, top], [-0.12, 0.12], { back: true, bottom: false });
    block(sink, brickOnEdge, f, [0, long], [top, top + 0.09], [-0.16, 0.16], { back: true });
    if (!sink.far) block(sink, brick, f, [-0.22, 0.22], [y, top + 0.2], [-0.22, 0.22], { back: true, bottom: false });
  }
  low(box(x0 - 0.2, x1 + 0.2, z - 0.2, z + 0.2));
}

export const grounds: Part = (site) => {
  const { sink, ground, low } = site;
  porch(site);
  signWall(sink, low);
  boundary(site);
  for (const walk of houseWalks) if (walk.house === "Chi Omega") frontWalk(walk)(site);
  rocks.forEach((rock, i) => {
    const [x, z, r] = rock;
    boulder(sink, rock, ground(x, z), i * 7 + 3);
    low(box(x - r * 0.75, x + r * 0.75, z - r * 0.75, z + r * 0.75));
  });
  if (sink.far) return;
  for (const [x, z] of lamps) {
    const y = ground(x, z);
    turnedShaft(sink, blackPaint, [x, y, z], [[0, 0.07], [0.12, 0.07], [0.16, 0.035], [1.86, 0.028], [1.88, 0.045], [1.92, 0.045]], 10);
    lanternHead(sink, [x, y + 1.88, z], 0.92);
    low(box(x - 0.08, x + 0.08, z - 0.08, z + 0.08));
  }
  // Red flowers at the south end of the sign wall, from the spring photograph.
  sink.quiet = true;
  for (let i = 0; i < 260; i++) {
    const x = -160.7 + chance(i) * 1.5, z = 329.45 + (chance(i * 3) - 0.5) * 0.7, y = ground(x, z) + 0.06 + chance(i * 5) * 0.16, s = 0.03 + chance(i * 7) * 0.025, f = new Frame([x, y, z], chance(i * 11) - 0.3, chance(i * 13) - 0.5);
    tint(sink, i % 5 < 2 ? [0.07, 0.13, 0.04] : i % 5 < 4 ? [0.42, 0.04, 0.12] : [0.6, 0.16, 0.26], 0.7 + chance(i * 17) * 0.5);
    sink.face(tinted, [f.at(-s, 0), f.at(0, -s, 0.02), f.at(s, 0), f.at(0, s, -0.04)], [f.nx, 0.8, f.nz]);
  }
  plain(sink);
  sink.quiet = false;
  strip(sink, "steel", new Frame([-168.2, 0, 321.95], 0, 1), [0.3, 10.2], [0.55, 10.2], 0.12, 0.03);
};

/** Low spreading junipers before the south wing and beside the walks, and grasses at the corner of the north wing. */
export function planting(ground: Elevation): Props {
  const boxes: Parameters<typeof hedges>[0][number][] = [];
  for (const [x, z, r, high] of [
    [-164.6, 337.2, 0.95, 0.75], [-163.1, 337.5, 0.85, 0.6], [-161.7, 336.6, 0.8, 0.5], [-164.9, 334.1, 0.8, 0.85], [-163.2, 333.4, 0.85, 0.6], [-164.6, 332.6, 0.7, 0.7], [-162.4, 332.2, 0.6, 0.45], [-161.6, 334.6, 0.6, 0.45],
    [-163.5, 314.6, 0.6, 0.8], [-163.6, 316.1, 0.5, 0.6], [-162.2, 313.6, 0.7, 0.7], [-161.9, 311.9, 0.6, 0.55],
  ]) boxes.push({ west: x - r, east: x + r, north: z - r * 0.85, south: z + r * 0.85, foot: ground(x, z) - 0.1, top: ground(x, z) + high });
  return { group: hedges(boxes) };
}
