import {
  beside, block, blocks, box, columns, curtain, even, facing, flat, from, gable, glassDoors, middle, plant, punched, row, scanned, steps, vent,
  type Base, type Edges, type Mass, type Opening, type Part, type Pt, type Row,
} from "../kit/index.ts";
import { openHall } from "./parts/housing.ts";

// Libby Hall, 1957. Two long residence blocks with a low middle between them. On the north the middle is a tall porch of square
// limestone columns under a tile roof, with a limestone screen behind it that hides the roof plant.
// Outline: survey way/28826998. Roofs: laser scan, 2020. Windows and porch: photographs LIBY-libby-north (camera solved) and
// LIBY-libby-cu from a roof to the north-east. The south side and both side courts are in neither. The scan gives their
// roofs. Their windows follow the north side. GUESS.

const floor = -3.5;
const up = (y: number) => y - floor;
/** Dark rose and brown split stone. Photograph: green 0.65 and blue 0.48 of red in the light. */
const stone = blocks({
  high: 0.09, long: 0.6, gap: 0.01, rough: 0.9, vary: 0.15, broken: true, joint: [0.13, 0.082, 0.06],
  mix: [
    { color: [0.36, 0.215, 0.155], share: 5 }, { color: [0.29, 0.155, 0.118], share: 3 }, { color: [0.46, 0.315, 0.21], share: 1.8 },
    { color: [0.22, 0.125, 0.098], share: 1.6 }, { color: [0.5, 0.39, 0.29], share: 0.7 },
  ],
});
const edges: Edges = { over: 0.42, overRake: 0.16, thick: 0.12, edge: "limestone", gutter: "metal" };
const room = punched({ w: 1.06, h: 1.52, deep: 0.16, surround: { wide: 0.15, out: 0.03 }, sash: { lights: [1, 4] } });
const cellar = punched({ w: 0.95, h: 0.6, deep: 0.16, surround: null, sill: null, sash: { lights: [2, 1] } });
const levels = [-2.6, 0.13, 3.0].map(up);
const bases: Base[] = [{ to: up(-3.35), finish: "limestone", out: 0.05 }];
const string = [{ y: up(2.7), high: 0.19, out: 0.05 }];
const pace = 3.55; // photo: 3.55 m between windows
const rows = (points: Pt[], low = true): Row[] => [{ at: beside(...points), sill: levels, put: room }, ...(low ? [{ at: beside(...points), sill: up(-4.55), put: cellar, far: false }] : [])];

/** The same without the cellar. The far version keeps the two upper storeys. */
const court = (points: Pt[]): Row[] => [{ at: beside(...points), sill: levels.slice(1), put: room }, { at: beside(...points), sill: levels[0], put: room, far: false }];

const stack = (x: number, z: number, size: readonly [number, number], peak: number, foot = 5): Mass => {
  const [w, d] = size, wide = w > d, eave = peak - 0.45, hole = vent({ w: 0.42, h: 0.75, sill: { high: 0.1 } });
  return from(eave - 1.15, {
    name: "chimney", outline: box(x - w / 2, x + w / 2, z - d / 2, z + d / 2), foot,
    roof: gable({ eave, pitch: 27, along: wide ? "e" : "n", over: 0.18, overRake: 0.12, thick: 0.1, gutter: null, edge: "limestone" }),
    faces: [{ on: wide ? ["n", "s"] : ["e", "w"], rows: [{ at: even(3, 0.25, 0.25), sill: 0, put: hole }] }, { on: wide ? ["e", "w"] : ["n", "s"], rows: [{ at: middle(), sill: 0, put: hole }] }],
  });
};

