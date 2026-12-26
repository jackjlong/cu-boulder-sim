import {
  arched, box, chimney, even, flat, hip, loggia, middle, paired, panel, plant, portal, punched, railing, row, scanned, shed,
  storefront, type Band, type FaceSpec, type HallPlan, type Mass, type Opening, type Part, type Pt,
} from "../kit/index.ts";

// Champions Center, 2015. Roof planes, decks and walls: laser scan, 2020. Windows: the aerial from the east (CHMP-champions-aerial-ne),
// the terrace photograph and the 2016 view from the west stand. The survey ring stands 2.5 m east and 1.5 m north of the scan, so
// the building follows the scan. Floors repeat every 4.45 m.

const floor = -6.6; // the terrace over the seats
const up = (y: number) => y - floor;
const trim: Band = { y: 0, high: 0.2, out: 0.06, finish: "limestone" };
const band = (y: number, high = 0.2): Band => ({ ...trim, y: up(y), high });
const pale = "limestone" as const;

const light = punched({ w: 1.45, h: 2.45, surround: { wide: 0.13 }, sash: { lights: [2, 2] } });
const wide = punched({ w: 1.6, h: 2.45, surround: { wide: 0.13 }, sash: { lights: [2, 2] } });
const low = punched({ w: 1.55, h: 3.3, surround: { wide: 0.12 }, sash: { lights: [2, 3] } });
const base = punched({ w: 1.55, h: 1.7, surround: null, sill: null, sash: { lights: [2, 1] } });
const slot = punched({ w: 1.5, h: 6.9, deep: 0.3, surround: { wide: 0.16 }, sash: { lights: [2, 6] } });
const clere = punched({ w: 1.9, h: 0.95, surround: null, sill: null, sash: { lights: [2, 1] } });
/** Heights of the three upper floors. */
const floors = [-5, -0.4, 4.05].map(up);

const north = [[414.71, 13.04, -187.02, 22.2, 180.1], [413.15, 12.28, -193.07, 33.5, 0.1]] as const;
/** The corner behind the tower stands 1.2 m higher. */
const raised = (planes: readonly (readonly [number, number, number, number, number])[]) => planes.map(([x, y, z, pitch, to]) => [x, y + 1.22, z, pitch, to] as const);
const east = [[434.53, 13.01, -169.48, 22.0, 270.2], [439.8, 12.9, -166.28, 33.5, 90.2]] as const;

// Street front to the north: a tile skirt over the lower floors, a tall glazed middle over a pillared bay.
const northWall = -197.5, skirtNorth = -199.1;
const northWing: Mass[] = [
  {
    name: "north wing west", outline: box(398, 408.9, northWall, -183.7), roof: scanned(north, { over: 0.45 }), bands: [band(3.5)],
    faces: [{ on: "n", rows: [row(floors, [2.3, 5.5, 8.7], light)], bands: [band(3.5)] }],
  },
  {
    name: "north wing east", outline: box(427.6, 430.7, northWall, -183.7), roof: scanned(north, { over: 0.45 }),
    faces: [{ on: "n", rows: [row(floors, [1.75], light)], bands: [band(3.5)] }],
  },
  {
    name: "north corner", outline: box(430.6, 438, northWall, -183.2), roof: scanned(raised(north), { over: 0.45 }),
    faces: [{ on: "n", rows: [row(floors, [3.2, 6.1], light)], bands: [band(3.5)] }],
  },
  {
    name: "north clerestory", outline: box(408.8, 427.7, -195.2, -183.7), roof: scanned(north, { over: 0.3 }), walls: pale,
    faces: [{ on: "n", rows: [row(up(9.55), even(5, 1.2, 1.2), clere)] }],
  },
  {
    name: "north middle", outline: box(408.8, 427.7, northWall - 0.02, -195), roof: flat({ y: 9.0, parapet: 0.45, coping: pale }),
    faces: [{ on: "n", rows: [row(up(0.05), even(5, 0.4, 0.4), slot)], bands: [band(3.5)] }],
  },
  {
    name: "north bay", foot: -7, outline: box(408.8, 427.7, skirtNorth - 0.2, -197.5), roof: flat({ y: -0.35, parapet: 0.35, coping: pale }),
    faces: [{ on: "n", rows: [row(up(-6.4), middle(), storefront({ w: 17.6, h: 5.2, deep: 0.8, cols: 5, stone: 0.9, stoneFinish: "sandstone", sash: { lights: [3, 2] } }))] }],
  },
  {
    name: "north skirt", outline: box(394.6, 438, skirtNorth, -197.5), roof: shed({ eave: -6.75, pitch: 23.5, falls: "n", over: 0.45 }),
    bases: [{ to: up(-12.9), finish: pale, out: 0.16 }],
    faces: [{ on: "n", rows: [row(up(-12.05), even(12, 0.6, 0.6), low), row(up(-17.7), [14, 17.4, 20.8, 24.2, 27.6, 31, 34.4], base)] }],
  },
];

