import {
  arched, box, chimney, even, glassDoors, hallSite, middle, panel, punched, railing, row, scanned, serviceDoor, type Band, type FaceSpec, type Mass, type Opening, type Pt,
} from "../kit/index.ts";

// Balch Fieldhouse, 1937. Roof planes and walls: laser scan, 2020. South gable: two photographs from the plaza (FH-balch, FH-balch-cu),
// scaled by the scan's peak and ground. No photograph shows the north gable or the west side close up. The north repeats the south,
// and the west carries plain windows between piers. Both are guesses.

const floor = -7.3;
const up = (y: number) => y - floor;
const band = (y: number, high = 0.16): Band => ({ y: up(y), high, out: 0.03, finish: "limestone" });
const rough = { finish: "sandstone", wide: 0.6, out: 0.05, stones: 17 } as const;

const great = arched({ w: 3.7, h: 7.9, deep: 0.45, surround: { ...rough, stones: 21 }, sill: { high: 0.22 }, sash: { lights: [7, 12], frame: 0.09, bar: 0.03 } });
const side = arched({ w: 1.95, h: 6.6, deep: 0.45, surround: { ...rough, wide: 0.5 }, sill: { high: 0.2 }, sash: { lights: [4, 12], frame: 0.08, bar: 0.03 } });
const strip: Opening = panel({ w: 1.25, h: 10.3, deep: 0.03, fill: { kind: "blind", finish: "limestone" } });
const shield: Opening = panel({ w: 1.05, h: 1.5, head: "round", rise: 0.52, deep: 0.02, surround: { finish: "limestone", wide: 0.1, out: 0.08, foot: true } });
const sign: Opening = panel({ w: 2, h: 1.15, deep: 0.02, fill: { kind: "blind", finish: "black" } });
const front: FaceSpec["rows"] = [
  row(up(-2.55), middle(), great), row(up(-2.25), middle(-6, 6), side),
  row(0.05, middle(), glassDoors({ w: 3.8, h: 4.3, deep: 0.4, surround: null, doors: { leaves: 4, leaf: 2.5, finish: "black", style: "panelled" } })),
  row(0.05, middle(-6, 6), glassDoors({ w: 2, h: 2.7, deep: 0.4, surround: null, lintel: { finish: "limestone", high: 0.3 }, doors: { leaves: 2, leaf: 2.5, finish: "black", style: "panelled" } })),
  row(0.75, middle(-9, 9), strip), row(up(5.95), middle(), shield), row(up(-3.75), middle(-6, 6), sign),
];

const nave: Pt[] = [
  [240.3, -129.1], [260.6, -129.1], [260.6, -112.5], [268.4, -112.5], [268.4, -54.5], [260.6, -54.5],
  [260.6, -38.7], [240.3, -38.7], [240.3, -54.5], [229.6, -54.5], [229.6, -112.5], [240.3, -112.5],
];
const eaves = { over: 0.55, overRake: 0.35, tails: 0.9 };
const pane = punched({ w: 1.7, h: 3.2, deep: 0.25, surround: null, lintel: { finish: "limestone", high: 0.25 }, sash: { lights: [4, 6], bar: 0.03 } });
const tallEnd = arched({ w: 1.8, h: 5.4, deep: 0.35, surround: { ...rough, wide: 0.45, stones: 13 }, sash: { lights: [4, 10], bar: 0.03 } });

const masses: Mass[] = [
  {
    name: "field house", outline: nave, bands: [band(-4.15)], roof: scanned([[241.02, 4.68, -84.22, 22.5, 269.9], [257.15, 5.45, -82.49, 22.6, 89.9]], eaves),
    faces: [
      { on: [0, 6], rows: front, bands: [band(-4.15)] },
      { on: 9, rows: [row(up(-3.9), even(10, 1.4, 1.4), pane)], bands: [band(-4.4)] },
    ],
  },
  ...([[-128, -112.5, [[235.06, 4.84, -124.21, 22.7, 0], [236.04, 5.15, -117.3, 22.5, 180]]], [-54.5, -39.7, [[236.31, 5.12, -50.62, 22.4, 0], [236.05, 4.97, -43.95, 22.7, 180]]]] as const).map(([z0, z1, planes]): Mass => ({
    name: "cross gable", outline: box(229.6, 270.6, z0, z1), bands: [band(-4.15)], roof: scanned(planes, eaves),
    faces: [
      { on: ["n", "s"], rows: [row(up(-0.6), [2.8, 6.6, 34.4, 38.2], punched({ w: 2, h: 2.9, surround: null, lintel: { finish: "limestone", high: 0.25 }, sash: { lights: [5, 5], bar: 0.03 } })), row(up(-5.9), [4.6, 36.4], punched({ w: 1.6, h: 1.5, surround: null, sash: { lights: [3, 2] } }))], bands: [band(-4.15)] },
      { on: ["e", "w"], rows: [row(up(-2.6), middle(-4, 0, 4), tallEnd), row(0, [12.4], serviceDoor())], bands: [band(-4.15)] },
    ],
  })),
  ...([[230.4, -120.3], [230.4, -47.1], [269.8, -120.3], [269.8, -47.1]] as const).map(([x, z]) => chimney({ at: [x, z], size: [1.3, 2.4], foot: 2, top: 8.2, openings: [1, 2] })),
];

export const balchId = "way/203657374";
export const balch = hallSite(
  {
    name: "Balch Fieldhouse", floor, masses,
    parts: [railing({ path: [[246.6, -7.3, -36.6], [246.6, -7.3, -34.4]] }), railing({ path: [[254.4, -7.3, -36.6], [254.4, -7.3, -34.4]] })],
  },
  { footprints: [balchId] },
);
