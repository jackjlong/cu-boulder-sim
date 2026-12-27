import {
  arc, arched, balcony, beside, block, blocks, box, curtain, facing, flat, gable, glassDoors, lamp, open, paired, panel, plant, punched, row, scanned, serviceDoor, steps, storefront, turnedShaft, vent, wall,
  type Base, type Edges, type FaceSpec, type Finish, type Mass, type Opening, type Part, type Pt, type Row, type ScanPlane,
} from "../kit/index.ts";
import { openHall } from "./parts/housing.ts";

// Center for Community, 2010. Four wings with pent roofs round a core of four long gables, a campanile where the north-east wing
// meets the core, two round bays on the east court and a round pergola at the end of that wing.
// Outline: survey way/81175983, moved to the scan where the two differ (the survey draws the terrace in the south-east as wall).
// Roofs: laser scan, 2020. Windows: photographs C4C-c4c-2025a to 2025d, C4C-plaza-front and C4C-c4c-2015, five cameras solved.
// 2025d (south and east) fits within 7 pixels and its storeys agree with the others within 0.3 m. The west court and the north
// side of the north-west wing are in no photograph and follow the east side. GUESS.

/** Long thin rose slabs with a few cream ones. Photograph in the sun: green 0.63 and blue 0.51 of red. */
const slabs = blocks({
  high: 0.085, long: 0.5, gap: 0.009, rough: 0.8, vary: 0.17, broken: true, joint: [0.15, 0.095, 0.08],
  mix: [{ color: [0.43, 0.24, 0.175], share: 5 }, { color: [0.31, 0.165, 0.125], share: 2.5 }, { color: [0.51, 0.35, 0.255], share: 1.4 }, { color: [0.65, 0.545, 0.45], share: 0.8 }],
});
/** Smooth rose panels under the windows and along the terrace. Same photograph: green 0.53 and blue 0.39 of red. */
const rose = blocks({ high: 0.62, long: 1.1, gap: 0.006, rough: 0.05, vary: 0.08, joint: [0.18, 0.1, 0.08], mix: [{ color: [0.38, 0.2, 0.145], share: 3 }, { color: [0.33, 0.17, 0.12], share: 2 }] });
const floor = -2.5; // scan: the plaza at the north door and the west court
const up = (y: number) => y - floor;
const edges: Edges = { over: 0.42, overRake: 0.14, thick: 0.2, edge: "black", gutter: "black", caps: "clay" };
/** Window sills of the four storeys. Photographs. */
const S0 = -6.4, S1 = -1.6, S2 = 3.2, S3 = 7.55;
const framed = { wide: 0.15, out: 0.03 };
const sash = { lights: [2, 3] as const, finish: "black" as const };
/** Two lights in a limestone frame, and the same without a frame in the storey set back behind the pent roofs. */
const pair = (h = 1.55, w = 1.72): Opening => paired({ w, h, stone: 0.17, surround: { ...framed, foot: true }, sash });
const bare = (h = 1.45): Opening => paired({ w: 1.75, h, stone: 0.17, stoneFinish: slabs, surround: null, sash });
const one = (h = 1.55, w = 0.72): Opening => punched({ w, h, surround: framed, sash });
/** The wide window in the end gables, of two double lights and a single one. */
const gableRow = (w = 5.7, h = 1.7): Opening => paired({ w, h, cols: [2.3, 2.1, 1.15], stone: 0.2, surround: { wide: 0.2, out: 0.03, foot: true }, sash: { lights: [4, 3], finish: "black" } });
const round = (w: number, h: number, lights: readonly [number, number] = [3, 4]): Opening => arched({ w, h, surround: { wide: 0.18, out: 0.04 }, sash: { lights, hung: false, finish: "black" } });
const louvre = vent({ w: 1.5, h: 1.45, deep: 0.35 }), slot = vent({ w: 0.75, h: 1.7, head: "round" });
const bronze = (w: number, h: number): Opening => punched({ w, h, deep: 0.12, surround: { ...framed, foot: true }, sill: null, fill: { kind: "blind", finish: "metal", panel: true } });

const xs = (z: number, ...at: number[]) => beside(...at.map((x): Pt => [x, z])), zs = (x: number, ...at: number[]) => beside(...at.map((z): Pt => [x, z]));
const R = (y: number, at: ReturnType<typeof beside>, put: Opening): Row => row(up(y), at, put);
const near = (r: Row): Row => ({ ...r, far: false });
const same = (r: Row): Row => r;
const none: FaceSpec = { on: "all", rows: [] };
type Way = "n" | "e" | "s" | "w";
const rows = (on: Way | number, ...r: Row[]): FaceSpec => ({ on: on as FaceSpec["on"], rows: r });
const mass = (name: string, outline: readonly Pt[], planes: readonly ScanPlane[], faces: FaceSpec[] = [], more: Partial<Mass> = {}, look: Edges = {}): Mass => ({ name, outline, roof: scanned(planes, { ...edges, ...look }), faces: [none, ...faces], ...more });

// Slopes shared by several masses. Scan, each within 0.1 m.
const core = { w: [481.36, 11.63, 0, 22.1, 270], nwE: [487.13, 11.8, 0, 22.2, 90], swE: [487.13, 11.57, 0, 22.2, 90], eW: [515.2, 10.55, 0, 22.2, 270], e: [523.23, 11.72, 0, 22.1, 90] } satisfies Record<string, ScanPlane>;
const ne = { n: [0, 7.81, 449.63, 22.5, 0], s: [0, 8.02, 459.77, 22.3, 180], end: [0, 7.92, 454.58, 22.6, 0] } satisfies Record<string, ScanPlane>;
const nw = { n: [0, 7.43, 448.45, 22.3, 0], s: [0, 7.67, 460.39, 22, 180], end: [0, 7.83, 453.91, 22.3, 0] } satisfies Record<string, ScanPlane>;
const se = { n: [0, 8.06, 491.35, 22.4, 0], s: [0, 7.93, 501.05, 22.3, 180], bay: [0, 7.75, 497, 22.6, 180] } satisfies Record<string, ScanPlane>;
const sw = { n: [0, 7.95, 490.84, 22.3, 0], s: [0, 7.83, 501.18, 22.1, 180], bay: [0, 7.84, 496.55, 22.2, 180] } satisfies Record<string, ScanPlane>;

