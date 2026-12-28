import {
  beside, block, blocks, box, chimney, facing, Frame, gable, hallSite, louvred, middle, open, punched,
  row, scanned, serviceDoor, shed, woodDoors,
  type Band, type Edges, type Finish, type Mass, type Opening, type Part, type Pt,
} from "../kit/index.ts";
import { westDoor } from "../sigmaNuWalks.ts";
import {
  cellarLintels, deckPier, flagBracket, floodlight, frontStair, glassScreen, porchBody, railedDeck, railPosts, stairOff, sunroomStair, type Porch,
} from "./parts/sigmaNuPorch.ts";
import { crest, plaque, plates } from "./parts/sigmaNuSigns.ts";
import { board, downpipe, finial, flaredGable, plaster, rakeBoards, shingles, white, type Flare } from "./parts/sigmaNuTrim.ts";
import { letters } from "./parts/south.ts";

// City of Boulder footprint 94316. Square off the half-degree turn from Pleasant Street.
// The south projection is the balcony, not a wall.
// Roof and deck heights come from the 2020 USGS 3DEP returns. Windows, boards, porch and stairs were measured in four of
// the chapter's photographs (front 2014, two oblique views and the west side) after solving where each camera stood.
export const sigmaNuId = -2000943160;
const floor = 10.23, deck = 13.6 - floor, westDeck = 12.62, brickTop = 6.87;
const west = -700.6, east = -683.7, north = -119.96, south = -108.82;
const center = -692.2, porchFront = -105.76, bayFront = -108.28, bayHalf = 1.87;
const stairCenters = [center - stairOff, center + stairOff];
// Arrive beside each central handrail.
export const sigmaNuApproaches = stairCenters.map((x, i) => ({ x: x + (i ? -0.59 : 0.59), z: -103.65 }));
const bays = [-697.92, -686.33], bayMiddle = (bays[0] + bays[1]) / 2;
const endMiddle = (north + south) / 2, eave = 7.58, ridge = 21.85 - floor;
const mainSlope = (ridge - eave) / (south - endMiddle), mainPitch = Math.atan(mainSlope) * 180 / Math.PI;
const bayPitch = 39, slope = Math.tan(bayPitch * Math.PI / 180), bayEave = 8.87, bayPeak = bayEave + bayHalf * slope;
const dormerEave = 8.74, dormerPitch = 23.3;
const mainBlock = box(west, east, north, south);
const sunroom = box(east - 0.2, -681.02, -119.84, -114.39);
const backWing = box(-700.69, -695.33, -126.24, north + 0.2);

// Colours and sizes from the photographs, checked against the wall in the sun.
const clay: Extract<Finish, object>["mix"] = [
  { color: [0.25, 0.075, 0.046], share: 4 }, { color: [0.18, 0.05, 0.03], share: 2 }, { color: [0.33, 0.11, 0.066], share: 1 },
];
const brick = blocks({ high: 0.075, long: 0.21, gap: 0.01, rough: 0.05, vary: 0.1, joint: [0.27, 0.2, 0.16], mix: clay });
// Bricks set on end, or on edge, have upright joints only. The top and foot of the course are its own edges.
const soldier = blocks({ high: 30, long: 0.075, gap: 0.01, rough: 0.05, vary: 0.14, joint: [0.27, 0.2, 0.16], mix: clay });
const stone = blocks({
  high: 0.15, long: 0.32, gap: 0.022, rough: 1, broken: true, vary: 0.16, joint: [0.19, 0.14, 0.1],
  mix: [{ color: [0.46, 0.29, 0.18], share: 3 }, { color: [0.31, 0.16, 0.12], share: 2 }, { color: [0.47, 0.35, 0.24], share: 2 }],
});
const cap = "buffRock";
const porch: Porch = { center, south, front: porchFront, floor, deck, stone, brick, soldier, rowlock: soldier, cap };

