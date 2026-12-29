import {
  asphaltShingles, beside, block, blocks, box, chimney, facing, flat, gable, hallSite, open, punched, row, scanned, serviceDoor, turnedShaft, woodDoors,
  type Edges, type Finish, type Frame, type Mass, type Opening, type Part, type Pt, type Row, type ScanPlane, type Sink, type Vec,
} from "../kit/index.ts";
import { ashlar, barge, bayFront, brace, green, letters, pipe, plaster, post, scallops, timber } from "./parts/deltaGammaWood.ts";
import { anchor, climber, court, edging, floodlight, porch } from "./parts/deltaGammaYard.ts";

// 1128 Pennsylvania Avenue. The May 2020 scan gives every wall line, roof plane and chimney. Timbers, windows and stone
// come from five photographs: the street corner, the court, the gable, two dormers and a small view from the north-east.
// No picture shows the west side, the back or the wall under the west dormers, so their windows are guesses in the same pattern.
const floor = 13.6, west = -606, east = -584.3, stone = -584.6, seam = -589.9, north = 14.1, inner = 24.4, south = 25.35, door = -593.35, garden = -587.96;
const v = (y: number) => y - floor;
const brick = blocks({
  high: 0.069, long: 0.208, gap: 0.01, rough: 0.05, vary: 0.11, joint: [0.42, 0.35, 0.27],
  mix: [{ color: [0.36, 0.174, 0.105], share: 5 }, { color: [0.45, 0.237, 0.143], share: 3 }, { color: [0.24, 0.114, 0.075], share: 2 }, { color: [0.1, 0.075, 0.065], share: 1 }],
});
const roofing = asphaltShingles([0.16, 0.15, 0.138]);
const slopes = (more: Edges = {}): Edges => ({ cover: roofing, over: 0.6, overRake: 0.65, thick: 0.09, edge: timber, soffit: timber, gutter: timber, caps: roofing, ...more });

// Green casements with small panes.
type Win = { w: number; h: number; cols?: number; lights?: readonly [number, number] };
const casement = ({ w, h, cols = 2, lights = [2, 4] }: Win, more: Partial<Opening> = {}): Opening => punched({
  w, h, cols, deep: 0.08, stone: 0.075, stoneFinish: green, surround: null, sill: null, sash: { finish: green, frame: 0.045, lights, bar: 0.022, glass: "glassHome" }, ...more,
});
/** The same set deep in brick or stone, on a stone sill. */
const inWall = (win: Win) => casement(win, { deep: 0.14, sill: { finish: "buff", high: 0.09, out: 0.05, horn: 0.06 } });
/** Openings by their place on the map. `line` is the plane of the wall. The rooms downstairs are shared ones, and those above are bedrooms. */
const on = (side: "n" | "e" | "s" | "w", line: number, places: readonly number[], y: number, put: Opening): Row => row(
  v(y), beside(...places.map((p): Pt => (side === "n" || side === "s" ? [p, line] : [line, p]))),
  y < 16 && put.fill?.kind === "sash" ? { ...put, fill: { ...put.fill, glass: "glass" } } : put,
);

