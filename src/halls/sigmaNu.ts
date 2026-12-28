import {
  beside, block, blocks, box, chimney, facing, Frame, gable, hallSite, louvred, middle, open, punched,
  row, serviceDoor, shed, steps, turnedShaft, woodDoors,
  type Edges, type Finish, type Mass, type Part, type Pt, type Sink,
} from "../kit/index.ts";
import { westDoor } from "../sigmaNuWalks.ts";
import { letters } from "./parts/south.ts";

// City of Boulder footprint 94316. Square off the half-degree turn from Pleasant Street.
// The south projection is the balcony, not a wall. The porch floor sits about eight risers above the walk.
// Heights between floors and window spacing are estimates from the chapter's front, southwest and west views.
export const sigmaNuId = -2000943160;
// 2020 USGS 3DEP returns put the front deck at 13.6 m and the main ridge at 21.85 m.
const floor = 10.23, deck = 13.6 - floor, brickTop = 6.68;
const west = -700.6, east = -683.7, north = -119.96, south = -108.82;
const center = -692.34, porch = -106.12, bayFront = -108.28, bayHalf = 1.87;
const stairCenters = [center - 5.2, center + 5.2];
// Arrive beside each central handrail.
export const sigmaNuApproaches = stairCenters.map((x, i) => ({ x: x + (i ? -0.59 : 0.59), z: -103.65 }));
const bays = [center - 5.43, center + 5.43];
const endMiddle = (north + south) / 2, eave = 7.12, ridge = 21.85 - floor;
const bayPitch = 40, slope = Math.tan(bayPitch * Math.PI / 180), bayPeak = 8.73 + bayHalf * slope;
const mainBlock = box(west, east, north, south);
const sunroom = box(east - 0.2, -681.02, -119.84, -114.39);
const backWing = box(-700.69, -695.33, -126.24, north + 0.2);

