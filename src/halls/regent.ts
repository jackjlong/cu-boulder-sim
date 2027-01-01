import {
  beside, block, blocks, box, columns, even, facing, flat, hallSite, middle, paired, panel, plant, punched, railing, row, steps, storefront,
  type Mass, type Opening, type Part, type Pt, type Row, type ScanPlane,
} from "../kit/index.ts";
import { deck, slab, under } from "./parts/south.ts";

// Regent Administrative Center, 1964. A square upper floor of buff stone stands on slim columns over a smaller ground floor,
// with a sunken flat roof in the middle of its tile roof, and a low wing on each side behind a flat link.
// Roofs: laser scan, 2020. Its survey outline follows the eaves, so the walls stand 1.2 m inside it. North front: photograph
// "Regent Administrative Center North side", camera solved to about 0.3 m. The south front mirrors it, and the east and west
// sides repeat its windows: both are a GUESS, no photograph shows them.

/** Small split blocks of golden buff stone, warmer than the kit's buff ashlar. Colour after RGNT-regent-cu, in the sun. */
const stoneWall = blocks({
  high: 0.17, long: 0.46, gap: 0.008, rough: 0.7, vary: 0.16, broken: true, joint: [0.42, 0.33, 0.22],
  mix: [{ color: [0.62, 0.47, 0.29], share: 5 }, { color: [0.67, 0.53, 0.35], share: 3 }, { color: [0.55, 0.4, 0.25], share: 2 }],
});

const floor = 0; // Every height is a scene height. The plaza is at 3.7.
const [W, E, N, S] = [308.4, 346, 454.7, 492.8];
const bay = (E - W) / 11;
const well = { w: 319.7, e: 334.7, n: 466, s: 481.5 };

const window: Opening = punched({ w: 0.98, h: 2.25, deep: 0.22, surround: { finish: "buff", wide: 0.3, head: 0.1, out: 0.03 }, sill: null, fill: { kind: "sash", frame: 0.05, lights: [2, 1] } });
const upper = {
  walls: stoneWall, foot: 8.62, soffit: "concrete",
  bases: [{ to: 9.72, finish: "buff", out: 0 }],
  bands: [{ y: 12.05, high: 1.0, out: 0.04, finish: "buff" }],
} as const;
const ring = (name: string, outline: readonly Pt[], planes: readonly ScanPlane[]): Mass =>
  under(name, outline, planes, { ...upper, faces: [{ on: 0, rows: [row(9.75, even(11), window)] }], edges: { over: 1.2, overRake: 0, edge: "metal", soffit: "concrete", thick: 0.22 } });
const storey: Mass[] = [
  ring("upper floor, north", [[W, N], [E, N], [well.e, well.n], [well.w, well.n]], [[326.18, 14.57, 457.65, 20.4, 0], [324.72, 15.39, 464.24, 20.1, 180]]),
  ring("upper floor, east", [[E, N], [E, S], [well.e, well.s], [well.e, well.n]], [[342.44, 14.5, 473.14, 20.3, 90], [335.9, 15.51, 473.69, 19.6, 270]]),
  ring("upper floor, south", [[E, S], [W, S], [well.w, well.s], [well.e, well.s]], [[325.84, 14.64, 489, 20.4, 180], [326.49, 15.57, 483.03, 20.2, 0]]),
  ring("upper floor, west", [[W, S], [W, N], [well.w, well.n], [well.w, well.s]], [[310.62, 14.55, 477.52, 20.3, 270], [316.91, 15.55, 474.96, 19.2, 90]]),
  { name: "sunken roof", outline: box(well.w - 0.5, well.e + 0.5, well.n - 0.5, well.s + 0.5), foot: 8.62, roof: flat({ y: 13.74 }) },
];