const eastWall = 443.1, skirtEast = 446;
const eastWing: Mass[] = [
  {
    name: "east wing south", outline: box(431.9, eastWall, -165.4, -155), roof: scanned(east, { over: 0.45 }),
    faces: [{ on: "e", rows: [row(floors, [2.4, 5.4, 8.4], light)], bands: [band(3.5)] }],
  },
  {
    name: "east wing north", outline: box(431.9, eastWall, -182.7, -181), roof: scanned(east, { over: 0.45 }), faces: [{ on: "e", bands: [band(3.5)] }],
  },
  {
    name: "east corner", outline: box(431.9, eastWall, -190.5, -182.6), roof: scanned(raised(east), { over: 0.45 }),
    faces: [{ on: "e", rows: [row(floors, [1.5, 4.1, 6.5], light)], bands: [band(3.5)] }],
  },
  {
    name: "east clerestory", outline: box(431.9, 440.4, -181.1, -165.3), roof: scanned(east, { over: 0.3 }), walls: pale,
    faces: [{ on: "e", rows: [row(up(9.9), even(5, 0.9, 0.9), punched({ w: 1.7, h: 1.6, surround: null, sill: null }))] }],
  },
  {
    name: "east middle", outline: box(440.2, eastWall + 0.02, -181.1, -165.3), roof: flat({ y: 8.7, parapet: 0.9, coping: pale }),
    faces: [{ on: "e", rows: [row(up(0.05), even(5, 0.4, 0.4), slot)], bands: [band(3.5)] }],
  },
  {
    name: "east bay", foot: -7, outline: box(442.9, skirtEast + 0.2, -181.1, -165.3), roof: flat({ y: -0.35, parapet: 0.35, coping: pale }),
    faces: [{ on: "e", rows: [row(up(-6.4), middle(), storefront({ w: 14.6, h: 5.2, deep: 0.8, cols: 5, stone: 0.8, stoneFinish: "sandstone", sash: { lights: [3, 2] } }))] }],
  },
  {
    name: "east skirt", outline: box(442.9, skirtEast, -190, -152.6), roof: shed({ eave: -6.8, pitch: 20, falls: "e", over: 0.45 }),
    bases: [{ to: up(-12.4), finish: pale, out: 0.16 }],
    faces: [{ on: "e", rows: [row(up(-12.05), even(11, 0.8, 0.4), low), row(up(-17.6), [30, 33.4], base)] }],
  },
];

