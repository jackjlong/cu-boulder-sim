import {
  arc, box, chimney, even, flat, middle, plant, punched, railing, row, scanned, serviceDoor, steps, storefront, type Band, type HallPlan, type Mass, type Opening, type Pt,
} from "../kit/index.ts";

// Dal Ward Athletic Center. Roof planes and outline: laser scan, 2020, and survey way/46371963, which agree. The field side was read
// from the 2016 end zone photograph and the street side from the aerials and the photograph of the north-east corner. The long west
// and east walls carry the small square windows of the field side, which is a guess.

const floor = -14.9;
const up = (y: number) => y - floor;
const band = (y: number, high = 0.25): Band => ({ y: up(y), high, out: 0.07, finish: "limestone" });
const base = [{ to: up(-14.4), finish: "limestone" as const, out: 0.08 }];
const raised = { raised: { up: 0.28, coping: "limestone" as const, thick: 0.42, high: 0.18, out: 0.1 }, over: 0.45 };

const square = punched({ w: 1.2, h: 1.5, surround: { wide: 0.12 }, sash: { lights: [2, 1] } });
const large = punched({ w: 2.3, h: 2.9, surround: null, lintel: { finish: "panels", high: 0.45, horn: 0, out: 0.02 }, sash: { lights: [2, 2] } });

const west: Pt[] = [[303.7, -198.5], [323.05, -198.5], [323.05, -171.73], [309.6, -171.73], [309.6, -179.1], [303.7, -179.1]];
const east: Pt[] = [[349.8, -198.5], [369.07, -198.5], [369.07, -179.5], [363.27, -179.5], [363.27, -171.98], [349.8, -171.98]];
const roundel: Opening = punched({ w: 1.8, h: 1.8, head: "round", rise: 0.9, deep: 0.05, surround: { wide: 0.1, foot: true }, sill: null, fill: { kind: "blind", finish: "limestone", panel: true } });
const sign = (w: number, h: number): Opening => punched({ w, h, deep: 0.04, surround: null, sill: null, fill: { kind: "blind", finish: "black" } });

const wings: Mass[] = [
  {
    name: "west wing", outline: west, bases: base, bands: [band(-4.65)],
    roof: scanned([[312.63, 1.31, -186.45, 28, 270], [321.79, 4.16, -185.96, 27, 90.1]], raised),
    faces: [
      { on: 0, rows: [row(up(0.6), [3.2], punched({ w: 0.9, h: 1.7 })), row(0.1, [15.2], serviceDoor({ w: 5.6, h: 4.1, doors: { leaves: 2 } }))], bands: [band(-4.65)] },
      { on: 5, rows: [row(up(-8.6), even(6, 1, 1), square)], bands: [band(-4.65)] },
      { on: 4, rows: [row(up(-8.5), [1.65, 3.95], punched({ w: 1.05, h: 1.45 }))], bands: [band(-4.65)] },
      { on: 2, rows: [row(up(-8.55), [1.6], square), row(up(-13.7), [1.6], punched({ w: 1.2, h: 2.1 })), row(up(0.9), [10.2], roundel), row(up(-3), [9.1], sign(2.1, 2))], bands: [band(-4.65)] },
    ],
  },
  {
    name: "east wing", outline: east, bases: base, bands: [band(-4.65)],
    roof: scanned([[360.13, 1.26, -186.78, 28, 89.9], [350.33, 3.88, -186.27, 27.2, 270]], raised),
    faces: [
      { on: 0, rows: [row(up(0.6), [16.6], punched({ w: 0.9, h: 1.7 })), row(up(-14), [3.8], serviceDoor({ w: 2.4, h: 2.5, doors: { leaves: 2 } }))], bands: [band(-4.65)] },
      { on: 1, rows: [row(up(-8.6), even(6, 1, 1), square)], bands: [band(-4.65)] },
      { on: 2, rows: [row(up(-7.9), [2.95], punched({ w: 1.05, h: 1.45 }))], bands: [band(-4.65)] },
      { on: 4, rows: [row(up(-7.85), [11.5], square), row(up(-12.9), [11.5], punched({ w: 1.2, h: 2.1 })), row(up(0.9), [2.9], roundel), row(up(-2.8), [4.2], sign(2.1, 2))], bands: [band(-4.65)] },
    ],
  },
];
const middleRoofs: Mass[] = [
  { name: "north slope", outline: box(323, 349.9, -199.3, -190.5), roof: scanned([[336.24, 0.33, -194.78, 32.3, 0]], { over: 0.45 }), faces: [{ on: "n", rows: [row(up(-4.2), even(8, 0.4, 0.4), punched({ w: 2.6, h: 1.2, surround: null, sill: null, sash: { lights: [4, 1] } }))] }, { on: "s", walls: "metal" }] },
  { name: "south slope", outline: box(323, 349.9, -181, -171.4), roof: scanned([[336.3, 0.93, -176.97, 32.3, 180]], { over: 0.45 }), faces: [{ on: "n", walls: "metal" }] },
  { name: "well", outline: box(323, 349.9, -190.7, -180.8), roof: flat({ y: 1.07, parapet: 0 }) },
];

