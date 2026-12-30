import { houseWalks } from "../houseWalks.ts";
import {
  asphaltShingles, beside, block, blocks, box, chimney, dormer, even, facing, flat, gable, hallSite, hip, paintedWood, panel, punched, row,
  stucco, turnedShaft, wallShingles, type Mass, type Part, type Pt, type Row, type Sink,
} from "../kit/index.ts";
import { frontWalk } from "./parts/frontWalk.ts";
import { houseHedges } from "./parts/houseHedges.ts";
import { dentils, jackArch, moulding, shutter, type Profile } from "./parts/houseTrim.ts";
import { doorway, kappaDoor } from "./parts/kappaDoor.ts";
import { kappaGrounds, porchTop, tuft } from "./parts/kappaGrounds.ts";
import { crossRail, kappaPortico } from "./parts/kappaPortico.ts";

// Kappa Kappa Gamma, 1134 University Avenue. Outline, roofs, cornice and chimneys: 2020 laser scan. Windows, portico and trim of the
// front: the square-on photograph and the one from the north-east corner, whose cameras were solved against the scan.
// The back is seen only from the air, above the trees. Its windows below the cornice are guesses, marked so below.
const center = -587.8, floor = porchTop;
const west = -596.9, east = -578.7, front = -171.35, rear = -159, wing = -170.95;
const street = facing(center, 0, front, 0);

const brick = blocks({
  high: 0.0675, long: 0.212, gap: 0.0105, rough: 0.03, vary: 0.15, joint: [0.42, 0.33, 0.25],
  mix: [{ color: [0.25, 0.09, 0.052], share: 5 }, { color: [0.29, 0.113, 0.065], share: 3 }, { color: [0.2, 0.07, 0.043], share: 2 }, { color: [0.335, 0.15, 0.092], share: 1 }],
});
const cream = paintedWood([0.72, 0.7, 0.61]), sashWhite = paintedWood([0.74, 0.745, 0.74]), screen = paintedWood([0.3, 0.31, 0.32]);
const black = paintedWood([0.016, 0.018, 0.024], { worn: 0.7 });
const stone = stucco([0.42, 0.37, 0.29], { coarse: 0.5, worn: 1.2 });
const gold = paintedWood([0.5, 0.36, 0.16], { worn: 0.5 });
const cedar = wallShingles([0.15, 0.085, 0.05], { stain: true });
const shingles = asphaltShingles([0.1, 0.103, 0.112]);
/** The white membrane seen from the air. */
const membrane = stucco([0.55, 0.55, 0.53], { coarse: 0.3 });

// Windows. Sizes include the casing in the photographs, so the holes are that much smaller.
const casing = { finish: sashWhite, wide: 0.085, out: 0.018 } as const;
const sill = { finish: stone, high: 0.12, out: 0.06, horn: 0.12 } as const;
const sash = (w: number, h: number, lights: readonly [number, number]) => punched({ w, h, deep: 0.1, surround: casing, sill, sash: { finish: sashWhite, frame: 0.05, lights, bar: 0.02, hung: true } });
const upper = sash(1.07, 1.58, [4, 4]), wingUpper = sash(1.02, 1.55, [4, 4]);
const french = punched({ w: 1.41, h: 2.72, deep: 0.13, surround: { ...casing, wide: 0.08 }, sill: null, sash: { finish: sashWhite, frame: 0.05, lights: [4, 5], bar: 0.02, transom: 0.185, upper: [5, 1] } });
const casement = punched({ w: 1.45, h: 2.33, deep: 0.13, surround: { ...casing, wide: 0.08 }, sill: { ...sill, high: 0.09, horn: 0.04 }, sash: { finish: sashWhite, frame: 0.05, lights: [4, 4], bar: 0.02, transom: 0.265, upper: [5, 1] } });
const parlour = sash(1.27, 2.2, [4, 6]), screened = sash(1.25, 1.62, [4, 4]), small = sash(0.8, 1.2, [3, 4]);

