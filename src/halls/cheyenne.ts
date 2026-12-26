import {
  beside, block, blocks, box, columns, curtain, even, facing, flat, from, gable, glassDoors, middle, plant, punched, row, scanned, serviceDoor, steps, vent, wall,
  type Band, type Base, type Edges, type FaceSpec, type Mass, type Part, type Pt, type Row,
} from "../kit/index.ts";
import { openHall } from "./parts/housing.ts";

// Cheyenne Arapaho Hall, 1954. The plan of Libby next door: two long blocks with arms, and a low middle behind a porch of square
// limestone columns. This one stands higher, has a top storey of orange brick over a limestone course, and concrete at its foot.
// Outline: survey way/28827210. Roofs: laser scan, 2020. Windows: photographs CHEY-cheyenne-east (camera solved, the storeys
// agree within 0.1 m) and CHEY-cheyenne-cu of the porch from the street (a weaker solution, about 1 m along the porch).
// The west court follows the east court. The south side and the long outer sides are in no photograph. GUESS.

const floor = 0.85; // photo: sills of the lowest storey
const up = (y: number) => y - floor;
/** Tan and rose split stone. Photograph in the sun: green 0.71 and blue 0.50 of red. */
const stone = blocks({
  high: 0.095, long: 0.55, gap: 0.01, rough: 1, vary: 0.17, broken: true, joint: [0.15, 0.1, 0.07],
  mix: [
    { color: [0.43, 0.288, 0.187], share: 5 }, { color: [0.36, 0.216, 0.141], share: 3 }, { color: [0.53, 0.384, 0.255], share: 2 },
    { color: [0.27, 0.158, 0.105], share: 1.5 }, { color: [0.58, 0.461, 0.346], share: 0.9 },
  ],
});
/** Orange brick with pale joints. Photograph in the sun: green 0.64 and blue 0.39 of red. */
const brick = blocks({
  high: 0.075, long: 0.3, gap: 0.011, rough: 0, vary: 0.1, joint: [0.5, 0.4, 0.29],
  mix: [{ color: [0.5, 0.296, 0.152], share: 5 }, { color: [0.45, 0.254, 0.127], share: 3 }, { color: [0.55, 0.348, 0.189], share: 2 }],
});
const edges: Edges = { over: 0.42, overRake: 0.16, thick: 0.13, edge: "limestone", gutter: "metal" };
const room = punched({ w: 1.06, h: 1.52, deep: 0.16, surround: { wide: 0.15, out: 0.03 }, sash: { lights: [1, 4] } });
const levels = [0.86, 3.55, 6.21, 8.9].map(up);
const stony: Base[] = [{ to: up(2.65), finish: "concrete", out: 0.05 }];
const bases: Base[] = [...stony, { to: up(8.72), finish: stone }, { to: up(20), finish: brick }];
const bands: Band[] = [{ y: up(8.64), high: 0.17, out: 0.04 }, { y: up(10.62), high: 0.26, out: 0.07 }];
const pace = 3.6;
/** Four storeys, or three where the ground stands higher. The far version keeps the upper ones. */
const rows = (points: Pt[], low = true, afar: 1 | 2 = 2): Row[] => [{ at: beside(...points), sill: levels.slice(4 - afar), put: room }, ...(afar === 1 ? [{ at: beside(...points), sill: levels[2], put: room, far: false }] : []), { at: beside(...points), sill: levels.slice(low ? 0 : 1, 2), put: room, far: false }];

const stack = (x: number, z: number, size: readonly [number, number], peak: number, foot = 10): Mass => {
  const [w, d] = size, wide = w > d, eave = peak - 0.42, hole = vent({ w: 0.42, h: 0.8, sill: null });
  return from(eave - 1.05, {
    name: "chimney", outline: box(x - w / 2, x + w / 2, z - d / 2, z + d / 2), foot,
    roof: gable({ eave, pitch: 27, along: wide ? "e" : "n", over: 0.18, overRake: 0.12, thick: 0.1, gutter: null, edge: "limestone" }),
    faces: [{ on: wide ? ["n", "s"] : ["e", "w"], rows: [{ at: even(3, 0.2, 0.2), sill: 0, put: hole }] }, { on: wide ? ["e", "w"] : ["n", "s"], rows: [{ at: middle(), sill: 0, put: hole, far: false }] }],
  });
};

