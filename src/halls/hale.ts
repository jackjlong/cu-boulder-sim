import {
  arched, beside, box, dormer, even, flat, gable, hallSite, hip, lamp, loggia, middle, paired, panel, pier, portal, punched, row,
  scanned, serviceDoor, steps, vents, wall, type Base, type Band, type FaceSpec, type Mass, type Pt,
} from "../kit/index.ts";

// Hale Science, 1894. Red sandstone in courses on a base of rough buff blocks, with a grey-brown shingle roof.
// Outline: survey way/46187194. Roof heights: laser scan, 2020. Windows and doors: two photographs of the north front
// (HALE-hale-cu and HALE pano1), with the cameras solved from the scan's gable peaks and tower corners, good to 0.4 m.
// No photograph shows the south, east or west sides. They carry the north side's pattern on, which is a guess.

const floor = 6.3; // scan: ground beside the walls 6.2 to 6.6
/** Scene heights read from the photographs, written above the floor. */
const up = (y: number) => y - floor;

const buff = "buffAshlar", rock = "buffRock", trim = "buff";
const base: Base[] = [{ to: up(10.1), finish: buff, out: 0.09 }];
const course: Band = { y: up(10.0), high: 0.2, out: 0.13, finish: buff };

// Windows.
const low = paired({ w: 1.85, h: 2.4, stone: 0.3, stoneFinish: rock, rows: [2.7, 1], cross: 0.2, surround: null, lintel: { finish: rock, high: 0.35, out: 0.03 }, fill: { kind: "sash", frame: 0.08 } });
const lowOne = punched({ w: 1.0, h: 2.4, rows: [2.7, 1], cross: 0.2, stoneFinish: rock, surround: null, sill: null, lintel: { finish: rock, high: 0.35, out: 0.03 }, fill: { kind: "sash", frame: 0.08 } });
const flatPair = paired({ w: 1.95, h: 2.75, stone: 0.3, rows: [2.7, 1], cross: 0.2, surround: null, lintel: { finish: trim, high: 0.42, horn: 0.02, out: 0.03 }, sill: { finish: trim, high: 0.22 }, stoneFinish: trim, fill: { kind: "sash", frame: 0.08 } });
const flatOne = punched({ w: 1.0, h: 2.75, rows: [2.7, 1], cross: 0.2, surround: null, lintel: { finish: trim, high: 0.42, out: 0.03 }, sill: { finish: trim, high: 0.22 }, stoneFinish: trim, fill: { kind: "sash", frame: 0.08 } });
const round = arched({ w: 0.78, h: 2.25, surround: { finish: trim, wide: 0.11, out: 0.03 }, sill: { finish: trim, high: 0.2 } });
const roundOne = arched({ w: 1.0, h: 2.4, surround: { finish: trim, wide: 0.36, out: 0.04, stones: 9 }, sill: { finish: trim, high: 0.2 } });
/** The big arches over each pair on the second floor. */
const relieving = arched({ w: 2.34, h: 1.5, relief: true, surround: { finish: trim, wide: 0.44, out: 0.07, stones: 13 } });
const attic = arched({ w: 0.62, h: 1.8, surround: { finish: trim, wide: 0.13, out: 0.04 }, sill: { finish: trim, high: 0.16 } });
/** The stone across the top of each gable. */
const peak = panel({ w: 1.9, h: 0.36, deep: 0.01, fill: { kind: "blind", finish: trim } });

/** Front of a gabled bay: 8.1 m wide with two pairs on every floor. */
const bay: FaceSpec["rows"] = [
  row(up(6.8), middle(-1.62, 1.62), low),
  row(up(11.3), middle(-1.62, 1.62), flatPair),
  row(up(15.8), middle(-2.12, -1.12, 1.12, 2.12), round),
  row(up(17.45), middle(-1.62, 1.62), relieving),
  row(up(20.35), middle(-0.46, 0.46), attic),
  row(up(23.55), middle(), peak),
];
const impost: Band = { y: up(17.2), high: 0.3, out: 0.05, finish: trim };

const gabled = (name: string, west: number, east: number, north: number, south: number): Mass => ({
  name, outline: box(west, east, north, south), bases: base, bands: [course],
  // Scan: ridge 25.6 and eaves 21.1, stone gable ends up to 25.8.
  roof: gable({ eave: 21.1, ridge: 25.6, along: "n", cover: "shingle", over: 0.15, gutter: null, caps: "metal", raised: { up: 0.28, coping: trim, thick: 0.4, high: 0.14, out: 0.08 } }),
  faces: [{ on: ["n", "s"], rows: bay, bands: [course, impost] }],
});

