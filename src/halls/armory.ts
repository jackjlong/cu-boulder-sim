import { beside, box, chimney, every, flat, glassDoors, hallSite, plant, punched, railing, row, scanned, steps, type Part, type Row } from "../kit/index.ts";
import { blocks } from "../kit/finish.ts";
import { paint, slab } from "./parts/west.ts";

// Armory: a hall of brown field stone, 1914, with a stepped front to the south.
// Outline: survey. Roofs and stack: laser scan, May 2020. South front: photograph "armory-cu", camera solved on
// the scan to about 0.2 m. The long sides and the back are a guess that repeats the front's windows.

const floor = -2.0, up = (y: number) => y - floor;
const xs = (...list: number[]) => beside(...list.map((x) => [x, 0] as const)), zs = (...list: number[]) => beside(...list.map((z) => [0, z] as const));
const cobble = blocks({ high: 0.25, long: 0.38, gap: 0.03, rough: 0.6, vary: 0.24, joint: [0.24, 0.19, 0.135], mix: [{ color: [0.31, 0.21, 0.125], share: 5 }, { color: [0.24, 0.15, 0.095], share: 4 }, { color: [0.38, 0.28, 0.17], share: 3 }, { color: [0.2, 0.145, 0.115], share: 2 }] });
const white = paint(0.7, 0.69, 0.65), brown = paint(0.075, 0.045, 0.035);

const sash = { finish: white, frame: 0.08, lights: [1, 2], hung: true } as const;
const tallLight = punched({ w: 1.1, h: 2.0, deep: 0.22, surround: null, lintel: { finish: "limestone", high: 0.24, horn: 0.1, out: 0.02 }, sill: { finish: "limestone", high: 0.18, horn: 0.1, out: 0.08 }, sash });
const small = punched({ w: 0.72, h: 0.88, deep: 0.25, surround: null, sash: { finish: brown, frame: 0.05, lights: [1, 1] } });
const two = (place: Row["at"]): Row[] => [row(up(-1.1), place, tallLight), row(up(3.0), place, tallLight)];
const front = -230.12, X = -259.65; // the front and its door

/** Photo: a round arch of long rough stones over the door, with a second fan of stones on top of it. */
const fan: Part = ({ sink }) => {
  const stones = sink.far ? 7 : 13, c = -0.14, tones = [paint(0.34, 0.225, 0.13), paint(0.26, 0.17, 0.105)] as const;
  for (let i = 0; i < stones; i++) for (const [r0, r1, out] of [[1.2, 1.62, 0.12], [1.64, 3.0, 0.06]] as const) {
    if (r0 > 1.63 && (i < stones * 0.24 || i > stones * 0.76 - 1)) continue;
    const a = (Math.PI * (i + 0.03)) / stones, b = (Math.PI * (i + 0.97)) / stones, z = front + out;
    const p = (r: number, t: number) => [X - Math.cos(t) * r, c + Math.sin(t) * r, z] as [number, number, number];
    sink.face(tones[i % 2], [p(r0, a), p(r0, b), p(r1, b), p(r1, a)], [0, 0, 1]);
    const q = (r: number, t: number) => { const [x, y] = p(r, t); return [x, y, front] as [number, number, number]; };
    sink.face(tones[i % 2], [p(r1, a), p(r1, b), q(r1, b), q(r1, a)], [0, 1, 0]);
  }
};

const terrace = [[-264.3, X - 2.45], [X + 2.45, -255.0]] as const;
const ring = (...a: Parameters<typeof box>) => box(...a).map(([x, z]) => ({ x, z }));