const edges: Edges = { edge: white, soffit: white, gutter: null, thick: 0.16 };
const base = [{ to: 0.58, finish: stone, out: 0.065 }];
const trim = { finish: white, wide: 0.105, out: 0.055 } as const;
const sash = (w: number, h: number, cols = 1, lights: readonly [number, number] = [3, 4], stone = 0.17) => punched({
  w, h, cols, deep: 0.12, stone, stoneFinish: white, surround: trim,
  sill: { finish: white, high: 0.075, out: 0.08, horn: 0.1 },
  sash: { finish: white, frame: 0.048, lights, bar: 0.02, hung: h > 1.1 },
});
const second = sash(1.44, 1.64, 2), small = sash(0.68, 1.33), upperPair = sash(1.52, 1.235, 2), single = sash(0.69, 1.325);
const cellar = sash(1.56, 0.67, 2, [3, 2]);
const door = woodDoors({ w: 1.22, h: 2.46, surround: trim, doors: { finish: "wood", leaves: 1, leaf: 2.1 } });
const blackTrim = { finish: "black", wide: 0.13, out: 0.055 } as const;
const frontDoor = woodDoors({ w: 1.14, h: 2.12, deep: 0.16, surround: { ...blackTrim, moulded: false }, doors: { style: "flush", finish: "wood", leaves: 1 } });
const doorLight = punched({ w: 1.14, h: 0.32, deep: 0.12, surround: blackTrim, sill: null, sash: { finish: white, frame: 0.055, lights: [6, 1], bar: 0.018 } });
// Three narrow white leaves under a light of six panes.
const french = punched({
  w: 1.46, h: 2.3, deep: 0.14, cols: 3, stone: 0.05, stoneFinish: white, surround: { ...trim, wide: 0.13 }, sill: null,
  sash: { finish: white, frame: 0.085, lights: [2, 8], bar: 0.018 },
});
const transom = punched({
  w: 1.46, h: 0.35, deep: 0.14, surround: { ...trim, wide: 0.13 }, sill: null, sash: { finish: white, frame: 0.055, lights: [6, 1], bar: 0.018 },
});
const atFront = (...offsets: number[]) => beside(...offsets.map((u): Pt => [center + u, south]));
// Courses of upright bricks: over the stone, over the second-floor windows, and at the top of the brickwork.
const courses: Band[] = [
  { y: 0.58, high: 0.12, out: 0.012, finish: soldier },
  { y: 5.78, high: 0.18, out: 0.008, finish: soldier },
  { y: brickTop - 0.1, high: 0.1, out: 0.03, finish: soldier },
];
const main: Mass = {
  name: "main house", outline: mainBlock, walls: plaster, bases: [...base, { to: brickTop, finish: brick }], bands: courses,
  roof: gable({ ...edges, eave: floor + eave, ridge: floor + ridge, along: "e", over: 0.02, overRake: 0.5, cover: "tile", caps: "tiles" }),
  faces: [
    { on: "s", walls: brick, bases: [], bands: courses.slice(1), rows: [
      row(0, beside(...stairCenters.map((x): Pt => [x, south])), frontDoor), row(2.38, beside(...stairCenters.map((x): Pt => [x, south])), doorLight),
      row(0.02, atFront(-1.6, 1.6), french), row(2.45, atFront(-1.6, 1.6), transom),
      row(4, atFront(-2.8, 0, 2.8), second),
    ] },
    { on: "w", bands: courses, rows: [
      row(-1.45, middle(2.55), cellar), row(1.66, middle(2.86), sash(1.47, 1.02, 2, [3, 4])),
      // The interior supplies the moving leaf. Keep a closed door at street-map distances.
      { ...row(westDoor.y - floor, beside([west, westDoor.z]), {
        w: 1, h: westDoor.head - westDoor.y, deep: 0.02, surround: trim, sill: null, fill: { kind: "void" },
      }), far: serviceDoor({ h: westDoor.head - westDoor.y, surround: trim }) },
      row(2.44, middle(0.12), sash(1.49, 1.63, 2)),
      row(4.24, middle(-4.59, 4.56), single),
      row(7.13, middle(-2.77), upperPair), row(7.13, middle(2.93), sash(0.69, 1.235)),
      row(6.16, middle(0.07), sash(1.54, 1.25, 2)), row(7.72, middle(0.07), sash(1.54, 0.65, 2, [3, 3])),
      row(9.57, middle(-0.4), louvred({ w: 0.66, h: 0.62, surround: trim, fill: { kind: "louvre", finish: white } })),
      row(9.57, middle(0.48), sash(0.66, 0.62, 1, [3, 3])),
    ] },
    // From the 2014 photograph of the east gable. The first floor has three windows with a row of small lights above them.
    { on: "e", bands: courses, rows: [
      row(-1.35, middle(-3.9), cellar), row(0.78, middle(-3.6), sash(2.14, 1.42, 3)), row(2.31, middle(-3.6), { ...sash(2.14, 0.42, 3, [3, 2]), sill: null }),
      row(4.24, middle(-2.85, 4.59), single), row(deck, middle(2.82), door),
      row(7.13, middle(-2.85, 2.15), sash(0.69, 1.235)), row(7.13, middle(), upperPair),
      row(9.57, middle(-0.44), sash(0.66, 0.62, 1, [3, 3])),
      row(9.57, middle(0.44), louvred({ w: 0.66, h: 0.62, surround: trim })),
    ] },
    // The chapter's 2014 rear view shows two gables. Window spacing behind the ivy is estimated.
    { on: "n", walls: brick, bases: base, bands: courses, rows: [
      row(-1.36, middle(-5.9, -2.44, 1.1), cellar), row(0.92, middle(-5.9, -2.44, 1.1), second),
      row(4, middle(-5.9, -2.44, 1.1, 5.26), second),
    ] },
  ],
};
// The eave only comes out at the four corners, past the gables. Each piece carries on the slope of the main roof.
// It stands a centimetre proud, because the kit drops the overhang of a wall that lies flush in another one.
const cornerEave = (side: "w" | "e", end: "s" | "n"): Mass => {
  const [a, b] = side === "w" ? [west - 0.01, bays[0] - bayHalf + 0.05] : [bays[1] + bayHalf - 0.05, east + 0.01];
  const z = end === "s" ? south : north, s = end === "s" ? 1 : -1;
  return {
    name: "corner eave", outline: end === "s" ? box(a, b, z - 0.3, z + 0.01) : box(a, b, z - 0.01, z + 0.3), foot: floor + brickTop + 0.01, walls: plaster,
    roof: scanned([[center, floor + eave, z, mainPitch, s > 0 ? 180 : 0]], { ...edges, gutter: white, over: 0.9, overRake: 0.5, cover: "tile", caps: null }),
  };
};

