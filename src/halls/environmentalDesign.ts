import {
  beside, box, even, every, glassDoors, hallSite, flat, open, plant, punched, railing, ribbon, row, serviceDoor,
  type FaceSpec, type Mass, type Opening, type Part, type Pt, type Row,
} from "../kit/index.ts";
import { slab, under } from "./parts/south.ts";

// Environmental Design, the old bookstore and post office on 18th Street: a stone ground floor, a storey of pale panels
// between tall steel windows, a band of glass under the eaves, and a square tower at each end of the street side.
// Outline: survey, way 46371958. Roofs: laser scan, 2020. West side and south tower: photograph ENVD-west-and-south, camera
// solved to about 0.2 m. The north tower mirrors the south one. The north, south and east sides repeat the west one: GUESS.

const floor = 0; // Every height is a scene height. The ground runs from -2.4 in the north to -0.9 at the south tower.
const [W, E, N, S] = [124.9, 152.8, 165.2, 214.4];
const half = 5.0;

const steel = { kind: "sash", frame: 0.06, finish: "black" } as const;
const upper: Opening = punched({ w: 1.6, h: 2.95, deep: 0.24, surround: null, sill: null, fill: { ...steel, lights: [3, 5] } });
const lower: Opening = punched({ w: 1.5, h: 2.7, deep: 0.22, surround: { finish: "brick", wide: 0.13, out: 0.015 }, sill: { finish: "brick", high: 0.3, horn: 0.13, out: 0.02 }, fill: { ...steel, lights: [3, 5] } });
const slit: Opening = punched({ w: 0.46, h: 1.5, deep: 0.24, surround: { finish: "brick", wide: 0.1, out: 0.012 }, sill: { finish: "brick", high: 0.12, horn: 0.1, out: 0.03 }, fill: { ...steel, lights: [1, 3] } });

/** Middles of the bays, 3.08 m apart, along the west and east sides. */
const bays = Array.from({ length: 15 }, (_, i) => 189.8 + (i - 7) * 3.08);
const crossW = Array.from({ length: 6 }, (_, i) => 142.7 + (i - 2.5) * 3.08);
const onLong: Row["at"] = beside(...bays.map((z): Pt => [W, z])), onShort: Row["at"] = beside(...crossW.map((x): Pt => [x, N]));
const all = (put: Opening, y: number): FaceSpec[] => [{ on: [1, 3], rows: [row(y, onLong, put)] }, { on: [0, 2], rows: [row(y, onShort, put)] }];
const glassBand = (count: number): Opening =>
  ribbon({ w: count * 1.35, h: 1.34, cols: count, stone: 0.05, stoneFinish: "black", deep: 0.16, surround: null, sill: { finish: "limestone", high: 0.08, horn: 0, out: 0.05 }, fill: { kind: "sash", frame: 0.045, finish: "black", lights: [1, 1] } });

const block = box(W, E, N, S);
const main: Mass[] = [
  { name: "ground floor", outline: block, roof: open(3.62), faces: all(lower, -0.18) },
  { name: "panel storey", outline: block, foot: 3.62, walls: "limestone", roof: open(6.95), bands: [{ y: 3.62, high: 0.12, out: 0.05, finish: "limestone" }], faces: all(upper, 3.76) },
  under("top storey", block, [[125.81, 10, 188.05, 23.6, 270], [151.22, 9.96, 192.29, 23.5, 90], [138.9, 10.09, 213, 24.6, 180], [138.83, 10.05, 166.65, 25, 0]], {
    foot: 6.95, walls: "brick", flatAt: 10.55, edges: { over: 0.24, edge: "limestone", gutter: "limestone" },
    faces: [{ on: [1, 3], rows: [row(7.84, (l) => [l / 2], glassBand(36))] }, { on: [0, 2], rows: [row(7.84, onMiddle(142.7), glassBand(14))] }],
  }),
  // A shelf of tile over the pale panels.
  under("tile shelf, west", box(W - 0.3, W + 0.2, N, S), [[W - 0.3, 7.08, 190, 38, 270]], { foot: 6.93, walls: "brick", soffit: "brick", edges: { over: 0.04, overRake: 0, gutter: null, thick: 0.08, edge: "clay" } }),
  under("tile shelf, east", box(E - 0.2, E + 0.3, N, S), [[E + 0.3, 7.08, 190, 38, 90]], { foot: 6.93, walls: "brick", soffit: "brick", edges: { over: 0.04, overRake: 0, gutter: null, thick: 0.08, edge: "clay" } }),
];
function onMiddle(x: number): Row["at"] {
  return beside([x, N]);
}

