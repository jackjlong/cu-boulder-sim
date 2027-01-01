import {
  arched, beside, box, chimney, curtain, every, flat, glassDoors, hallSite, lamp, louvred, plant, punched, railing, row, scanned, serviceDoor, steps, vents,
  type Mass, type Pt, type Row, type ScanPlane,
} from "../kit/index.ts";
import { blocks } from "../kit/finish.ts";
import { slab, strip } from "./parts/west.ts";

// Cristol Chemistry and Biochemistry: long tiled bars on the north and east, a laboratory block with a concrete top and tile
// skirts, a stair tower on the court and a low teaching wing with two long skylights. Outline: survey way/205305292. Roofs,
// stacks and levels: laser scan, 2020. Photograph CHEM-cristol-cu, camera fitted to about 0.4 m: the tower, the concrete
// bay beside it, the teaching wing's west side and its small stack. No picture of the other sides was found, so their
// windows are a guess that keeps the storey heights of the tower's stone bands (6.6, 10.0, 13.4).

const floor = 3.05; // photo and scan: the walk in front of the tower and the teaching wing
const up = (y: number) => y - floor;
const xs = (...list: number[]) => beside(...list.map((x) => [x, 0] as const));
const zs = (...list: number[]) => beside(...list.map((z) => [0, z] as const));

const dark = { finish: "black", frame: 0.06, bar: 0.04 } as const;
const eaves = { over: 0.35, overRake: 0.14 } as const;
const bands = [6.55, 9.95, 13.4].map((y) => ({ y: up(y), high: 0.2, out: 0.04 }));
const lower = bands.slice(0, 2);

const lab = punched({ w: 1.65, h: 1.95, deep: 0.2, surround: null, lintel: { finish: "limestone", high: 0.3, horn: 0.08, out: 0.03 }, sill: { high: 0.14, out: 0.05 }, sash: { ...dark, lights: [2, 2] } });
const slim = punched({ w: 0.95, h: 1.95, deep: 0.2, surround: null, sill: { high: 0.14, out: 0.05 }, sash: { ...dark, lights: [1, 2] } });
/** The three storeys of a bar. */
const storeys = (at: Row["at"], put = lab): Row[] => [row([up(7.5), up(10.95)], at, put), low3(at, put)];
const low3 = (at: Row["at"], put = lab): Row => row(up(4.1), at, { ...put, lintel: null });

const labBays = [0, 1, 2, 3, 4].map((i) => 132.4 + i * 2.8);
const northPlane: ScanPlane = [-75.6, 15.55, 113.74, 22.6, 0];
const eastBar: ScanPlane[] = [[-15.89, 15.69, 123.85, 22.6, 270], [-7.67, 15.48, 115.89, 22.2, 90]];

const tiny = punched({ w: 0.55, h: 0.55, deep: 0.14, surround: null, sill: { high: 0.1, out: 0.03, horn: 0 }, sash: { ...dark, lights: [1, 1] } });
const belfry = punched({ w: 0.98, h: 1.34, deep: 0.16, surround: null, sill: null, sash: { ...dark, lights: [1, 1], frame: 0.09 } });
/** Photo: large smooth panels of red stone. */
const red = blocks({ high: 0.62, long: 0.95, gap: 0.012, rough: 0, vary: 0.05, joint: [0.2, 0.1, 0.075], mix: [{ color: [0.36, 0.165, 0.115], share: 1 }] });

