import { lodgeDoor } from "../chiPsiWalk.ts";
import {
  beside, block, box, chimney, even, facing, flat, Frame, hallSite, hip, middle, panel, row,
  type Band, type Mass, type Opening, type Part, type Pt, type Row,
} from "../kit/index.ts";
import { lodgeBeds, lowHedges, planting } from "./parts/chiPsiBeds.ts";
import { ARCH, blindArch, brickPanel, mortar, PANEL, quoin, red, redUpright, soiled, streaks, tan, tanUpright } from "./parts/chiPsiBrick.ts";
import { lodgeEntry } from "./parts/chiPsiEntry.ts";
import { portico } from "./parts/chiPsiPortico.ts";
import { lodgeApproach } from "./parts/chiPsiSteps.ts";
import { dentils, downpipe, headBoard, lowerCornice, sweep, upperCornice, windowUnit, type Outline } from "./parts/chiPsiTrim.ts";

// 1080 14th Street. The May 2020 scan puts the wall behind the City 93106 cornice outline.
// Use the masonry and bay corners for collision, leaving the full depth of the porch open.
const { x: west, z: center } = lodgeDoor, east = -314.1, north = 190.1, south = 214.4;
const floor = 15.23, front = facing(west, floor, center, 270);
const white = "whitePaint";
// Pale brick reaches the lawn, with a course on end at the floor line. The lowest courses are darker with splashed soil.
const bases = [{ to: -0.95, finish: soiled }, { to: -0.2, finish: tan }, { to: 0.02, finish: tanUpright }];
// Bricks stand on end at the third-floor sills and under the upper cornice.
const bands: Band[] = [
  { y: 7.413, high: 0.197, out: 0.022, finish: redUpright }, { y: 8.989, high: 0.191, out: 0.004, finish: redUpright },
  { y: 10.2, high: 0.16, out: 0.055, finish: white },
];

/** A white sliding window set back in the brick. From afar the kit needs a frame around it instead. */
const sash = (w: number, h: number, cols: Opening["cols"] = 1, lights: readonly [number, number] = [5, 4], frame = 0.1): Opening => ({
  w, h, cols, deep: 0.12, stone: 0.13, stoneFinish: white, surround: null, sill: { finish: "buff", high: 0.13, out: 0.06, horn: 0.1 },
  fill: { kind: "sash", finish: white, frame, lights, bar: 0.024, hung: true },
});
const sashes = (sill: Row["sill"], at: Row["at"], put: Opening): Row => {
  const { w, h } = put;
  return { ...row(sill, at, put), far: { ...put, w: w - 0.16, h: h - 0.06, surround: { finish: white, wide: 0.06, out: 0.02 }, fill: { ...put.fill!, frame: 0.05 } as Opening["fill"] } };
};
const FIRST = 0.77, SECOND = 4.55, THIRD = 7.543, HEAD = FIRST + 1.8;
const first = sash(1.38, 1.8), second = sash(1.36, 1.64), third = sash(1.36, 1.63), cellar = sash(1.13, 0.54, 1, [3, 2], 0.055);
const blind = (w: number, h: number, deep: number, head: Opening["head"] = "flat"): Opening => ({ w, h, head, deep, surround: null, sill: null, fill: { kind: "blind", finish: mortar } });
/** The hollows for the blind arch over a first-floor window and for the panel below it. The far view leaves both out. */
const hollows = (at: Row["at"]): Row[] => [
  { ...row(HEAD, at, blind(2 * ARCH.half, ARCH.half, ARCH.deep, "round")), far: false },
  { ...row(0.03, at, blind(2 * PANEL.half, PANEL.high, PANEL.deep)), far: false },
];
const floors = (at: Row["at"]) => [sashes(FIRST, at, first), sashes(SECOND, at, second), sashes(THIRD, at, third)];

