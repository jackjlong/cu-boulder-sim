import {
  beside, block, blocks, box, facing, flat, glassDoors, hallSite, paired, panel, punched, railing, row, scanned, storefront, triple,
  type Mass, type Opening, type Part, type Pt, type Row, type Vec,
} from "../kit/index.ts";
import { parapet, slab } from "./parts/south.ts";

// ATLAS, 2006. Rose sandstone in long thin courses, a theatre block rising from the middle, an arcade on battered piers along
// 18th Street, and a corner tower of red stone slabs with a glass lantern.
// Outline: survey way/149825017. Roofs: laser scan, 2020. East and north fronts: photographs ATLS-atlas-east and
// ATLS-atlas-north, with the cameras solved to about 0.3 m. The west side
// follows the edge of the photograph 2065_e11 from kmwarch.com. The south side is a GUESS.

/** Dressed slabs of dusty red stone with pale joints, and the arch stones. Colours after the sunlit east photograph. */
const redSlab = blocks({ high: 1.32, long: 1.7, gap: 0.012, rough: 0.12, vary: 0.13, joint: [0.5, 0.4, 0.31], mix: [{ color: [0.36, 0.195, 0.145], share: 3 }, { color: [0.31, 0.165, 0.125], share: 1 }] });
const archStone = blocks({ high: 4, long: 4, gap: 0.001, rough: 0.6, vary: 0.05, joint: [0.4, 0.26, 0.18], mix: [{ color: [0.43, 0.275, 0.195], share: 1 }] });

/** The theatre: large sawn blocks, with two red slabs let in high on the east wall. */
const sawn = blocks({ high: 1.75, long: 3, gap: 0.022, rough: 0.12, vary: 0.05, joint: [0.24, 0.21, 0.17], mix: [{ color: [0.5, 0.43, 0.32], share: 1 }] });

const floor = 0; // Every height is a scene height. The ground is at -1.4, and at -2.4 along the street.
const [W, E, N, S] = [60.15, 96.1, 102.3, 135.7];
const base = -1.35;

const sash = { kind: "sash", frame: 0.06, lights: [1, 3], bar: 0.022 } as const;
const attic = paired({ w: 1.72, h: 1.62, stone: 0.24, surround: { wide: 0.15, head: 0.24, out: 0.03 }, sill: { high: 0.2 }, fill: sash });
const middleFloor = paired({ ...attic, h: 1.95, sill: { high: 0.16 }, surround: { wide: 0.15, head: 0.2, out: 0.03 } });
const ground: Opening = punched({ w: 1.62, h: 3.3, deep: 0.28, surround: { wide: 0.13, head: 0.68, out: 0.03 }, sill: { high: 0.2 }, fill: { kind: "sash", frame: 0.06, lights: [2, 2], upper: [2, 2], transom: 0.32 } });
const slit = (h: number): Opening => punched({ w: 0.3, h, deep: 0.2, surround: { wide: 0.12, head: 0.4, out: 0.03 }, sill: { high: 0.12 }, fill: { kind: "sash", frame: 0.04, lights: [1, 1] } });
const arch: Opening = {
  w: 3.7, h: 1.45, head: "segment", rise: 0.92, deep: 0.3, cols: [1, 1.15, 1.15, 1], stone: 0.09, stoneFinish: "metal",
  surround: { finish: archStone, wide: 0.42, out: 0.02, stones: 27 }, sill: { high: 0.2, out: 0.07 }, fill: { kind: "sash", frame: 0.06, lights: [1, 1], upper: [1, 2], transom: 0.72 },
};
const zs = (...list: number[]) => beside(...list.map((z) => [E, z] as const));
const xs = (...list: number[]) => beside(...list.map((x) => [x, N] as const));
const every = (from: number, step: number, count: number) => Array.from({ length: count }, (_, i) => from + i * step);

const bases = [{ to: -0.72, finish: redSlab, out: 0.08 }] as const;
const cap = { y: -0.74, high: 0.24, out: 0.15 } as const;
const stringCourse = { y: 8.98, high: 0.2, out: 0.03 } as const;
const tiles = { over: 0.4, overRake: 0.06, gutter: "metal", edge: "metal", thick: 0.16 } as const;

