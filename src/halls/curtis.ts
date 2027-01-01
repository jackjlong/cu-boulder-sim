import {
  arched, beside, box, chimney, every, flat, glassDoors, hallSite, louvred, portal, punched, row, scanned, steps, tall,
  type Mass, type Row,
} from "../kit/index.ts";
import { slab } from "./parts/west.ts";

// Museum Collections, Bruce Curtis Building. Outline: survey way/46198370. Roofs and stacks: laser scan, 2020.
// No photograph of it was found. The shape and the heights are measured; every window, the porch front and the trims are a
// guess after its neighbour Economics. The two doors are where the survey has them.

const floor = 9.25; // ground 8.7 to 9.1 at the east door
const up = (y: number) => y - floor;
const xs = (...list: number[]) => beside(...list.map((x) => [x, 0] as const));
const zs = (...list: number[]) => beside(...list.map((z) => [0, z] as const));
const middle = 132.25;

const cream = { finish: "limestone", frame: 0.06, bar: 0.03 } as const;
const main = tall({ w: 1.3, h: 2.2, surround: { wide: 0.2, head: 0.3, out: 0.035 }, sash: { ...cream, lights: [3, 4] } });
const upper = punched({ w: 1.3, h: 1.75, surround: { wide: 0.18 }, sash: { ...cream, lights: [3, 3] } });

const great = arched({ w: 1.7, h: 4.1, deep: 0.3, surround: { wide: 0.26, stones: 9 }, sill: { high: 0.16 }, sash: { ...cream, lights: [3, 6], hung: false } });
const eye = louvred({ w: 0.9, h: 1.3, surround: { finish: "limestone", wide: 0.16, out: 0.03 } });

const eaves = { over: 0.35, overRake: 0.14 } as const;
const bands = [{ y: up(13.25), high: 0.16, out: 0.05 }];
const storeys = (at: Row["at"], third = true): Row[] => [row(up(10.35), at, main), row(up(14.2), at, main), ...(third ? [row(up(17.75), at, upper)] : [])];

/** The wings north and south: a gabled part beside the front block and a lower one that falls away from it. */
function wing(s: -1 | 1): Mass[] {
  const span = (a: number, b: number) => [Math.min(a, b), Math.max(a, b)] as const;
  const [z0, z1] = s < 0 ? span(114.7, 123.2) : span(141.5, 149.95), [l0, l1] = s < 0 ? span(107, 114.7) : span(149.95, 157.4);
  const out = s < 0 ? "n" : "s", x = [-271.35, -261.6] as const, c = (z0 + z1) / 2, d = (l0 + l1) / 2;
  return [
    {
      name: s < 0 ? "north wing" : "south wing", outline: box(x[0], x[1], z0, z1), bands,
      roof: scanned(s < 0 ? [[-263.58, 21.22, 118.88, 23.1, 90], [-268.74, 21.52, 117.36, 23.1, 270]] : [[-263.93, 21.36, 145.55, 23.1, 90], [-268.88, 21.45, 146.44, 23.3, 270]], eaves),
      faces: [{ on: ["e", "w"], rows: storeys(zs(c - 2, c + 2)) }, { on: out, rows: [row(up(18.7), xs(-266.45), arched({ w: 1.1, h: 2.0, surround: { wide: 0.2 }, sash: { ...cream, lights: [2, 4], hung: false } }))] }],
    },
    {
      name: s < 0 ? "north end" : "south end", outline: box(x[0], x[1], l0, l1), bands,
      roof: scanned(s < 0 ? [[-266.43, 16.21, 110.45, 23.4, 0]] : [[-266.09, 16.34, 153.65, 23.5, 180]], eaves),
      faces: [{ on: ["e", "w"], rows: [row(up(10.35), zs(d - 1.7, d + 1.7), main)] }, { on: out, rows: [row(up(10.35), every(3.1, 1.6), main)] }],
    },
    // Scan: a wide stack across the back of each wing, 25.8 high.
    chimney({ at: [-269.2, s < 0 ? 122.5 : 142.35], size: [3.7, 1.3], foot: 20, top: 25.75, openings: [4, 1] }),
  ];
}