// The ground floor stands 2.6 m behind the columns: a stone wall with low windows, and slatted screens above it.
const back = 2.6;
const lowPair = paired({ w: 1.25, h: 1.25, stone: 0.1, stoneFinish: "metal", surround: null, fill: { kind: "sash", frame: 0.05, lights: [1, 1] } });
const dark: Opening = panel({ w: bay - 0.3, h: 2.6, deep: 0.3, fill: { kind: "blind", finish: "dark" } });
/** Middles of the bays along the north or south wall, without the three of the entrance. */
const sideBays = [-5, -4, -3, -2, 2, 3, 4, 5].map((i) => (W + E) / 2 + i * bay).filter((x) => x > W + back + 1 && x < E - back - 1);
const front = (z: number): Row[] => [
  row(3.95, beside(...sideBays.map((x) => [x, z] as const)), lowPair), row(5.95, beside(...sideBays.map((x) => [x, z] as const)), dark),
  // The entrance: three bays open to a landing with glass doors, 5 m deep.
  row(3.75, beside([(W + E) / 2, z]), {
    w: 3 * bay - 0.5, h: 4.8, surround: null,
    fill: { kind: "room", deep: 5.2, walls: "buff", ceiling: "concrete", floor: "concrete", back: [
      { at: (3 * bay - 0.5) / 2, sill: 1.95, put: storefront({ w: 9, h: 2.8, cols: 6, fill: { kind: "sash", frame: 0.06, lights: [1, 1], upper: [1, 1], transom: 0.22 } }) },
    ] },
  }),
];
const ground: Mass = {
  name: "ground floor", outline: box(W + back, E - back, N + back, S - back), roof: flat({ y: 9 }), walls: stoneWall, bases: [{ to: 5.92, finish: "buff", out: 0.02 }],
  faces: [
    { on: 0, rows: front(N + back) }, { on: 2, rows: front(S - back) },
    { on: [1, 3], rows: [row(5.95, [2.2, 5.6, -2.2, -5.6], dark)] },
  ],
};

/** Upright slats in front of the dark openings. */
const slats = (z: number, faces: "n" | "s"): Part => ({ sink }) => {
  if (sink.far) return;
  sink.quiet = true;
  for (const x of sideBays) {
    const f = facing(x, 0, z, faces === "n" ? 0 : 180), wide = bay - 0.3;
    for (let i = 0; i <= 13; i++) block(sink, "metal", f, [-wide / 2 + (wide * i) / 13 - 0.035, -wide / 2 + (wide * i) / 13 + 0.035], [5.95, 8.55], [-0.12, 0.04], { top: false, bottom: false });
  }
  sink.quiet = false;
};

/** Two flights inside the entrance, and the landing they lead to. */
const entrance = (z: number, faces: "n" | "s"): Part[] => {
  const s = faces === "n" ? 1 : -1, mid = (W + E) / 2, top = 5.68, z1 = z + s * 2.5;
  return [
    ...[-1, 1].map((d) => steps({ at: [mid + d * 3.75, z1 + s * 0.02], faces, wide: 2.1, top, bottom: faces === "n" ? 3.78 : undefined, landing: 0.02, tread: 0.3, finish: "concrete", cheeks: { wide: 0.12, finish: "buff", cap: "buff", high: 0.05 }, rails: "sides" })),
    deck({ patches: [[[mid - 4.9, top, z1], [mid + 4.9, top, z1], [mid + 4.9, top, z + s * 5.2], [mid - 4.9, top, z + s * 5.2]]], finish: "concrete" }),
    slab({ at: [mid, z1 + s * 0.2], faces, wide: 5.1, y: [5.25, top - 0.01], deep: 0.2, finish: "buff" }),
    slab({ at: [mid, z1 + s * 0.6], faces, wide: 5.1, y: [3.76, 5.25], deep: 0.05, finish: "dark" }),
    railing({ path: [[mid - 2.6, top, z1 + s * 0.05], [mid + 2.6, top, z1 + s * 0.05]] }),
  ];
};

// The wings. Photograph RGNT-regent-cu shows pairs of narrow windows on the north end of the west one. The ground drops to
// 1.0 along the west side and to -1.4 along the east side, so a lower floor shows there.
const pair = paired({ w: 1.45, h: 2.05, stone: 0.18, stoneFinish: "buff", deep: 0.2, surround: { finish: "buff", wide: 0.14, out: 0.03 }, sill: { finish: "buff" }, fill: { kind: "sash", frame: 0.05, lights: [1, 1] } });
const wing = (name: string, w: number, e: number, planes: readonly ScanPlane[], outer: 1 | 3): Mass =>
  under(name, box(w, e, 455.5, 492.6), planes, {
    walls: stoneWall, bands: [{ y: 6.05, high: 0.75, out: 0.03, finish: "buff" }], edges: { over: 1.15, edge: "metal", soffit: "concrete", thick: 0.2 },
    faces: [
      { on: [0, 2], rows: [row(3.35, even(4), pair)] },
      { on: outer, rows: [row(3.35, even(11), pair), row(outer === 1 ? -0.4 : 1.15, outer === 1 ? even(8, 7.5, 6) : even(6, 8, 10), outer === 1 ? pair : { ...pair, h: 1.45 })] },
      { on: outer === 1 ? 3 : 1, rows: [row(3.35, [2, -2], pair)] },
    ],
  });

