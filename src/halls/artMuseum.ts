import {
  block, blocks, box, columns, even, facing, flat, hallSite, open, paired, panel, plant, punched, row, scanned, storefront,
  type At, type Mass, type Opening, type Part, type Pt, type Row, type Vec,
} from "../kit/index.ts";
import { letters } from "./parts/south.ts";

// CU Art Museum, 2010. Lyons sandstone in long thin courses over sawn stone panels, a glass corner under the south-west tower
// and small square windows in one line at 10 m. It shares the bridge with the Visual Arts Complex and a wall with ATLAS.
// Outline: survey way/293930527. Roofs: laser scan, 2020. South and west fronts: the architect's photograph 2065_e01
// (kmwarch.com), camera solved so that the window heights agree to about 0.1 m, and 2065_e04 for the corner. The north-west
// corner: 2065_e11. No photograph shows the east side or the north wall: they are a GUESS that repeats the south.

const floor = 0; // Every height is a scene height. The plaza is at -1.2.
const [E, N, S] = [101.35, 143.6, 173.3];
/** The west wall leans in toward the north. A point on it, so many metres south of its north end at the bridge. */
const westFoot: Pt = [59.5, 152.9], westEnd: Pt = [62.3, S];
const westLong = Math.hypot(westEnd[0] - westFoot[0], westEnd[1] - westFoot[1]);
const west = (d: number, inward = 0): Pt => {
  const x = (westEnd[0] - westFoot[0]) / westLong, z = (westEnd[1] - westFoot[1]) / westLong;
  return [westFoot[0] + x * d + z * inward, westFoot[1] + z * d - x * inward];
};

/** Sawn stone in large slabs of two shades, with open joints. */
const sawn = blocks({
  high: 0.62, long: 1.55, gap: 0.014, rough: 0.05, vary: 0.05, broken: true, joint: [0.27, 0.22, 0.15],
  mix: [{ color: [0.6, 0.51, 0.385], share: 7 }, { color: [0.49, 0.4, 0.285], share: 1 }],
});

const tiles = { over: 0.1, overRake: 0.04, gutter: "copper", edge: "copper", thick: 0.14 } as const;
const frame = { wide: 0.24, out: 0.03, foot: true } as const;
const light = { kind: "sash", frame: 0.06, lights: [2, 1], upper: [2, 1], transom: 0.38, bar: 0.05 } as const;
const small: Opening = punched({ w: 1.0, h: 1.82, deep: 0.24, surround: frame, sill: null, fill: light });
const wider: Opening = { ...small, w: 1.25 };
const high = 10.27; // the sills of that line
/** A tall sunk panel of sawn stone in a limestone frame. */
const tall: Opening = panel({ w: 2.2, h: 6.65, deep: 0.07, surround: { wide: 0.2, head: 0.3, out: 0.03, foot: true }, fill: { kind: "blind", finish: sawn } });

const put = (points: readonly number[], from: number): At => () => points.map((p) => p - from);
const run = (from: number, step: number, count: number) => Array.from({ length: count }, (_, i) => from + i * step);
const southLights = run(67.65, 3.08, 11), southPanels = run(74.05, 4.6, 6);

const pane = (cols: number): Opening["fill"] => ({ kind: "sash", frame: 0.05, lights: [cols, 1] });
const slot = (w: number, h: number): Opening => punched({ w, h, deep: 0.45, surround: null, sill: null, fill: { kind: "sash", frame: 0.06, lights: [1, 1], transom: 0.36 } });

/** The outline of the ground floor: the south-west corner stands back behind its glass. */
const cut = { from: 16.6, back: 1, z: 171.6, x: 66.2 };
const lowerFoot: Pt[] = [west(-0.4), [80, 152.5], [80, S], [cut.x, S], [cut.x, cut.z], [west(cut.from + 2, cut.back)[0], cut.z], west(cut.from, cut.back), west(cut.from)];

/** Panes in the corner of the tower, which has glass on both sides of a thin post. */
const cornerPost: Part = ({ sink }) => {
  const f = facing(62.3, 0, S, 180);
  sink.face("black", [f.at(-0.0, high, 0.006), f.at(0.16, high, 0.006), f.at(0.16, high + 1.82, 0.006), f.at(0, high + 1.82, 0.006)], f.out);
  const p = (d: number, y: number): Vec => { const [x, z] = west(d, -0.006); return [x, y, z]; };
  sink.face("black", [p(westLong - 0.16, high), p(westLong, high), p(westLong, high + 1.82), p(westLong - 0.16, high + 1.82)], [-1, 0, 0]);
};

