import {
  beside, block, box, chimney, even, flat, glassDoors, hallSite, loggia, middle, punched, railing, row, scanned, shed, steps, turnedShaft, woodDoors,
  type Edges, type Mass, type Part, type Pt, type Row,
} from "../kit/index.ts";
import { distant, lantern, own, standing, thin } from "./parts/quad.ts";

// McKenna Languages, 1937: a low house of thin sandstone and red tile around a west court, with an arcade under a terrace.
// Outline: survey. Roofs, chimneys, terrace and the raised east landing: laser scan, 2020.
// West court: one small photograph, camera solved with the tower of Old Main behind it, good to 0.3 m.
// The scan shows the terrace edge 1.5 m thick. The photograph shows an open balustrade, which is what stands here.
// Guesses: every window on the other sides, the porch on the north and the end rooms.

const floor = 2.35; // scan: paving of the west court
const up = (y: number) => y - floor;
const stone = "limestone", iron = "black";
const [west, wall, east] = [-241.8, -238.4, -228.85];
const [court0, court1] = [-130.05, -118.1];

const pane = { kind: "sash", finish: iron, frame: 0.055, bar: 0.03 } as const;
const window = (w: number, h: number, lights: [number, number]) => punched({ w, h, deep: 0.24, surround: null, sill: { finish: stone, high: 0.1, out: 0.05 }, fill: { ...pane, lights } });
const upper = window(1.05, 1.35, [2, 3]), ground = window(1.05, 1.6, [2, 4]), small = window(0.9, 0.85, [2, 2]), slit = window(0.4, 0.7, [1, 2]);
const zs = (x: number, ...list: number[]) => beside(...list.map((z): Pt => [x, z]));
const two = (at: Row["at"]): Row[] => [thin(row(up(6.45), at, upper)), thin(row(up(3.35), at, ground))];

const eaves: Edges = { over: 0.3, overRake: 0.02, thick: 0.13 };
const eastSlope = [-231.97, 9.86, -123.14, 23.3, 90] as const;
const arcade = loggia({
  bays: 3, w: 2.6, pier: 1.4, columns: null, h: 2.93, head: "round", surround: null,
  fill: {
    kind: "room", deep: 2.9, walls: "sandstoneThin", ceiling: "concrete", floor: "concrete",
    back: [
      { at: 1.0, put: woodDoors({ w: 1.1, h: 2.3, deep: 0.15, surround: null, doors: { leaves: 1, finish: iron } }) },
      { at: 5.3, sill: 0.75, put: window(1.1, 1.5, [2, 3]) }, { at: 9.4, sill: 0.75, put: window(1.1, 1.5, [2, 3]) },
    ],
  },
});
const arches = [-128.65, -124.65, -120.65];
/** North and south edges of the piers between the arches. */
const piers = [court0, ...arches.flatMap((z) => [z - 1.3, z + 1.3]), court1].flatMap((z, i, all) => (i % 2 ? [] : [[z, all[i + 1]] as const]));