const slope = (y: number, at: number, fall: number) => (p: number) => y + (p - at) * fall;
const roofN = slope(23.153, 16.75, Math.tan((50.7 * Math.PI) / 180)), roofS = slope(22.55, 22.28, -Math.tan((49.2 * Math.PI) / 180));
const ridge: ScanPlane[] = [[-592.91, 23.153, 16.75, 50.7, 0], [-590, 22.55, 22.28, 49.2, 180]];
const range: Mass = {
  name: "front range", walls: ashlar, outline: [[west, north], [seam, north], [seam, south], [-591.1, south], [-591.1, inner], [west, inner]],
  roof: scanned(ridge, slopes({ gutter: null, sideEaves: [[0, -0.3], [1, 0], [2, -0.3], [4, -0.3]] })),
  bases: [{ to: v(14.5), finish: ashlar, out: 0.06 }],
  faces: [
    { on: "n", rows: [
      on("n", north, [-597.9], 17.3, inWall({ w: 1, h: 1.4 })),
      // Guess: a wide window under each west dormer.
      on("n", north, [-599.9, -603.6], 14.45, inWall({ w: 1.7, h: 1.65, cols: 3 })),
    ] },
    { on: 4, rows: [on("s", inner, [-594.965], 17.02, inWall({ w: 1.15, h: 1.38 }))] },
    // Guess: stone to the eaves with a timbered gable, as at the other end.
    { on: 5, walls: plaster, bases: [{ to: v(14.5), finish: ashlar, out: 0.06 }, { to: v(18.9), finish: ashlar }], rows: [on("w", west, [21.6], 14.9, inWall({ w: 1.5, h: 1.5 })), on("w", west, [16.6, 21.6], 17.2, inWall({ w: 1.5, h: 1.4 })), on("w", west, [19.7], 20, casement({ w: 1.4, h: 1.4 }))] },
  ],
};
// The street end has stone piers. The timbered gable and the two bays under it stand a hand's length in front of them.
const bays = [[15.5, 19.52], [20.5, 24.72]] as const;
const street: Mass[] = [
  { name: "street end", walls: ashlar, outline: box(seam - 0.05, stone, north, south), roof: open(19.08), bases: [{ to: v(14.5), finish: ashlar, out: 0.06 }], faces: [{ on: "n", rows: [
    on("n", north, [-587.3], 14.45, inWall({ w: 1.1, h: 1.65 })), on("n", north, [-589.2], 17.3, inWall({ w: 1, h: 1.4 })),
  ] }] },
  { name: "street gable", walls: plaster, outline: box(seam - 0.05, east, north, south), foot: 19.05, soffit: timber, roof: scanned(ridge, slopes({ gutter: null, sideEaves: [["w", 0], ["e", 0.72], ["n", -0.3], ["s", -0.3]] })), faces: [
    { on: ["n", "s"], walls: ashlar },
    { on: "e", rows: [on("e", east, [17.25], 20.04, casement({ w: 1.1, h: 1.36, cols: 1, lights: [3, 5] })), on("e", east, [22.28], 19.94, casement({ w: 1.15, h: 1.5, cols: 1, lights: [3, 5] }))] },
  ] },
  ...bays.map(([a, b], i): Mass => ({ name: "street bay", walls: plaster, foot: 14.4, outline: box(-586, east, a, b), roof: open(19), faces: [{ on: "e", rows: [
    on("e", east, [[17.46, 22.52][i]], 14.62, casement({ w: [2.12, 2.2][i], h: 1.8, cols: 3, lights: [2, 5] })), on("e", east, [[17.46, 22.52][i]], 17.3, casement({ w: [2.12, 2.2][i], h: 1.36, cols: 3 })),
  ] }] })),
];
const crossGable: Mass = {
  name: "north gable", walls: plaster, outline: box(-596.25, -590.45, 12.62, 19.2),
  roof: scanned([[-593.99, 22.362, 13.89, 48.6, 270], [-591.6, 21.161, 13.92, 50.6, 90]], slopes({ over: 0.45, sideEaves: [["n", 0.68]] })),
  faces: [{ on: "n", rows: [
    on("n", 12.62, [door], floor, woodDoors({ w: 1.15, h: 2.08, deep: 0.16, surround: { finish: timber, wide: 0.16, out: 0.04, moulded: false }, doors: { finish: "wood", leaves: 1 } })),
    on("n", 12.62, [door], 16.75, casement({ w: 1.55, h: 1.35 })), on("n", 12.62, [door], 19.3, casement({ w: 0.78, h: 1.45, cols: 1 })),
  ] }],
};
const courtWing: Mass = {
  name: "court wing", walls: plaster, outline: box(-591.1, -584.7, 20, south),
  roof: scanned([[-587.7, 22.7, 23, 49, 90], [-587.7, 22.7, 23, 49, 270]], slopes({ over: 0.3, sideEaves: [["s", 0.52]], gutter: null })),
  faces: [{ on: "s", bases: [{ to: v(19.15), finish: brick }], rows: [
    on("s", south, [-587.96], 17.24, inWall({ w: 0.86, h: 1.66, cols: 1, lights: [3, 5] })),
    on("s", south, [-589.4], 14.38, inWall({ w: 0.84, h: 1.52 })), on("s", south, [-586.15], 14.4, inWall({ w: 1.54, h: 1.5 })),
    on("s", south, [garden], 13.67, casement({ w: 1.23, h: 2.25, lights: [2, 5] }, { deep: 0.12, stone: 0.05, surround: { finish: green, wide: 0.07, out: 0.02 }, fill: { kind: "sash", finish: green, frame: 0.11, lights: [2, 5], bar: 0.03 } })),
  ] }],
};
// The slopes would meet at 25.21. The scan levels off across the last 30 cm of the ridge.
const spinePlanes: ScanPlane[] = [
  [-603.35, 22.915, 29.41, 50.8, 270], [-598.83, 21.961, 30.63, 50.9, 90], [-601.48, 25.03, 30, 0, 0],
];
/** The roof of the spine runs on into the front range, without eaves there. */
const spineHead: Mass = { name: "spine head", walls: roofing, foot: 18, outline: box(-605.2, -597.1, 20, 24.35), roof: scanned(spinePlanes, slopes({ over: 0, overRake: 0, gutter: null })) };
const spine: Mass = {
  name: "spine", walls: brick, outline: box(west, -597.1, 24.3, 36.8),
  // Its ridge ends in a short hip just behind the ridge of the rear range.
  roof: scanned([...spinePlanes, [-601.65, 24.9, 36.3, 60, 180]], slopes({ over: 0.7, overRake: 0.1, sideEaves: [["e", 0.42]] })),
  faces: [{ on: "e", rows: [on("e", -597.1, [29, 31.3], 17.55, inWall({ w: 1.3, h: 1.4 }))] }],
};
const rear: Mass = {
  name: "rear range", walls: brick, outline: box(-611.75, -591.5, 32.65, 40.35),
  roof: scanned([[-607.13, 21.469, 33.83, 51.6, 0], [-601.6, 22.023, 38.44, 51.2, 180]], slopes()),
  // Guess: two rows of the court's casements all round, and brick gables.
  faces: [
    { on: "s", rows: [15.2, 17.6].map((y) => on("s", 40.35, [-609.6, -606.2, -602.8, -599.4, -596, -592.9], y, inWall({ w: 1.4, h: 1.35 }))) },
    { on: "e", rows: [...[14.4, 17.35].map((y) => on("e", -591.5, [34.7, 38.3], y, inWall({ w: 1.4, h: 1.4 }))), on("e", -591.5, [36.25], 20.4, inWall({ w: 1.2, h: 1.3 }))] },
    { on: "w", rows: [...[15.3, 17.55].map((y) => on("w", -611.75, [34.7, 38.3], y, inWall({ w: 1.4, h: 1.35 }))), on("w", -611.75, [36.25], 20.4, inWall({ w: 1.2, h: 1.3 }))] },
    { on: "n", rows: [on("n", 32.65, [-594.2], 14.3, inWall({ w: 1.4, h: 1.5 })), on("n", 32.65, [-594.2], 17.3, inWall({ w: 1.4, h: 1.4 }))] },
  ],
};
const tower: Mass = {
  name: "tower", walls: plaster, outline: box(-601.65, -596.55, 25.1, 27.65),
  roof: gable({ ridge: 25.05, eave: 23.73, along: 90, ...slopes({ over: 0.33, sideEaves: [["e", 0.54]], gutter: null }) }),
  faces: [{ on: "e", bases: [{ to: v(15.05), finish: brick }], rows: [
    on("e", -596.55, [26.335], 13.16, serviceDoor({ w: 1.13, h: 1.6, deep: 0.1, doors: { finish: timber } })),
    on("e", -596.55, [26.36], 15.9, casement({ w: 1.62, h: 1.3 })), on("e", -596.55, [26.36], 18.8, casement({ w: 1.62, h: 1.2 })),
    on("e", -596.55, [26.37], 21.5, casement({ w: 0.64, h: 1.15, cols: 1 })),
  ] }],
};
const pents: Mass[] = [
  { name: "court bay", walls: plaster, bases: [{ to: v(13.4), finish: brick }], outline: box(-596.6, -591.1, 24.3, south), roof: scanned([[-594, 17.5, 24.5, 39.2, 180]], slopes({ over: 0.5, overRake: 0 })), faces: [{ on: "s", rows: [
    on("s", south, [-594.165], 14.27, casement({ w: 2.95, h: 1.78, cols: 4, lights: [2, 5] })), on("s", south, [-592.09], 14.27, casement({ w: 0.92, h: 1.78, lights: [2, 5] })),
  ] }] },
  // Guess: the windows of the court bay again under the other small roof.
  { name: "spine bay", walls: plaster, bases: [{ to: v(13.4), finish: brick }], outline: box(-597.3, -596.55, 27.6, 32.7), roof: scanned([[-597.1, 17.15, 30, 33.7, 90]], slopes({ over: 0.5, overRake: 0 })), faces: [{ on: "e", rows: [
    on("e", -596.55, [28.95, 31.4], 14.27, casement({ w: 1.9, h: 1.78, cols: 3, lights: [2, 5] })),
  ] }] },
];
const low = (name: string, outline: readonly Pt[], y: number, rows: Row[] = []): Mass => ({ name, walls: brick, outline, roof: flat({ y, parapet: 0.12, coping: "metal", copingHigh: 0.08, copingOut: 0.03 }), faces: [{ on: "w", rows }] });
const lows: Mass[] = [
  low("north-west room", box(-612.4, -608.3, 14.7, 18.75), 15.85), low("north-west step", box(-608.4, west, 14.7, 18.75), 17),
  low("west room", box(-612, -608.6, 25.2, 32.65), 17.08, [row(v(15.2), [2, 5.4], { ...inWall({ w: 1.3, h: 1.1 }) })]), low("west step", box(-608.7, west, 25.2, 32.65), 18.72),
];