/** One of the four long gables on the core. `louvres` are z on its outer side. */
function attic(name: string, x: number, z0: number, z1: number, out: "e" | "w", louvres: number[]): Mass {
  const face = x + (out === "e" ? 4.2 : -4.2);
  return {
    name, outline: box(x - 4.2, x + 4.2, z0, z1), foot: 10.4,
    roof: gable({ eave: 14.93, ridge: 16.62, along: "n", ...edges, over: 0.3 }),
    faces: [none, rows(out, (out === "e" ? same : near)(R(12.87, zs(face, ...louvres), louvre))), ...(["n", "s"] as const).map((on) => rows(on, near(R(12.75, xs(on === "n" ? z0 : z1, x), slot))))],
  };
}
/** The small ridge turrets, with three round-headed openings on the long sides and a slot on the short ones. */
function turret(name: string, x: number, z: number, wide: number, long: number, peak: number): Mass {
  const [a, b, c, d] = [x - wide / 2, x + wide / 2, z - long / 2, z + long / 2], hole = vent({ w: 0.62, h: 1.25, head: "round" }), slit = vent({ w: 0.4, h: 1.0 });
  return {
    name, outline: box(a, b, c, d), foot: 6.8, roof: gable({ eave: peak - 0.75, ridge: peak, along: "n", ...edges, over: 0.25, thick: 0.14 }),
    faces: [none, rows("e", near(R(peak - 2.35, zs(b, z - 0.92, z, z + 0.92), hole))), rows("w", near(R(peak - 2.35, zs(a, z - 0.92, z, z + 0.92), hole))), ...(["n", "s"] as const).map((on) => rows(on, near(R(peak - 2.1, xs(on === "n" ? c : d, x), slit))))],
  };
}
/** A round bay on the east court: limestone foot and head, glass all round under the head. */
function bay(name: string, z: number): Mass {
  const r = 2.95, n = 5, ring = arc(528.7, z, r, 0, 180, n);
  const glass = curtain({ w: 1.55, h: 2.0, deep: 0.14, cols: 2, rows: 1, stone: 0.05, surround: null, fill: { kind: "sash", lights: [2, 3], finish: "black" } });
  const at = (i: number): Pt => [(ring[i][0] + ring[i + 1][0]) / 2, (ring[i][1] + ring[i + 1][1]) / 2];
  return {
    name, outline: [[527.4, z - r], ...ring, [527.4, z + r]], roof: flat({ y: 5.85, parapet: 0.6, coping: "limestone", copingOut: 0.06 }),
    bases: [{ to: up(-4), finish: "limestone", out: 0.03 }, { to: up(2.02), finish: slabs }, { to: up(7), finish: "limestone" }],
    bands: [{ y: up(2.02), high: 0.14, out: 0.07 }, { y: up(4.32), high: 0.12, out: 0.06 }, { y: up(5.6), high: 0.16, out: 0.08 }],
    faces: [none, ...ring.slice(0, n).map((_, i) => rows(i + 1, R(2.2, beside(at(i)), glass), ...(i % 2 ? [near(R(-1.75, beside(at(i)), punched({ w: 0.42, h: 0.42, surround: null }))), R(-6.15, beside(at(i)), punched({ w: 0.95, h: 1.85, surround: null, sash }))] : [])))],
  };
}

/** Pent wall of the east court. Photographs: three two-storey arches with carved panels, a narrow bay at each end, a glass storey over them. */
const court = 475.85;
const bigArch = (z: readonly number[], x: number): Row[] => [
  R(-2.35, zs(x, ...z), round(1.72, 2.95)), near(R(-4.28, zs(x, ...z), bronze(1.72, 1.85))), R(-6.3, zs(x, ...z), punched({ w: 1.72, h: 1.95, surround: { ...framed, foot: true }, sash: { lights: [4, 4], finish: "black" } })),
];
const narrowBay = (z: readonly number[], x: number): Row[] => [R(-2.35, zs(x, ...z), one(1.95, 0.76)), near(R(-4.28, zs(x, ...z), bronze(0.76, 1.85))), near(R(-6.3, zs(x, ...z), one(1.95, 0.76)))];
// Between the round bays, which would hide its ends.
const strip = curtain({ w: 10.9, h: 2.05, deep: 0.16, cols: [0.8, 1.9, 0.8, 1.9, 0.8, 1.9, 0.8], rows: 1, stone: 0.17, stoneFinish: "limestone", surround: null, fill: { kind: "sash", lights: [2, 3], finish: "black" } });
const upperZ = [482.45, 479.3, 476.15, 473, 469.85, 466.65];

/** Photographs: tall bays of the north front, doors under a bronze panel under glass. */
const entry = [499.5, 502.5, 505.5], NW = 447.05;
const stoneFoot: Base[] = [{ to: up(-2.35), finish: slabs }, { to: up(-1.62), finish: rose }];