// South-east block beside the club, with gables to the east and to the north.
const southEast: Mass[] = [
  {
    name: "south-east block", outline: box(432, 445, -152, -142.1), roof: scanned([[438.05, 16.82, -144.33, 33.3, 180], [442.5, 17.14, -149.37, 33.4, 0]], { over: 0.4, overRake: 0.35 }),
    bases: [{ to: up(-11), finish: pale, out: 0.1 }],
    faces: [
      { on: "e", rows: [row(up(12.6), middle(), paired({ w: 4.4, h: 1.9, cols: 4, stone: 0.14, surround: { wide: 0.14 } })), row([up(7.4), up(2.6), up(-1.8)], middle(-2.4, 2.4), light)], bands: [band(11.9), band(1.2)] },
      { on: "w", rows: [row(up(12.2), [6.9], panel({ w: 5, h: 2.2, fill: { kind: "blind", finish: "dark" } }))] },
    ],
  },
  { name: "south-east cross gable", outline: box(432.3, 443, -156.2, -147), roof: scanned([[440.07, 17.04, -152.43, 33.1, 90], [435.56, 17.34, -151.88, 32.3, 270]], { over: 0.4, overRake: 0.35 }), faces: [{ on: "n", rows: [row(up(12.9), middle(-0.8, 0.8), punched({ w: 0.9, h: 1.6 }))] }] },
  {
    name: "east porch", outline: box(444.8, 446.4, -152.9, -143.6), walls: pale, roof: flat({ y: -4, parapet: 0.4 }),
    faces: [{ on: "e", rows: [row(up(-7.6), even(3, 0.4, 0.4), wide), row(up(-12.75), even(3, 0.4, 0.4), storefront({ w: 1.9, h: 3.1, cols: 2, fill: { kind: "doors", style: "glazed", leaf: 2.3 } }))], bands: [band(-8.3)] }],
  },
  chimney({ at: [433.4, -155.6], size: [1.9, 1.9], foot: 12, top: 19.6, openings: [2, 2], roof: { cover: "tile" } }),
];

// North-west pavilion with gables to the west, the north and the east.
const pavilion: Mass[] = [
  {
    name: "pavilion", outline: box(384.9, 398.4, -199, -186.4), roof: scanned([[386.56, 15.97, -194.72, 33.7, 0], [394.35, 15.74, -189.87, 32.3, 180]], { over: 0.4, overRake: 0.35 }),
    faces: [
      { on: "w", rows: [row(up(8.1), middle(-1.8, 1.8), punched({ w: 1.5, h: 2.4 })), row([up(3.9), up(-0.6)], middle(-1.8, 1.8), wide)], bands: [band(7.3)] },
      { on: "e", rows: [row(up(12.2), middle(-0.7, 0.7), punched({ w: 0.8, h: 1.4 }))] },
    ],
  },
  {
    name: "pavilion north", outline: box(385, 398.3, -199.4, -192.6), roof: scanned([[388.9, 15.76, -197.16, 34, 270], [393.78, 15.9, -197.78, 33.7, 90]], { over: 0.4, overRake: 0.35 }),
    faces: [{ on: "n", rows: [row(up(7.9), middle(-2.05, 0, 2.05), punched({ w: 1.75, h: 3.5, sash: { lights: [2, 3] } })), row([up(4), up(-0.4)], middle(-4.2, 0, 4.2), wide)], bands: [band(7.1)] }],
  },
  chimney({ at: [396.8, -194.1], size: [2.9, 3.4], foot: 10, top: 19.35, style: "plain" }),
  {
    name: "north entrance", outline: box(383.8, 394.7, -200.7, -198.8), walls: pale, roof: flat({ y: -4.9, parapet: 0.45 }),
    faces: [{ on: "n", rows: [row([up(-8.7), up(-13.3)], even(3, 0.4, 0.4), punched({ w: 1.8, h: 2.5 })), row(up(-17.9), even(3, 0.4, 0.4), storefront({ w: 1.9, h: 3.4, cols: 2, fill: { kind: "doors", style: "glazed", leaf: 2.3 } }))], bands: [band(-9.6)] }],
  },
  { name: "west stair", outline: box(383.1, 385.2, -199.2, -192), roof: shed({ eave: -2.55, pitch: 29, falls: "w", over: 0.3 }) },
  { name: "west stair bend", outline: [[383.1, -192.4], [378.5, -183.9], [380.5, -182.7], [385.6, -192]], roof: shed({ eave: -2.55, pitch: 27, falls: 298, over: 0.3 }) },
];

