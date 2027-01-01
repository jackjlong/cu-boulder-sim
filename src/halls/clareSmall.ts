import { box, chimney, hallSite, lamp, louvred, portal, punched, row, scanned, serviceDoor, steps, vents, woodDoors, type Opening, type Row } from "../kit/index.ts";
import { piers, shield } from "./parts/science.ts";

// Clare Small Arts and Sciences, once the women's gymnasium. Outline: survey way/46275955. Roofs: laser scan, 2020.
// Solved photograph: "Clare Small ... 20250626123917", south front and tower, to 0.1 m.
// Guesses: the east half of the south side, the north side and the east end.

const floor = -3.2; // photo: the front door, eight steps above the walk
const up = (y: number) => y - floor;
const stone = "limestone" as const;
const edge = { over: 0.32, overRake: 0.12, edge: "metal" } as const;
const front = -191.95, west = 39.53;

const steel = (w: number, h: number, lights: readonly [number, number], hung = false): Opening => ({ w, h, deep: 0.17, surround: null, sill: { finish: stone, high: 0.1, out: 0.06, horn: 0 }, fill: { kind: "sash", finish: "black", frame: 0.05, bar: 0.03, lights, hung } });
const framed = (w: number, h: number, lights: readonly [number, number], wide = 0.2): Opening => punched({ w, h, surround: { finish: stone, wide, out: 0.035, foot: true }, sill: null, fill: { kind: "sash", finish: "black", lights } });

// Photo: tall windows over low ones in one strip of dressed stone, 3.1 m apart, with the door between the third and fourth.
const strips = [40.98, 44.08, 47.16, 55.64, 58.84, 62.0, 65.1];
const u = strips.map((x) => x - 33.99);
const south: Row[] = [
  row(up(3.45), u, steel(1.27, 3.05, [4, 7])), row(up(-0.78), u, steel(1.27, 2, [4, 4])),
  row(up(-3.12), u, framed(1.08, 1, [1, 1], 0.17)),
  row(up(4.75), [51.4 - 33.99], framed(1.25, 1.6, [3, 4], 0.27)),
  row(up(4.9), [68.4 - 33.99], punched({ w: 0.95, h: 1.6, surround: { finish: stone, wide: 0.18, foot: true }, sill: null, fill: { kind: "louvre" } })),
  row(0, [51.25 - 33.99], portal({
    w: 3.2, h: 5.9, surround: { finish: stone, wide: 0.72, out: 0.09, stones: 15 },
    room: { deep: 0.5, walls: stone, ceiling: stone, floor: "panels", back: [{ at: 1.6, put: woodDoors({ w: 2.02, h: 3.95, deep: 0.2, surround: { finish: stone, wide: 0.3, out: 0.07, moulded: true }, doors: { finish: "black", leaf: 3.1 } }) }] },
  })),
];
// The lower half to the east.
const lower = Array.from({ length: 8 }, (_, i) => 74.3 + i * 3.2);
const plain = (long: number, gap: number) => Array.from({ length: Math.floor((long - 1.6) / gap) }, (_, i) => 2 + i * gap);

const slot = (h: number) => steel(0.62, h, [2, 4], true);
const towerRows = (at: readonly number[], small: readonly number[]): Row[] => [
  row(up(8.05), at, slot(1.65)), row(up(5.3), at, slot(1.6)), row(up(2.5), at, slot(1.5)), row(up(-0.9), at, slot(1.95)), row(up(11.12), small, framed(0.62, 1.05, [2, 2], 0.17)),
];

