import {
  beside, flat, gable, glassDoors, hallSite, middle, paired, panel, punched, row, steps, box, type FaceSpec, type Part, type Pt, type Row,
} from "../kit/index.ts";
import { buffBrick, buttress, parapets, slab } from "./parts/west.ts";

// Denison Arts and Sciences: a small Gothic hall of buff brick with battlements. Outline: survey way/46202565.
// Photograph denison.jpg, before 1920, from the north-west: camera solved to about 0.1 m, and every height here comes from it.
// Photograph DEN-denison-cu shows the same two sides today. The scan gives the roof at 16.7, the parapets and the skylight.
// The south side copies the north one. The east side is a guess, apart from its door and its lower parapet.

const brick = buffBrick;
const floor = 7.98; // photo and scan: ground 7.9 on the west and north
const up = (y: number) => y - floor;
const xs = (...list: number[]) => beside(...list.map((x) => [x, 0] as const));
const zs = (...list: number[]) => beside(...list.map((z) => [0, z] as const));

const outline: Pt[] = [[-225.1, 186.45], [-226.45, 188], [-226.45, 198.4], [-225, 199.6], [-207.45, 199.55], [-207.5, 186.4]];
const stone = { wide: 0.32, out: 0.07, moulded: true } as const;
/** The great windows under flat Tudor arches upstairs, and the sunk stone panel with a shield below each. */
const gothic = (w: number) => punched({ w, h: 2.62, head: "segment", rise: w * 0.36, deep: 0.32, cols: w > 1.3 ? 2 : 1, rows: [1.55, 1], stone: 0.12, surround: stone, sill: null, sash: { finish: "dark", frame: 0.05, lights: [1, 1] } });
const below = (w: number) => panel({ w, h: 1.05, deep: 0.18, surround: { wide: 0.32, out: 0.05 }, sill: { high: 0.22, out: 0.12, horn: 0.32 } });
const square = (w: number) => paired({ w, h: 1.8, deep: 0.3, cols: w > 1.3 ? 2 : 1, stone: 0.12, rows: [1.3, 0.55], cross: 0.1, surround: { wide: 0.22, head: 0.38, out: 0.06, foot: false }, sill: { high: 0.2, out: 0.08 }, fill: { kind: "sash", finish: "dark", frame: 0.05, lights: [1, 1] } });
const bay = (at: Row["at"], w: number, ground = true): Row[] => [row(up(12.6), at, gothic(w)), row(up(11.55), at, below(w)), ...(ground ? [row(up(8.86), at, square(Math.min(w, 1.7)))] : [])];

const entry = glassDoors({ w: 1.5, h: 2.68, deep: 0.4, surround: { wide: 0.24, out: 0.06 }, doors: { finish: "black", leaves: 2, leaf: 2.1 } });
const west = [189.95, 193.2, 196.45], long = [-209.75, -213.2, -216.62, -220.05, -223.45];
const faces: FaceSpec[] = [
  { on: 1, rows: [...bay(zs(west[0], west[2]), 1.75), ...bay(zs(west[1]), 1.75, false), row(0.02, zs(west[1]), entry)] },
  { on: [3, 5], rows: bay(xs(...long), 2.05) },
  { on: [0, 2], rows: bay(middle(), 0.95) },
  { on: 4, rows: [row([up(12.6), up(8.86)], zs(188.6, 191.2, 196.4, 198.1), square(1.2)), row(up(12.6), zs(193.94), square(1.2)), row(0.02, zs(193.94), entry)] },
];

const stages = [[12.3, 0.72], [14.6, 0.48]] as const;
const but = (at: Pt, faces: number, wide = 0.95): Part => buttress({ at, faces, wide, foot: 7, stages, finish: brick });
/** Battlements along a wall, `from` to `to` metres from `at`. */
const teeth = (from: number, to: number, count: number) => Array.from({ length: count }, (_, i) => {
  const step = (to - from - 0.8) / (count - 1), u = from + step * i;
  return [u, u + 0.8, 17.5, 18.0] as const;
});
const between = [-211.47, -214.92, -218.33, -221.75];
const bosses = (at: Pt, faces: number, us: number[]) => us.map((u) => slab({ at, faces, u: [u - 0.13, u + 0.13], y: [15.72, 16.42], out: [0, 0.2], finish: "limestone", far: false }));
/** The corner posts: brick below, a stone shaft past the parapet. */
const post = (x: number, z: number) => ({ name: "corner post", outline: box(x - 0.27, x + 0.27, z - 0.27, z + 0.27), foot: 14.4, walls: "limestone" as const, roof: flat({ y: 18.0, parapet: 0.1, coping: "limestone", copingHigh: 0.14, copingOut: 0.07 }) });