type Dormer = { at: number; bay: Parameters<typeof bayFront>[2]; face: number; way: 0 | 180; deep: number };
const northern = { half: 1.1, foot: 17.05, eave: 21.9, ridge: 22.95, low: { v: 17.2, h: 1.35 }, high: { v: 19.85, h: 1.3 }, w: 1.4 };
const dormers: Dormer[] = [
  ...[-603.6, -599.9, -586.9].map((at): Dormer => ({ at, bay: northern, face: 13.55, way: 0, deep: 3.4 })),
  { at: -593.35, bay: { half: 1.15, foot: 16.9, eave: 22, ridge: 23.1, low: { v: 17.2, h: 1.62 }, high: { v: 19.85, h: 1.6 }, w: 1.75 }, face: 24.65, way: 180, deep: 3 },
];
const dormerMass = ({ at, bay: { half, foot, eave, ridge, low, high, w }, face, way, deep }: Dormer): Mass => ({
  name: "dormer", walls: plaster, foot, soffit: timber, outline: box(at - half, at + half, way ? face - deep : face, way ? face : face + deep),
  roof: gable({ ridge, eave, along: way, ...slopes({ over: 0.45, overRake: 0.5, gutter: null }) }),
  faces: [{ on: way ? "s" : "n", rows: [low, high].map(({ v: y, h }) => on("n", face, [at], y, casement({ w, h }))) }],
});

