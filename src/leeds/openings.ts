import type { Opening, Trim } from "./kit.ts";

// Every window and door of Leeds that has a room behind it, as plain data. The rooms in `interior/` use the same list.
// Heights are world metres. `a` is x on north and south walls and z on east and west walls.
// Measured from photographs tied to the 2020 laser scan. docs/MAIN_CAMPUS_REFERENCES.md names them.

/** Floor levels. The scan fixes 2, 3 and 4 by the south landing, the side terraces and the balcony. */
export const floors = { one: -12.35, two: -8.05, three: -4.05, four: 0, rustandy: -9.95 };

/** The axis of the 2007 building, midway between the two halves of its roof in the scan. */
export const axis = 631.77;
export const flip = (x: number) => 2 * axis - x;

const upperTrim: Trim = { mat: "lime", side: 0.27, head: 0.62, crown: true, proud: 0.12, foot: 0.1 };
const lowTrim: Trim = { mat: "lime", side: 0.25, head: 0.25, proud: 0.12 };

const upper = (a: number, w = 1.18): Opening => ({ a, w, y0: 0.57, y1: 2.9, cols: 2, rows: 4, trim: { ...upperTrim, sill: 0.1 } });
const middle = (a: number, w = 1.18): Opening => ({ a, w, y0: -3.18, y1: -1.53, cols: 2, rows: 3, trim: lowTrim });
const low = (a: number, w = 1.18): Opening => ({ a, w, y0: -7.22, y1: -5.52, cols: 2, rows: 3, trim: lowTrim });

/** West half of the 2007 building. The east half mirrors it. */
export const koelbel = {
  bay: [619.75, 622.57, 625.43].flatMap((a): Opening[] => [
    upper(a),
    { a, w: 1.18, y0: -7.36, y1: -1.56, cols: 2, rows: [-2.14, -2.72, -3.3, -5.65, -6.22, -6.79], panels: [[-5.09, -3.9]], boxed: "slate", trim: { ...lowTrim, foot: 0.05 } },
  ]),
  wing: [610.36, 613.19, 616].flatMap((a) => [upper(a), middle(a), low(a)]),
  flank: [
    ...[352.6, 356.1, 364.05, 367.5].flatMap((a) => [upper(a), middle(a)]),
    { a: 360, w: 1.75, y0: -3.05, y1: 2.88, cols: 3, rows: [2.28, 1.68, 1.08, -1.75, -2.4], panels: [[-1.2, 0.32]], trim: upperTrim } as Opening,
  ],
  north: [610.5, 613.3].map((a) => upper(a)),
  baySide: [{ a: 372.75, w: 1.2, y0: 1.5, y1: 3.0, cols: 2, rows: 3, trim: lowTrim }] as Opening[],
  blockSide: [{ a: 347.4, w: 1.2, y0: 1.8, y1: 2.85, cols: 2, rows: 2, trim: lowTrim }] as Opening[],
  bayInner: [{ ...upper(373, 0.95) }],
  recess: [
    { a: axis, w: 1.8, y0: 0.06, y1: 3.72, round: true, fan: true, cols: 4, rows: [0.75, 1.45, 2.82, 3.27, 3.72], trim: { mat: "lime", side: 0.34, head: 0.34, proud: 0.14 }, set: 0.24 },
    upper(628.65, 1.05),
    upper(flip(628.65), 1.05),
  ] as Opening[],
  /** Behind the columns. The door leaves are drawn by hand. */
  entry: [
    { a: axis, w: 1.95, y0: floors.two, y1: -1.95, cols: 4, rows: [-2.5, -3.05], panels: [[-5.35, -3.65]], trim: null, set: 0.3, lining: "lime" },
    ...[629.05, flip(629.05)].flatMap((a): Opening[] => [
      { a, w: 0.72, y0: -3.7, y1: -1.95, cols: 1, rows: 3, trim: { ...lowTrim, side: 0.2, head: 0.2 } },
      { a, w: 0.72, y0: -7.45, y1: -5.75, cols: 1, rows: 3, trim: { ...lowTrim, side: 0.2, head: 0.2 } },
    ]),
  ] as Opening[],
  terraceWest: [353.2, 356.4, 360.2, 364.2, 367.4].map((a): Opening => ({ ...low(a, a === 360.2 ? 1.75 : 1.2), cols: a === 360.2 ? 3 : 2 })),
  terraceEast: [
    ...[352.55, 356, 364.05, 367.5].map((a) => low(a)),
    { a: 360, w: 1.75, y0: -12.35, y1: -5.5, cols: 3, rows: [-6.1, -6.7, -10.3], panels: [[-9.85, -7.2]], trim: { ...lowTrim, foot: 0 } } as Opening,
    ...[352.55, 356].map((a): Opening => ({ a, w: 1.18, y0: -11.55, y1: -9.98, cols: 2, rows: 3, trim: lowTrim })),
  ],
  terraceEnd: [{ ...low(604.95, 1.85), cols: 3 }],
};