/** Recesses between the bays and the tower, two single windows on every floor. */
const recess = (...at: [number, number][]) => [
  row(up(6.8), beside(...at), lowOne),
  row(up(11.3), beside(...at), flatOne),
  row(up(15.5), beside(...at), roundOne),
];

// Wings of two storeys. Scan: parapet 16.4, roof strip 15.6, a low gable inside it with its ridge at 19.5.
const wing = (name: string, west: number, east: number, north: number, south: number, out: "e" | "w"): Mass[] => {
  const rows = (count: number) => [row(up(6.6), even(count, 0.5, 0.5), low), row(up(10.95), even(count, 0.5, 0.5), flatPair)];
  return [
    {
      name, outline: box(west, east, north, south), bases: base,
      roof: flat({ y: 15.6, parapet: 0.8, coping: trim }),
      bands: [course, { y: up(14.2), high: 0.32, out: 0.03, finish: trim }],
      faces: [{ on: ["n", "s"], rows: rows(5) }, { on: out, rows: rows(4) }],
    },
    {
      name: name + " roof", outline: box(west + (out === "w" ? 0.3 : 0), east - (out === "e" ? 0.3 : 0), -62.1, -51.9), foot: 15.3,
      roof: gable({ eave: 15.5, ridge: 19.5, along: "e", cover: "shingle", over: 0.1, gutter: null, caps: "metal", raised: { up: 0.2, coping: trim } }),
    },
  ];
};

// Tower. Scan: corner piers 23.65, middle piers 25.2, their roofs 27, the peak 29.3 at (-350.1, -66.6).
const [tw, te, tn, ts] = [-353.39, -346.8, -70.4, -62.9];
const mx = (tw + te) / 2, mz = (tn + ts) / 2;
const tall2 = paired({ w: 2.1, h: 2.15, stone: 0.36, stoneFinish: trim, surround: { finish: trim, wide: 0.06, head: 0.42, out: 0.02 }, sill: { finish: trim, high: 0.2 }, fill: { kind: "sash", hung: true, frame: 0.08 } });
/** Inside corners of the porch: a door to each stair. Its floor is a metre below the wall the columns stand on. */
const stairDoor = portal({ w: 1.5, h: 3.1, head: "flat", surround: null, lintel: { finish: rock, high: 0.5, horn: 0.3 }, room: { deep: 1.3, walls: buff, ceiling: "boarding", back: [] } });
const tower: Mass[] = [
  {
    name: "tower", outline: box(tw, te, tn, ts),
    roof: hip({ eave: 22.95, pitch: 62.5, cover: "shingle", over: 0.02, thick: 0.1, edge: trim, gutter: null, caps: "steel" }),
    bases: [{ to: up(14.0), finish: buff, out: 0.09 }],
    bands: [
      { y: up(13.85), high: 0.2, out: 0.16, finish: buff }, { y: up(16.5), high: 0.17, out: 0.06, finish: trim }, { y: up(18.98), high: 0.42, out: 0.03, finish: trim },
      { y: up(20.1), high: 0.62, out: 0.09, finish: buff }, { y: up(22.45), high: 0.42, out: 0.05, finish: trim },
    ],
    faces: [
      { on: "all", rows: [row(up(10.95), middle(1.6), flatOne), row(up(16.75), middle(0), tall2)] },
      {
        on: "n",
        rows: [
          row(up(5.85), beside([-350.1, tn]), portal({
            w: 2.8, h: 3.1, surround: { finish: rock, wide: 0.85, out: 0.05, stones: 15 },
            room: { deep: 1.3, walls: buff, back: [{ at: 1.4, put: arched({ w: 1.85, h: 2.6, deep: 0.15, surround: { finish: buff, wide: 0.1 }, sill: null, fill: { kind: "doors", style: "panelled" } }) }] },
          })),
          row(up(10.45), middle(), loggia({
            w: 1.2, h: 2.65, bays: 3, pier: 0.4, deep: 2.4, columns: { radius: 0.2, finish: trim, base: 0.14, capital: 0.24 }, sill: { finish: rock, high: 0.2, out: 0.08 },
            room: { walls: "redAshlar", ceiling: "wood", back: [{ at: 0.7, put: serviceDoor({ w: 1, h: 2.2 }) }, { at: 3.3, put: punched({ w: 1.2, h: 2.1, fill: { kind: "blind", finish: "dark" } }) }] },
          })),
          row(up(14.7), middle(), panel({ fill: { kind: "blind", finish: trim, panel: true }, w: 2.65, h: 0.85, deep: 0.04 })),
          row(up(16.75), middle(), tall2),
        ],
      },
      { on: ["e", "w"], rows: [row(up(9.3), beside([0, -68.45]), stairDoor), row(up(14.2), middle(), paired({ stoneFinish: trim, w: 1.7, h: 1.9, sill: { finish: trim }, surround: { finish: trim, wide: 0.1, out: 0.02 } })), row(up(17.0), middle(), paired({ stoneFinish: trim, w: 1.7, h: 1.7, sill: { finish: trim }, surround: { finish: trim, wide: 0.1, out: 0.02 } }))] },
    ],
  },
  // A pavilion on each side of the tower top breaks through its roof.
  ...([["n", mx, tn + 1.6, 3.3], ["e", te - 1.6, mz, 3.1], ["w", tw + 1.6, mz, 3.1]] as const).map(([way, x, z, wide]): Mass => ({
    name: `tower ${way} pavilion`, foot: 20.72,
    outline: way === "n" ? box(x - wide / 2, x + wide / 2, tn - 0.08, z + 1.6) : way === "e" ? box(x - 1.6, te + 0.08, z - wide / 2, z + wide / 2) : box(tw - 0.08, x + 1.6, z - wide / 2, z + wide / 2),
    roof: hip({ eave: 24.7, pitch: 61, cover: "shingle", over: 0.04, thick: 0.1, edge: trim, gutter: null, caps: "steel" }),
    bands: [{ y: up(24.45), high: 0.2, out: 0.05, finish: trim }],
    faces: [{ on: way, rows: [row(up(21.35), middle(), paired({ w: 1.66, h: 1.3, stone: 0.2, stoneFinish: trim, surround: { finish: trim, wide: 0.12, out: 0.03 }, sill: { finish: trim } })), row(up(22.95), middle(-0.46, 0.46), arched({ w: 0.73, h: 1.2, surround: { finish: trim, wide: 0.1, out: 0.03 }, sill: null }))] }],
  })),
];