export const curtis = hallSite(
  {
    name: "Bruce Curtis Building",
    floor,
    walls: "sandstone",
    masses: [
      {
        name: "main block", outline: box(-294.15, -273.45, 119.2, 145.2),
        roof: scanned([[-279.76, 25.35, 132.13, 26.1, 90], [-288.58, 25.22, 131.68, 26.2, 270]], eaves), bands: [...bands, { y: up(17.0), high: 0.16, out: 0.05 }],
        faces: [
          { on: "n", rows: [...storeys(xs(-291.2, -287.6, -284, -280.4, -276.8)), row(up(23.6), xs(-283.9), eye)] },
          { on: "s", rows: [...storeys(xs(-291.2, -287.6, -284, -280.4, -276.8)), row(up(23.6), xs(-283.9), eye)] },
          { on: "w", rows: [row(up(17.6), zs(126.4, 130.3, 134.2, 138.1), great), row(up(10.7), zs(121.9, 142.6), main), row(up(14.2), zs(121.9, 142.6), main), row(up(17.75), zs(121.9, 142.6), upper)] },
        ],
      },
      { name: "front block", outline: box(-273.45, -264.2, 123.2, 141.5), roof: scanned([[-269.51, 21.0, 132.58, 19.8, 90]], eaves), faces: [{ on: "e", rows: [row(up(18.1), zs(...[-7.4, -4.45, -1.5, 1.5, 4.45, 7.4].map((d) => middle + d)), punched({ w: 1.3, h: 0.75, surround: null, sill: null, sash: { ...cream, lights: [3, 1] } }))] }] },
      {
        // Scan: a flat roof at 16.9 behind a parapet at 17.85.
        name: "front bay", outline: box(-264.2, -262.95, 123.2, 141.6), roof: flat({ y: 17.0, parapet: 0.85, coping: "limestone" }), bands,
        faces: [{ on: "e", rows: [row(0.02, zs(131.95), portal({ w: 2.1, h: 3.3, surround: { wide: 0.6, out: 0.07, stones: 13 }, room: { deep: 1.0 } })), row(up(14.2), zs(...[-7.2, -3.6, 0, 3.6, 7.2].map((d) => 132.3 + d)), main), row(up(10.35), zs(125.1, 128.4, 135.9, 139.4), main)] }],
      },
      ...wing(-1), ...wing(1),
      {
        name: "west room", outline: [[-294.15, 125.35], [-294.15, 139.5], [-305.95, 139.6], [-310.6, 136.3], [-310.6, 128.3], [-305.95, 125]],
        roof: flat({ y: 14.6, parapet: 0.35, coping: "limestone" }),
        faces: [{ on: [1, 5], rows: [row(up(11.0), every(3.4, 1.5), main)] }, { on: [2, 4], rows: [row(up(11.0), every(3.4, 1.5), main)] }, { on: 3, rows: [row(up(11.4), zs(132.45), glassDoors({ w: 1.7, h: 2.6, deep: 0.3, surround: { wide: 0.24 } }))] }],
      },
    ],
    parts: [
      // Scan: the front block's roof ends under a low stone edge along the main wall, 23.9 high.
      slab({ at: [-273.45, middle], faces: 90, u: [-13.1, 13.1], y: [22.2, 23.9], out: [-0.35, 0.02], finish: "sandstone" }),
      slab({ at: [-273.45, middle], faces: 90, u: [-13.15, 13.15], y: [23.9, 24.02], out: [-0.4, 0.08], finish: "limestone" }),
      steps({ at: [-262.95, 131.95], faces: "e", wide: 3.4, top: floor, landing: 0.9, cheeks: null, rails: null }),
      steps({ at: [-310.6, 132.45], faces: "w", wide: 3, top: 11.4, landing: 1.2, cheeks: {}, rails: "sides" }),
    ],
  },
  { footprints: ["Museum Collections - Bruce Curtis Building"], asDrawn: true },
);
