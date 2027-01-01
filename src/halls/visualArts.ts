import {
  beside, box, columns, flat, glassDoors, hallSite, lamp, middle, open, paired, panel, plant, punched, ribbon, row, scanned, storefront,
  type Band, type Base, type FaceSpec, type Mass, type Opening, type Pt, type Row,
} from "../kit/index.ts";
import { letters } from "./parts/south.ts";

// Visual Arts Complex, 2009. Lyons sandstone in long thin courses with limestone frames, single-slope tile roofs without
// overhang, and four corner towers. Outline: survey relation/3905175. Roofs and walls: laser scan, 2020, which puts the
// east wall 1.5 m inside the survey line. Windows: photographs VAC-vac-south and VAC-vac-north, with the cameras solved
// to about 0.2 m, and the architect's photograph from the north-east (kmwarch.com, 2065_e11), solved to about 0.6 m, for the
// east side and the north-east tower. No photograph shows the west side. It copies the east, which is a guess.

const floor = -0.95; // scan: the plaza
const up = (y: number) => y - floor;

/** A box along a line from west to east, reaching `deep` metres north of it. Sides: 0 north, 1 east, 2 south, 3 west. */
type Line = readonly [x0: number, z0: number, x1: number, z1: number];
function behind([x0, z0, x1, z1]: Line, deep: number, a = 0, b = 0): Pt[] {
  const long = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / long, dz = (z1 - z0) / long;
  const at = (u: number, d: number): Pt => [x0 + dx * u + dz * d, z0 + dz * u - dx * d];
  return [at(a, deep), at(b || long, deep), at(b || long, 0), at(a, 0)];
}
// The south front turns 9 degrees. From front to back:
const towerFront: Line = [14.1, 166.4, 20.75, 165.45];
const towerWall: Line = [14.1, 165.15, 21.4, 164.15];
const porchWall: Line = [20.6, 164.63, 44.6, 161.02]; // photo: 2.4 m in front of the storey above
const middleWall: Line = [20.8, 162.18, 44.6, 158.42];
const topWall: Line = [20.8, 160.15, 44.6, 156.22];
const stairFront: Line = [44.37, 162.49, 52.52, 161.08];

// Windows. All of them are pairs of 1.2 m lights in one limestone frame, 3 m over all.
const lights = (h: number, transom = 0.3): Opening =>
  paired({ w: 2.46, h, deep: 0.24, stone: 0.24, surround: { wide: 0.28, out: 0.035, foot: true }, fill: { kind: "sash", frame: 0.06, lights: [2, 1], upper: [4, 1], transom } });
const attic = paired({ w: 2.46, h: 1.6, deep: 0.24, stone: 0.24, surround: { wide: 0.26, out: 0.035, foot: true }, fill: { kind: "sash", frame: 0.06, lights: [3, 1] } });
const spandrel = panel({ w: 2.46, h: 0.95, surround: { finish: "limestone", wide: 0.28, out: 0.035 } });
/** Two storeys in one frame with a stone panel between them. */
const twoStorey = (at: Row["at"]): Row[] => [row(up(0.2), at, lights(2.6)), row(up(3.35), at, spandrel), row(up(4.85), at, lights(2.8))];
const four = (h: number, more: Partial<Opening> = {}): Opening =>
  paired({ w: 2.9, h, cols: 4, stone: 0.22, deep: 0.3, surround: { wide: 0.28, out: 0.04, foot: true }, fill: { kind: "sash", frame: 0.05, lights: [1, 1] }, ...more });

const tileRoof = { over: 0.06, overRake: 0.05, gutter: "copper", edge: "copper", thick: 0.16 } as const;
const foot = (y: number): Base[] => [{ to: up(y), finish: "limestone", out: 0.03 }];

