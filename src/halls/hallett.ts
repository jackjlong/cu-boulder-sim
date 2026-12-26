import {
  beside, block, blocks, box, even, facing, from, gable, glassDoors, middle, punched, row, scanned, serviceDoor, steps, vent,
  type Band, type Base, type Edges, type FaceSpec, type Mass, type Opening, type Part, type Pt, type Row,
} from "../kit/index.ts";
import { rose, openHall } from "./parts/housing.ts";

// Hallett Hall, 1954. A U open to the north: a high middle with a long tiled pent roof over its wide ground floor windows,
// two lower wings with raised attics at the south corners, and a gabled bay with two dovecote stacks on the south side.
// Outline: survey way/28827063. Roofs: laser scan, 2020. Windows: photographs "Hallett Hall" from the court (camera solved to
// within 9 px) and "Hallett Hall, East side" (a weaker solution; its storeys were set to those of the court photograph).
// The south and west sides are in no photograph. They follow the court and the east side. GUESS.

const floor = -3.36; // photo: foot of the front door
const up = (y: number) => y - floor;

/** Rosy brown split stone in thin courses. Photograph, in shade: green 0.75 of red. */
const stone = blocks({
  high: 0.075, long: 0.5, gap: 0.01, rough: 1, vary: 0.16, broken: true, joint: [0.13, 0.08, 0.06],
  mix: [
    { color: [0.40, 0.26, 0.19], share: 5 }, { color: [0.35, 0.21, 0.155], share: 3 }, { color: [0.48, 0.34, 0.235], share: 2 },
    { color: [0.26, 0.15, 0.11], share: 1.5 }, { color: [0.55, 0.43, 0.33], share: 0.9 },
  ],
});
const edges: Edges = { over: 0.4, overRake: 0.12, thick: 0.1, edge: "limestone", gutter: "limestone" };
const frame = { wide: 0.13, out: 0.025 };
const room = punched({ w: 0.92, h: 1.48, deep: 0.16, surround: frame, sash: { lights: [1, 4] } });
const small = punched({ w: 0.92, h: 1.0, deep: 0.16, surround: frame, sash: { lights: [1, 3] } });
const attic = punched({ w: 0.9, h: 1.12, deep: 0.12, surround: { wide: 0.1, out: 0.02 }, sash: { lights: [1, 3] } });
const cellar = (h = 0.82): Opening => punched({ w: 0.9, h, deep: 0.18, surround: null, sill: null, sash: { lights: [1, 2] } });
/** Ground floor of the middle: a wide light between narrow ones, in a limestone frame that runs down to the base. */
const wide = punched({ w: 2.3, h: 2.0, deep: 0.2, surround: { wide: 0.12, head: 0.12, out: 0.05 }, sill: { high: 0.44, out: 0.05 }, sash: { lights: [4, 3], hung: false, finish: "black" } });
const along = (points: number[], at: number, way: "x" | "z") => beside(...points.map((p) => (way === "x" ? [p, at] : [at, p]) as Pt));

// ---- The wings ----

/** Storeys of the wings. Photographs: a limestone course runs under the middle row. */
const wingSills = [2.18, -0.38, -2.93].map(up);
const course: Band[] = [{ y: up(-0.6), high: 0.18, out: 0.04 }];
const yardZ = Array.from({ length: 8 }, (_, i) => 396.6 - 3.22 * i); // photo: 396.6, 393.2, 389.9, 383.8
const streetZ = Array.from({ length: 13 }, (_, i) => 412.8 - 3.38 * i); // photo: 13 windows, 3.4 m apart
const rooms = (zs: number[], x: number): Row[] => [
  { at: along(zs, x, "z"), sill: wingSills, put: room },
  { at: along(zs, x, "z"), sill: up(-4.95), put: cellar(), far: false },
];
/** The lower ends of the wings. In no photograph. GUESS. */
const tip = (on: number, x: number, z: number): FaceSpec => ({ on, rows: [{ at: along([x - 1.7, x + 1.7], z, "x"), sill: wingSills.slice(1), put: room }, row(up(1.75), along([x - 1.7, x + 1.7], z, "x"), small)] });
/** A stack with three holes on its wide sides and one on the others. `size` is east to west, then north to south. */
const stack = (x: number, z: number, size: readonly [number, number], top: number): Mass => {
  const [w, d] = size, eave = top - 0.45, east = w > d, hole = vent({ w: 0.42, h: 0.8, sill: null });
  return from(eave - 1.05, {
    name: "chimney", outline: box(x - w / 2, x + w / 2, z - d / 2, z + d / 2), foot: 4,
    roof: gable({ eave, pitch: 24, along: east ? "e" : "n", over: 0.2, overRake: 0.14, thick: 0.1, gutter: null, edge: "limestone" }),
    faces: [{ on: east ? ["n", "s"] : ["e", "w"], rows: [{ at: even(3, 0.25, 0.25), sill: 0, put: hole }] }, { on: east ? ["e", "w"] : ["n", "s"], rows: [{ at: middle(), sill: 0, put: hole }] }],
  });
};
const atticEdges: Edges = { ...edges, over: 0.28 };
const light = (points: number[], at: number, way: "x" | "z") => row(up(6.42), along(points, at, way), attic);

