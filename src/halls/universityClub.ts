import {
  beside, glassDoors, hallSite, loggia, punched, railing, row, serviceDoor, steps,
  type FaceSpec, type Mass, type Opening, type Part, type Pt, type Row, type ScanPlane,
} from "../kit/index.ts";
import { deck, parapet, slab, stack, stackHoles, under, type Stack } from "./parts/south.ts";

// University Club, 1938, by Charles Klauder: sandstone under red tile, two gabled wings round an arcaded court.
// Outline: survey, way 46371942. Roofs, chimneys and terrace: laser scan, 2020. Court side: photograph CLUB-calendar,
// camera solved to about 0.2 m. The right-hand wing stands behind a tree there and is built as the mirror of the left one.
// GUESS: the outer sides of both wings and the whole south-west side, which repeat the windows of the court.

// The house stands 35.75 degrees off the map. `u` runs along the court from the north-west wing to the south-east one,
// `w` runs from the lawn to the back.
const TURN = 35.75, c = Math.cos((TURN * Math.PI) / 180), s = Math.sin((TURN * Math.PI) / 180);
const at = (u: number, w: number): Pt => [u * c - w * s, u * s + w * c];
const plan = (u0: number, u1: number, w0: number, w1: number): Pt[] => [at(u0, w0), at(u1, w0), at(u1, w1), at(u0, w1)];
const plane = (u: number, y: number, w: number, slope: number, fall: number): ScanPlane => [at(u, w)[0], y, at(u, w)[1], slope, fall + TURN];
const N = TURN;
const on = (...p: (readonly [number, number])[]) => beside(...p.map(([u, w]) => at(u, w)));

const ground = 6.36; // the arcade and the court
const upper = 11.05, mainSill = 8.12;

const white = "limestone";
const trim = { finish: "limestone", wide: 0.15, out: 0.02 } as const;
const sash = (w: number, h: number, cols: number, lights: readonly [number, number]): Opening =>
  punched({ w, h, deep: 0.2, cols, stone: 0.08, stoneFinish: white, surround: trim, sill: { finish: "limestone", high: 0.13, horn: 0.15, out: 0.05 }, fill: { kind: "sash", frame: 0.06, finish: white, lights } });
const window = sash(1.22, 1.35, 2, [1, 3]), slim = sash(0.72, 1.3, 1, [2, 3]), attic = sash(0.45, 0.62, 1, [1, 1]), low = sash(1.22, 1.3, 2, [1, 3]);
const casements = sash(2.25, 1.2, 3, [2, 3]);
/** A pair of glazed white doors with small lights over them. */
const french: Opening = { w: 1.25, h: 2.65, deep: 0.14, cols: 2, stone: 0.08, stoneFinish: white, sill: null, surround: { finish: "limestone", wide: 0.12, out: 0.02 }, fill: { kind: "sash", frame: 0.07, finish: white, lights: [1, 4], transom: 0.6 } };

const tile = { over: 0.42, overRake: 0.1, edge: "limestone", soffit: "wood", thick: 0.14 } as const;
const plain = { ...tile, over: 0.2, gutter: null } as const;

/** The upper windows of a wing, and the same places one and two storeys down where the ground allows. */
const storeys = (up: (readonly [number, number])[], main = up, base: (readonly [number, number])[] = []): Row[] => [
  row(upper, on(...up), window), row(mainSill, on(...main), window), ...(base.length ? [row(4.95, on(...base), low)] : []),
];

