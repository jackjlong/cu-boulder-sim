import {
  beside, box, facing, flat, hallSite, hip, row, scanned, type Band, type Edges, type Mass, type Opening, type Pt, type ScanPlane,
} from "../kit/index.ts";
import { chapterLetters, fittings, grounds, plotGrade, working, yardClear, yardTrees } from "./parts/phiKappaPsiDetails.ts";
import { brown, green, red, shade, shingles, tan, trim } from "./parts/phiKappaPsiFinishes.ts";
import { porch } from "./parts/phiKappaPsiPorch.ts";

// 1131 University Avenue: two brick wings under hipped roofs with a stucco bay between them, and a curved porch. The laser
// gives the roofs, the walls and the porch floor. The front windows come from three photographs matched to it. No photograph
// shows the other sides. Dents in the laser's east wall place its windows, and the rest repeats their rhythm as a guess.
const floor = 4.87, middle = -607.03;
const west = -616.85, east = -597.25, south = -224.95, north = -237, stucco = -224.75, sides = [-609.21, -604.82] as const;

const sash = (w: number, h: number): Opening => ({
  w, h, deep: 0.09, surround: null, sill: { finish: red, high: 0.07, out: 0.035, horn: 0.03 },
  fill: { kind: "sash", finish: trim, frame: 0.085, lights: [1, 1], hung: true },
});
const upper = sash(0.86, 1.4), lower = sash(0.9, 1.5), cellar = sash(0.8, 0.62);
const UP = 3.33, DOWN = 0.59, CELLAR = -2.2;
const front = (...xs: number[]) => beside(...xs.map((x): Pt => [x, south]));
const across = (x: number, ...zs: number[]) => beside(...zs.map((z): Pt => [x, z]));

const edges: Edges = { cover: shingles, edge: green, soffit: shade, thick: 0.15, gutter: null, caps: null };
const deg = (slope: number) => (Math.atan(slope) * 180) / Math.PI;
/** The dark board under the eaves, down to the window heads. */
const frieze = (high: number): Band => ({ y: 4.82, high, out: 0.03, finish: shade });
/**
 * Hipped roofs whose last metre and a half is flatter. The kit joins planes by the lowest, so the flat part belongs to the
 * walls below and the steep hip stands on it.
 */
