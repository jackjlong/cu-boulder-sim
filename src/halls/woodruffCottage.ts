import {
  chimney, even, flat, gable, glassDoors, hip, pier, plant, punched, railing, row, steps, woodDoors,
  type FaceSpec, type Mass, type Part, type Pt, type Roof, type Row,
} from "../kit/index.ts";
import { openHall } from "./parts/housing.ts";
import { gableBoards, paint, slab } from "./parts/west.ts";

// Gates Woodruff Cottage, 1884: a red brick house with steep gables and wooden porches. Outline: survey way/46195447.
// The house stands turned 27 degrees, so this file is written in its own axes: `u` to the east and `v` to the south, in
// metres from its north-west corner. Roof heights: laser scan, 2020.
// North side: photograph cottage_now, camera solved to about 0.2 m. East side: cottage_wgst, about 1895, by eye. The west
// and south walls have the gables and stacks of the scan, and their windows are a guess.

const turn = -27, c = Math.cos((turn * Math.PI) / 180), s = Math.sin((turn * Math.PI) / 180);
const at = (u: number, v: number): Pt => [-347.59 + u * c - v * s, 53.74 + u * s + v * c];
const part = (u0: number, u1: number, v0: number, v1: number): Pt[] => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
/** Bearings of the four sides. In `part` they are sides 0 to 3. */
const N = 360 + turn, E = 90 + turn, S = 180 + turn, WEST = 270 + turn;
/** Places along a side, from positions in `u` or `v`. */
const us = (v: number, ...list: number[]): Row["at"] => (_, on) => list.map((u) => on(...at(u, v)));
const vs = (u: number, ...list: number[]): Row["at"] => (_, on) => list.map((v) => on(...at(u, v)));

const floor = 10.05; // photo: porch floor. Ground 9.0 on the north-east, 9.8 on the south-west
const up = (y: number) => y - floor;
const cream = paint(0.5, 0.42, 0.33), green = paint(0.045, 0.085, 0.065), maroon = paint(0.12, 0.035, 0.035);

const trim = { cover: "shingle", edge: cream, soffit: cream, gutter: cream, caps: "metal", thick: 0.24 } as const;
const roofed = (o: Partial<Roof> = {}): Roof => hip({ eave: 15.72, pitch: 41, flatAt: 18.12, flatCover: "gravel", over: 0.45, ...trim, ...(o as object) });
const gabled = (along: number, eave: number, ridge: number): Roof => gable({ along, eave, ridge, over: 0.4, overRake: 0.5, ...trim });

const stone = "limestone" as const;
const pane = { finish: maroon, frame: 0.07, lights: [1, 1], hung: true } as const;
const low = punched({ w: 0.86, h: 2.25, deep: 0.16, surround: null, lintel: { finish: stone, high: 0.36, horn: 0.2, out: 0.03 }, sill: { finish: stone, high: 0.16, horn: 0.12, out: 0.06 }, sash: pane });
const high = punched({ w: 0.82, h: 1.75, deep: 0.16, surround: null, lintel: { finish: stone, high: 0.3, horn: 0.16, out: 0.03 }, sill: { finish: stone, high: 0.15, horn: 0.14, out: 0.06 }, sash: pane });
const rows = (place: Row["at"]): Row[] => [row(up(10.78), place, low), row(up(14.35), place, { ...high, h: 1.2, lintel: null })];
const tallRows = (place: Row["at"]): Row[] => [row(up(10.78), place, low), row(up(14.45), place, high)];
const bases = [{ to: up(9.75), finish: "buffRock" as const, out: 0.08 }, { to: up(9.98), finish: stone, out: 0.1 }].slice(0, 1);
const bands = [{ y: up(9.72), high: 0.24, out: 0.1, finish: stone }, { y: up(15.02), high: 0.26, out: 0.05, finish: cream }];
const body = (name: string, outline: Pt[], roof: Roof, faces: FaceSpec[]): Mass => ({ name, outline, roof, bases, bands, faces });
const front = (name: string, outline: Pt[], roof: Roof, faces: FaceSpec[]): Mass => ({ ...body(name, outline, roof, faces), bands: bands.slice(0, 1) });