// Block that faces the field with a wide gable.
const block: Pt[] = [[377.28, -178.11], [385.2, -193.8], [400.4, -186.2], [392.48, -170.44]];
const field: Mass[] = [
  {
    name: "field gable", outline: block, roof: scanned([[393.42, 14.02, -181.83, 22.4, 116.6], [384.88, 13.83, -183.42, 22.4, 296.6]], { over: 0.35, overRake: 0.3 }),
    faces: [
      {
        on: 3,
        rows: [
          row(up(-1.75), middle(-4.25, 0, 4.25), punched({ w: 2.4, h: 9.1, deep: 0.35, surround: { wide: 0.16, head: 0.4 }, rows: [4.2, 0.9, 4], stone: 0.12, stoneFinish: "metal", sash: { lights: [2, 2] } })),
          row(0, middle(-4.25, 0, 4.25), storefront({ w: 2.4, h: 2.6, cols: 2, fill: { kind: "doors", style: "glazed", leaf: 2.2 } })),
          row(up(12), middle(), arched({ w: 2.3, h: 1.45, rise: 1.15, surround: { wide: 0.12 }, sash: { lights: [3, 1] } })),
        ],
        bands: [band(7.45, 0.24), band(-3.0, 0.24)],
      },
      { on: 0, rows: [row(floors, [3, 6.2], punched({ w: 0.8, h: 2.45 }))] },
    ],
  },
  chimney({ at: [396.2, -175.4], size: [1.3, 1.3], foot: 9, top: 15.4, openings: [1, 1] }),
];

/** Two storeys of open bays under a row of small windows, on both arms of the bend. */
const arm = (): FaceSpec["rows"] => [
  row(up(4.25), even(8, 0.2, 0.2), punched({ w: 1.2, h: 2.4, surround: null, sill: null, sash: { lights: [2, 2] } })),
  row(up(-1.3), middle(), loggia({ w: 2.75, h: 3.05, bays: 4, pier: 0.85, columns: null, rail: 1.05, deep: 2.2, room: { ceiling: "concrete", floor: "concrete", walls: pale, back: [{ at: 7.2, put: storefront({ w: 13.6, h: 2.8, cols: 8 }) }] } })),
  row(0, middle(), loggia({ w: 2.75, h: 2.9, bays: 4, pier: 0.85, columns: null, deep: 2.2, room: { ceiling: "concrete", floor: "concrete", walls: pale, back: [{ at: 7.2, put: storefront({ w: 13.6, h: 2.7, cols: 8 }) }] } })),
];
const deck: Mass = {
  name: "deck", outline: [[392.48, -170.44], [398, -184.2], [432.1, -184.2], [432.1, -143], [406.9, -143], [406.81, -146.44], [403.15, -161.15]],
  roof: flat({ y: 8.55, parapet: 1, coping: pale, wall: 0.4 }),
  faces: [
    { on: 6, rows: arm(), bands: [band(3.75), band(7.05), band(-1.6)] },
    { on: 5, rows: arm(), bands: [band(3.75), band(7.05), band(-1.6)] },
    { on: 4, rows: [row([up(4.1), up(-0.6)], [1.7], light)], bands: [band(3.75), band(7.05), band(-1.6)] },
    {
      on: 3,
      rows: [row(up(0.4), [3.8, 7.4, 10.9, 14.4, 17.8], punched({ w: 1.2, h: 6.2, sash: { lights: [2, 5] } })), row([up(4.1), up(-0.6)], [1.4], light), row(up(-4.4), [7.4, 10.9, 14.4], wide)],
      bands: [band(7.05), band(-1.6)],
    },
  ],
};
/** The eave of the deck stands up to 1.5 m outside the wall. Two pieces, because a soffit has to be convex. */
const eave = ([
  [[393, -170.5], [394.5, -172], [404.5, -161], [402.4, -159]],
  [[402.4, -159], [404.5, -161], [407.5, -148], [406.4, -148]],
] as Pt[][]).map((outline, i): Mass => ({ name: `deck eave ${i + 1}`, foot: 8.25, soffit: "concrete", walls: pale, roof: flat({ y: 9.05, parapet: 0 }), outline }));
const south: Mass = { name: "south skirt", outline: box(413, 433.5, -143.2, -138.9), roof: shed({ eave: -6.73, pitch: 22.5, falls: "s", over: 0.3 }), faces: [{ on: "s", rows: [row(up(-10.6), even(5), low)] }] };