/** A long skylight over the teaching wing. Scan: 12.2 at its foot, 14.1 along the top. */
const skylight = (name: string, x0: number, x1: number, planes: ScanPlane[]): Mass => ({ name, outline: box(x0, x1, 149.1, 162.4), foot: 9.7, walls: "steel", roof: scanned(planes, { over: 0.1, overRake: 0.05, cover: "glassOffice", caps: null, gutter: null, edge: "steel" }), faces: [{ on: ["n", "s"], rows: [{ ...row(up(10.4), every(2.4, 1), punched({ w: 2.1, h: 1.5, surround: null, sill: null, sash: { ...dark, lights: [2, 1] } })), far: false }] }] });
const stackBox = (name: string, x0: number, x1: number, z0: number, z1: number, y: number, foot: number): Mass => ({ name, outline: box(x0, x1, z0, z1), foot, roof: flat({ y, parapet: 0.2, coping: "limestone" }), faces: [{ on: ["n", "s"], rows: [{ ...row(up(y - 1.75), every(0.8, 0.45), louvred({ w: 0.5, h: 1.05 })), far: false }] }] });

export const cristol = hallSite(
  {
    name: "Cristol Chemistry",
    floor,
    walls: "sandstone",
    masses: [
      // The stair tower.
      {
        name: "tower", outline: box(-41.15, -34.75, 147.55, 152.45), foot: 0, roof: flat({ y: 19.6, parapet: 0.45, coping: "limestone" }),
        bands: [...bands.map((b) => ({ ...b, out: 0.06 })), { y: up(16.45), high: 0.72, out: 0.08 }],
        faces: [
          { on: "w", rows: [row(up(17.32), zs(148.18, 149.72, 151.2), belfry), row([up(16.6), up(13.4), up(10.0), up(6.6)], zs(149.98), tiny)] },
          { on: "n", rows: [row(up(17.32), xs(-40.15, -38.65, -37.15, -35.65), belfry)] },
          { on: "s", rows: [row(up(17.32), xs(-40.15, -38.65, -37.15, -35.65), belfry), row([up(13.9), up(10.4)], xs(-38), tiny)] },
          { on: "e", rows: [row(up(17.32), zs(148.5, 150, 151.5), belfry)] },
        ],
      },
      {
        // Photo: a bay of plain concrete between the tower and the tiles, with the way in at its foot.
        name: "entry bay", outline: box(-37.55, -27, 145.3, 147.6), walls: "concrete", roof: flat({ y: 16.67, parapet: 0.7, coping: "concrete" }),
        faces: [{ on: "w", rows: [
          row(up(14.5), zs(146.45), punched({ w: 1.6, h: 1.65, deep: 0.2, surround: null, sill: null, sash: { ...dark, lights: [2, 2] } })), row(up(11.3), zs(146.45), punched({ w: 1.6, h: 1.4, deep: 0.2, surround: null, sill: null, sash: { ...dark, lights: [2, 2] } })),
          row(up(8.45), zs(146.45), arched({ w: 1.15, h: 1.15, deep: 0.2, surround: null, sill: null, sash: { ...dark, lights: [2, 1], hung: false } })),
          row(0.02, zs(146.45), curtain({ w: 1.75, h: 4.65, deep: 0.25, cols: 1, rows: [2.3, 2.35], fill: { kind: "sash", finish: "black", frame: 0.07, lights: [2, 2] } })),
        ] }, { on: "s", rows: [row([up(7.4), up(10.9)], xs(-31.5), slim)] }],
      },
      {
        name: "court side", outline: box(-41.4, -37.3, 130.65, 145.4), bands: lower,
        roof: scanned([[-39.71, 14.45, 140.23, 42.3, 270]], { over: 0.28, overRake: 0.05 }),
        faces: [{ on: "w", rows: [low3(zs(...labBays)), row(up(7.5), zs(...labBays), lab)] }, { on: "n", rows: storeys(xs(-39.4), slim) }],
      },
      {
        name: "laboratories", outline: box(-37.43, -19.7, 130.65, 147.5), walls: "sandstone", bands: lower, roof: flat({ y: 16.67, parapet: 0.6, coping: "concrete", copingHigh: 0.2 }),
        faces: [{ on: "n", rows: [row([up(4.1), up(7.5), up(10.95)], xs(-34.5, -30.7, -26.9, -23.1), lab), row(up(14.35), xs(-34.5, -30.7, -26.9, -23.1), { ...lab, h: 1.45 })] }, { on: "s", rows: [row(up(13.2), xs(-25, -22), lab)] }],
      },
      { name: "plant room", outline: box(-28.9, -13.9, 135.4, 146.4), foot: 16.6, walls: "steel", roof: flat({ y: 19.5, parapet: 0.4, coping: "metal" }), faces: [{ on: ["n", "s", "w"], rows: [row(up(17.3), every(3.6, 1), louvred({ w: 2.6, h: 1.7 }))] }] },
      // North bar, from west to east.
      {
        name: "west end", outline: box(-102.25, -84.7, 108.5, 121.45), bands: lower, roof: scanned([northPlane, [-94.02, 14.66, 118.32, 22.5, 180]], eaves),
        faces: [{ on: "n", rows: storeys(every(3.2, 1.6)) }, { on: "s", rows: storeys(every(3.2, 1.6)) }, { on: "w", rows: storeys(zs(110.6, 119.3)) }],
      },
      {
        name: "north bar", outline: box(-84.9, -49.88, 108.35, 128.2), bands: lower, roof: scanned([northPlane, [-65.14, 15.71, 124.17, 22.6, 180]], { ...eaves, spouts: [[2, 11.5], [2, 23]] }),
        faces: [
          { on: "n", rows: [
            // Survey: the north door. The tall window over it is kept from the older model.
            row(0.02, xs(-79.96), glassDoors({ w: 2.5, h: 2.7, deep: 0.35, surround: { wide: 0.3, out: 0.06 }, doors: { leaf: 2.2 } })), row(up(6.75), xs(-79.96), curtain({ w: 2.5, h: 5.4, cols: 2, rows: 3, surround: { finish: "limestone", wide: 0.3, out: 0.06 } })),
            ...storeys(xs(-75.6, -72.4, -69.2, -66, -62.8, -59.6)), row([up(7.5), up(10.95)], xs(-83.3), slim),
          ] },
          { on: "s", rows: storeys(every(3.2, 1.6)) }, { on: "w", rows: [row([up(4.1), up(7.5), up(10.95)], zs(125), lab)] }, { on: "e", rows: [row([up(4.1), up(7.5), up(10.95)], zs(125), lab)] },
        ],
      },
      {
        name: "middle bar", outline: box(-49.88, -19.7, 108.15, 121.15), bands: lower, roof: scanned([[-32.82, 15.28, 111.37, 22.8, 0], [-32.77, 14.95, 117.48, 22.6, 180]], eaves),
        faces: [{ on: "n", rows: storeys(xs(-42, -38.8, -35.6, -32.4, -29.2, -26, -22.8)) }, { on: "s", rows: storeys(every(3.2, 1.6)) }],
      },
      {
        name: "east bar", outline: [[-13.42, 97.55], [-3.5, 97.55], [-3.5, 135.7], [-19.72, 135.7], [-19.72, 102.05], [-13.42, 102.05]], bands: lower,
        roof: scanned(eastBar, { ...eaves, spouts: [[1, 9], [1, 20], [1, 31]] }),
        faces: [
          { on: 0, rows: storeys(xs(-10.6, -6.3)) }, { on: 1, rows: [row([up(7.5), up(10.95)], every(3.2, 1.6), lab), row([up(4.1), up(0.7)], zs(131.2, 133.8), lab)] },
          { on: 3, rows: [row([up(4.1), up(7.5), up(10.95)], zs(124, 127.2), lab)] }, { on: 4, rows: storeys(xs(-16.6), slim) },
        ],
      },
      // Scan: a steep roof that stands over the south end of the east bar.
      { name: "east stair", outline: box(-13.9, -7.1, 129, 135.8), foot: 14, roof: scanned([[-12.41, 18.75, 131.07, 20.3, 270], [-9.38, 18.71, 130.68, 19.6, 90]], eaves), faces: [{ on: "n", rows: [row(up(17.1), xs(-11.6, -9.4), louvred({ w: 0.9, h: 1.0 }))] }] },
      { name: "upper east", outline: box(-13.9, -6.7, 135.8, 146.9), foot: 14, roof: scanned([[-9.86, 19.7, 141.53, 22.4, 90]], eaves), faces: [{ on: "e", rows: [row(up(16.45), every(2.2, 1.1), punched({ w: 1.5, h: 1.2, surround: null, sash: { ...dark, lights: [2, 1] } }))] }] },
      {
        name: "south-east end", outline: box(-19.75, -2.5, 135.72, 146.93), bands: lower, roof: scanned([[-4.59, 15.17, 141.25, 22, 90]], { ...eaves, flatAt: 17.2 }),
        faces: [{ on: "e", rows: [row([up(0.7), up(4.1), up(7.5), up(10.95)], every(3.2, 1.6), lab)] }, { on: "s", rows: [row([up(11.2)], xs(-15.4, -12.2, -9, -5.8), lab)] }],
      },
      // The teaching wing.
      {
        name: "teaching wing", outline: box(-35.1, -27.35, 152.3, 170.62), walls: red, roof: scanned([[-32.13, 9.81, 159.43, 22.1, 270]], { over: 0.35, overRake: 0.1 }),
        faces: [{ on: "w", rows: [
          row(0.02, zs(159.35), glassDoors({ w: 1.35, h: 4.3, deep: 0.3, surround: { wide: 0.28, out: 0.05 }, doors: { finish: "metal", leaf: 2.2 } })), row(up(2.95), zs(162.7), punched({ w: 1.35, h: 4.4, deep: 0.3, surround: { wide: 0.28, out: 0.05 }, sash: { finish: "metal", lights: [2, 5] } })),
          row(up(4.45), zs(168.1), punched({ w: 1.05, h: 1.85, deep: 0.2, surround: { wide: 0.16 }, sash: { ...dark, lights: [2, 2] } })), row(up(3.4), zs(155.6), punched({ w: 1.35, h: 3.9, deep: 0.3, surround: { wide: 0.28, out: 0.05 }, sash: { finish: "metal", lights: [2, 4] } })),
        ] }],
      },
      {
        name: "teaching wing hall", outline: [[-27.4, 147.4], [-3.6, 147.4], [-3.6, 165.5], [-24.05, 168.6], [-24.1, 170.6], [-27.4, 170.6]], bands: [{ y: up(6.55), high: 0.2, out: 0.04 }], roof: flat({ y: 9.9, parapet: 0.4, coping: "limestone" }),
        faces: [{ on: 1, rows: [row([up(-0.1), up(4.1), up(7.2)], every(3.2, 1.5), lab)] }, { on: 2, rows: [row([up(4.1), up(7.2)], every(3.2, 2), lab), row(up(-0.09), beside([-7, 165]), serviceDoor({ w: 1.8, doors: { leaves: 2 } }))] }],
      },
      skylight("west skylight", -23.65, -15.05, [[-21.4, 13.06, 155.4, 28.2, 270], [-17.0, 13.03, 155.6, 28, 90]]),
      skylight("east skylight", -14.2, -5.75, [[-11.9, 13.1, 155.57, 28, 270], [-8.05, 13.1, 155.78, 28, 90]]),
      // Photo and scan: two stacks across the wing, each with a small tiled room beside it.
      ...([[-28.55, 152.15], [-28.55, 165.65]] as const).map((at) => chimney({ at: at as unknown as Pt, size: [5.1, 1.35], foot: 9, top: 15.0, openings: [4, 1] })),
      ...([[147.6, 151.5], [166.3, 170.4]] as const).map(([z0, z1]): Mass => ({ name: "stack room", outline: box(-31.05, -25.2, z0, z1), foot: 9, roof: scanned([[-26.85, 11.45, 160, 22.4, 90]], { over: 0.15, overRake: 0.1, gutter: null }), faces: [{ on: "w", rows: [row(up(11.35), zs(z0 + 1.1, z1 - 1.1), punched({ w: 0.5, h: 0.5, surround: { wide: 0.12 }, sill: null, sash: { ...dark, lights: [1, 1] } }))] }] })),
      // Stacks on the long roofs, all from the scan.
      stackBox("stack", -84.2, -81.8, 110.9, 112.95, 20.0, 13), stackBox("stack", -78.1, -75.7, 110.9, 112.95, 20.0, 13),
      { name: "stack foot", outline: box(-86.1, -81.6, 111, 114.9), foot: 13, roof: flat({ y: 17.75, parapet: 0 }) }, { name: "stack foot", outline: box(-78.3, -74.3, 111, 114.9), foot: 13, roof: flat({ y: 17.75, parapet: 0 }) },
      stackBox("stack", -85.0, -82.2, 121.3, 126.2, 21.2, 13), stackBox("stack", -78.0, -75.4, 121.3, 126.2, 21.2, 13),
      { name: "raised roof", outline: box(-82.2, -78.0, 120.5, 126.9), foot: 14, roof: scanned([[-80.35, 18.0, 124.58, 21.5, 180]], { over: 0.15, overRake: 0.05 }), faces: [{ on: "s", rows: [row(up(15.8), xs(-80.1), louvred({ w: 2.4, h: 0.8 }))] }] },
      stackBox("stack", -102.3, -100.8, 112.1, 116.1, 18.35, 13), stackBox("stack", -52.1, -49.7, 113.2, 120.2, 20.0, 13), stackBox("stack", -52.1, -48.2, 107.6, 109.7, 18.5, 12),
      stackBox("stack", -12.3, -7.7, 101.75, 103.8, 19.5, 13), stackBox("stack", -11.6, -7.9, 135.3, 136.2, 21.6, 16),
      // Rooms under the east side. Scan: roofs at 3.2 to 7.0 over ground at -0.2.
      { name: "east rooms", outline: box(-3.55, 7.15, 99.2, 128.85), walls: "sandstone", roof: flat({ y: 3.45, parapet: 0.2, coping: "concrete" }), faces: [{ on: "e", rows: [row(up(0.75), zs(108.6, 111.8, 115, 118.2, 121.4), punched({ w: 2.0, h: 1.6, surround: null, sash: { ...dark, lights: [2, 1] } }))] }] },
      { name: "sloped glass", outline: box(0.3, 7.1, 110.9, 123.1), walls: "concrete", foot: 3, roof: scanned([[3.1, 4.41, 117.38, 9, 270]], { over: 0.08, overRake: 0.05, cover: "glassOffice", caps: null, gutter: null, edge: "steel" }) },
      { name: "plant box", outline: box(-2.4, 0.6, 107.3, 113), foot: 3, walls: "steel", roof: flat({ y: 5.6, parapet: 0 }), faces: [{ on: ["n", "s"], rows: [row(up(3.7), every(2, 0.6), louvred({ w: 1.7, h: 1.4 }))] }] },
      ...([["north gable", 100.4, 106.65, [[6.95, 6.46, 103.08, 22.4, 0], [6.48, 6.43, 105.88, 23.4, 180]]], ["south gable", 123.9, 128.85, [[5.03, 6.38, 124.75, 19.5, 0], [4.81, 6.33, 127.6, 20.8, 180]]]] as const).map(([name, z0, z1, planes]): Mass => ({
        name, outline: box(3.9, 8.45, z0, z1), roof: scanned(planes as unknown as ScanPlane[], { over: 0.2, overRake: 0.12, gutter: null }), faces: [{ on: "e", rows: [row(up(name === "north gable" ? -0.3 : -0.43), zs((z0 + z1) / 2), serviceDoor({ w: 1.8, h: 2.3, doors: { leaves: 2 } })), row(up(3.4), zs((z0 + z1) / 2), punched({ w: 1.8, h: 1.6, surround: null, sash: { ...dark, lights: [2, 2] } }))] }],
      })),
    ],
    parts: [
      // The tower's window band is dressed red stone, and a red slot runs down its middle between two limestone edges.
      ...([[[-41.15, 150], 270, 2.45], [[-37.95, 147.55], 0, 3.2], [[-37.95, 152.45], 180, 3.2], [[-34.75, 150], 90, 2.45]] as const).map(([at, faces, h]) => slab({ at: at as unknown as Pt, faces, u: [-h - 0.22, h + 0.22], y: [19.32, 20.02], out: [0, 0.22], finish: "limestone" })),
      ...[[7.75, 10.0], [10.6, 13.35], [14.0, 16.45]].map(([y0, y1]) => slab({ at: [-41.15, 149.98], faces: 270, u: [-0.28, 0.28], y: [y0, y1], out: [0, 0.02], finish: red })),
      ...[-0.36, 0.36].map((d) => strip({ at: [-41.15, 149.98 + d], faces: 270, wide: 0.14, y: [7.6, 16.5], step: 100, out: 0.05 })),
      ...[-1, 1].flatMap((s) => [slab({ at: [-37.95 + s * 3.0, 147.55], faces: 0, u: [-0.12, 0.12], y: [3, 17.1], out: [0, 0.03], finish: red, far: false })]),
      // The great red panel at its foot. The lowest slot window stands in it.
      slab({ at: [-41.15, 150.1], faces: 270, u: [-1.18, 1.18], y: [3.1, 6.5], out: [0, 0.03], finish: red }), slab({ at: [-41.15, 150.1], faces: 270, u: [0.45, 1.18], y: [6.5, 7.4], out: [0, 0.03], finish: red }), slab({ at: [-41.15, 150.1], faces: 270, u: [-1.18, -0.25], y: [6.5, 7.4], out: [0, 0.03], finish: red }),
      ...[-1.27, 1.27].map((u) => slab({ at: [-41.15, 150.1], faces: 270, u: [u - 0.09, u + 0.09], y: [3.1, 7.4], out: [0, 0.06], finish: "limestone" })),
      slab({ at: [-41.15, 150.1], faces: 270, u: [-1.42, 1.42], y: [7.4, 7.85], out: [0, 0.09], finish: "limestone" }),
      lamp({ at: [-35.1, 165.3], y: 5.2, style: "wall", faces: 270 }),
      steps({ at: [-37.55, 146.45], faces: "w", wide: 2.1, top: floor, landing: 3.8, cheeks: null, rails: null }),
      steps({ at: [-35.1, 159.35], faces: "w", wide: 2.2, top: floor, landing: 1.2, cheeks: null, rails: null }),
      steps({ at: [-79.96, 108.35], faces: "n", wide: 3.4, top: floor, landing: 1.2, cheeks: null, rails: null }),
      railing({ path: [[-41.3, 3.05, 147.2], [-43.6, 2.5, 147.2]], finish: "black" }),
      plant({ at: [-31.5, 140.2], y: 17.2, size: [3.6, 2.4, 9] }), plant({ at: [-20.5, 143.2], y: 19.6, size: [3.4, 2.1, 1.6] }),
      vents({ at: [[-19.4, 137.3], [-17.6, 137.3], [-13.6, 138.7]], y: 19.5, high: 3.2, radius: 0.32, finish: "steel" }), vents({ at: [[-69.6, 117.4], [-56.4, 117.8]], y: 16.8, high: 1.6, radius: 0.3 }),
    ],
  },
  { footprints: ["Cristol Chemistry and Biochemistry"], asDrawn: true },
);