type Block = {
  out: "e" | "w";
  /** x of the wall to the middle, of the ridge, of the court wall, of the strips' ends and of the arms' ends. */
  inner: number; ridge: number; yard: number; strip: number; end: number;
  /** z of the outer walls. */
  north: number; south: number;
  /** Rooms on the court wall and on the strips. */
  yardZ: number[]; stripX: number[];
  /** Stair tower: x of its hidden side, its ridge as [x, y], its two sides. The stacks. */
  attic: { back: number; ridge: readonly [number, number]; z: readonly [number, number] };
  stacks: Mass[];
  /** Foot of the court door. The storeys that stand free of the ground outside and in the court. */
  door: number; lowYard: boolean; lowEnd: boolean;
};
/** One residence block with its arms, flat strips and attic. */
function side(o: Block): Mass[] {
  const s = o.out === "e" ? 1 : -1, inward = o.out === "e" ? "w" : "e", [out90, in90] = o.out === "e" ? [90, 270] : [270, 90];
  const rect = (a: number, b: number, n: number, so: number) => box(Math.min(a, b), Math.max(a, b), n, so);
  const across = (xs: number[], z: number) => xs.map((x) => [x, z] as Pt), down = (zs: number[], x: number) => zs.map((z) => [x, z] as Pt);
  const arm = Array.from({ length: 4 }, (_, i) => o.yard + s * (0.4 + pace * i)); // GUESS
  const gableX = [o.ridge - s * 2.35, o.ridge + s * 2.35];
  const lip = 11.15; // scan: the flat strips lie at 10.96 behind a tile edge that rises to 11.2
  const strip = (n: number, so: number, yard: "n" | "s"): Mass => ({
    name: `${o.out} strip`, outline: rect(o.ridge + s * 4, o.strip, n, so), bases, bands,
    roof: scanned([[0, 10.92, yard === "s" ? so : n, 22, yard === "s" ? 180 : 0], [o.strip, 10.92, 0, 22, out90]], { ...edges, flatAt: lip }),
    faces: [{ on: "all", rows: [] }, { on: yard, rows: rows(across(o.stripX, 0), o.lowYard) }, { on: o.out, rows: rows(down([(n + so) / 2], o.strip), o.lowEnd) }],
  });
  const gableFace = (on: "n" | "s", z: number): FaceSpec => ({ on, bases: stony, bands: [], rows: rows(across(gableX, z), false) });
  return [
    {
      name: o.out + " block", outline: rect(o.inner, o.ridge + s * 4, o.north, o.south), bases, bands,
      // Scan: a ridge at 12.9, off the middle. The slope to the court stops at a flat strip.
      roof: scanned([[o.inner, 10.96, 0, 22.2, in90], [o.ridge + s * 4.6, 11.02, 0, 22.2, out90]], edges),
      faces: [
        { on: "all", rows: [] },
        { on: inward, rows: [...rows(down([367.6, 371.1], o.inner), false, 1), { ...row(up(9.72), beside(...down([376.2, 379.8, 383.4, 387, 390.6, 394.2], o.inner)), punched({ w: 1.06, h: 0.72, surround: { wide: 0.12, out: 0.03 }, sash: { lights: [1, 2] } })), far: false }, ...rows(down([402.5, 406, 409.4], o.inner), false, 1)] },
        { on: o.out, rows: [] },
        gableFace("n", o.north), gableFace("s", o.south),
      ],
    },
    {
      // Scan: 6.3 m wide with its ridge at 14.65. Photograph: plain stone from the concrete up, through the brick and the eaves.
      name: o.out + " stair tower", outline: rect(o.attic.back, o.yard, o.attic.z[0], o.attic.z[1]), bases: stony, bands: [],
      roof: scanned([[o.attic.ridge[0], o.attic.ridge[1], 0, 21.9, out90], [o.attic.ridge[0], o.attic.ridge[1], 0, 22, in90]], { ...edges, over: 0.3 }),
      faces: [
        { on: "all", rows: [] }, { on: ["n", "s"], rows: [{ ...row(up(11.75), beside([o.yard - s * 1.5, 0]), punched({ w: 0.75, h: 1.0, surround: { wide: 0.12 }, sash: { lights: [1, 3] } })), far: false }] },
        {
          on: o.out,
          rows: [
            // Photograph: one strip of glass in a limestone frame, from the door to the top storey.
            row(up(o.door), beside([o.yard, 388.6]), glassDoors({ w: 1.42, h: 3.0, deep: 0.3, surround: null, doors: { leaves: 1, leaf: 2.15 } })),
            row(up(o.door + 3.06), beside([o.yard, 388.6]), curtain({ w: 1.5, h: 9.13 - o.door - 3.06, deep: 0.22, cols: 1, rows: [1, 1, 1, 1, 1], stone: 0.05, stoneFinish: "steel", surround: null })),
          ],
        },
      ],
    },
    ...([[375, o.attic.z[0]], [o.attic.z[1], 403]] as const).map(([n, so]): Mass => ({
      name: o.out + " flat", outline: rect(o.ridge + s * 4, o.yard, n, so), bases, bands,
      roof: scanned([[o.yard, 10.92, 0, 22, out90]], { ...edges, flatAt: lip }),
      faces: [{ on: "all", rows: [] }, { on: o.out, rows: rows(down(o.yardZ.filter((z) => z > n && z < so), o.yard), o.lowYard) }],
    })),
    {
      name: o.out + " north arm", outline: rect(o.ridge, o.end, 366.15, 375.5), bases, bands,
      roof: scanned([[0, 11.9, 368.62, 22, 0], [0, 12.01, 373.14, 22.1, 180], [o.end - s * 1.1, 11.47, 0, 21, out90]], edges),
      faces: [{ on: "all", rows: [] }, { on: "n", rows: [...rows(across(arm, 366.15), false), row(up(2.0), beside([o.end - s * 2.4, 0]), serviceDoor({ w: 1.1, h: 2.15, surround: { wide: 0.16 } })), row(levels.slice(2), beside([o.end - s * 2.4, 0]), room)] }, { on: o.out, rows: rows(down([368.6, 372.9], o.end), o.lowEnd) }],
    },
    {
      name: o.out + " south arm", outline: rect(o.ridge, o.end, 402.4, 411.7), bases, bands,
      roof: scanned([[0, 12.05, 405, 22.3, 0], [0, 11.8, 409.72, 22, 180], [o.end - s * 1.1, 11.47, 0, 20.5, out90]], edges),
      faces: [{ on: "all", rows: [] }, { on: "s", rows: [...rows(across(arm, 411.7), false), row(up(s > 0 ? 1.42 : 2.14), beside([o.end - s * 2.4, 0]), serviceDoor({ w: 1.1, h: 2.15, surround: { wide: 0.16 } })), row(levels.slice(2), beside([o.end - s * 2.4, 0]), room)] }, { on: o.out, rows: rows(down([404.9, 409.2], o.end), o.lowEnd) }],
    },
    strip(375, 379.76, "s"),
    strip(398.27, 403, "n"),
    ...o.stacks,
  ];
}