const north = [23.35, 29.05, 34.75].map((x) => [x, 0] as const); // photo: the first two, 5.7 m apart. The third is a guess
// The sides: pairs 7.7 m apart on three floors, and a ribbon of glass right under the eave that turns to stone further on.
const eastLine: Line = [45.53, 107.5, 52, 151.6];
/** A point on the east wall, so many metres south of the tower. */
const eastAt = (d: number) => [eastLine[0] + d * 0.1452, eastLine[1] + d * 0.9894] as const;
const pairs = [4.6, 12.3, 20, 27.7, 35.4];
const sideRows = (at: (d: number) => readonly [number, number]): Row[] => [
  row(up(0.45), beside(...pairs.map(at)), lights(2.3)), row(up(3.3), beside(...pairs.map(at)), spandrel),
  row(up(4.75), beside(...pairs.map(at)), lights(2.75)), row(up(9.3), beside(...pairs.map(at)), lights(2.75)),
  row(up(15.15), beside(at(11.2)), ribbon({ w: 19, h: 1.5, cols: 11, stone: 0.09, deep: 0.16, fill: { kind: "sash", frame: 0.04, transom: 0.3 } })),
  row(up(15.15), beside(at(27.6)), panel({ w: 13.2, h: 1.5, deep: 0.06, fill: { kind: "blind", finish: "limestone" } })),
  row(up(15.15), beside(at(36.4)), ribbon({ w: 4, h: 1.5, cols: 3, stone: 0.09, deep: 0.16, fill: { kind: "sash", frame: 0.04, transom: 0.3 } })),
];

// The north-east tower has single windows instead. Photograph 2065_e11, to about 0.3 m. Trees hide the head of the upper one.
const single = (h: number, transom = 0.3): Opening =>
  punched({ w: 1.1, h, deep: 0.24, surround: { wide: 0.2, out: 0.035, foot: true }, sill: null, fill: { kind: "sash", frame: 0.06, lights: [3, 1], upper: [3, 1], transom } });
const lowStack = beside([42.7, 0]);

/** A two-step tower on the north front. */
const northTower = (name: string, x0: number, x1: number, step: readonly [number, number, number], planes: Parameters<typeof scanned>[0], entrance: boolean): Mass[] => {
  const mid = (x0 + x1) / 2 + (entrance ? 0.15 : 0);
  return [
    {
      name: name + " step", outline: box(step[0], step[1], step[2], step[2] + 2.4), bases: foot(-0.1),
      roof: scanned([[mid, 10.2, step[2] + 0.55, 22, 0]], { ...tileRoof, spouts: [[0, 0.7], [0, step[1] - step[0] - 0.7]] }),
      faces: [{
        on: "n",
        rows: [
          ...(entrance ? [row(up(3.15), beside([mid, 0]), four(5.05, { fill: { kind: "sash", frame: 0.05, lights: [1, 1], upper: [2, 1], transom: 0.26 } })), row(0.12, beside([mid, 0]), glassDoors({ w: 2.05, h: 3.35, deep: 0.45, surround: { wide: 0.6, head: 0.3, out: 0.05 }, doors: { leaf: 2.2, upper: [4, 1] } }))] : [
            row(up(-0.3), lowStack, single(2.6)), row(up(4.05), lowStack, single(3.3)),
            row(up(2.68), lowStack, panel({ w: 1.1, h: 1.05, surround: { finish: "limestone", wide: 0.2, out: 0.035 } })),
          ]),
        ],
      }],
    },
    {
      name, outline: box(x0, x1, step[2] + 1.6, 107.95), roof: scanned(planes, { ...tileRoof, spouts: [[0, 0.7]] }), bases: foot(-0.1),
      faces: [
        { on: "n", rows: [entrance ? row(up(13.1), beside([mid, 0]), four(5.05, { rows: [3.25, 1.35] })) : row(up(14.4), beside([42.4, 0]), single(3.35, 0.35))] },
        { on: entrance ? "w" : "e", rows: [row(up(14.3), beside([0, 104]), lights(2.5)), row(up(9.1), beside([0, 100]), lights(2.9))] },
      ],
    },
  ];
};