const upper = [2, 5, 8, 11.1, 14.1, 17.2, 29.5, 32.6, 35.6, 38.7, 41.7, 44.8];
const street: Mass[] = [
  {
    name: "street block", outline: box(312.73, 359.9, -202.2, -198), roof: flat({ y: -3.9, parapet: 0.1, copingHigh: 0.3, copingOut: 0.14 }), bases: [{ to: up(-15), finish: "limestone", out: 0.08 }],
    faces: [{
      on: "n",
      // Seen from the street the left end is the east one.
      rows: [
        row(up(-8.75), upper, punched({ w: 1.25, h: 1.55, surround: { wide: 0.14 } })),
        row(up(-8.9), [19.8, 25.8], punched({ w: 2.1, h: 1.7, surround: { wide: 0.14 }, sash: { lights: [3, 1] } })), row(up(-9.7), [22.8], punched({ w: 1.9, h: 2.5, surround: { wide: 0.14 } })),
        row(up(-15), [2.4, 5.35, 8.3, 39, 42.1, 45.2], punched({ w: 2.3, h: 3.75, surround: { wide: 0.1, head: 0.7, finish: "panels" }, sash: { lights: [2, 3] } })),
        row(up(-14), [11.8, 15.1, 31.6, 34.7], punched({ w: 1.6, h: 2.4, surround: { wide: 0.12 }, sash: { lights: [2, 2] } })),
      ],
    }],
  },
  {
    // Curved entrance with a terrace on top.
    name: "entrance", outline: [...arc(336.1, -197.5, 7, -49, 49, 8), [341.4, -198.5], [330.8, -198.5]], roof: flat({ y: -10.05, parapet: 1.35, coping: "limestone" }), bands: [band(-10.95, 0.2)],
    faces: [{ on: ["n", "ne", "nw"], rows: [row(0.05, middle(), storefront({ w: 1.12, h: 3.9, cols: 1, deep: 0.35 }))], bands: [band(-10.95, 0.2)] }],
  },
  { name: "landing", outline: box(359.9, 366.9, -200.6, -198.3), walls: "limestone", roof: flat({ y: -14, parapet: 0 }) },
];

const pair = (sill: number, h: number) => punched({ w: 1.95, h, surround: null, sash: { lights: [2, 2] }, lintel: { finish: "panels", high: 0.5, horn: 0, out: 0.02 } });
const front: Mass[] = [
  {
    name: "field front west", outline: box(313.1, 323.1, -172, -168.55), roof: flat({ y: -3.7, parapet: 0.2 }), bands: [band(-4.7)],
    faces: [{ on: "s", rows: [row(up(-14.1), [1.85, 4.85, 7.95], large), row(up(-8.6), [1.85, 7.95], punched({ w: 2.3, h: 2, surround: null })), row(up(-9.4), [4.85], punched({ w: 2.3, h: 2.8, rail: 1, surround: null }))], bands: [band(-4.7)] }],
  },
  {
    name: "field front middle", outline: box(323, 350.1, -172, -170.6), roof: flat({ y: -3.7, parapet: 0.2 }), bands: [band(-4.7)],
    faces: [{ on: "s", rows: [row(up(-14.1), [1.5, 4.1, 7.15, 10.2, 13.35, 16.35, 19.45, 22.5, 25.1], pair(-14.1, 2.95)), row(up(-9.2), [1.5, 4.1, 7.15, 19.45, 22.5, 25.1], pair(-9.2, 2.25)), row(up(-9.2), [10.2, 13.35, 16.35], punched({ w: 2.05, h: 2.9, rail: 1, surround: null }))], bands: [band(-4.7)] }],
  },
  {
    name: "field front east", outline: box(350, 359.5, -172, -168.9), roof: flat({ y: -3.7, parapet: 0.2 }), bands: [band(-4.7)],
    faces: [{ on: "s", rows: [row(up(-13.7), [1.6, 4.7, 7.75], large), row(up(-8.1), [1.6, 7.75], punched({ w: 2.3, h: 2, surround: null })), row(up(-9), [4.7], punched({ w: 2.3, h: 2.8, rail: 1, surround: null }))], bands: [band(-4.7)] }],
  },
];

/** Roof over the walk in front of the middle, level with the fronts beside it. */
front.push({ name: "field canopy", outline: box(323, 350.1, -170.7, -168.6), foot: -4.6, soffit: "concrete", roof: flat({ y: -3.7, parapet: 0.2 }), bands: [] });

export const dalWardHall: HallPlan = {
  name: "Dal Ward",
  floor,
  masses: [
    ...wings, ...middleRoofs, ...street, ...front,
    ...[323.92, 348.25].map((x) => chimney({ at: [x, -171.7], size: [2.26, 2.3], foot: -5, top: 6.1, openings: [3, 0] })),
  ],
  parts: [
    plant({ at: [326.8, -186.4], y: 1.07, size: [2.6, 1.1, 1.8] }), plant({ at: [331.8, -185], y: 1.07, size: [1.6, 0.9, 1.4] }), plant({ at: [343, -187], y: 1.07, size: [6, 1.3, 3.2], kind: "screen" }),
    railing({ path: [[359.95, -14, -200.55], [366.85, -14, -200.55], [366.85, -14, -198.5]] }),
    steps({ at: [366.9, -199.5], faces: "e", wide: 1.7, top: -14, landing: 0.05, bottom: -16.6, cheeks: { finish: "limestone", cap: "limestone", high: 0.3, wide: 0.25 }, rails: "sides" }),
  ],
};