/** The terraces, and the parapets on their open sides. West of the wing a passage 2 m wide leads up to them, between its wall and a cover over the drive that is not drawn. */
const southEast: Pt[] = [[516.5, 503.9], [544.2, 503.9], [544.2, 499], [548.7, 499], [548.7, 515.4], [519, 515.4], [516.5, 507.9]];
const southWest: Pt[] = [[462.4, 500.9], [464.9, 500.9], [464.9, 503.4], [491.3, 503.4], [491.3, 511.6], [462.4, 511.6]];
const guards: { from: Pt; to: Pt; top: number; cap: Finish; finish: Finish }[] = [
  ...([[[548.45, 499.4], [548.45, 515.4]], [[548.7, 515.15], [519, 515.15]], [[519.2, 515.32], [516.7, 507.82]]] as [Pt, Pt][]).map(([from, to]) => ({ from, to, top: -1.35, cap: rose, finish: rose })),
  { from: [516.7, 507.65], to: [491.3, 507.65], top: -1.4, cap: "limestone", finish: slabs },
  ...([[[491.05, 507.9], [491.05, 511.6]], [[491.3, 511.35], [462.4, 511.35]], [[462.65, 511.6], [462.65, 500.9]]] as [Pt, Pt][]).map(([from, to]) => ({ from, to, top: -1.25, cap: "limestone" as const, finish: "concrete" as const })), // the west side is a GUESS
];
const terraces: Part[] = [
  ...guards.map((g): Part => (o) => wall({ ...g, cap: o.sink.far ? null : g.cap, thick: 0.5, foot: -2.5 })(o)),
  ({ sink, step }) => {
    const decks: [Pt[], number][] = [
      [[[516.5, 503.9], [544.2, 503.9], [544.2, 515.4], [519, 515.4], [516.5, 507.9]], -2.05], [box(544.2, 548.7, 499, 515.4), -2.05],
      [box(491.3, 516.5, 503.5, 507.9), -2.2], [box(462.4, 464.9, 500.9, 503.4), -2.45], [box(462.4, 491.3, 503.4, 511.6), -2.45],
    ];
    for (const [deck, y] of decks) {
      sink.face("concrete", deck.map(([x, z]) => [x, y, z]), [0, 1, 0]);
      step(deck, () => y);
    }
  },
];
/** The parapets stop the camera too, because the ground outside them is up to 6 m lower. */
const guardRings = guards.map(({ from: [x0, z0], to: [x1, z1] }) => {
  const long = Math.hypot(x1 - x0, z1 - z0), u = ((z1 - z0) / long) * 0.25, v = (-(x1 - x0) / long) * 0.25;
  return [[x0 - u, z0 - v], [x1 - u, z1 - v], [x1 + u, z1 + v], [x0 + u, z0 + v]].map(([x, z]) => ({ x, z }));
});