export const clareSmall = hallSite(
  {
    name: "Clare Small", floor, walls: "sandstone",
    masses: [
      {
        name: "tower", outline: box(33.95, west, -200.3, -188.65), roof: scanned([[37.51, 14.43, -192.14, 22.4, 180], [36.39, 14.32, -196.78, 21.8, 0]], { ...edge, spouts: [[2, 0.5]] }),
        bands: [{ y: up(10.82), high: 0.22, out: 0.05, finish: stone }],
        faces: [
          { on: "s", rows: towerRows([1.72, 3.72], [1.6, 3.75]) },
          { on: "e", rows: [...towerRows([2.05], [2.05]), row(up(11.9), [5.8], framed(0.5, 0.95, [1, 2], 0.14))] },
          { on: "w", rows: [row([up(8.05), up(5.3), up(2.5), up(-0.9)], [2.6, 9], framed(0.62, 1.6, [2, 4], 0.16)), row(up(11.12), [2.6, 9], framed(0.62, 1.05, [2, 2], 0.17))] },
          { on: "n", rows: [row(up(11.6), [2.8], framed(0.62, 1.05, [2, 2], 0.17))] },
        ],
      },
      chimney({ at: [39.5, -197], size: [2.1, 3.5], foot: 9, top: 16.85, openings: [1, 4] }),
      {
        name: "main range", outline: box(33.99, 71.3, -208.97, front), roof: scanned([[54.02, 9.48, -197.07, 22.5, 180], [51.41, 9.38, -205.78, 22.1, 0]], { ...edge, spouts: [[2, 6.3], [2, 15.3], [2, 24.3], [2, 33]] }),
        faces: [
          { on: "s", rows: south, bands: [{ y: up(-1.62), high: 0.1, out: 0.035, finish: "panels" }] },
          { on: "n", rows: [row(up(3.45), plain(37.3, 3.7), steel(1.27, 3.05, [4, 7])), row([up(-0.78), up(-4.6)], plain(37.3, 3.7), framed(1.27, 1.9, [4, 4], 0.16))] },
          { on: "w", rows: [row(up(3.45), [4.6], steel(1.27, 2.6, [4, 6])), row(up(-0.78), [4.6], framed(1.27, 1.9, [4, 4], 0.16))] },
          { on: "e", rows: [] },
        ],
      },
      chimney({ at: [69.7, -201.2], size: [2.5, 3.1], foot: 10, top: 13.75, openings: [2, 3] }),
      {
        name: "gymnasium", outline: box(69.33, 99.96, -212.16, -192.05), roof: scanned([[84.92, 5.97, -197.42, 22.4, 180], [84.55, 6.04, -208, 22.5, 0]], edge),
        faces: [
          { on: "s", rows: [row(up(-0.78), lower.map((x) => x - 69.33), steel(1.27, 3.4, [4, 8])), row(up(-3.12), lower.map((x) => x - 69.33), framed(1.08, 1, [1, 1], 0.17))], bands: [{ y: up(-1.62), high: 0.1, out: 0.035, finish: "panels" }] },
          { on: "n", rows: [row(up(-0.78), plain(30.6, 3.7), steel(1.27, 3.4, [4, 8])), row(up(-4.6), plain(30.6, 3.7), framed(1.27, 1.7, [4, 3], 0.16)), row(up(-8.95), [15.3], serviceDoor({ w: 1.8, doors: { leaves: 2 } }))] },
          { on: "e", rows: [row(up(-0.78), [6, 10, 14], steel(1.27, 3.4, [4, 8])), row(up(5), [10], louvred({ w: 0.9, h: 1.2 }))] },
        ],
      },
      ...[-208.1, -197.9].map((z) => chimney({ at: [98.95, z], size: [1.5, 3], foot: 4, top: 8.85, openings: [1, 3] })),
    ],
    parts: [
      // The dressed strips that tie each pair of windows together.
      ...strips.map((x) => piers({ line: [33.99, front, 71.3, front], at: [[x - 33.99 - 0.71, 0.15], [x - 33.99 + 0.71, 0.15]], from: -1.5, to: 6.5, out: 0.06, finish: stone })),
      ...([[6.5, 6.95], [1.22, 3.45], [-1.5, -0.78]] as const).map(([a, b]) => piers({ line: [33.99, front, 71.3, front], at: strips.map((x) => [x - 33.99, 1.56] as const), from: a, to: b, out: 0.035, finish: stone })),
      ...([[2.6, 3.4], [-1.5, -0.78]] as const).map(([a, b]) => piers({ line: [69.33, -192.05, 99.96, -192.05], at: lower.map((x) => [x - 69.33, 1.56] as const), from: a, to: b, out: 0.035, finish: stone })),
      ...([[9.7, 10], [6.9, 8.05], [4, 5.3], [1.05, 2.5], [-1.5, -0.9]] as const).flatMap(([a, b]) => [
        piers({ line: [33.95, -188.65, west, -188.65], at: [[1.72, 0.98], [3.72, 0.98]], from: a, to: b, out: 0.035, finish: stone }), piers({ line: [west, -188.65, west, -200.3], at: [[2.05, 0.98]], from: a, to: b, out: 0.035, finish: stone }),
      ]),
      ...[1.72, 3.72].map((m) => piers({ line: [33.95, -188.65, west, -188.65], at: [[m - 0.4, 0.17], [m + 0.4, 0.17]], from: -1.5, to: 10, out: 0.05, finish: stone })),
      piers({ line: [west, -188.65, west, -200.3], at: [[1.65, 0.17], [2.45, 0.17]], from: -1.5, to: 10, out: 0.05, finish: stone }),
      ...[49.42, 53.3].map((x) => shield({ at: [x, 6.05, front], faces: 180, w: 0.85, h: 1.55 })),
      // The carved oval over the door.
      shield({ at: [51.25, 1.55, front - 0.47], faces: 180, w: 1.35, h: 1.05 }),
      steps({ at: [51.25, front], faces: "s", wide: 3.3, top: floor, landing: 0.7, tread: 0.33, finish: "panels", cheeks: { wide: 0.7, finish: "sandstone", cap: stone, high: 0.2, level: true }, rails: "sides" }),
      lamp({ at: [48.85, front + 0.1], faces: "s", style: "wall", y: -1.3 }),
      vents({ at: [[60, -204], [83, -207]], y: 7.5, high: 1.6, radius: 0.15, finish: "steel" }),
    ],
  },
  { footprints: ["Clare Small Arts and Sciences"], asDrawn: true },
);