/** The middles of the four bays along 18th Street. */
const bays = [133.2, 128.65, 123.8, 119.1];
const piers = [135.3, 131, 126.2, 121.4, 116.9];
const lintel = [2.77, 3.6] as const;

const street: Row[] = [
  row(9.35, zs(132.9, 128.4, 123.75, 119.25, 114.4, 109.75), attic),
  row(4.98, zs(109.7), middleFloor), row(-0.55, zs(109.7), ground),
  // Behind the arcade: a sunk field of red slabs in the first bay, then shop windows. The windows are a GUESS.
  row(-0.48, zs(133.7), panel({ w: 2.7, h: 2.75, deep: 0.08, fill: { kind: "blind", finish: redSlab } })),
  row(-0.48, zs(bays[1], bays[2], bays[3]), storefront({ w: 2.6, h: 2.7, cols: 2, surround: { wide: 0.12, out: 0.03 } })),
];
/** The west side: photograph 2065_e11 of kmwarch.com shows its pairs, and single narrow windows on the ground floor. */
const plain = (at: Row["at"]): Row[] => [row(9.35, at, attic), row(4.98, at, middleFloor), row(0.1, at, { ...ground, w: 0.85, h: 2.45, surround: { wide: 0.13, head: 0.34, out: 0.03 }, fill: { ...sash, lights: [1, 3] } })];

const tower = { w: 89.8, e: 96.5, n: 101.8, s: 108.7 };
const towerWindow = triple({
  w: 2.75, h: 5.95, rows: 3, stone: 0.1, cross: 0.36, stoneFinish: "metal", deep: 0.22, surround: { wide: 0.13, head: 0.24, out: 0.03 }, sill: { high: 0.14 },
  fill: { kind: "sash", frame: 0.05, lights: [1, 3], bar: 0.022 },
});
const towerDoor = glassDoors({ w: 2.35, h: 2.72 - base, deep: 0.5, surround: { wide: 0.78, head: 0.85, out: 0.1 }, doors: { leaf: 2.7, upper: [3, 1] } });
const slabs = (name: string, w: number, e: number, n: number, s: number, foot: number, top: number): Mass =>
  ({ name: "tower " + name, outline: box(w, e, n, s), foot, walls: redSlab, roof: flat({ y: top - 0.3, parapet: 0.14, copingHigh: 0.16, copingOut: 0.05, wall: 0.3 }) });

/** Battered piers of the arcade: stone on a block of red slabs, with a round limestone course between. */
const arcade: Part = ({ sink, ground, low }) => {
  const x = 100.02;
  piers.forEach((z) => {
    const f = facing(x, 0, z, 90), foot = ground(x, z) - 0.5;
    const ring = (half: number, y: number): Vec[] => [f.at(-half, y, -half), f.at(half, y, -half), f.at(half, y, half), f.at(-half, y, half)];
    const between = (a: Vec[], b: Vec[], finish: "sandstoneThin" | typeof redSlab | "limestone") => {
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; sink.face(finish, [a[i], a[j], b[j], b[i]], [(a[i][0] + a[j][0]) / 2 - x, 0, (a[i][2] + a[j][2]) / 2 - z]); }
    };
    between(ring(0.7, foot), ring(0.67, -0.74), redSlab);
    if (sink.far) between(ring(0.67, -0.74), ring(0.56, lintel[0]), "sandstoneThin");
    else {
      const round: [number, number][] = [[0.67, -0.74], [0.75, -0.7], [0.775, -0.62], [0.75, -0.54], [0.65, -0.5]];
      for (let i = 1; i < round.length; i++) between(ring(...round[i - 1]), ring(...round[i]), "limestone");
      between(ring(0.65, -0.5), ring(0.56, lintel[0]), "sandstoneThin");
      for (const s of [-1, 1]) block(sink, "limestone", f, s < 0 ? [-0.8, -0.5] : [0.5, 0.8], [lintel[0] - 0.32, lintel[0]], [-0.45, 0.5], { back: true });
    }
    low([[x - 0.7, z - 0.7], [x + 0.7, z - 0.7], [x + 0.7, z + 0.7], [x - 0.7, z + 0.7]] as Pt[]);
  });
  // Limestone beams over the bays, and painted joists behind them.
  const f = facing(100.6, 0, 0, 90);
  for (let i = 0; i < bays.length; i++) {
    const [a, b] = [piers[i] - 0.56, piers[i + 1] + 0.56];
    block(sink, "limestone", f, [-a, -b], lintel, [0, 0.03]);
    if (!sink.far) for (let k = 1; k <= 3; k++) { const z = a + ((b - a) * k) / 4; block(sink, "wood", f, [-z - 0.09, -z + 0.09], [lintel[0] - 0.02, lintel[0] + 0.26], [-4.3, -0.6], { top: false }); }
  }
  for (const [z, way] of [[135.9, 180], [116.3, 0]] as const) block(sink, "limestone", facing(98, 0, z, way), [-1.45, 1.45], lintel, [0, 0.03]);
};