const masses: Mass[] = [
  // The long west and east ranges of the core, in three lengths each. Their middles are one slope that stops at the flat roof.
  mass("north-west range", box(478.6, 490, 446, 465.4), [core.w, core.nwE], [
    rows("n", R(7.2, xs(446, 484.7), gableRow(3.9, 1.75))), rows("e", near(R(7.9, zs(490, 447.8), bare(0.75)))), rows("w", near(R(S3, zs(478.6, 464.3), one(1.45)))),
  ]),
  mass("west range", box(480.2, 484.6, 465.4, 484.55), [core.w], [rows("w", R(7.35, zs(480.2, ...upperZ), bare()))]),
  mass("south-west range", box(478.6, 490, 484.55, 505.1), [core.w, core.swE], [
    rows("s", R(S3, xs(505.1, 481, 487.2), pair(1.5)), R(S3, xs(505.1, 484.1), round(1.6, 2.35)), R(S2, xs(505.1, 481, 484.1, 487.2), pair()), near(R(S1, xs(505.1, 481, 484.1), pair(1.8))), near(R(0.95, xs(505.1, 487.2), panel({ w: 1.9, h: 2, fill: { kind: "blind", finish: rose, panel: true } })))),
    rows("e", near(R(S3, zs(490, 503.4), bare()))),
  ]),
  mass("north-east range", [[515.2, 446], [526.2, 446], [526.2, 452], [525.1, 452], [525.1, 465.4], [515.2, 465.4]], [core.eW, core.e], [
    rows(0, R(7.2, xs(446, 520.75), gableRow(3.9, 1.75))), rows(1, near(R(7.1, zs(526.2, 447.6), one(1.55, 0.75)))), rows(3, near(R(7.35, zs(525.1, 463.95), punched({ w: 0.85, h: 1.45, surround: null, sash })))), rows(5, near(R(7.9, zs(515.2, 447.8), bare(0.75)))),
  ]),
  mass("east range", box(520.6, 525.1, 465.4, 484.55), [core.e], [rows("e", R(7.35, zs(525.1, ...upperZ), bare()))]),
  mass("south-east range", [[515.2, 484.55], [525.1, 484.55], [525.1, 488.75], [526.2, 488.75], [526.2, 505.1], [515.2, 505.1]], [core.eW, core.e], [
    rows(4, R(S3, xs(505.1, 517.7, 523.8), pair(1.5)), R(S3, xs(505.1, 520.75), round(1.6, 2.35)), R(S2, xs(505.1, 517.7, 520.75, 523.8), pair()), near(R(S1, xs(505.1, 520.75, 523.8), pair(1.8))), near(R(0.95, xs(505.1, 517.7), panel({ w: 1.9, h: 2, fill: { kind: "blind", finish: rose, panel: true } })))),
    rows(1, R(7.35, zs(525.1, 485.6), bare())), rows(5, near(R(S3, zs(515.2, 503.4), bare()))),
  ]),
  attic("north-west gable", 488, 448.75, 466.35, "w", [463.1, 460.5, 457.9, 455.3, 452.7, 450.1]), // louvres GUESS, as on the east side
  attic("south-west gable", 488, 485.05, 502.85, "w", [488.1, 490.7, 493.3, 495.9, 498.5, 501.1]),
  attic("north-east gable", 517.5, 448.75, 466.35, "e", [463.1, 460.5]),
  attic("south-east gable", 517.5, 485.05, 502.85, "e", [488.1, 490.7, 493.3, 495.9, 498.5, 501.1]),
  // Between the ranges.
  mass("north middle", box(490, 515.2, 449.5, 455.3), [[0, 12.11, 451.63, 22, 0]], [rows("n", near(R(7.95, xs(449.5, 496.5, ...entry, 508.5), paired({ w: 1.45, h: 0.8, stone: 0.17, stoneFinish: slabs, surround: null, sash: { lights: [2, 1], finish: "black" } }))))]),
  mass("south middle", box(490, 515.2, 495.3, 501.35), [[0, 12.47, 498.28, 22, 180]], [rows("s", R(S3, xs(501.35, 496.4, 499.45, 502.5, 505.55, 508.6), bare()))]),
  { name: "entrance block", outline: box(490, 515.2, NW, 449.5), roof: flat({ y: 6.9, parapet: 0.6, coping: "limestone" }), faces: [none, rows("n",
    R(2.3, xs(NW, ...entry), round(1.55, 2.3, [3, 3])), near(R(0.72, xs(NW, ...entry), bronze(1.55, 1.42))), R(floor, xs(NW, ...entry), glassDoors({ w: 1.55, h: 3.1, deep: 0.2, surround: { ...framed, foot: true }, doors: { leaves: 2, leaf: 2.2 } })),
    near(R(3.0, xs(NW, 496.5, 508.5), round(1.6, 1.7, [3, 2]))),
    R(3.0, xs(NW, 492.5), one(1.45, 1.4)), near(R(0.6, xs(NW, 492.5), bronze(1.4, 2.25))), R(floor, xs(NW, 492.5), storefront({ w: 1.4, h: 2.95, cols: 2, surround: { ...framed, foot: true } })),
  )] },
  mass("south aisle", box(490, 515.2, 501.35, 503.75), [[0, 6.57, 503.03, 20.1, 180]], [rows("s",
    R(S2, xs(503.75, 493.35, 511.65), pair()), near(R(S2, xs(503.75, 491), one())),
    R(2.35, xs(503.75, 496.4, 499.45, 502.5, 505.55, 508.6), pair(2.4)),
    near(R(-2.1, xs(503.75, 496.4, 499.45, 502.5, 505.55, 508.6), curtain({ w: 1.72, h: 4.2, deep: 0.2, cols: 2, rows: [2.4, 1.8], stone: 0.07, stoneFinish: "black", surround: { ...framed, foot: true } }))),
  )]),
  { name: "north light", outline: box(497.35, 508.25, 452.65, 467.8), foot: 10.4, roof: gable({ eave: 14.55, ridge: 16.6, along: "n", ...edges, over: 0.3 }), faces: [none, rows("n", R(12.5, xs(452.65, 501.0, 502.8, 504.6), vent({ w: 1.0, h: 1.75, head: "round" })))] },
  { name: "atrium", outline: box(497.35, 508.25, 470.25, 482.4), foot: 10.4, roof: gable({ eave: 14.55, ridge: 16.6, along: "n", ...edges, over: 0.3 }), faces: [none,
    // Clerestory lights over the atrium, known from the inside only: architects' photograph C4C_Atrium_7592. Square heads are a simplification.
    rows("s", R(11.45, xs(482.4, 500.3, 504.7), curtain({ w: 3.5, h: 2.1, deep: 0.12, cols: 4, rows: 1, stone: 0.06, stoneFinish: "black", surround: null, fill: { kind: "sash", lights: [1, 2], finish: "black" } })))] },

  // North-east wing, with a sunk roof in its middle.
  mass("north-east front", [[515.2, 444.3], [538.3, 444.3], [538.3, 447.75], [558.6, 447.75], [558.6, 453.3], [535.9, 453.3], [535.9, 451.7], [526.2, 451.7], [526.2, 446], [515.2, 446]], [ne.n], [
    rows(0, R(S2, xs(444.3, 519.6, 523.6, 527.6), pair(1.5)), R(S2, xs(444.3, 531.2), one(1.5)), near(R(S1, xs(444.3, 527.9, 531.9), pair(1.7))), near(R(-5.3, xs(444.3, 529, 531.8), punched({ w: 1.8, h: 0.5, surround: null })))),
    rows(2, R(S2, xs(447.75, 546.8, 549.9, 553, 556.1), bare(1.6)), near(R(-2, xs(447.75, 546.8, 549.9, 553, 556.1), pair(2.0))), near(R(-6.1, xs(447.75, 546.8, 549.9, 553, 556.1), punched({ w: 1.1, h: 1.5, surround: null, sash })))),
    rows(3, R(S2, zs(558.6, 449.8), bare(1.6)), near(R(-2, zs(558.6, 449.8), pair(2.0)))),
  ], { bases: stoneFoot, bands: [{ y: up(-2.35), high: 0.2, out: 0.06 }] }),
  mass("stair bay", box(534.5, 544.45, 442.5, 451.6), [[538.14, 7.21, 0, 22.4, 270], [542.61, 7.55, 0, 21.9, 90]], [
    rows("n", R(2.8, xs(442.5, 541.1), round(0.95, 3.15, [2, 4])), R(-0.1, xs(442.5, 539.4), round(0.95, 4.95, [2, 6]))),
    rows("e", R(-6.42, zs(544.45, 444.7), serviceDoor({ w: 1, h: 2.5, surround: null })), near(R(-5.9, zs(544.45, 446.6), punched({ w: 0.7, h: 1.4, surround: null })))),
  ], { bases: stoneFoot, bands: [{ y: up(-2.35), high: 0.2, out: 0.06 }] }),
  mass("north-east court wall", box(535.9, 553.8, 457.3, 462.6), [ne.s], [
    rows("s", R(S2, xs(462.6, 537, 540.05, 543.1, 546.15, 549.2, 552.25), pair(1.75)), near(R(S1, xs(462.6, 549.2, 552.25), pair(1.85))), near(R(S0, xs(462.6, 547.6, 551.5), storefront({ w: 1.7, h: 2.6, cols: 2, surround: framed }))),
      near(R(-6.65, xs(462.6, 540.2), curtain({ w: 7.9, h: 6.5, deep: 0.2, cols: 5, rows: [2.5, 2, 2], stone: 0.09, stoneFinish: "black", surround: null })))),
  ]),
  mass("north-east end", box(553.8, 563.2, 452.15, 462.6), [ne.end, ne.s], [
    rows("s", R(S2, xs(462.6, 555.3, 558.35), pair(1.75)), R(S2, xs(462.6, 561.35), one(1.75)), near(R(S1, xs(462.6, 555.3, 558.35), pair(1.85))), near(R(S0, xs(462.6, 554.8, 557.9), storefront({ w: 1.5, h: 2.6, cols: 2, surround: framed }))), near(R(-6.2, xs(462.6, 560.5), one(2.4, 0.95)))),
    rows("e", R(3.2, zs(563.2, 457.4), gableRow())), rows("n", R(S2, xs(452.15, 561), bare(1.6)), near(R(-2, xs(452.15, 561), pair(2.0)))),
  ]),
  mass("pergola room", box(563.2, 567.1, 452.55, 462.6), [[565.46, 1.46, 0, 21.6, 90]], [
    rows("e", R(-1.65, zs(567.1, 460.2, 454.05), one(1.6, 0.9)), R(-1.65, zs(567.1, 457.15), pair(1.6, 2.2)), R(-6.65, zs(567.1, 460.3, 457.15, 454), arched({ w: 1.7, h: 3.1, surround: { finish: slabs, wide: 0.36, out: 0.02, stones: 9 }, sill: null, sash: { lights: [3, 5], hung: false, finish: "black" } }))),
    rows("s", R(-1.75, xs(462.6, 564.4), arched({ w: 1.15, h: 2.45, surround: { finish: slabs, wide: 0.3, out: 0.02, stones: 9 }, sash: { lights: [2, 4], hung: false, finish: "black" } })), near(R(-6.2, xs(462.6, 564.2), one(2.4, 0.95)))),
    rows("n", near(R(-1.75, xs(452.55, 565), arched({ w: 1.15, h: 2.45, surround: { finish: slabs, wide: 0.28, out: 0.02 }, sash: { lights: [2, 4], hung: false, finish: "black" } })))),
  ]),
  turret("north-east turret", 557, 455.2, 2.75, 5.7, 12.0),
  // The campanile and the two stepped blocks behind and beside it.
  { name: "campanile", outline: box(524.3, 530.75, 457.1, 462.75), roof: gable({ eave: 20.35, ridge: 21.55, along: "n", ...edges, over: 0.3 }), faces: [none,
    rows("s", R(13.5, xs(462.75, 527.55), arched({ w: 0.95, h: 4.75, bays: 3, pier: 0.24, columns: null, surround: { wide: 0.2, out: 0.05 }, sill: { high: 0.14 }, fill: { kind: "blind", finish: "dark" } })), R(8.2, xs(462.75, 529.65), one(4.9, 0.75))),
    ...(["n", "e", "w"] as const).map((on) => rows(on, (on === "e" ? same : near)(R(on === "n" ? 17.75 : 15.15, on === "n" ? xs(457.1, 527.55) : zs(on === "e" ? 530.75 : 524.3, 459.9), arched({ w: 0.92, h: on === "n" ? 0.95 : 3.55, bays: 3, pier: 0.24, columns: null, surround: on === "e" ? { wide: 0.2, out: 0.05 } : null, fill: { kind: "blind", finish: "dark" } }))))),
  ] },
  mass("campanile shoulder", box(521.7, 530.75, 451.7, 457.1), [[0, 15.6, 451.7, 21, 0]], [rows("n", R(10.3, xs(451.7, 526.6, 528.15, 529.7), arched({ w: 1.05, h: 2.4, deep: 0.35, surround: { finish: slabs, wide: 0.3, out: 0.02 }, sill: null, fill: { kind: "blind", finish: "dark" } })))], {}, { cover: "gravel", over: 0.05, overRake: 0.05, edge: "limestone", gutter: null }),
  mass("campanile foot", box(530.75, 535.9, 451.7, 462.75), [[530.75, 13.95, 0, 14.2, 90]], [rows("s", R(7, xs(462.75, 532.4), round(0.85, 4.4, [2, 6])), near(R(2.3, xs(462.75, 532.4), one(1.8, 0.7))), near(R(1.6, xs(462.75, 534.5), round(0.75, 2.6, [2, 3]))))], {}, { cover: "gravel", over: 0.05, overRake: 0.05, edge: "limestone", gutter: null }),

  // East court.
  mass("east aisle", box(525.1, 528.95, 462.75, 488.75), [[527.3, 6.6, 0, 21.9, 90]], [rows("e", R(2.25, zs(528.95, court), strip), ...bigArch([court - 3.1, court, court + 3.1], 528.95), ...narrowBay([court - 5.6, court + 5.6], 528.95), near(R(2.35, zs(528.95, 463.4), one(1.75, 0.7))))], { bases: [{ to: up(2.05), finish: slabs }, { to: up(8), finish: "limestone" }] }),
  bay("north bay", 467.1), bay("south bay", 484.35),
  // Photographs and scan: a curved limestone head on rose stone piers shelters the doors in the corner of the court.
  { name: "court porch", outline: [[533.6, 462.6], [544.9, 462.6], [544.9, 464.3], [542.6, 465.3], [540.5, 465.8], [538, 465.8], [535.9, 465.3], [533.6, 464.3]], foot: 0.1, walls: "limestone", soffit: "limestone", roof: flat({ y: 1.2, parapet: 0.4, coping: "limestone" }), bands: [{ y: up(1.15), high: 0.16, out: 0.08 }], faces: [none] },

  // South-east wing and its terrace.
  mass("south-east court wall", box(526.2, 541.2, 488.75, 494.5), [se.n], [rows("n", R(S2, xs(488.75, 532, 535.05, 538.1), pair()), near(R(S1, xs(488.75, 532, 535.05, 538.1), pair(1.8))))]), // windows GUESS
  mass("south-east wing", [[526.2, 497.8], [545, 497.8], [545, 504.2], [532, 504.2], [532, 505.1], [526.2, 505.1]], [se.s], [
    rows(4, R(S2, xs(505.1, 526.95 + 0.4), pair()), near(R(S1, xs(505.1, 526.95 + 0.4), pair(1.8)))),
    rows(2, R(S2, xs(504.2, 533.5, 536.5, 539.5), pair()), R(S2, xs(504.2, 542.2), one()), near(R(S1, xs(504.2, 533.5, 536.5, 539.5), pair(1.8)))),
    rows(1, R(S2, zs(545, 501.9), pair()), near(R(S1, zs(545, 501.9), pair(1.8)))),
  ]),
  mass("south-east bay", box(541.2, 549, 488.75, 499.4), [se.n, se.bay], [
    rows("e", R(2.52, zs(549, 494.1), arched({ w: 1.75, h: 3.05, surround: { wide: 0.2, out: 0.04 }, sill: null, sash: { lights: [2, 4], hung: false, finish: "black" } })), near(R(-1.1, zs(549, 494.1), panel({ w: 1.9, h: 3.1, fill: { kind: "blind", finish: rose } })))),
    rows("s", R(S2, xs(499.4, 547), pair())), rows("n", R(S2, xs(488.75, 547, 543.6), pair()), near(R(S1, xs(488.75, 547, 543.6), pair(1.8)))),
  ]),
  turret("south-east turret", 543.15, 495.95, 3.6, 6.2, 12.0),

  // North-west wing: the mirror of the north-east one, on ground 4 m higher. Windows GUESS but for the first two on the front.
  mass("north-west front", [[446.9, 446.9], [467, 446.9], [467, 444.1], [490, 444.1], [490, 446], [478.6, 446], [478.6, 453.3], [446.9, 453.3]], [nw.n], [
    rows(2, R(S2, xs(444.1, 477.4, 481.4, 485.4), pair(1.5)), R(S2, xs(444.1, 473.8), one(1.5)), near(R(S1, xs(444.1, 477.4, 481.4, 485.4), pair(1.9))), near(R(S1, xs(444.1, 473.8), one(1.9)))),
    rows(0, R(S2, xs(446.9, 449.4, 452.5, 455.6, 458.7), bare(1.6)), near(R(S1, xs(446.9, 449.4, 452.5, 455.6, 458.7), pair(1.9)))),
    rows(7, near(R(S2, zs(446.9, 449.5), bare(1.6))), near(R(S1, zs(446.9, 449.5), pair(1.9)))),
  ]),
  mass("north-west stair bay", box(460.55, 470.5, 441.9, 451), [[462.6, 7.7, 0, 21.5, 270], [466.86, 7.22, 0, 22.4, 90]], [rows("n", R(2.8, xs(441.9, 463.9), round(0.95, 3.15, [2, 4])), R(-0.1, xs(441.9, 465.6), round(0.95, 4.95, [2, 6])))]),
  mass("north-west court wall", box(452.3, 478.6, 457.1, 461.95), [nw.s], [
    rows("s", R(S2, xs(461.95, 454, 460.2, 466.4, 475.1), pair(1.75)), near(R(S2, xs(461.95, 457.1, 463.3, 469.4), pair(1.75))), near(R(S1, xs(461.95, 454, 457.1, 460.2, 463.3, 466.4, 469.4), pair(1.85))), R(-2.45, xs(461.95, 472.24), glassDoors({ w: 1.9, h: 3.2, surround: { wide: 0.25 } }))),
  ]),
  mass("north-west end", box(442.5, 452.3, 452.2, 461.95), [nw.end, nw.s], [
    rows("w", R(3.2, zs(442.5, 457.1), gableRow()), R(-2.5, zs(442.5, 456.67), glassDoors({ w: 1.9, h: 3.2, surround: { wide: 0.25 } })), near(R(S1, zs(442.5, 453.9, 459.6), pair(1.85)))),
    rows("s", R(S2, xs(461.95, 447.4, 450.6), pair(1.75)), near(R(S1, xs(461.95, 447.4, 450.6), pair(1.85)))), rows("n", near(R(S2, xs(452.2, 444.7), bare(1.6)))),
  ]),
  turret("north-west turret", 449.3, 454.75, 5, 5.5, 12.3),
  // West court. Scan: a room of one storey with a parapet at 3.1 along the core, and a narrow roof at 7 over it. Windows GUESS.
  mass("west aisle", box(478.6, 480.2, 465.4, 484.55), [[478.6, 6.85, 0, 11, 270]], [rows("w", near(R(3.5, zs(478.6, 469.7, 472.8, 475.9, 479, 482.1), pair(1.9))))]),
  { name: "west room", outline: box(476.1, 478.6, 464.8, 486), roof: flat({ y: 2.5, parapet: 0.6, coping: "limestone" }), bands: [{ y: up(1.9), high: 0.2, out: 0.05 }], faces: [none, rows("w", R(-2.45, zs(476.1, 475.4), glassDoors({ w: 2, h: 3.4, surround: { wide: 0.25 } })), near(R(-1.7, zs(476.1, 466.9, 470, 473.1 - 0.6, 478.3, 480.8, 483.9), storefront({ w: 1.9, h: 2.9, cols: 2, surround: { ...framed, foot: true } }))))] },

  // South-west wing.
  mass("south-west court wall", box(468.3, 478.6, 488.5, 494.5), [sw.n], [rows("n", R(S2, xs(488.5, 470.4, 473.5, 476.6), pair()), near(R(S1, xs(488.5, 470.4, 473.5, 476.6), pair(1.8))))]), // windows GUESS
  mass("south-west wing", [[464.9, 497.8], [478.6, 497.8], [478.6, 505.1], [474.3, 505.1], [474.3, 503.6], [464.9, 503.6]], [sw.s], [
    rows(4, R(S2, xs(503.6, 470.2), pair()), R(S2, xs(503.6, 473.2), one()), near(R(S1, xs(503.6, 470.2), pair(1.8)))), rows(2, R(S2, xs(505.1, 477.1), pair()), near(R(S1, xs(505.1, 477.1), pair(1.8)))),
    rows(5, near(R(S2, zs(464.9, 501), pair()))),
  ]),
  mass("south-west bay", box(460.4, 468.3, 488.5, 498.6), [sw.n, sw.bay], [
    rows("w", R(2.52, zs(460.4, 493.5), round(1.6, 3)), near(R(S1, zs(460.4, 490.6, 496.4), pair(1.8)))), rows("n", R(S2, xs(488.5, 462.8, 466), pair()), near(R(S1, xs(488.5, 462.8, 466), pair(1.8)))), // windows GUESS
  ]),
  turret("south-west turret", 466.35, 495.95, 3.5, 6.2, 12.0),

  // Terraces on the south side. Scan: decks at -2.05 to -2.5 over ground at -5 to -8. The western one reaches past the wing to the
  // walk from the west court, which is as high, so people can walk onto all three. Their parapets are parts of their own.
  { name: "south-east terrace", outline: southEast, roof: open(-2.05), bases: [{ to: up(-3.6), finish: slabs }, { to: up(0), finish: rose }], faces: [none] },
  { name: "south terrace", outline: box(491.3, 516.5, 503.5, 507.9), roof: open(-2.2), faces: [none, rows("s", R(-7.76, xs(507.9, 504), serviceDoor({ w: 3.6, h: 3.86, surround: { wide: 0.2 } })), near(R(-7.3, xs(507.9, 498, 510), punched({ w: 2.4, h: 2.4, surround: null, fill: { kind: "louvre" } }))))] }, // service openings GUESS, the survey marks a service do
  { name: "south-west terrace", outline: southWest, roof: open(-2.45), walls: "concrete", faces: [none] },
];

