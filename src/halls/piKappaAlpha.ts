import {
  beside, facing, flat, Frame, hallSite, rect, row, turnedShaft, type Mass, type Opening, type Part, type Pt, type Row,
} from "../kit/index.ts";
import { flag } from "./parts/flag.ts";
import { ivy, services } from "./parts/piKappaAlphaBack.ts";
import { grounds, plotGrade, plotTrees } from "./parts/piKappaAlphaGrounds.ts";
import { stairMasses, stairParts, type Stair } from "./parts/piKappaAlphaTower.ts";
import { capRibs, casement, chapterLetters, COURSE, jambs, lower, salmon, SILLS, thin, upper, white } from "./parts/piKappaAlphaWalls.ts";

// 1010 12th Street: a flat-roofed L around a court that opens to the west, with three glazed stairs. The laser gives the
// outline, the roofs and the chimneys. Windows are read from the rear and courtyard photographs and checked on the laser
// returns from their sills. The outer end walls appear in no photograph.
const floor = 25, east = -518.35, court = -527.4, south = 342.75, wing = 312.4, west = -542.85, north = 303.55, link = 307.15;
const outline: Pt[] = [[west, north], [-527.2, north], [-527.2, link], [east, link], [east, south], [court, south], [court, wing], [west, wing]];

const kinds = { wide: [2.9, 3, 2], pair: [1.55, 2, 2], medium: [1.47, 3, 1], small: [0.55, 1, 1] } as const;
type Kind = keyof typeof kinds;
/** Windows of one side in both storeys, by the place of their middles along x or z. */
type Line = { side: number; bearing: number; place: (at: number) => Pt; windows: Partial<Record<Kind, readonly number[]>> };
const lines: Line[] = [
  { side: 3, bearing: 90, place: (z) => [east, z], windows: {
    wide: [315.25], pair: [341.42], medium: [309.35, 318.25, 320.95, 325.8, 329.4, 334.2, 336.49], small: [312.67, 323.42, 332.1, 338.87],
  } },
  { side: 5, bearing: 270, place: (z) => [court, z], windows: { wide: [315.15, 324.2, 330.4, 339.5] } },
  { side: 6, bearing: 180, place: (x) => [x, wing], windows: { wide: [-539.45, -530] } },
  // Laser returns from single sills place these three. Their pattern is that of the court.
  { side: 7, bearing: 270, place: (z) => [west, z], windows: { wide: [308] } },
  { side: 2, bearing: 0, place: (x) => [x, link], windows: { wide: [-522.9] } },
  { side: 4, bearing: 180, place: (x) => [x, south], windows: { wide: [-523] } },
  // The north wall is a guess in the rhythm of the rear.
  { side: 0, bearing: 0, place: (x) => [x, north], windows: { medium: [-541, -536, -533.2, -529], small: [-538.5, -531.1] } },
];
const windowRows = ({ place, windows }: Line): Row[] =>
  (Object.keys(windows) as Kind[]).map((kind) => {
    const [w, cols, lights] = kinds[kind];
    return row(SILLS, beside(...windows[kind]!.map(place)), casement(w, cols, lights));
  });

const vent: Opening = { w: 0.42, h: 0.2, deep: 0.06, surround: null, fill: { kind: "blind", finish: "dark" } };
const vents = (y: number, ...at: Pt[]): Row => ({ ...row(y, beside(...at), vent), far: false });
const garage = (tone: Opening["fill"], w: number): Opening => ({ w, h: 2.2, deep: 0.16, rows: 4, cross: 0.02, stoneFinish: "dark", barsBack: 0.155, surround: null, fill: tone });
const rear = (z: number): Pt => [east, z];
/** Garage doors and rooms at the level of the parking lot. Cars hide the two south of z 326, which repeat the others. */
const basement: Row[] = [
  row(-1.95, beside(rear(322.85), rear(327.6), rear(331.6)), garage({ kind: "blind", finish: "buff" }, 2.5)),
  row(-1.95, beside(rear(316.8)), garage({ kind: "blind", finish: "metal" }, 2.4)),
  row(-1.95, beside(rear(313.85)), { w: 2.5, h: 2.2, deep: 0.1, surround: null, fill: { kind: "doors", style: "glazed", leaves: 3, finish: white } }),
  row(-1.95, beside(rear(309.55)), { w: 1.15, h: 2.2, deep: 0.08, surround: null, fill: { kind: "doors", style: "flush", leaves: 1, finish: white } }),
  row(-0.7, beside(rear(320.2)), { ...casement(0.9, 1, 2), h: 0.9 }),
];
const base = (foundation: number) => [{ to: foundation, finish: white } as const, { to: 195 * COURSE - floor, finish: thin }, { to: 207 * COURSE - floor, finish: lower }];
const main: Mass = {
  name: "house", outline, walls: upper, bases: base(0.31),
  roof: flat({ y: 31.08, parapet: 0.72, coping: white, copingHigh: 0.1, copingOut: 0.05 }),
  faces: lines.map((line) => ({
    on: line.side,
    ...(line.side === 3 ? { bases: base(0.65) } : {}),
    rows: [
      ...windowRows(line),
      ...(line.side === 3 ? [...basement, vents(5.85, rear(318.25), rear(320.95), rear(313.9)), vents(3.3, rear(318.25), rear(320.95))] : []),
      ...(line.side === 5 ? [vents(5.93, [court, 323.85])] : line.side === 6 ? [vents(6.05, [-539.5, wing])] : []),
    ],
  })),
};

