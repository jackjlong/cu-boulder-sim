import { beside, block, box, facing, flat, gable, glassDoors, middle, paintedRail, plant, railing, row, serviceDoor, steps, storefront, turnedShaft, type Finish, type Mass, type Part, type Pt } from "../kit/index.ts";
import { boxOf, brick, brown, level, plain, stucco, windows } from "./kit.ts";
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
  sign("THE LAB BAR & BITES", 31.16, 14.73, 3.64, 0.48, 0.149, "#342f32", -471.32),
  sign("STUDY TATTOO", studioDoor, 14.078, 3.13, 0.51, 1.225, "#29262b"),
];

// The projecting north wing and the three sides of the small bay define
// the courtyard. The stair in the south slot goes to the flats behind it.
const bay: Pt[] = [[-475.6, 33.55], [-475.06, 33.93], [-475.06, 34.81], [-475.6, 35.19]];
export const kinsleyFront: Pt[] = [
  [-471.32, 28.67], [-471.32, 33.45], [-475.6, 33.45], ...bay,
  [-475.6, 37.56], [-470.61, 37.56], [-470.61, 37.78], [-478, 37.78], [-478, 39.2], [face, 39.2],
];
const trim = paintedRail(0xb2ae94);
const labFloor = step([-475.6, 35.96]) + 0.04;
const casement = (w: number, cols: number) => storefront({
  w, cols, h: 1.82, deep: 0.081, stoneFinish: trim, stone: 0.048,
  sill: { high: 0.073, finish: trim, horn: 0, out: 0.045 },
  fill: { kind: "sash", finish: trim, frame: 0.04, lights: [1, 3] },
});
export const kinsleyMasses: Mass[] = [
  { name: "Kinsley gable", outline: box(-476.45, -471.32, 28.87, 33.45), walls: brown,
    roof: gable({ along: "e", eave: 14.84, ridge: 17.8, over: 0.19, overRake: 0.23, cover: "slate", edge: trim, soffit: "boarding", gutter: null, caps: null }),
    faces: [{ on: "e", rows: [row(11.96, middle(), storefront({ w: 4.04, h: 2.73, cols: 3, deep: 0.078, stoneFinish: trim, stone: 0.07,
      sill: { high: 0.09, finish: trim }, fill: { kind: "sash", finish: trim, frame: 0.048, lights: [1, 2], bar: 0.076 } }))] }] },
  { name: "Kinsley entrance", outline: box(-476.45, -475.6, 33.43, 37.78), walls: brown, roof: flat({ y: 14.64 }),
    faces: [{ on: "e", rows: [
      row(labFloor, beside([-475.6, 35.96]), glassDoors({ w: 1.13, h: 2.46, head: "segment", rise: 0.22, deep: 0.15,
        surround: { wide: 0.106, out: 0.07, finish: trim }, doors: { leaves: 1, leaf: 2.07, finish: "wood" } })),
      row(12.34, beside([-475.6, 37.11]), casement(0.74, 2)),
    ] }] },
  { name: "Kinsley bay", outline: bay, walls: brown, roof: flat({ y: 14.28, cover: "metal" }),
    faces: [0, 1, 2].map(on => ({ on, rows: [row(12.34, middle(), casement(on === 1 ? 0.8 : 0.57, on === 1 ? 2 : 1))] })) },
  boxOf("Flats behind 1155", [[-507.56, 28.67], [-476.4, 28.67], [-476.4, 37.78], [-478, 37.78], [-478, 39.2], [-489.62, 39.2], [-489.62, 42.02], [-507.56, 42.02]], 22.92, stucco, [
    { on: 1, rows: [16.98, 20.12].map(h => windows(["e", -476.4], h, [30.14, 32.66, 35.78], 1.47, 1.64, "metal")) },
    { on: 3, rows: [row(15.82, middle(), serviceDoor({ w: 1.02 }))] },
    { on: 0, rows: [17.03, 20.12].map(h => windows(["n", 28.67], h, [-493.1, -487.75, -482.97, -479.34], 1.25, 1.5, "metal")) },
    { on: "w", rows: [...[16.9, 20.1].map(h => windows(["w", -507.56], h, [31.2, 35.4, 39.4], 1.3, 1.3)),
      row(level(["w", -507.56], 33.3), beside([-507.56, 33.3]), serviceDoor())] },
  ]),
];