// Locations read across the chapter's west elevation. The three-part opening sits over the door porch.
const centers = [192.1, 195.4, 198.65, 205.8, 209.2, 212.4];
const at = (...zs: number[]) => beside(...zs.map((z): Pt => [west, z]));
const roof = (eave: number, pitch: number) => hip({ eave, pitch, cover: "shingle", over: 0.075, thick: 0.12, edge: white, caps: null, gutter: null });
const END = 4.91;
const main: Mass = {
  name: "lodge", outline: box(west, east, north, south), bases, bands, roof: roof(25.55, 24.45),
  faces: [
    { on: "w", rows: [
      row(0, at(center), { w: 3.05, h: 3.25, surround: null, sill: null, fill: { kind: "void" } }),
      ...floors(at(...centers)), ...hollows(at(...centers)),
      sashes(4.57, at(center), { ...sash(2.7, 1.62, 3, [2, 4], 0.085), cols: [1, 2, 1] }),
      sashes(THIRD, at(center), third), sashes(-0.74, at(192.1, 195.4, 209.2, 212.4), cellar),
    ] },
    { on: ["n", "s"], rows: [...floors(middle(-END, END)), ...hollows(middle(-END, END)), sashes(THIRD, middle(), third)] },
    // No east elevation in the photographs. Continue the sash spacing behind the house, without the arches.
    { on: "e", rows: [...floors(even(7)), sashes(-1.55, even(7), cellar)] },
  ],
};
const rear: Mass = {
  name: "east wing", outline: box(-318.5, -310.2, 203.7, 211.3), bases, bands, roof: roof(25.5, 22.8),
  faces: [{ on: "e", rows: [...floors(even(3)), sashes(-1.55, even(3), cellar)] },
    { on: ["n", "s"], rows: floors(beside([-311.95, 0])) }],
};

// White glazed bays on the end walls. The scan gives their plan. The north-west view gives the heights and the two street faces:
// pairs of sashes three panes wide below one long light. The outer face has a third sash, which is a guess.
const bay = (end: number, sign: number, tip: number): Mass => {
  const at = end - sign * 0.55, cut = tip - sign * 1.45;
  const outline: Pt[] = [[-323.7, at], [-323.7, cut], [-321.9, tip], [-318.3, tip], [-316.55, cut], [-316.55, at]];
  // All the woodwork is white, sills too.
  const wood = (w: number, h: number, cols: number, lights: readonly [number, number], frame: number): Opening =>
    ({ ...sash(w, h, cols, lights, frame), stone: 0.09, sill: { finish: white, high: 0.07, out: 0.05, horn: 0.04 } });
  const lights = (w: number, n: number, where: Row["at"] = middle()): Row[] => [
    sashes(0.92, where, wood(w, 1.5, n, [3, 4], 0.06)), sashes(2.72, where, { ...wood(w, 0.52, 1, [3 * n, 1], 0.045), sill: null }), sashes(4.71, where, wood(w, 1.44, n, [3, 4], 0.06)),
    { ...row(3.6, where, panel({ w, h: 0.68, fill: { kind: "blind", finish: white, panel: true } })), far: false },
  ];
  const cellars = (...us: number[]) => sashes(-0.74, middle(...us), sash(0.52, 0.54, 1, [2, 1], 0.05));
  return {
    name: sign < 0 ? "north bay" : "south bay", outline, walls: white,
    bases: [{ to: -0.76, finish: "concrete" }, ...bases.slice(1), { to: 0.72, finish: red }],
    // A solid boarded wall guards the terrace.
    roof: flat({ y: 22.2, parapet: 0.52, wall: 0.14, coping: white, copingHigh: 0.06, copingOut: 0.05 }),
    bands: [{ y: 0.72, high: 0.13, out: 0.1, finish: "buff" }, { y: 2.53, high: 0.09, out: 0.07, finish: white }, { y: 3.36, high: 0.13, out: 0.13, finish: white }, { y: 4.49, high: 0.12, out: 0.1, finish: white }],
    faces: [{ on: [0, 4], rows: lights(1.76, 2, beside([0, (cut + end) / 2])) }, { on: [1, 3], rows: [...lights(1.6, 2), cellars(-0.5, 0.5)] }, { on: 2, rows: [...lights(2.75, 3), cellars(-1.1, 0, 1.1)] }],
  };
};
const bays = [bay(north, -1, 185.6), bay(south, 1, 218.7)];
// The scan gives the middles and tops. Its wide beam blurs their size, which comes from a photograph of the south end.
const stacks = [
  [-322.5, 190.2, 1.35, 28.65], [-317.95, 190.22, 1.35, 28.75],
  [-322.35, 214.37, 1.35, 28.8], [-317.9, 214.32, 1.25, 28.85], [-313.7, 203.58, 1.3, 28.75],
].map(([x, z, w, top]): Mass => ({
  ...chimney({ at: [x, z], size: [w, 0.56], foot: 24.8, top, style: "plain", walls: red }),
  roof: flat({ y: top - 0.2, parapet: 0.12, wall: 0.16, coping: red, copingHigh: 0.08, copingOut: 0.05 }),
  // Pale courses step out below the cap, and one red course halfway up.
  bands: [[1.72, 0.073, 0.03, red], [0.62, 0.075, 0.025, tan], [0.53, 0.15, 0.055, tan], [0.37, 0.12, 0.085, tan]]
    .map(([down, high, out, finish]) => ({ y: top - (down as number) - floor, high, out, finish }) as Band),
}));