/** Round limestone emblems, the wings beside the ones on the campanile, court lanterns and the piers of the porch. */
const trim: Part = ({ sink, ground, wall: stop }) => {
  const disc = (x: number, y: number, z: number, bearing: number, r: number, wings = 0) => {
    const f = facing(x, y, z, bearing), n = 14, at = (i: number, d: number) => f.at(Math.cos((i / n) * 2 * Math.PI) * r, Math.sin((i / n) * 2 * Math.PI) * r, d);
    sink.face("limestone", Array.from({ length: n }, (_, i) => at(i, 0.06)), [Math.sin((bearing * Math.PI) / 180), 0, -Math.cos((bearing * Math.PI) / 180)]);
    for (let i = 0; i < n; i++) sink.face("limestone", [at(i, 0), at(i + 1, 0), at(i + 1, 0.06), at(i, 0.06)], f.at(0, 0, 0));
    if (wings) for (const s of [-1, 1]) block(sink, "limestone", facing(x, 0, z, bearing), s < 0 ? [-wings, -r * 0.8] : [r * 0.8, wings], [y - 0.28, y + 0.14], [0, 0.05]);
  };
  for (const [x, z, bearing] of [[534.1, 463.6, 180], [544.4, 463.6, 180]] as const) {
    block(sink, rose, facing(x, 0, z, bearing), [-0.5, 0.5], [ground(x, z) - 0.4, 0.12], [-0.7, 0.7], { back: true, top: false });
    stop([[x - 0.5, z - 0.7], [x + 0.5, z - 0.7], [x + 0.5, z + 0.7], [x - 0.5, z + 0.7]]);
  }
  if (sink.far) return;
  disc(563.2, 7.5, 457.4, 90, 0.5); disc(549, 7.35, 494.1, 90, 0.48); disc(520.75, 11.35, 505.1, 180, 0.45); disc(484.2, 11.35, 505.1, 180, 0.45);
  disc(527.55, 19.55, 462.75, 180, 0.42, 1.25); disc(530.75, 19.55, 459.9, 90, 0.42, 1.25); disc(527.55, 19.7, 457.1, 0, 0.42, 1.25);
  for (const x of entry) disc(x, 6.0, NW, 0, 0.42, 0.95);
  disc(521.7, 13.8, 450.6, 90, 0.8);
};
/** The sunk flat roofs inside the wings and the core. Scan. */
const sunk: Part = ({ sink }) => {
  for (const [outline, y] of [
    [box(484.6, 520.6, 455.3, 495.3), 10.95], // core roof
    [box(535.9, 554, 453.3, 457.3), 6.85], // north-east roof
    [box(526.2, 541.2, 494.5, 497.8), 6.85], // south-east roof
    [box(463.5, 478.6, 453.3, 457.1), 6.85], // north-west roof
    [box(452.3, 463.5, 453.3, 457.1), 8.95], // north-west ridge
    [box(468.3, 478.6, 494.5, 497.8), 6.85], // south-west roof
  ] as const) sink.face("gravel", outline.map(([x, z]) => [x, y, z]), [0, 1, 0]);
};
/** Weathered brown timber. */
const timber = blocks({ high: 0.6, long: 4, gap: 0.004, rough: 0.05, vary: 0.12, joint: [0.03, 0.022, 0.016], mix: [{ color: [0.085, 0.06, 0.044], share: 2 }, { color: [0.062, 0.044, 0.033], share: 1 }] });
/** The pergola round the corner of the north-east wing. Scan: beams at -3.5 on a ring round (568, 464). Photographs: seven pairs of
 * limestone columns, the outer ones on a round stone wall, paired dark beams across and light ones along. */
