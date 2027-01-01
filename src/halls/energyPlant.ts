import { beside, block, box, columns, flat, glassDoors, hallSite, louvred, panel, punched, ribbon, row, turnedShaft, vents, wall, facing, type Edges, type Finish, type Mass, type Opening, type Part, type Roof, type ScanPlane } from "../kit/index.ts";
import { duct, grille, run, tiles } from "./parts/engineering.ts";

// East District Energy Plant, 2016: two long sandstone halls under tile, a sunk deck between them with the cooling towers,
// low concrete wings, and a two storey entry under a hipped porch. Outline: survey way/301963744. Roofs: laser scan, 2020.
// North and west sides: photographs edep, edep3 and the aerial, cameras solved to 0.2 m. The east side is hidden: GUESS.

const floor = -15.6;
const up = (y: number) => y - floor;
const tan: Finish = "buff";
const edge: Edges = { over: 0.18, overRake: 0.1, edge: "metal" };
const roof = (...planes: ScanPlane[]): Roof => ({ ...tiles(...planes), ...edge });

const small = punched({ w: 0.95, h: 1.7, deep: 0.2, surround: { finish: "limestone", wide: 0.2, head: 0.28, out: 0.03 }, sill: { high: 0.18 }, fill: { kind: "sash", lights: [1, 1], glass: "glassOffice" } });
const office = punched({ w: 1.2, h: 1.9, deep: 0.22, surround: { finish: "limestone", wide: 0.2, head: 0.3, out: 0.03 }, sill: { high: 0.2 }, fill: { kind: "sash", lights: [2, 2], glass: "glassOffice" } });
const slats = (w: number, h: number, cols = 1): Opening => louvred({ w, h, cols, stone: 0.07, stoneFinish: "metal", fill: { kind: "louvre", finish: "metal", pitch: 0.2 } });
const glass = (w: number, h: number, cols: number): Opening => ribbon({ w, h, cols, deep: 0.08, stone: 0.09, sill: null, fill: { kind: "sash", frame: 0.05, transom: 0.2, glass: "glassOffice" } });
/** Sectional door of pale panes. */
const sectional: Opening = ribbon({ w: 4.4, h: 4.7, cols: 5, rows: 6, deep: 0.18, stone: 0.05, stoneFinish: "steel", sill: null, fill: { kind: "blind", finish: "limestone" } });
const bays = run(341, 6, 7.84);