/** Tower: stone, a soldier course of brick, and an arcade of brick corbels under the eaves. */
const tower = (which: "south" | "north"): Mass[] => {
  const s = which === "south", o = s ? box(124.84, 132.35, S, 219.15) : box(124.75, 132.18, 160.35, N + 0.1);
  const planes = s
    ? [[128.85, 11.04, 217.4, 21.8, 180], [128.12, 10.75, 214.53, 24.7, 0], [124.6, 10.62, 216.07, 21.5, 270], [132.7, 10.62, 216.07, 21.5, 90]] as const
    : [[128.16, 11.13, 162.43, 22.2, 0], [128.39, 10.68, 165.23, 24.4, 180], [124.6, 10.62, 163.91, 21.5, 270], [132.5, 10.62, 163.91, 21.5, 90]] as const;
  const end = s ? 2 : 0;
  // Three slits on the end, one over the door on the street side.
  const three = beside([127.6, 0], [128.8, 0], [130, 0]);
  const arch: Opening = { w: 0.42, h: 0.58, head: "round", rise: 0.2, deep: 0.09, surround: null, sill: null, fill: { kind: "blind", finish: "sandstoneThin" } };
  return [
    under(which + " tower, corbels", o.map(([x, z]): Pt => [x + (x < 128 ? -0.07 : 0.07), z + (z < (s ? 216 : 162) ? -0.07 : 0.07)]), planes, {
      foot: 9.62, walls: "brick", soffit: "brick", edges: { over: 0.2, edge: "limestone", gutter: "limestone" },
      faces: [{ on: [0, 1, 2, 3], rows: [{ ...row(9.64, every(0.58, 0.32), arch), far: false }] }],
    }),
    {
      name: which + " tower", outline: o, roof: open(9.7), bands: [{ y: 7.66, high: 0.46, out: 0.03, finish: "brick" }],
      faces: [
        { on: 3, rows: [
          row(8.18, (l) => [s ? l - 2.75 : 2.75], slit),
          row(s ? -1.0 : -2.2, (l) => [s ? l - 2.6 : 2.6], glassDoors({ w: 1.5, h: s ? 2.85 : 3.0, deep: 0.35, surround: null, doors: { finish: "black", leaves: 2, leaf: 2.1 } })),
        ] },
        { on: end, rows: [row(8.18, three, slit)] },
      ],
    },
  ];
};

/** Level grooves in the pale panels between the windows. */
const grooves: Part = ({ sink }) => {
  if (sink.far) return;
  sink.quiet = true;
  sink.tone = [0.5, 0.48, 0.44];
  const edges = [N + 0.12, ...bays.flatMap((z) => [z - 0.8, z + 0.8]), S - 0.12];
  for (const y of [4.3, 4.88, 5.46, 6.04, 6.62])
    for (let i = 0; i < edges.length; i += 2)
      for (const [x, out] of [[W - 0.008, -1], [E + 0.008, 1]] as const) {
        const [a, b] = out < 0 ? [edges[i], edges[i + 1]] : [edges[i + 1], edges[i]];
        sink.face("limestone", [[x, y, a], [x, y, b], [x, y + 0.035, b], [x, y + 0.035, a]], [out, 0, 0]);
      }
  sink.tone = [1, 1, 1];
  sink.quiet = false;
};

/** The kerb and railing of the light well along the street side. The well itself is not cut into the ground. */
const well = (z0: number, z1: number, top: number): Part[] => [
  slab({ at: [122.95, (z0 + z1) / 2], faces: "w", wide: z1 - z0, y: [-2.6, top], deep: 0.2, finish: "concrete", stops: true }),
  railing({ path: [[124.8, top, z1], [122.85, top, z1], [122.85, top, z0], [124.8, top, z0]], high: 0.85 }),
];

export const environmentalDesign = hallSite(
  {
    name: "Environmental Design", floor, walls: "sandstoneThin",
    masses: [
      ...tower("south"), ...tower("north"), ...main,
      // Low additions seen only by the scan. Their walls are a GUESS.
      { name: "east annex", outline: box(152.6, 155, 185.4, 196), roof: flat({ y: 3.05, parapet: 0.1, coping: "metal" }), faces: [{ on: 0, rows: [row(-1.55, (l) => [l / 2], serviceDoor())] }, { on: 1, rows: [row(0, even(3), lower)] }] },
      { name: "north strip", outline: box(133.4, 150.6, 163.1, 165.4), roof: flat({ y: 3, parapet: 0.1, coping: "metal" }), faces: [{ on: 0, rows: [row(-0.2, even(5), { ...lower, h: 2.2 })] }] },
    ],
    parts: [
      grooves, ...well(196, 211.5, -0.85), ...well(168, 184, -1.75),
      ...[[134.4, 190.6], [138.2, 181.6], [138.2, 198.4]].map(([x, z]) => plant({ at: [x, z], y: 10.55, size: [1.8, 0.75, 1.8], finish: "metal" })),
      slab({ at: [124.84, 216.58], faces: "w", wide: 2.1, y: [1.86, 2.18], deep: 0.03, finish: "redAshlar" }),
      slab({ at: [124.9, 213], faces: "w", wide: 2.6, y: [-1.8, -0.62], deep: 2, finish: "concrete", stops: true }),
      slab({ at: [124.9, 218.6], faces: "w", wide: 1.9, y: [-1.6, -0.6], deep: 1.9, finish: "concrete", stops: true }),
    ],
  },
  { footprints: ["Environmental Design"], asDrawn: true },
);
