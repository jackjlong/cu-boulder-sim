import {
  beside, block, blocks, box, dormer, facing, flat, gable, hip, plant, punched, row, scanned, serviceDoor,
  type Edges, type Finish, type Mass, type Opening, type Part, type Pt, type Row, type Sink, type Vec,
} from "../../kit/index.ts";

// The back of 1025 15th Street, along the alley. Heights and wall lines come from the May 2020 scan. Windows, doors, white
// roofs and rooftop units come from two aerial photographs, whose cameras were solved from corners in the scan.
const white: Finish = "whitePaint", cap: Finish = "clayDark";
const red = blocks({
  high: 0.068, long: 0.203, gap: 0.011, rough: 0.05, vary: 0.1, joint: [0.45, 0.34, 0.27],
  mix: [{ color: [0.38, 0.15, 0.085], share: 5 }, { color: [0.31, 0.11, 0.065], share: 3 }, { color: [0.45, 0.2, 0.12], share: 2 }],
});
/** White roofing sheet in wide strips, a little soiled. */
export const sheet = blocks({
  high: 1.9, long: 12, gap: 0.02, rough: 0, vary: 0.06, joint: [0.42, 0.42, 0.4], mix: [{ color: [0.6, 0.6, 0.57], share: 3 }, { color: [0.55, 0.55, 0.52], share: 1 }],
});
/** Galvanized ducts and units. */
const tin = blocks({ high: 1.1, long: 1.1, gap: 0.012, rough: 0, vary: 0.05, joint: [0.24, 0.25, 0.26], mix: [{ color: [0.4, 0.43, 0.46], share: 1 }] });
const deck = blocks({ high: 0.14, long: 3.6, gap: 0.008, rough: 0, vary: 0.1, joint: [0.12, 0.12, 0.13], mix: [{ color: [0.32, 0.31, 0.33], share: 1 }] });

/** A white framed window of the back, plain in the brick. */
const plain = (w: number, h: number, cols = 1, lights: readonly [number, number] = [1, 2]): Opening => punched({
  w, h, cols, deep: 0.1, stone: 0.07, stoneFinish: white, surround: { finish: white, wide: 0.1, foot: true, out: 0.02 }, sill: null, sash: { finish: white, frame: 0.045, lights, bar: 0.025 },
});
type Roofs = { roofing: Finish; slopes: (cover: Finish, more?: Edges) => Edges; v: (y: number) => number };

/** Windows on the walls of the old house that look over the low roofs. */
export const overlooking = (v: Roofs["v"], south: number, west: number): Record<"s" | "w" | "deck", Row[]> => ({
  deck: [row(v(17.35), beside([-271.6, 289.6]), plain(0.92, 1.3))],
  s: [
    row(v(17.02), beside([-283.4, south], [-280.4, south], [-276.9, south]), plain(0.8, 1.6)),
    row(v(16.42), beside([-273.65, south]), serviceDoor({ w: 0.9, h: 2.15, doors: { finish: white } })),
  ],
  w: [
    row(v(20.1), beside([west, 277.13]), plain(0.95, 0.95, 1, [2, 1])),
    { ...row(v(22.5), beside([west, 276.05]), punched({ w: 0.26, h: 1.1, deep: 0.15, surround: null, sill: null, fill: { kind: "void" } })), far: false },
  ],
});