export const denison = hallSite(
  {
    name: "Denison Arts and Sciences",
    floor,
    walls: brick,
    masses: [
      {
        name: "hall", outline, roof: flat({ y: 16.75, parapet: 0.75, coping: "limestone", copingHigh: 0.12, copingOut: 0.05, wall: 0.32 }),
        bases: [{ to: up(8.72), finish: brick, out: 0.1 }],
        bands: [{ y: up(8.72), high: 0.12, out: 0.13 }, { y: up(15.98), high: 0.28, out: 0.07 }, { y: up(16.26), high: 0.07, out: 0.14 }],
        faces,
      },
      // Scan: a low glazed roof behind the west gable, 18.6 to 19.1.
      { name: "skylight", outline: box(-225.0, -217.4, 191.95, 195.75), foot: 16, walls: "boards", roof: gable({ eave: 18.7, ridge: 19.15, along: 90, cover: "steel", edge: "limestone", over: 0.1, overRake: 0.05, gutter: null, caps: null }) },
      ...[[-226.2, 187.85], [-226.2, 198.5], [-225.05, 186.7], [-225, 199.35], [-207.75, 186.65], [-207.7, 199.3]].map(([x, z]) => post(x, z)),
    ],
    parts: [
      // Stepped gable on the west front, 18.6 at its top.
      parapets({
        at: [-226.45, 193.2], faces: 270, finish: brick,
        pieces: [[-0.98, 0.98, 17.4, 18.62], [-1.58, -0.98, 17.4, 18.23], [0.98, 1.58, 17.4, 18.23], [-2.18, -1.58, 17.4, 17.95], [1.58, 2.18, 17.4, 17.95], [-3.4, -2.6, 17.4, 17.95], [2.6, 3.4, 17.4, 17.95], [-4.85, -4.05, 17.4, 17.98], [4.05, 4.85, 17.4, 17.98]],
      }),
      parapets({ at: [-207.5, 186.4], faces: 0, finish: brick, pieces: teeth(0.8, 16.9, 13) }),
      parapets({ at: [-225, 199.6], faces: 180, finish: brick, pieces: teeth(0.7, 16.8, 13) }),
      // The niche in the gable.
      slab({ at: [-226.45, 193.2], faces: 270, u: [-0.33, 0.33], y: [16.62, 16.78], out: [0, 0.16], finish: "limestone", far: false }),
      ...[-0.26, 0.26].map((u) => slab({ at: [-226.45, 193.2], faces: 270, u: [u - 0.07, u + 0.07], y: [16.78, 17.75], out: [0, 0.12], finish: "limestone" })),
      slab({ at: [-226.45, 193.2], faces: 270, u: [-0.33, 0.33], y: [17.7, 17.86], out: [0, 0.15], finish: "limestone" }),
      slab({ at: [-226.45, 193.2], faces: 270, u: [-0.18, 0.18], y: [17.86, 18.04], out: [0, 0.13], finish: "limestone", far: false }),
      slab({ at: [-226.45, 193.2], faces: 270, u: [-0.19, 0.19], y: [16.78, 17.7], out: [0, 0.02], finish: "limestone" }),
      // Shields under the great windows.
      ...west.map((z) => slab({ at: [-226.45, z], faces: 270, u: [-0.24, 0.24], y: [11.8, 12.35], out: [-0.14, 0.0], finish: "limestone", far: false })),
      ...[[-226.45, 191.57], [-226.45, 194.83], [-226.45, 188.45], [-226.45, 197.95]].map((at) => but(at as unknown as Pt, 270, 0.85)),
      ...between.flatMap((x) => [but([x, 186.42], 0), but([x, 199.58], 180)]),
      ...[-208.0, -224.65].flatMap((x) => [but([x, 186.43], 0, 0.85), but([x, 199.57], 180, 0.85)]),
      ...bosses([-226.45, 193.2], 270, [-3.25, -1.63, 0, 1.63, 3.25]),
      ...bosses([-207.5, 186.4], 0, [0.6, 3.97, 7.42, 10.83, 14.25]), ...bosses([-225, 199.6], 180, [3.25, 6.67, 10.08, 13.53, 17]),
      steps({ at: [-226.45, 193.2], faces: "w", wide: 2.2, top: floor, landing: 1.5, cheeks: null, rails: null }),
      steps({ at: [-207.48, 193.94], faces: "e", wide: 2.2, top: floor, landing: 1.4, cheeks: null, rails: null }),
    ],
  },
  { footprints: ["Denison Arts and Sciences"] },
);