const place = (x: number, z: number, way: number) => facing(x, 0, z, way);
/** Studs that end under the roof. `line` gives the top of the roof above the wall. */
const studs = (sink: Sink, f: Frame, at: readonly number[], foot: number, line: (u: number) => number, wide = 0.17) => {
  for (const u of at) post(sink, f, [u - wide / 2, u + wide / 2], [foot, Math.min(line(u - wide / 2), line(u + wide / 2)) - 0.1]);
};
/** Moulded board across a gable. */
const cornice = (sink: Sink, f: Frame, u: Pt, [y0, y1]: Pt) => {
  if (sink.far) return block(sink, timber, f, u, [y0, y1], [0, 0.12], { left: false, right: false });
  for (const [a, b, w] of [[0, 0.62, 0.06], [0.62, 0.84, 0.12], [0.84, 1, 0.19]]) block(sink, timber, f, u, [y0 + (y1 - y0) * a, y0 + (y1 - y0) * b], [0, w]);
};

// Places on the east side run by -z, on the north by -x, on the south by x and on the west by z.
const eastGable: Part = ({ sink }) => {
  const f = place(east, 0, 90), line = (u: number) => Math.min(roofN(-u), roofS(-u)), all = (list: number[]) => list.map((z) => -z);
  barge(sink, f.shift(0, 0, 0.64), { apex: [-19.188, 26.03], feet: [[-13.45, 19.02], [-25.86, 18.3]], deep: 0.46, drop: 0.86 });
  // The frieze is one long board. Its lower moulding turns back round each bay.
  block(sink, timber, f, [-24.86, -15.36], [18.84, 19.06], [-0.32, 0.09], { top: false });
  block(sink, timber, f, [-25.05, -14.15], [19.03, 19.13], [0, 0.15], { left: !sink.far, right: !sink.far });
  for (const [a, b] of bays) for (const [lip, y0, y1] of sink.far ? [[0.1, 18.68, 18.86]] : [[0.05, 18.66, 18.72], [0.1, 18.72, 18.79], [0.15, 18.79, 18.86]]) block(sink, timber, f, [-b - lip, -a + lip], [y0, y1], [-0.3, lip]);
  post(sink, f, [-22.84, -15.72], [21.54, 21.8], 0.05);
  studs(sink, f, all([22.3, 21.57, 20.91, 20.31, 19.7, 19.04, 18.39, 17.75, 17.16, 16.5]), 21.8, line);
  for (const z of [22.95, 21.6, 21.05, 20.44, 19.78, 19.17, 18.51, 17.9, 16.62]) post(sink, f, [-z - 0.09, -z + 0.09], [19.12, 21.54]);
  studs(sink, f, all([24.31, 23.59, 16.09, 15.48, 14.92]), 19.12, line);
  for (const [z, sill, w] of [[17.25, 20.04, 1.1], [22.28, 19.94, 1.15]]) {
    post(sink, f, [-z - w / 2, -z + w / 2], [sill - 0.12, sill], 0.06);
    if (!sink.far) post(sink, f, [-z - 0.08, -z + 0.08], [19.12, sill - 0.12]);
  }
  letters(sink, f.shift(-19.2));
  for (const [i, [a, b]] of bays.entries()) {
    const z = [17.46, 22.52][i], w = [2.12, 2.2][i];
    for (const at of [a + 0.11, b - 0.11]) post(sink, f, [-at - 0.11, -at + 0.11], [14.5, 18.69], 0.045);
    for (const s of [-1, 1]) post(sink, f, [-z + s * (w / 2 + 0.075) - 0.075, -z + s * (w / 2 + 0.075) + 0.075], [14.5, 18.69]);
    for (const [y0, y1, out] of [[17.12, 17.22, 0.035], [17.22, 17.3, 0.09], [16.42, 16.56, 0.035], [14.54, 14.62, 0.09]]) post(sink, f, [-z - w / 2, -z + w / 2], [y0, y1], out);
    for (const k of [-1, 0, 1]) post(sink, f, [-z + (k * w) / 4 - 0.055, -z + (k * w) / 4 + 0.055], [16.56, 17.12]);
  }
  // The stone foot stands out as far as the bays, with a water table on it.
  block(sink, ashlar, f, [-25.35, -14.04], [12, 14.42], [-0.3, 0.02], { top: false, bottom: false });
  block(sink, "buff", f, [-25.35, -14], [14.42, 14.55], [-0.3, 0.09]);
  // Guess: the gable at the other end has the same studs without letters.
  const g = place(west, 0, 270), back = (u: number) => Math.min(roofN(u), roofS(u));
  cornice(sink, g, [14.1, 24.4], [18.8, 19.12]);
  studs(sink, g, [15.2, 16, 16.8, 17.6, 18.5, 20.9, 21.8, 22.6, 23.4], 19.12, back);
};

