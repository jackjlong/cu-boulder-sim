import {
  arc, beside, box, columns, even, flat, glassDoors, hallSite, hip, lamp, middle, panel, portal, punched, row, scanned, steps, storefront, vent, wall,
  type Band, type Base, type Mass, type Row,
} from "../kit/index.ts";
import { quoins, slab } from "./parts/west.ts";

// Eaton Humanities, 1999. Thin Lyons slabs with limestone windows under two long tile roofs, a round bay and a tower.
// Outline: survey way/203657375. Roofs: laser scan, 2020. South side: photograph HUMN-front-and-tower, camera solved to
// 0.1 m. North side: HUMN-humanities-cu, solved to 0.2 m. The round bay: that one and the 2013 panorama.
// No photograph shows the west side. Its windows are a guess.

const floor = 1.12; // scan: ground 1.1 at the south doors, 0.5 on the north. Photo: door foot 0.8, less sure
const up = (y: number) => y - floor;

const bases: Base[] = [{ to: up(1.35), finish: "panels", out: 0.05 }];
const pane = { lights: [2, 1], transom: 0.24 } as const;
const attic = punched({ w: 0.95, h: 1.08, surround: { wide: 0.18 }, sash: { lights: [2, 1] } });
const upper = punched({ w: 0.95, h: 1.7, surround: { wide: 0.18 }, sash: pane });
const lower = punched({ w: 1.12, h: 1.95, surround: { wide: 0.2 }, sash: pane });
const northUpper = punched({ w: 1.0, h: 1.8, surround: { wide: 0.16 }, sash: pane });
const strip = (w: number) => punched({ w, h: 0.75, surround: null, sill: null, fill: { kind: "sash", lights: [Math.round(w / 0.75), 1] } });

const xs = (...list: number[]) => beside(...list.map((x) => [x, 0] as const));
const westBays = [-103.7, -100.63, -97.52, -94.42, -91.36, -88.28, -85.17];
const eastBays = [-81.18, -78.46, -72.35, -69.6];
const string: Band = { y: up(8.62), high: 0.16, out: 0.04, finish: "limestone" };

/** North windows, three storeys. */
const north = (list: number[]): Row[] => [row(up(1.5), xs(...list), lower), row(up(5.85), xs(...list), northUpper), row(up(10.2), xs(...list), northUpper)];

// Tower: 5.5 m square, open at the top under a round slab. Scan: slab 26.2, 7.8 m across.
const [tw, te, tn, ts] = [-67.38, -61.9, -50.1, -44.68];
const tx = (tw + te) / 2, tz = (tn + ts) / 2;
/** Four corner piers with an opening of width `gap` on every side. */
const corners = (name: string, gap: number, foot: number, top: number): Mass[] =>
  [box(tw, tx - gap / 2, tn, tz - gap / 2), box(tx + gap / 2, te, tn, tz - gap / 2), box(tw, tx - gap / 2, tz + gap / 2, ts), box(tx + gap / 2, te, tz + gap / 2, ts)].map((outline) => ({ name, outline, foot, roof: flat({ y: top, parapet: 0, coping: "sandstoneThin", copingHigh: 0.03, copingOut: 0 }) }));