const white = "whitePaint";
const plaster = blocks({
  high: 30, long: 30, rough: 0.02, gap: 0, vary: 0,
  joint: [0.26, 0.29, 0.31], mix: [{ color: [0.26, 0.29, 0.31], share: 1 }],
});
const brick = blocks({
  high: 0.075, long: 0.21, gap: 0.01, rough: 0.38, vary: 0.2, joint: [0.27, 0.2, 0.16],
  mix: [{ color: [0.25, 0.075, 0.046], share: 4 }, { color: [0.18, 0.05, 0.03], share: 2 }, { color: [0.33, 0.11, 0.066], share: 1 }],
});
const stone = blocks({
  high: 0.17, long: 0.34, gap: 0.026, rough: 1, broken: true, vary: 0.27, joint: [0.19, 0.14, 0.1],
  mix: [{ color: [0.46, 0.29, 0.18], share: 3 }, { color: [0.31, 0.16, 0.12], share: 2 }, { color: [0.47, 0.35, 0.24], share: 2 }],
});
const edges: Edges = { edge: white, soffit: white, gutter: white, thick: 0.21 };
const base = [{ to: 0.58, finish: stone, out: 0.065 }];
const trim = { finish: white, wide: 0.105, out: 0.055 } as const;
const sash = (w: number, h: number, cols = 1, lights: readonly [number, number] = [3, 4]) => punched({
  w, h, cols, deep: 0.12, stone: 0.11, stoneFinish: white, surround: trim,
  sill: { finish: white, high: 0.075, out: 0.08, horn: 0.04 },
  sash: { finish: white, frame: 0.048, lights, bar: 0.022, hung: h > 1 },
});
const single = sash(0.82, 1.43), pair = sash(1.66, 1.43, 2), cellar = sash(1.48, 0.76, 2, [3, 2]);
const door = woodDoors({ w: 1.22, h: 2.46, surround: trim, doors: { finish: "wood", leaves: 1, leaf: 2.1 } });
const frontDoor = woodDoors({
  w: 1.14, h: 2.52, deep: 0.16, surround: { ...trim, finish: "black", moulded: false },
  doors: { style: "flush", finish: "wood", leaves: 1, leaf: 2.1, upper: [6, 1] },
});
const french = punched({
  w: 1.77, h: 2.53, deep: 0.16, cols: 2, stone: 0.1, stoneFinish: white, surround: trim, sill: null,
  sash: { finish: white, frame: 0.085, lights: [3, 5], transom: 0.17, upper: [3, 1] },
});
const atFront = (...offsets: number[]) => beside(...offsets.map((u): Pt => [center + u, south]));
const main: Mass = {
  name: "main house", outline: mainBlock, walls: plaster, bases: [...base, { to: brickTop, finish: brick }],
  roof: gable({ ...edges, eave: floor + eave, ridge: floor + ridge, along: "e", over: 0.56, sideEaves: [["s", 0.02], ["n", 0.06]], overRake: 0.52, cover: "tile", caps: "tiles" }),
  faces: [
    { on: "s", walls: brick, bases: [], rows: [
      row(0, beside(...stairCenters.map((x): Pt => [x, south])), frontDoor), row(0, atFront(-1.49, 1.49), french),
      row(4, atFront(-2.43, 0, 2.43), pair),
    ] },
    { on: "w", rows: [
      row(-1.23, middle(3.04), cellar), row(0.94, middle(3.04), sash(1.52, 1.16, 2)),
      // The interior supplies the moving leaf. Keep a closed door at street-map distances.
      { ...row(westDoor.y - floor, beside([west, westDoor.z]), {
        w: 1, h: westDoor.head - westDoor.y, deep: 0.02, surround: trim, sill: null, fill: { kind: "void" },
      }), far: serviceDoor({ h: westDoor.head - westDoor.y, surround: trim }) },
      row(deck + 0.08, middle(), sash(1.65, 1.19, 2, [2, 3])),
      row(3.95, middle(-4.59, 4.55), single),
      row(6.82, middle(-2.89), pair), row(6.82, middle(2.86), single),
      row(5.88, middle(), pair), row(7.59, middle(), sash(1.66, 0.68, 2, [2, 2])),
      row(9.4, middle(-0.49), louvred({ w: 0.74, h: 0.76, surround: trim, fill: { kind: "louvre", finish: white } })),
      row(9.4, middle(0.49), sash(0.74, 0.76, 1, [3, 2])),
    ] },
    { on: "e", rows: [
      row(-1.14, middle(-4.51), cellar), row(0.99, middle(-4.51), single), row(4, middle(-4.51, 4.57), single),
      row(deck, middle(2.82), door), row(6.82, middle(-2.82, 2.82), single), row(6.82, middle(), pair),
      row(9.4, middle(-0.49), sash(0.74, 0.76, 1, [3, 2])),
      row(9.4, middle(0.49), louvred({ w: 0.74, h: 0.76, surround: trim })),
    ] },
    // The chapter's 2014 rear view shows two gables. Window spacing behind the ivy is estimated.
    { on: "n", walls: brick, bases: base, rows: [
      row(-1.36, middle(-5.9, -2.44, 1.1), cellar), row(0.92, middle(-5.9, -2.44, 1.1), pair),
      row(4.27, middle(-5.9, -2.44, 1.1, 5.26), pair),
    ] },
  ],
};