const stacks: Stack[] = [
  { at: at(214.5, 283.2), size: [2.9, 2.3], foot: 13, top: 17.7, openings: [3, 2], hole: 0.55, round: true, turn: TURN },
  { at: at(242, 283.2), size: [3.1, 2.5], foot: 13, top: 17.7, openings: [3, 2], hole: 0.55, round: true, turn: TURN },
];
/** A narrow porch between a wing and the court: an arch to the lawn under a strip of tile, the long side open. */
const porch = (name: string, u0: number, u1: number, side: 1 | 3, wing: number): Mass[] => {
  const mid = (u0 + u1) / 2, door: Opening = { w: 1.0, h: 2.15, head: "round", rise: 0.5, deep: 0.1, cols: 1, sill: null, surround: { finish: "limestone", wide: 0.1, out: 0.02 }, fill: { kind: "sash", frame: 0.08, finish: white, lights: [2, 3] } };
  return [
    under(`${name} front`, plan(u0, u1, 273.8, 274.6), [plane(mid, 9.95, 274.1, 17, 0)], {
      edges: { ...plain, over: 0.24, overRake: 0.05, edge: "clay", thick: 0.1 },
      faces: [{ on: 0, rows: [row(ground, on([mid, 273.8]), loggia({ w: 1.34, h: 2.5, bays: 1, columns: null, head: "round", rise: 0.67, deep: 0.62, room: { walls: "sandstone", ceiling: "limestone", floor: "sandstoneRose", back: [{ at: 0.67, put: door }] } }))] }],
    }),
    under(name, plan(u0, u1, 274.5, 279.5), [plane(wing, 9.85, 277, 19.5, side === 1 ? 90 : 270)], {
      edges: { ...plain, over: 0.3, overRake: 0, edge: "clay", thick: 0.1 },
      faces: [{ on: side, rows: [row(ground, (l) => [l / 2 + (side === 1 ? 0.15 : -0.15)], loggia({ w: 2.05, h: 2.55, bays: 2, pier: 0.24, columns: null, deep: 1.05, room: { walls: "sandstone", ceiling: "wood", floor: "sandstoneRose" } }))] }],
    }),
  ];
};

const court: FaceSpec = { on: 0, rows: [row(ground, (l) => [l / 2], loggia({
  w: 2.45, h: 2.98, bays: 5, pier: 1.09, columns: null, head: "round", rise: 1.225, deep: 2.35,
  room: {
    walls: "sandstone", ceiling: "limestone", floor: "sandstoneRose",
    back: [
      ...[1.5, 5.2, 11.9, 15.4].map((x) => ({ at: x, put: french })),
      { at: 8.3, put: glassDoors({ w: 1.8, h: 2.5, surround: { finish: "limestone", wide: 0.25, out: 0.03 }, doors: { leaves: 2, leaf: 2.15, finish: "wood" } }) },
    ],
  },
}))] };