const bays = [-7.3, -3.71, 0, 3.71, 7.3], doors = [-7.32, -3.71, 3.71, 7.32];
const eastBays = [-571.95, -576.05], westBays = [-599.33, -603.3], annexBays = [-616.3, -619.6, -623.1, -626.7];
const at = (...xs: number[]) => beside(...xs.map((x): Pt => [x, 0])), up = (...zs: number[]) => beside(...zs.map((z): Pt => [0, z]));
const spots = (us: readonly number[]) => at(...us.map((u) => center - u));
const high = 4.18, wingHigh = 4.1, low = 0.06;
/** Two storeys of plain windows on a side nobody has photographed. */
const guess = (...where: Row["at"][]): Row[] => where.flatMap((spot) => [row(1.05, spot, parlour), row(wingHigh, spot, wingUpper)]);

const parapet = (y = 12.1, top = 13) => flat({ y, parapet: top - y - 0.1, cover: membrane, coping: stone, wall: 0.3, copingHigh: 0.1, copingOut: 0.05 });
const main: Mass = {
  name: "house", outline: box(west, east, front, rear),
  roof: gable({ eave: 12.957, pitch: 34.5, along: "e", cover: shingles, over: 0.55, thick: 0.1, edge: cream, gutter: null, caps: null, raised: { up: 0.32, coping: stone, thick: 0.36, high: 0.09, out: 0.05 } }),
  faces: [
    { on: 0, rows: [
      row(high, spots(bays), upper), row(low, spots(doors), french),
      row(0, spots([0]), { ...doorway, surround: null, sill: null, deep: 0.05, fill: { kind: "void" } }),
    ] },
    // Guess: the bays of the front repeated on the back, above the low sunroom.
    { on: 2, rows: [row(high + 0.2, spots([-7.3, -3.71, 3.71, 7.3]), upper)] },
  ],
};
const eastWing: Mass = {
  name: "east wing", outline: box(east - 0.6, -569.95, wing, -150.15), roof: parapet(),
  faces: [
    { on: 0, rows: [row(wingHigh, at(...eastBays), wingUpper), row(0.42, at(...eastBays), parlour)] },
    // Guess: no picture shows these two sides below the cornice.
    { on: 1, rows: guess(even(6)) }, { on: 2, rows: guess(even(3)) },
  ],
};
const westWing: Mass = {
  name: "west wing", outline: box(-605.6, west + 0.6, wing, -156.35), roof: parapet(),
  faces: [
    { on: 0, rows: [row(wingHigh, at(...westBays), wingUpper), row(0.3, at(...westBays), casement)] },
    { on: 3, rows: guess(up(-167)) }, { on: 2, rows: guess(even(2)) },
  ],
};
const lattice = panel({ w: 1.25, h: 0.95, deep: 0.04, surround: casing, fill: { kind: "blind", finish: cream, panel: false } });
const link: Mass = {
  name: "link", outline: [[-615.5, -162.5], [-605.1, -162.5], [-605.1, -156.6], [-607, -156.6], [-607, -151.85], [-615.5, -151.85]], roof: parapet(),
  // The upper porch hides this wall in both photographs. The doors and windows on it are guesses.
  faces: [{ on: 0, rows: [row(0.3, at(-607.4, -610.3, -613.2), casement), row(wingHigh, at(-607.4, -610.3, -613.2), wingUpper)] }, { on: 4, rows: [row([1.6, wingHigh + 0.2], even(4), small)] }],
};
const annex: Mass = {
  name: "west annex", outline: box(-628.1, -615, -169.8, -151.85), roof: parapet(),
  faces: [
    { on: 0, rows: [row(1.03, at(...annexBays), screened), row(0, at(...annexBays), lattice), row(wingHigh, at(...annexBays), wingUpper)] },
    { on: 1, rows: [row(1.03, up(-168.07), screened), row(0, up(-168.07), lattice), row(wingHigh, up(-168.07), wingUpper)] },
    // From the air: four windows on each floor to the west, and pairs of small ones high on the south.
    { on: 3, rows: guess(even(4)) }, { on: 2, rows: [row([1.6, wingHigh + 0.2], beside([-617.2, 0], [-618.4, 0], [-621.9, 0], [-625.4, 0], [-626.6, 0]), small)] },
  ],
};
const sunroom: Mass = {
  name: "sunroom", outline: box(-597, -579, rear - 0.4, -151.95), roof: parapet(9.45, 9.95),
  faces: [{ on: 2, rows: [row(low, even(5), french)] }, { on: 3, rows: [row(low, even(1), french)] }], // guess
};