const bayRoof = gable({
  ...edges, eave: floor + 8.73, pitch: bayPitch, along: "n", over: 0.32, overRake: 0.62, cover: "shingle", caps: null,
});
const balconyDoor = punched({ ...french, h: 2.02, cols: [1, 3, 1], stone: 0.08, sash: { lights: [1, 4] } });
const bay = (x: number): Mass => ({
  name: "timbered bay", outline: box(x - bayHalf, x + bayHalf, -115, bayFront),
  foot: floor + deck, walls: plaster, soffit: white,
  roof: bayRoof,
  faces: [{ on: "s", rows: [row(deck + 0.04, middle(), balconyDoor), row(6.82, middle(), pair)] }],
});
// The short shed between the two gables lifts the three upper windows above the main eave.
const dormer: Mass = {
  name: "central dormer", outline: box(center - 3.8, center + 3.8, -115, south + 0.1),
  foot: floor + brickTop, soffit: white, walls: plaster,
  roof: shed({ ...edges, eave: floor + 8.83, falls: "s", pitch: 22, cover: "tile", over: 0.5, caps: null }),
  faces: [{ on: "s", rows: [row(6.82, middle(-2.43, 0, 2.43), single)] }],
};
const rearGable = (x: number): Mass => ({
  name: "rear gable", outline: box(x - bayHalf, x + bayHalf, north - 0.12, -115.7),
  foot: floor + brickTop - 0.1, walls: plaster, soffit: white,
  roof: bayRoof,
  faces: [{ on: "n", rows: [row(6.82, middle(), sash(2.45, 1.44, 3))] }],
});
const rearDormer: Mass = {
  name: "rear dormer", outline: box(center - 3.8, center + 3.8, north - 0.1, -114.4),
  foot: floor + brickTop, soffit: white, walls: plaster,
  roof: shed({ ...edges, eave: floor + 8.83, falls: "n", pitch: 23, cover: "tile", over: 0.5, caps: null }),
  faces: [{ on: "n", rows: [row(6.82, middle(-2.45, 2.45), pair)] }],
};
const sunWindow = sash(1.02, 2.17, 1, [3, 5]);
const wings: Mass[] = [
  {
    name: "sunroom", outline: sunroom, bases: base, roof: open(floor + deck - 0.28),
    faces: [
      { on: "e", rows: [row(0.7, middle(-1.94, -0.65, 0.65, 1.94), sunWindow), row(-1.28, middle(-1.24, 1.24), cellar)] },
      { on: ["s", "n"], rows: [row(0.7, middle(), sash(1.85, 2.17, 2))] },
    ],
  },
  {
    name: "rear wing", outline: backWing, roof: shed({ ...edges, eave: 13.16, pitch: 0.6, falls: "n", over: 0.52, cover: "gravel", caps: null }),
    faces: [
      { on: "w", rows: [row(0.72, middle(-1.17), pair), row(-2.16, middle(1.07), serviceDoor({ surround: trim }))] },
    ],
  },
  {
    name: "porch foundation", outline: box(center - 7.48, center + 7.48, south - 0.2, porch),
    walls: stone, roof: open(floor - 0.12), faces: [{ on: "s", rows: [row(-1.03, middle(-1.58, 1.58), cellar)] }],
  },
];

// Raised trim on the gables. Cut each board square across its axis, with a shallow return to the plaster.
function board(sink: Sink, f: Frame, u: number, v: number, x: number, y: number, wide = 0.115, finish: Finish = white, out = 0.045) {
  const r = wide / (2 * Math.hypot(x - u, y - v)), a = (v - y) * r, b = (x - u) * r;
  const corners: Pt[] = [[u - a, v - b], [x - a, y - b], [x + a, y + b], [u + a, v + b]];
  sink.face(finish, corners.map(([i, j]) => f.at(i, j, out)), f.out);
  if (sink.far) return;
  corners.forEach(([i, j], k) => {
    const [m, n] = corners[(k + 1) % 4];
    sink.face(finish, [f.at(i, j), f.at(m, n), f.at(m, n, out), f.at(i, j, out)]);
  });
}

