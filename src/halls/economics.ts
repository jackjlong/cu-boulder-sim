import {
  arched, beside, box, chimney, even, flat, glassDoors, hallSite, lamp, punched, railing, row, scanned, steps, woodDoors,
  type FaceSpec, type Mass, type Part, type Pt, type Roof, type Row, type ScanPlane,
} from "../kit/index.ts";
import { slab, strip } from "./parts/west.ts";

// Economics, 1933, the first Memorial Student Union. A long bar between two lower ends, each with a tower and two stacks, and
// four doors under great stone fans. Outline: survey way/46195525. Roofs: laser scan, 2020.
// East side: photograph "Economics (20037570674)", camera solved to 0.03 m along the wall. The architect's elevation
// (econ_hist) scales to the scan within 0.1 m and gives the rhythm of both long sides. It draws the ends alike, so the south
// end copies the north one. The windows of the two short sides are partly a guess.

const floor = 11.85; // photo: foot of the north-east door
const up = (y: number) => y - floor;
const zs = (...list: number[]) => beside(...list.map((z) => [0, z] as const));
const west = -322.8, east = -305.45, mid = -314.13;
/** Distances from the middle of the hall, which is the same to the north and the south. */
const half = 94.35;
const ends = [-1, 1] as const;

const cream = { finish: "limestone", frame: 0.06, bar: 0.03 } as const;
const great = punched({ w: 1.5, h: 2.8, deep: 0.2, surround: { wide: 0.44, head: 0.7, out: 0.04 }, sill: { high: 0.14, out: 0.07, horn: 0 }, sash: { ...cream, lights: [4, 6] } });
const lower = punched({ w: 1.3, h: 1.98, deep: 0.16, surround: { wide: 0.2, out: 0.035, foot: true }, sill: null, sash: { ...cream, lights: [4, 4] } });
const upper = punched({ w: 1.25, h: 1.66, deep: 0.16, surround: { wide: 0.26, out: 0.035, foot: true }, sill: null, sash: { ...cream, lights: [4, 4] } });
const cellar = punched({ w: 1.3, h: 0.72, deep: 0.16, surround: { wide: 0.14, out: 0.02 }, sill: null, sash: { ...cream, lights: [4, 1] } });
const little = punched({ w: 0.5, h: 0.95, deep: 0.16, surround: { wide: 0.14, out: 0.03, foot: true }, sill: null, sash: { ...cream, lights: [2, 3] } });
const slit = punched({ w: 0.5, h: 1.05, deep: 0.16, surround: null, sill: { high: 0.1 }, sash: { ...cream, lights: [2, 3] } });
const door = woodDoors({ w: 1.62, h: 3.2, deep: 0.35, surround: { wide: 0.3, head: 0.62, out: 0.09, moulded: true }, doors: { finish: "black", leaves: 2, leaf: 3.1 } });
const fan = arched({ w: 2.0, h: 1.0, deep: 0.08, surround: { wide: 0.98, out: 0.08, stones: 11 }, sill: null, fill: { kind: "blind", finish: "limestone" } });

const bays = [-8.6, -4.25, 0.05, 4.3, 8.6].map((d) => half + d);
const doorAt = 13.78, lastBay = 18.95;
const bands = [{ y: up(11.98), high: 0.14, out: 0.06 }, { y: up(15.78), high: 0.16, out: 0.06 }];
const long = (from: number): Row[] => [row(up(16.86), zs(...bays), great), row(up(12.82), zs(...bays), lower), row(up(from), zs(...bays), cellar)];