// Dormers. The four small ones on the front are measured, and the scan shows four alike behind and a wide one on each slope.
const attic = punched({ w: 0.66, h: 1.03, deep: 0.07, surround: { ...casing, wide: 0.075 }, sill: { ...sill, finish: cream, high: 0.06, out: 0.03, horn: 0.02 }, sash: { finish: sashWhite, frame: 0.045, lights: [3, 4], bar: 0.018, hung: true } });
const small4 = (z: number, way: "n" | "s", xs: readonly number[]) => xs.map((x) => dormer({
  at: [x, z], faces: way, wide: 1.37, deep: 3.2, foot: 12.7, sill: 13.25, eave: 14.7, walls: cream, side: cedar, put: attic,
  roof: hip({ eave: 14.72, pitch: 25, over: 0.22, thick: 0.09, cover: shingles, edge: cream, gutter: null, caps: null }),
}));
const wide = (z: number, way: "n" | "s", w: number, eave: number, foot: number, sillAt: number, put = attic) => dormer({
  at: [center, z], faces: way, wide: w, deep: 3.4, foot, sill: sillAt, eave, walls: cream, side: cedar, put,
  roof: gable({ eave, pitch: 27, along: way, over: 0.2, overRake: 0.2, thick: 0.09, cover: shingles, edge: cream, gutter: null, caps: null }),
});
const tops = [
  ...small4(-171.1, "n", [-7.17, -3.72, 3.72, 7.17].map((u) => center - u)), wide(-171.1, "n", 3.2, 14.32, 12.7, 13.2, { ...attic, w: 1.9, cols: 3, stone: 0.08, stoneFinish: sashWhite, h: 0.95 }),
  ...small4(-159.25, "s", [-580.55, -584.05, -591.5, -594.9]), wide(-158.4, "s", 3.4, 13.25, 12.5, 12.55, { ...attic, h: 0.55 }),
];
const stacks = [
  chimney({ at: [-578.55, -164.05], size: [1.3, 1.5], foot: 12, top: 18.4, style: "plain", walls: brick }),
  chimney({ at: [-596.75, -165.15], size: [1.15, 2.5], foot: 12, top: 18, style: "plain", walls: brick }),
  chimney({ at: [-622.55, -163.47], size: [1.1, 1.45], foot: 12, top: 13.85, style: "plain", walls: brick }),
];

