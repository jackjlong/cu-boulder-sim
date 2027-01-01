import {
  beside, box, chimney, glassDoors, hallSite, punched, ramp, row, scanned, shed, steps, type Row, type ScanPlane,
} from "../kit/index.ts";
import { lattice, slab } from "./parts/west.ts";

// Lucile Berkeley Buchanan Building: a long bar of three storeys, a part raised by one storey, and a wing to the north-east.
// Outline: survey way/46198371. Roofs and stacks: laser scan, 2020; its roof edges lie up to 1 m further south and east than
// the survey, and the walls here stand between the two.
// Photograph web/lbb.jpg shows the whole east side. Its camera is solved, good to about 0.2 m. Ten rows of
// windows 3.77 m apart. The west side, both ends and the wing repeat the same windows, which is a guess.

const floor = 6.8; // scan: ground 6.6 on the lawn to the east, 8.2 on the west
const up = (y: number) => y - floor;
const xs = (...list: number[]) => beside(...list.map((x) => [x, 0] as const));
const zs = (...list: number[]) => beside(...list.map((z) => [0, z] as const));

const thin = { wide: 0.13, out: 0.03, foot: true } as const;
const pane = punched({ w: 1.2, h: 2.5, deep: 0.14, surround: thin, sill: null, sash: { lights: [1, 5], bar: 0.02 } });
const low = punched({ w: 1.2, h: 1.5, deep: 0.14, surround: thin, sill: null, sash: { lights: [1, 3], bar: 0.02 } });
const small = punched({ w: 0.85, h: 0.95, deep: 0.16, surround: thin, sill: null, sash: { lights: [1, 2], bar: 0.02 } });
/** Three storeys, 3.55 m each. Where the ground is high the lowest windows are short. */
const three = (at: Row["at"], short = false): Row[] => [row([up(14.68), up(11.17)], at, pane), short ? row(up(8.75), at, low) : row(up(7.75), at, { ...pane, h: 2.25 })];

const bays = Array.from({ length: 10 }, (_, i) => 132.27 + 3.77 * i);
const wingE = -209.5, wall = -225.9;
const west: ScanPlane = [-236.35, 19.74, 141.31, 22.5, 270];

const loggia = 126.85;
const stack = (z: number) => chimney({ at: [-227.4, z], size: [3.0, 1.4], foot: 20, top: 24.95, openings: [3, 1] });

const westBays = Array.from({ length: 18 }, (_, i) => 110.4 + 3.77 * i);

