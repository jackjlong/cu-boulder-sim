import { box, flat, glassDoors, plant, punched, ribbon, row, scanned, serviceDoor, vents, wall, type FaceSpec, type Opening, type Row } from "../kit/index.ts";
import { framed, openHall, piers } from "./parts/science.ts";

// Muenzinger Psychology: two laboratory ranges along Colorado Avenue and one running north. Outline: survey way/206450883.
// Roofs: laser scan, 2020. One solved photograph, MUEN-from-above, looking west along the avenue: to 0.3 m at the east range
// and to about 0.6 m at the west one.
// Guesses: every side but the south ones and the east side of the north range, and all doors but for the three the survey marks.

const floor = -4.5;
const up = (y: number) => y - floor;
const concrete = "concrete" as const;
const band = (y0: number, y1: number, out = 0.05) => ({ y: up(y0), high: y1 - y0, out, finish: concrete });
const edge = { over: 0.42, overRake: 0.06, edge: "metal" } as const;
const slit = (w: number, h: number): Opening => framed(w, h, { surround: { finish: concrete, wide: 0.12, out: 0.04, foot: true } });
const small = punched({ w: 0.85, h: 1, surround: { finish: concrete, wide: 0.18, out: 0.04, foot: true }, sill: null, fill: { kind: "sash", frame: 0.05, lights: [1, 1] } });

/** Five bays of a laboratory range. Photo: a strip of glass under the eave, then a wide and two narrow windows in each bay. */
const bays = (long: number, strip: number, windows: readonly number[]): Row[] => {
  const bay = long / 5, starts = [0, 1, 2, 3, 4].map((i) => i * bay);
  return [
    row(up(strip), starts.flatMap((u) => [u + bay * 0.27, u + bay * 0.76]), ribbon({ w: bay * 0.45, h: 0.95, cols: 2, deep: 0.22, surround: null, sill: null })),
    ...windows.flatMap((y) => [
      row(up(y), starts.map((u) => u + 1.05), slit(1.1, 2.05)),
      row(up(y), starts.flatMap((u) => [u + 3.25, u + 6.1]), slit(0.62, 2.05)),
    ]),
  ];
};
/** Windows in ones and threes, as on the east side of the north range. */
const ones = (long: number, y: readonly number[]): Row => row(y.map(up), Array.from({ length: Math.floor(long / 9.4) }, (_, i) => 2.4 + i * 9.4).flatMap((u) => [u, u + 4, u + 4.8, u + 5.6]).filter((u) => u < long - 0.8), slit(0.56, 1.85));
const plain = (on: string, long: number, y: readonly number[], ...bands: ReturnType<typeof band>[]): FaceSpec => ({ on, rows: [ones(long, y)], ...(bands.length ? { bands } : {}) });

