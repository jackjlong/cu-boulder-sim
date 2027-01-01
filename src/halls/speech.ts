import {
  block, blocks, box, chimney, beside, facing, flat, glassDoors, hallSite, hip, panel, plant, punched, row, scanned, serviceDoor, vents, type FaceSpec, type Opening, type Row,
} from "../kit/index.ts";
import { roseSlabs } from "./parts/kittredge.ts";

// Speech, Language and Hearing Sciences. Two storeys of thin rose stone on a storey of cast panels, with limestone strips
// that tie the windows together and a flat roof behind an edge of tile. Outline: survey way/46938894. Heights: laser scan,
// 2020. East front: photograph SLHS-slhs-cu (colorado.edu), camera solved to about 0.3 m. The other three sides are in no
// photograph. They repeat the bays of the east front, which is a guess.

const floor = -0.78; // scan: the car park in front of the east doors
const up = (y: number) => y - floor;

/** Cast panels with dark level joints. */
const cast = blocks({ high: 0.6, long: 3.1, gap: 0.022, rough: 0, vary: 0.05, joint: [0.16, 0.13, 0.1], mix: [{ color: [0.62, 0.545, 0.44], share: 1 }] });
const LOW = 2.35;

const light = (h: number): Opening =>
  punched({ w: 1.1, h, deep: 0.16, surround: { wide: 0.16, out: 0.035, foot: true }, sill: null, fill: { kind: "sash", finish: "black", frame: 0.05, lights: [1, 3], bar: 0.02 } });
const plate = (h: number): Opening => panel({ w: 1.42, h, deep: 0.015, fill: { kind: "blind", finish: "limestone" } });
const upper = (at: Row["at"]): Row[] => [
  row(up(LOW + 0.09), at, plate(0.55)), row(up(3.15), at, light(1.88)), row(up(5.19), at, plate(0.98)), row(up(6.33), at, light(1.65)),
];
const ground = (w = 1.25): Opening => punched({ w, h: 1.5, deep: 0.18, surround: null, sill: { high: 0.1, out: 0.04, horn: 0.04 }, fill: { kind: "sash", finish: "black", frame: 0.05, lights: [1, 2] } });

const eastBays = [523.4, 526.5, 529.6, 532.7, 535.8, 538.9, 542].map((z) => [728.35, z] as const);
const northBays = Array.from({ length: 9 }, (_, i) => [699.9 + i * 3.25, 0] as const);
const side = (at: Row["at"]): Row[] => [...upper(at), row(up(0.45), at, ground())];

const faces: FaceSpec[] = [
  { on: "n", rows: side(beside(...northBays)) },
  { on: "s", rows: side(beside(...northBays)) },
  { on: "w", rows: side(beside(...eastBays)) },
  {
    on: "e",
    rows: [
      ...upper(beside(...eastBays)),
      row(up(0.2), beside(...[523.6, 529.6, 532.2, 538.1, 540.4, 542.6].map((z) => [0, z] as const)), ground()),
      row(0, beside([0, 526.6]), serviceDoor({ w: 1.05, h: 2.35, deep: 0.16, doors: { finish: "black" } })),
      row(0, beside([0, 535.2]), glassDoors({ w: 2.7, h: 2.55, deep: 0.35, surround: null, doors: { leaf: 2.2, leaves: 3, finish: "black", upper: [3, 1] } })),
    ],
  },
];

export const speech = hallSite(
  {
    name: "Speech, Language and Hearing Sciences",
    floor,
    walls: roseSlabs,
    masses: [
      {
        name: "main", outline: box(697.5, 728.35, 521.3, 544.05),
        // Scan: 8.7 on the deck, and 8.5 at the edge half a metre outside the wall.
        roof: hip({ eave: 8.52, pitch: 13, over: 0.45, flatAt: 8.7, flatCover: "gravel", gutter: null, caps: null, thick: 0.16, edge: "limestone", soffit: "limestone" }),
        bases: [{ to: up(LOW), finish: cast, out: 0.05 }],
        bands: [{ y: up(LOW - 0.09), high: 0.18, out: 0.09 }, { y: up(8.12), high: 0.26, out: 0.1 }],
        faces,
      },
      { name: "stair head", outline: box(721.3, 725.4, 521.5, 526.4), foot: 8.5, walls: "limestone", roof: scanned([[723.27, 10.46, 524.12, 21.8, 359]], { over: 0.3, overRake: 0.15, gutter: null, thick: 0.14 }) },
      chimney({ at: [721.5, 526.4], size: [1, 0.8], top: 11.9, foot: 10.5, openings: [0, 0], walls: "limestone" }),
      { name: "west stack", outline: box(717.4, 719.1, 530.6, 531.8), foot: 8.5, walls: "limestone", roof: flat({ y: 11.3, coping: "limestone" }), far: false },
      { name: "south stack", outline: box(714.4, 716, 535, 536), foot: 8.5, walls: "limestone", roof: flat({ y: 11.3, coping: "limestone" }), far: false },
    ],
    parts: [
      // The flat hood over the doors. Scan: 2 m deep, its top at 2.4.
      ({ sink }) => block(sink, "limestone", facing(728.35, 0, 535.4, 90), [-2.5, 2.5], [2.08, 2.38], [0, 1.95]),
      plant({ at: [709, 536.9], y: 8.7, size: [2.9, 1, 2.4] }),
      plant({ at: [711.6, 534.4], y: 8.7, size: [1.1, 1, 1.9] }),
      plant({ at: [715.2, 528], y: 8.7, size: [1.5, 0.9, 0.7] }),
      vents({ at: [[721.5, 526.4]], y: 11.8, high: 3.3, radius: 0.03, finish: "steel" }),
      vents({ at: [[718.3, 531.2]], y: 11.2, high: 2.2, radius: 0.025, finish: "steel" }),
      vents({ at: [[704.2, 531.3], [711.5, 531.3], [722.5, 533.3], [724.8, 533.8], [701, 526]], y: 8.7, high: 0.5, radius: 0.09 }),
    ],
  },
  { footprints: [46938894], asDrawn: true },
);