const pergola: Part = (o) => {
  const { sink, ground, wall: stop } = o, cx = 568, cz = 464.1, from = 32, to = 228, n = 7, out = 6.1, inn = 2.75, top = -4.05;
  const at = (a: number, r: number): Pt => [cx + Math.sin((a * Math.PI) / 180) * r, cz - Math.cos((a * Math.PI) / 180) * r];
  const angles = Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1));
  const ring = arc(cx, cz, out, from - 5, to + 5, sink.far ? 7 : 14);
  ring.slice(1).forEach((q, i) => {
    // A little longer than the chord, so that no gap opens on the outside.
    const p = ring[i], long = Math.hypot(q[0] - p[0], q[1] - p[1]), by = sink.far ? 0 : 0.04 / long, on = (a: Pt, b: Pt): Pt => [a[0] + (a[0] - b[0]) * by, a[1] + (a[1] - b[1]) * by];
    wall({ from: on(p, q), to: on(q, p), thick: 0.6, top: -5.72, foot: -7.7, finish: slabs, cap: sink.far ? null : rose })(o);
  });
  const outer = angles.map((a) => at(a, out)), inner = angles.map((a) => at(a, inn));
  if (sink.far) {
    for (const [x, z] of outer) block(sink, "limestone", facing(x, 0, z, 0), [-0.17, 0.17], [-5.7, top], [-0.17, 0.17], { back: true, top: false, bottom: false });
  } else {
    const shaft = (x: number, z: number, foot: number) => turnedShaft(sink, "limestone", [x, foot, z], [[0, 0.24], [0.1, 0.24], [0.14, 0.19], [top - foot - 0.2, 0.165], [top - foot - 0.1, 0.23], [top - foot, 0.23]], 8);
    for (const [x, z] of outer) shaft(x, z, -5.72);
    for (const [x, z] of inner) { shaft(x, z, ground(x, z) - 0.1); stop(box(x - 0.2, x + 0.2, z - 0.2, z + 0.2)); }
  }
  if (!sink.far) for (const a of angles) {
    const [x, z] = at(a, (inn + out) / 2);
    for (const d of [-0.17, 0.17]) block(sink, timber, facing(x, 0, z, a), [d - 0.05, d + 0.05], [top, top + 0.3], [-2.7, 2.7], { back: true, bottom: true });
  }
  const beams = sink.far ? [6.1] : [2.0, 2.75, 3.6, 4.4, 5.2, 6.1, 6.7];
  for (const r of beams) for (let i = 0; i < n - 1; i++) {
    const p = at(angles[i], r), q = at(angles[i + 1], r), mid = (angles[i] + angles[i + 1]) / 2, half = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2 + 0.05;
    block(sink, timber, facing((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, mid), [-half, half], [top + 0.3, top + 0.48], [-0.05, 0.05], { back: true, bottom: true });
  }
};