// Corner tower: a pale crown with narrow lights under a low hip, over a tall stone shaft and a pale arcade.
const three = (y: number, w = 0.85, h = 2.9, gap = 1.15) => row(up(y), middle(-gap, 0, gap), punched({ w, h, surround: { wide: 0.12, head: 0.24 }, sash: { lights: [1, 3] } }));
const archway: Opening = portal({
  w: 5, h: 5.5, head: "round", surround: { finish: pale, wide: 0.45, out: 0.05, stones: 15 },
  room: { deep: 3.4, walls: pale, ceiling: "concrete", back: [{ at: 2.5, put: storefront({ w: 4, h: 3.2, cols: 4, fill: { kind: "doors", style: "glazed", leaf: 2.3 } }) }] },
});
const tower: Mass[] = [
  {
    name: "corner tower", outline: box(437.2, 446.6, -199.9, -189.6), roof: flat({ y: 16.5, parapet: 0 }),
    faces: [{ on: "all", rows: [...[-4.7, 0.05, 4.75, 10].map((y) => three(y)), three(-10.9, 0.85, 2.5, 2.2)], bands: [-5.5, -0.75, 3.95, 9.2].map((y) => band(y)) }],
  },
  {
    name: "tower crown", foot: 16.3, walls: pale, outline: box(437.15, 446.65, -199.95, -189.55), roof: hip({ eave: 21.05, pitch: 33, over: 0.55 }),
    bands: [band(16.35, 0.3)], faces: [{ on: "all", rows: [row(up(17.2), middle(-2.25, 0, 2.25), punched({ w: 0.75, h: 2.8, surround: { finish: pale, wide: 0.1 }, sash: { lights: [1, 2] } }))], bands: [band(16.35, 0.3)] }],
  },
  {
    name: "arcade", outline: box(436.6, 447.95, -200.6, -188.9), walls: pale, roof: flat({ y: -11.9, parapet: 0.35 }),
    faces: [{ on: ["n", "e"], rows: [row(up(-20.35), middle(), archway)], bands: [band(-14.2, 0.25)] }],
  },
];

// Link to Dal Ward over the service road.
const link: Mass = {
  name: "link", outline: box(368.9, 383.6, -198.1, -194.3), foot: -12, soffit: "concrete", walls: pale, roof: flat({ y: -4.95, parapet: 0.35 }),
  faces: [{ on: ["n", "s"], rows: [row(up(-10.1), middle(-3, 0, 3), punched({ w: 1.75, h: 2.9, surround: null }))] }],
};

const rail: Part = railing({ path: [[392.9, 9.55, -170.8], [403.3, 9.55, -161.7], [407.2, 9.55, -146.4], [407.3, 9.55, -143.4], [431.5, 9.55, -143.4]], high: 0.35, gap: 1.2, stops: false });

export const champions: HallPlan = {
  name: "Champions Center",
  floor,
  masses: [...tower, ...pavilion, ...field, ...northWing, ...eastWing, ...southEast, deck, ...eave, south, link],
  parts: [rail, plant({ at: [414, -178.5], y: 8.55, size: [5, 0.9, 1.6], kind: "unit" }), plant({ at: [422, -178.5], y: 8.55, size: [4, 0.9, 1.6], kind: "unit" })],
};