/** Bed mould, dentil band and gutter. `y` is the foot of the band. */
const cornice = (y: number): Profile => [
  [0, y - 0.03], [0.03, y], [0.03, y + 0.05], [0.045, y + 0.055], [0.045, y + 0.21], [0.1, y + 0.23], [0.1, y + 0.245], [0.44, y + 0.245], [0.44, y + 0.22], [0.46, y + 0.22],
  [0.46, y + 0.32], [0.48, y + 0.34], [0.53, y + 0.4], [0.6, y + 0.44], [0.6, y + 0.5], [0.55, y + 0.5], [0.5, y + 0.36], [0, y + 0.46],
];
const farCornice = (y: number): Profile => [[0, y], [0.05, y + 0.24], [0.46, y + 0.24], [0.6, y + 0.48], [0, y + 0.48]];
const runs: readonly (readonly [y: number, path: readonly Pt[], teeth: boolean])[] = [
  [12.18, [[center + 9.04, front], [center - 9.04, front]], true],
  [12.18, [[west + 0.06, rear], [east - 0.06, rear]], false],
  [11.96, [[-579.2, -150.15], [-569.95, -150.15], [-569.95, wing], [east, wing]], false],
  [11.96, [[west, wing], [-605.6, wing], [-605.6, -162.5], [-615, -162.5], [-615, -169.8], [-628.1, -169.8], [-628.1, -151.85], [-607, -151.85], [-607, -156.35], [-596.9, -156.35]], false],
];
/** Dentils only where they can be seen from the street. */
const toothed: readonly (readonly Pt[])[] = [[[-569.95, wing + 6], [-569.95, wing], [east, wing]], [[west, wing], [-605.6, wing], [-605.6, wing + 3]], [[-615, -166], [-615, -169.8], [-628.1, -169.8]]];
const eaves: Part = ({ sink }) => {
  for (const [y, path, teeth] of runs) {
    moulding(sink, cream, path, sink.far ? farCornice(y) : cornice(y));
    // The center of this row is inside the portico roof.
    if (teeth) for (const [a, b] of [[9.04, 2.72], [-2.72, -9.04]])
      dentils(sink, cream, [[center + a, front], [center + b, front]], [y + 0.065, y + 0.19], [0.045, 0.095]);
  }
  for (const path of toothed) dentils(sink, cream, path, [12.025, 12.15], [0.045, 0.095], 0.13);
};

/** Brick inside of the raised gable ends, and the level piers where they meet the eaves. */
const gables: Part = ({ sink }) => {
  const slope = Math.tan((34.5 * Math.PI) / 180), middle = (front + rear) / 2, roof = (z: number) => 12.957 + ((rear - front) / 2 - Math.abs(z - middle)) * slope;
  for (const s of [-1, 1]) {
    const x = s < 0 ? west : east, inner = x - s * 0.375;
    for (const [a, b] of [[front, middle], [middle, rear]]) sink.face(brick, [[a, 0], [b, 0], [b, 0.32], [a, 0.32]].map(([z, up]) => [inner, roof(z) + up - (up ? 0 : 0.1), z] as const), [-s, 0, 0]);
    for (const [z, way] of [[front, 0], [rear, 180]] as const) {
      const f = facing(x - s * 0.21, 0, z, way);
      block(sink, brick, f, [-0.23, 0.23], [12.5, 13.95], [-0.95, 0.012], { back: true, bottom: false, top: false });
      block(sink, stone, f, [-0.29, 0.29], [13.95, 14.05], [-1.01, 0.07], { back: true });
    }
  }
};

const arches: Part = ({ sink }) => {
  const over = (u: number, w: number, y: number, z = front) => jackArch(sink, facing(center - u, y, z, 0), w / 2 + 0.085);
  for (const u of bays) over(u, 1.07, floor + high + 1.58 + 0.085);
  for (const u of doors) over(u, 1.41, floor + low + 2.72 + 0.08);
  if (sink.far) return hangAll(sink);
  for (const [xs, z, y, w] of [[eastBays, wing, 0.42 + 2.2, 1.27], [westBays, wing, 0.3 + 2.33, 1.45], [annexBays, -169.8, 1.03 + 1.62, 1.25]] as const)
    for (const x of xs) { over(center - x, w, floor + y + 0.085, z); over(center - x, 1.02, floor + wingHigh + 1.55 + 0.085, z); }
  for (const [y, w] of [[1.03 + 1.62, 1.25], [wingHigh + 1.55, 1.02]]) jackArch(sink, facing(-615, floor + y + 0.085, -168.07, 90), w / 2 + 0.085);
  hangAll(sink);
};
/** Shutters. A little bell is cut in the plain panel at the top, and the brick shows through. */
function hangAll(sink: Sink) {
  const bell: Pt[] = [[-0.052, -0.042], [0.052, -0.042], [0.036, -0.018], [0.03, 0.024], [0.012, 0.05], [-0.012, 0.05], [-0.03, 0.024], [-0.036, -0.018]];
  const hang = (x: number, y: number, z: number, half: number, wide: number, tall: number) => {
    for (const s of [-1, 1]) shutter(sink, black, facing(x, y, z, 0).shift(s * (half + 0.015 + wide / 2)), wide, tall, { panel: 0.42, cutOut: bell, behind: brick });
  };
  for (const u of bays) hang(center - u, floor + high - 0.02, front, 0.62, 0.6, 1.67);
  for (const [xs, z] of [[eastBays, wing], [westBays, wing], [annexBays, -169.8]] as const) for (const x of xs) hang(x, floor + wingHigh - 0.02, z, 0.595, 0.58, 1.64);
}