export function rear({ roofing, slopes, v }: Roofs): Mass[] {
  const west = -291.25, corner: Pt = [west, 284.3], turn: Pt = [-287.3, 291.2];
  const small = (x: number, z: number, faces: string, wide: number, cols: number, eave: number): Mass => dormer({
    at: [x, z], faces, wide, deep: 3, foot: eave - 1.7, sill: eave - 0.98, eave, walls: roofing, side: roofing,
    roof: gable({ eave, pitch: 49, along: faces, ...slopes(roofing, { over: 0.07, overRake: 0.04, thick: 0.07, edge: white, soffit: white }) }),
    // White casings as wide as the dormer, with a shingled gable above.
    put: punched({ w: wide - 0.4, h: 0.8, cols, deep: 0.08, stone: 0.08, stoneFinish: white, surround: { finish: white, wide: 0.18, foot: true, out: 0.025 }, sill: null, sash: { finish: white, frame: 0.045, lights: [1, 1] } }),
  });
  return [
    { name: "rear block", outline: box(west, -284.9, 271.2, 284.75), walls: red, roof: flat({ y: 18.55, cover: sheet, coping: sheet, copingHigh: 0.04, parapet: 0.06 }), faces: [
      { on: "w", rows: [
        row(v(16.72), beside(...[273.83, 275.75, 277.7, 279.63, 281.51, 283.5].map((z): Pt => [west, z])), plain(0.9, 1)),
        row(v(13), beside([west, 277.67]), serviceDoor({ w: 0.92, h: 2.05, doors: { finish: white } })),
        row(v(13), beside([west, 272.6]), serviceDoor({ w: 1.1, h: 2, doors: { finish: "steel" } })),
        row(v(13.85), beside([west, 280.05]), plain(2.05, 1.15, 4)),
        row(v(13.92), beside([west, 283.45]), plain(0.92, 1.12)),
      ] },
      { on: "s", rows: [row(v(16.75), beside([-290.1, 284.75], [-288.18, 284.75], [-286.27, 284.75]), plain(0.8, 1))] },
      // Guess: this end was hidden by a tree. The upper row carries on.
      { on: "n", rows: [row(v(16.72), beside([-289.4, 271.2], [-287, 271.2]), plain(0.9, 1))] },
    ] },
    // The way between the rear block and the north gable, under the long slope.
    { name: "back passage", outline: box(-285, -283.4, 271.35, 273), walls: red, roof: flat({ y: 18.5, cover: sheet, parapet: 0 }) },
    { name: "low block", outline: [corner, turn, [-271.2, 291.2], [-271.2, 279.5], [-286, 279.5]], walls: red, roof: flat({ y: 16.05, cover: sheet, coping: sheet, copingHigh: 0.04, parapet: 0.06 }), faces: [
      { on: 0, rows: [row(v(14.2), beside([-290.2, 286.12], [-289.05, 288.13], [-287.75, 290.4]), plain(0.92, 1.08))] },
      // Guess: this wall stands under the canopy, where no picture reaches.
      { on: "s", rows: [row(v(13.7), beside([-284.6, 291.2], [-275.8, 291.2]), plain(2.05, 1.15, 4)), row(v(12.75), beside([-280.2, 291.2]), serviceDoor({ w: 0.95, h: 2.1, doors: { finish: white } }))] },
    ] },
    { name: "sun deck", outline: box(-278.05, -271.3, 279.6, 290.95), foot: 16, walls: sheet, roof: flat({ y: 16.35, cover: deck, parapet: 0.5, coping: cap, copingHigh: 0.09, copingOut: 0.04, wall: 0.28 }) },
    { name: "west tower", outline: box(-273.2, -266.5, 282.7, 286.55), roof: hip({ eave: 21, pitch: 50, ...slopes(roofing, { over: 0.22 }) }), faces: [
      { on: "w", rows: [row(v(19.42), beside([-273.2, 284.78]), plain(1.5, 1.05, 3)), { ...row(v(16.88), beside([-273.2, 285]), plain(0.7, 0.4, 1, [1, 1])), far: false }] },
    ] },
    { name: "west shed", outline: box(-273.2, -268, 279.5, 282.75), roof: scanned([[-271.3, 19.85, 281, 25, 270]], slopes(roofing, { over: 0.25 })), faces: [
      { on: "w", rows: [row(v(17.35), beside([-273.2, 281.5]), plain(0.88, 1.3))] },
    ] },
    { name: "north gable", outline: box(-283.45, -278.95, 271.2, 276), roof: gable({ eave: 20.2, ridge: 23.1, along: 0, ...slopes(roofing, { over: 0.3 }) }), faces: [
      // Guess: no picture shows this end.
      { on: "n", rows: [row(v(20.3), beside([-281.2, 271.2]), plain(1, 1.15, 2)), row(v(17.15), beside([-281.2, 271.2]), plain(1.15, 1.4, 2)), row(v(13.8), beside([-281.2, 271.2]), plain(1.25, 1.6, 2))] },
    ] },
    small(-282.3, 279.75, "s", 2.05, 2, 21.42), small(-278.55, 279.75, "s", 2.55, 2, 21.42), small(-274.93, 279.75, "s", 2.05, 2, 21.42), small(-277.7, 272.5, "n", 2.05, 2, 21.25),
  ];
}
/** How many of the masses above stand on the ground. */
export const standing = 7;