const northGable: Part = ({ sink }) => {
  const f = place(door, 12.62, 0), line = (u: number) => (u > 0 ? 23.09 - u * 1.134 : 23.09 + u * 1.217);
  scallops(sink, f.shift(0, 0, 0.6), { apex: [0, 23.0], feet: [[-3.32, 18.96], [3.32, 19.24]], deep: 0.5, drop: 0.66 });
  for (const s of [-1, 1]) {
    post(sink, f, [s * 2.79 - 0.11, s * 2.79 + 0.11], [12.3, 19.75], 0.05);
    for (const [u, foot] of [[1.85, 16.2], [1.12, 16.2]]) studs(sink, f, [s * u], foot, line, 0.2);
    post(sink, f, [s * 0.49 - 0.1, s * 0.49 + 0.1], [18.1, line(0.59) - 0.1]);
    post(sink, f, [s * 0.86 - 0.08, s * 0.86 + 0.08], [16.2, 18.24]);
    post(sink, f, [s * 1.62 - 0.1, s * 1.62 + 0.1], [12.6, 16]);
  }
  post(sink, f, [-2.68, 2.68], [16, 16.2], 0.05);
  post(sink, f, [-0.78, 0.78], [18.1, 18.26]); post(sink, f, [-0.78, 0.78], [16.62, 16.75], 0.06);
  post(sink, f, [-0.39, 0.39], [20.75, 20.92]); post(sink, f, [-0.44, 0.44], [19.18, 19.3], 0.07);
  // The two sides are timbered down to the ground.
  for (const [x, way] of [[-590.45, 90], [-596.25, 270]]) {
    const g = place(x, 0, way), s = way === 90 ? -1 : 1, u = (z: number) => s * z;
    const span = (a: number, b: number): Pt => [Math.min(u(a), u(b)), Math.max(u(a), u(b))];
    post(sink, g, span(12.62, 12.84), [12.3, 19.6], 0.05);
    post(sink, g, span(13.88, 14.1), [12.3, 19.6]);
    post(sink, g, span(12.84, 13.88), [16, 16.2], 0.05);
    post(sink, g, span(13.28, 13.44), [16.2, 19.6]);
    brace(sink, g, [u(12.86), 15.95], [u(13.86), 13.6], 0.17);
  }
};

