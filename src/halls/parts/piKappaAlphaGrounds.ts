import { houseWalks, type HouseWalk } from "../../houseWalks.ts";
import { block, blocks, facing, wall, type Part, type Pt, type Sink, type Vec } from "../../kit/index.ts";
import type { Elevation, Specimen } from "../../site.ts";
import { frontWalk } from "./frontWalk.ts";
import { lower, white } from "./piKappaAlphaWalls.ts";

// Courtyard, parking strip and address stone of the Pi Kappa Alpha house.

const within = (v: number, a: number, b: number) => Math.max(0, a - v, v - b);
/**
 * The laser has the court level with the foundation, up to 0.7 m above the shared ground, and the parking lot as much as 0.7 m
 * below it. Both follow the laser here. The planted bank at the south-east corner stays high behind its wall.
 */
export const plotGrade = (base: Elevation): Elevation => (x, z) => {
  const y = base(x, z);
  if (x < -543.5 || x > -511 || z < 302 || z > 339.5) return y;
  if (x < -527) return z > 311.5 && z < 337.5 ? Math.max(y, 24.87 - 0.018 * Math.min(within(x, -527.4, 0), within(z, 0, 312.4))) : y;
  if (z > 337) return x < -513 ? Math.max(y, 25.4 - 0.11 * within(x, -600, -518)) : y;
  return x > -524.5 && z > 303.5 && z < 336.5 ? Math.min(y, 23.08 + (Math.max(0, z - 310) / 110) * Math.max(0, x + 517)) : y;
};

/** Two concrete walks, the strip of parking against the east wall where the shared ground has grass, and the mulch at the stone and on the bank. */
const [entry, cross, lot, ...beds] = houseWalks.filter(({ house }) => house === "Pi Kappa Alpha");
const asphalt = blocks({ high: 60, long: 90, gap: 0.001, rough: 0, vary: 0, joint: [0.2, 0.2, 0.205], mix: [{ color: [0.21, 0.205, 0.21], share: 1 }] });
const parking: Part = ({ sink, ground }) => {
  const [[x, z0], [, z1]] = lot.path, step = sink.far ? 8 : 1;
  const at = (u: number, z: number): Vec => [u, ground(u, z) + 0.025, z];
  for (let z = z0; z < z1; z += step) for (const [a, b] of [[x - lot.half, x], [x, x + lot.half]])
    sink.face(asphalt, [at(a, z), at(b, z), at(b, Math.min(z1, z + step)), at(a, Math.min(z1, z + step))], [0, 1, 0]);
};

// The curved wall that holds the bank beside the parking lot.
const bank: readonly (readonly [x: number, z: number, top: number])[] = [
  [-518.35, 337.55, 25.62], [-516, 337.6, 25.58], [-514.6, 338, 25.52], [-513.4, 339.1, 25.46], [-512.5, 340.4, 25.4], [-512, 342, 25.35], [-511.8, 343.6, 25.3],
];
const bankWall: Part = ({ sink, low }) => {
  // The normal at each point is the mean of the two pieces that meet there, so the curve has no steps.
  const sides = bank.map(([x, z, y], i) => {
    const [a, b] = [bank[Math.max(0, i - 1)], bank[Math.min(bank.length - 1, i + 1)]], long = Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.13;
    const nx = (b[1] - a[1]) / long, nz = -(b[0] - a[0]) / long;
    return [1, -1].map((s) => (v = y): Vec => [x + nx * s, v, z + nz * s]);
  });
  for (let i = 1; i < sides.length; i++) {
    const [[a, b], [c, d]] = [sides[i - 1], sides[i]], [p, q] = [a(), b()], out: Vec = [p[0] - q[0], 0, p[2] - q[2]];
    sink.face("concrete", [a(22.6), c(22.6), c(), a()], out);
    sink.face("concrete", [b(22.6), d(22.6), d(), b()], [-out[0], 0, -out[2]]);
    sink.face("concrete", [a(), c(), d(), b()], [0, 1, 0]);
    low([a, c, d, b].map((corner): Pt => { const [x, , z] = corner(); return [x, z]; }));
  }
  const [a, b] = sides[sides.length - 1];
  sink.face("concrete", [a(22.6), b(22.6), b(), a()], [0, 0, 1]);
};

