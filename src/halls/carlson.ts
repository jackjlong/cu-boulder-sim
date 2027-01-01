import { arched, box, chimney, flat, hallSite, lamp, loggia, plant, punched, railing, row, scanned, steps, vent, woodDoors, type Opening, type ScanPlane } from "../kit/index.ts";
import { shield } from "./parts/science.ts";

// Carlson Gymnasium, 1924. Outline: survey way/28828202. Roofs: laser scan, 2020, which puts the middle of the hall at
// z -84.0, 0.9 m south of the outline. Two solved photographs of the front, "Carlson Gymnasium 5" (to 0.3 m) and CARL-carlson-cu
// (north-west corner, to 0.1 m).
// Guesses: the long sides of the gymnasium, the south wing, which repeats the north one, and the two low roofs at the back.

const floor = -3.02; // scan: the porch behind the great stairs
const up = (y: number) => y - floor;
const axis = -84.0, stone = "limestone" as const;
const edge = { over: 0.3, overRake: 0.12, edge: "metal" } as const;
const cut = { over: 0.3, overRake: 0.12, gutter: null } as const;

/** French windows with a rail, either side of the stairs. */
const french: Opening = punched({ w: 1.5, h: 3.15, deep: 0.25, surround: { wide: 0.3, head: 0.42, out: 0.06, foot: false }, sill: { high: 0.16, out: 0.12 }, lintel: { finish: stone, high: 0.12, out: 0.16, horn: 0.12 }, fill: { kind: "sash", finish: "black", lights: [4, 5], transom: 0.24, upper: [4, 1] }, rail: 0.85 });
const steel = (w: number, h: number, lights: readonly [number, number]): Opening => punched({ w, h, surround: { wide: 0.16, out: 0.03, foot: true }, sill: null, fill: { kind: "sash", finish: "black", lights } });
const porchDoor = woodDoors({ w: 1.55, h: 3.35, deep: 0.25, surround: { wide: 0.33, head: 0.62, out: 0.09, moulded: true }, lintel: null, doors: { finish: "black" } });
const porchWindow = arched({ w: 2.25, h: 2.9, deep: 0.2, surround: null, sill: { high: 0.22, out: 0.14 }, fill: { kind: "sash", finish: "black", lights: [5, 5] } });
const great = arched({ w: 2.3, h: 5.4, deep: 0.3, surround: { wide: 0.2 }, fill: { kind: "sash", finish: "black", lights: [4, 8] } });

/** One of the two blocks beside the stairs, with a gable to the west. `s` is -1 for the north one. */
const block = (s: 1 | -1) => {
  const inner = axis + s * 5.4, outer = axis + s * 13.35, away = s < 0 ? 0 : 180, back = s < 0 ? 180 : 0;
  const planes: ScanPlane[] = [[177.5, 9.35, axis + s * 12.4, 27.9, away], [174.4, 8.76, axis + s * 8.5, 29.4, back]];
  return [
    {
      name: s < 0 ? "north block" : "south block", outline: box(171.4, 187.9, Math.min(inner, outer), Math.max(inner, outer)), roof: scanned(planes, edge),
      faces: [
        {
          on: "w",
          // Counted from the left as seen from the west, which is north.
          rows: [row(up(-2.85), [s < 0 ? 3.4 : 4.55], french), row(up(7.5), [s < 0 ? 2.5 : 5.45], vent({ w: 0.42, h: 1 })), row(up(-4.75), [s < 0 ? 3.4 : 4.55], steel(1.05, 0.95, [2, 2]))],
        },
        { on: s < 0 ? "n" : "s", rows: [row(up(6.6), [2.1, 7.2, 13].map((u) => (s < 0 ? 16.5 - u : u)), steel(0.62, 1.05, [2, 2])), row(up(3.1), [2.1, 7.2, 13].map((u) => (s < 0 ? 16.5 - u : u)), steel(0.62, 1.4, [2, 3]))] },
      ],
    },
    chimney({ at: [187.05, axis + s * 12.55], size: [1.5, 1.5], foot: 7, top: 12.05 }),
  ];
};

/** A low wing to the north or south. Photo: pairs of casements over basement windows. */
const wing = (n: number, z: number) => {
  const long = z - n, at = Array.from({ length: Math.floor((long - 1.5) / 4.15) }, (_, i) => 2.9 + i * 4.15), rows = [
    row(up(-1.85), at.flatMap((u) => [u - 0.86, u + 0.86]), steel(1.55, 1.6, [4, 3])),
    row(up(-4.65), at, steel(1.2, 1.15, [3, 2])),
  ];
  const planes: ScanPlane[] = n < axis ? [[174.36, 1.52, -110.69, 22.3, 270], [180.66, 1.74, -107.53, 22.1, 90]] : [[175.29, 1.91, -60.32, 22.2, 270], [180.13, 1.98, -58.63, 22.4, 90]];
  return { name: n < axis ? "north wing" : "south wing", outline: box(171.5, 184.3, n, z), roof: scanned(planes, edge), faces: [{ on: ["e", "w"], rows }, { on: ["n", "s"], rows: [row(up(-1.85), [2.7, 6.4, 10.1], steel(1.55, 1.6, [4, 3]))] }] };
};