export const buchanan = hallSite(
  {
    name: "Lucile Berkeley Buchanan Building",
    floor,
    walls: "sandstoneThin",
    masses: [
      {
        name: "long bar", outline: [[-240.5, 119.4], [-233.1, 119.4], [-233.1, 135.3], [wall, 135.3], [wall, 177.6], [-240.5, 177.6]],
        roof: scanned([west, [-229.39, 19.53, 156.65, 22.4, 90]], { over: 0.5, overRake: 0.3, spouts: [[3, 19], [3, 41], [5, 12], [5, 35]] }),
        faces: [
          { on: 3, rows: [...three(zs(...bays.slice(2, 9))), row([up(14.68), up(11.17)], zs(bays[9]), pane), row(0.02, zs(164.88), glassDoors({ w: 1.9, h: 2.6 })), row([up(14.68), up(11.17)], zs(bays[1]), pane), row(up(7.47), zs(bays[1]), glassDoors({ w: 1.2, h: 2.5, deep: 0.25, surround: { wide: 0.13, out: 0.03 }, doors: { finish: "black", leaves: 1, leaf: 2.2 } }))] },
          { on: "w", rows: three(zs(...westBays.slice(3)), true) },
          { on: "s", rows: [row([up(14.68), up(11.17)], xs(-238.2, -227.6), pane), row(up(8.9), xs(-238.2, -227.6), low)] },
        ],
      },
      {
        // Scan: the north end has its own ridge at 20.3, over the middle of the bar.
        name: "north end", outline: [[-240.5, 107.2], [wall, 107.2], [wall, 117.7], [-233.1, 117.7], [-233.1, 119.5], [-240.5, 119.5]], roof: scanned([west, [-231.75, 19.12, 112, 22.3, 90]], { over: 0.5, overRake: 0.3, spouts: [[5, 2.2]] }),
        faces: [{ on: "n", rows: three(xs(-237.4, -233.6), true) }, { on: "w", rows: three(zs(...westBays.slice(0, 3)), true) }],
      },
      {
        name: "south end", outline: box(-228, -224.95, 168.02, 177.6), roof: scanned([[-229.39, 19.53, 156.65, 22.4, 90]], { over: 0.45, overRake: 0.3, caps: null }),
        faces: [{ on: "e", rows: three(zs(172.1, 174.15, 176.2)) }],
      },
      {
        // Scan: the west slope runs on to a ridge at 22.6. Photo: the loggia and four small windows on the stairs.
        name: "raised part", outline: box(-233.12, wall, 117.7, 135.3), roof: scanned([west, [-227.35, 21.8, 123.75, 21.5, 90]], { over: 0.45, overRake: 0.12, spouts: [[1, 11.6]] }),
        faces: [{
          on: "e",
          rows: [
            ...three(zs(bays[0])),
            row(up(17.65), zs(loggia), punched({ w: 4.0, h: 2.75, deep: 0.55, cols: [0.8, 2.1, 0.8], stone: 0.3, surround: { wide: 0.17, head: 0.5, out: 0.06 }, sill: { high: 0.24, out: 0.14, horn: 0.2 }, sash: { finish: "black", lights: [1, 1] } })),
            row(up(15.95), zs(loggia - 1.1, loggia + 2.15), small), row([up(12.55), up(9.1)], zs(loggia + 2.45), small),
          ],
        }],
      },
      {
        name: "north-east wing", outline: [[-228.5, 108.65], [wingE, 108.65], [wingE, 123.1], [-228.5, 123.1]],
        roof: scanned([[-219.68, 16.35, 112.49, 22.5, 0], [-218.03, 16.45, 118.91, 22.6, 180]], { over: 0.45, overRake: 0.35, spouts: [[0, 5], [2, 8]] }),
        faces: [
          { on: ["n", "s"], rows: [row([up(11.17), up(7.75)], xs(-223.6, -219.83, -216.06, -212.3), pane)] },
          // The door stands in the survey. The windows beside it are carried over from the old model.
          { on: "e", rows: [row([up(11.17), up(7.75)], zs(111.22, 113.94, 119.62, 121.67), punched({ ...pane, w: 1.22 })), row(up(11.17), zs(116.89), pane), row(0.05, zs(116.89), glassDoors({ w: 1.9, h: 2.9, surround: { wide: 0.22 } }))] },
        ],
      },
      stack(119.3), // the scan's cells make stacks look about a metre wider than the photograph shows them
      stack(129.75),
      // Scan: 23.3 at the top, standing on the south gable.
      chimney({ at: [-232.8, 176.65], size: [3.2, 1.2], foot: 18, top: 23.35, openings: [3, 1] }),
      {
        // Scan: a small roof from 10.65 at the wall down to 9.8. Photo: tiles on brackets, open at the sides.
        name: "porch roof", outline: box(wall - 0.1, -223.45, 163.25, 167.95), foot: 9.55, soffit: "wood", walls: "wood", roof: shed({ eave: 9.8, pitch: 19, falls: "e", over: 0.12, overRake: 0.1, caps: null, edge: "wood", gutter: null }),
      },
    ],
    parts: [
      ...[[-1.58, 0.75, 1], [0, 2.05, 2], [1.58, 0.75, 1]].map(([d, wide, count]) => lattice({ at: [wall, loggia + d], faces: 90, wide, count, y: 17.7, high: 0.95, out: -0.05 })),
      // The middle of the loggia stands forward on three blocks.
      slab({ at: [wall, loggia], faces: 90, u: [-1.12, 1.12], y: [17.36, 17.67], out: [0, 0.3], finish: "limestone" }),
      ...[-0.9, 0, 0.9].map((u) => slab({ at: [wall, loggia], faces: 90, u: [u - 0.14, u + 0.14], y: [17.06, 17.36], out: [0, 0.24], finish: "limestone", far: false })),
      // Porch posts.
      ...[163.55, 167.65].map((z) => slab({ at: [-223.6, z], faces: 90, u: [-0.09, 0.09], y: [6.3, 9.75], out: [-0.18, 0], finish: "wood" })),
      steps({ at: [wall, bays[1]], faces: "e", wide: 1.9, top: 7.47, landing: 1.5, cheeks: null, rails: null }),
      steps({ at: [wall, 164.88], faces: "e", wide: 3.4, top: 6.82, landing: 2.3, cheeks: null, rails: null }),
      steps({ at: [wingE, 116.89], faces: "e", wide: 3, top: 6.85, landing: 1.4, cheeks: null, rails: null }),
      // Photo: a ramp along the wall with a rail, up to the door from the north.
      ramp({ path: [[-225.1, 7.47, 135.1], [-225.1, 7.2, 129.5]], wide: 1.5 }),
    ],
  },
  { footprints: ["Lucile Berkeley Buchanan Building"], asDrawn: true },
);