const dormerWood: Part = ({ sink }) => {
  for (const { at, bay, face, way } of dormers) {
    const f = place(at, face, way), over = bay.half + 0.45, fall = (bay.ridge - bay.eave) / bay.half;
    bayFront(sink, f, bay);
    barge(sink, f.shift(0, 0, 0.42), { apex: [0, bay.ridge - 0.08], feet: [[-over, bay.ridge - 0.08 - over * fall], [over, bay.ridge - 0.08 - over * fall]], deep: 0.29 });
    if (sink.far) continue;
    // Studs on the sides, down to the roof, and the flashing along it.
    const roof = way ? roofS : roofN, out = way ? 1 : -1;
    for (const s of [-1, 1]) {
      const g = place(at + s * bay.half, 0, s > 0 ? 90 : 270), u = (z: number) => -s * z;
      const corner = [u(face), u(face - out * 0.18)];
      post(sink, g, [Math.min(...corner), Math.max(...corner)], [bay.foot, bay.eave - 0.12], 0.045);
      const start = face - out * 0.55;
      for (let i = 0; i < 4; i++) {
        const z = start - out * (0.1 + i * 0.42), foot = roof(z) + 0.05;
        if (foot < bay.eave - 0.15) post(sink, g, [u(z) - 0.07, u(z) + 0.07], [foot, bay.eave - 0.12]);
      }
      const a = start + out * 0.02, b = way ? 22.85 : 15.62;
      brace(sink, g, [u(a), roof(a) + 0.08], [u(b), roof(b) + 0.08], 0.13, 0.05, green);
      // A strip of bare flashing shows at the foot of each valley.
      const tan = way ? -Math.tan((49.2 * Math.PI) / 180) : Math.tan((50.7 * Math.PI) / 180), side = (d: number, add: number): Vec => { const y = bay.ridge - d * fall; return [at + s * (d + add), y + 0.03, (way ? 22.28 : 16.75) + (y - (way ? 22.55 : 23.153)) / tan]; };
      sink.face("steel", [side(over + 0.02, 0), side(over + 0.02, 0.13), side(over - 0.55, 0.13), side(over - 0.55, 0)], [0, 1, 0]);
    }
  }
};

const courtyard: Part = ({ sink }) => {
  // The gable over the brick wall.
  const f = place(0, south, 180), fall = 1.1504, line = (u: number) => 22.7 - Math.abs(u + 587.7) * fall;
  barge(sink, f.shift(0, 0, 0.44), { apex: [-587.7, 22.61], feet: [[-591.42, 22.61 - 3.72 * fall], [-583.98, 22.61 - 3.72 * fall]], deep: 0.42, drop: 0.7 });
  cornice(sink, f, [-590.45, -584.95], [19.15, 19.43]);
  post(sink, f, [-590.7, -584.95], [19.15, 19.26], 0.06);
  studs(sink, f, [-590.25, -589.65, -589.05, -588.55, -588, -587.47, -586.95, -586.45, -585.85, -585.25], 19.43, line, 0.13);
  // Lap the cuts at each bend so plaster cannot show through the joint.
  if (!sink.far) {
    brace(sink, f, [-588.95, 21.1], [-588.42, 20.37], 0.13, 0.05);
    brace(sink, f, [-588.44, 20.4], [-588.05, 19.5], 0.13, 0.05);
    brace(sink, f, [-587.05, 21.1], [-587.51, 20.43], 0.13, 0.05);
    brace(sink, f, [-587.49, 20.46], [-587.97, 19.5], 0.13, 0.05);
  }
  block(sink, ashlar, f, [-591.1, -590.15], [12.6, 19.15], [0, 0.04], { top: false, bottom: false });
  // The bay under the small roof: two windows, with white panels below them.
  post(sink, f, [-596.55, -595.64], [16.05, 16.3]); post(sink, f, [-595.64, -591.63], [16.05, 16.35]);
  for (const [a, b] of [[-596.55, -596.35], [-595.79, -595.64], [-592.69, -592.55], [-591.63, -591.48]]) post(sink, f, [a, b], [13.4, 16.3], 0.05);
  post(sink, f, [-595.79, -591.48], [14.15, 14.27], 0.06); post(sink, f, [-596.55, -591.15], [13.32, 13.44], 0.05);
  for (const u of [-594.9, -594.165, -593.43]) post(sink, f, [u - 0.05, u + 0.05], [13.44, 14.15]);
  // The tower.
  const t = place(-596.55, 0, 90), peak = (u: number) => 25.05 - Math.abs(u + 26.375) * 1.035;
  barge(sink, t.shift(0, 0, 0.46), { apex: [-26.375, 24.97], feet: [[-27.98, 23.31], [-24.77, 23.31]], deep: 0.24 });
  for (const [a, b] of [[25.1, 25.3], [27.45, 27.65]]) post(sink, t, [-b, -a], [14.98, 23.75], 0.05);
  for (const [y0, y1] of [[20.18, 20.36], [17.38, 17.55], [14.98, 15.15]]) post(sink, t, [-27.45, -25.3], [y0, y1], 0.05);
  studs(sink, t, [-26.82, -25.92], 20.36, peak, 0.16);
  studs(sink, t, [-27.2, -25.55], 20.36, peak, 0.13);
  for (const [y0, y1, high] of [[15.15, 15.9, 17.38], [17.55, 18.8, 20.18]]) {
    for (const z of [25.48, 27.24]) post(sink, t, [-z - 0.07, -z + 0.07], [y0, high]);
    for (const z of [25.93, 26.36, 26.79]) post(sink, t, [-z - 0.055, -z + 0.055], [y0, y1 - 0.1]);
    post(sink, t, [-27.17, -25.55], [y1 - 0.1, y1], 0.06);
  }
  for (const y of [21.4, 22.65]) post(sink, t, [-26.74, -26], [y, y + 0.1], 0.05);
  if (!sink.far) for (const [z, way] of [[25.1, 0], [27.65, 180]]) {
    const g = place(0, z, way), s = way ? 1 : -1;
    for (const x of [-596.63, -597.35, -598, -598.65, -599.3]) {
      const foot = x > -597.1 ? 14.98 : 21.961 - (x + 598.83) * 1.2305;
      if (foot < 23.5) post(sink, g, [s * x - 0.07, s * x + 0.07], [foot, 23.7]);
    }
  }
  // Guess: the same posts in the bay beside it.
  const w = place(-596.55, 0, 90);
  for (const z of [27.75, 27.95, 29.95, 30.4, 32.4, 32.58]) post(sink, w, [-z - 0.06, -z + 0.06], [13.4, 16.6]);
  for (const [y0, y1] of [[13.32, 13.44], [14.15, 14.27], [16.05, 16.3]]) post(sink, w, [-32.65, -27.65], [y0, y1], 0.05);
};