const timber: Part = ({ sink }) => {
  for (const x of bays) {
    const f = facing(x, floor, bayFront, 180);
    for (const y of [deck + 0.075, 5.64, 8.48]) board(sink, f, -bayHalf, y, bayHalf, y, 0.16);
    for (const s of [-1, 1]) {
      board(sink, f, 1.79 * s, deck, 1.79 * s, 8.5, 0.16);
      board(sink, f, s, 3.58, 1.74 * s, 5.59);
      board(sink, f, 1.74 * s, 3.58, s, 5.59);
      if (sink.far) continue;
      board(sink, f, s * 0.96, deck, s * 0.96, 8.5);
      for (const [y, tip] of [[5.68, 6.53], [8.43, 7.56]]) {
        board(sink, f, s, y, 1.34 * s, tip);
        board(sink, f, 1.7 * s, y, 1.34 * s, tip);
      }
      for (const end of [0.02, 0.94]) {
        board(sink, f, s * end, 5.68, 0.48 * s, 6.15);
        board(sink, f, s * end, 6.62, 0.48 * s, 6.15);
      }
      sink.face(white, [[1.34, 6.83], [1.25, 7.06], [1.34, 7.29], [1.43, 7.06]].map(([u, v]) => f.at(s * u, v, 0.05)), f.out);
    }
    if (!sink.far) {
      board(sink, f, -1, 6.65, 1, 6.65);
      for (let i = -4; i <= 4; i++) board(sink, f, i * 0.39, 8.48, i * 0.39, bayPeak - 0.12 - Math.abs(i * 0.39) * slope);
    }
  }
  if (sink.far) return;
  const upper = facing(center, floor, south + 0.1, 180);
  for (const sign of [-1, 1])
    for (const u of [0.62, 1.02, 1.42, 1.82, 3.04, 3.42]) board(sink, upper, sign * u, brickTop, sign * u, 8.72);
  for (const [x, angle] of [[west, 270], [east, 90]]) {
    const f = facing(x, floor, endMiddle, angle);
    board(sink, f, -3.88, 8.48, 3.88, 8.48, 0.17);
    for (let i = -12; i <= 12; i++) {
      const u = i * 0.45, top = ridge - Math.abs(u) * (ridge - eave) / (south - endMiddle) - 0.15;
      const sill = Math.abs(u) < 1.04 || Math.abs(Math.abs(u) - 2.88) < 1.06 ? 8.48 : brickTop;
      if (Math.abs(u) < 1.04) {
        board(sink, f, u, sill, u, 9.28);
        board(sink, f, u, 10.28, u, top);
      } else if (top > sill) board(sink, f, u, sill, u, top);
    }
  }
  for (const x of bays) {
    const f = facing(x, floor, north - 0.12, 0);
    board(sink, f, -bayHalf, 8.48, bayHalf, 8.48, 0.17);
    for (let i = -4; i <= 4; i++) board(sink, f, i * 0.39, 8.48, i * 0.39, bayPeak - 0.12 - Math.abs(i * 0.39) * slope);
  }
};

// White finials at the ridge ends, with a turned drop below each roof edge.
const finials: Part = ({ sink }) => {
  for (const [x, z, y] of [
    [west - 0.52, endMiddle, ridge], [east + 0.52, endMiddle, ridge],
    ...bays.flatMap((x) => [[x, bayFront + 0.62, bayPeak], [x, north - 0.74, bayPeak]]),
  ]) {
    const f = facing(x, floor + y, z, 180);
    block(sink, white, f, [-0.055, 0.055], [-0.38, 0.31], [-0.055, 0.055], { back: true });
    if (!sink.far) turnedShaft(sink, white, f.origin, [[-0.6, 0], [-0.44, 0.07], [-0.38, 0.045]], 8);
  }
};