/** On the west wall, sandstone rises past the foot of the sawn stone toward the bridge. */
const wedge: Part = ({ sink }) => {
  const line = (d: number, y: number, out = 0.035): Vec => { const [x, z] = west(d, -out); return [x, y, z]; };
  sink.face("sandstoneThin", [line(-0.35, 0.15), line(3.35, 0.15), line(3.35, 2.95), line(2.75, 2.95), line(-0.35, 4.55)], [-1, 0, 0]);
  if (sink.far) return;
  for (const [a, b] of [[[3.35, 0.15], [3.35, 2.95]], [[3.35, 2.95], [2.75, 2.95]], [[2.75, 2.95], [-0.35, 4.55]]] as const)
    sink.face("limestone", [line(...(a as [number, number]), 0), line(...(b as [number, number]), 0), line(...(b as [number, number])), line(...(a as [number, number]))]);
};

const westRows: Row[] = [
  row(high, () => [15.76, 12.27, 8.97, 5.83].map((d) => d + 0.4), wider),
  row(high, () => [2.17 + 0.4], paired({ w: 2.5, h: 1.82, stone: 0.16, deep: 0.24, surround: frame, fill: light })),
  row(high, () => [19.55 + 0.4], { ...wider, w: 1.85, fill: { ...light, lights: [3, 1], upper: [3, 1] } }),
];