const gableEdges: Edges = { ...edges, over: 0, overRake: 0.62, cover: shingles, caps: null };
const bayRoof = gable({ ...gableEdges, eave: floor + bayEave, pitch: bayPitch, along: "n" });
const balconyDoor = punched({
  w: 1.36, h: 2.08, deep: 0.12, cols: 2, stone: 0.05, stoneFinish: white, surround: trim, sill: null, sash: { finish: white, frame: 0.07, lights: [3, 5], bar: 0.018 },
});
const bay = (x: number): Mass => ({
  name: "timbered bay", outline: box(x - bayHalf, x + bayHalf, -115, bayFront),
  foot: floor + deck, walls: plaster, soffit: white,
  roof: bayRoof,
  faces: [{ on: "s", rows: [row(deck + 0.04, middle(), balconyDoor), row(7.1, middle(), sash(1.42, 1.32, 2, [3, 4], 0.2))] }],
});
// The short shed between the two gables lifts the three upper windows above the main eave.
const between = [bays[0] + bayHalf, bays[1] - bayHalf] as const;
const dormer: Mass = {
  name: "central dormer", outline: box(...between, endMiddle, south + 0.1),
  foot: floor + brickTop, soffit: white, walls: plaster,
  roof: shed({ ...edges, eave: floor + dormerEave, falls: "s", pitch: dormerPitch, cover: "tile", over: 0.75, overRake: 0, gutter: white, caps: null }),
  faces: [{ on: "s", rows: [row(7.04, middle(...[-2.8, 0, 2.8].map((u) => u + center - bayMiddle)), small)] }],
};
const rearGable = (x: number): Mass => ({
  name: "rear gable", outline: box(x - bayHalf, x + bayHalf, north - 0.12, -115.7),
  foot: floor + brickTop - 0.1, walls: plaster, soffit: white,
  roof: bayRoof,
  faces: [{ on: "n", rows: [row(7, middle(), sash(2.45, 1.35, 3))] }],
});
const rearDormer: Mass = {
  name: "rear dormer", outline: box(...between, north - 0.1, endMiddle),
  foot: floor + brickTop, soffit: white, walls: plaster,
  roof: shed({ ...edges, eave: floor + dormerEave, falls: "n", pitch: dormerPitch, cover: "tile", over: 0.6, overRake: 0, gutter: white, caps: null }),
  faces: [{ on: "n", rows: [row(7, middle(-2.45, 2.45), upperPair)] }],
};
const sunWindow = sash(1.02, 1.97, 1, [3, 6]), sunEntry = { ...sash(1.92, 1.97, 3, [3, 6], 0.15), sill: null } as Opening;
const cellarGroups = [-2, 1.25], cellarFront = punched({ ...sash(1.8, 0.62, 3, [3, 2], 0.11), sill: null }) as Opening;
const wings: Mass[] = [
  {
    name: "sunroom", outline: sunroom, bases: base, roof: open(floor + deck - 0.28),
    faces: [
      { on: "e", rows: [
        row(0.72, middle(-1.94, -0.65, 0.65, 1.94), sunWindow),
        row(-1.75, middle(-1.75), serviceDoor({ w: 0.95, h: 1.75, surround: trim, doors: { finish: white } })), row(-1.3, middle(1.4), louvred({ w: 0.6, h: 0.6, surround: trim })),
      ] },
      { on: "s", rows: [row(0.72, beside([-682.66, -114.39]), sunEntry)] },
      { on: "n", rows: [row(0.72, middle(), sash(1.85, 1.97, 2))] },
    ],
  },
  {
    name: "rear wing", outline: backWing, roof: shed({ ...edges, gutter: white, eave: 13.16, pitch: 0.6, falls: "n", over: 0.52, cover: "gravel", caps: null }),
    faces: [
      { on: "w", rows: [row(0.72, middle(-1.17), second), row(-2.16, middle(1.07), serviceDoor({ surround: trim }))] },
    ],
  },
  {
    // The stone runs from the ground to the porch wall without a floor edge.
    name: "porch foundation", outline: box(center - 7.85, center + 7.85, south - 0.2, porchFront - 0.04),
    walls: stone, roof: open(floor), faces: [{ on: "s", rows: [row(-0.9, atFront(...cellarGroups), cellarFront)] }],
  },
];