/** One residence block. x is measured outward from the middle of the hall, 382.9. */
function side(out: "e" | "w"): Mass[] {
  const s = out === "e" ? 1 : -1, x = (d: number) => 382.9 + s * d, inward = out === "e" ? "w" : "e";
  const rect = (a: number, b: number, n: number, so: number) => box(Math.min(x(a), x(b)), Math.max(x(a), x(b)), n, so);
  const [out90, in90] = out === "e" ? [90, 270] : [270, 90];
  const at = (ds: number[], z: number) => ds.map((d) => [x(d), z] as Pt);
  const down = (zs: number[], d: number) => zs.map((z) => [x(d), z] as Pt);
  const arms = Array.from({ length: 4 }, (_, i) => 24.7 + pace * i);
  const door: Opening = glassDoors({ w: 1.7, h: 2.5, deep: 0.35, surround: { wide: 0.35, head: 0.45 } });
  return [
    {
      // Scan: ridge 6.8 at 18 m from the middle. The gables face north and south.
      name: out + " block", outline: rect(13.51, 22.75, 179.85, 225.8), bases, bands: string,
      roof: scanned([[x(13.51), 4.93, 0, 22.1, in90], [x(22.75), 4.88, 0, 22.4, out90]], edges),
      faces: [
        { on: inward, rows: [...court(down([181.9, 185.48, 214.6, 218.15, 221.7], 13.51)), row(levels[2], beside(...down([189.05, 192.6, 196.15, 199.7, 203.25, 206.8, 210.4], 13.51)), room), row([levels[0], levels[1]], beside([x(13.51), 189.05]), room)] },
        { on: ["n", "s"], rows: rows(at([20.7], 0)) },
        { on: out, rows: [] },
      ],
    },
    {
      name: out + " north arm", outline: rect(20, 43.2, 180.4, 189.7), bases, bands: string,
      roof: scanned([[0, 4.93, 180.4, 22.1, 0], [0, 4.83, 189.7, 22.5, 180], [x(43.2), 4.86, 0, 20.8, out90]], edges),
      faces: [
        { on: "all", rows: [] },
        { on: "n", rows: [...rows(at(arms, 180.4)), row(levels[2], beside([x(41.4), 180.4]), room), row(levels[1], beside([x(41.4), 180.4]), room), row(up(out === "e" ? -3.87 : -4.95), beside([x(41.2), 180.4]), door)] },
        { on: out, rows: court(down([182.8, 187.2], 43.2)) },
      ],
    },
    {
      name: out + " south arm", outline: rect(20, 43.2, 216.4, 225.8), bases, bands: string,
      roof: scanned([[0, 4.88, 216.4, 22.5, 0], [0, 4.86, 225.8, 22, 180], [x(43.2), 4.86, 0, 21, out90]], edges),
      faces: [
        { on: "all", rows: [] },
        { on: "s", rows: [...rows(at(arms, 225.8)), row(levels[2], beside([x(41.4), 225.8]), room), row(up(out === "e" ? -5.29 : -4.0), beside([x(41.2), 225.8]), door)] },
        { on: out, rows: court(down([218.9, 223.3], 43.2)) },
      ],
    },
    // Scan: flat strips at 4.8 along the courts.
    ...([["north", 188, 193.75], ["south", 212.15, 218]] as const).map(([name, n, so]): Mass => ({
      name: `${out} ${name} strip`, outline: rect(20, 39.5, n, so), bases, bands: string, roof: flat({ y: 4.8, parapet: 0.12, coping: "limestone", wall: 0.25 }),
      faces: [{ on: "all", rows: [] }, { on: name === "north" ? "s" : "n", rows: court(at([29, 32.5, 36.1], 0)) }, { on: out, rows: [{ ...row(levels, middle(), room), far: false }] }],
    })),
    {
      name: out + " court strip", outline: rect(20, 26.85, 190, 216), bases, bands: string, roof: flat({ y: 4.88, parapet: 0.12, coping: "limestone", wall: 0.25 }),
      faces: [{ on: "all", rows: [] }, { on: out, rows: [...court(down([195.6, 199.2, 207, 210.4], 26.85)), row(up(out === "e" ? -5.2 : -4.84), beside([x(26.85), 203.2]), glassDoors({ w: 2, h: 2.5 })), row(levels[1], beside([x(26.85), 203.2]), room)] }],
    },
    {
      // Scan: a raised attic on the court side with two stacks, ridge 8.6.
      name: out + " attic", outline: rect(18.2, 26.85, 199.35, 206.6), foot: 4,
      roof: scanned([[x(24.7), 7.62, 0, 21.8, out90], [x(20.02), 7.5, 0, 22, in90]], { ...edges, over: 0.3 }),
      faces: [{ on: "all", rows: [] }, { on: out, rows: [row(up(5.2), beside([x(26.85), 201.2], [x(26.85), 203], [x(26.85), 204.8]), punched({ w: 0.9, h: 1.15, surround: { wide: 0.13 }, sash: { lights: [1, 3] } }))] }],
    },
    stack(x(21.7), 200.4, [3, 1.35], 10.55),
    stack(x(21.7), 205.8, [3, 1.35], 10.55),
    stack(x(18.6), 180.55, [2.9, 1.4], 8.95, 3),
    stack(x(18.6), 225.1, [2.9, 1.4], 8.95, 3),
  ];
}

/** Two sunk faces and a cap on the long beam over the columns. */
const beam: Part = ({ sink }) => {
  const f = facing(382.92, 0, 187.05, 0);
  block(sink, "limestone", f, [-13.5, 13.5], [2.62, 2.86], [0, 0.1]);
  if (sink.far) return;
  block(sink, "limestone", f, [-13.5, 13.5], [2.3, 2.36], [0, 0.03]);
  block(sink, "redAshlar", facing(382.95, 0, 187.05, 0), [-0.42, 0.42], [2.24, 2.56], [0, 0.05]);
};
const posts = [373.05, 376.33, 379.6, 382.88, 386.16, 389.44, 392.72];
const capitals: Part = ({ sink }) => {
  if (sink.far) return;
  for (const x of posts) block(sink, "limestone", facing(x, 0, 187.43, 0), [-0.45, 0.45], [1.92, 2.08], [-0.45, 0.45], { back: true });
};
const glassWall = curtain({ w: 2.9, h: 5.15, deep: 0.12, cols: 2, rows: [1, 1, 1, 1, 1.2], stone: 0.07, stoneFinish: "steel", surround: null });