// Porch and side decks share a white cornice, panelled posts and a rail with open balusters.
const balcony = (x: number, z: number, bearing: number, width: number, depth: number, spans: number, height = deck): Part => ({ sink }) => {
  const f = facing(x, floor + height, z, bearing), edge = width / 2;
  block(sink, white, f, [-edge, edge], [-0.31, -0.06], [-depth, 0], { top: false });
  block(sink, "boarding", f, [-edge, edge], [-0.06, 0], [-depth, 0], { bottom: false });
  block(sink, white, f, [-edge - 0.04, edge + 0.04], [-0.14, -0.045], [-depth, 0.04], { top: true });
  const rail = (face: Frame, length: number, sections = 0) => {
    block(sink, white, face, [0, length], [1.01, 1.11], [-0.07, 0.07], { back: true });
    block(sink, white, face, [0, length], [0.1, 0.19], [-0.04, 0.04], { back: true });
    for (let i = 0; sections > 0 && i <= sections; i++) {
      const u = length * i / sections;
      block(sink, white, face, [u - 0.16, u + 0.16], [0, 1.24], [-0.16, 0.16], { back: true });
      if (sink.far) continue;
      block(sink, plaster, face, [u - 0.095, u + 0.095], [0.14, 1.09], [0.155, 0.17]);
      block(sink, white, face, [u - 0.2, u + 0.2], [1.24, 1.31], [-0.2, 0.2], { back: true });
    }
    if (sink.far) return;
    sink.quiet = true;
    const n = Math.round(length / 0.15);
    for (let i = 1; i < n; i++) {
      const u = i * length / n;
      block(sink, white, face, [u - 0.023, u + 0.023], [0.19, 1.01], [-0.023, 0.023], { back: true, bottom: false, top: false });
    }
    sink.quiet = false;
  };
  const front = f.shift(-edge + 0.2, 0, -0.19);
  rail(front, width - 0.4, spans);
  rail(front.turned(-90), depth - 0.19);
  rail(f.shift(edge - 0.2, 0, -depth).turned(90), depth - 0.19);
};

const porchParts: Part = ({ sink, step, wall, low }) => {
  const f = facing(center, floor, porch, 180);
  block(sink, "concrete", f, [-7.53, 7.53], [-0.12, 0], [south - porch, 0.055], { bottom: false });
  step(box(center - 7.48, center + 7.48, south, porch), () => floor);
  block(sink, white, f, [-7.61, 7.61], [2.78, deck - 0.31], [-0.68, 0.1], { back: true });
  for (const u of [-7.06, -3.32, 3.32, 7.06]) {
    const x = center + u;
    wall(box(x - 0.37, x + 0.37, porch - 0.75, porch - 0.01));
    block(sink, stone, f, [u - 0.37, u + 0.37], [0, 0.87], [-0.75, -0.01], { back: true });
    block(sink, brick, f, [u - 0.3, u + 0.3], [0.87, 2.78], [-0.68, -0.08], { back: true });
    for (const y of [0.87, 2.67]) block(sink, brick, f, [u - 0.39, u + 0.39], [y, y + 0.11], [-0.77, 0.01], { back: true });
  }
  for (const [a, b, c, d] of [[-3, 3, -0.38, 0], [-7.45, -7.07, south - porch, -0.7], [7.07, 7.45, south - porch, -0.7]]) {
    low(box(center + a, center + b, porch + c, porch + d));
    block(sink, stone, f, [a, b], [0, 0.66], [c, d], { back: true });
    block(sink, brick, f, [a - 0.03, b + 0.03], [0.66, 0.76], [c - 0.03, d + 0.03], { back: true });
  }
  // By 2021 a translucent glass-block screen had filled the centre opening.
  // Keep the passage behind it between the two doorways.
  wall(box(center - 3, center + 3, porch - 0.32, porch - 0.1));
  block(sink, white, f, [-3, 3], [0.76, 2.78], [-0.3, -0.13], { back: true });
  for (let i = 0; i < 8; i++) {
    const u = -3 + i * 0.75 + 0.04, width = 0.67;
    block(sink, "glass", f, [u, u + width], [0.88, 2.7], [-0.32, -0.11], { back: true });
    if (sink.far) continue;
    const joint = (a: number, b: number, left: number, right: number) => {
      sink.tone = [0.28, 0.33, 0.33];
      block(sink, white, f, [left, right], [a, b], [-0.327, -0.102], { back: true });
    };
    for (let j = 1; j < 4; j++) joint(0.88, 2.7, u + j * width / 4 - 0.009, u + j * width / 4 + 0.009);
    for (let j = 1; j < 8; j++) joint(0.87 + j * 0.2275, 0.89 + j * 0.2275, u, u + width);
    sink.tone = [1, 1, 1];
  }
  for (const x of stairCenters) low(box(x - 0.025, x + 0.025, porch + 0.15, porch + 2.31));
  for (const z of [-119.85, -114.38]) {
    const post = facing(-704, floor, z, 180);
    wall(box(-704.23, -703.77, z - 0.23, z + 0.23));
    block(sink, brick, post, [-0.23, 0.23], [-2.6, deck - 0.5], [-0.23, 0.23], { back: true });
  }
};
const staircase = (x: number) => steps({
  at: [x, porch], faces: "s", wide: 2.44, top: floor, landing: 0.20, tread: 0.27, riser: 0.16,
  cheeks: { wide: 0.48, finish: stone, cap: "concrete", high: 0.36, level: true }, rails: "middle",
});