// ---- The middle ----

const [yard, street] = [401.17, 416.38];
const bays = [515.1, 511.87, 508.8, 505.68, 502.1, 498.4, 495.03, 491.72, 488.3]; // photo: every window but the first
const lights = [515.1, 511.87, 508.8, 495.1, 491.84, 488.34];
const base: Base[] = [{ to: up(-3.12), finish: stone }, { to: up(-0.4), finish: rose }];
/** Three stretches of the middle share their walls and the north slope. The one in the centre rises to the gabled bay. */
const middlePart = (x0: number, x1: number, south: readonly [y: number, z: number, slope: number], bay = false): Mass => {
  const mine = (xs: number[]) => xs.filter((x) => x > x0 && x < x1);
  const row2 = (z: number, sills: number[], ground: number): Row[] => [
    { at: along(mine(bays), z, "x"), sill: sills, put: room },
    { at: along(mine(lights), z, "x"), sill: ground, put: wide },
    { at: along(mine([...lights.flatMap((x) => [x - 0.72, x + 0.72])]), z, "x"), sill: up(-4.55), put: cellar(0.88), far: false },
  ];
  return {
    name: bay ? "gabled bay" : "middle", outline: box(x0, x1, yard, street),
    roof: scanned([[0, 6.92, 406, 22.6, 0], [0, south[0], south[1], south[2], 180]], { ...edges, overRake: bay ? 0 : 0.12 }),
    faces: [
      { on: "all", rows: [] },
      {
        on: "n", bases: base,
        rows: [
          ...row2(yard, [up(3.17), up(0.62)], up(-2.67)),
          ...(bay ? [
            row(up(-1.83), along([505.68, 498.4], yard, "x"), punched({ w: 0.92, h: 1.16, deep: 0.16, surround: frame, sash: { lights: [1, 3] } })),
            row(0, along([502.08], yard, "x"), glassDoors({ w: 1.42, h: 2.17, deep: 0.3, surround: { wide: 0.27, out: 0.07 }, doors: { leaves: 2, leaf: 2.13 } })),
          ] : []),
        ],
      },
      {
        // GUESS, after the court side. The scan shows the same pent roof and a door on a terrace.
        on: "s", bases: base,
        rows: [
          ...row2(street, [up(2.5), up(0.02)], up(-3.0)),
          ...(bay ? [{ ...row(up(5.15), along([499.6, 502.42, 505.2], street, "x"), small) }, row(up(-3.55), along([502.42], street, "x"), glassDoors({ w: 1.9, h: 2.3, deep: 0.3, surround: { wide: 0.27, out: 0.07 }, doors: { leaves: 2, leaf: 2.13 } }))] : []),
        ],
      },
    ],
  };
};
/** The tiled pent roof along both sides of the middle. `z` is the scan's height reference. */
const pent = (z0: number, z1: number, y: number, z: number, falls: 0 | 180): Mass => ({
  name: "pent roof", outline: box(486.45, 518.1, z0, z1), foot: y - 0.72, soffit: "limestone", walls: "limestone",
  roof: scanned([[0, y, z, 22.5, falls]], { over: 0.3, overRake: 0.08, thick: 0.08, edge: "limestone", gutter: null }),
});
/** Rose stone strips from the pent roof to the eave, small blocks under the pent's edge, and the name board. */
const trim: Part = ({ sink }) => {
  const f = facing(0, 0, yard, 0);
  for (const x of [507.25, 496.56]) block(sink, rose, f, [-x - 0.33, -x + 0.33], [-0.2, 4.62], [0, 0.06]);
  if (sink.far) return;
  for (const [z, bearing, y] of [[399.3, 0, -1.06], [417.2, 180, -1.21]] as const) {
    const g = facing(0, 0, z, bearing);
    for (let x = 486.6; x < 518; x += 0.32) { const u = bearing ? x : -x; block(sink, "limestone", g, [u - 0.08, u + 0.08], [y, y + 0.12], [0, 0.07], { back: true }); }
  }
  block(sink, "redAshlar", f, [-504.55, -503.6], [-1.17, -0.92], [0, 0.04]);
};