const wing = (name: string, [x0, x1]: Pt, eaves: ScanPlane[], hips: ScanPlane[], faces: Mass["faces"], over: Edges["sideEaves"], board: number): Mass[] => [
  { name, outline: box(x0, x1, north, south), bands: [frieze(board)], faces, roof: scanned(eaves, { ...edges, flatAt: 10.9, flatCover: shingles, over: 0, sideEaves: over }) },
  { name: name + " hip", outline: box(x0, x1, north, south), foot: 10.3, walls: shingles, roof: scanned(hips, { ...edges, edge: shingles, over: 0, thick: 0.02 }) },
];
const windows = (x: number) => [
  row(DOWN, across(x, -234.9, -230.6, -226.85), lower), row(UP, across(x, -234.9, -230.6, -226.85), upper),
];
const wings = [
  ...wing("west wing", [west, sides[0]], [[west, 10.43, -231, deg(0.43), 270], [-613, 10.56, south, deg(0.43), 180]],
    [[-612.22, 13.1, -231, deg(0.611), 270], [-612.22, 13.1, -231, deg(0.667), 90], [-612.22, 13.1, -229.25, deg(0.62), 180], [-612.22, 13.1, -232.8, deg(0.6), 0]],
    [{ on: "s", rows: [row(UP, front(-613.48, -611.11), upper), row(DOWN, front(-614.79, -612.39), lower)] }, { on: "w", rows: windows(west) }],
    [["w", 0.85], ["s", 1.15]], 0.68),
  ...wing("east wing", [sides[1], east], [[east, 10.6, -231, deg(0.43), 90], [-601, 10.63, south, deg(0.43), 180], [-601, 10.62, north, deg(0.44), 0]],
    [[-601.47, 13.31, -231, deg(0.654), 90], [-601.47, 13.31, -231, deg(0.634), 270], [-601.47, 13.31, -229.2, deg(0.645), 180], [-601.47, 13.31, -232.6, deg(0.605), 0]],
    [{ on: "s", rows: [row(UP, front(-602.85, -600.35), upper), row(DOWN, front(-601.53, -599.17), lower)] },
      { on: "e", rows: [...windows(east), row(CELLAR, across(east, -235.3, -232.4, -226.3), cellar)] }],
    [["e", 1.1], ["s", 1.15], ["n", 1.2]], 0.86),
];
const bay: Mass = {
  name: "bay", outline: box(...sides, -229.1, stucco), walls: tan,
  roof: hip({ ...edges, eave: 11.3, pitch: deg(0.62), over: 0.32, sideEaves: [["s", 0.5]] }),
  faces: [{ on: "s", rows: [
    row(0, beside([middle - 0.15, stucco]), { w: 1.62, h: 2.33, surround: null, fill: { kind: "void" } }),
    { ...row(1.32, beside([middle - 1.8, stucco], [middle + 1.8, stucco]), {
      w: 0.3, h: 0.94, deep: 0.08, surround: null, fill: { kind: "sash", finish: brown, frame: 0.035, lights: [1, 1] } }), far: false },
    row(3.61, beside([middle, stucco]), {
      w: 1.78, h: 1.44, head: "segment", rise: 0.23, deep: 0.12, surround: null, sill: { finish: tan, high: 0.06, out: 0.03, horn: 0 },
      fill: { kind: "sash", finish: trim, frame: 0.075, bar: 0.06, lights: [2, 1], transom: 0.38, upper: [1, 1] },
    }),
  ] }],
};
/** Joins the wings behind the bay. Its back wall fills the corner between the east wing and the rear block. */
const between: Mass = {
  name: "middle", outline: box(-610.2, -603.9, north, -226.3),
  roof: scanned([[middle, 11.2, -232, 0, 0], [middle, 10.66, north, 21, 0]], { ...edges, edge: shingles, over: 0, thick: 0.05, flatCover: "gravel" }),
};
const rows = (at: ReturnType<typeof beside>) => [row(DOWN, at, lower), row(UP, at, upper)];
const rear: Mass = {
  name: "rear block", outline: box(-616.6, -605.3, -248.72, north + 0.5), roof: flat({ y: 10.6, coping: green }),
  bands: [{ y: 5.46, high: 0.27, out: 0.35, finish: green }],
  faces: [
    { on: "n", rows: [...rows(beside(...[-615, -612.3, -609.6, -606.9].map((x): Pt => [x, -248.72]))), row(-2.1, beside(...[-615, -612.3, -609.6, -606.9].map((x): Pt => [x, -248.72])), lower)] },
    { on: "w", rows: rows(across(-616.6, -246.6, -243.2, -239.8)) },
    { on: "e", rows: [
      row(DOWN, across(-605.3, -247, -242.6), lower), row(UP, across(-605.3, -247, -243.4, -239.8), upper),
      row(0, across(-605.3, -239.6), { w: 0.95, h: 2.1, deep: 0.1, surround: null, fill: { kind: "doors", style: "flush", leaves: 1, finish: trim } }),
    ] },
  ],
};
const terrace: Mass = {
  name: "terrace", outline: box(-605.3, -596.9, -244.4, north), roof: flat({ y: 4.8, parapet: 1.1, wall: 0.25, coping: "concrete", copingHigh: 0.08, copingOut: 0.03 }),
};
const masses = [...wings, bay, between, rear, terrace];

export const phiKappaPsi = hallSite({
  name: "Phi Kappa Psi", floor, walls: red, masses,
  parts: [
    porch(middle, stucco, floor), fittings(middle, south, floor), ...working, ...grounds,
    // All three photographs show the letters at this address, and the fall 2025 council list has the chapter here.
    chapterLetters(facing(-608.19, 9.99, stucco, 180), 0.76),
  ],
}, {
  footprints: [-2000947830], ownWalls: true, grade: plotGrade, trees: yardTrees, clear: yardClear,
  rings: [box(west, east, north, south), box(...sides, -226, stucco), box(-616.6, -605.3, -248.72, north), terrace.outline].map((ring) => ring.map(([x, z]) => ({ x, z }))),
});