export const humanities = hallSite(
  {
    name: "Eaton Humanities",
    floor,
    walls: "sandstoneThin",
    masses: [
      {
        // Scan: ridge 20.8 at z -61.4. The south eave is 3 m lower than the north one.
        name: "east block", outline: box(-83.95, -67.2, -71.38, -46.1), bases,
        roof: scanned([[-75.75, 16.93, -53.68, 26.6, 180], [-75.59, 18.56, -65.94, 26.6, 0]], { over: 0.45, overRake: 0.2, tails: 0.7, pipes: [[2, 0.3], [2, -0.4], [0, 0.3], [0, -0.3]] }),
        faces: [
          { on: "s", rows: [row(up(10.75), xs(...eastBays), attic), row(up(10.35), xs(-75.4), punched({ w: 1.2, h: 1.5, surround: { wide: 0.2 } }))] },
          {
            on: "n", bands: [string],
            rows: [
              ...north([-69.98, -72.1, -79.3, -81.45]),
              row(up(13.8), xs(-70.15, -72.05, -79.55, -81.4), strip(1.45)), row(up(13.75), xs(-75.8), strip(2.6)),
              row(up(9.95), xs(-75.8), punched({ w: 1.75, h: 2.35, surround: { wide: 0.32, out: 0.06 } })),
              // A tall stone portal with a round window over the doors and one column at its open corner.
              row(up(0.8), xs(-75.2), portal({
                w: 3.0, h: 7.7, head: "flat", surround: { wide: 0.3, head: 0.35, out: 0.12, stones: undefined },
                room: {
                  deep: 1.9, walls: "limestone", ceiling: "limestone",
                  back: [{ at: 1.5, put: glassDoors({ w: 2.0, h: 2.9, surround: { wide: 0.12 } }) }, { at: 1.5, sill: 4.9, put: punched({ w: 1.5, h: 1.5, head: "round", surround: { wide: 0.16 }, sill: null }) }],
                },
              })),
            ],
          },
          // Photo: three louvred slots in the gable, the middle one tallest.
          { on: "e", rows: [row(up(16.9), beside([0, -60.2], [0, -62.6]), vent({ w: 0.6, h: 1.95 })), row(up(16.9), beside([0, -61.4]), vent({ w: 0.6, h: 2.5 }))] },
        ],
      },
      {
        // Scan: ridge 18.8 at z -59.3.
        name: "west block", outline: box(-105.2, -83, -71.3, -47.75), bases,
        roof: scanned([[-94.38, 15.91, -53.47, 26.6, 180], [-94.93, 16.02, -64.87, 26.6, 0]], { over: 0.45, overRake: 0.2, tails: 0.7, pipes: [[2, 0.3], [0, 0.3]] }),
        faces: [
          { on: "s", rows: [row(up(10.75), xs(...westBays), attic)] },
          { on: "n", bands: [string], rows: north([-85.4, -88.45, -91.4, -94.4, -97.65, -100.8]) },
        ],
      },
      {
        name: "west end", outline: box(-108.15, -105.1, -71.26, -54.7), bases,
        roof: scanned([[-107.15, 16.08, -58.06, 26.6, 180], [-107, 15.98, -64.87, 26.6, 0]], { over: 0.35, overRake: 0.15 }),
        // Guess: the west side has a few small windows like the rest.
        faces: [{ on: "w", rows: [row([up(5.95), up(10.2)], even(3, 2, 2), upper)] }, { on: "n", bands: [string] }],
      },
      {
        name: "west skirt", outline: box(-105.15, -83, -48.4, -44.48), bases,
        roof: scanned([[-94.03, 9.78, -46.3, 24.5, 180]], { over: 0.35, overRake: 0.12, tails: 0.7, caps: null, pipes: [[2, 0.35]] }),
        faces: [{ on: "s", rows: [row(up(6.1), xs(...westBays), upper), row(up(1.95), xs(...westBays), lower)] }],
      },
      {
        name: "east skirt", outline: box(-83.86, -67.3, -46.9, -43.2), bases,
        roof: scanned([[-75.12, 9.4, -43.71, 23.7, 180]], { over: 0.35, overRake: 0.12, tails: 0.7, caps: null, pipes: [[2, 0.35], [2, -0.35]] }),
        faces: [{ on: "s", rows: [row(up(6.0), xs(...eastBays), upper), row(up(5.98), xs(-75.45), punched({ w: 1.5, h: 1.95, surround: { wide: 0.42, out: 0.1 }, sill: null, sash: { lights: [2, 1] } }))] }],
      },
      {
        // The stone front of the entrance: four glazed bays and a door between two round columns.
        name: "entrance front", outline: box(-82.55, -68.2, -43.9, -42.95), walls: "limestone",
        roof: flat({ y: 5.5, parapet: 0.12, coping: "limestone" }),
        faces: [{
          on: "s", bands: [{ y: up(5.32), high: 0.16, out: 0.08, finish: "limestone" }],
          rows: [
            row(0, xs(-81.25, -78.5, -72.45, -69.7), storefront({ w: 1.95, h: 2.88, cols: 2, stone: 0.12, stoneFinish: "black", fill: { kind: "sash", finish: "black", lights: [1, 3], transom: 0.12 } })),
            row(up(4.02), xs(-81.25, -78.5, -72.45, -69.7), panel({ w: 1.95, h: 1.05, deep: 0.1 })),
            row(0, xs(-75.6), glassDoors({ w: 1.5, h: 2.88, deep: 0.55, surround: null, doors: { finish: "black" } })),
          ],
        }],
      },
      { name: "entrance lintel", outline: box(-77.6, -73.6, -43.2, -42.1), foot: 5.05, soffit: "limestone", walls: "limestone", roof: flat({ y: 5.5, parapet: 0.16, coping: "limestone" }) },
      {
        // Scan: 14.6 to 18.5, with a low gable of its own on the north slope.
        name: "dormer", outline: box(-104.5, -97.2, -67.35, -60), foot: 14,
        roof: scanned([[-102.18, 18.2, -63.16, 23, 180], [-102.11, 17.74, -65.98, 25.5, 0]], { over: 0.3, overRake: 0.2 }),
        faces: [
          { on: "n", rows: [row(up(14.85), middle(), punched({ w: 4.5, h: 1.45, cols: 4, stone: 0.1, stoneFinish: "limestone", surround: { wide: 0.16 }, sash: { lights: [1, 1] } }))] },
          { on: ["e", "w"], rows: [row(up(15.6), beside([0, -65.2]), vent({ w: 1.3, h: 1.1 }))] },
        ],
      },
      // Round bay. Scan: outer wall 10.65, its terrace 9.8, and a drum inside with its eave at 13.1.
      {
        name: "drum", outline: [[-75, -67.7], ...arc(-62, -61.45, 6.25, 0, 180, 14), [-75, -55.2]], foot: 9.5,
        roof: hip({ eave: 13.2, pitch: 26.6, over: 0.5, soffit: "limestone", edge: "limestone", caps: null }),
        bands: [{ y: up(12.55), high: 0.5, out: 0.03, finish: "limestone" }],
        faces: [{ on: [1, 5, 7, 10, 13], rows: [row(up(10.75), middle(), punched({ w: 1.25, h: 1.75, surround: null, sill: null, sash: { lights: [2, 1] } }))] }],
      },
      {
        name: "round bay", outline: [[-68, -70.3], [-59.9, -70.3], ...arc(-62.98, -61.47, 8.2, 22, 158, 14), [-59.84, -53.1], [-68, -52.9]],
        roof: flat({ y: 9.8, parapet: 0.85, coping: "limestone", copingHigh: 0.08 }), bases: [{ to: up(1.55), finish: "panels", out: 0.05 }],
        bands: [{ y: up(9.25), high: 0.16, out: 0.03, finish: "limestone" }],
        faces: [
          { on: [3, 6, 10, 13], rows: [row(up(6.3), middle(), punched({ w: 0.6, h: 1.55, surround: null, sill: null, sash: { lights: [1, 1] } }))] },
          { on: 0, rows: [row(up(6.3), xs(-66.3), punched({ w: 0.6, h: 1.55, surround: null, sill: null, sash: { lights: [1, 1] } }))] },
        ],
      },
      // Tower.
      { name: "tower", outline: box(tw, te, tn, ts), roof: flat({ y: 22.2, parapet: 0, coping: "sandstoneThin", copingHigh: 0.03, copingOut: 0 }), faces: [{ on: "s", rows: [row([up(5.0), up(7.95)], beside([-65.2, 0]), vent({ w: 0.6, h: 0.62 }))] }] },
      ...corners("tower notch", 1.1, 21.9, 23.05),
      ...corners("belfry pier", 2.1, 22.9, 25.05),
      { name: "belfry beam", outline: box(tw, te, tn, ts), foot: 25.05, soffit: "limestone", walls: "limestone", roof: flat({ y: 25.7, parapet: 0, coping: "limestone", copingHigh: 0.03, copingOut: 0 }) },
      { name: "tower slab", outline: arc(-64.5, -47.45, 3.9, 0, 345, 23), foot: 25.7, soffit: "limestone", walls: "limestone", roof: flat({ y: 26.15, parapet: 0, coping: "limestone", copingHigh: 0.04, copingOut: 0 }) },
    ],
    parts: [
      quoins({ at: [-105.15, -44.48], faces: [270, 180], from: 1.6, to: 8.4 }),
      quoins({ at: [-83.86, -43.2], faces: [270, 180], from: 1.6, to: 8.4 }),
      quoins({ at: [-67.3, -43.2], faces: [180, 90], from: 1.6, to: 8.4 }),
      columns({ at: [[-77.0, -42.45], [-74.25, -42.45]], foot: floor - 0.1, top: 5.05, radius: 0.34, base: 0.12, capital: 0.16 }),
      columns({ at: [[-73.95, -71.75]], foot: 0.4, top: 8.45, radius: 0.24 }),
      ...([[180, tx, ts], [0, tx, tn], [90, te, tz], [270, tw, tz]] as const).map(([faces, x, z]) => slab({ at: [x, z], faces, u: [-0.6, 0.6], y: [22.0, 22.4], out: [-0.3, 0.1], finish: "limestone", far: false })),
      wall({ from: [-83.4, -40.2], to: [-78.2, -40.2], thick: 0.5, top: 1.75, finish: "sandstoneThin" }),
      wall({ from: [-78.2, -40.2], to: [-77.4, -40.2], thick: 0.8, top: 1.95, finish: "sandstoneThin" }),
      wall({ from: [-71.9, -40.2], to: [-66.2, -40.2], thick: 0.5, top: 1.75, finish: "sandstoneThin" }),
      wall({ from: [-72.7, -40.2], to: [-71.9, -40.2], thick: 0.8, top: 1.95, finish: "sandstoneThin" }),
      steps({ at: [-75.6, -42.95], faces: "s", wide: 9, top: floor, landing: 2.2, cheeks: null, rails: null, finish: "panels" }),
      steps({ at: [-75.4, -71.35], faces: "n", wide: 3.6, top: 0.8, landing: 1.6, rails: "sides", finish: "concrete" }),
      ...[-79.7, -70.4].map((x) => lamp({ at: [x, -39.6], style: "pole", high: 3.6 })),
    ],
  },
  { footprints: ["Eaton Humanities"] },
);