// Black iron fire escape down to the sunroom roof. The upper flight and landing are visible from 11th.
const fireEscape: Part = ({ sink }) => {
  const f = facing(east + 0.62, floor, endMiddle, 90);
  block(sink, "black", f, [-1.4, 1.17], [6.47, 6.58], [-0.62, 0.53], { back: true });
  if (sink.far) return;
  for (let i = 0; i < 15; i++) {
    const u = 1.17 + i * 0.2, y = 6.58 - (i + 1) * (6.58 - deck) / 15;
    block(sink, "black", f, [u, u + 0.21], [y - 0.04, y], [-0.46, 0.46], { back: true });
  }
  for (const w of [-0.47, 0.47]) {
    const g = f.shift(0, 0, w);
    board(sink, g, 1.14, 6.52, 4.17, deck - 0.06, 0.14, "black");
    board(sink, g, 1.14, 7.5, 4.17, deck + 0.92, 0.05, "black");
    for (let i = 0; i <= 3; i++) {
      const u = 1.14 + i * 1.01, y = 6.52 - i * (6.58 - deck) / 3;
      board(sink, g, u, y, u, y + 0.98, 0.04, "black");
    }
  }
  const front = f.shift(0, 0, 0.5);
  board(sink, front, -1.4, 7.5, 1.17, 7.5, 0.05, "black");
  for (let i = 0; i < 9; i++) board(sink, front, -1.38 + 0.31 * i, 6.57, -1.38 + 0.31 * i, 7.5, 0.036, "black");
};

// The smaller City roofprint beside the west stair is an open timber pergola.
const pergola: Part = ({ sink, wall }) => {
  const f = facing(-702.93, 11.84, -107.45, 180);
  const beam = (x: number, z: number, width: number, depth: number, bottom: number, top: number) =>
    block(sink, "boarding", f, [x - width / 2, x + width / 2], [bottom, top], [z - depth / 2, z + depth / 2], { back: true });
  sink.tone = [0.48, 0.41, 0.37];
  for (const side of [-1, 1]) {
    const u = side * 1.45;
    beam(u, 0, 0.21, 6.6, -0.25, 0);
    for (const end of [-1, 1]) {
      const w = end * 3, [x, , z] = f.at(u, 0, w);
      wall(box(x - 0.1, x + 0.1, z - 0.1, z + 0.1));
      beam(u, w, 0.2, 0.2, -3.3, -0.22);
      if (!sink.far) {
        const brace = f.shift(u, 0, w);
        for (const angle of [90, -90]) board(sink, brace.turned(angle), 0, -0.84, -end * Math.sign(angle) * 0.69, -0.16, 0.135, "boarding", 0.08);
      }
    }
    beam(0, side * 3, 3.5, 0.18, -0.22, 0);
  }
  for (let i = -10; i <= 10; i++) beam(0, i * 0.31, 3.58, sink.far ? 0.13 : 0.082, 0, 0.17);
  sink.tone = [1, 1, 1];
};