/** Photograph: rose stone blocks with pale caps step down on both sides of the front steps. */
const planters: Part = ({ sink, ground, wall }) => {
  for (const s of [-1, 1]) for (const [a, b, z0, z1, top] of [[1.62, 3.1, 401.1, 399.4, -3.15], [1.62, 4.3, 399.4, 397.5, -3.95]] as const) {
    const x0 = 502.08 + s * a, x1 = 502.08 + s * b, f = facing((x0 + x1) / 2, 0, z1, 0), half = (b - a) / 2, foot = ground((x0 + x1) / 2, z1) - 0.5;
    block(sink, rose, f, [-half, half], [foot, top - 0.12], [z1 - z0, 0], { top: false });
    block(sink, "limestone", f, [-half - 0.04, half + 0.04], [top - 0.12, top], [z1 - z0, 0.05], { bottom: true });
    wall([[Math.min(x0, x1), z1], [Math.max(x0, x1), z1], [Math.max(x0, x1), z0], [Math.min(x0, x1), z0]]);
  }
};

export const hallett = openHall(
  {
    name: "Hallett Hall",
    floor,
    walls: stone,
    masses: [
      middlePart(486.4, 496.9, [6.45, 410.92, 22.6]),
      middlePart(496.9, 510.5, [8.19, 413.23, 22], true),
      middlePart(510.5, 518.2, [6.45, 410.92, 22.6]),
      {
        name: "west wing",
        outline: [[459.1, 370.91], [461.52, 370.91], [461.52, 368.3], [470.16, 368.3], [470.16, 370.87], [472.87, 370.87], [472.87, 414.67], [470.15, 414.67], [470.15, 417.34], [461.73, 417.34], [461.73, 414.67], [459.1, 414.67]],
        roof: scanned([[462.19, 5.44, 0, 22.2, 270], [469.12, 5.84, 0, 22.4, 90], [0, 4.93, 372.39, 22.1, 0], [0, 5.24, 412.37, 22.5, 180]], edges), bands: course,
        faces: [
          { on: "all", rows: [] },
          { on: 5, rows: rooms(yardZ, 472.87) },
          { on: 11, rows: rooms(streetZ, 459.1) },
          tip(2, 465.8, 368.3), tip(8, 465.94, 417.34),
          { on: 0, rows: [row(up(-4.68), along([460.3], 370.91, "x"), serviceDoor({ w: 1.05, h: 2.15, surround: { wide: 0.16 } }))] },
          { on: 10, rows: [row(up(-4.62), along([460.4], 414.67, "x"), serviceDoor({ w: 1.05, h: 2.15, surround: { wide: 0.16 } }))] },
        ],
      },
      {
        name: "east wing",
        outline: [[532.4, 370.78], [535.3, 370.78], [535.3, 367.9], [542.3, 367.9], [542.3, 370.5], [544.6, 370.5], [544.6, 414.7], [542.05, 414.7], [542.05, 417.2], [533.68, 417.2], [533.68, 414.6], [532.4, 414.6]],
        roof: scanned([[543.14, 5.38, 0, 22.5, 90], [535.77, 5.69, 0, 22.4, 270], [0, 4.77, 372.01, 22.1, 0], [0, 5.05, 412.84, 22.4, 180]], edges), bands: course,
        faces: [
          { on: "all", rows: [] },
          { on: 5, rows: rooms(streetZ, 544.6) },
          { on: 11, rows: rooms(yardZ, 532.4) },
          { on: 2, rows: [row(up(-0.38), along([537.1, 540.5], 367.9, "x"), room), row(up(1.7), along([537.1, 540.5], 367.9, "x"), small), row(up(-5.9), along([538.75], 367.9, "x"), serviceDoor({ w: 1.05, h: 2.15, surround: { wide: 0.16 } }))] },
          tip(8, 537.86, 417.2),
        ],
      },
      ...([[470, 487, [5.68, 404.46], [5.24, 412.37], 414.67, [474.4, 477.75, 481.1, 484.5]], [517.6, 534, [6.59, 406.75], [5.05, 412.84], 414.6, [520, 523.4, 526.85, 530.3]]] as const).map(([x0, x1, n, s, south, xs]): Mass => ({
        name: "link", outline: box(x0, x1, yard, south), roof: scanned([[0, n[0], n[1], 22.4, 0], [0, s[0], s[1], 22.4, 180]], edges),
        faces: [
          { on: "all", rows: [] },
          { on: "n", rows: [{ at: along([...xs], yard, "x"), sill: [2.42, -0.25, -2.9].map(up), put: room }, { at: along([...xs], yard, "x"), sill: up(-5.0), put: cellar(), far: false }] },
          { on: "s", rows: [{ at: along([...xs], south, "x"), sill: [2.3, -0.3, -2.9].map(up), put: room }, { at: along([...xs], south, "x"), sill: up(-4.95), put: cellar(), far: false }] }, // GUESS
        ],
      })),
      // The raised attics are L shaped. The arm along the middle lies 2 cm higher, so that the slopes they share do not clash.
      {
        name: "west attic", outline: box(463.35, 469.45, 398.9, 411.6), foot: 4, roof: scanned([[464.24, 8.48, 0, 20.4, 270], [467.49, 8.7, 0, 20.4, 90], [0, 8.48, 409.8, 19.7, 180]], atticEdges),
        faces: [{ on: "all", rows: [] }, { on: "w", rows: [light([402.5, 405.6, 408.7], 463.35, "z")] }, { on: "s", rows: [light([465.4], 411.6, "x")] }],
      },
      {
        name: "west attic arm", outline: box(466.4, 477.5, 405.4, 411.6), foot: 4, roof: scanned([[0, 8.5, 409.8, 19.7, 180], [0, 8.72, 406.56, 20.5, 0]], atticEdges),
        faces: [{ on: "all", rows: [] }, { on: "n", rows: [light([473.7, 475.1], 405.4, "x")] }, { on: "s", rows: [light([468.6, 471.8, 475], 411.6, "x")] }],
      },
      {
        name: "east attic", outline: box(535.75, 542.35, 398.5, 411.6), foot: 4, roof: scanned([[540.91, 8.48, 0, 19.9, 90], [537.77, 8.69, 0, 21.7, 270], [0, 8.59, 409.51, 20.6, 180]], atticEdges),
        faces: [{ on: "all", rows: [] }, { on: "e", rows: [light([402.5, 405.6, 408.7], 542.35, "z")] }, { on: "s", rows: [light([540.4], 411.6, "x")] }],
      },
      {
        name: "east attic arm", outline: box(528.6, 539.2, 405.2, 411.6), foot: 4, roof: scanned([[0, 8.61, 409.51, 20.6, 180], [0, 8.66, 406.44, 21.4, 0]], atticEdges),
        faces: [{ on: "all", rows: [] }, { on: "n", rows: [light([531, 532.4], 405.2, "x")] }, { on: "s", rows: [light([531, 534.1, 537.2], 411.6, "x")] }],
      },
      stack(467.6, 399.9, [2.9, 1.35], 11.15),
      stack(538.1, 399.8, [2.9, 1.35], 11.0),
      stack(498.1, 412.5, [1.6, 3.4], 11.3),
      stack(509.4, 412.5, [1.6, 3.4], 11.3),
      pent(399.3, 401.3, -0.45, 400, 0),
      pent(416.2, 417.2, -0.6, 417, 180),
    ],
    parts: [
      trim,
      steps({ at: [502.08, yard], faces: "n", wide: 2.4, top: -3.36, landing: 1.7, cheeks: { wide: 0.4, high: 0.3, finish: rose }, rails: "sides" }),
      planters,
      steps({ at: [502.42, street], faces: "s", wide: 3.4, top: -3.55, landing: 1.8, cheeks: { wide: 0.4, high: 0.4, finish: rose }, rails: "sides" }),
      steps({ at: [460.3, 370.91], faces: "n", wide: 1.5, top: -4.68, landing: 1.1, cheeks: null, rails: null }),
      steps({ at: [460.4, 414.67], faces: "s", wide: 1.5, top: -4.62, landing: 1.1, cheeks: null, rails: null }),
      steps({ at: [538.75, 367.9], faces: "n", wide: 1.7, top: -5.9, landing: 1.1, cheeks: null, rails: null }),
    ],
  },
  { footprints: ["Hallett Hall"], clear: [[492, 513, 367, 402]] },
);