// The same corners as [along the front, out toward the street], for the woodwork that runs round them.
const plan = (x: number, z: number): Pt => [z - center, west - x];
const [nw, sw, se, ne] = [plan(west, north), plan(west, south), plan(east, south), plan(east, north)];
const behind = [plan(east, 211.3), plan(-310.2, 211.3), plan(-310.2, 203.7), plan(east, 203.7)];
const bayTop: Outline = [[0, 6.2], [0.05, 6.21], [0.05, 6.56], [0.11, 6.6], [0.42, 6.61], [0.42, 6.68], [0.52, 6.78], [0.52, 6.85], [0, 7]];

const woodwork: Part = ({ sink }) => {
  // The lower cornice stops at the bays and runs in behind the head of the portico.
  lowerCornice(sink, front, [[nw[0], -2.7], nw, [-6.2, 0]]);
  lowerCornice(sink, front, [[6.2, 0], sw, [sw[0], -2.7]]);
  lowerCornice(sink, front, [[se[0], -9.5], se, ...behind, ne, [ne[0], -9.5]]);
  if (!sink.far) sweep(sink, white, front, [[-6.2, 0], [6.2, 0]], [[0, 6.19], [0.05, 6.19], [0.05, 6.265], [0.065, 6.27], [0.065, 6.345], [0.095, 6.36], [0.095, 6.385], [0.05, 6.395], [0.05, 6.72]]);
  upperCornice(sink, front, [[nw[0], -6], nw, sw, se, ...behind, ne, [nw[0], -6]]);
  bays.forEach(({ outline }, i) => {
    const path = outline.map(([x, z]) => plan(x, z)), line = i ? path : [...path].reverse();
    sweep(sink, white, front, line, sink.far ? [bayTop[0], bayTop[3], bayTop[7], bayTop[8]] : bayTop);
    if (sink.far) return;
    // A flat pillar with a sunk panel stands on each side of every corner.
    for (let k = 1; k < line.length; k++) {
      const [a, b] = [front.at(line[k - 1][0], 0, line[k - 1][1]), front.at(line[k][0], 0, line[k][1])], long = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const f = new Frame(a, -(b[2] - a[2]), b[0] - a[0]);
      for (const u of [k > 1 ? 0.19 : 0.72, k < line.length - 1 ? long - 0.19 : long - 0.72]) {
        for (const s of [-0.115, 0.115]) block(sink, white, f, [u + s - 0.035, u + s + 0.035], [0.85, 6.2], [0, 0.055], { top: false, bottom: false });
        for (const [v0, v1, out] of [[0.85, 1.02, 0.085], [2.36, 2.53, 0.055], [3.2, 3.36, 0.055], [3.49, 3.6, 0.055], [4.33, 4.49, 0.055], [4.61, 4.74, 0.075], [6.05, 6.2, 0.055]])
          block(sink, white, f, [u - 0.15 - (out - 0.055), u + 0.15 + (out - 0.055)], [v0, v1], [0, out + 0.004]);
      }
    }
    // Flat posts divide the boarded wall, and one thin pipe stands on it.
    for (let k = 1; k < line.length; k++) {
      const [a, b] = [front.at(line[k - 1][0], 7.55, line[k - 1][1]), front.at(line[k][0], 7.55, line[k][1])], long = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const f = new Frame(a, -(b[2] - a[2]), b[0] - a[0]).shift(0, 0, -0.07), posts = Math.max(1, Math.round(long / 1.2));
      block(sink, white, f, [0, long], [0.2, 0.24], [-0.02, 0.02], { back: true, left: false, right: false });
      for (let p = 0; p <= posts; p++) {
        const u = (p * long) / posts;
        block(sink, white, f, [u - 0.017, u + 0.017], [0, 0.2], [-0.017, 0.017], { back: true, top: false, bottom: false });
        block(sink, white, f, [Math.max(0, u - 0.09), Math.min(long, u + 0.09)], [-0.54, -0.06], [0.07, 0.1], { top: false, bottom: false });
      }
      block(sink, white, f, [0, long], [-0.15, -0.06], [0.07, 0.095], { left: false, right: false, top: false });
    }
  });
};