export const libby = openHall(
  {
    name: "Libby Hall",
    floor,
    walls: stone,
    masses: [
      ...side("e"),
      ...side("w"),
      {
        // Scan: a pent roof from 3 up to 5.4.
        name: "porch roof", outline: box(369.4, 396.42, 187.05, 192.3), foot: 2.08, walls: "limestone", soffit: "concrete",
        roof: scanned([[383.2, 3.2, 187.43, 27.3, 0]], { ...edges, over: 0.35 }),
        faces: [{ on: "all", rows: [] }],
      },
      {
        name: "middle", outline: box(368, 398, 191.2, 213.15), roof: flat({ y: 3.2, parapet: 0.25, coping: "limestone" }), bases,
        faces: [
          { on: "all", rows: [] },
          {
            on: "n",
            rows: [
              row(up(-3.55), beside([388.25, 0], [391.75, 0]), glassWall),
              row([levels[0] - 0.3, levels[1]], beside([395, 0], [383.4, 0], [377, 0], [373.6, 0], [370.6, 0]), room),
              row(levels[1], beside([380.15, 0]), room),
              row(up(-4.1), beside([380.3, 0]), glassDoors({ w: 1.9, h: 2.45, surround: { wide: 0.3 } })),
            ],
          },
          { on: "s", rows: [row(levels[0] - 0.4, beside([371.6, 0], [374.9, 0], [391, 0], [394.2, 0]), punched({ w: 1.8, h: 2.1, surround: { wide: 0.18 }, sash: { lights: [3, 3] } }))] },
        ],
      },
      {
        // Photo: smooth limestone panels, one end a step lower. Scan: the top at 7.05 to 7.2.
        name: "plant screen", outline: box(376.6, 390.6, 192.2, 211.2), foot: 3, walls: "limestone", roof: flat({ y: 5.2, parapet: 1.95, coping: "steel", copingHigh: 0.08, copingOut: 0.03, wall: 0.25 }),
        faces: [{ on: "all", rows: [] }],
      },
      {
        name: "south room", outline: box(377.88, 388.12, 210, 222.9), roof: scanned([[383.25, 5.52, 213.4, 21.9, 0], [382.85, 4.69, 218.96, 22.6, 180]], edges), bases,
        faces: [{ on: "all", rows: [] }, { on: ["e", "w"], rows: [row(up(-3.9), even(3, 1, 1), punched({ w: 1.7, h: 3.4, surround: { wide: 0.2 }, sash: { lights: [2, 4] } }))] }, { on: "s", rows: [row(up(-4.6), middle(-3.2, 3.2), glassDoors({ w: 1.9, h: 2.5 })), row(up(-4.6), middle(), glassDoors({ w: 1.9, h: 2.5 }))] }],
      },
      ...([378.55, 387.45] as const).map((x) => stack(x, 215.4, [1.4, 3], 8.1, 3)),
      // Scan: a narrow tile roof from block to block, and a lower flat one in the middle. What holds them is a GUESS.
      { name: "south walk", outline: box(369.4, 396.42, 221.7, 224), foot: 2.25, walls: "limestone", soffit: "concrete", roof: scanned([[383, 2.98, 224, 22, 180]], { ...edges, over: 0.3 }), faces: [{ on: "all", rows: [] }] },
      { name: "south canopy", outline: box(377.5, 388, 222.5, 225.5), foot: -0.95, walls: "limestone", soffit: "concrete", roof: flat({ y: -0.6, parapet: 0.1, coping: "limestone" }), faces: [{ on: "all", rows: [] }] },
    ],
    parts: [
      beam,
      capitals,
      columns({ at: posts.map((x) => [x, 187.43] as Pt), square: true, radius: 0.36, foot: -4.5, top: 2.1 }),
      ...[369.8, 396.05].map((x) => columns({ at: [[x, 187.43]], square: true, radius: 0.36, foot: -4.5, top: 2.1, solid: false })),
      columns({ at: [371.4, 374.6, 391.2, 394.4].map((x) => [x, 223.6] as Pt), square: true, radius: 0.24, foot: -5.2, top: 2.3 }),
      columns({ at: [377.9, 381.3, 384.6, 387.6].map((x) => [x, 225.1] as Pt), square: true, radius: 0.2, foot: -5.2, top: -0.9 }),
      plant({ at: [383.6, 202], y: 5.2, size: [6, 1.5, 9], kind: "unit" }),
      ...([[424.1, 180.4, "n", -3.87], [341.7, 180.4, "n", -4.95], [424.1, 225.8, "s", -5.29], [341.7, 225.8, "s", -4.0]] as const).map(([x, z, faces, top]) => steps({ at: [x, z], faces, wide: 2.6, top, landing: 1.3, cheeks: null, rails: null })),
      steps({ at: [380.3, 191.2], faces: "n", wide: 2.4, top: -4.1, landing: 1.2, cheeks: null, rails: null }),
    ],
  },
  {
    footprints: ["Libby Hall"], clear: [[372, 394, 156, 188], [365, 388, 215, 255]],
    // The photographs show open ground here, and the last places are doorsteps. Trees of the survey stay.
    clearPlanted: [[360, 373, 161, 186], { x: 424.1, z: 178, r: 2.5 }],
  },
);