const masses: Mass[] = [
  {
    name: "west hall", outline: box(941.2, 952.3, 329.5, 384.7), roof: roof([946.32, 3.31, 357.07, 26.5, 270.2]),
    faces: [
      { on: "w", bands: [{ y: up(0.42), high: 0.42, out: 0.03, finish: "limestone" }], rows: [row(up(-2.05), beside(...bays.map((z) => [941.2, z] as const)), slats(4.4, 1.35, 4))] },
      { on: "n", rows: [row(up(-1.8), beside([946.6, 329.5]), small)] },
      { on: "s", rows: [row(up(-1.9), beside([945.9, 384.7]), small), row(up(-8.4), beside([945.8, 384.7]), small)] },
    ],
  },
  {
    name: "west wing", outline: box(933.9, 941.8, 336.9, 384.55), walls: "boards", roof: roof([937.48, -5.88, 360.64, 26.4, 270.2]),
    faces: [{ on: "w", rows: [row(up(-9.75), beside(...bays.map((z) => [933.9, z] as const)), slats(4.4, 1.4, 4)), row(up(-14.9), beside(...bays.map((z) => [933.9, z] as const)), sectional)] }],
  },
  {
    name: "east hall", outline: box(969.8, 980, 322.3, 384.6), roof: roof([975.22, 4.22, 352.59, 26.7, 90.2]),
    faces: [
      { on: "w", rows: [row(up(-3.4), beside([969.8, 353.4]), panel({ w: 53, h: 10, deep: 0.04, fill: { kind: "blind", finish: tan } }))] },
      { on: "n", rows: [row(up(-2.1), beside([975.7, 322.3]), small), grille(floor, ["n", 322.3, 974.4, 977], -9, -6, 1), row(up(-14.1), beside([975.7, 322.3]), glass(2.6, 2.4, 2))] },
      { on: "s", rows: [row(up(-1.9), beside([975.3, 384.6]), small), grille(floor, ["s", 384.6, 974, 975.9], -9.2, -5.8, 1)] },
    ],
  },
  {
    // GUESS for the long side: piers and louvres in step with the west wing.
    name: "east wing", outline: box(979.4, 985.8, 321.3, 384.35), walls: "boards", roof: roof([983.11, -2.63, 353.42, 25.9, 90.2]),
    faces: [
      { on: "n", rows: [row(up(-9), beside([982.5, 321.3]), glass(1.7, 2.9, 2)), row(up(-14.7), beside([982.4, 321.3]), ribbon({ ...sectional, w: 3.9, h: 4.5 }))] },
      { on: "s", rows: [row(up(-8.6), beside([981.6, 384.35]), glass(1.2, 3.6, 1))] },
      { on: "e", rows: [row(up(-6.3), beside(...run(326, 8, 7.84).map((z) => [985.8, z] as const)), slats(4.4, 1.4, 4))] },
    ],
  },
  // The sunk deck. Its concrete screen stands above it to the north and south.
  { name: "deck", outline: box(950.4, 970.1, 322.4, 384.4), walls: "boards", roof: flat({ y: -3.9, parapet: 6.05, cover: "concrete", wall: 0.4, coping: "metal", copingHigh: 0.08, copingOut: 0.03 }) },
  {
    name: "north stair", outline: box(961.1, 966.2, 313.6, 323), roof: flat({ y: 3.35, parapet: 0.95, wall: 0.45, coping: "metal", copingHigh: 0.08, copingOut: 0.03 }),
    faces: [
      { on: "w", rows: [row(up(-1.6), beside([961.1, 317.8]), small)] },
      { on: "n", rows: [stoneCap(), row(up(-14.4), beside([963.6, 313.6]), ribbon({ w: 1.5, h: 16.4, cols: 1, rows: 7, deep: 0.3, stone: 0.07, sill: null, surround: { finish: "concrete", wide: 0.5, head: 0.1, out: 0.02 }, fill: { kind: "sash", frame: 0.05, glass: "glassOffice" } }))] },
    ],
  },
  {
    name: "south stair", outline: box(957.1, 966.4, 383, 388.6), walls: "boards", roof: flat({ y: 3.12, parapet: 1.12, cover: "concrete", wall: 0.5, coping: "concrete" }),
  },
  // The cooling towers hang over an open air intake.
  { name: "tower platform", outline: box(955, 970.05, 353.5, 378), foot: -4.3, walls: "metal", roof: flat({ y: -1.05, cover: "metal", coping: "metal" }) },
  { name: "air intake", outline: box(957.6, 966.4, 358.7, 376), foot: -1.5, walls: "metal", roof: flat({ y: 2.6, cover: "metal", coping: "metal" }), faces: (["n", "e", "s", "w"] as const).map((on) => ({ on, rows: [row(up(-0.8), (l: number) => [l / 2], slats(on === "n" || on === "s" ? 8.2 : 16.6, 2.9, on === "n" || on === "s" ? 4 : 8))] })) },
  { name: "cooling towers", outline: box(956.6, 967.3, 357.7, 376.9), foot: 2.3, soffit: "metal", walls: tan, roof: flat({ y: 7.6, parapet: 1.25, wall: 0.9, cover: "concrete", coping: tan, copingOut: 0 }) },
  { name: "tower stair", outline: box(956.9, 961.9, 376.2, 380), foot: 2.3, soffit: "metal", walls: tan, roof: flat({ y: 9.2, parapet: 0.85, wall: 0.3, coping: tan, copingOut: 0 }) },
  // The entry: offices to the east, a glass hall to the south, and a porch in the corner, all under one hip.
  { name: "entry roof", outline: [[942.6, 313.95], [961.4, 313.95], [961.4, 322.7], [950.8, 322.7], [950.8, 330], [942.6, 330]], foot: -8, soffit: "limestone", walls: "concrete", roof: { ...roof([952.99, -5.62, 317.64, 26.3, 0.2], [945.1, -5.58, 323.71, 26.2, 270]), over: 0.22 } },
  {
    name: "offices", outline: box(949.4, 961.5, 313.75, 329.8), roof: flat({ y: -7.6, cover: "gravel" }),
    faces: [
      { on: "n", rows: [row(up(-10.35), beside([952.55, 313.75], [955.7, 313.75], [958.9, 313.75]), office), row(up(-14.1), beside([952.55, 313.75], [955.7, 313.75], [958.9, 313.75]), { ...office, fill: { kind: "louvre", finish: "metal", pitch: 0.2 } })] },
      { on: "w", rows: [row(up(-10.35), beside([949.4, 316.4], [949.4, 319.5]), office), row(up(-14.1), beside([949.4, 316.4], [949.4, 319.5]), office)] },
    ],
  },
  {
    name: "glass hall", outline: box(942.95, 949.6, 322.2, 329.7), walls: "metal", roof: flat({ y: -7.9, cover: "gravel" }),
    faces: [
      { on: "w", rows: [
        row(up(-10.55), beside([942.95, 325.95]), glass(6.9, 2.5, 3)), row(up(-13.25), beside([942.95, 325.95]), glass(6.9, 2.6, 3)),
        row(up(-15.5), beside([942.95, 323.6], [942.95, 328.3]), glass(2.2, 2.15, 1)),
        row(up(-15.55), beside([942.95, 325.95]), glassDoors({ w: 2.2, h: 2.2, deep: 0.08, surround: null, doors: { leaves: 2, leaf: 2.1, finish: "metal" } })),
      ] },
      { on: "n", rows: [row(up(-10.55), beside([946.2, 322.2]), glass(6.1, 2.5, 3)), row(up(-13.25), beside([946.2, 322.2]), glass(6.1, 2.6, 3)), row(up(-15.5), beside([946.2, 322.2]), glass(6.1, 2.15, 3))] },
    ],
  },
];