const corners = (w: number, e: number, n: number, s: number, d: number): Pt[] => [[w + d, n + d], [e - d, n + d], [e - d, s - d], [w + d, s - d]];

// The outside stairs run both ways from the porch, turn north at a landing and reach the walk.
// Scan: porch 9.3, landing 7.5, walk 6.2. Widths from the scan's cheek walls, 0.5 m cells.
const stairs = ([-1, 1] as const).flatMap((s) => {
  const at = (d: number) => mx + s * d;
  return [
    steps({ at: [at(3.3), -68.45], faces: s > 0 ? "e" : "w", wide: 2.0, top: 9.3, landing: 0.35, bottom: 7.5, tread: 0.29, finish: "panels", cheeks: { finish: buff, cap: rock, high: 0.55, wide: 0.4 }, rails: null }),
    steps({ at: [at(7.35), -67.35], faces: "n", wide: 1.75, top: 7.5, landing: 2.3, bottom: 6.2, tread: 0.33, finish: "panels", cheeks: { finish: buff, cap: rock, high: 0.75, wide: 0.4 }, rails: "sides" }),
    wall({ from: [at(6.4), -67.15], to: [at(8.6), -67.15], thick: 0.4, top: 8.4, finish: buff, cap: rock }),
    steps({ at: [at(7.35), -73.4], faces: "n", wide: 2.6, top: 6.25, landing: 0.4, tread: 0.34, finish: "panels", cheeks: null, rails: "sides" }),
    lamp({ at: [at(5.4), -71.2], style: "gooseneck", faces: "n", high: 3.9 }),
  ];
});