const stairs: Stair[] = [
  { name: "north", at: [-534.65, 312.9], faces: 180 }, { name: "middle", at: [-527.9, 319.55], faces: 270, flip: true },
  { name: "south", at: [-527.9, 335.05], faces: 270 },
];
const chimneys = [[-522.35, 319.6, 34.3], [-522.35, 334.8, 34.1], [-534.75, 307.55, 34.35]].map(([x, z, top]): Mass => ({
  name: "chimney", outline: rect(x, z, 1.25, 1.2, 0), foot: 31, walls: salmon,
  roof: flat({ y: top - 0.25, parapet: 0.12, wall: 0.18, coping: white, copingHigh: 0.13, copingOut: 0.07 }),
}));
const roofPieces: Part = ({ sink }) => {
  if (sink.far) return;
  // The spark guard on the south chimney, the radio mast, and the pole of the flag at the corner of the wing.
  turnedShaft(sink, "metal", [-522.35, 34.1, 334.8], [[0, 0.42], [0.22, 0.4], [0.42, 0.28], [0.52, 0.02]], 10);
  turnedShaft(sink, "steel", [-522, 31, 318.8], [[0, 0.035], [10, 0.02]], 6);
  turnedShaft(sink, "steel", [-542.6, 31, 312.15], [[0, 0.035], [3, 0.025]], 8, true);
};

const walls = lines.map(({ bearing, place, windows }) => {
  const [x, z] = place(0), frame = facing(x, 0, z, bearing);
  return { frame, windows: (Object.keys(windows) as Kind[]).flatMap((kind) => windows[kind]!.map((at): [number, number] => {
    const [px, pz] = place(at);
    return [(px - x) * frame.right[0] + (pz - z) * frame.right[2], kinds[kind][0]];
  })) };
});
const tops = outline.map((a, i) => {
  const b = outline[(i + 1) % outline.length], length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { frame: new Frame([b[0], 0, b[1]], (b[1] - a[1]) / length, (a[0] - b[0]) / length), length };
});
const masses = [main, ...stairs.flatMap((stair) => stairMasses(stair, floor)), ...chimneys];
export const piKappaAlpha = hallSite({
  name: "Pi Kappa Alpha", floor, walls: upper, masses,
  parts: [
    ...stairs.flatMap((stair) => stairParts(stair, floor)), jambs(walls, floor), capRibs(tops, 31.8), services, ivy, roofPieces, ...grounds,
    // The 2021 view of this address shows the letters, and the fall 2025 council list has the chapter here.
    chapterLetters(facing(-542.57, 31.68, wing, 180), 1.09, 1.12, 1.28),
  ],
}, {
  footprints: [215702026], ownWalls: true, grade: plotGrade, trees: plotTrees,
  rings: [outline, ...stairs.map(({ at: [x, z], faces }): Pt[] => (faces === 180
    ? [[x - 1.8, z], [x + 1.8, z], [x + 1.8, z - 1], [x - 1.8, z - 1]] : [[x, z - 1.8], [x, z + 1.8], [x + 1, z + 1.8], [x + 1, z - 1.8]]))]
    .map((ring) => ring.map(([x, z]) => ({ x, z }))),
  props: () => { const flown = flag([-542.6, 312.15], 33.95, 1.5, 0.85); flown.group.name = "Pi Kappa Alpha flag"; return flown; },
});
