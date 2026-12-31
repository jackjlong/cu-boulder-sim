import { beside, box, chimney, flat, gable, glassDoors, hip, middle, pier, punched, railing, row, steps, woodDoors, type Mass, type Row } from "../kit/index.ts";
import { openHall } from "./parts/housing.ts";
import { slab } from "./parts/west.ts";

// A&S Office Building 1: a long low house under tiled roofs, with two wings to the east. Outline: survey way/209564791.
// Laser scan, May 2020: the roofs and the stack, a bank 2.3 m high along the west side, and three landings at -4.9 that
// cross the gap between bank and wall under small gables. So the main floor is taken to be at -4.9, half a storey up.
// No photograph was found: walls, windows and doors are a guess in the manner of the campus.

const floor = -6.9, main = -4.9, up = (y: number) => y - floor;
const zs = (...list: number[]) => beside(...list.map((z) => [0, z] as const)), xs = (...list: number[]) => beside(...list.map((x) => [x, 0] as const));
const roofing = { cover: "tile", edge: "wood", soffit: "wood", gutter: "copper", caps: "clay" } as const;
const trim = { finish: "limestone", wide: 0.14, out: 0.03, foot: false } as const, sill = { finish: "limestone", high: 0.13, out: 0.07 } as const;
const light = punched({ w: 1.25, h: 1.3, deep: 0.2, surround: trim, sill, sash: { finish: "dark", frame: 0.06, lights: [2, 2] } }), under = punched({ ...light, h: 0.95, sash: { finish: "dark", frame: 0.06, lights: [2, 1] } });
const entry = glassDoors({ w: 1.6, h: 2.6, deep: 0.3, surround: { finish: "limestone", wide: 0.24, out: 0.06 }, doors: { finish: "wood", leaf: 2.1 } });
const upper = woodDoors({ w: 1.05, h: 2.1, deep: 0.2, surround: null, doors: { finish: "wood", leaves: 1, leaf: 2.05 } });
const lights = (at: Row["at"]): Row[] => [row(up(-4.15), at, light), row(up(-6.2), at, under)];

/** Scan: small gables over the landings on the west side, with ridges at -1.8 and -1.2. */
const porches = [[-250.2, 2.0, -1.78], [-244.2, 2.0, -1.78], [-234.1, 3.6, -1.15]] as const;
const westGable = ([z, half, ridge]: (typeof porches)[number]): Mass => ({
  name: "porch roof", outline: box(-234.45, -229.5, z - half, z + half), foot: -2.62, soffit: "wood", roof: gable({ along: 270, eave: ridge - half * 0.35, ridge, over: 0.25, overRake: 0.2, ...roofing }), faces: [],
});
const landing = ([z, half]: (typeof porches)[number]): Mass => ({ name: "landing", outline: box(-235.6, -233.3, z - half + 0.6, z + half - 0.6), walls: "sandstone", roof: flat({ y: main, parapet: 0, cover: "concrete", coping: "concrete" }), faces: [] });
const wing = (z: number, n: number, s: number, e: number): Mass => ({
  name: "east wing", outline: box(-229.3, e, n, s), roof: gable({ along: 90, eave: -2.42, ridge: -0.9, over: 0.35, overRake: 0.4, ...roofing }),
  faces: [{ on: ["n", "s"], rows: lights(xs(-222.8, -219.9, -217.1)) }, { on: "e", rows: lights(zs(z - 2, z + 2)) }],
});

export const office1 = openHall(
  {
    name: "A&S Office Building 1 (OB1)",
    floor,
    walls: "sandstone",
    masses: [
      ...porches.map(westGable), ...porches.map(landing),
      {
        name: "long part", outline: box(-233.38, -225.3, -258.75, -226.4), roof: hip({ eave: -2.55, pitch: 20.5, over: 0.4, ...roofing }), bases: [{ to: 0.35, finish: "sandstoneRose", out: 0.07 }],
        faces: [{ on: "w", rows: [...lights(zs(-257, -254.2, -240, -229)), row(up(main) + 0.02, zs(-250.2, -244.2, -234.1), upper), row(up(-4.15), zs(-236.4, -231.8), light)] }, { on: "e", rows: lights(zs(-256.6, -244.3)) }, { on: "n", rows: lights(xs(-231.6, -227.6)) }],
      },
      wing(-250.3, -254.32, -246.25, -215.12), wing(-229.95, -234.05, -225.9, -215.5),
      {
        name: "east gable", outline: box(-229, -225.02, -242.45, -237.45), roof: gable({ along: 90, eave: -2.42, ridge: -1.42, over: 0.3, overRake: 0.35, ...roofing }),
        faces: [{ on: "e", rows: [row(0.02, middle(), entry)] }],
      },
      chimney({ at: [-228.45, -247.2], size: [1.0, 1.5], foot: -3, top: 0.05, style: "dovecote", walls: "sandstone" }),
    ],
    parts: [
      ...porches.flatMap(([z, half]) => {
        const w = half - 0.7;
        return [steps({ at: [-233.38, z], faces: "w", wide: w * 2, top: main + 0.02, landing: 2.3, cheeks: null, rails: null }), pier({ at: [[-234.3, z - half + 0.75], [-234.3, z + half - 0.75]], size: 0.2, foot: main, top: -2.6, finish: "wood" }), ...[z - w, z + w].map((v) => railing({ path: [[-235.5, main, v], [-233.4, main, v]], high: 0.95, finish: "black" }))];
      }), steps({ at: [-225.02, -239.95], faces: "e", wide: 2.6, top: floor, landing: 1.3, cheeks: null, rails: null }),
      // A stone panel in the head of each wing's gable.
      ...([[-250.3, -215.12], [-229.95, -215.5]] as const).map(([z, x]) => slab({ at: [x, z], faces: 90, u: [-0.35, 0.35], y: [-2.3, -1.75], out: [0, 0.05], finish: "limestone", far: false })),
    ],
  },
  { footprints: ["A&S Office Building 1 (OB1)"] },
  ["landing"],
);