// Bark mulch and clumps of tall grass around the stone, from its photograph. The laser has their tops near these places.
const bark = blocks({
  high: 0.035, long: 0.11, broken: true, gap: 0.006, rough: 0.5, vary: 0.35, joint: [0.07, 0.048, 0.034],
  mix: [{ color: [0.23, 0.145, 0.1], share: 4 }, { color: [0.34, 0.23, 0.16], share: 3 }, { color: [0.14, 0.09, 0.062], share: 2 }],
});
const clumps: readonly (readonly [x: number, z: number, high: number])[] = [
  [-545.35, 344.2, 1.25], [-544.6, 343.75, 1.2], [-543.55, 343.75, 1.3], [-542.75, 344, 1.2], [-542.45, 344.75, 1], [-545.75, 344.9, 0.9],
];
const planting: Part = ({ sink, ground }) => {
  for (const bed of beds) mulch(sink, ground, bed);
  if (!sink.far) grasses(sink, ground);
};
function mulch(sink: Sink, ground: Elevation, bed: HouseWalk) {
  const [[x0, z0], [x1, z1]] = bed.path, long = Math.hypot(x1 - x0, z1 - z0), n = sink.far ? 10 : 24, rings = sink.far ? 1 : 3;
  const way = [(x1 - x0) / long, (z1 - z0) / long];
  const at = (r: number, i: number): Vec => {
    const a = (i / n) * 2 * Math.PI, u = Math.cos(a) * (long / 2 + bed.half) * r, w = Math.sin(a) * bed.half * r * (0.94 + 0.06 * Math.sin(a * 5));
    const x = (x0 + x1) / 2 + u * way[0] - w * way[1], z = (z0 + z1) / 2 + u * way[1] + w * way[0];
    return [x, ground(x, z) + 0.02 + 0.05 * (1 - r), z];
  };
  for (let k = 0; k < rings; k++) for (let i = 0; i < n; i++)
    sink.face(bark, [at(k / rings, i), at((k + 1) / rings, i), at((k + 1) / rings, i + 1), at(k / rings, i + 1)], [0, 1, 0]);
}
function grasses(sink: Sink, ground: Elevation) {
  sink.quiet = true;
  clumps.forEach(([x, z, high], c) => {
    const y = ground(x, z);
    for (let i = 0; i < 90; i++) {
      const t = i / 90, turn = i * 2.4 + c, r = 0.02 + t * 0.14, reach = 0.05 + t ** 2 * 0.36, tall = high * (1 - 0.4 * t) * (0.85 + 0.15 * Math.sin(i * 7.3));
      const [s, k] = [Math.sin(turn), Math.cos(turn)], half = 0.0065, dry = i % 5 < 2;
      const p = (t: number, side: number): Vec => [x + s * (r + reach * t * t) + k * side, y + tall * t * (1 - 0.12 * t * t), z + k * (r + reach * t * t) - s * side];
      sink.tone = dry ? [0.42, 0.31, 0.17] : [0.17, 0.215, 0.075];
      for (const front of [1, -1]) {
        const out: Vec = [s * front, 0.3 * front, k * front];
        sink.face(white, [p(0, -half), p(0, half), p(0.55, half), p(0.55, -half)], out, [s * front * 0.5, 0.8, k * front * 0.5]);
        sink.face(white, [p(0.55, -half), p(0.55, half), p(1, 0)], out, [s * front * 0.5, 0.8, k * front * 0.5]);
      }
    }
  });
  sink.tone = [1, 1, 1];
  sink.quiet = false;
}