/** The glass lantern: four sloping sides in a pale metal frame, over a dark louvred box. */
const lantern: Part = ({ sink }) => {
  const [cx, cz] = [93.05, 105.05], y0 = 16.1, y1 = 21.35, h0 = 2.4, h1 = 1.88;
  const side = (way: number) => {
    const f = facing(cx, 0, cz, way), half = (y: number) => h0 + ((h1 - h0) * (y - y0)) / (y1 - y0);
    /** A point on the side: -1 to 1 across it, a height, and how far in front. */
    return { f, on: (t: number, y: number, out = 0): Vec => f.at(t * half(y), y, half(y) + out) };
  };
  for (const way of [0, 90, 180, 270]) {
    const { f, on } = side(way);
    sink.face("glass", [on(-1, y0), on(1, y0), on(1, y1), on(-1, y1)], f.out);
    block(sink, "black", f, [-2.45, 2.45], [15.9, 16.12], [2.1, 2.5]);
    if (sink.far) { sink.face("dark", [f.at(-2.3, 13.2, 2.3), f.at(2.3, 13.2, 2.3), f.at(2.3, 15.9, 2.3), f.at(-2.3, 15.9, 2.3)], f.out); continue; }
    sink.face("glass", [f.at(-2.25, 13.2, 2.25), f.at(2.25, 13.2, 2.25), f.at(2.25, 15.9, 2.25), f.at(-2.25, 15.9, 2.25)], f.out);
    for (const u of [-2.25, -1.1, 1.1, 2.25]) block(sink, "black", f, [u - 0.06, u + 0.06], [13.2, 15.9], [2.2, 2.32], { top: false, bottom: false });
    for (const y of [14.45, 14.85, 15.25, 15.65]) for (const [a, b] of [[-2.4, -1.1], [1.1, 2.4]]) block(sink, "black", f, [a, b], [y, y + 0.05], [2.25, 2.55], { back: true });
    sink.quiet = true;
    const o = 0.05;
    for (const t of [-0.985, -0.76, -0.26, 0.26, 0.76, 0.985]) {
      const w = 0.018;
      sink.face("steel", [on(t - w, y0, o), on(t + w, y0, o), on(t + w, y1, o), on(t - w, y1, o)], f.out);
      for (const s of [-1, 1]) sink.face("steel", [on(t + s * w, y0, o), on(t + s * w, y0, 0), on(t + s * w, y1, 0), on(t + s * w, y1, o)], [f.right[0] * s, 0, f.right[2] * s]);
    }
    for (const y of [y0 + 0.04, 17.85, 19.6, y1 - 0.04]) sink.face("steel", [on(-1, y - 0.04, o + 0.005), on(1, y - 0.04, o + 0.005), on(1, y + 0.04, o + 0.005), on(-1, y + 0.04, o + 0.005)], f.out);
    sink.quiet = false;
  }
  const f = facing(cx, 0, cz, 0);
  block(sink, "steel", f, [-2.02, 2.02], [y1, y1 + 0.3], [-2.02, 2.02], { back: true });
};

