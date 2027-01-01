import { beside, box, chimney, even, flat, gable, glassDoors, hallSite, hip, middle, pier, plant, punched, railing, row, scanned, steps, woodDoors, type Pt, type Row } from "../kit/index.ts";
import { paint, slab } from "./parts/west.ts";

// Page Foundation Center: a three-storey house with a flat roof and a steep gabled wing to the east. Outline: survey.
// Roof heights: laser scan, May 2020, with trees over the north-west and south-east corners. No photograph was found:
// brick, windows, doors and the south porch are a guess.

const floor = 2.1, up = (y: number) => y - floor;
const xs = (...list: number[]) => beside(...list.map((x) => [x, 0] as const)), zs = (...list: number[]) => beside(...list.map((z) => [0, z] as const));
const white = paint(0.7, 0.69, 0.65), stone = "limestone" as const;
const slate = { cover: "slate", edge: white, soffit: white, gutter: white, caps: "metal" } as const;
const light = punched({ w: 1.05, h: 1.7, deep: 0.14, surround: null, lintel: { finish: stone, high: 0.26, horn: 0.14, out: 0.03 }, sill: { finish: stone, high: 0.13, horn: 0.08, out: 0.06 }, sash: { finish: white, frame: 0.07, lights: [2, 2], hung: true } });
const floors = (at: Row["at"], ...sills: number[]): Row[] => sills.map((y) => row(up(y), at, light));
const door = woodDoors({ w: 1.5, h: 2.7, deep: 0.25, surround: { finish: stone, wide: 0.26, out: 0.07 }, doors: { finish: white, leaves: 1, leaf: 2.15 } });
const cornice = [{ y: up(11.25), high: 0.42, out: 0.12, finish: white }, { y: up(5.75), high: 0.16, out: 0.04 }];
const porch: Pt[] = [[-411.3, -226.5], [-409.2, -226.5], [-407.1, -226.5]];