// Boards on the plaster. The two bays carry the same pattern on both floors.
const timber: Part = ({ sink }) => {
  for (const x of bays) {
    const f = facing(x, floor, bayFront, 180);
    const beam = (v0: number, v1: number, out = 0.05) => block(sink, white, f, [-bayHalf - out, bayHalf + out], [v0, v1], [0, out]);
    beam(8.54, 8.79);
    beam(5.77, 6.02, 0.075);
    beam(4.18, 4.37);
    for (const s of [-1, 1]) {
      board(sink, f, 1.79 * s, deck, 1.79 * s, 8.54, 0.16);
      // Crossed boards beside the balcony door.
      board(sink, f, 0.86 * s, 4.4, 1.7 * s, 5.76);
      board(sink, f, 1.7 * s, 4.4, 0.86 * s, 5.76);
      if (sink.far) continue;
      board(sink, f, 0.86 * s, deck, 0.86 * s, 5.77, 0.13);
      board(sink, f, 0.87 * s, 6.02, 0.87 * s, 8.54, 0.13);
      for (const [y, tip] of [[6.06, 6.8], [8.5, 7.76]]) {
        board(sink, f, 0.97 * s, y, 1.33 * s, tip, 0.13);
        board(sink, f, 1.69 * s, y, 1.33 * s, tip, 0.13);
      }
      sink.face(white, [[1.33, 7.09], [1.26, 7.25], [1.33, 7.41], [1.4, 7.25]].map(([u, v]) => f.at(s * u, v, 0.05)), f.out);
      // Two square cells under the window, each with a diamond of boards.
      for (const [u, v] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) board(sink, f, s * (0.42 + u * 0.36), 6.49, s * 0.42, 6.49 + v * 0.42, 0.13);
    }
    if (sink.far) continue;
    board(sink, f, 0, 6.02, 0, 6.95, 0.13);
    board(sink, f, -0.93, 6.93, 0.93, 6.93, 0.1);
    for (let i = -3; i <= 3; i++) board(sink, f, i * 0.48, 8.79, i * 0.48, bayPeak - 0.12 - Math.abs(i * 0.48) * slope, 0.13);
    // The short returns between the bay and the wall behind it.
    for (const s of [-1, 1]) {
      const g = facing(x + s * bayHalf, floor, bayFront, s > 0 ? 90 : 270), to = s * (south - bayFront);
      board(sink, g, -to * 0.07 / 0.54 * -1, deck, to * 0.07 / 0.54, bayEave - 0.16, 0.14);
      board(sink, g, to * 0.87, deck, to * 0.87, bayEave - 0.16, 0.14);
      for (const [v, wide] of [[8.665, 0.25], [5.895, 0.25], [4.275, 0.19]]) board(sink, g, 0, v, to, v, wide, white, 0.05);
    }
  }
  if (sink.far) return;
  const upper = facing(center, floor, south + 0.1, 180);
  board(sink, upper, -3.85, 8.51, 3.85, 8.51, 0.1);
  for (const sign of [-1, 1]) for (let i = 0; i < 4; i++) board(sink, upper, sign * (0.83 + i * 0.38), brickTop, sign * (0.83 + i * 0.38), 8.46, 0.12);
  for (const [x, angle] of [[west, 270], [east, 90]]) {
    const f = facing(x, floor, endMiddle, angle), m = angle > 180 ? 1 : -1;
    board(sink, f, -4.05, 8.62, 4.05, 8.62, 0.2);
    // Windows cut the boards off. Each entry is a middle and half a width, over its trim.
    const taken = angle > 180 ? [[-2.77, 0.87], [0.07, 0.9], [2.93, 0.46]] : [[-2.85, 0.46], [0, 0.87], [2.15, 0.46]];
    for (let i = -12; i <= 12; i++) {
      const u = i * 0.45 + 0.03 * m, top = ridge - Math.abs(u) * mainSlope - 0.2;
      if (!taken.some(([at, half]) => Math.abs(u - at) < half + 0.03)) board(sink, f, u, brickTop, u, Math.min(8.52, top));
      if (top < 8.8) continue;
      if (Math.abs(u - 0.04 * m) > 0.86) board(sink, f, u, 8.72, u, top);
      else {
        board(sink, f, u, 8.72, u, 9.46);
        board(sink, f, u, 10.3, u, top);
      }
    }
  }
  for (const x of bays) {
    const f = facing(x, floor, north - 0.12, 0);
    board(sink, f, -bayHalf, 8.62, bayHalf, 8.62, 0.2);
    for (let i = -3; i <= 3; i++) board(sink, f, i * 0.48, 8.72, i * 0.48, bayPeak - 0.12 - Math.abs(i * 0.48) * slope, 0.13);
  }
};