const doors = glassDoors({ w: 2.1, h: 3.6, deep: 0.3, surround: null, doors: { leaf: 2.45, upper: [2, 1], finish: "black" } });
const bays = [1.45, 5.45, 9.45, 13.4, 17.4, 21.4]; // photo, along the porch wall
const wideCourses: Band[] = [{ y: up(2.9), high: 0.05, out: 0.02 }, { y: up(3.95), high: 0.05, out: 0.02 }];

/** The limestone strip on the corner of the stair tower. It is a thin box, a little proud of the tower. */
const strip = (name: string, a: number, y0: number, y1: number, put: Opening, sill: number, side: number): Mass => {
  const long = Math.hypot(stairFront[2] - stairFront[0], stairFront[3] - stairFront[1]);
  const outline = behind([stairFront[0], stairFront[1] + 0.04, stairFront[2], stairFront[3] + 0.04], 1.75, a, long + 0.04);
  const wide = long + 0.04 - a;
  return {
    name, outline, roof: open(y1), walls: "limestone", foot: y0, soffit: "limestone",
    faces: [
      {
        on: 2,
        rows: [
          row(up(sill), [wide - 0.1 - put.w / 2], put),
          // Photo: upright ribs in the stone over each group of lights.
          { ...row(up(sill) + put.h + 0.12, [wide / 2], paired({ w: wide - 0.2, h: y1 - sill - put.h - 0.3, cols: Math.round(wide / 0.4), stone: 0.06, deep: 0.1, surround: null, fill: { kind: "blind", finish: "limestone" } })), far: false },
        ],
      },
      { on: 1, rows: [row(up(sill), [0.1 + side / 2], { ...put, w: side, cols: 2 })] },
    ],
  };
};
const stairLights = (w: number, h: number, cols: number): Opening => paired({ w, h, cols, stone: 0.16, deep: 0.22, surround: null, fill: { kind: "sash", frame: 0.05, lights: [1, 1] } });

const link: FaceSpec = { on: ["n", "s"], rows: [row(up(9.6), beside([55.2, 0]), paired({ w: 5.3, h: 1.85, cols: 4, stone: 0.2, surround: { wide: 0.25, foot: true }, fill: { kind: "sash", frame: 0.05, lights: [1, 1] } }))] };