const posts = Array.from({ length: 9 }, (_, i) => 245.36 + 3.223 * i); // photo: 3.4 m apart, set to the survey's ends
/** The limestone frame of the stair windows, capitals and the name boards. */
const trim: Part = ({ sink }) => {
  for (const [x, bearing, foot] of [[285.38, 90, 0.78], [231.62, 270, 2.2]] as const) {
    const f = facing(x, 0, 388.6, bearing);
    for (const d of [-0.85, 0.85]) block(sink, "limestone", f, [d - 0.09, d + 0.09], [foot, 9.2], [0, 0.16]);
    block(sink, "limestone", f, [-0.94, 0.94], [9.2, 9.64], [0, 0.16]);
    if (!sink.far) block(sink, "redAshlar", f, [bearing === 90 ? -2.35 : 1.05, bearing === 90 ? -1.05 : 2.35], [5.3, 5.65], [0, 0.04]);
  }
  if (sink.far) return;
  for (const x of posts) block(sink, "limestone", facing(x, 0, 373.55, 0), [-0.46, 0.46], [8.02, 8.22], [-0.42, 0.45], { back: true });
  block(sink, "redAshlar", facing(261.5, 0, 373.0, 0), [-0.65, 0.65], [8.36, 8.72], [0, 0.04]);
};