/** A steel duct with eight sides, lying north to south. */
function drum(sink: Sink, x: number, y: number, r: number, z0: number, z1: number) {
  const ring = Array.from({ length: 8 }, (_, i): Pt => [x + r * Math.cos(((i + 0.5) * Math.PI) / 4), y + r * Math.sin(((i + 0.5) * Math.PI) / 4)]);
  ring.forEach(([a, b], i) => {
    const [c, d] = ring[(i + 1) % 8];
    sink.face(tin, [[a, b, z0], [c, d, z0], [c, d, z1], [a, b, z1]], [(a + c) / 2 - x, (b + d) / 2 - y, 0]);
  });
  for (const [z, s] of [[z0, -1], [z1, 1]]) sink.face(tin, ring.map(([a, b]): Vec => [a, b, z]), [0, 0, s]);
}

/** Rooftop units, the skylight and vents, and the white canopy south of the deck. */
export const rearParts: Part = (site) => {
  const { sink, low } = site;
  drum(sink, -287.95, 19.35, 0.76, 274.9, 278.2);
  for (const part of [
    plant({ at: [-287.35, 273.6], y: 18.6, size: [0.8, 1.1, 2.6], turn: 22, kind: "screen", finish: tin }),
    plant({ at: [-289.3, 281.5], y: 18.6, size: [0.95, 1.25, 1], finish: tin }), plant({ at: [-289.25, 283.05], y: 18.75, size: [0.5, 0.45, 2.1], kind: "screen", finish: tin }),
    plant({ at: [-273.8, 267.6], y: 24.49, size: [1.25, 0.75, 1], kind: "screen", finish: tin }),
  ]) part(site);
  // The canopy: a white steel frame over the gap to the next house. Its cloth is drawn back at the east end.
  const f = facing(-278.85, 0, 291.5, 180), half = 5.2, deep = 5.9, top = 15.92;
  const beam = (u: Pt, w: Pt, y: Pt = [top - 0.16, top]) => block(sink, white, f, u, y, w, { back: true });
  beam([-half, half], [0.02, 0.18]); beam([-half, half], [deep - 0.16, deep]);
  for (const u of [-half, -half + 2.6, 0, half - 2.6, half - 0.16]) beam([u, u + 0.16], [0.18, deep - 0.16]);
  for (const y of [top + 0.02, top - 0.17]) sink.face(white, [f.at(-half, y, 0.1), f.at(half - 2.5, y, 0.1), f.at(half - 2.5, y, deep - 0.08), f.at(-half, y, deep - 0.08)], [0, y > top ? 1 : -1, 0]);
  for (const u of [-half, 0, half - 0.14]) {
    beam([u, u + 0.14], [deep - 0.15, deep - 0.01], [12.5, top - 0.16]);
    const [x, , z] = f.at(u + 0.07, 0, deep - 0.08);
    low(box(x - 0.08, x + 0.08, z - 0.08, z + 0.08));
  }
  if (sink.far) return;
  // The skylight lies in the west slope of the annex.
  const slope = (y: number, out = 0): Vec => [-279.23 + (y - 22.206) / 0.959 - out * 0.69, y + out * 0.72, 0];
  const pane = (y0: number, y1: number, z0: number, z1: number, out: number, finish: Finish) => {
    const [a, b] = [slope(y0, out), slope(y1, out)];
    sink.face(finish, [[a[0], a[1], z0], [a[0], a[1], z1], [b[0], b[1], z1], [b[0], b[1], z0]], [-0.69, 0.72, 0]);
  };
  pane(22.88, 24.12, 261.35, 262.7, 0.06, "steel");
  pane(22.98, 24.02, 261.45, 262.6, 0.08, "glassOffice");
  // Small white vents near the two ridges.
  const vents: Vec[] = [
    ...[-282.83, -280.03, -277.65, -275.46, -272.79, -270.18].map((x): Vec => [x, 24.42, 276.38]), [-269.53, 23.25, 277.27], [-272.1, 22.9, 277.55],
    ...[279.7, 282.92, 286.03, 288.24, 290.84].map((z): Vec => [-267.76, 23.88, z]),
  ];
  for (const [x, y, z] of vents) block(sink, white, facing(x, 0, z, 180), [-0.09, 0.09], [y - 0.1, y + 0.2], [-0.09, 0.09], { back: true, bottom: false });
};