// Three staggered lights in each oak door, visible from both the porch and the foyer in the photographs.
const doorLights: Part = ({ sink }) => {
  if (sink.far) return;
  for (const x of stairCenters) {
    const f = facing(x, floor, south - 0.14, 180);
    for (const i of [-1, 0, 1]) {
      const pane = f.shift(i * 0.215, 1.36 - i * 0.225);
      for (const r of [0.089, 0.067]) {
        const points = [[0, -0.21 - r], [r, -0.21], [r, 0.21], [0, 0.21 + r], [-r, 0.21], [-r, -0.21]];
        sink.face(r > 0.08 ? "metal" : "glass", points.map(([u, v]) => pane.at(u, v, 0.1 - r)), f.out);
      }
    }
    block(sink, "metal", f, [0.015, 0.46], [1.73, 1.87], [0, 0.012]);
  }
};

// The 2014 summer views show creeper draped over the porch and climbing the east and north walls.
// Stagger individual leaves, keeping the growth in the strips between the sunroom windows.
const ivy: Part = ({ sink }) => {
  if (sink.far) return;
  let seed = 94316;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  sink.quiet = true;
  function vine(f: Frame, u: number, top: number, length: number, width: number) {
    for (let j = 0; j < length * width * 152; j++) {
      const t = random(), r = 0.035 + random() * 0.061, sway = random() - 0.5;
      const x = u + sway * width * (1 - 0.48 * t) + 0.07 * Math.sin(t * length * 4 + u);
      const leaf = f.shift(x, top - length * t, 0.035 + random() * 0.095).turned(sway * 84);
      const light = 0.28 + random() * 0.68, lean = random() - 0.5;
      sink.tone = [0.068 * light, 0.14 * light, 0.043 * light];
      sink.face(white, [
        leaf.at(-r, -r * lean), leaf.at(r * lean, -1.38 * r, r * 0.65), leaf.at(r, r * lean),
        leaf.at(0.38 * r, 0.57 * r), leaf.at(-0.48 * r, 0.51 * r),
      ], leaf.out);
    }
  }
  const lintel = facing(center, floor, porch + 0.11, 180);
  for (let u = -3.36; u < 3.5; u += 0.34) if (Math.abs(u) > 0.42) vine(lintel, u, 3.11, 0.33 + random() * 0.58, 0.63);
  for (const u of [-3.32, 3.32]) vine(facing(center + u, floor, porch - 0.07, 180), 0, 2.8, 2.03, 0.69);
  const side = facing(-681, floor, -117.12, 90);
  for (const u of [-2.53, -1.29, 0, 1.29, 2.53]) vine(side, u, 3.1, 3.37, 0.43);
  for (let i = -6; i <= 6; i++) vine(side, i * 0.41, 0.68, 0.65 + random() * 0.48, 0.65);
  for (const u of [-7.72, -4.41, -0.76, 2.47]) vine(facing(center, floor, north - 0.03, 0), u, 6.88, 7.18, 0.82);
  sink.quiet = false;
  sink.tone = [1, 1, 1];
};