/** A tapered amber light under a black cap. */
const torch = (at: Pt, faces: number, y: number): Part => ({ sink }) => {
  if (sink.far) return;
  const f = facing(at[0], y, at[1], faces);
  sink.tone = [1.5, 0.72, 0.12];
  const p = (u: number, v: number, w: number) => f.at(u, v, w);
  sink.face("limestone", [p(-0.13, 0, 0.26), p(0.13, 0, 0.26), p(0.2, 0.75, 0.4), p(-0.2, 0.75, 0.4)], f.out);
  for (const s of [-1, 1]) sink.face("limestone", [p(s * 0.13, 0, 0.04), p(s * 0.13, 0, 0.26), p(s * 0.2, 0.75, 0.4), p(s * 0.2, 0.75, 0.04)], [f.right[0] * s, 0, f.right[2] * s]);
  sink.tone = [1, 1, 1];
  block(sink, "black", f, [-0.23, 0.23], [0.75, 1.05], [0, 0.44], { back: true });
  block(sink, "black", f, [-0.14, 0.14], [-0.04, 0.02], [0, 0.27], { back: true });
  for (const s of [-1, 1]) sink.face("black", [p(-s * 0.13 - 0.015, 0, 0.27), p(-s * 0.13 + 0.015, 0, 0.27), p(s * 0.2 + 0.015, 0.75, 0.41), p(s * 0.2 - 0.015, 0.75, 0.41)], f.out);
};