const slot = (a: number, w: number, y0: number, y1: number): Opening => ({ a, w, y0, y1, set: 0.45, cols: 1, rows: 1, trim: null, sash: 0.05 });
export const wing = {
  /** Glass only: `splayed` in wing.ts cuts the wider hole in the wall. Four photographs agree on a 3.15 m module. */
  westUpper: [282.95, 286.05, 289.5, 292.6].map((a) => slot(a, 0.8, -3.5, -1.62)),
  westWide: [0, 1, 2, 3, 4].map((i): Opening => ({ ...slot(304.78 + 6.3 * i, 2.95, -3.53, -1.62), cols: 3 })),
  westLower: [282.85, 285.9, 289.27, ...Array.from({ length: 12 }, (_, i) => 302.86 + 3.13 * i)].map((a) => ({ ...slot(a, 0.92, -7.5, -5.88), set: 0.3 })),
  eastUpper: [283.2, 286.3, 289.6, 292.7, ...Array.from({ length: 12 }, (_, i) => 303.1 + 3.12 * i)].map((a) => slot(a, 0.8, -3.5, -1.62)),
  eastLower: [
    ...[283.5, 286.7, 296.4, 299.4, 309.1, 312.2, 321.8, 324.9, 334.6, 337.8].map((a) => ({ ...slot(a, 0.9, -7.5, -5.88), set: 0.3 })),
    ...[291.5, 304.2, 316.9, 329.8].map((a): Opening => ({ ...slot(a, 3.9, -7.5, -5.88), set: 0.3, cols: 3 })),
  ],
  /** Level 1, in line with the row above. Those from z 321 to 335 look into the sunken plant court: a guess, a tree hides them. */
  eastBase: [
    ...[283.5, 286.7, 296.4, 299.4, 309.1, 312.2, 321.8, 324.9, 334.6, 337.8].map((a) => slot(a, 0.62, -10.7, -9.08)),
    ...[291.5, 304.2, 316.9, 329.8].map((a): Opening => ({ ...slot(a, 1.95, -10.7, -9.08), cols: 2 })),
  ],
  /** Glass doors under the west canopy: two pairs with fixed lights between and beside them. */
  westDoors: [{ a: 297.65, w: 5.5, y0: floors.two, y1: -5.32, set: 0.12, cols: 6, rows: [-5.75], trim: null, lining: "frame", sash: 0.07 }] as Opening[],
  /** Doors at the back of the arched porch: a pair with a glazed grid, and one narrow leaf. */
  northWest: [
    { a: 347.4, w: 1.9, y0: floors.two, y1: -5.4, set: 0.16, cols: 4, rows: [-6.05, -6.7, -7.35], trim: { mat: "lime", side: 0.24, head: 0.24, proud: 0.1, foot: 0 }, sash: 0.08 },
    { a: 349.45, w: 0.8, y0: floors.two, y1: -5.4, set: 0.16, cols: 2, rows: [-6.05, -6.7, -7.35], trim: { mat: "lime", side: 0.24, head: 0.24, proud: 0.1, foot: 0 }, sash: 0.08 },
  ] as Opening[],
  /** Each has a dark panel in the middle, drawn in wing.ts. */
  linkWest: [
    { a: 341.7, w: 3.05, y0: -3.62, y1: -1.76, cols: 1, rows: 3, trim: lowTrim },
    { a: 341.7, w: 3.05, y0: -7.75, y1: -6, cols: 1, rows: 3, trim: lowTrim },
  ] as Opening[],
  linkEast: [
    { a: 342, w: 3, y0: -3.1, y1: -1.45, cols: 4, rows: 3, trim: lowTrim },
    { a: 342, w: 3, y0: -7.1, y1: -5.45, cols: 4, rows: 3, trim: lowTrim },
    { a: 348.15, w: 1.15, y0: -3.1, y1: -1.45, cols: 2, rows: 3, trim: lowTrim },
    { a: 348.15, w: 1.15, y0: -7.1, y1: -5.45, cols: 2, rows: 3, trim: lowTrim },
  ] as Opening[],
};

/** Edges of the five tall lights on the west and east fronts of the Rustandy tower. */
export const tallLights: [number, number][] = [[265.4, 267.1], [268, 269.7], [270, 271.7], [272, 273.7], [274.65, 276.3]];
export const rustandy = {
  tall: tallLights.map(([z0, z1]): Opening => ({ a: (z0 + z1) / 2, w: z1 - z0, y0: -4.95, y1: 3.9, set: 0.3, cols: 2, rows: [0.45, -0.88, -3.38], panels: [[-4.95, -3.92], [3, 3.9]], trim: null, lining: "lime" })),
  sides: [266.2, 275.4].map((a): Opening => ({ a, w: 1.4, y0: -9.3, y1: -5.47, set: 0.3, cols: 2, rows: [-7.35], trim: null, lining: "lime" })),
  doors: { a: 270.8, w: 4.8, y0: floors.rustandy, y1: -7.13, set: 0.55, cols: 1, rows: [-7.75], trim: null, lining: "lime" } as Opening,
  north: [
    { a: 628.25, w: 8.5, y0: -9.25, y1: -5.5, set: 0.25, cols: 8, rows: [-6.4, -8.5], trim: { mat: "lime", side: 0.3, head: 0.3, proud: 0.05 } },
    { a: 636, w: 4, y0: -9.25, y1: -5.5, set: 0.25, cols: 4, rows: [-6.4, -8.5], trim: { mat: "lime", side: 0.3, head: 0.3, proud: 0.05 } },
  ] as Opening[],
  bridgeEast: [241.15, 244.1, 247.1, 250.1, 253.05, 256.05, 259.05].map((a): Opening => ({ a, w: 1.3, y0: -3.45, y1: 3.15, set: 0.25, cols: 2, rows: [2.4, 0.95, -0.95, -2.6], panels: [[-0.75, 0.75]], trim: null })),
  bridgeWestUpper: [238.95, 241.9, 244.85, 247.8, 250.75, 253.7, 256.65, 259.6].map((a): Opening => ({ a, w: 1.28, y0: 1.02, y1: 2.95, set: 0.22, cols: 2, rows: 1, trim: { mat: "lime", side: 0.1, head: 0.12, proud: 0.04 } })),
};