const facade: Part = ({ sink }) => {
  lodgeEntry(sink, front);
  portico(sink, front, 3.6, 7.42);
  const window = (f: Frame, seed: number) => {
    blindArch(sink, f.shift(0, HEAD), seed);
    headBoard(sink, f.shift(0, HEAD), 0.69, 0.12);
    brickPanel(sink, f.shift(0, 0.03), seed + 500);
    if (seed % 3) streaks(sink, f.shift(0, SECOND - 0.13), 0.78, 0.55, seed);
    if (seed % 2) streaks(sink, f.shift(0, THIRD - 0.13), 0.78, 0.26, seed + 40);
  };
  centers.forEach((z, i) => window(front.shift(z - center), 11 + i * 7));
  for (const [z, side] of [[north, 1], [south, -1]]) {
    const corner = front.shift(z - center), end = corner.turned(side * 90), long = east - west;
    // The photographs show the window beside each street corner. The one at the far end repeats it.
    for (const u of [long / 2 - END, long / 2 + END]) window(end.shift(-side * u), 60 + side * 9 + Math.round(u));
    // Paler brick turns the outer corners up to the first cornice.
    quoin(sink, corner, side, 0.02, 6.19);
    quoin(sink, end, -side, 0.02, 6.19);
    downpipe(sink, front.shift(z - center + side * 0.8));
    dentils(sink, end.shift(side > 0 ? -long : 0), long);
  }
  dentils(sink, front.shift(north - center), south - north);
  // Coolers in the upper windows, as the two oblique views show them.
  for (const [z, side] of [[195.4, 1], [209.2, -1], [212.4, -1]]) windowUnit(sink, front.shift(z - center, THIRD), side);
  windowUnit(sink, front.shift(north - center).turned(90).shift(END - (east - west) / 2 - 0, THIRD), 1);
};
const solid = [main, rear, ...bays];
export const chiPsi = hallSite({
  name: "Chi Psi", floor, walls: red, masses: [...solid, ...stacks], parts: [woodwork, facade, lodgeApproach(front)],
}, {
  footprints: ["way/215335317"], ownWalls: true,
  trees: [...planting,
    // The scan shows the lowest leaves of these two street trees 3 m up. Species are not surveyed, and these two carry their crowns highest.
    { x: -343.4, z: 210.6, height: 9.9, crown: 4.4, species: "ash" }, { x: -344.1, z: 219.3, height: 8.6, crown: 2.3, species: "locust" }],
  // The other surveyed tree, before the south corner, is gone from the newest photograph.
  clear: [{ x: -343.4, z: 211.1, r: 0.6 }, { x: -344.1, z: 219.3, r: 0.6 }, { x: -333.6, z: 217.3, r: 0.6 }],
  props: lodgeBeds, low: lowHedges,
  rings: solid.map(({ outline }) => outline.map(([x, z]) => ({ x, z }))),
});