/** The eaves of the front range. They stop at the sides of the dormers and at the court wing, so each piece is laid by itself. */
const eaves: Part = ({ sink }) => {
  const pieces = [
    ...[[-606.65, -604.7], [-602.5, -601], [-598.8, -596.3], [-590.4, -588], [-585.8, -583.6]].map(([a, b]) => [a, b, north, b > -584 ? 13.5 : 13.68, 0]),
    [-606.65, -605.9, inner, 25.05, 180], [-596.5, -594.52, inner, 25.05, 180], [-592.25, -590.9, inner, 24.5, 180], [-584.72, -583.6, south, 25.86, 180],
  ];
  // Past the street wall the slope of the court wing runs on down to meet the south slope.
  const wing = (x: number) => 22.705 - Math.abs(x + 587.7) * 1.1504, [x0, x1, z0, z1] = [-584.75, -583.96, 25, 25.88], q = (x: number, z: number, down = 0): Vec => [x, wing(x) - down, z];
  sink.face(roofing, [q(x0, z0), q(x1, z0), q(x1, z1), q(x0, z1)], [1, 1, 0]);
  sink.face(timber, [q(x0, z0, 0.1), q(x1, z0, 0.1), q(x1, z1, 0.1), q(x0, z1, 0.1)], [0, -1, 0]);
  sink.face(timber, [q(x1, z0, 0.1), q(x1, z1, 0.1), q(x1, z1), q(x1, z0)], [1, 0, 0]);
  sink.face(timber, [q(x0, z1, 0.1), q(x1, z1, 0.1), q(x1, z1), q(x0, z1)], [0, 0, 1]);
  for (const [from, to, wall, end, way] of pieces) {
    const f = place(0, 0, way), s = way ? 1 : -1, slope = way ? roofS : roofN, a = wall - s * 0.35, tip = slope(end) + 0.005, u: Pt = way ? [from, to] : [-to, -from];
    const p = (i: 0 | 1, y: number, z: number) => f.at(u[i], y, s * z);
    sink.face(roofing, [p(0, slope(a) + 0.005, a), p(1, slope(a) + 0.005, a), p(1, tip, end), p(0, tip, end)], [0, 1, s]);
    sink.face(timber, [p(0, tip - 0.1, end), p(1, tip - 0.1, end), p(1, tip, end), p(0, tip, end)], f.out);
    sink.face(timber, [p(0, tip - 0.1, a), p(1, tip - 0.1, a), p(1, tip - 0.1, end), p(0, tip - 0.1, end)], [0, -1, 0]);
    if (sink.far) continue;
    for (const i of [0, 1] as const) sink.face(timber, [p(i, tip - 0.1, a), p(i, tip - 0.1, end), p(i, tip, end), p(i, slope(a), a)], [f.right[0] * (i ? 1 : -1), 0, 0]);
    // Half-round gutter in three flat strips.
    const line: Pt[] = [[0, -0.02], [0.02, -0.085], [0.075, -0.1], [0.12, -0.05], [0.12, -0.01]];
    for (let k = 1; k < line.length; k++) {
      const [[w0, y0], [w1, y1]] = [line[k - 1], line[k]];
      sink.face(timber, [p(0, tip + y0, end + s * w0), p(1, tip + y0, end + s * w0), p(1, tip + y1, end + s * w1), p(0, tip + y1, end + s * w1)], [0, w0 - w1, s * (y1 - y0 || -0.01) * (k > 1 ? 1 : -1)]);
    }
    for (const i of [0, 1] as const) sink.face(timber, line.map(([w, y]) => p(i, tip + y, end + s * w)), [f.right[0] * (i ? 1 : -1), 0, 0]);
  }
};