/** Outline of the boulder in the photograph, in metres from the middle of its foot. */
const edge: Pt[] = [
  [-1.02, 0.1], [-0.99, 0.2], [-0.79, 0.33], [-0.73, 0.45], [-0.64, 0.56], [-0.4, 0.65], [-0.02, 0.67], [0.4, 0.63], [0.65, 0.555],
  [0.86, 0.45], [0.96, 0.34], [0.99, 0.24], [0.92, 0.1], [0.77, -0.02], [0.2, -0.12], [-0.6, -0.12],
];
type Glyph = readonly [wide: number, ...strokes: (readonly (readonly [u: number, v: number, half: number])[])[]];
const ring = Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * 2 * Math.PI; return [0.3 + 0.21 * Math.sin(a), 0.5 + 0.46 * Math.cos(a), 0.03 + 0.05 * Math.abs(Math.sin(a))] as const; });
const foot = (u: number, v = 0.02, half = 0.13) => [[u - half, v, 0.025], [u + half, v, 0.025]] as const;
const post = (u: number) => [[u, 0, 0.075], [u, 1, 0.075]] as const;
const glyphs: Record<string, Glyph> = {
  0: [0.6, ring], 1: [0.42, post(0.22), foot(0.22), [[0.05, 0.84, 0.02], [0.22, 0.97, 0.04]]],
  2: [0.58, [[0.07, 0.72, 0.03], [0.16, 0.92, 0.04], [0.33, 0.96, 0.05], [0.46, 0.8, 0.075], [0.4, 0.56, 0.065], [0.06, 0.05, 0.03]], [[0.05, 0.05, 0.05], [0.55, 0.05, 0.05]]],
  T: [0.72, post(0.35), foot(0.35), [[0.03, 0.96, 0.035], [0.68, 0.96, 0.035]], [[0.04, 0.96, 0.02], [0.03, 0.78, 0.02]], [[0.67, 0.96, 0.02], [0.68, 0.78, 0.02]]],
  H: [0.86, post(0.19), post(0.65), foot(0.19), foot(0.65), foot(0.19, 0.98), foot(0.65, 0.98), [[0.19, 0.5, 0.03], [0.65, 0.5, 0.03]]],
  S: [0.6, [[0.5, 0.76, 0.02], [0.42, 0.93, 0.03], [0.25, 0.96, 0.04], [0.12, 0.8, 0.06], [0.2, 0.62, 0.075], [0.4, 0.44, 0.075], [0.48, 0.24, 0.06], [0.34, 0.05, 0.04], [0.16, 0.06, 0.03], [0.06, 0.26, 0.02]]],
  ".": [0.25, [[0.1, 0, 0.07], [0.1, 0.13, 0.07]]], " ": [0.5],
};
/** Slanted capitals laid on the flat of the stone. They follow the slight fall of the line in the photograph. */
function inscription(sink: Sink, at: (u: number, v: number, w: number) => Vec, out: Vec, text: string, start: Pt, high: number) {
  sink.quiet = true;
  let pen = 0;
  for (const c of text) {
    const [wide, ...strokes] = glyphs[c];
    for (const [n, stroke] of strokes.entries()) for (let i = 1; i < stroke.length; i++) {
      const [u0, v0, h0] = stroke[i - 1], [u1, v1, h1] = stroke[i], long = Math.hypot(u1 - u0, v1 - v0);
      const a = -(v1 - v0) / long, b = (u1 - u0) / long;
      const p = (u: number, v: number): Vec => { const x = (pen + u + v * 0.22) * high; return at(start[0] + x, start[1] + v * high - x * 0.075, n * 0.0006); };
      sink.face("black", [p(u0 - a * h0, v0 - b * h0), p(u1 - a * h1, v1 - b * h1), p(u1 + a * h1, v1 + b * h1), p(u0 + a * h0, v0 + b * h0)], out);
    }
    pen += wide + 0.1;
  }
  sink.quiet = false;
}