/** The cast head over the stair window. */
function stoneCap() {
  return row(up(2.15), beside([963.6, 313.6]), panel({ w: 2.9, h: 2, deep: 0.02, fill: { kind: "blind", finish: "concrete" } }));
}

/** A flue with a fin wound round it. */
const flue = (x: number, z: number, foot: number, top: number, radius: number): Part => ({ sink }) => {
  turnedShaft(sink, "steel", [x, foot, z], [[0, radius], [top - foot, radius]], sink.far ? 6 : 16, true);
  if (sink.far) return;
  const steps = 44, from = foot + 1.6;
  for (let i = 0; i < steps; i++) block(sink, "steel", facing(x, 0, z, i * 26), [-0.15, 0.15], [from + ((top - 0.2 - from) * i) / steps, from + ((top - 0.2 - from) * (i + 1.4)) / steps], [radius - 0.02, radius + 0.09]);
};
const fan = (x: number, z: number): Part => ({ sink }) => {
  turnedShaft(sink, "steel", [x, 7.6, z], [[0, 2.45], [1.9, 2.6], [2.2, 2.6], [2.2, 2.35], [1.5, 2.3]], sink.far ? 10 : 24, false);
  turnedShaft(sink, "metal", [x, 9, z], [[0, 2.32], [0.02, 2.3]], sink.far ? 10 : 24, true);
  if (!sink.far) for (let i = 0; i < 4; i++) block(sink, "steel", facing(x, 0, z, i * 45), [-2.4, 2.4], [9.3, 9.4], [-0.12, 0.12], { back: true });
};

export const energyPlant = hallSite(
  {
    name: "East District Energy Plant", floor, walls: "sandstoneThin", masses,
    parts: [
      flue(945.3, 348.5, 2.4, 11.35, 0.5), flue(944.7, 356.5, 2.1, 11.35, 0.5), fan(961.9, 362.6), fan(962, 372),
      columns({ at: [[943.1, 314.95], [943.1, 321.9]], foot: -16.4, top: -7.95, radius: 0.44, finish: "concrete", base: 0, capital: 0 }),
      wall({ from: [926.6, 330.35], to: [941.1, 330.35], thick: 0.4, top: -12.9, finish: "boards" }),
      vents({ at: [[956, 331], [964, 331], [956, 338], [964, 338], [956, 345], [964, 345]], y: -3.9, high: 1.4, radius: 0.22 }),
      ...[349.6, 350.6, 360.2, 361.4].map((z): Part => ({ sink }) => { if (!sink.far) turnedShaft(sink, "metal", [939.3, -5.2, z], [[0, 0.11], [5.2, 0.11]], 8, true); }),
      duct(965.4, 967.2, 361.9, 364, -1, 6, tan), duct(966.8, 969.8, 371.2, 372.4, 5.6, 6.1, tan),
    ],
  },
  { footprints: [301963744], asDrawn: true },
);