const deck = (n: number, z: number, w: number) => ({
  name: "locker rooms " + n, outline: box(w, 229.5, n, z), roof: flat({ y: -4.45, parapet: 0.25, coping: "limestone" as const, copingHigh: 0.12 }),
});

export const carlson = hallSite(
  {
    name: "Carlson Gymnasium", floor, walls: "sandstone",
    masses: [
      {
        // Three arches into a porch, with three doors and round windows on its back wall.
        name: "porch", outline: box(174.65, 187.9, axis - 5.45, axis + 5.45), roof: scanned([[177.89, 8.96, axis, 29.3, 270], [182.23, 9.07, axis, 24.3, 90]], edge),
        faces: [{
          on: "w",
          rows: [row(0, [5.45], loggia({
            w: 2.15, h: 7.5, head: "round", bays: 3, pier: 1.68, columns: null, deep: 3.3, surround: { wide: 0.3, out: 0.05, moulded: true },
            room: { walls: "sandstone", ceiling: "boarding", floor: "panels", high: 7.7, back: [0, 1, 2].flatMap((i) => { const at = 1.075 + i * 3.83; return [{ at, put: porchDoor }, { at, sill: 4.3, put: porchWindow }]; }) },
          }))],
        }],
      },
      ...block(-1), ...block(1),
      {
        name: "gymnasium", outline: box(187.7, 228.3, axis - 13.35, axis + 13.35), roof: scanned([[206.77, 6.63, -77.81, 22.4, 180], [206.69, 6.38, -90.65, 22.5, 0]], edge),
        faces: [
          { on: ["n", "s"], rows: [row(up(-3.2), Array.from({ length: 7 }, (_, i) => 2.9 + i * 5.8), great)] },
          { on: "e", rows: [row(up(1.6), [9.35, 13.35, 17.35], arched({ w: 1.6, h: 3.2, fill: { kind: "sash", finish: "black", lights: [3, 5] } }))] },
        ],
      },
      chimney({ at: [228, axis - 5.9], size: [1.6, 1.4], foot: 5, top: 8.6, style: "plain" }), chimney({ at: [228, axis + 6.4], size: [1.6, 1.4], foot: 5, top: 10.3 }),
      wing(-123.3, axis - 13.35), wing(axis + 13.35, -44.57),
      deck(-120.05, axis - 13.3, 212.3), deck(axis + 13.3, -47.65, 213.7),
      ...[[217.4, -101.3], [224.2, -101.3]].map(([x, z]) => ({ name: "skylight", outline: box(x - 1, x + 1, z - 1.6, z + 1.6), foot: -4.5, walls: "metal" as const, roof: scanned([[x + 0.5, -3.1, z, 20, 90], [x - 0.5, -3.1, z, 20, 270]], { ...cut, over: 0.05 }) })),
    ],
    parts: [
      // Photo: about seventeen steps of red stone between stone walls with sloped caps.
      steps({ at: [174.6, axis], faces: "w", wide: 10.75, top: floor, landing: 3, tread: 0.36, riser: 0.17, finish: "panels", cheeks: { wide: 0.85, finish: "sandstone", cap: "limestone", high: 0.55 }, rails: null }),
      ({ step }) => step(box(174.6, 178, axis - 5.45, axis + 5.45), () => floor), // behind the arches
      ...[-3.1, 1.5].map((d) => railing({ path: [[171.6, floor, axis + d], [165.45, -5.95, axis + d]], high: 0.9 })),
      ...[-1.95, 1.95].map((d) => shield({ at: [174.65, 6.05, axis + d * 1.965], faces: 270, w: 0.95, h: 1.35 })),
      shield({ at: [174.65, 6.45, axis], faces: 270, w: 1.15, h: 1.7 }),
      ...[-1, 1].map((s) => lamp({ at: [171.4, axis + s * 5.75], faces: "w", style: "wall", y: -0.4 })),
      ...[-1, 1].map((s) => lamp({ at: [164.7, axis + s * 6.3], high: 2.9 })),
      plant({ at: [220, -60], y: -4.45, size: [3, 1.3, 2] }), plant({ at: [220, -112], y: -4.45, size: [3, 1.3, 2] }),
    ],
  },
  { footprints: ["Carlson Gymnasium"], asDrawn: true, clear: [{ x: 174.7, z: -82.6, r: 1.5 }], clearPlanted: [[150, 178, -98, -76]] },
);