export const armory = hallSite(
  {
    name: "Armory Building",
    floor,
    walls: cobble,
    masses: [
      // Photo: the front wall stands above the roof in steps, highest in the middle.
      {
        name: "front", outline: box(-267.0, -252.85, -231.6, front), roof: flat({ y: 9.02, parapet: 0, cover: "limestone", coping: "limestone" }),
        bands: [],
        faces: [{ on: "s", rows: [
          row(up(3.7), xs(X - 1.42, X, X + 1.42), small), row(up(3.1), xs(-266.4, -253.5), { ...tallLight, w: 0.85, h: 1.5 }), row(up(-1.1), xs(-262.3, -257.0), { ...tallLight, w: 0.75, h: 1.0, lintel: null }),
          row(0.02, xs(X), glassDoors({ w: 2.3, h: 1.95, deep: 0.4, surround: null, doors: { finish: "black", leaf: 1.93 } })),
        ] }],
      },
      { name: "front, steps", outline: box(-268.0, -251.85, -231.6, front - 0.02), roof: flat({ y: 8.35, parapet: 0, cover: "limestone", coping: "limestone" }), faces: [] },
      ...([[-269.33, -267.05], [-252.8, -250.36]] as const).map(([a, b], i) => ({ name: "corner pier", outline: box(a, b, -234.0, front + 0.16), roof: flat({ y: 7.9, parapet: 0, cover: "limestone" as const, coping: "limestone" as const }), faces: [{ on: "s" as const, rows: two(xs((a + b) / 2)) }, { on: i ? "e" as const : "w" as const, rows: [row(up(3.0), zs(-232), { ...tallLight, w: 0.9 })] }] })),
      {
        name: "drill hall", outline: box(-269.33, -250.42, -273.8, -231.5), roof: scanned([[-252.38, 7.1, -251.8, 37.3, 90], [-267.7, 7.26, -249.94, 37.4, 270], [-259.3, 7.67, -270.9, 29.4, 0]], { flatAt: 8.85, over: 0.3, overRake: 0, cover: "shingle", flatCover: "gravel", edge: brown, soffit: brown, gutter: brown, caps: "metal" }),
        faces: [
          { on: "w", rows: [row([up(-1.1), up(3.0)], zs(-237.5, -242.2, -246.9, -251.6, -256.3, -261), tallLight), row([up(-1.1), up(3.0)], zs(-267.5), tallLight)] },
          { on: "e", rows: [row([up(-1.1), up(3.0)], zs(-237.5, -242.2, -246.9, -251.6, -256.3, -261), tallLight), row([up(-1.1), up(3.0)], zs(-267.5), tallLight)] },
          { on: "n", rows: two(xs(-267.2, -253.2)) },
        ],
      },
      { name: "north gutter", outline: box(-269.3, -250.45, -273.5, -268.9), foot: 5, roof: flat({ y: 7.2, parapet: 0, coping: "limestone" }), faces: [] },
      // Scan: low walls round the north end, a lower block behind it and a stack on the west side.
      { name: "north parapet", outline: box(-269.33, -250.42, -273.8, -273.4), foot: 5, roof: flat({ y: 8.0, parapet: 0, cover: "limestone", coping: "limestone" }), faces: [] },
      ...[-269.33, -250.87].map((x) => ({ name: "side parapet", outline: box(x, x + 0.45, -273.5, -268.8), foot: 4, roof: flat({ y: 7.85, parapet: 0, cover: "limestone" as const, coping: "limestone" as const }), faces: [] })),
      { name: "north block", outline: box(-265.2, -256.1, -280.53, -273.7), roof: flat({ y: 5.5, parapet: 1.05, coping: "limestone" }), faces: [{ on: ["n"], rows: [row([up(-1.1), up(2.6)], every(2.8, 1.2), { ...tallLight, h: 1.8 })] }, { on: ["e", "w"], rows: [row([up(-1.1), up(2.6)], every(3, 1.2), { ...tallLight, h: 1.8 })] }] },
      { name: "north block, raised", outline: box(-262.1, -258.2, -278.1, -273.7), foot: 5, roof: flat({ y: 7.25, parapet: 0, coping: "metal" }), faces: [] },
      chimney({ at: [-268.5, -264.1], size: [1.5, 1.9], foot: 3, top: 10.45, style: "plain", walls: cobble }),
      // Scan: a terrace at the height of the door, with the stairs in its middle. Photo: a stone wall stands on it beside them.
      ...terrace.map(([a, b]) => ({ name: "terrace", outline: box(a, b, front - 0.1, -227.0), roof: flat({ y: floor, parapet: 0, cover: "concrete" as const, coping: "concrete" as const }), faces: [] })),
      ...([[-264.3, -262.1], [-257.2, -255.0]] as const).map(([a, b]) => ({ name: "wall by the stairs", outline: box(a, b, -227.45, -226.2), roof: flat({ y: -0.9, parapet: 0, cover: cobble, coping: cobble }), faces: [] })),
    ],
    parts: [
      fan,
      // The white panel in the arch, a band of stone under the three small windows' lintel, and the pale course with the shield.
      slab({ at: [X, front], faces: 180, u: [-1.2, 1.2], y: [-0.05, 1.05], out: [-0.3, 0.02], finish: white }), slab({ at: [X, front], faces: 180, u: [-0.5, 0.5], y: [0.22, 0.48], out: [0.02, 0.06], finish: brown, far: false }),
      slab({ at: [X, front], faces: 180, u: [-2.5, 2.5], y: [4.7, 5.05], out: [0, 0.05], finish: paint(0.3, 0.2, 0.12) }), slab({ at: [X, front], faces: 180, u: [-3.2, 3.2], y: [6.85, 7.25], out: [0, 0.07], finish: "limestone" }),
      ...[-1, 1].flatMap((s) => [slab({ at: [X + s * 5.05, front], faces: 180, u: [-1.85, 1.85], y: [6.3, 6.55], out: [0, 0.05], finish: "limestone" }), slab({ at: [X + s * 8.28, front + 0.16], faces: 180, u: [-1.1, 1.1], y: [6.3, 6.55], out: [0, 0.05], finish: "limestone" })]),
      slab({ at: [X, front], faces: 180, u: [-0.5, 0.5], y: [7.7, 8.45], out: [0, 0.09], finish: "limestone" }), slab({ at: [X, front], faces: 180, u: [-0.32, 0.32], y: [7.4, 7.7], out: [0, 0.09], finish: "limestone", far: false }),
      slab({ at: [X, front - 0.1], faces: 180, u: [-3.2, 3.2], y: [9.02, 9.32], out: [-0.4, 0.05], finish: "limestone" }),
      // Flagpole. Scan: 12.1.
      slab({ at: [-259.4, -235.4], faces: 180, u: [-0.045, 0.045], y: [8.8, 12.2], out: [-0.09, 0], finish: white }),
      plant({ at: [-258.4, -260.2], y: 8.85, size: [2.6, 0.9, 1.6] }), plant({ at: [-261.5, -255.4], y: 8.85, size: [1.6, 1.3, 1.6] }),
      steps({ at: [X, front], faces: "s", wide: 4.9, top: floor, landing: 3.1, cheeks: null, rails: null }),
      ...[X - 0.3].map((x) => railing({ path: [[x, floor, -227.2], [x, floor - 1.3, -224.9]], high: 0.95, finish: "black" })),
    ],
  },
  { footprints: ["Armory Building"], rings: terrace.map(([a, b]) => ring(a, b, front, -226.2)) },
);
