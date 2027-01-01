import {
  blocks, box, even, flat, hallSite, louvred, middle, plant, railing, row, serviceDoor, steps, wall,
  type FaceSpec, type Mass, type Opening, type Part, type Pt, type ScanPlane,
} from "../kit/index.ts";
import { buttresses, drum, slab, tudor, under } from "./parts/south.ts";

// West District Energy Plant: the coursed red sandstone power house of 1909, with a black glass and louvre storey and
// the boiler stacks of 1992 standing up out of it.
// Outline: survey, way 46371965. Heights, roofs and machines: laser scan, 2020. West gable and south side: photograph
// WDEP-today, 2024, camera solved to about 0.25 m. The scan puts the west gable 2.7 m outside the survey line.
// GUESS: everything seen from the yard. The machines there are plain boxes of the measured size, and the east gable
// repeats the west one.

const floor = 0; // Heights are scene heights. The street is at -2.4.
// Rock-faced courses, browner and rougher than at Hale, with weathered buff trimmings.
const stone = blocks({ high: 0.29, long: 0.78, gap: 0.012, rough: 0.62, vary: 0.12, broken: true, joint: [0.36, 0.25, 0.19], mix: [{ color: [0.47, 0.265, 0.175], share: 3 }, { color: [0.53, 0.31, 0.205], share: 3 }, { color: [0.41, 0.22, 0.14], share: 2 }] });
const trim = blocks({ high: 0.6, long: 1.1, gap: 0.006, rough: 0.12, vary: 0.08, joint: [0.42, 0.36, 0.28], mix: [{ color: [0.62, 0.53, 0.41], share: 2 }, { color: [0.55, 0.47, 0.36], share: 1 }] });
const paint = blocks({ high: 2.4, long: 2.2, gap: 0.02, rough: 0.05, vary: 0.06, joint: [0.42, 0.38, 0.33], mix: [{ color: [0.66, 0.64, 0.58], share: 5 }, { color: [0.58, 0.52, 0.44], share: 1 }] });

const planes = (...p: ScanPlane[]) => p;
const ledge = { finish: trim, high: 0.16, horn: 0.1, out: 0.07 } as const;
/** Black oak and leaded glass: small panes above, tall panels below. The pointed frames are laid over them. */
const leaded = (w: number, h: number, rise: number, across: number): Opening => ({
  w, h: h + 0.1, head: "segment", rise, deep: 0.35, surround: null, sill: ledge,
  fill: { kind: "sash", finish: "black", frame: 0.1, lights: [across, 1], transom: 0.5, upper: [across, 3], bar: 0.07 },
});
const big = leaded(3.3, 3.78, 0.95, 5), tall = leaded(1.55, 3.5, 0.75, 3);
const doorway: Opening = { w: 3.1, h: 4.7, head: "segment", rise: 0.95, deep: 0.45, surround: null, sill: null, fill: { kind: "doors", finish: "black", style: "panelled", leaves: 4, leaf: 2.85, upper: [5, 3] } };

const mid = 137.27; // middle of the high hall
const [front, back] = [123.9, 153.4];
const coping = { over: 0.07, overRake: 0.05, cover: trim, edge: trim, gutter: null, thick: 0.22 } as const;
const plinth = [{ y: -1.42, high: 0.16, out: 0.06, finish: trim }] as const;

/** A stone gable that steps up to a square top, with a pier at each end. */
const gableEnd = (name: string, x0: number, x1: number, faces: readonly FaceSpec[]): Mass[] => [
  under(name, box(x0, x1, 128.9, 145.64), planes([x0, 5.55, mid - 4.67, 23.2, 0], [x0, 5.55, mid + 4.67, 23.2, 180]), { walls: stone, bands: plinth, faces, edges: coping }),
  { name: `${name} top`, outline: box(x0, x1, mid - 2.07, mid + 2.07), foot: 4, walls: stone, roof: flat({ y: 7.9, parapet: 0.25, wall: 0.8, coping: trim, copingHigh: 0.2, copingOut: 0.07 }) },
  ...[[128.0, 129.0], [145.54, 146.54]].map(([z0, z1], i): Mass => ({ name: `${name} pier ${i}`, outline: box(x0 - 0.1, x1 + 0.05, z0, z1), walls: stone, bands: plinth, roof: flat({ y: 4.2, parapet: 0.2, coping: trim, copingHigh: 0.16, copingOut: 0.07 }) })),
];