// Scan points on the gables bend outward below the wall line: 18.82 m at 2.3 m from the ridge and 18.6 m at 2.75 m.
const flare: Flare = {
  half: bayHalf, thick: 0.16,
  line: [[0, floor + bayPeak, floor + bayPeak - 0.38], [1.87, floor + bayEave, 18.73], [2.3, 18.82, 18.38], [2.45, 18.75, 18.27], [2.75, 18.6, 18.25]],
};
const runBack = (x: number, end: "s" | "n") => (side: number, y: number) => {
  const [wall, way] = end === "s" ? [south, 1] : [north, -1];
  const main = wall - way * (y - floor - eave) / mainSlope;
  const low = wall + way * 0.1 - way * (y - floor - dormerEave) / Math.tan(dormerPitch * Math.PI / 180);
  // On the side toward the middle the dormer roof comes up first.
  const inward = Math.sign(bayMiddle - x) === side;
  return inward && way * low > way * main ? low : main;
};
const carpentry: Part[] = [
  ...bays.flatMap((x) => (["s", "n"] as const).map((faces) => flaredGable({ x, front: faces === "s" ? bayFront + 0.62 : north - 0.74, faces, flare, back: runBack(x, faces) }))),
  ...(["w", "e"] as const).flatMap((faces) => {
    const x = faces === "w" ? west - 0.51 : east + 0.51;
    return [rakeBoards({ x, z: endMiddle, faces, ridge: 21.85, foot: 21.85 - 6.48 * mainSlope, reach: 6.48, deep: 0.3 }), finial(x + (faces === "w" ? -0.05 : 0.05), 21.85, endMiddle, faces === "w" ? 270 : 90)];
  }),
  ...bays.flatMap((x) => [finial(x, floor + bayPeak, bayFront + 0.7, 180), finial(x, floor + bayPeak, north - 0.82, 0)]),
];
const pipes: Part[] = [
  downpipe({ x: center - 3.95, z: porchFront + 0.03, bearing: 180, top: 13.1, foot: 9.2, from: [0, 0.2, 13.4] }),
  downpipe({ x: west, z: south - 0.24, bearing: 270, top: 16.6, foot: 9, from: [1.0, 0.1, 17.1] }),
  ...[between[0] + 0.12, between[1] - 0.12].map((x) => downpipe({ x, z: south, bearing: 180, top: 18.2, foot: 13.6, from: [0, 0.72, 18.5] })),
];
const lights: Part[] = [
  ...[-1.6, 1.6].map((u) => floodlight(center + u, 18.42, south + 0.75)),
  floodlight(center - 6.35, 13.2, porchFront + 0.04), floodlight(center + 0.05, 13.16, porchFront + 0.04),
];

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