const masses: Mass[] = [
  {
    name: "north block", outline: box(west, east, -136.5, court0), roof: scanned([[-238.31, 9.73, -133.13, 23.4, 270], eastSlope], eaves),
    faces: [
      { on: 0, rows: [thin(row(up(7.2), middle(-3.6, 0, 3.6), upper))] },
      { on: 1, rows: [...two(middle(-1.6, 1.6)), thin(row(up(0.95), middle(-1.6, 1.6), small))] },
      { on: 2, rows: [thin(row(up(6.75), beside([-239.6, court0]), upper))] },
      { on: 3, rows: two(middle(-1.5, 1.5)) },
    ],
  },
  {
    name: "middle", outline: box(wall, east, court0, court1), roof: scanned([[-236.7, 9.43, -123.97, 23.5, 270], eastSlope], eaves),
    faces: [
      { on: 1, rows: [...two(even(4, 0.8, 0.8)), thin(row(up(0.95), even(4, 0.8, 0.8), small))] },
      { on: 3, rows: [thin(row(up(6.45), zs(wall, ...arches), window(1.05, 1.6, [2, 4])))] },
    ],
  },
  {
    name: "terrace", outline: box(west, wall + 0.05, court0, court1), roof: flat({ y: 6.2, parapet: 0.02, coping: stone, copingHigh: 0.05, copingOut: 0 }),
    faces: [{ on: 3, rows: [row(0, zs(west, arches[1]), arcade)] }],
  },
  {
    name: "south block", outline: box(west, east, court1, -111.2), roof: scanned([[-239.09, 9.38, -111.62, 23.2, 270], eastSlope], eaves),
    faces: [
      { on: 0, rows: [thin(row(up(6.75), beside([-239.6, court1]), upper))] },
      { on: 1, rows: two(middle(-1.8, 1.8)) },
      { on: 3, rows: [
        thin(row(up(6.6), zs(west, -115.65), upper)), thin(row(up(4.17), zs(west, -112.98), slit)),
        row(up(2.93), zs(west, -115.5), woodDoors({ w: 1.15, h: 2.4, deep: 0.3, surround: { finish: stone, wide: 0.24, out: 0.05, moulded: true }, doors: { leaves: 1, leaf: 2.1, finish: iron } })),
      ] },
    ],
  },
  {
    name: "neck", outline: box(west, -232.2, -111.2, -104), roof: scanned([[-239.09, 9.38, -111.62, 23.2, 270], [-235.07, 9.3, -108.09, 22.6, 90]], eaves),
    faces: [{ on: 1, rows: two(zs(-232.2, -109.2)) }, { on: 3, rows: [thin(row(up(6.6), zs(west, -110.45), upper)), thin(row(up(3.4), zs(west, -110.3), window(0.95, 1.25, [2, 3])))] }],
  },
  {
    name: "south range", outline: box(-256.1, -217.2, -107.3, -96.55), roof: scanned([[-239.35, 9.29, -99.56, 23.1, 180], [-225.99, 9.38, -104.58, 23, 0]], eaves),
    faces: [
      { on: 0, rows: two(beside(...[-253.6, -250.4, -247.2, -244, -229.6, -226.4, -223.2, -220].map((x): Pt => [x, -107.3]))) },
      { on: 1, rows: [thin(row(up(6.45), zs(-217.2, -105.2, -98.6), upper)), thin(row(up(3.75), zs(-217.2, -105.2, -98.6), window(1.05, 1.4, [2, 3]))), row(up(2.87), zs(-217.2, -101.44), glassDoors({ w: 1.6, h: 2.5, deep: 0.3, surround: { finish: stone, wide: 0.24, out: 0.05 }, doors: { leaves: 2, leaf: 2.1, finish: iron } }))] },
      { on: 2, rows: two(even(11, 1, 1)) },
      { on: 3, rows: two(zs(-256.1, -105.2, -98.6)) },
    ],
  },
  { name: "porch", outline: box(west, -232.6, -140.3, -136.4), roof: shed({ eave: 5.6, pitch: 23.2, falls: "n", ...eaves }), faces: [{ on: 0, rows: [thin(row(up(3.0), even(3, 1, 1), ground))] }, { on: [1, 3], rows: [thin(row(up(3.0), middle(), ground))] }] },
  // Raised roofs behind the end chimneys.
  ...([[-222.3, -218.6], [-254.4, -250.5]] as const).map(([a, b]): Mass => ({ name: "headroom", outline: box(a, b, -102.7, -99.75), foot: 9, roof: shed({ eave: 10.15, pitch: 16.5, falls: "n", ...eaves, over: 0.08 }), faces: [{ on: 2, rows: [] }] })),
  chimney({ at: [-233.45, -130.0], size: [3.1, 1.5], foot: 9, top: 13.3, openings: [3, 1], walls: "sandstoneThin" }),
  chimney({ at: [-233.45, -117.55], size: [3.1, 1.5], foot: 9, top: 13.3, openings: [3, 1], walls: "sandstoneThin" }),
  chimney({ at: [-218.0, -101.3], size: [1.9, 2.5], foot: 8.5, top: 13.05, openings: [1, 2], walls: "sandstoneThin" }),
  chimney({ at: [-255.15, -101.3], size: [1.9, 2.5], foot: 8.5, top: 13.05, openings: [1, 2], walls: "sandstoneThin" }),
];