const mid = [1.55, 5.15, 8.75, 12.25, 15.7];
const wingNW = [plane(211.48, 14.2, 281.04, 21.1, 270), plane(217.3, 14.91, 283.92, 21.1, 90)], wingSE = [plane(244.68, 14.07, 285.51, 21.3, 90), plane(238.46, 14.93, 284.14, 21.4, 270)];
/** Tall window with a stone case on the main floor of a wing. */
const tall = { ...french, h: 2.2, surround: { finish: "limestone", wide: 0.45, head: 0.62, out: 0.04 } } as Opening;
const masses: Mass[] = [
  under("arcade", plan(219.6, 236.65, 279.5, 282.6), [plane(227.94, 10.29, 280.8, 16.6, 0)], { edges: { ...tile, over: 0.3, overRake: 0 }, faces: [court] }),
  under("main range", plan(216.5, 239.5, 282.2, 295.32), [plane(228.7, 14.04, 286.06, 21.5, 0), plane(227.96, 14.09, 291.92, 21.5, 180)], {
    edges: tile,
    faces: [
      { on: 0, rows: [row(upper, on(...mid.map((x) => [236.6 - x, 282.2] as const)), casements)] },
      { on: 2, rows: [
        row(upper, on(...mid.map((x) => [236.6 - x, 295.32] as const)), casements), row(7.95, on(...[0, 1, 3, 4].map((i) => [236.6 - mid[i], 295.32] as const)), casements),
        row(7.05, on([227.9, 295.32]), glassDoors({ w: 1.8, h: 2.6, doors: { leaves: 2, leaf: 2.15, finish: "wood" } })),
      ] },
    ],
  }),

  under("north-west gable", plan(209.2, 218.05, 274.1, 281), [plane(211.48, 14.2, 281.04, 21.1, 270), plane(215, 13.99, 276.72, 21.2, 90)], {
    edges: tile,
    faces: [
      { on: 0, rows: [row(13.2, on([213.35, 274.1]), attic), ...storeys([[210.9, 274.1], [213.9, 274.1]], [[210.9, 274.1]], [[210.9, 274.1], [213.9, 274.1]]), row(7.42, on([214.4, 274.1]), tall)] },
      { on: 1, rows: [row(10.95, on([218.05, 275.2], [218.05, 277.6]), slim)] },
    ],
  }),
  under("north-west wing", plan(207.6, 219.6, 279.9, 295.35), wingNW, {
    edges: tile,
    faces: [
      { on: 0, rows: [row(14.2, on([215.3, 279.9]), attic)] }, { on: 1, rows: [row(10.95, on([219.6, 281.1]), slim)] },
      { on: 2, rows: [row(upper, on([218.4, 295.35]), slim)] },
      { on: 3, rows: storeys([[207.6, 282]], undefined, [[207.6, 282]]) },
    ],
  }),
  under("north-west corner", plan(207.6, 211, 276.1, 281), [wingNW[0]], { edges: tile, faces: [{ on: 3, rows: storeys([[207.6, 278.2]], undefined, [[207.6, 278.2]]) }] }),
  under("north-west cross gable", plan(207.0, 213, 283.8, 290.2), [plane(210.3, 14.1, 286.75, 20.7, 0), plane(207.62, 13.48, 288.6, 20.7, 180)], {
    edges: tile, faces: [{ on: 3, rows: storeys([[207, 285.6], [207, 288.4]], undefined, [[207, 285.6]]) }],
  }),
  under("north-west back", plan(207.57, 217.25, 290.5, 297.24), [plane(211.48, 14.2, 281.04, 21.1, 270), plane(215, 13.99, 276.72, 21.2, 90)], {
    edges: tile, faces: [{ on: 2, rows: [row(13.2, on([213.3, 297.24]), attic), ...storeys([[209.8, 297.24], [212.4, 297.24], [215, 297.24]])] }, { on: 3, rows: storeys([[207.57, 295]]) }],
  }),

  under("south-east gable", plan(238.35, 247.2, 274.02, 281), [plane(244.68, 14.07, 285.51, 21.3, 90), plane(240.87, 14.05, 276.41, 21.3, 270)], {
    edges: tile,
    faces: [
      { on: 0, rows: [row(13.25, on([242.85, 274.02]), attic), ...storeys([[244.15, 274.02], [241.45, 274.02]], [[244.15, 274.02]]), row(7.42, on([241.4, 274.02]), tall)] },
      { on: 3, rows: [row(10.95, on([238.35, 275.2], [238.35, 277.6]), slim)] },
    ],
  }),
  under("south-east wing", plan(236.65, 248.57, 279.9, 295.32), wingSE, {
    edges: tile,
    faces: [
      { on: 0, rows: [row(14.2, on([240.5, 279.9]), attic)] }, { on: 3, rows: [row(10.95, on([236.65, 281.1]), slim)] },
      { on: 2, rows: [row(upper, on([237.6, 295.32]), slim)] },
      { on: 1, rows: storeys([[248.57, 282], [248.57, 292.4]], undefined, [[248.57, 282]]) },
    ],
  }),
  under("south-east corner", plan(245.5, 248.6, 276.1, 281), [wingSE[0]], { edges: tile, faces: [{ on: 1, rows: storeys([[248.6, 278.2]], undefined, [[248.6, 278.2]]) }] }),
  under("south-east cross gable", plan(243, 249.9, 284.0, 290.4), [plane(248.32, 14.17, 286.95, 20.4, 0), plane(248.32, 13.56, 288.63, 20.2, 180)], {
    edges: tile, faces: [{ on: 1, rows: storeys([[249.9, 285.8], [249.9, 288.6]], undefined, [[249.9, 285.8]]) }],
  }),
  under("south-east back", plan(238.56, 248.54, 290.5, 297.66), [plane(244.68, 14.07, 285.51, 21.3, 90), plane(240.87, 14.05, 276.41, 21.3, 270)], {
    edges: tile, faces: [{ on: 2, rows: [row(13.2, on([243.2, 297.66]), attic), ...storeys([[240.6, 297.66], [243.4, 297.66], [246.2, 297.66]])] }, { on: 1, rows: [row(upper, on([248.54, 295.4]), window), row(7.05, on([248.54, 295.4]), serviceDoor())] }],
  }),
  ...porch("north-west porch", 218.0, 219.72, 1, 218.05), ...porch("south-east porch", 236.53, 238.4, 3, 238.35),
  ...stacks.map(stack),
];