/** The French windows have heavy leaves behind their bars, with a dark insect screen on each. */
const leaves: Part = ({ sink }) => {
  if (sink.far) return;
  sink.quiet = true;
  const leaf = (x: number, z: number, y: number, w: number, top: number) => {
    const f = facing(x, y, z, 0), h = w / 2, back = -0.085, face = -0.055, thin = { bottom: false, top: false };
    for (const [a, b] of [[-0.085, 0.085], [-h, -h + 0.09], [h - 0.09, h]]) block(sink, sashWhite, f, [a, b], [0, top], [back, face], thin);
    for (const [a, b] of [[0, 0.09], [top - 0.06, top + 0.06]]) block(sink, sashWhite, f, [-h, h], [a, b], [back, face + 0.004], { left: false, right: false });
    for (const s of [-1, 1]) {
      const [a, b] = s < 0 ? [-h + 0.09, -0.085] : [0.085, h - 0.09];
      block(sink, screen, f, [a, b], [0.09, 0.2], [back, face - 0.012], { left: false, right: false, bottom: false });
      block(sink, screen, f, s < 0 ? [b - 0.035, b] : [a, a + 0.035], [0.2, top - 0.06], [back, face - 0.012], thin);
    }
    block(sink, "black", f, [-0.02, 0.02], [top * 0.45, top * 0.45 + 0.07], [face, face + 0.03]);
  };
  for (const u of doors) leaf(center - u, front, floor + low, 1.41, 2.21);
  for (const x of westBays) leaf(x, wing, floor + 0.3, 1.45, 1.71);
  sink.quiet = false;
};

/** Leader heads, downspouts and small floodlights at both ends of the front, and one spout on the annex. */
const spouts: Part = ({ sink }) => {
  if (sink.far) return;
  for (const s of [-1, 1]) {
    const f = street.shift(8.78 * s, 0, 0);
    block(sink, cream, f, [-0.065, 0.065], [5.95, 11.66], [0.03, 0.13], { back: true });
    for (const [y0, y1, w] of [[11.63, 11.7, 0.11], [11.7, 11.98, 0.16], [11.98, 12.04, 0.21], [12.04, 12.12, 0.25]]) block(sink, cream, f, [-w, w], [y0, y1], [0, 0.1 + w * 0.6]);
    // The S-bend from the gutter.
    for (const [a, b] of [[[0.2, 12.1], [0.36, 12.26]], [[0.36, 12.26], [0.46, 12.44]]]) sink.face(cream, [f.at(-0.05, a[1], a[0] + 0.05), f.at(0.05, a[1], a[0] + 0.05), f.at(0.05, b[1], b[0] + 0.05), f.at(-0.05, b[1], b[0] + 0.05)], [0, -0.5, f.nz]);
    block(sink, "black", f, [-0.075, 0.075], [5.76, 5.95], [0.02, 0.14], { back: true });
    for (const y of [7.4, 9.2, 10.9]) block(sink, cream, f, [-0.09, 0.09], [y, y + 0.04], [0, 0.135]);
    const lamp = street.shift(8.25 * s, 11.93, 0);
    block(sink, "black", lamp, [-0.09, 0.09], [0, 0.13], [0.06, 0.24], { back: true });
  }
  block(sink, cream, facing(-606.1, 0, -162.5, 0), [-0.06, 0.06], [5.2, 11.95], [0.02, 0.12]);
  // Letter box and wall lamp to the right of the door.
  block(sink, "black", street, [2.33, 2.8], [6.5, 6.72], [0, 0.17]);
  sink.face("black", [street.at(2.31, 6.72, 0.19), street.at(2.82, 6.72, 0.19), street.at(2.82, 6.82, 0), street.at(2.31, 6.82, 0)], [0, 1, -1]);
  block(sink, "black", street, [2.12, 2.24], [7.08, 7.26], [0, 0.13]);
};

