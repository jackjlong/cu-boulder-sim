import { block, facing, plant, railing, steps, wall, type Finish, type Frame, type Part, type Pt, type Sink } from "../../kit/index.ts";
import { houseWalks } from "../../houseWalks.ts";
import type { Elevation, Specimen } from "../../site.ts";
import { frontWalk } from "./frontWalk.ts";
import { green, paling, red, rust, white, yardBlocks } from "./phiKappaPsiFinishes.ts";
import { handrail } from "./phiKappaPsiPorch.ts";

// Wall letters, small fittings, the roof plant and the front yard of the Phi Kappa Psi house.

/** A flat piece with thickness. The outline is convex and runs counter-clockwise seen from the front. */
function plate(sink: Sink, f: Frame, finish: Finish, outline: readonly Pt[], w: number) {
  sink.face(finish, outline.map(([u, v]) => f.at(u, v, w)));
  outline.forEach(([u, v], i) => {
    const [p, q] = outline[(i + 1) % outline.length];
    sink.face(finish, [f.at(u, v, 0.01), f.at(p, q, 0.01), f.at(p, q, w), f.at(u, v, w)]);
  });
}
// Phi, kappa and psi on a height of 1, traced by eye from the three front views.
const bar = (a: number, b: number, v: number, high = 0.075): Pt[] => [[a, v], [b, v], [b, v + high], [a, v + high]];
const stem = (a: number, b: number): Pt[] => [[a, 0.03], [b, 0.03], [b, 0.97], [a, 0.97]];
/** A curved stroke between two half ellipses, from angle `from` to `to` in degrees. */
const curve = (cu: number, cv: number, outer: Pt, inner: Pt, from: number, to: number, n: number): Pt[][] =>
  Array.from({ length: n }, (_, i) => {
    const p = ([a, b]: Pt, k: number): Pt => { const t = ((from + ((to - from) * k) / n) * Math.PI) / 180; return [cu + a * Math.cos(t), cv + b * Math.sin(t)]; };
    return [p(outer, i), p(outer, i + 1), p(inner, i + 1), p(inner, i)];
  });
const letters: readonly (readonly [at: number, strokes: Pt[][]])[] = [
  [0, [stem(0.405, 0.585), bar(0.28, 0.71, 0), bar(0.28, 0.71, 0.925), ...curve(0.495, 0.5, [0.495, 0.33], [0.32, 0.22], 0, 360, 18)]],
  [1.2, [stem(0.155, 0.335), bar(0.02, 0.45, 0), bar(0.02, 0.45, 0.925), bar(0.56, 0.93, 0.925), bar(0.54, 0.98, 0), [[0.32, 0.47], [0.39, 0.38], [0.84, 0.95], [0.69, 0.95]], [[0.68, 0.05], [0.89, 0.05], [0.56, 0.62], [0.42, 0.49]]]],
  [2.22, [stem(0.485, 0.665), bar(0.36, 0.79, 0), bar(0.36, 0.79, 0.925), ...curve(0.575, 0.7, [0.45, 0.5], [0.26, 0.39], 180, 360, 12), bar(0, 0.34, 0.88), bar(0.81, 1.15, 0.88), bar(0.135, 0.285, 0.7, 0.19), bar(0.865, 1.015, 0.7, 0.19)]],
];
export const chapterLetters = (f: Frame, high: number): Part => ({ sink }) => {
  for (const [at, strokes] of letters) strokes.forEach((outline, i) => {
    if (sink.far && outline.length === 4 && i > 9) return;
    plate(sink, f, rust, outline.map(([u, v]): Pt => [(at + u) * high, v * high]), 0.055 + i * 0.0007);
  });
};

/** Things fixed to the walls. `x` is the middle of the front, `z` the brick and `floor` the main floor. */
export const fittings = (x: number, z: number, floor: number): Part => ({ sink, ground }) => {
  if (sink.far) return;
  const f = facing(x, floor, z, 180);
  // Downpipes in the colour of the brick: two from the porch roof and one from the east eave.
  for (const [u, top] of [[-4.27, 2.75], [4.13, 2.75], [9.62, 4.95]]) {
    const foot = ground(x + u, z + 0.3) - floor;
    block(sink, red, f, [u - 0.045, u + 0.045], [foot, top], [0.02, 0.1], { back: true, top: false, bottom: false });
    block(sink, red, f, [u - 0.045, u + 0.045], [foot + 0.03, foot + 0.11], [0.1, 0.4], { back: true });
  }
  // Flood lights at the upper corners of the bay, and the vents near the ground.
  for (const [u, v] of [[-2.1, 5.2], [2.13, 5.6]]) {
    block(sink, white, f, [u - 0.06, u + 0.06], [v, v + 0.1], [0.45, 0.58], { back: true });
    block(sink, white, f, [u - 0.02, u + 0.02], [v + 0.05, v + 0.08], [0.2, 0.45]);
  }
  sink.quiet = true;
  for (const u of [-8.8, 8.5]) block(sink, "dark", f, [u - 0.13, u + 0.13], [-0.45, -0.28], [0, 0.03]);
  sink.quiet = false;
};