/** Balustrade of the terrace: stretches of balusters between solid lengths of wall, under one coping. */
const balustrade: Part = own([west, arches[1]], "w", (sink, f) => {
  const half = 1.36, gaps = arches.map((z) => z - arches[1]);
  // Seen from the court, left is north.
  const [u0, u1] = [court0 - arches[1], court1 - arches[1]];
  block(sink, stone, f, [u0, u1], [6.93, 7.07], [-0.36, 0.05], { back: true, bottom: true });
  block(sink, stone, f, [u0, u1], [6.05, 6.24], [-0.3, 0.05], { back: true, bottom: true });
  // Kerb at the foot of the arcade. It runs in under the arches, a little above the floor, so the two do not flicker.
  block(sink, "concrete", f, [u0, u1], [1.9, floor + 0.01], [-0.5, 0.06], { back: true });
  let from = u0;
  for (const g of [...gaps, null]) {
    const to = g === null ? u1 : g - half;
    if (to > from + 0.05) block(sink, "sandstoneThin", f, [from, to], [6.24, 6.93], [-0.3, 0], { back: true });
    if (g === null) break;
    from = g + half;
    if (sink.far) { block(sink, stone, f, [g - half, g + half], [6.3, 6.8], [-0.2, -0.1], { back: true }); continue; }
    for (let i = 0; i < 10; i++) {
      const p = f.at(g - half + 0.135 + i * 0.272, 6.24, -0.13);
      turnedShaft(sink, stone, p, [[0, 0.075], [0.07, 0.075], [0.09, 0.05], [0.22, 0.078], [0.36, 0.06], [0.55, 0.042], [0.61, 0.07], [0.69, 0.07]], 8);
    }
  }
  if (sink.far) return;
  // Stone water spouts between the arches.
  for (const g of [-2, 2]) for (const [r, out] of [[0.13, 0.05], [0.09, 0.16]]) sink.face(stone, Array.from({ length: 12 }, (_, i) => f.at(g + Math.sin((i * Math.PI) / 6) * r, 5.98 + Math.cos((i * Math.PI) / 6) * r, out)), f.out);
});

/** Rings of thin stones set on edge around the arches. */
const rings: Part = own([west, arches[1]], "w", (sink, f) => {
  const n = 34, [r0, r1] = [1.3, 1.67], y = floor + 2.93 - 1.3;
  for (const z of arches) {
    const u = z - arches[1], p = (i: number, r: number) => { const a = (i * Math.PI) / n; return f.at(u - Math.cos(a) * r, y + Math.sin(a) * r, 0.02); };
    for (let i = 0; i < n; i++) {
      const t = [0.92, 1.05, 0.84, 1, 1.12, 0.9, 1.03][(i * 5) % 7];
      sink.tone = [t, t * 0.97, t * 0.93];
      sink.face("buffRock", [p(i + 0.06, r0), p(i + 0.94, r0), p(i + 0.94, r1), p(i + 0.06, r1)], f.out);
    }
  }
  sink.tone = [1, 1, 1];
}, false);

/** Stone shelf on brackets over the court door. */
const shelf: Part = own([west, -115.5], "w", (sink, f) => {
  block(sink, stone, f, [-1.05, 1.05], [6.15, 6.3], [0, 0.4], { bottom: true });
  if (!sink.far) for (const u of [-0.85, -0.28, 0.28, 0.85]) block(sink, stone, f, [u - 0.09, u + 0.09], [5.97, 6.15], [0, 0.3], { bottom: true });
});

export const mckenna = hallSite(
  {
    name: "McKenna Languages", floor, walls: "sandstoneThin", masses,
    parts: [
      distant(masses), balustrade, rings, shelf,
      lantern({ at: [[west, -115.25]], faces: "w", y: 5.62, high: 0.32, radius: 0.14, out: 0.55 }),
      steps({ at: [west, -115.5], faces: "w", wide: 1.9, top: 2.93, landing: 1.3, cheeks: null, rails: "sides" }),
      // Scan: level at 2.85 along the east end, down to 1.9 at its south.
      steps({ at: [-216.0, -107.4], faces: "s", wide: 2.35, top: 2.87, landing: 7.0, tread: 0.32, riser: 0.16, cheeks: null, rails: "sides" }),
      railing({ path: [[-217.1, 2.87, -107.3], [-214.9, 2.87, -107.3], [-214.9, 2.87, -100.4]] }),
    ],
  },
  { footprints: ["McKenna Languages"], clear: [[-219, -194, -104.54, -98.34], [-238, -207, -128, -118]], ownWalls: true,
    // The arcade is open: only its piers and its back wall stop the walker.
    rings: [
      ...standing(masses.filter(({ name }) => name !== "terrace")),
      ...[box(west + 2.9, wall + 0.05, court0, court1), ...piers.map(([a, b]) => box(west, west + 0.45, a, b))].map((outline) => outline.map(([x, z]) => ({ x, z }))),
    ],
    walk: (base) => (x, z) => (x > west && x < west + 2.9 && z > court0 && z < court1 ? floor : base(x, z)),
    // The measured ground runs under the terrace and would come up through the paving.
    grade: (base) => (x, z) => (x > west && x < wall && z > court0 && z <= -118 ? Math.min(base(x, z), 2.25) : base(x, z)),
  },
);