/** The open upper porch of the link: a deck on pairs of square posts, and crossed white lattice under the annex windows. */
const porch: Part = ({ sink, ground, wall }) => {
  const f = facing(-610.3, 0, -162.5, 0), half = 4.7, out = 3.2, deck = 9.35;
  block(sink, cream, f, [-half, half], [deck - 0.32, deck], [0, out]);
  crossRail(sink, sashWhite, f.shift(0, 0, out - 0.1), -half, half, [deck, 10.15], [[-3.2, -2.4], [2.4, 3.2]]);
  const foot = ground(-610, -165.6) - 0.3;
  for (const u of [-4.4, -4.0, -1.6, -1.2, 1.2, 1.6, 4.0, 4.4]) {
    block(sink, cream, f.shift(u, 0, out - 0.16), [-0.09, 0.09], [foot, deck - 0.32], [-0.09, 0.09], { back: true, top: false, bottom: false });
    if (!sink.far) block(sink, cream, f.shift(u, 0, out - 0.16), [-0.13, 0.13], [deck - 0.45, deck - 0.32], [-0.13, 0.13], { back: true });
  }
  for (const u of [-4.2, -1.4, 1.4, 4.2]) { const [x, , z] = f.at(u, 0, out - 0.16); wall(box(x - 0.29, x + 0.29, z - 0.09, z + 0.09)); }
  if (sink.far) return;
  sink.quiet = true;
  const cross = (g: typeof f) => {
    for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) {
      const clip = (u: number, v: number) => [Math.max(-0.62, Math.min(0.62, u)), v] as const, u = i * 0.2, [a, b] = [clip(u - 0.45 * s, 0.02), clip(u + 0.45 * s, 0.92)];
      if (Math.abs(a[0] - b[0]) < 0.2) continue;
      const va = 0.02 + ((a[0] - (u - 0.45 * s)) / (0.9 * s)) * 0.9, vb = 0.02 + ((b[0] - (u - 0.45 * s)) / (0.9 * s)) * 0.9;
      sink.face(sashWhite, [g.at(a[0], va - 0.02, 0.01), g.at(b[0], vb - 0.02, 0.01), g.at(b[0], vb + 0.02, 0.01), g.at(a[0], va + 0.02, 0.01)], g.out);
    }
  };
  for (const x of annexBays) cross(facing(x, floor, -169.8, 0));
  cross(facing(-615, floor, -168.07, 90));
  sink.quiet = false;
};

/** Steel flue on the east chimney, and the iron stair between the two flat roofs at the back. */
const roofIron: Part = ({ sink }) => {
  turnedShaft(sink, "steel", [-578.35, 18.35, -164.05], [[0, 0.29], [0.6, 0.29], [0.6, 0.35], [1.2, 0.35]], sink.far ? 6 : 16, true);
  if (sink.far) return;
  const f = facing(-595.8, 0, -158, 90), steps = 11, high = 12.1, drop = 2.6 / steps;
  for (let i = 0; i < steps; i++) block(sink, "black", f, [-0.4, 0.4], [high - drop * i - 0.04, high - drop * i], [0.25 * i, 0.25 * i + 0.27], { back: true });
  for (const s of [-1, 1]) for (const d of [0, 0.5, 0.95]) sink.face("black", [f.at(0.4 * s, high + d - 0.1, 0), f.at(0.4 * s, high - 2.6 + d - 0.1, 2.75), f.at(0.4 * s, high - 2.6 + d - (d ? 0.06 : -0.08), 2.75), f.at(0.4 * s, high + d - (d ? 0.06 : -0.08), 0)], [0, 0, s]);
};