const rock = blocks({ high: 60, long: 90, gap: 0.001, rough: 1.1, vary: 0, joint: [0.6, 0.33, 0.24], mix: [{ color: [0.6, 0.33, 0.24], share: 1 }] });
/** The red sandstone boulder with the address at the corner of 12th Street. The laser has a low mound here, too coarse to turn it by. */
const stone = (at: Pt, faces: number): Part => ({ sink, ground, low }) => {
  const f = facing(at[0], ground(...at) + 0.03, at[1], faces);
  const shells = [[0.8, -0.34], [0.95, -0.22], [1, -0.05], [0.985, 0.1], [0.92, 0.2], [0.8, 0.255], [0.66, 0.27]] as const;
  // Uneven rings, but a flat face for the letters.
  const p = (k: number, i: number): Vec => {
    const [u, v] = edge[i % edge.length], [size, w] = shells[k], uneven = k < 5 ? 0.035 * Math.sin(i * 12.9 + k * 78.2) : 0;
    return f.at(u * (size + uneven), 0.27 + (v - 0.27) * (size + uneven), w + uneven * 0.6 - v * 0.08);
  };
  for (let k = 1; k < shells.length; k++) for (let i = 0; i < edge.length; i++) {
    const [a, b, c, d] = [p(k - 1, i), p(k - 1, i + 1), p(k, i + 1), p(k, i)];
    sink.face(rock, [b, a, d]);
    sink.face(rock, [b, d, c]);
  }
  for (const [k, way] of [[shells.length - 1, 1], [0, -1]]) sink.face(rock, edge.map((_, i) => p(k, i)), [f.nx * way, 0, f.nz * way]);
  low([[-0.95, -0.35], [0.95, -0.35], [0.95, 0.3], [-0.95, 0.3]].map(([u, w]): Pt => { const [x, , z] = f.at(u, 0, w); return [x, z]; }));
  if (sink.far) return;
  // The face leans back a little, and the letters with it.
  inscription(sink, (u, v, w) => f.at(u, v, 0.275 - v * 0.08 + w), f.out, "1010 12TH ST.", [-0.5, 0.42], 0.115);
};

export const grounds: Part[] = [
  frontWalk(entry), frontWalk(cross), parking, bankWall, planting, stone([-543.9, 345], 195),
  // The low brick wall with a stone cap at the south end of the court. Only the lawn photograph shows it, from far away.
  wall({ from: [-527.4, 342.3], to: [-531.2, 342.3], thick: 0.3, top: 25.85, finish: lower }),
  wall({ from: [-532.6, 342.3], to: [-534.4, 342.3], thick: 0.3, top: 25.85, finish: lower }),
  ({ sink }) => { if (!sink.far) block(sink, "concrete", facing(-532, 0, 342.3, 0), [-0.6, 0.6], [24.9, 25.2], [-0.2, 0.2], { back: true, bottom: false }); },
];

/** Small trees with several stems beside the walls and on the lawn, placed by the laser, the courtyard view and the view past the stone. */
const small = (x: number, z: number, height: number, crown: number): Specimen => ({ x, z, height, crown, species: "lilac" });
export const plotTrees: Specimen[] = [
  small(-538.1, 315.3, 5.2, 1.35), small(-531, 315.1, 5.8, 1.6), small(-530.2, 323.5, 6, 1.55), small(-530.2, 331.6, 6.2, 1.7),
  small(-541, 337.2, 6.8, 2.6), small(-532.4, 341, 6.4, 2.2), small(-538.7, 342.2, 3.1, 1.5),
  { x: -516.6, z: 342.6, height: 14.5, crown: 4.2, species: "locust" }, { x: -514.3, z: 340.2, height: 13.5, crown: 3.8, species: "locust" },
];