const pane = curtain({ w: 2.75, h: 5.3, deep: 0.12, cols: 2, rows: [1, 1, 1, 1], stone: 0.07, stoneFinish: "steel", surround: null });
export const cheyenne = openHall(
  {
    name: "Cheyenne Arapaho Hall",
    floor,
    walls: stone,
    masses: [
      ...side({
        out: "e", inner: 271.55, ridge: 276.3, yard: 285.38, strip: 297.83, end: 301.68, north: 366.15, south: 411.7,
        yardZ: [396.65, 393.05, 384.3, 380.75], stripX: [286.85, 289.83, 293.2], attic: { back: 277, ridge: [281.05, 14.65], z: [386, 392.3] },
        stacks: [stack(280.4, 386.8, [2.9, 1.5], 16.55), stack(280.4, 391.7, [2.9, 1.5], 16.55), stack(276.7, 366.95, [2.8, 1.35], 14.7), stack(276.7, 410.75, [2.8, 1.35], 14.65), stack(298.3, 371, [1.4, 3], 14.55), stack(298.3, 407.3, [1.4, 3], 14.6)],
        door: 0.8, lowYard: true, lowEnd: true,
      }),
      ...side({
        out: "w", inner: 244.93, ridge: 240.15, yard: 231.62, strip: 218.9, end: 214.95, north: 366.15, south: 411.7,
        yardZ: [396.65, 393.05, 384.3, 380.75], stripX: [230.15, 227.1, 223.8], attic: { back: 239.9, ridge: [236.1, 14.67], z: [386, 392.3] },
        stacks: [stack(236.75, 386.9, [2.9, 1.5], 16.55), stack(236.75, 391.6, [2.9, 1.5], 16.5), stack(240, 366.95, [2.8, 1.35], 14.7), stack(240.2, 410.75, [2.8, 1.35], 14.65), stack(219.4, 371.1, [1.4, 3], 14.5), stack(219.4, 407.3, [1.4, 3], 14.5)],
        door: 2.2, lowYard: false, lowEnd: false,
      }),
      {
        // Scan: tile from 9.1 to 9.45 along the front. Photograph: a limestone rim stands behind it.
        name: "porch roof", outline: box(244.8, 271.7, 373.15, 374.5), foot: 8.22, walls: "limestone", soffit: "concrete",
        roof: scanned([[0, 9.13, 373.15, 21, 0]], { ...edges, over: 0.32, gutter: null }), faces: [{ on: "all", rows: [] }],
      },
      {
        name: "porch deck", outline: box(244.8, 271.7, 374.2, 378.5), foot: 8.22, walls: "limestone", soffit: "concrete", roof: flat({ y: 9.43, parapet: 0.18, coping: "metal", copingHigh: 0.06, copingOut: 0.04 }),
        faces: [{ on: "all", rows: [] }],
      },
      {
        name: "middle", outline: box(244.8, 271.7, 377.2, 399.25), roof: flat({ y: 9.43, parapet: 0.12, coping: "limestone" }), bases: stony,
        faces: [
          { on: "all", rows: [] },
          {
            on: "n",
            rows: [
              row(up(2.2), beside([251.5, 0], [255, 0]), pane),
              { ...row([up(3.1), up(5.95)], beside([246.6, 0], [262.1, 0], [265.5, 0], [269.2, 0]), room), far: false },
              row(up(5.95), beside([258.4, 0]), room),
              row(up(2.05), beside([258.4, 0]), glassDoors({ w: 1.9, h: 2.5, surround: { wide: 0.3 } })),
            ],
          },
          { on: "s", rows: [row([up(2.9), up(6.0)], beside([247.2, 0], [250.6, 0], [266, 0], [269.4, 0]), room)] }, // GUESS
        ],
      },
      {
        // Scan: a tile roof from 9.1 up to 12.35, with two stacks. Its windows are a GUESS.
        name: "south room", outline: box(253.2, 263.45, 397.3, 408.95), roof: scanned([[0, 11.5, 399.19, 22.3, 0], [0, 10.56, 405.58, 22.5, 180]], edges), bases: stony,
        faces: [
          { on: "all", rows: [] },
          { on: ["e", "w"], rows: [row(up(6.0), beside([0, 402], [0, 405.5]), room), { ...row(up(2.9), beside([0, 402], [0, 405.5]), room), far: false }] },
          { on: "s", rows: [row(up(6.0), middle(-3.3, 0, 3.3), room), row(up(1.75), middle(-3.3, 0, 3.3), glassDoors({ w: 1.9, h: 2.5, surround: { wide: 0.2 } }))] },
        ],
      },
      stack(254.55, 401.9, [1.4, 3], 14.35, 8),
      stack(262.15, 401.9, [1.4, 3], 14.35, 8),
      // Scan: a flat canopy at 5.5 along the south room. What holds it is a GUESS.
      { name: "south canopy", outline: box(253.2, 263.7, 408.8, 411.3), foot: 5.1, walls: "limestone", soffit: "concrete", roof: flat({ y: 5.42, parapet: 0.1, coping: "limestone" }), faces: [{ on: "all", rows: [] }] },
    ],
    parts: [
      trim,
      columns({ at: posts.map((x) => [x, 373.55] as Pt), square: true, radius: 0.36, foot: 1.6, top: 8.22 }),
      columns({ at: [253.7, 256.9, 260, 263.2].map((x) => [x, 410.9] as Pt), square: true, radius: 0.2, foot: 1, top: 5.15 }),
      ...([[247.6, 376.6], [250.4, 385.3], [250.2, 392.6], [268.4, 385.4], [268.5, 391.6]] as const).map(([x, z]) => plant({ at: [x, z], y: 9.43, size: [2, 1.2, 1.7], kind: "unit" })), // scan
      // Photograph: concrete walls close the east court but for the walk to the door.
      wall({ from: [300.4, 380.6], to: [300.4, 387.2], thick: 0.3, top: 1.75, finish: "concrete", cap: null }),
      wall({ from: [300.4, 391.2], to: [300.4, 397.6], thick: 0.3, top: 1.75, finish: "concrete", cap: null }),
      steps({ at: [285.38, 388.6], faces: "e", wide: 1.9, top: 0.8, landing: 1.2, cheeks: null, rails: null }),
      steps({ at: [231.62, 388.6], faces: "w", wide: 1.9, top: 2.2, landing: 1.2, cheeks: null, rails: null }),
      steps({ at: [258.4, 377.2], faces: "n", wide: 3, top: 2.05, landing: 1.4, cheeks: null, rails: null }),
      ...([[299.28, 366.15, "n", 2.0], [217.35, 366.15, "n", 2.0], [299.28, 411.7, "s", 1.42], [217.35, 411.7, "s", 2.14]] as const).map(([x, z, faces, top]) => steps({ at: [x, z], faces, wide: 1.6, top, landing: 1.1, cheeks: null, rails: null })),
      steps({ at: [258.33, 408.95], faces: "s", wide: 9.4, top: 1.75, landing: 2.2, cheeks: null, rails: null }),
    ],
  },
  { footprints: ["Cheyenne Arapaho Hall"], clear: [[247, 270, 340, 374]], clearPlanted: [{ x: 217.3, z: 363.6, r: 2.5 }, { x: 217.3, z: 414.2, r: 2.5 }, { x: 299.3, z: 363.6, r: 2.5 }] },
);