// The door is the left third of the sunroom's south windows, with a white panel below its glass. Pale stones cap the corner piers.
const sunroomDoor: Part = ({ sink }) => {
  const f = facing(-683.35, floor, -114.39, 180);
  block(sink, white, f, [-0.33, 0.33], [0, 0.72], [0, 0.09]);
  for (const z of [-114.39, -119.84]) block(sink, cap, facing(-681.02, floor, z, 180), [-0.55, 0.05], [2.6, 2.76], z > -115 ? [-0.5, 0.05] : [-0.05, 0.5], { back: true });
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
  // The creeper below 11.1 m belongs to the yard.
  const lintel = facing(center, floor, porchFront + 0.02, 180);
  for (let u = -4.3; u < 4.4; u += 0.36) if (Math.abs(u) > 0.5) vine(lintel, u, 3.1, 0.2 + random() * 0.36, 0.63);
  for (const u of [-4.32, 4.32]) vine(facing(center + u, floor, porchFront - 0.1, 180), 0, 2.95, 1.98, 0.74);
  const side = facing(-681, floor, -117.12, 90);
  for (const u of [-2.53, -1.29, 0, 1.29, 2.53]) vine(side, u, 3.1, 3.37, 0.43);
  for (let i = -6; i <= 6; i++) vine(side, i * 0.41, 0.68, 0.65 + random() * 0.48, 0.65);
  // On the east gable it fills the south end up to the roof and thins out toward the north.
  const gable = facing(east, floor, endMiddle, 90);
  for (const [u, top, long, wide] of [[-5.1, 7.6, 7.2, 0.7], [-4.45, 8.3, 4.7, 0.75], [-3.8, 8.7, 4.9, 0.65], [-2.1, 9.9, 5.4, 0.7], [-1.45, 10.3, 2, 0.6], [1.45, 10.3, 1.9, 0.6], [2.95, 9.2, 4.6, 0.7], [3.65, 8.7, 4.6, 0.7]]) vine(gable, u, top, long, wide);
  for (const u of [-7.72, -4.41, -0.76, 2.47]) vine(facing(center, floor, north - 0.03, 0), u, 6.88, 7.18, 0.82);
  sink.quiet = false;
  sink.tone = [1, 1, 1];
};