export const atlas = hallSite(
  {
    name: "ATLAS Center", floor, walls: "sandstoneThin",
    masses: [
      slabs("body", tower.w, tower.e, tower.n, tower.s, -8, 13.45),
      slabs("shoulder, north-west", tower.w, 93.2, tower.n, tower.s, 13.2, 14.5), slabs("shoulder, south-east", 92.6, tower.e, 105.2, tower.s, 13.2, 14.5),
      slabs("shoulder, north-east", 94.3, tower.e, tower.n, 104, 13.2, 14.45),
      slabs("pier, north-west", tower.w, 91.9, tower.n, 104.2, 14.2, 17.1), slabs("pier, south-east", 94.2, tower.e, 106.2, tower.s, 14.2, 17.1), slabs("pier, south-west", tower.w, 91.9, 106.6, tower.s, 14.2, 17.1),
      {
        name: "north and west wings", outline: [[W, N], [90, N], [90, 107.8], [66.2, 107.8], [66.2, S], [W, S]], bases, bands: [cap, stringCourse],
        roof: scanned([[75, 12.66, 103.94, 22, 0], [63.19, 13.14, 120.27, 22.3, 270]], tiles),
        faces: [
          { on: 0, rows: [row(9.35, xs(...every(88.45, -4.47, 7)), attic), row(4.98, xs(88.65), middleFloor), row(-0.55, xs(88.7), ground), row(5, xs(83.35), slit(2)), row(-0.45, xs(83.35), slit(3.4))] },
          { on: 5, rows: plain(beside(...every(106.4, 4.47, 7).map((z) => [W, z] as const))) },
        ],
      },
      {
        name: "east and south wings", outline: [[90.3, 108.6], [E, 108.6], [E, S], [82.7, S], [82.7, 129.2], [90.3, 129.2]], bases, bands: [cap, stringCourse],
        roof: scanned([[93.67, 12.67, 121.43, 22, 90], [88.52, 12.58, 132.66, 21.7, 180]], tiles),
        faces: [{ on: 1, rows: street }, { on: 2, rows: [row(9.35, beside([93.6, S], [89.4, S]), attic), row(4.98, beside([93.6, S], [89.4, S]), middleFloor)] }],
      },
      { name: "middle roof", outline: box(65.8, 90.6, 107.5, 129.5), foot: 9, roof: flat({ y: 12.75 }) },
      {
        // Scan: walls round the plant at the south end of the theatre, higher than its roof.
        name: "plant screen", outline: box(77.2, 82.9, 134.7, 141.2), walls: sawn, bases, roof: flat({ y: 18.3, parapet: 1.5, wall: 0.4 }),
        faces: [{ on: 1, rows: [row(13.9, beside([0, 137.5], [0, 136.1]), panel({ w: 0.62, h: 2.9, deep: 0.05, fill: { kind: "blind", finish: redSlab } }))] }],
      },
      {
        name: "theatre", outline: [[67.3, 113.9], [82.9, 113.9], [82.9, 134.7], [77.2, 134.7], [77.2, 141.2], [69.4, 141.2], [69.4, S], [67.3, S]], bases, walls: sawn,
        roof: scanned([[71.15, 17.92, 126.48, 22.4, 270], [78.74, 17.82, 124.81, 22.4, 90]], tiles),
      },
      {
        name: "north front", outline: box(W, 82.6, 97.75, N + 0.2), bases, bands: [cap], roof: scanned([[70.87, 8.04, 99.47, 17.8, 0]], tiles),
        faces: [{ on: 0, rows: [row(5.17, xs(...every(80.1, -4.47, 5)), arch), row(-0.5, xs(66.4, 62.1), ground)] }, { on: 3, rows: [row(4.98, beside([W, 100]), slit(2))] }],
      },
      {
        // The bay in front of it: red slabs with tall windows under a heavy limestone course and a sheet metal roof.
        name: "north bay", outline: box(69.2, 80.6, 95.7, 97.95), bases, walls: "sandstoneThin", bands: [cap, { y: 3.02, high: 0.56, out: 0.03 }, { y: 3.58, high: 0.36, out: 0.16 }],
        roof: scanned([[75, 4.2, 96.8, 13, 0]], { cover: "metal", over: 0.1, overRake: 0.02, edge: "metal", gutter: null, thick: 0.08 }),
        faces: [{
          on: 0, walls: redSlab,
          rows: [row(-0.45, beside(...every(79.2, -2.85, 4).map((x) => [x, 0] as const)), storefront({ w: 1.6, h: 3.4, cols: 2, stone: 0.06, deep: 0.25, fill: { kind: "sash", frame: 0.06, lights: [1, 1], upper: [1, 1], transom: 0.36 } }))],
        }],
      },
      {
        name: "arcade storey", outline: box(E - 0.2, 100.6, 116.3, 135.9), foot: lintel[0], soffit: "boarding", roof: scanned([[98.04, 8.09, 125.67, 18, 90]], tiles),
        faces: [{
          on: 1,
          rows: [
            row(5.17, zs(bays[0], bays[1], bays[2]), arch),
            row(5.17, zs(bays[3]), { ...arch, w: 3.2, cols: 1, fill: { kind: "room", deep: 2.6, walls: "sandstoneThin", ceiling: "boarding", floor: "concrete" } }),
          ],
        }],
      },
      // Scan: a low roof over the yard between ATLAS and the museum, open below.
      { name: "yard roof", outline: box(82.7, 86.9, S - 0.1, 142.9), foot: 2.2, walls: "limestone", soffit: "concrete", roof: scanned([[84.99, 3.54, 138.31, 24.8, 90]], { over: 0.05, overRake: 0, edge: "metal", gutter: null, thick: 0.12 }) },
    ].map((mass) => (mass.name === "tower body" ? {
      ...mass, bases: [{ to: -0.72, finish: redSlab, out: 0.06 }],
      faces: [{ on: 0, rows: [row(4.98, beside([93.15, 0]), towerWindow), row(base, beside([93.35, 0]), towerDoor)] }, { on: 1, rows: [row(4.98, beside([0, 105.15]), towerWindow), row(base, beside([0, 105]), towerDoor)] }],
    } : mass) as Mass),
    parts: [
      arcade, lantern,
      torch([90.75, tower.n], 0, 1.75), torch([95.95, tower.n], 0, 1.75), torch([tower.e, 102.4], 90, 1.75), torch([tower.e, 107.6], 90, 1.75),
      // The low wall along the street, between the piers and on past the tower.
      ...[[131, 126.2], [126.2, 121.4], [121.4, 116.9]].map(([a, b]) => parapet({ path: [[100.3, -0.85, a - 0.7], [100.3, -0.85, b + 0.7]], thick: 0.45, finish: "sandstoneThin" })),
      parapet({ path: [[100.3, -0.85, 116.2], [100.3, -0.85, 101.5]], thick: 0.45, finish: "sandstoneThin" }),
      ...[137.3, 142.6].map((z) => slab({ at: [86.4, z], faces: "e", wide: 0.45, y: [-3, 2.25], deep: 0.45, finish: "concrete", stops: true })),
      railing({ path: [[100.3, -0.85, 116], [100.3, -0.85, 101.7]], high: 0.35, gap: 2 }),
    ],
  },
  { footprints: ["ATLAS Center"] },
);