/** Equipment on the flat roofs, a small roof over the terrace doors, and a sloping hood along the east wall. The laser has all of them. */
export const working: Part[] = [
  ...([[-607.5, -234.4, 11, 3, 0.9, 1.5], [-612.7, -247.1, 10.6, 4.6, 1.4, 1.9], [-609.6, -245.4, 10.6, 3, 1.1, 1.8], [-609.1, -241.9, 10.6, 1.9, 1.1, 2.4], [-612.1, -239.2, 10.6, 1.9, 1.05, 3.4]] as const)
    .map(([x, z, y, wide, high, deep]) => plant({ at: [x, z], y, size: [wide, high, deep], kind: "unit" })),
  ({ sink }) => {
    const f = facing(-605.3, 0, -240.5, 90);
    block(sink, green, f, [-2.4, 2.4], [8.08, 8.26], [0, 0.35]);
    const g = facing(-597.25, 0, -234.1, 90), [a, b] = [-3.05, 3.05];
    block(sink, green, g, [a, b], [4.58, 4.68], [0, 0.4]);
    sink.face(green, [g.at(a, 4.68, 0.42), g.at(b, 4.68, 0.42), g.at(b, 5.08, 0), g.at(a, 5.08, 0)]);
    for (const s of [a, b]) sink.face(green, [g.at(s, 4.68, 0), g.at(s, 4.68, 0.4), g.at(s, 5.08, 0)], [0, 0, s > 0 ? -1 : 1]);
  },
  // The stair along the north side of the terrace.
  steps({ at: [-597.4, -245.05], faces: 270, wide: 1.15, top: 4.65, landing: 1.3, bottom: 2.4, tread: 0.28, cheeks: null, rails: "sides" }),
  ({ sink }) => block(sink, "concrete", facing(-597.4, 0, -245.05, 90), [-0.575, 0.575], [1.6, 4.65], [-0.05, 0]),
  railing({ path: [[-597.45, 4.65, -245.58], [-597.45, 4.65, -244.5]] }),
];

/** The sidewalk lies lower and the yard more level than the shared ground, and the drive along the east wall is cut down to the basement. */
export const plotGrade = (base: Elevation): Elevation => (x, z) => {
  const y = base(x, z);
  if (x < -618 || x > -593) return y;
  if (z > -217 && z < -215) return y - 0.14;
  if (z > -222.5 && z < -219) return y + 0.07;
  return x > -601 && z > -232.5 && z < -225 ? Math.min(y, 2.15) : y;
};

const walk = houseWalks.filter(({ house }) => house === "Phi Kappa Psi");
const FRONT = -217.55, GATE = [-608.02, -606.72] as const;
/** The wall along the sidewalk, the steps through it, and the board fence beside the house. */
export const grounds: Part[] = [
  // Where the two meet, the second lies a little lower.
  ...walk.map((path, i) => frontWalk(path, { rise: 0.03 - i * 0.006 })),
  ...([[-620.2, GATE[0]], [GATE[1], -594.3]] as const).map(([a, b]) => wall({ from: [a, FRONT - 0.14], to: [b, FRONT - 0.14], thick: 0.28, top: 3.86, finish: yardBlocks, cap: "concrete" })),
  // Its ends turn in beside the steps.
  ...[GATE[0] - 0.14, GATE[1] + 0.14].map((x) => wall({ from: [x, FRONT - 0.28], to: [x, FRONT - 1.5], thick: 0.28, top: 3.86, finish: yardBlocks, cap: "concrete" })),
  steps({ at: [(GATE[0] + GATE[1]) / 2, -220.1], faces: 180, wide: GATE[1] - GATE[0], top: 3.82, bottom: 3.09, landing: 1.35, tread: 0.32, riser: 0.15, cheeks: null, rails: null }),
  ({ sink }) => handrail(sink, facing(GATE[0] + 0.1, 0, -220.1, 180), 0, [1.25, 3.82], [2.62, 3.12]),
  wall({ from: [-616.9, -225.6], to: [-620.4, -225.6], thick: 0.05, top: 5.35, finish: paling, cap: null }),
  ({ sink }) => {
    if (sink.far) return;
    sink.quiet = true;
    const f = facing(-618.65, 0, -225.575, 180);
    for (let u = -1.6; u < 1.7; u += 0.145) block(sink, "dark", f, [u, u + 0.009], [3.2, 5.34], [0, 0.003], { left: false, right: false, top: false, bottom: false });
    sink.quiet = false;
  },
];

/** Young conifers of the 2021 view, and the two street maples with their trunks where the 2020 view has them. */
export const yardTrees: Specimen[] = [
  ...([[-611, -218.7, 1], [-611.8, -218.5, 0.7], [-613.4, -218.9, 1.1], [-604.2, -218.4, 0.9], [-603.2, -219.4, 1], [-602.6, -221.5, 1.1]] as const)
    .map(([x, z, height]): Specimen => ({ x, z, height, crown: height * 0.32, form: "conifer", species: "spruce" })),
  { x: -609.4, z: -213.2, height: 10.7, crown: 2.8, species: "maple" }, { x: -597.4, z: -213.1, height: 11.4, crown: 3.3, species: "maple" },
];
/** The shared map has the same two maples less than two metres to the east. */
export const yardClear = [{ x: -607.8, z: -213.8, r: 0.6 }, { x: -595.8, z: -211.9, r: 0.6 }] as const;