export const page = hallSite(
  {
    name: "Page Foundation Center",
    floor,
    walls: "brick",
    masses: [
      {
        name: "house", outline: box(-424.9, -413.4, -243.05, -230.45), roof: flat({ y: 12.0, parapet: 0.3, coping: stone }), bands: cornice, bases: [{ to: up(2.0), finish: stone, out: 0.05 }],
        faces: [
          { on: "s", rows: [...floors(xs(-423.3, -420.9, -416.9, -414.8), 3.0, 6.2, 9.1), ...floors(xs(-418.9), 6.2, 9.1), row(0.02, xs(-418.9), door)] },
          { on: "w", rows: floors(zs(-240.8, -238.2, -235.4, -232.6), 9.45).map((r) => ({ ...r, put: { ...light, h: 1.35 } })) },
          { on: "n", rows: floors(xs(-423.3, -420.4, -417.5, -414.8), 9.1) }
        ],
      },
      { name: "house, east strip", outline: box(-413.5, -412.4, -243.05, -234.6), roof: flat({ y: 11.2, parapet: 0.1, coping: stone }), faces: [{ on: "e", rows: floors(zs(-241.3), 6.2, 9.1) }] },
      { name: "south-east bay", outline: box(-413.5, -410.6, -233.6, -230.45), roof: flat({ y: 8.85, parapet: 0.15, coping: stone }), bands: [cornice[1]], faces: [{ on: "s", rows: floors(xs(-412.1), 3.0, 6.2) }] },
      { name: "west strip", outline: box(-426.35, -424.8, -242.95, -230.2), roof: flat({ y: 8.85, parapet: 0.2, coping: stone }), bands: [cornice[1]], faces: [{ on: "w", rows: floors(zs(-240.8, -238.2, -235.4, -232.6), 3.0, 6.2) }, { on: ["n", "s"], rows: floors(even(1), 3.0, 6.2).map((r) => ({ ...r, put: { ...light, w: 0.7 } })) }] },
      chimney({ at: [-425.4, -233.6], size: [1.6, 1.3], foot: 8, top: 13.0, style: "plain", walls: "brick" }),
      { name: "north block", outline: box(-421.5, -413.3, -246.5, -242.9), roof: flat({ y: 6.95, parapet: 0.2, coping: stone }), bands: [cornice[1]], faces: [{ on: "n", rows: [...floors(xs(-420, -414.8), 3.0), row(0.02, xs(-417.4), door)] }, { on: ["e", "w"], rows: floors(even(1), 3.0) }] },
      {
        name: "east wing", outline: box(-413.2, -404.2, -239.0, -231.35), roof: gable({ along: 90, eave: 7.45, ridge: 11.55, over: 0.3, overRake: 0.15, ...slate }), bands: [cornice[1]],
        faces: [{ on: "s", rows: floors(xs(-409.4, -407.4, -405.4), 3.0).concat(floors(xs(-409.4, -407.4, -405.4), 5.95).map((r) => ({ ...r, put: { ...light, h: 1.15, lintel: null } }))) }, { on: "e", rows: [...floors(zs(-237.2, -235.2, -233.2), 6.1), row(up(8.9), zs(-235.2), light)] }, { on: "n", rows: floors(xs(-406.4), 3.0) }],
      },
      // Scan: a dormer on each slope of the wing.
      { name: "north dormer", outline: box(-411.0, -407.6, -238.3, -235.5), foot: 7.5, walls: "slate", roof: flat({ y: 10.3, parapet: 0, cover: "metal", coping: "metal" }), faces: [{ on: "n", rows: [row(up(8.6), even(2), { ...light, h: 1.3, lintel: null })] }] },
      { name: "south dormer", outline: box(-410.5, -408.6, -234.6, -232.4), foot: 7.5, walls: "slate", roof: hip({ eave: 10.15, pitch: 35, over: 0.15, ...slate, gutter: null }), faces: [{ on: "s", rows: [row(up(8.6), even(1), { ...light, h: 1.3, lintel: null })] }] },
      // Scan: low rooms round the wing.
      { name: "low north part", outline: box(-413.5, -409.0, -242.95, -238.9), roof: flat({ y: 5.1, parapet: 0.15, coping: stone }), faces: [{ on: "n", rows: [row(0.02, xs(-411.4), glassDoors({ w: 1.7, h: 2.3, surround: { finish: stone, wide: 0.16 }, doors: { finish: white } }))] }, { on: "e", rows: floors(even(1), 3.0) }] },
      { name: "east porch", outline: box(-404.1, -403.45, -240.6, -234.6), roof: flat({ y: 3.4, parapet: 0.1, coping: stone }), faces: [] },
      { name: "east porch, low part", outline: box(-404.1, -403.45, -234.7, -231.0), roof: flat({ y: 2.45, parapet: 0.1, coping: stone }), faces: [] },
      // Terrace and porch: heights by the scan, the porch roof is a guess under a tree.
      { name: "north terrace", outline: box(-413.4, -408.05, -246.7, -242.85), walls: "sandstone", roof: flat({ y: 2.2, parapet: 0, cover: "concrete", coping: "concrete" }), faces: [] },
      { name: "south porch", outline: box(-411.6, -406.8, -231.45, -226.2), foot: 4.55, soffit: white, walls: white, roof: scanned([[-409.2, 5.1, -228.5, 8, 180]], { over: 0.25, overRake: 0.25, cover: "metal", edge: white, soffit: white, gutter: null, caps: null }), faces: [] },
      { name: "south porch floor", outline: box(-411.6, -406.8, -231.45, -226.2), walls: "sandstone", roof: flat({ y: 2.05, parapet: 0, cover: "concrete", coping: "concrete" }), faces: [] },
    ],
    parts: [
      pier({ at: porch, size: 0.24, foot: 2.05, top: 4.6, finish: white }),
      railing({ path: [[-408.2, 2.2, -243], [-408.2, 2.2, -246.55], [-413.2, 2.2, -246.55]], high: 0.95, finish: "black" }),
      plant({ at: [-414.9, -242.1], y: 12.0, size: [2.0, 1.6, 1.7] }), plant({ at: [-417.4, -242.1], y: 12.0, size: [2.8, 0.8, 1.7] }), plant({ at: [-418.2, -239.9], y: 12.0, size: [2.2, 1.0, 2.6] }),
      slab({ at: [-418.9, -230.45], faces: 180, u: [-1.35, 1.35], y: [5.0, 5.25], out: [0, 0.75], finish: stone }),
      steps({ at: [-418.9, -230.45], faces: "s", wide: 2.6, top: floor, landing: 1.4, cheeks: null, rails: null }), steps({ at: [-417.4, -246.5], faces: "n", wide: 2.2, top: floor, landing: 1.2, cheeks: null, rails: "sides" }),
    ],
  },
  { footprints: ["Page Foundation Center"], asDrawn: true },
);