const drains: Part = ({ sink }) => {
  // Seen in the photographs beside the corner, the two west dormers and the court.
  for (const x of [-585.1, -601.75, -605.45]) pipe(sink, place(x, north, 0), 12.5, 18.3, 19.2, 0.5);
  pipe(sink, place(-591.3, south, 180), 13, 15.7, 16.4, 0.4);
  // Clay pot on the court chimney.
  turnedShaft(sink, "clay", [-590.5, 0, 24.47], [[24.9, 0.15], [25.45, 0.13], [25.48, 0.16], [25.55, 0.16]], sink.far ? 6 : 12, true);
  if (sink.far) return;
  // Stone lintel over the window by the corner.
  block(sink, "buff", place(-587.3, north, 0), [-0.75, 0.75], [16.1, 16.36], [0, 0.03]);
};

const stacks = [
  // The court chimney ends in rough stone without a cap. The one behind it is taken to be the same.
  ...[box(-591, -590, 23.6, 25.34), box(-606.3, -604.7, 17.3, 18.4)].map((outline, i): Mass => ({ name: "chimney", walls: ashlar, outline, foot: 17, roof: flat({ y: [25, 26.15][i], parapet: 0.12, wall: 0.2, coping: ashlar, copingHigh: 0.12, copingOut: 0.02 }) })),
  chimney({ at: [-605.85, 30.55], size: [1.3, 1.3], foot: 17, top: 25.2, style: "plain", walls: brick }),
];
// The scan shows a square box behind the ridge. What it holds is not known.
const shaft: Mass = { name: "roof box", walls: timber, foot: 22, outline: box(-596.8, -594.1, 19.5, 21.1), roof: flat({ y: 26.2, parapet: 0.08, coping: timber, copingHigh: 0.06 }) };

const solid = [range, street[0], ...street.slice(2), crossGable, courtWing, spine, rear, tower, ...pents, ...lows];
export const deltaGamma = hallSite({
  name: "Delta Gamma", floor, walls: ashlar,
  masses: [courtWing, range, ...street, crossGable, tower, spine, spineHead, rear, ...pents, ...lows, ...dormers.map(dormerMass), ...stacks, shaft],
  parts: [
    eastGable, northGable, dormerWood, courtyard, eaves, drains, floodlight(east + 0.19, 19.12, 15.76),
    ...porch({ x: door, wall: 12.62, floor, roofing }), ...court({ door: garden, wall: south, floor: 13.55, sill: 13.67 }), climber(facing(-590.05, 0, south + 0.04, 180), 13, 17.2), edging, ...anchor([-579.9, 12.4], [-575.5, 9.5]),
  ],
}, {
  footprints: [-2000937920], ownWalls: true,
  trees: [
    // The yellow and dark shrubs along the street corner in the small photograph, and one by the garden steps. Their kinds are guesses.
    ...[[-583, 13, 1.5, 1.2], [-583.1, 15.4, 1.2, 1], [-583.1, 17.6, 1.3, 1.1], [-583.2, 20, 1.1, 1], [-586.4, 12.7, 1.4, 1.1], [-588.6, 12.9, 1, 0.8], [-586, 26, 1, 0.5]].map(([x, z, height, crown]) => ({ x, z, height, crown, species: "lilac" as const })),
  ],
  rings: solid.map(({ outline }) => outline.map(([x, z]) => ({ x, z }))),
});