// Painted letters on the porch fascia and raised Greek letters on the brickwork.
const fascia = stairCenters.flatMap((x) => [
  letters({ text: "SIGMA NU", at: [x, porch + 0.1], faces: "s", y: floor + 2.86, high: 0.185, wide: 1.42, stroke: 0.17, finish: "black" }),
  letters({ text: "SIGMA NU", at: [x + 0.24, south - 0.14], faces: "s", y: floor + 1.78, high: 0.047, out: 0.016, finish: white, tone: [1.2, 0.87, 0.47] }),
]);
const signs: Part = ({ sink }) => {
  if (sink.far) return;
  const greek = (f: Frame, gap: number) => {
    for (const [width, depth] of [[0.145, 0.055], [0.084, 0.069]]) {
      if (width > 0.1) sink.tone = [1.25, 0.72, 0.18];
      const finish = width > 0.1 ? white : "black";
      const stroke = (u: number, v: number, x: number, y: number) => board(sink, f, u, v, x, y, width, finish, depth);
      for (const y of [0, 0.63]) {
        stroke(-gap, y, -gap - 0.51, y);
        stroke(-gap - 0.47, y, -gap - 0.15, 0.315);
      }
      stroke(gap, 0, gap, 0.63);
      stroke(gap, 0.61, gap + 0.5, 0.02);
      stroke(gap + 0.5, 0, gap + 0.5, 0.63);
      sink.tone = [1, 1, 1];
    }
  };
  // House number at the middle of the lintel.
  const lintel = facing(center, floor + 2.86, porch + 0.1, 180);
  for (const [u, v, x, y] of [
    [-0.22, 0, -0.22, 0.18], [-0.14, 0, -0.14, 0.18], [-0.04, 0, -0.04, 0.18], [-0.14, 0, -0.04, 0], [-0.14, 0.18, -0.04, 0.18],
    [0.1, 0, 0.1, 0.18], [0, 0.07, 0.1, 0.18], [0, 0.07, 0.12, 0.07],
    [0.27, 0, 0.27, 0.18], [0.17, 0, 0.27, 0], [0.17, 0.09, 0.27, 0.09], [0.17, 0.18, 0.27, 0.18],
  ]) board(sink, lintel, u, v, x, y, 0.024, "black", 0.021);
  const front = facing(center, floor + 5.72, south, 180);
  greek(front, 0.72);
  const star = front.shift(0, 0.32, 0.06);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5;
    const point = (r: number, off: number) => star.at(r * Math.sin(a + off), r * Math.cos(a + off), 0.035);
    sink.face(white, [point(0.1, -0.54), point(0.1, 0.54), point(0.45, 0.27), point(0.45, -0.27)], front.out);
  }
  sink.tone = [1.25, 0.72, 0.18];
  sink.face(white, Array.from({ length: 16 }, (_, i) => star.at(0.16 * Math.sin(i * Math.PI / 8), 0.16 * Math.cos(i * Math.PI / 8), 0.05)), front.out);
  sink.tone = [1, 1, 1];
  greek(facing(-698.01, floor + 0.93, -126.24, 0), 0.12);
  greek(facing(-681.01, floor + deck + 0.27, -117.12, 90), 0.48);
};
const rearSigns = ["SIGMA NU", "FRATERNITY"].map((text, i) => letters({
  text, at: [-698.01, -126.24], faces: "n", y: floor + 2.37 - i * 0.49, high: 0.28, stroke: 0.18,
  finish: white, tone: [1.25, 0.72, 0.18],
}));

export const sigmaNu = hallSite({
  name: "Sigma Nu", floor, walls: brick,
  masses: [
    main, dormer, rearDormer, ...bays.map(bay), ...bays.map(rearGable), ...wings,
    chimney({ at: [-691.62, -119.54], size: [1.38, 0.88], foot: floor + 8.27, top: 22.48, style: "plain" }),
    chimney({ at: [-699.95, -115.58], size: [0.76, 0.64], foot: floor + 9.2, top: 22.86, style: "plain" }),
    chimney({ at: [-684.03, -112.82], size: [0.78, 0.78], foot: floor + 9.3, top: 22.41, style: "plain" }),
  ],
  parts: [
    porchParts, ...stairCenters.map(staircase), pergola, doorLights,
    balcony(center, porch + 0.18, 180, 15.26, porch + 0.18 - south, 3),
    balcony(-704.28, -117.12, 270, 6.02, west + 704.28, 2, deck),
    balcony(-680.88, -117.12, 90, 5.68, -680.88 - east, 1),
    timber, finials, fireEscape, signs, ...fascia, ...rearSigns, ivy,
  ],
}, {
  footprints: [sigmaNuId, -2000942380], ownWalls: true,
  covers: [
    [center - 7.63, center + 7.63, south, porch + 0.18, floor + 2.78],
    [-704.72, -701.14, -110.75, -104.15, 11.59],
  ],
  rings: [mainBlock, sunroom, backWing].map((ring) => ring.map(([x, z]) => ({ x, z }))),
});