export const artMuseum = hallSite(
  {
    name: "CU Art Museum", floor, walls: "sandstoneThin",
    masses: [
      // The south-west tower is a flat roof behind two tall screens that climb to the corner.
      { name: "tower, west screen", outline: [west(12.6, 1.2), west(westLong, 1.2), west(westLong), west(12.6)], foot: 13.2, roof: scanned([[61.8, 16.32, 169.3, 20.3, 0]], { ...tiles, over: 0.02, gutter: null }) },
      { name: "tower, south screen", outline: box(62.32, 70.4, 172.1, S), foot: 13.2, roof: scanned([[66.3, 16.17, 172.7, 21.2, 90]], { ...tiles, over: 0.02, gutter: null }) },
      {
        name: "upper floor, west", outline: [west(-0.4), [68, 152.5], [68, 166], [70.4, 166], [70.4, S], [62.3, S]], foot: 8, soffit: "limestone", bands: [{ y: 8, high: 0.36, out: 0.03 }],
        roof: flat({ y: 13.2, parapet: 0.05, coping: "limestone" }),
        faces: [
          { on: 5, rows: westRows },
          { on: 4, rows: [row(high, () => [1.5], { ...small, w: 2.6, fill: { ...light, lights: [4, 1], upper: [4, 1] } }), row(high, put(southLights.slice(0, 1), 62.3), small)] },
        ],
      },
      {
        name: "west eave", outline: [west(-0.4, 4), west(12.6, 4), west(12.6), west(-0.4)], foot: 13, roof: scanned([[61.58, 13.75, 157.9, 18.3, 261.2]], { ...tiles, over: 0.2 }),
      },
      {
        name: "ground floor, west", outline: lowerFoot, walls: sawn, roof: flat({ y: 8.02 }), bases: [{ to: 0.1, finish: "limestone", out: 0.02 }],
        faces: [
          {
            on: 7, // the west wall, from the bridge to the glass
            rows: [
              row(-1.15, () => [8.62 + 0.4, 10.3 + 0.4], slot(1.1, 9.1)), row(2.95, () => [2.62 + 0.4], slot(1.0, 5.05)),
            ],
          },
          { on: 5, rows: [row(-1.15, (l) => [l / 2], storefront({ w: 2.0, h: 9.1, cols: 4, rows: [3.6, 2.6, 2.9], stone: 0.07, cross: 0.14, deep: 0.05, fill: pane(1) }))] },
          { on: 4, rows: [row(-1.15, (l) => [l / 2], storefront({ w: 2.9, h: 9.1, cols: 6, rows: [3.6, 2.6, 2.9], stone: 0.07, cross: 0.14, deep: 0.05, fill: pane(1) }))] },
        ],
      },
      // Everything north of the bridge, and the theatre roof that runs on from ATLAS.
      { name: "north-west corner", outline: [[57.6, 141.28], [67.5, 141.28], [67.5, 153.2], west(0.3), [59.15, 148.39]], roof: flat({ y: 13.35, parapet: 1.2, wall: 1.1 }),
        // Photograph 2065_e11, from the north under the bridge.
        faces: [{ on: 0, rows: [row(high, () => [2.1], wider), row(0.3, () => [2.75], { ...tall, w: 2.6, h: 7.7 })] }] },
      {
        name: "high roof", outline: box(67.3, 83.1, 141.25, 165.7), foot: 12, walls: "limestone",
        roof: scanned([[70, 17.75, 153.21, 21.6, 270], [79.82, 17.71, 153.66, 21.9, 90]], { ...tiles, over: 0.3, flatAt: 18.55 }),
      },
      {
        // The lower half of the south wall in one piece, since its panels run on under both roofs.
        name: "south wall", outline: box(70.2, E, 170, S), bases: [{ to: 0.32, finish: "limestone", out: 0.03 }], roof: open(9.9),
        faces: [{ on: 2, rows: [row(1.4, put(southPanels, 70.2), tall)] }],
      },
      {
        name: "south range", outline: box(70.2, 92, 169.3, S), foot: 9, roof: scanned([[80.74, 13.63, 171.56, 19.2, 180]], { ...tiles, over: 0.2, spouts: [[2, 0.9], [2, 20.6]] }),
        faces: [{ on: 2, rows: [row(high, put(southLights.slice(1, 8), 70.2), small)] }],
      },
      {
        name: "south-east tower", outline: box(91.7, E, 165.2, S), bases: [{ to: 0.32, finish: "limestone", out: 0.03 }], roof: scanned([[97.06, 15.38, 169.41, 22.2, 90], [92.53, 16.1, 169.11, 18.2, 270]], tiles),
        faces: [{ on: 2, rows: [row(high, put(southLights.slice(8), 91.7), small)] }, { on: 1, rows: [row(high, even(2), small), row(1.4, even(1), tall)] }],
      },
      {
        name: "north-east tower", outline: box(91.6, E, N, 151.7), bases: [{ to: 0.32, finish: "limestone", out: 0.03 }], roof: scanned([[97.16, 15.33, 147.04, 22.2, 90], [92.53, 16.08, 147.25, 19.1, 270]], tiles),
        faces: [{ on: 1, rows: [row(high, even(2), small), row(1.4, even(1), tall)] }],
      },
      {
        name: "east range", outline: box(94, 99.25, 151.5, 165.4), foot: 8, roof: scanned([[97.13, 13.51, 158.2, 24.1, 90]], { ...tiles, over: 0.15 }),
        faces: [{ on: 1, rows: [row(high, even(4), small)] }],
      },
      { name: "east shelf", outline: box(94, E, 151.5, 165.4), roof: flat({ y: 8.55, parapet: 0.15, coping: "limestone" }), bases: [{ to: 0.32, finish: "limestone", out: 0.03 }], faces: [{ on: 1, rows: [row(1.4, even(3), { ...tall, h: 5.9 })] }] },
      {
        name: "north wall", outline: box(82.9, 92, N, 150), roof: flat({ y: 13.35, parapet: 1.15, wall: 0.8 }),
      },
      { name: "flat roof", outline: box(66, 96, 149.5, 171), foot: 11, roof: flat({ y: 13.29 }) },
    ].map((mass) => mass as Mass),
    parts: [
      cornerPost, wedge,
      columns({ at: [[63.05, 172.62]], foot: -1.6, top: 8.02, radius: 0.36, base: 0, capital: 0, finish: "concrete" }),
      ...[["CU", 3.55], ["AM", 2.6]].map(([text, y]) => letters({ text: text as string, at: [67.5, S], faces: "s", y: y as number, high: 0.72, wide: 1.6, finish: "limestone", tone: [0.5, 0.42, 0.32], stroke: 0.09, out: 0.012 })),
      ({ sink }) => {
        // The limestone frame round the panel wall beside the glass.
        const f = facing(68.75, 0, S, 180);
        for (const [a, b] of [[-2.55, -2.3], [2.4, 2.65]]) block(sink, "limestone", f, [a, b], [0.1, 8], [0, 0.03], { bottom: false });
      },
      ...[153, 158.3, 163.3].map((z) => plant({ at: [88.8, z], y: 13.29, size: [1.6, 0.85, 3.4], finish: "metal" })),
    ],
  },
  { footprints: ["CU Art Museum"] },
);