export const visualArts = hallSite(
  {
    name: "Visual Arts Complex",
    floor,
    walls: "sandstoneThin",
    masses: [
      // The south front, west to east.
      { name: "south-west shoulder", outline: behind(towerFront, 3), roof: scanned([[17.5, 9.45, 165.6, 20.8, 171.1]], { ...tileRoof, spouts: [[2, 0.5], [2, 6.2]] }), bases: foot(-0.3) },
      {
        // Scan: ridge 21.05.
        name: "south-west tower", outline: [[14.1, 152.9], [21.4, 151.8], [21.4, 164.15], [14.1, 165.15]],
        roof: scanned([[17.93, 19.7, 159.34, 23.2, 171.2], [17.58, 20.33, 153.95, 18.5, 352.7]], { ...tileRoof, spouts: [[2, 6.5]] }),
        faces: [{
          on: 2,
          rows: [row(up(14.28), [3.48], {
            w: 2.7, h: 2.68, surround: { wide: 0.31, out: 0.04, foot: true }, rail: 1.05,
            fill: { kind: "room", deep: 1.7, floor: "concrete", ceiling: "limestone", walls: "limestone", back: [{ at: 1.35, put: storefront({ w: 2.4, h: 2.4 }) }] },
          })],
        }],
      },
      {
        // The porch. Its tile roof runs 2.2 m past the wall onto five concrete columns.
        name: "south porch", outline: behind(porchWall, 4), walls: "limestone",
        roof: scanned([[33.03, 8.59, 162.36, 21.5, 171.1]], { over: 2.2, overRake: 0, thick: 0.3, edge: "limestone", soffit: "limestone", gutter: null }),
        bases: [{ to: 0.55, finish: "limestone", out: 0.03 }], bands: wideCourses,
        faces: [{
          on: 2,
          rows: [
            row(up(4.35), bays, paired({ w: 2.5, h: 3.05, stone: 0.2, surround: null, fill: { kind: "sash", frame: 0.06, lights: [1, 1], upper: [3, 1], transom: 0.27, finish: "black" } })),
            row(0, bays.slice(1), doors),
            row(up(0.15), [1.65], storefront({ w: 2.1, h: 2.55, cols: 1, fill: { kind: "sash", frame: 0.07, lights: [2, 1], upper: [3, 1], transom: 0.25, finish: "black" } })),
          ],
        }],
      },
      {
        name: "south middle storey", outline: behind(middleWall, 5), roof: scanned([[30.8, 13.77, 159.36, 17.1, 171]], tileRoof),
        faces: [{ on: 2, rows: [row(up(10.25), [1.81, 5.63, 9.53, 13.45, 17.4, 21.37], lights(2.42, 0.28))] }],
      },
      {
        name: "south top storey", outline: behind(topWall, 4.4), roof: scanned([[31.87, 18.21, 156.19, 21, 171.1]], tileRoof),
        faces: [{ on: 2, rows: [row(up(15.12), [1.95, 5.72, 9.6, 13.5, 17.4, 21.3], attic)] }],
      },
      strip("stair glass, top", 4.45, 11.9, 17.7, stairLights(2.8, 3.5, 4), 12.05, 1.45),
      strip("stair glass, middle", 5.25, 6.65, 11.9, stairLights(2.1, 3.3, 3), 6.95, 1.45),
      strip("stair glass, foot", 5.25, 1.4, 6.65, stairLights(2.1, 3.35, 3), 1.8, 1.45),
      // Scan: the stair tower has a flat roof at 19.1. Its south and east walls climb above that to a point at 23.35.
      { name: "stair tower, south screen", outline: behind(stairFront, 1.3), foot: 19.4, roof: scanned([[48.45, 21.55, 161.79, 23.6, 260.2]], { over: 0, overRake: 0.05, gutter: null, thick: 0.1, edge: "copper" }) },
      { name: "stair tower, east screen", outline: [[51.1, 152.2], [51.6, 152.2], [52.52, 161.08], [52.05, 161.16]], foot: 19.4, roof: scanned([[52.4, 23.35, 160.8, 22, 353]], { over: 0, overRake: 0.05, gutter: null, thick: 0.1, edge: "copper" }) },
      {
        name: "stair tower", outline: [[44.6, 152.2], [51.6, 152.2], [52.52, 161.08], [44.37, 162.49]], roof: flat({ y: 19.1, parapet: 0.65, wall: 0.5 }), bases: foot(-0.45),
        faces: [{ on: 2, rows: [row(up(1.4), [1.6], panel({ w: 3.0, h: 2.7, deep: 0.03, fill: { kind: "blind", finish: "limestone" } }))] }],
      },
      // The north front, in three steps between two towers.
      ...northTower("north-west tower", 14.1, 21.1, [14.1, 21, 94.05], [[17.39, 21.57, 100.98, 22.5, 0], [17.49, 22.56, 106.48, 20.9, 180]], true),
      ...northTower("north-east tower", 38.7, 44.9, [38.8, 44.9, 94.6], [[41.11, 20.37, 100.33, 22.2, 0], [41.53, 20.76, 105.46, 21.8, 180]], false),
      { name: "north lower storeys", outline: box(20.5, 39.3, 95.95, 101), roof: scanned([[28.49, 9.19, 97.95, 21.1, 0]], { ...tileRoof, spouts: [[0, 0.9], [0, 18]] }), bases: foot(-0.1), faces: [{ on: "n", rows: twoStorey(beside(...north)) }] },
      { name: "north middle storey", outline: box(20.5, 39.3, 99.55, 104.5), roof: scanned([[29.39, 14.22, 101.14, 20.8, 0]], { ...tileRoof, spouts: [[0, 0.9], [0, 18]] }), faces: [{ on: "n", rows: [row(up(11.1), beside(...north), paired({ ...attic, h: 1.35, fill: { kind: "sash", frame: 0.06, lights: [2, 1], upper: [4, 1], transom: 0.6 } }))] }] },
      { name: "north top storey", outline: box(20.5, 39.3, 103.05, 108), roof: scanned([[29.82, 18.39, 105.66, 21.7, 0]], tileRoof), faces: [{ on: "n", rows: [row(up(15.6), beside(...north), { ...attic, h: 1.15 })] }] },
      // Long sides: one slope of tile each, up to a flat deck.
      { name: "west side", outline: box(14.1, 18.3, 107.5, 153.5), roof: scanned([[15.52, 18.19, 129.79, 20.5, 270]], tileRoof), bases: foot(-0.1), faces: [{ on: "w", rows: sideRows((d) => [0, 107.5 + d]) }] },
      {
        name: "east side", outline: [[41.4, 107.5], [45.53, 107.5], [52, 151.6], [52, 152.6], [47.8, 152.6]], roof: scanned([[46.67, 18.16, 129.65, 21.1, 81.1]], { ...tileRoof, overRake: 0 }), bases: foot(-0.6),
        faces: [{ on: 1, rows: sideRows(eastAt) }],
      },
      { name: "deck", outline: [[17.6, 107], [42, 107], [48.4, 152], [48.4, 154.5], [21, 158], [17.6, 153]], foot: 17, roof: flat({ y: 19.0 }) },
      { name: "plant house", outline: box(26, 37.3, 129.6, 140.6), foot: 18.8, walls: "metal", roof: flat({ y: 22.3, parapet: 0.15, coping: "metal" }) },
      { name: "plant screen", outline: box(28.7, 45.5, 143.3, 144.9), foot: 18.8, walls: "metal", roof: flat({ y: 21 }), far: false },
      // Scan: flat at 13.4 behind parapets at 14.6. The architect calls it a bridge at the third floor, and the way under it is open.
      { name: "link to the museum", outline: box(51, 60.6, 147.35, 153.6), foot: 7.7, soffit: "limestone", roof: flat({ y: 13.45, parapet: 1.1, wall: 1.2 }), faces: [link] },
    ].map((mass) => mass as Mass),
    parts: [
      columns({ at: [3.85, 7.7, 11.6, 15.6, 19.55].map((u): Pt => { const [x, z] = behind([20.8, 166.15, 44.59, 162.6], 0, u, u + 1)[3]; return [x, z]; }), foot: floor - 0.3, top: 7.62, radius: 0.4, base: 0, capital: 0, finish: "concrete" }),
      ...bays.map((u) => lamp({ at: ((p) => [p[0], p[1]] as Pt)(behind(porchWall, 0, u, u + 1)[3]), faces: 171.4, style: "wall", y: 3.35, finish: "black" })),
      ...[20.1, 14.95].map((x) => lamp({ at: [x, 94.05], faces: "n", style: "wall", y: 2.2, finish: "black" })),
      // Cut in the stone panel of the stair tower. Photograph VAC-vac-south.
      ...([["ART", 3.08, 0.29], ["AND", 2.8, 0.16], ["ART HISTORY", 2.36, 0.29]] as const).map(([text, y, high]) =>
        letters({ text, at: ((p) => [p[0], p[1]] as Pt)(behind(stairFront, 0, 1.72, 2.72)[3]), faces: 170.2, y, high, finish: "limestone", tone: [0.52, 0.45, 0.36], stroke: 0.09, out: -0.018 })),
      ...[110, 114.2, 120.2].map((z) => plant({ at: [31, z], y: 19, size: [11, 0.7, 1.1], kind: "screen", finish: "black" })),
    ],
  },
  { footprints: ["Visual Arts Complex"], asDrawn: true },
);