export const hale = hallSite(
  {
    name: "Hale Science",
    floor,
    walls: "redAshlar",
    masses: [
      ...tower,
      gabled("west bay", -365.58, -357.48, -66.2, -48.07),
      gabled("east bay", -342.9, -334.45, -66.33, -48.13),
      {
        // Scan: eaves 19.3, 47 degrees up to a flat top at 24.3.
        name: "middle", outline: box(-361.5, -338.7, -64.67, -48.67), bases: base, bands: [course],
        roof: scanned([[-350, 19.35, -64.67, 47, 0], [-350, 19.35, -48.67, 47, 180]], { flatAt: 24.25, cover: "shingle", over: 0.35, overRake: 0, thick: 0.18, caps: null, pipes: [[0, 6.25], [0, 16.55]] }),
        faces: [
          { on: "n", rows: recess([-354.3, 0], [-356.25, 0], [-345.9, 0], [-343.95, 0]) },
          { on: "s", rows: [...recess([-356.2, 0], [-354.2, 0], [-346, 0], [-344, 0]), ...recess([-351.6, 0], [-350.1, 0], [-348.6, 0]).slice(1)] },
        ],
      },
      ...wing("west wing", -381.24, -365.3, -64.69, -49.1, "w"),
      ...wing("east wing", -334.7, -319.21, -65.0, -49.48, "e"),
      // Stone dormers in the recesses. Scan: peaks 23.8 at x -355.3 and -344.3. Behind on the south is a guess.
      ...([[-355.3, -64.72, "n"], [-344.6, -64.72, "n"], [-355.3, -48.62, "s"], [-344.8, -48.62, "s"]] as const).map(([x, z, way]) =>
        dormer({
          at: [x, z], faces: way, wide: 1.75, deep: 3.6, foot: 19.2, sill: 20.0, eave: 21.9, walls: "redAshlar", side: trim,
          roof: gable({ eave: 21.7, pitch: 63, along: "n", cover: "shingle", over: 0.03, gutter: null, caps: "metal", raised: { up: 0.22, coping: trim, thick: 0.25, out: 0.04 } }),
          put: arched({ w: 0.8, h: 2.0, deep: 0.15, surround: { finish: trim, wide: 0.38, head: 0.3 }, fill: { kind: "sash", transom: 0.3 } }),
        }),
      ),
      {
        // Scan: 10.8 at the sides and 12.2 on the middle line.
        name: "south porch", outline: box(-352.6, -347.79, -49, -44.59), walls: buff,
        roof: gable({ eave: 10.7, ridge: 12.2, along: "n", cover: "shingle", over: 0.1, gutter: null, caps: null, raised: { up: 0.2, coping: buff } }),
        faces: [
          { on: "s", rows: [row(up(6.55), beside([-350.17, 0]), portal({ w: 2.2, h: 3.0, surround: { finish: rock, wide: 0.6, stones: 11 }, room: { deep: 1.1, walls: buff } }))] },
          { on: ["e", "w"], rows: [row(up(7.6), middle(), punched({ w: 0.9, h: 1.8, surround: null }))] },
        ],
      },
      // Plant rooms on the flat top.
      ...([[-356.4, -58.9, 26.3], [-349.9, -59.4, 26.1], [-343.9, -59.0, 26.3]] as const).map(([x, z, top]): Mass => ({
        name: "plant room", outline: box(x - 3, x + 3, z - 1.5, z + 1.5), foot: 24, walls: "metal", roof: flat({ y: top - 0.1, parapet: 0.1, coping: "metal" }),
      })),
    ],
    parts: [
      pier({ at: corners(tw - 0.06, te + 0.06, tn - 0.06, ts + 0.06, 0.32), size: 0.66, finish: trim, foot: 20.72, top: 23.65 }),
      pier({ at: [[mx - 1.55, tn], [mx + 1.55, tn], [te, mz - 1.45], [te, mz + 1.45], [tw, mz - 1.45], [tw, mz + 1.45]], size: 0.42, finish: trim, foot: 20.72, top: 25.2, flutes: 2 }),
      pier({ at: [...corners(-365.62, -357.44, -66.24, -48.03, 0.28), ...corners(-342.94, -334.41, -66.37, -48.09, 0.28)], size: 0.58, finish: trim, foot: 17.2, top: 21.4 }),
      vents({ at: [[-361.5, -61.5], [-361.5, -51.5], [-338.7, -61.5], [-338.7, -51.5]], y: 25.5, high: 0.8, radius: 0.2, finish: "metal" }),
      vents({ at: [[mx, mz]], y: 29.2, high: 1.5, radius: 0.035, finish: "metal" }),
      ...stairs,
      steps({ at: [-350.17, -44.59], faces: "s", wide: 2.6, top: 6.55, landing: 0.9, finish: "concrete", cheeks: null }),
    ],
  },
  { footprints: ["Hale Science"], clear: [[-363, -338, -49, -9], [-363, -338, -99, -65]] },
);