/** A window that breaks through the eave under its own small gable. Photo: its cheeks come out as far as the eave. */
const wallDormer = (u: number, v: number, faces: "n" | "e"): Mass => ({
  name: "wall dormer", outline: faces === "n" ? part(u - 0.55, u + 0.55, v - 0.5, v + 2) : part(u - 2, u + 0.5, v - 0.55, v + 0.55), foot: 14.3, soffit: cream, walls: cream,
  roof: gable({ along: faces === "n" ? N : E, eave: 16.42, ridge: 17.05, over: 0.14, overRake: 0.16, ...trim, gutter: null, thick: 0.12 }),
  faces: [{ on: faces === "n" ? 0 : 1, rows: [row(up(14.45), even(1), punched({ w: 0.72, h: 1.7, deep: 0.42, surround: null, sill: null, sash: { ...pane, lights: [1, 1], hung: false } }))] }],
});

/** Wooden porches: a floor on a skirt, posts, a boarded beam and a flat roof. */
const porchRoof = (outline: Pt[]): Mass => ({ name: "porch roof", outline, foot: 13.32, soffit: cream, walls: cream, bands: [{ y: up(13.62), high: 0.2, out: 0.2, finish: maroon }, { y: up(13.32), high: 0.08, out: 0.03, finish: green }], roof: flat({ y: 13.86, cover: "metal", coping: "metal", copingHigh: 0.08, copingOut: 0.24, parapet: 0.02 }) });
const porchFloor = (outline: Pt[]): Mass => ({ name: "porch floor", outline, walls: cream, bands: [{ y: up(9.93), high: 0.1, out: 0.05, finish: green }], roof: flat({ y: 10.03, cover: "wood", coping: "wood" }) });
const posts = (points: Pt[]): Part[] => [
  pier({ at: points, size: 0.17, foot: 10.03, top: 13.35, finish: cream, turn }),
  ...[[10.03, 10.32], [11.0, 11.12], [12.45, 12.62]].map(([foot, top]) => pier({ at: points, size: 0.25, foot, top, finish: green, turn })),
];
const rail = (...points: Pt[]) => railing({ path: points.map(([x, z]) => [x, 10.03, z] as const), high: 0.85, gap: 0.13, finish: cream });

const porchA = [at(5.9, -2.75), at(4.0, -2.75), at(2.25, -2.75), at(2.25, -1.45)];
const porchB = [at(11.75, -4.2), at(14.25, -4.2), at(15.85, -2.6), at(15.85, -0.2), at(15.85, 2.1)];