// Alternate pairs of stretchers in the brick court. Keep the joints on
// the same grade as the sidewalk even where it turns back to the door.
const paving = [plain([0.24, 0.084, 0.051]), plain([0.32, 0.116, 0.068]), plain([0.27, 0.101, 0.058])];
const courtyard: Part = ({ sink, ground, step }) => {
  const height = (x: number, z: number) => ground(x, z) + 0.048;
  step(box(-475.61, -469.13, 28.67, 37.55), height);
  const point = (x: number, z: number, dy: number) => [x, height(x, z) + dy, z] as const;
  for (let i = 0; i < 27; i++) for (let j = i < 17 ? 19 : 0; j < 37; j++) {
    const x = -475.61 + i * 0.24, z = 28.67 + j * 0.24;
    sink.face(sink.far ? paving[0] : "concrete", [point(x, z, -0.01), point(x, z + 0.24, -0.01), point(x + 0.24, z + 0.24, -0.01), point(x + 0.24, z, -0.01)]);
    if (sink.far) continue;
    for (const k of [0, 1]) {
      const p = (a: number, b: number) => (i + j) % 2 ? point(x + a, z + b + k * 0.12, 0) : point(x + b + k * 0.12, z + a, 0);
      sink.face(paving[(i * j + j + k) % 3], [p(0.003, 0.003), p(0.003, 0.117), p(0.237, 0.117), p(0.237, 0.003)], [0, 1, 0]);
    }
  }
};

export const kinsleyParts: Part[] = [
  courtyard,
  skirt(-476.4, 33.32, 37.78, 14.66, 16.55, 2.33, 9, "slate"),
  steps({ at: [-478, 38.49], top: 15.82, bottom: 11.63, wide: 1.36, tread: 0.26, landing: 1.1, riser: 0.164, faces: "e", cheeks: null }),
  ({ sink }) => {
    const wall = facing(-470.61, 0, 37.67, 90);
    block(sink, brown, wall, [-0.11, 0.11], [11.1, 13.07], [-5.02, 0], { back: true });
    block(sink, "buff", wall, [-0.13, 0.13], [13.07, 13.15], [-5.03, 0.03], { back: true });
    const f = facing(-471.32, 0, 31.16, 90);
    sink.face("glass", [f.at(-2.02, 14.67, 0.014), f.at(2.02, 14.67, 0.014), f.at(0, 17.39, 0.014)], f.out);
    for (const u of [-0.685, 0.685]) block(sink, trim, f, [u - 0.057, u + 0.057], [14.66, 16.49], [0, 0.087]);
    block(sink, trim, f, [-2.06, 2.06], [14.61, 14.82], [0, 0.109]);
    block(sink, bronze, f, [-1.85, 1.85], [14.46, 15], [0.08, 0.14], { back: true });
    for (const u of [-1, 1])
      sink.face(trim, [f.at(0, 17.36, 0.09), f.at(2.02 * u, 14.64, 0.09), f.at(2.16 * u, 14.64, 0.09), f.at(0, 17.55, 0.09)], f.out);
    for (const z of [28.98, 31.41, 34.12, 37.21])
      block(sink, "boarding", facing(-476.4, 0, z, 90), [-0.25, 0.25], [16.54, 22.43], [-0.015, 0.14]);
    if (sink.far) return;
    const door = facing(-475.6, labFloor, 35.96, 90);
    block(sink, trim, door, [-0.73, 0.73], [2.61, 2.68], [0, 0.18]);
    for (let i = -6; i <= 6; i++) block(sink, trim, door, [i * 0.11 - 0.031, i * 0.11 + 0.031], [2.52, 2.61], [0, 0.14]);
    const wheel = facing(-472.82, 13.26, 33.45, 180);
    const p = (i: number, r: number, d: number) => wheel.at(Math.cos(i * Math.PI / 16) * r, Math.sin(i * Math.PI / 16) * r, d);
    for (let i = 0; i < 32; i++) {
      sink.face("glass", [wheel.at(0, 0, 0.021), p(i, 0.69, 0.021), p(i + 1, 0.69, 0.021)], wheel.out);
      sink.face(trim, [p(i, 0.68, 0.11), p(i, 0.78, 0.11), p(i + 1, 0.78, 0.11), p(i + 1, 0.68, 0.11)], wheel.out);
      for (const r of [0.68, 0.78]) sink.face(trim, [p(i, r, 0), p(i, r, 0.11), p(i + 1, r, 0.11), p(i + 1, r, 0)]);
      if (i % 4 === 0) sink.face(trim, [p(i - 2, 0.08, 0.077), p(i - 0.18, 0.68, 0.077), p(i + 0.18, 0.68, 0.077), p(i + 2, 0.08, 0.077)], wheel.out);
    }
  },
  railing({ path: [[-495.4, 22.32, 30.2], [-491.8, 22.32, 30.2], [-491.8, 22.32, 34.7], [-495.4, 22.32, 34.7], [-495.4, 22.32, 30.2]], high: 1.42, finish: "metal", stops: false }),
  plant({ at: [-488.1, 35.95], y: 22.32, size: [3, 1.38, 2.7] }),
  plant({ at: [-483.4, 34.12], y: 22.32, size: [2.4, 1.48, 9.47] }),
];