const solid = [main, eastWing, westWing, link, annex, sunroom];

// Clipped hedges behind the planter walls, on the curve the scan shows, and loose hydrangeas along the terrace.
const curve: readonly Pt[] = [[4.75, -186.35], [4.55, -185.7], [4.05, -185.05], [3.3, -184.45], [2.45, -184.05]];
const bushes: readonly Pt[] = [[-9.7, 0.62], [-7.7, 0.82], [-6, 0.6], [-4.1, 0.76], [4.2, 0.8], [5.9, 0.58], [7.3, 0.72]];

const bushAt = (u: number, i: number): Pt => [center - u, -175.35 - 0.12 * (i % 2)];
/** Cream heads on the hydrangeas. */
const blooms: Part = ({ sink, ground }) => {
  if (sink.far) return;
  sink.quiet = true;
  bushes.forEach(([u, h], i) => {
    const [x, z] = bushAt(u, i), foot = ground(x, z);
    for (let k = 0; k < 9; k++) {
      const a = k * 2.4 + i, r = 0.12 + 0.05 * (k % 6), side = k % 3 === 0;
      tuft(sink, (du, dv, dw) => [x + Math.sin(a) * r * 1.6 + du, foot + (side ? h * 0.72 : h * 0.98 - r * 0.25) + dv, z - (side ? 0.36 : Math.cos(a) * r) + dw], i * 13 + k, 6, [0.06, 0.04, 0.06], 0.045, [1.27, 1.22, 1.05], true);
    }
  });
  sink.quiet = false;
};

export const kappaKappaGamma = hallSite({
  name: "Kappa Kappa Gamma", floor, walls: brick, masses: [...solid, ...tops, ...stacks],
  parts: [
    eaves, gables, arches, leaves, spouts, porch, roofIron, blooms, kappaDoor(street, cream, sashWhite, stone), kappaPortico(street, cream, stone, gold), kappaGrounds(street, stone),
    frontWalk(houseWalks.find(({ house }) => house === "Kappa Kappa Gamma")!),
  ],
}, {
  footprints: [215712293], ownWalls: true,
  rings: solid.map(({ outline }) => outline.map(([x, z]) => ({ x, z }))),
  covers: [[center - 2.78, center + 2.78, front - 3.05, front, 11.62], [-615, -605.6, -165.7, -162.5, 9.03]],
  props: (ground) => {
    // Turn the distant blocks along the planter instead of leaving square steps in the curve.
    const beds = [-1, 1].flatMap(s => curve.map(([u, z], i) => {
      const [a, b] = curve[Math.max(0, i - 1)], [c, d] = curve[Math.min(curve.length - 1, i + 1)];
      const yaw = Math.atan2(b - d, (c - a) * s);
      const x = center - 0.1 + u * s;
      return { west: x - 0.52, east: x + 0.52, north: z - 0.42, south: z + 0.42, top: 5.02, foot: ground(x, z) - 0.05, yaw };
    }));
    // Three overlapping crowns per hydrangea become a single silhouette at a distance.
    const close: Parameters<typeof houseHedges>[0][number][] = [...beds];
    bushes.forEach(([u, h], i) => {
      const [x, z] = bushAt(u, i), y = ground(x, z);
      for (const [d, r, tall] of [[0, 0.4, h], [0.36, 0.27, h * 0.76], [-0.34, 0.29, h * 0.84]])
        close.push({ west: x + d - r, east: x + d + r, north: z - r * 0.9, south: z + r * 0.8, top: y + tall, foot: y + 0.1 });
    });
    const crowns = bushes.map(([u, h], i) => {
      const [x, z] = bushAt(u, i), y = ground(x, z);
      return { west: x - 0.63, east: x + 0.63, north: z - 0.36, south: z + 0.32, top: y + h, foot: y, rounded: true };
    });
    return { group: houseHedges(close, [...beds, ...crowns], 28) };
  },
});