// Small brass letters on each door.
const doorNames = stairCenters.map((x) => letters({ text: "SIGMA NU", at: [x + 0.24, south - 0.14], faces: "s", y: floor + 1.78, high: 0.047, out: 0.016, finish: white, tone: [1.2, 0.87, 0.47] }));
const signs: Part[] = [
  ...[-6.1, 6.1].map((u) => plaque({ text: "SIGMA NU", at: [center + u, porchFront - 0.1], faces: "s", y: 12.79, wide: 1.2, high: 0.25 })),
  plaque({ text: "1043", at: [center - 0.05, porchFront - 0.1], faces: "s", y: 12.79, wide: 0.52, high: 0.23 }),
  crest({ at: [center - 0.08, south], faces: 180, y: 16.33, gap: 0.58, badge: true }),
  crest({ at: [-698.01, -126.24], faces: 0, y: floor + 0.93, gap: 0.12 }),
  crest({ at: [-681.01, -117.12], faces: 90, y: floor + deck + 0.27, gap: 0.48 }),
  ...["SIGMA NU", "FRATERNITY"].map((text, i) => plaque({ text, at: [-698.01, -126.24], faces: "n", y: floor + 2.31 - i * 0.49, wide: 1.9, high: 0.4 })),
  plates(center - 6.85, south, [12.07, 11.83]), ...doorNames,
];

const westDeckBeam = westDeck - 0.84, westDeckMiddle = -116.31;
export const sigmaNu = hallSite({
  name: "Sigma Nu", floor, walls: brick,
  masses: [
    main, dormer, rearDormer, ...bays.map(bay), ...bays.map(rearGable),
    ...(["w", "e"] as const).flatMap((side) => [cornerEave(side, "s"), cornerEave(side, "n")]), ...wings,
    chimney({ at: [-691.62, -119.54], size: [1.38, 0.88], foot: floor + 8.27, top: 22.48, style: "plain" }),
    chimney({ at: [-699.95, -115.58], size: [0.76, 0.64], foot: floor + 9.2, top: 22.86, style: "plain" }),
    chimney({ at: [-684.03, -112.82], size: [0.78, 0.78], foot: floor + 9.3, top: 22.41, style: "plain" }),
  ],
  parts: [
    porchBody(porch), glassScreen(porch), ...stairCenters.map((x) => frontStair(porch, x)), cellarLintels(porch, cellarGroups, 1.95, -0.17),
    railedDeck({ at: [center, porchFront - 0.1], bearing: 180, top: floor + deck, wide: 15.7, deep: porchFront - 0.1 - south, posts: railPosts, beam: 0.88, sides: porchFront - 0.1 - bayFront }),
    railedDeck({ at: [-704.45, westDeckMiddle], bearing: 270, top: westDeck, wide: 6.78, deep: west + 704.45, posts: [-3.14, -0.04, 3.14], beam: 0.84, sides: west + 704.45 }),
    railedDeck({ at: [-680.88, -117.12], bearing: 90, top: floor + deck, wide: 5.68, deep: -680.88 - east, posts: [-2.6, 2.6], beam: 0.62, sides: -680.88 - east }),
    ...[-119.32, -113.3].map((z) => deckPier(porch, -704.02, z, westDeckBeam, 9.65)),
    sunroomStair(porch, -683.17, -114.39), sunroomDoor, pergola, doorLights, timber, ...carpentry, ...pipes, ...lights, ...[-2.95, 2.95].map((u) => flagBracket(center + u, 16.45, south)),
    fireEscape, ...signs, ivy,
  ],
}, {
  footprints: [sigmaNuId, -2000942380], ownWalls: true,
  covers: [
    [center - 7.95, center + 7.95, south, porchFront + 0.1, floor + 2.49],
    [-704.72, -701.14, -110.75, -104.15, 11.59],
  ],
  rings: [mainBlock, sunroom, backWing].map((ring) => ring.map(([x, z]) => ({ x, z }))),
});