const p3 = (u: number, y: number, w: number): readonly [number, number, number] => [at(u, w)[0], y, at(u, w)[1]];
const patch = (y: number, ...ring: (readonly [number, number])[]) => ring.map(([u, w]) => p3(u, y, w));
const landing = 4.95, lean = 17;
const flags = "sandstoneRose";
/** The court, and two flights that come down along its wall to one landing on the lawn. */
const terrace: Part[] = [
  deck({ patches: [
    patch(ground - 0.03, [217.6, 274.4], [217.6, 272.2], [221.3, 272.4], [235.1, 272.4], [238.8, 272.2], [238.8, 274.4], [236.65, 274.4], [236.65, 279.6], [219.6, 279.6], [219.6, 274.4]),
    patch(ground - 0.03, [221.3, 272.45], [224.8, 270.4], [231.4, 270.4], [235.1, 272.45]),
    patch(ground - 0.03, [217.6, 272.25], [219.2, 271.3], [221.6, 270.3], [222.3, 272], [221.3, 272.45]), patch(ground - 0.03, [238.8, 272.25], [235.1, 272.45], [234, 272], [234.7, 270.3], [237.2, 271.3]),
    patch(landing, [225.4, 268.3], [230.8, 268.3], [230.8, 270.3], [225.4, 270.3]),
  ], finish: flags }),
  parapet({ path: [p3(221.4, 6.96, 272.5), p3(224.8, 6.98, 270.3), p3(231.4, 6.98, 270.3), p3(235, 6.96, 272.5)], thick: 0.42, foot: 4, cap: flags }),
  parapet({ path: [p3(225.4, 5.6, 268.35), p3(222.6, 6.15, 269.0), p3(219, 6.95, 271.0), p3(217.2, 6.95, 271.6), p3(217.2, 6.95, 273.9)], thick: 0.42, foot: 3.9, cap: flags }),
  parapet({ path: [p3(230.8, 5.6, 268.35), p3(233.6, 6.15, 269.0), p3(237.4, 6.95, 271.0), p3(239.2, 6.95, 271.6), p3(239.2, 6.95, 273.9)], thick: 0.42, foot: 3.9, cap: flags }),
  steps({ at: at(221.75, 270.95), faces: 90 - lean + TURN, wide: 1.75, top: ground - 0.03, bottom: landing, landing: 0.05, tread: 0.46, finish: flags, cheeks: null, rails: null }),
  steps({ at: at(234.45, 270.95), faces: 270 + lean + TURN, wide: 1.75, top: ground - 0.03, bottom: landing, landing: 0.05, tread: 0.46, finish: flags, cheeks: null, rails: null }),
  steps({ at: at(228.1, 268.3), faces: N, wide: 5, top: landing, bottom: 4.42, landing: 0.02, tread: 0.36, finish: flags, cheeks: null, rails: null }),
];

/** Iron balconies at the tall windows of the wings. */
const balconies: Part[] = [214.4, 241.4].flatMap((u) => {
  const w = 274.06, y = 7.32;
  return [
    slab({ at: at(u, w), faces: N, wide: 2.3, y: [y - 0.14, y], deep: 0.6, finish: "limestone" }),
    railing({ path: [p3(u - 1.08, y, w), p3(u - 1.08, y, w - 0.52), p3(u + 1.08, y, w - 0.52), p3(u + 1.08, y, w)], high: 0.9, finish: "black" }),
  ];
});

export const universityClub = hallSite(
  { name: "University Club", floor: 0, walls: "sandstone", masses, parts: [stackHoles(stacks), ...terrace, ...balconies] },
  { footprints: ["University Club"] },
);