export const muenzinger = openHall(
  {
    name: "Muenzinger Psychology", floor, walls: "sandstone",
    masses: [
      // East range.
      {
        name: "east range", outline: box(172.4, 208.3, 23.4, 30.57), roof: scanned([[189.03, 9.4, 26.98, 23.4, 180]], edge),
        faces: [{ on: "s", rows: bays(35.9, 6.25, [1.42]), bands: [band(7.22, 7.7), band(3.62, 4.32), band(0.6, 1.3), band(-2.8, -1.95, 0.28)] }],
      },
      // Scan: a gutter deck behind the tile, then the plant roof in two steps.
      { name: "east parapet", outline: box(172.4, 208.3, 23, 23.45), foot: 10, walls: concrete, roof: flat({ y: 12.25, parapet: 0.08, coping: concrete, copingHigh: 0.06, copingOut: 0.02 }) },
      { name: "east gutter", outline: box(172.4, 208.3, 20.2, 23.1), foot: 9, roof: flat({ y: 12 }) },
      {
        name: "east range, north", outline: box(172.2, 208.3, 13.1, 20.4), roof: flat({ y: 12.6, parapet: 0.35, coping: concrete, copingHigh: 0.08, copingOut: 0.02 }),
        faces: [
          { on: "n", rows: [ones(36.1, [8.7, 4.85, 1, -2.85]), row(up(-6.4), [30.5], serviceDoor())], bands: [band(11.9, 12.9), band(7.45, 8.05), band(3.6, 4.2), band(-0.25, 0.35)] },
          { on: "s", rows: [], walls: concrete },
        ],
      },
      {
        name: "east end", outline: box(208.15, 211.36, 26.9, 31.8), roof: scanned([[209.56, 11.84, 29.78, 22.7, 180]], edge),
        faces: [{ on: "s", rows: [], bands: [band(10.3, 10.9), band(4.3, 4.95), band(-3.7, -3)] }],
      },
      { name: "east end block", outline: box(208.15, 211.36, 16.7, 27), walls: concrete, roof: flat({ y: 13.2, parapet: 0.85, coping: concrete }) },
      // The stair block between the ranges.
      {
        name: "stair block", outline: box(168.1, 172.5, 16.95, 31.3), bases: [{ to: up(12.2), finish: "sandstone" }], walls: concrete, roof: flat({ y: 13.9, parapet: 0.25, coping: concrete }),
        bands: [band(7.4, 8), band(3.6, 4.3), band(-0.4, 0.2)],
      },
      {
        name: "between", outline: box(161.6, 168.2, 27, 30.57), roof: scanned([[164.96, 12.39, 28.81, 22.9, 180]], edge), bands: [band(7.4, 8), band(3.6, 4.3), band(-0.4, 0.2)],
        faces: [{ on: "s", rows: [row([up(9.2), up(5.1), up(1.2)], [2.4], small), row(0.05, [3.27], glassDoors({ w: 2, h: 2.4, surround: { finish: concrete, wide: 0.2, out: 0.05 } }))] }],
      },
      { name: "between, deck", outline: box(161.6, 168.2, 20.2, 27.1), roof: flat({ y: 13.94, parapet: 0.2, coping: concrete }) },
      { name: "between, north", outline: box(158, 168.4, 16.95, 20.3), roof: scanned([[162.57, 9.65, 17.86, 22.7, 0]], edge), faces: [{ on: "n", rows: [row([up(6.2), up(2.3), up(-1.6)], [3, 7.5], slit(1.1, 1.9))], bands: [band(8, 8.6), band(4.4, 4.95)] }] },
      { name: "court porch", outline: box(168.4, 172.3, 13.4, 17), roof: scanned([[169.56, 1.98, 14.44, 23.4, 270]], edge), faces: [{ on: "n", rows: [row(up(-5.7), [1.95], glassDoors({ w: 1.8, h: 2.3 }))] }] },
      {
        name: "west tower", outline: box(157.95, 161.66, 20, 34.81), bases: [{ to: up(14), finish: "sandstone" }], walls: concrete, roof: flat({ y: 15.9, parapet: 0.65, coping: concrete }),
        bands: [band(11.2, 11.9), band(7.5, 8.15), band(3.6, 4.25), band(-0.4, 0.2)],
      },
      // West range, a storey higher.
      {
        name: "west range", outline: box(121.7, 158.1, 27, 34.14), roof: scanned([[140.53, 13.21, 30.64, 23.5, 180]], edge),
        faces: [{ on: "s", rows: [...bays(36.4, 10.05, [5.3, 1.45]), row(up(-3.35), [10.4, 17.7, 25], framed(2.2, 2))], bands: [band(11.02, 11.55), band(7.5, 8.15), band(4.45, 5.15), band(3.55, 4.1), band(0.55, 1.3)] }],
      },
      { name: "west range deck", outline: box(121.7, 158.1, 22.9, 27.1), foot: 11.5, walls: concrete, roof: flat({ y: 15.8, parapet: 0.35, coping: concrete }) },
      {
        name: "west range, north", outline: box(121.7, 158.1, 16.95, 23), roof: flat({ y: 12.5, parapet: 0.3, coping: concrete }),
        faces: [plain("n", 36.3, [8.7, 4.85, 1], band(11.9, 12.5), band(7.45, 8.05), band(3.6, 4.2), band(-0.25, 0.35))],
      },
      {
        name: "west end", outline: box(118.52, 121.8, 30.4, 35.02), roof: scanned([[119.91, 14.12, 32.79, 23.2, 180]], edge), bands: [band(12.2, 12.9), band(7.5, 8.15), band(3.6, 4.25), band(-0.4, 0.2)],
      },
      {
        name: "west end block", outline: box(118.52, 121.8, 19.8, 30.5), bases: [{ to: up(14), finish: "sandstone" }], walls: concrete, roof: flat({ y: 15.4, parapet: 0.65, coping: concrete }),
        bands: [band(7.5, 8.15), band(3.6, 4.25)],
        faces: [{ on: "w", rows: [row(up(-2.8), [5.15], glassDoors({ w: 1.9, h: 2.5, surround: { finish: concrete, wide: 0.22, out: 0.05 } })), row([up(8.7), up(4.85), up(1)], [5.15], slit(1.1, 2))] }],
      },
      // North range.
      {
        name: "north range, east", outline: box(141.1, 148.9, -16.38, 13.15), roof: scanned([[145.1, 14.03, -1.94, 23.3, 90]], edge),
        faces: [
          plain("e", 29.5, [9.6, 5.75, 1.9, -1.9], band(11.7, 12.15), band(7.75, 8.3), band(3.9, 4.45), band(0, 0.55)),
          { on: ["n", "s"], rows: [], bands: [band(11.7, 12.15), band(7.75, 8.3), band(3.9, 4.45)] },
        ],
      },
      {
        name: "north range, west", outline: box(131.88, 141.2, -16.38, 17), roof: flat({ y: 12.8, parapet: 0.35, coping: concrete }),
        faces: [{ on: "w", rows: [ones(30, [8.7, 4.85, 1, -2.85]), row(up(-3.6), [31.2], glassDoors({ w: 1.9, h: 2.4, surround: { finish: concrete, wide: 0.22, out: 0.05 } }))], bands: [band(12, 12.8), band(7.45, 8.05), band(3.6, 4.2), band(-0.25, 0.35)] }],
      },
      ...([[-16.41, -10.02], [6.45, 12.95]] as const).map(([n, s]) => ({
        name: "west bay " + n, outline: box(129.5, 133.6, n, s), roof: scanned([[132, 14.85, -12.93, 20.2, 270]], edge), bands: [band(7.45, 8.05), band(3.6, 4.2), band(-0.25, 0.35)],
        faces: [{ on: "w", rows: [row([up(9), up(4.85), up(1), up(-2.85)], [1.6, 4.8], slit(0.9, 1.9))] }],
      })),
      { name: "north link", outline: box(134.8, 142.1, -20.58, -16.3), roof: flat({ y: 11.9, parapet: 0.2, coping: concrete }), faces: [{ on: ["e", "w"], rows: [row([up(8.5), up(4.7), up(0.9)], [2.1], slit(1.2, 1.9))] }] },
      { name: "plant house", outline: box(134.9, 138.9, -8.5, -0.7), foot: 12.7, walls: concrete, roof: flat({ y: 14.65, parapet: 0.1, coping: concrete }) },
    ],
    parts: [
      piers({ line: [172.4, 30.57, 208.3, 30.57], at: [1.1, 8.5, 16, 23, 30.05].map((u) => [u, 0.42] as const), from: -7, to: 0.62, out: 0.3 }),
      piers({ line: [208.15, 31.8, 211.36, 31.8], at: [[0.2, 0.36], [2.9, 0.62]], from: -6.9, to: 10.4 }),
      piers({ line: [172.5, 31.3, 172.5, 20.2], at: [[0.3, 0.6]], from: -5.6, to: 12.2 }),
      piers({ line: [168.1, 31.3, 172.5, 31.3], at: [[0.35, 0.7], [3.7, 1.4]], from: -5.6, to: 12.2 }),
      piers({ line: [121.7, 34.14, 158.1, 34.14], at: [0.3, 7.28, 14.56, 21.84, 29.12, 36.1].map((u) => [u, 0.42] as const), from: -4.8, to: 10.05, out: 0.1 }),
      piers({ line: [157.95, 34.81, 161.66, 34.81], at: [[0.25, 0.5], [3.46, 0.5]], from: -4.8, to: 14 }),
      piers({ line: [161.66, 34.81, 161.66, 30.5], at: [[0.25, 0.5]], from: -4.8, to: 14 }),
      piers({ line: [118.52, 35.02, 121.8, 35.02], at: [[0.22, 0.44], [3.06, 0.44]], from: -3.4, to: 12.9 }),
      piers({ line: [148.9, 13.15, 148.9, -16.38], at: [[0.2, 0.4], [29.3, 0.4]], from: -4.4, to: 11.8 }),
      // Photo: a yard for bins, with concrete walls, stands before the east bays.
      wall({ from: [201.2, 32.3], to: [208.2, 32.3], thick: 0.25, top: -3.9, finish: concrete }), wall({ from: [201.2, 32.3], to: [201.2, 35.2], thick: 0.25, top: -4.4, finish: concrete }),
      wall({ from: [208.2, 32.3], to: [208.2, 35.2], thick: 0.25, top: -4.2, finish: concrete }), wall({ from: [206.6, 35.2], to: [208.2, 35.2], thick: 0.25, top: -4.2, finish: concrete }),
      // Photo: a long dark louvred plant screen, the blue air handler at its end, and white fans on the west decks.
      plant({ at: [189, 17], y: 12.6, size: [26, 1, 0.5], kind: "unit" }), plant({ at: [202, 18.4], y: 12.6, size: [3, 1.7, 3], kind: "unit" }), plant({ at: [198, 15], y: 12.6, size: [2, 0.8, 1.6] }),
      plant({ at: [130, 25], y: 15.8, size: [2, 0.9, 1.4] }), plant({ at: [150, 25], y: 15.8, size: [2, 0.9, 1.4] }), plant({ at: [136, 6], y: 12.8, size: [3, 1.2, 2.4] }),
      vents({ at: [[126, 25], [140, 25], [145, 25], [154, 25]], y: 15.8, high: 1.7, radius: 0.2, finish: "steel" }),
    ],
  },
  { footprints: ["Muenzinger Psychology"], clear: [[160, 170, 30, 55]], clearPlanted: [{ x: 178, z: 9, r: 3.5 }, { x: 169, z: 8, r: 4.5 }, { x: 116, z: 26, r: 3 }] },
);