const bay = (i: number) => 128.1 + 3.95 * i; // buttresses of the south side
const wingBay = [109.5, 113.45, 117.4, 121.3, 125.2];
const box1 = { z0: 128.5, z1: 146.05, x0: 126.7, x1: 151.6 };
const roofHigh = planes([133.1, 8.89, 132.8, 26.3, 0], [137.56, 8.44, 142.09, 25.9, 180]);

const masses: Mass[] = [
  ...gableEnd("west gable", front, 125.6, [{ on: 3, rows: [row(-1.26, (_, on) => [on(front, mid - 4.55), on(front, mid + 4.55)], big), row(-2.05, (_, on) => [on(front, mid)], doorway)] }]),
  ...gableEnd("east gable", 151.95, back, [{ on: 1, rows: [row(-1.26, (_, on) => [mid - 4.55, mid, mid + 4.55].map((z) => on(back, z)), big)] }]),
  {
    name: "power house", outline: box(125.4, 152.1, 128.3, 146), walls: stone, bands: [...plinth, { y: 3.0, high: 0.14, out: 0.05, finish: trim }], roof: flat({ y: 4.05, parapet: 0 }),
    faces: [{ on: 2, rows: [row(-1.26, (_, on) => Array.from({ length: 6 }, (_, i) => on(bay(i + 0.5), 146)), tall)] }],
  },
  // What is left of the first roof, seen in the slot between the gable and the glass.
  under("old roof", box(125.5, 126.75, 128.6, 145.95), planes([126, 5.05, 132.6, 21, 0], [126, 5.05, 141.94, 21, 180]), { foot: 3.6, walls: "black", edges: { over: 0, overRake: 0, cover: "black", edge: "black", gutter: null, thick: 0.05 } }),
  under("black storey", box(box1.x0, box1.x1, box1.z0, box1.z1), roofHigh, {
    foot: 4.0, soffit: "black", walls: "black", edges: { over: 0.25, overRake: 0.12, cover: "black", edge: "black", gutter: null, thick: 0.16 },
    faces: [
      { on: 2, rows: [row(4.3, middle(), louvred({ w: 24.3, h: 2.02, cols: 13, stone: 0.07, stoneFinish: "black", deep: 0.1, fill: { kind: "louvre", finish: "black" } }))] },
      { on: [1, 3], walls: "black" },
    ],
  }),
  { name: "boiler house north", outline: box(139.8, 151.5, 127.2, 134.2), foot: 3, walls: paint, roof: flat({ y: 10.45, parapet: 0.1, coping: "metal" }) },
  { name: "boiler house south", outline: box(139.8, 151.5, 134, 141.1), foot: 6, walls: paint, roof: flat({ y: 11.3, parapet: 0.1, coping: "metal" }) },
  ...([[143, 129.75, 16.1], [148.3, 129.75, 16.1], [143.1, 138, 15.3], [148.5, 138, 15.3]] as const).flatMap(([x, z, y], i): Mass[] => [
    { name: `boiler ${i}`, outline: box(x - 2.2, x + 2.2, z - 1.75, z + 1.75), foot: 10, walls: paint, bands: [{ y: 13, high: 0.18, out: 0.08, finish: "steel" }, { y: 14.6, high: 0.18, out: 0.08, finish: "steel" }], roof: flat({ y, parapet: 0.05, coping: "steel" }) },
  ]),

  // The long low wing to the north. Its walls stand up as a parapet round a tile roof.
  {
    name: "wing west wall", outline: box(125.9, 127, 105.3, 128.4), walls: stone, bands: plinth, roof: flat({ y: 3.95, parapet: 0, coping: trim }),
    faces: [{ on: 3, rows: [
      row(-1.26, (_, on) => [115.45, 119.4, 123.25].map((z) => on(125.9, z)), tall),
      row(-1.45, (_, on) => [on(125.9, 111.5)], { ...tall, h: 3.79, sill: null, fill: { kind: "doors", finish: "black", style: "panelled", leaves: 2, leaf: 2.2, upper: [3, 2] } }),
      row(0.2, (_, on) => [on(125.9, 107.5)], { w: 0.75, h: 1.7, deep: 0.06, sill: null, surround: null, fill: { kind: "blind", finish: trim } }),
    ] }],
  },
  { name: "wing east wall", outline: box(138.7, 139.9, 105.3, 128.4), walls: stone, roof: flat({ y: 3.9, parapet: 0, coping: trim }), faces: [{ on: 1, rows: [row(-1.26, (_, on) => [on(139.9, 108.2), on(139.9, 111.6)], tall)] }] },
  under("wing north gable", box(125.9, 139.9, 105.1, 106.35), planes([128, 4.95, 106, 23.2, 270], [137.8, 4.95, 106, 23.2, 90]), { walls: stone, bands: plinth, edges: coping, faces: [{ on: 0, rows: [row(-1.26, middle(-4.2, 0, 4.2), { ...big, w: 2.6 })] }] }),
  under("wing roof", box(126.9, 138.8, 106.2, 128.6), planes([129.42, 4.41, 117.35, 25.7, 270], [135.42, 4.59, 115.82, 25.8, 90]), { foot: 2.6, walls: stone, edges: { over: 0, overRake: 0, gutter: null, edge: trim, thick: 0.08 } }),
  { name: "roof house", outline: box(132.1, 136.4, 125.1, 128.6), foot: 4, walls: stone, roof: flat({ y: 6.85, parapet: 0.1, coping: trim }) },

  { name: "yard deck", outline: box(139.8, 151.7, 113, 128.2), walls: "concrete", roof: flat({ y: 3.1, parapet: 0.1, coping: "metal" }), faces: [{ on: 0, rows: [row(-1.98, middle(-3), serviceDoor()), row(-0.6, middle(1.5), louvred({ w: 3.4, h: 2.4, fill: { kind: "louvre", finish: "steel" } }))] }] },
  { name: "tank house", outline: box(151.9, 159.5, 95.6, 113.6), walls: "panels", roof: flat({ y: 6.25, parapet: 0.12, coping: "metal" }), faces: [{ on: 1, rows: [row(-2.62, [3], serviceDoor()), row(-2.92, [14], serviceDoor()), row(1.5, even(3), louvred({ w: 2.2, h: 1.6, fill: { kind: "louvre", finish: "steel" } }))] }] },
  { name: "corner house", outline: box(140, 147.6, 95.4, 101.1), walls: "concrete", roof: flat({ y: 2.3, parapet: 0.1, coping: "metal" }), faces: [{ on: 2, rows: [row(-2.4, middle(), serviceDoor())] }] },
  { name: "long shed", outline: box(126.8, 139.6, 101, 102.9), walls: "concrete", roof: flat({ y: 2.6, parapet: 0.05, coping: "metal" }) },
  under("gate house", box(164.6, 174.9, 95.05, 105.4), planes([165.34, 1.48, 99.59, 24.1, 270], [173.73, 1.76, 99.73, 24.8, 90], [169.9, 1.48, 95.24, 24.5, 0], [170.11, 1.49, 104.22, 24.6, 180]), {
    walls: stone, flatAt: 3.0, edges: { over: 0.5, soffit: "wood" }, faces: [{ on: [0, 3], rows: [row(-1.2, even(3), { w: 1.3, h: 1.4, deep: 0.15, surround: { finish: trim, wide: 0.14, out: 0.02 }, sill: {}, fill: { kind: "sash", finish: "metal", lights: [2, 2] } })] }, { on: 2, rows: [row(-3.17, middle(), serviceDoor())] }],
  }),
  { name: "pump house", outline: box(152.5, 159.4, 121.4, 124.6), walls: "concrete", roof: flat({ y: 2.5, parapet: 0.1, coping: "metal" }), faces: [{ on: 0, rows: [row(-2.4, middle(), serviceDoor())] }] },
  { name: "transformer house", outline: box(155.7, 160, 136.2, 143), walls: "concrete", roof: flat({ y: 4.8, parapet: 0.1, coping: "metal" }) },
];