export const woodruffCottage = openHall(
  {
    name: "Gates Woodruff Cottage",
    floor,
    walls: "brick",
    masses: [
      front("north gable", part(6.01, 11.6, -2.85, 3), gabled(N, 15.52, 17.95), [
        { on: 0, rows: [...tallRows(us(-2.85, 8.18, 9.22))] },
        { on: 3, rows: [row(up(10.78), vs(6.01, -2.1), low)] },
      ]),
      body("north part", part(1.7, 11, -1.3, 6), roofed(), [
        { on: 0, rows: [row(0.02, us(-1.3, 5.2), woodDoors({ w: 0.95, h: 2.75, deep: 0.2, surround: null, lintel: { finish: stone, high: 0.36, horn: 0.2, out: 0.03 }, doors: { finish: maroon, leaves: 1, leaf: 2.15 } })), row(up(10.78), us(-1.3, 3.35), low)] },
        { on: 3, rows: [row(0.02, vs(1.7, -0.35), glassDoors({ w: 0.8, h: 2.75, deep: 0.16, surround: null, lintel: { finish: stone, high: 0.36, horn: 0.12, out: 0.03 }, doors: { finish: green, leaves: 1, leaf: 2.1 } }))] },
      ]),
      body("north-east part", [at(8, -1.9), at(12.6, -1.9), at(13.9, -0.6), at(13.9, 5), at(8, 5)], roofed(), [
        { on: 0, rows: [row(up(10.78), us(-1.9, 12.15), low)] },
        { on: 1, rows: [row(up(10.78), even(1), low)] },
        { on: 2, rows: [row(0.02, vs(13.9, 1.0), woodDoors({ w: 1.5, h: 2.85, deep: 0.2, surround: null, lintel: { finish: stone, high: 0.36, horn: 0.2, out: 0.03 }, doors: { finish: maroon, leaves: 2, leaf: 2.2 } }))] },
      ]),
      front("east gable", part(10, 15.1, 2.34, 6.68), gabled(E, 15.72, 17.9), [
        { on: 1, rows: [row(up(14.45), vs(15.1, 3.95, 5.05), high)] },
        { on: 2, rows: [row(up(10.78), us(6.68, 13), low)] },
      ]),
      {
        // Photo of 1895: a bay with three windows under a stone band.
        name: "bay window", outline: [at(15, 3.0), at(15.35, 3.0), at(15.95, 3.65), at(15.95, 5.35), at(15.35, 6.0), at(15, 6.0)], bases, bands: [{ y: up(9.72), high: 0.24, out: 0.08, finish: stone }, { y: up(13.03), high: 0.32, out: 0.03, finish: stone }],
        roof: hip({ eave: 13.6, pitch: 25, over: 0.3, ...trim, cover: "metal", flatAt: 13.85, flatCover: "metal" }),
        faces: [{ on: 2, rows: [row(up(10.78), even(2, 0.05, 0.05), { ...low, w: 0.68, lintel: null })] }, { on: [1, 3], rows: [row(up(10.78), even(1), { ...low, w: 0.6, lintel: null })] }],
      },
      front("south-east gable", part(8, 11.93, 8.56, 12.74), gabled(E, 15.55, 17.65), [{ on: 1, rows: tallRows(vs(11.93, 9.65, 11.65)) }]),
      front("west gable", part(-0.05, 3, 2.55, 6.95), gabled(WEST, 15.85, 17.95), [{ on: 3, rows: tallRows(vs(-0.05, 4.2, 5.3)) }]),
      front("west gable south", part(-0.05, 3, 7.9, 11.7), gabled(WEST, 15.85, 17.65), [{ on: 3, rows: [row(up(14.45), vs(-0.05, 9.25, 10.35), high), row(0.02, vs(-0.05, 9.7), woodDoors({ w: 1.0, h: 2.7, deep: 0.2, surround: null, lintel: { finish: stone, high: 0.36, horn: 0.2, out: 0.03 }, doors: { finish: maroon, leaves: 1, leaf: 2.15 } }))] }]),
      front("south gable", part(0, 5.2, 12, 17.6), gabled(S, 15.62, 17.9), [{ on: 2, rows: tallRows(us(17.6, 1.75, 3.45)) }, { on: 3, rows: rows(vs(0, 13.4, 15.9)) }, { on: 1, rows: [row(up(14.35), vs(5.2, 17), { ...high, h: 1.2, lintel: null })] }]),
      body("house", part(0, 11.07, 0.35, 16.4), roofed(), [
        { on: 3, rows: rows(vs(0, 1.45)) }, { on: 0, rows: [row(up(14.35), us(0.35, 0.85), { ...high, w: 0.6, h: 1.2, lintel: null })] },
        { on: 1, rows: rows(vs(11.07, 7.6, 14.4)) }, { on: 2, rows: rows(us(16.4, 6.6, 8.6)) },
      ]),
      {
        // The map has this low part. Photo of 1895: a gabled porch stood here.
        name: "back porch", outline: part(8.5, 13.42, 12.74, 16.37), bases, roof: gable({ along: E, eave: 12.75, ridge: 14.35, over: 0.35, overRake: 0.35, ...trim }),
        faces: [{ on: 1, rows: [row(0.02, vs(13.42, 14.55), glassDoors({ w: 1.0, h: 2.3, surround: null, doors: { finish: maroon, leaves: 1, leaf: 2.1 } }))] }, { on: 2, rows: [row(up(10.9), us(16.37, 11.2), { ...low, h: 1.5 })] }],
      },
      wallDormer(5.35, -1.3, "n"), wallDormer(12.1, -1.9, "n"), wallDormer(13.9, 0.9, "e"),
      porchRoof([at(1.9, -3.05), at(6.0, -3.05), at(6.0, -1.3), at(1.9, -1.3)]),
      porchRoof([at(11.5, -4.45), at(14.4, -4.45), at(16.15, -2.7), at(16.15, 2.34), at(13.8, 2.34), at(13.8, -0.6), at(12.6, -1.95), at(11.5, -1.95)]),
      porchFloor([at(2.1, -2.9), at(6.0, -2.9), at(6.0, -1.3), at(2.1, -1.3)]),
      porchFloor([at(11.6, -4.35), at(14.3, -4.35), at(16.0, -2.65), at(16.0, 2.34), at(13.8, 2.34), at(13.8, -0.6), at(12.6, -1.95), at(11.6, -1.95)]),
      // Stacks. Scan and photo: 19.0 to 19.2.
      ...([[4.38, -0.95, 0.95, 0.6, 19.1], [6.85, 0.35, 0.75, 0.75, 19.1], [5.5, 4.8, 0.8, 0.8, 19.05], [3.5, 6.8, 0.8, 0.8, 19.2], [1.3, 9.8, 1.3, 0.7, 19.2], [11.0, 11.75, 0.7, 0.9, 19.05]] as const).map(([u, v, w, d, top]) => chimney({ at: at(u, v), size: [w, d], turn, foot: 15.5, top, style: "plain" })),
    ],
    parts: [
      ...posts([...porchA, ...porchB, at(11.75, -2.1)]),
      rail(...porchA), rail(porchB[0], porchB[1], porchB[2], at(15.85, -0.45)), rail(at(11.75, -2.1), porchB[0]),
      // Iron cresting on the porch roof.
      railing({ path: [at(11.6, -4.4), at(14.38, -4.4), at(16.1, -2.7), at(16.1, 2.3)].map(([x, z]) => [x, 13.94, z] as const), high: 0.42, gap: 0.11, finish: "black", stops: false }),
      ...([[8.8, -2.85, N, 1.2], [15.1, 4.51, E, 1.0], [11.93, 10.65, E, 0.95], [-0.05, 4.75, WEST, 1.0], [-0.05, 9.8, WEST, 0.9], [2.6, 17.6, S, 1.1]] as const).map(([u, v, faces, half]) => {
        const apex = u === 11.93 || v === 9.8 ? 17.6 : 17.88;
        return gableBoards({ at: at(u, v), faces, half, foot: apex - half * 0.87, apex, out: 0.38, panel: cream, frame: green });
      }),
      ...([[8.8, -3.3], [-0.5, 4.75], [15.55, 4.51]] as const).map(([u, v]) => slab({ at: at(u, v), faces: N, u: [-0.05, 0.05], y: [17.9, 18.4], out: [-0.05, 0.05], finish: green, far: false })),
      // The porch floors carry the walker.
      steps({ at: at(4.0, -1.3), faces: N, wide: 3.7, top: 10.04, landing: 1.5, bottom: 10.04, cheeks: null, rails: null, finish: "wood" }),
      steps({ at: at(12.95, -1.95), faces: N, wide: 2.6, top: 10.04, landing: 2.3, bottom: 10.04, cheeks: null, rails: null, finish: "wood" }),
      steps({ at: at(13.9, 0.95), faces: E, wide: 2.3, top: 10.04, landing: 2.2, cheeks: null, rails: null }),
      steps({ at: at(1.7, -0.35), faces: WEST, wide: 1.0, top: 10.03, landing: 0.9, cheeks: null, rails: null, finish: cream }),
      steps({ at: at(-0.05, 9.7), faces: WEST, wide: 2.4, top: 10.03, landing: 1.5, cheeks: null, rails: null }),
      steps({ at: at(13.42, 14.55), faces: E, wide: 1.6, top: 10.03, landing: 1, cheeks: null, rails: null }),
      plant({ at: at(7.9, 13.2), y: 17.9, size: [2.9, 1.1, 1.4], turn }),
    ],
  },
  { footprints: ["Gates Woodruff Women’s Studies Cottage"] },
  ["porch floor"],
);