const eaves = { over: 0.35, overRake: 0.14 } as const;
/** Scan: each end is two half gables with a lower roof between them that falls outward. */
function end(s: -1 | 1): Mass[] {
  const z = (d: number) => half + s * d, out = s < 0 ? "n" : "s";
  const between = (d0: number, d1: number, x0: number, x1: number) => box(x0, x1, Math.min(z(d0), z(d1)), Math.max(z(d0), z(d1)));
  const side = (cellarDoor: boolean): Row[] => [
    row(up(16.86), zs(z(lastBay)), upper), row(up(12.82), zs(z(lastBay)), lower), row(up(17.72), zs(z(doorAt - 1.45), z(doorAt + 1.45)), little),
    row(0.02, zs(z(doorAt)), door), row(up(15.86), zs(z(doorAt)), fan),
    ...(cellarDoor ? [row(up(9.1), zs(z(lastBay)), glassDoors({ w: 1.5, h: 2.0, deep: 0.2, surround: { wide: 0.2 }, doors: { leaf: 1.95 } }))] : []),
  ];
  const plan = s < 0 ? 0 : 180;
  const wing = (name: string, x0: number, x1: number, planes: ScanPlane[], faces: FaceSpec[]): Mass => ({ name, outline: between(12, 22.25, x0, x1), roof: scanned(planes, eaves), bands, faces });
  const short = (x: number): FaceSpec => ({ on: out, rows: [row(up(16.86), beside([x, 0]), upper), row(up(12.82), beside([x, 0]), lower), ...(s < 0 ? [row(up(9.9), beside([x, 0]), { ...cellar, h: 1.3 })] : [])] });
  return [
    wing("east end", -313.1, east, [[-308.03, 20.26, 77.16, 21.9, 90], [-312.6, 21.45, 77, 22, 270]], [{ on: "e", rows: side(s < 0) }, short(-308.7)]),
    wing("west end", west, -315.15, [[-319.61, 20.38, 76.54, 22, 270], [-315.65, 21.45, 77, 22, 90]], [{ on: "w", rows: side(false) }, short(-319.55)]),
    {
      // Photo: a tall round arch in the shade between the two gables.
      name: "middle of the end", outline: between(14, 21.6, -315.3, -312.95), bands,
      roof: scanned([[-314, 20.72, z(18.4), 22.9, plan]], eaves),
      faces: [{ on: out, rows: [row(up(12.9), beside([mid, 0]), arched({ w: 1.45, h: 4.6, deep: 0.35, cols: 1, rows: [2.2, 2.4], surround: { wide: 0.24, out: 0.03 }, sash: { ...cream, lights: [4, 4], hung: false } }))] }],
    },
    {
      name: "tower", outline: between(12, 16.4, -317.65, -310.6), foot: 19,
      roof: scanned([[-312.25, 25.46, 80.56, 21.5, 90], [-316.09, 25.36, 80.49, 21.5, 270]], eaves),
      faces: [
        { on: ["e", "w"], rows: [row(up(22.65), zs(z(13.02), z(14.72)), slit), row(up(20.4), zs(z(13.02), z(14.72)), arched({ w: 1.42, h: 4.0, relief: true, surround: { finish: "sandstone", wide: 0.13, out: 0.035 }, sill: null }))] },
        { on: out, rows: [row(up(22.65), beside([mid - 1.15, 0], [mid + 1.15, 0]), slit)] },
      ],
    },
    // Drawing: 1.05 m wide. The scan gives their tops and lengths.
    ...[-317.75, -309.75].map((x) => chimney({ at: [x, z(11.52)], size: [2.7, 1.05], foot: 19, top: 27.85, openings: [3, 1] })),
  ];
}

/** The stones beside a door, long and short in turn. */
const doorStones = (at: Pt, faces: number): Part[] => [-1, 1].flatMap((side) => Array.from({ length: 8 }, (_, i) => {
  const far = i % 2 ? 1.42 : 1.68, y = 11.85 + i * 0.48;
  return slab({ at, faces, u: side < 0 ? [-far, -1.1] : [1.1, far], y: [y + 0.02, y + 0.46], out: [0, 0.07], finish: "limestone", far: false });
}));
const doors = ends.flatMap((s) => ([[east, 90], [west, 270]] as const).map(([x, faces]) => ({ at: [x, half + s * doorAt] as Pt, faces, s })));

/** Stone piers of the great stairs at the north-east door. Scan: 11.9, 11.5, 10.8 and 10.2. */
const piers = ends.flatMap((side) => ([[-305.45, -302.9, 12.45], [-302.9, -299.7, 11.75], [-299.4, -297.9, 11.0], [-297.4, -295.9, 10.35]] as const)
  .filter((_, i) => side < 0 || i !== 1)
  .map(([x0, x1, y]): Mass => {
    const z = half - doorAt + side * 2.05;
    return { name: "stair pier", outline: box(x0, x1, z - 0.55, z + 0.55), bands: [{ y: up(y - 0.14), high: 0.14, out: 0.06 }], roof: flat({ y, cover: "limestone", coping: "limestone" }) };
  }));