/** Limestone strings that follow the slopes of the west gable, and thin posts and rails on the black glass. */
const lines: Part = ({ sink }) => {
  if (sink.far) return;
  const t = Math.tan((23.2 * Math.PI) / 180), x = front - 0.05;
  for (const d of [-1, 1]) {
    const p = (u: number, drop: number): [number, number, number] => [x, 5.55 + (4.67 - u) * t - 0.95 - drop, mid + d * u];
    sink.face(trim, [p(0.85, 0.13), p(8.2, 0.13), p(8.2, 0), p(0.85, 0)], [-1, 0, 0]);
    sink.face(trim, [p(0.85, 0), p(8.2, 0), [front, p(8.2, 0)[1], mid + d * 8.2], [front, p(0.85, 0)[1], mid + d * 0.85]], [0, 1, 0]);
    sink.face(trim, [p(0.85, 0.13), p(8.2, 0.13), [front, p(8.2, 0.13)[1], mid + d * 8.2], [front, p(0.85, 0.13)[1], mid + d * 0.85]], [0, -1, 0]);
  }
  sink.quiet = true;
  const roof = (z: number) => Math.min(8.89 + (z - 132.8) * Math.tan((26.3 * Math.PI) / 180), 8.44 - (z - 142.09) * Math.tan((25.9 * Math.PI) / 180)) - 0.16;
  const bar = 0.025, g = box1.x0 - 0.025;
  for (let z = 129.6; z < 146; z += 1.52) sink.face("dark", [[g, 4.1, z - bar], [g, 4.1, z + bar], [g, roof(z), z + bar], [g, roof(z), z - bar]], [-1, 0, 0]);
  for (let y = 5.2; y < 10.6; y += 0.95) {
    const z0 = Math.max(box1.z0, 132.8 + (y + 0.2 - 8.89) / Math.tan((26.3 * Math.PI) / 180)), z1 = Math.min(box1.z1, 142.09 - (y + 0.2 - 8.44) / Math.tan((25.9 * Math.PI) / 180));
    sink.face("dark", [[g, y - bar, z0], [g, y - bar, z1], [g, y + bar, z1], [g, y + bar, z0]], [-1, 0, 0]);
  }
  sink.quiet = false;
};