/** Machines on the flat roof of the core. Places GUESS. */
const units: Part = (o) => {
  if (o.sink.far) return;
  for (const at of [[511.6, 476], [494, 465], [503.5, 489.5]] as const) plant({ at, y: 10.95, size: [2.4, 1.3, 1.8], kind: "unit" })(o);
};

/** Scan: the raised plaza at the north door reaches past the hillside, and drops 2 m at its east end behind a stone parapet. */
const plaza: Part = ({ sink }) => {
  const deck: Pt[] = [[512, 441.6], [517.5, 441.6], [521.7, 443.3], [521.7, 444.6], [512, 444.6]];
  sink.face("concrete", deck.map(([x, z]) => [x, -2.46, z]), [0, 1, 0]);
};
const parapet = (from: Pt, to: Pt, thick = 0.9, top = -1.27): Part => (o) => wall({ from, to, thick, top, finish: slabs, cap: o.sink.far ? null : "limestone" })(o);
const lights: Part[] = [
  ...[court - 4.5, court - 1.55, court + 1.55, court + 4.5].map((z) => lamp({ at: [528.95, z], faces: "e", style: "wall", y: -3.2 })),
  ...[498, 501, 504, 507].map((x) => lamp({ at: [x, NW], faces: "n", style: "wall", y: 0.1 })),
];

export const c4c = openHall(
  {
    name: "Center for Community",
    floor,
    walls: slabs,
    masses,
    parts: [
      trim, sunk, pergola, plaza, ...lights, ...terraces,
      balcony({ at: [549, 494.1], faces: "e", wide: 2.4, deep: 0.75, y: 2.5, high: 1.0 }),
      parapet([484.6, 441.6], [498.2, 441.6]), parapet([506.8, 441.6], [517.5, 441.6]), parapet([517.5, 441.6], [521.7, 443.3], 0.6), parapet([521.7, 443.3], [521.7, 444.3], 0.6),
      parapet([498.2, 441.2], [498.2, 443.6], 0.6), parapet([506.8, 441.2], [506.8, 443.6], 0.6),
      steps({ at: [502.5, 443.2], faces: "n", wide: 7.9, top: -2.47, landing: 0.3, cheeks: null, rails: "sides" }),
      parapet([571.2, 452], [571.2, 458.7], 0.5, -5.85),
      units,
    ],
  },
  { footprints: ["Center for Community (C4C)"], rings: guardRings, clearPlanted: [{ x: 472.2, z: 464.5, r: 2.5 }] },
  ["south-east terrace", "south terrace", "south-west terrace"],
);