export const economics = hallSite(
  {
    name: "Economics",
    floor,
    walls: "sandstone",
    masses: [
      ...end(-1), ...end(1),
      {
        name: "long bar", outline: box(west, east, half - 12.16, half + 12.16), roof: scanned([[-318.62, 22.14, 94.34, 22.2, 270], [-309.9, 22.39, 94.33, 22.2, 90]], { ...eaves, spouts: [[1, 6.6], [1, 17.5], [3, 6.6], [3, 17.5]] }) as Roof,
        bands, faces: [{ on: "e", rows: long(10.6) }, { on: "w", rows: long(11.22).slice(0, 2) }],
      },
      ...piers,
      // Scan: a level deck at 11.5 beside the hall. Photo: a dark metal fence around it.
      { name: "deck", outline: box(-300.1, -295.1, 87, 95), roof: flat({ y: 11.5, cover: "concrete", coping: "limestone" }) },
    ],
    parts: [
      // Stone strips at the corners and beside the doors, and the panels under the great windows.
      ...ends.flatMap((s) => ([[east, 90], [west, 270]] as const).flatMap(([x, faces]): Part[] => {
        const right = (faces === 90 ? -1 : 1) as 1 | -1;
        return [
          strip({ at: [x, half + s * 21.8], faces, wide: 0.85, y: [8.4, 19.02], teeth: (right * s < 0 ? 1 : -1) }),
          strip({ at: [x, half + s * 11.55], faces, wide: 0.95, y: [9.6, 20.38], teeth: (right * s < 0 ? 1 : -1) }),
          strip({ at: [faces === 90 ? -310.6 : -317.65, half + s * 16.05], faces, wide: 0.65, y: [19.4, 24.7], teeth: (right * s < 0 ? 1 : -1), step: 0.8 }),
        ];
      })),
      ...bays.flatMap((z) => ([[east, 90], [west, 270]] as const).map(([x, faces]) => slab({ at: [x, z], faces, u: [-1.19, 1.19], y: [15.94, 16.74], out: [0, 0.03], finish: "limestone" }))),
      ...doors.flatMap(({ at, faces }) => [
        ...doorStones(at, faces),
        slab({ at, faces, u: [-1.35, 1.35], y: [15.68, 15.88], out: [0, 0.2], finish: "limestone" }),
        // The round shield in the fan.
        slab({ at, faces, u: [-0.36, 0.36], y: [16.0, 16.62], out: [-0.08, 0.04], finish: "limestone", far: false }),
      ]),
      ...doors.map(({ at: [x, z], faces, s }) => lamp({ at: [x, z - (faces === 90 ? s : s) * 1.95], y: 14.0, style: "wall", faces })),
      steps({ at: [east, half - doorAt], faces: "e", wide: 3.0, top: floor, landing: 0.9, bottom: 9.45, tread: 0.58, finish: "sandstoneThin", cheeks: null, rails: null }),
      steps({ at: [east, half + doorAt], faces: "e", wide: 3.4, top: floor, landing: 1.2, cheeks: {}, rails: null }),
      steps({ at: [west, half - doorAt], faces: "w", wide: 3.4, top: floor, landing: 1.2, cheeks: {}, rails: null }),
      steps({ at: [west, half + doorAt], faces: "w", wide: 3.4, top: floor, landing: 1.2, cheeks: {}, rails: null }),
      railing({ path: [[-300, 11.5, 87.1], [-295.2, 11.5, 87.1], [-295.2, 11.5, 94.9], [-300, 11.5, 94.9], [-300, 11.5, 87.1]], high: 1.2, finish: "black" }),
    ],
  },
  {
    footprints: ["Department of Economics"], asDrawn: true,
    rings: [[[-300.1, 87], [-295.1, 87], [-295.1, 95], [-300.1, 95]], ...piers.map(({ outline }) => outline)].map((ring) => ring.map(([x, z]) => ({ x, z }))),
  },
);
