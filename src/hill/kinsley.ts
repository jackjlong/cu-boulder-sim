import { beside, block, box, facing, glassDoors, paintedRail, row, storefront, turnedShaft, type Finish, type Part } from "../kit/index.ts";
import { boxOf, brick, brown, level } from "./kit.ts";
import { step } from "./plan.ts";
import type { Sign } from "./signs.ts";

// 1163 and the adjoining Kinsley storefront. The pavement climbs to
// the south, but each run of slate has a level eave and cap.
const face = -470.52;
const bronze = paintedRail(0x342f2f);
const whiteBrick = brick([0.72, 0.7, 0.66], [0.55, 0.55, 0.53]);

function skirt(x: number, from: number, to: number, foot: number, top: number, depth: number, courses: number, finish: Finish): Part {
  return ({ sink }) => {
    const f = facing(x, foot, to, 90), width = to - from, rise = top - foot;
    block(sink, bronze, f, [0, width], [-0.07, 0], [-0.02, depth], { back: true });
    const count = sink.far ? 1 : courses;
    for (let i = 0; i < count; i++) {
      const a = i / count, b = (i + 1) / count;
      const out = (1 - a) * depth, back = (1 - b) * depth;
      sink.face(finish, [f.at(0, a * rise, out), f.at(width, a * rise, out), f.at(width, b * rise, back), f.at(0, b * rise, back)], [1, 1, 0]);
      if (i) block(sink, finish, f, [0, width], [a * rise - 0.025, a * rise], [out - 0.02, out + 0.032]);
    }
    for (const u of [0, width])
      sink.face(bronze, [f.at(u, 0), f.at(u, 0, depth), f.at(u, rise)], [0, 0, u ? -1 : 1]);
    block(sink, "metal", f, [0, width], [rise - 0.012, rise + 0.045], [-0.19, 0.047], { back: true });
  };
}

const storeDoor = 15.99;
export const studioDoor = 25.28;
const studioFloor = step([face, studioDoor]);
export const shops = [
  boxOf("1163 A", box(-477, face, 15.21, 20.07), 14.72, whiteBrick, [
    { on: "e", rows: [
      row(step([face, storeDoor]), beside([face, storeDoor]), glassDoors({ w: 1.08, h: 2.57, deep: 0.1, surround: null,
        doors: { finish: bronze, leaves: 1, leaf: 2.06 } })),
      row(11.35, beside([face, 18.27]), storefront({ w: 3.39, h: 1.89, cols: 2, deep: 0.106, stone: 0.052, stoneFinish: bronze,
        fill: { kind: "sash", finish: bronze, frame: 0.046, glass: "glassOffice" } })),
    ] },
  ]),
  // The depth of the studio doorway and the display subdivisions are estimates.
  boxOf("1163 B", box(-477, face, 20.07, 28.65), 15.16, brown, [
    { on: "e", rows: [
      row(studioFloor, beside([face, studioDoor]), { w: 2.24, h: 2.36, surround: null, fill: {
        kind: "room", deep: 1.08, walls: brown, ceiling: "boarding", floor: "concrete", back: [
          { at: 1.12, put: glassDoors({ w: 1.07, h: 2.27, deep: 0.078, surround: null, doors: { finish: bronze, leaves: 1 } }) },
          ...[0.3, 1.94].map(at => ({ at, sill: 0.32, put: storefront({ w: 0.46, h: 1.94, cols: 1, deep: 0.08,
            fill: { kind: "sash" as const, finish: bronze, frame: 0.036 } }) })),
        ] } }),
      ...[21.29, 22.98, 27.48].map(z => {
        const sill = step([face, z]) + 0.44;
        return row(sill, beside([face, z]), storefront({ w: z < studioDoor ? 1.54 : 1.52, h: 13.5 - sill, cols: 1, deep: 0.12,
          sill: { high: 0.067, out: 0.055, horn: 0.028, finish: "buff" }, fill: { kind: "sash", finish: bronze, frame: 0.045, transom: 0.17 } }));
      }),
    ] },
  ]),
];

export const shopDetails: Part[] = [
  skirt(face, 15.22, 20.0, 13.94, 14.73, 0.73, 4, "slate"),
  skirt(face, 20.21, 28.54, 13.64, 15.18, 1.34, 7, "slate"),
  ({ sink }) => {
    const f = facing(face, 0, 20.01, 90);
    for (let i = 0; i < 3; i++)
      block(sink, whiteBrick, f, [0, 4.74], [13.24 + i * 0.078, 13.318 + i * 0.078], [0, 0.03 * (i + 1)]);
    block(sink, whiteBrick, f, [0, 3.48], [11.266, 11.35], [-0.024, 0.065]);
    for (const z of [20.13, 28.49]) {
      const pier = facing(face, 0, z, 90);
      block(sink, brown, pier, [-0.14, 0.14], [10.53, 15.16], [-0.09, 0.19]);
      block(sink, "concrete", pier, [-0.162, 0.162], [15.16, 15.235], [-0.14, 0.22], { back: true });
    }
    // Sign boards sit on the brick and on the steep slope respectively.
    block(sink, bronze, f, [1.265, 3.475], [13.47, 13.852], [0, 0.112]);
    const g = facing(face, 0, studioDoor, 90);
    block(sink, bronze, g, [-1.59, 1.59], [13.8, 14.35], [0.61, 1.215], { back: true });
    if (sink.far) return;
    block(sink, bronze, f, [4.58, 4.62], [13.8, 13.84], [0, 0.42], { back: true });
    turnedShaft(sink, "black", f.at(4.6, 13.58, 0.4), [[0, 0.069], [0.174, 0.069], [0.2, 0.025], [0.24, 0.025]], 10, true);
    turnedShaft(sink, "whitePaint", f.at(4.6, 13.574, 0.4), [[0, 0.055], [0.01, 0.055]], 10, true);
  },
];

function sign(text: string, z: number, height: number, w: number, h: number, out: number, ground: string, x = face): Sign {
  return { text, at: [x, z], faces: "e", up: height - level(["e", x], z), w, h, out, ground };
}

export const shopNames = [
  sign("THE BOULDER STORE", 17.64, 13.66, 2.18, 0.36, 0.122, "#2b2b38"),
  sign("STUDY TATTOO", studioDoor, 14.078, 3.13, 0.51, 1.225, "#29262b"),
];