const south = (i: number): Pt => [bay(i), 146];
const parts: Part[] = [
  lines,
  tudor({ at: [[front, mid - 4.55], [front, mid + 4.55]], faces: "w", y: -1.26, w: 3.3, h: 3.78, rise: 0.95, wide: 0.42, deep: 0.3, finish: trim }),
  tudor({ at: [[front, mid]], faces: "w", y: -2.05, w: 3.1, h: 4.6, rise: 0.95, wide: 0.42, deep: 0.4, finish: trim }),
  tudor({ at: [-4.55, 0, 4.55].map((d): Pt => [back, mid + d]), faces: "e", y: -1.26, w: 3.3, h: 3.78, rise: 0.95, wide: 0.42, deep: 0.3, finish: trim }),
  tudor({ at: [0, 1, 2, 3, 4, 5].map((i): Pt => [bay(i + 0.5), 146]), faces: "s", y: -1.26, w: 1.55, h: 3.5, rise: 0.75, wide: 0.42, deep: 0.3, finish: trim }),
  tudor({ at: [115.45, 119.4, 123.25].map((z): Pt => [125.9, z]), faces: "w", y: -1.26, w: 1.55, h: 3.5, rise: 0.75, wide: 0.42, deep: 0.3, finish: trim }),
  tudor({ at: [[125.9, 111.5]], faces: "w", y: -1.45, w: 1.55, h: 3.69, rise: 0.75, wide: 0.42, deep: 0.3, finish: trim }),
  tudor({ at: [[139.9, 108.2], [139.9, 111.6]], faces: "e", y: -1.26, w: 1.55, h: 3.5, rise: 0.75, wide: 0.42, deep: 0.3, finish: trim }),
  tudor({ at: [-4.2, 0, 4.2].map((d): Pt => [132.9 + d, 105.1]), faces: "n", y: -1.26, w: 2.6, h: 3.78, rise: 0.85, wide: 0.42, deep: 0.3, finish: trim }),
  slab({ at: [front, mid], faces: "w", wide: 1.75, y: [4.9, 5.05], deep: 0.12, finish: trim, far: false }), slab({ at: [front, mid], faces: "w", wide: 1.6, y: [5.05, 7.35], deep: 0.06, finish: trim }),
  buttresses({ at: [0, 1, 2, 3, 4, 5].map(south), faces: "s", wide: 0.8, plinth: -1.42, stages: [[1.35, 0.85], [2.75, 0.5], [3.95, 0.22]], finish: stone, cap: trim }),
  buttresses({ at: wingBay.map((z): Pt => [125.9, z]), faces: "w", wide: 0.75, plinth: -1.42, stages: [[1.6, 0.6], [2.8, 0.36], [3.7, 0.18]], finish: stone, cap: trim }),
  buttresses({ at: [[125.9, 105.75]], faces: "w", wide: 0.9, plinth: -1.42, stages: [[4.05, 0.45]], finish: stone, cap: trim }),
  // Steel downpipes at both ends of the louvres.
  ...[127, 151.1].map((x) => slab({ at: [x, 146.1], faces: "s", wide: 0.16, y: [-2, 6.5], deep: 0.16, finish: "steel", far: false })),
  steps({ at: [front, mid], faces: "w", wide: 3.9, top: -2.05, bottom: -2.42, landing: 0.35, tread: 0.32, finish: stone, cheeks: null, rails: null }),
  steps({ at: [125.9, 111.5], faces: "w", wide: 1.8, top: -1.47, bottom: -2.42, landing: 0.9, tread: 0.32, finish: "concrete", cheeks: null, rails: "sides" }),
  drum({ at: [128.75, 133.6], radius: 1.25, foot: 8, top: 13, collar: 10.6, finish: paint }), drum({ at: [128.85, 141.8], radius: 1.25, foot: 7.5, top: 12.9, collar: 10.4, finish: paint }),
  ...([[143, 129.75, 16.1, 17.7], [148.3, 129.75, 16.1, 17.7], [143.2, 138.3, 15.3, 17.6], [148.6, 138.3, 15.3, 17.6]] as const).map(([x, z, foot, top]) => drum({ at: [x, z], radius: 1.08, foot, top, finish: paint })),
  drum({ at: [145.75, 140.3], radius: 0.5, foot: 11, top: 14.2, finish: paint }), drum({ at: [151.0, 140.3], radius: 0.5, foot: 11, top: 14.2, finish: paint }), drum({ at: [131.5, 141.4], radius: 0.4, foot: 8, top: 10.6, finish: paint }),
  slab({ at: [141, 138.3], faces: "w", wide: 2.2, y: [14.95, 15.05], deep: 1.3, finish: "steel", far: false }),
  railing({ path: [[140.95, 15.05, 137.25], [139.75, 15.05, 137.25], [139.75, 15.05, 139.35], [140.95, 15.05, 139.35]], high: 1.05, finish: "steel" }),
  // Coolers on the yard deck.
  ...([[142.9, 119.5, 4.4, 4.9], [148.4, 119.5, 4.4, 4.9], [143, 125.9, 3.9, 2.4], [148.3, 125.9, 3.9, 2.4]] as const).map(([x, z, high, deep]) => plant({ at: [x, z], y: 3.1, size: [4.1, high, deep] })),
  wall({ from: [160.6, 119], to: [160.6, 145], thick: 0.5, top: 1.4, finish: stone, cap: trim }), wall({ from: [153.5, 145], to: [160.6, 145], thick: 0.5, top: 1.45, finish: stone, cap: trim }),
];

export const westEnergyPlant = hallSite({ name: "West District Energy Plant", floor, walls: stone, masses, parts }, { footprints: ["West District Energy Plant"], asDrawn: true });