const plaza = { mid: 328.9, half: 7.4, foot: 426, top: 3.42 };
/** A tapered box of ribbed concrete with a planted top. */
const planter = (x0: number, x1: number): Part[] => [
  slab({ at: [(x0 + x1) / 2, 431.4], faces: "n", wide: x1 - x0, y: [0.8, 4], deep: 5.4, finish: "boards", stops: true }),
  slab({ at: [(x0 + x1) / 2, 431.15], faces: "n", wide: x1 - x0 - 0.5, y: [3.9, 4.03], deep: 4.9, finish: "gravel", tone: [0.5, 0.42, 0.32] }),
];

export const regent = hallSite(
  {
    name: "Regent Administrative Center", floor, walls: stoneWall,
    masses: [
      ...storey, ground,
      wing("west wing", 285.4, 299.7, [[287.28, 8.42, 473.41, 20.4, 270], [296.77, 8.4, 472.69, 20.8, 90], [291.87, 7.99, 456.2, 20.8, 0], [292.8, 8.26, 489.89, 20.9, 180]], 3),
      wing("east wing", 354.05, 368.8, [[356.29, 8.45, 472.88, 20.8, 270], [365.27, 8.55, 472.19, 20.6, 90], [360.88, 7.96, 456.14, 20.9, 0], [361.3, 8.17, 490.12, 21, 180]], 1),
      ...[[299, 311.5], [343, 354.6]].map(([w, e]): Mass => ({
        name: "link", outline: box(w, e, 459, 488.6), roof: flat({ y: 6.28, parapet: 0.12, coping: "buff" }), bands: [{ y: 5.7, high: 0.58, out: 0.03, finish: "buff" }],
        faces: [{ on: ["n", "s"], rows: [row(3.35, middle(), pair)] }],
      })),
      { name: "roof house, west", outline: box(302.6, 307, 469.2, 477.2), foot: 6, walls: "metal", roof: flat({ y: 7.95 }) },
      { name: "roof house, east", outline: box(347.2, 351.6, 469.2, 477.2), foot: 6, walls: "metal", roof: flat({ y: 8.05 }) },
    ],
    parts: [
      columns({
        at: [...Array.from({ length: 12 }, (_, i): Pt[] => [[W + 0.2 + i * ((E - W - 0.4) / 11), N + 0.2], [W + 0.2 + i * ((E - W - 0.4) / 11), S - 0.2]]).flat(), ...Array.from({ length: 10 }, (_, i): Pt[] => [[W + 0.2, N + 0.2 + (i + 1) * ((S - N - 0.4) / 11)], [E - 0.2, N + 0.2 + (i + 1) * ((S - N - 0.4) / 11)]]).flat().filter(([, z]) => z < 459 || z > 488.6)],
        foot: 2.6, top: 8.63, radius: 0.19, square: true, finish: "buff",
      }),
      slats(N + back, "n"), slats(S - back, "s"), ...entrance(N + back, "n"), ...entrance(S - back, "s"),
      // In the south the ground lies lower. The floor between the two flights ends in an edge of 80 cm there.
      ({ low }) => low([[324.6, S - back - 0.2], [329.8, S - back - 0.2], [329.8, S - back], [324.6, S - back]]),
      // The steps up from the lawn, between two planters of ribbed concrete.
      steps({ at: [plaza.mid, 431.4], faces: "n", wide: plaza.half * 2, top: plaza.top, bottom: 1.5, landing: 0.4, tread: 0.38, finish: "concrete", cheeks: null, rails: null }),
      // Carry the landing across the dip in the ground scan to the plaza.
      deck({
        finish: "concrete", skirt: "concrete", skirts: [[0, 1], [0, 3]],
        patches: [[[321.5, plaza.top, 431.4], [336.3, plaza.top, 431.4], [336.3, plaza.top, 437.4], [321.5, plaza.top, 437.4]]],
      }),
      ...[-3.6, 3.7].map((d) => railing({ path: [[plaza.mid + d, plaza.top, 431.2], [plaza.mid + d, 1.55, 426]], gap: 1.3, high: 0.95 })),
      ...planter(336.4, 341.8), ...planter(315.9, 321.4),
      plant({ at: [327, 474], y: 13.74, size: [6, 1.1, 4], finish: "metal" }),
    ],
  },
  { footprints: ["Regent Administrative Center"], asDrawn: true },
);
