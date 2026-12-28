import {
  beside, block, facing, Frame, glassDoors, hallSite, lamp, louvred, middle, plant, railing, row, scanned, serviceDoor, steps, storefront,
  turnedShaft, vents, woodDoors,
  type Finish, type Part, type Pt, type ScanPlane,
} from "../kit/index.ts";
import {
  awning, band, boxOf, brown, buffBrick, creamBrick, charcoal, crest, green, level, on, orange, patio, plain,
  red, redPaint, shopfront, stucco, tan, white, windows, type Wall,
} from "./kit.ts";
import { recessed, shopBounds } from "./eastEntries.ts";
import { claim, ringOf } from "./plan.ts";
import { shopSigns, type Sign } from "./signs.ts";

// 13th Street from the alley north of 1144 to College. Scene elevations from the 2020 scan.
// Unseen rear walls are left plain. The Corner and the two small rear additions use average roof levels.
const north: Wall = ["w", -445.25], street: Wall = ["w", -446.34], college: Wall = ["s", 140.03];
const rust = plain([0.27, 0.1, 0.07]), slate = plain([0.13, 0.15, 0.17]);
const front = (z: number) => z < 64 ? north : street;
const at = (z: number) => beside(on(front(z), z));

// High shop ceilings, but door leaves stay the same height as the pavement climbs.
function entry(z: number, top: number, w = 1.1, finish: Finish = "metal", deep = 0.7) {
  const y = level(front(z), z);
  return row(y, at(z), glassDoors({ w, h: top - y, deep, surround: null, doors: { leaves: w > 1.4 ? 2 : 1, leaf: 2.12, finish } }));
}

function display(from: number, to: number, sill: number, top: number, cols: number, finish: Finish = "metal", lights: [number, number] = [1, 1]) {
  return row(sill, at((from + to) / 2), storefront({
    w: to - from, h: top - sill, deep: 0.12, cols, stoneFinish: finish, stone: 0.07,
    fill: { kind: "sash", finish, lights, frame: 0.045, glass: "glassOffice" },
  }));
}

// Projecting trim measured from one datum, even across several shops on the slope.
function trim(wall: Wall, a: number, b: number, bottom: number, top: number, out: number, finish: Finish): Part {
  // The west faces swing a few centimetres either side of the nominal line.
  if (wall[0] === "w") return ({ sink }) =>
    block(sink, finish, facing(wall[1], 0, a, 270), [0, b - a], [bottom, top], [-0.1, out]);
  const y = level(wall, (a + b) / 2);
  return band(wall, a, b, bottom - y, top - y, out, finish);
}

function brackets(wall: Wall, a: number, b: number, count: number, y: number, finish: Finish): Part {
  return ({ sink }) => {
    if (sink.far) return;
    const f = facing(wall[1], y, a, 270);
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) * (b - a) / count;
      block(sink, finish, f, [u - 0.075, u + 0.075], [-0.24, 0], [-0.03, 0.25]);
      block(sink, finish, f, [u - 0.09, u + 0.09], [-0.1, 0], [0.25, 0.37]);
    }
  };
}


// Splayed displays measured against the door leaves. The depths are estimates.
const tea = recessed("1138", { z: 49.02, width: 1.69, depth: 0.95, inset: 0.28, head: 13.83, sill: 12.41, base: red, metal: "steel", door: redPaint });
const stock = recessed("1138", { z: 54.73, width: 2.16, depth: 1.32, inset: 0.14, head: 14.36, sill: 12.18, base: "whitePaint", metal: "whitePaint", door: slate, leaf: 1.08, grid: true });
const southShop = recessed("1138", { z: 60.5, width: 1.52, depth: 0.78, inset: 0.22, head: 14.54, sill: 12.55, base: slate, metal: "steel" });
const lowerShop = recessed("1124", { z: 89.03, width: 1.84, depth: 0.8, inset: 0.11, head: 15.99, sill: 13.86, base: redPaint, metal: redPaint, door: "metal", pair: true });
const grocer = recessed("1130", { z: 76.96, width: 3.5, depth: 0.97, inset: 0.39, head: 15.94, sill: 13.43, base: red, metal: "steel", door: "whitePaint", leaf: 1.11 });
const burrito = recessed("1124", { z: 97.27, width: 1.84, depth: 1.22, inset: 0.34, head: 16.04, sill: 14.02, base: red, metal: "black" });
const masala = recessed("1116", { z: 114.66, width: 1.55, depth: 0.81, inset: 0.23, head: 16.94, sill: 14.64, base: tan, metal: "black", door: "steel" });
const shackDoor = recessed("1110", { z: 119.91, width: 2.35, depth: 1.14, inset: 0.21, head: 17.36, sill: 15.09, base: red, metal: "metal", pair: true });

// Pitches and directions fitted to the main planes, omitting raised mechanical equipment.
const roof = (...planes: ScanPlane[]) => scanned(planes, {
  cover: "gravel", over: 0, overRake: 0, gutter: null, raised: { up: 0.18, high: 0.07, coping: "steel" },
});

// Pedestal tables set between two slatted metal chairs. Their exact spacing is an estimate.
// The chair backs define the obstruction even when the distant mesh omits the seats.
function table(x: number, z: number, turn = 270): Part {
  return ({ sink, ground, low }) => {
    const f = facing(x, ground(x, z), z, turn);
    low([[-0.82, -0.35], [0.82, -0.35], [0.82, 0.35], [-0.82, 0.35]].map(([u, w]) => {
      const [a, , b] = f.at(u, 0, w);
      return [a, b];
    }));
    if (sink.far) return;
    block(sink, "wood", f, [-0.33, 0.33], [0.72, 0.77], [-0.34, 0.34], { back: true });
    turnedShaft(sink, "black", f.origin, [[-0.05, 0.25], [0.04, 0.25], [0.1, 0.045], [0.72, 0.045]], 10);
    for (const sign of [-1, 1]) {
      const g = f.shift(0.57 * sign);
      block(sink, "metal", g, [-0.21, 0.21], [0.41, 0.45], [-0.21, 0.21], { back: true });
      for (const u of [-0.18, 0.18]) for (const d of [-0.18, 0.18])
        block(sink, "black", g, [u - 0.016, u + 0.016], [-0.05, sign * u > 0 ? 0.89 : 0.41], [d - 0.016, d + 0.016], { back: true });
      const back = g.shift(0.18 * sign);
      for (const y of [0.62, 0.74, 0.86]) block(sink, "black", back, [-0.018, 0.018], [y - 0.03, y + 0.03], [-0.18, 0.18], { back: true });
    }
  };
}

function shade(x: number, z: number, y: number, turn = 270): Part {
  return ({ sink }) => {
    if (sink.far) return;
    const f = facing(x, y, z, turn);
    block(sink, "metal", f, [-0.06, 0.06], [0, 0.14], [-0.11, 0.08]);
    block(sink, "metal", f, [-0.018, 0.018], [0.05, 0.09], [0.08, 0.53]);
    turnedShaft(sink, "metal", f.at(0, 0, 0.51), [[-0.16, 0.17], [-0.12, 0.17], [0, 0.055], [0.09, 0.03]], 12, true);
    turnedShaft(sink, "whitePaint", f.at(0, 0, 0.51), [[-0.19, 0.025], [-0.16, 0.12]], 10);
  };
}

// The long hood and transoms stay level. The four storefronts below step up separately.
const alley: Wall = ["s", 63.65];
const shops = hallSite({
  name: "1138 to 1144 13th Street", floor: 0, walls: orange,
  masses: [
    boxOf("1138 to 1144 13th", ringOf("1138"), 20.24, orange, [
      { on: 5, rows: [
        entry(42.24, 14.16, 1.08, "whitePaint", 0.18),
        display(42.94, 46.04, 11.68, 14.16, 1, "whitePaint", [1, 2]),
        row(11.39, at(43.5), louvred({ w: 0.86, h: 0.23, fill: { kind: "louvre", finish: "whitePaint" } })),
        display(46.62, 48.12, 12.41, 13.83, 2, "steel"), tea.opening,
        display(49.94, 51.61, 12.41, 13.83, 2, "steel"),
        display(52.19, 53.58, 12.18, 14.36, 1, "whitePaint", [4, 5]),
        stock.opening,
        display(55.88, 57.34, 12.18, 14.36, 1, "whitePaint", [4, 5]),
        display(57.92, 59.68, 12.55, 14.54, 1, "steel"), southShop.opening, display(61.32, 63.15, 12.55, 14.54, 1, "steel"),
        display(41.65, 46.04, 14.9, 15.65, 2, green, [10, 3]),
        display(46.61, 51.61, 14.9, 15.65, 2, green, [11, 3]),
        display(52.19, 57.34, 14.9, 15.65, 3), display(57.87, 63.21, 14.9, 15.65, 3),
        windows(north, 16.48, [42.65, 44.13, 46.27, 47.75, 49.89, 51.37, 53.51, 54.99, 57.13, 58.61, 60.75, 62.23], 1, 1.92, rust),
      ], bands: [
        { y: 15.7, high: 0.26, finish: rust }, { y: 16.26, high: 0.16, finish: brown }, { y: 18.86, high: 0.09, finish: brown },
        { y: 19.83, high: 0.32, finish: rust },
      ] },
      { on: 4, rows: [
        ...shopfront(alley, { from: -444.95, to: -442.7, head: 2.35, sill: 0.52, frame: "steel" }),
        row(14.9, beside([-443.84, 63.64]), storefront({ w: 2.12, h: 0.75, cols: 1, fill: { kind: "sash", lights: [9, 3], finish: green } })),
        windows(alley, 16.48, [-442.68, -434.12, -430.38], 1, 1.92, rust),
        row(16.07, beside([-437.86, 63.66]), serviceDoor({ doors: { finish: "wood", style: "panelled", leaves: 1 } })),
      ] },
      { on: 0, rows: [windows(["n", 41.2], 16.48, [-440, -437.6], 1, 1.92, rust)] },
    ], {
      bands: [{ y: 16.26, high: 0.16, finish: brown }],
      roof: roof([-444.55, 18.86, 41.9, 6.28, 356.07], [-444.55, 20.05, 52, 5.87, 186.7]),
    }),
  ],
  parts: [
    tea.draw, stock.draw, southShop.draw,
    ({ sink }) => {
      const hood = facing(-445.16, 14.66, 41.12, 270.43);
      // The low ridge drains north and south behind a level parapet.
      block(sink, orange, hood, [0, 22.51], [4.02, 5.55], [-0.36, 0.065], { back: true });
      block(sink, rust, hood, [0, 22.51], [5.26, 5.59], [-0.38, 0.09], { back: true });
      block(sink, brown, hood, [0, 22.51], [4.19, 4.28], [0.065, 0.105]);
      block(sink, "steel", hood, [0.17, 22.44], [0, 0.19], [-0.08, 1.38]);
      if (sink.far) return;
      for (const u of [0.4, 3.2, 5.2, 8, 10.78, 11.77, 15.57, 16.48, 19.2, 22.22]) {
        block(sink, "metal", hood, [u - 0.04, u + 0.04], [-0.09, 0], [-0.04, 1.28]);
        for (const d of [-0.02, 0.02]) sink.face("metal", [
          hood.at(u + d, 0.15, 1.26), hood.at(u + d, 0.21, 1.26),
          hood.at(u + d, 1.22, 0), hood.at(u + d, 1.16, 0),
        ], [0, 0, Math.sign(d)]);
      }
    },
    // Covered alley lights and the painted wood surround of the upstairs door.
    ...[-433.65, -430.08].flatMap(x => [
      trim(alley, x - 0.69, x + 0.69, 13.33, 15.24, 0.091, brown),
      trim(alley, x - 0.61, x + 0.61, 13.4, 15.16, 0.11, "boarding"),
    ]),
    ...[-438.48, -437.24].map(x => trim(alley, x - 0.08, x + 0.08, 16.07, 18.33, 0.12, "wood")),
    trim(alley, -438.64, -437.08, 18.3, 18.48, 0.15, "wood"),
    trim(["w", -445.16], 42.97, 45.91, 14.18, 14.62, 0.145, white),
    trim(["w", -445.16], 44.02, 46.04, 11.03, 11.68, 0.1, "whitePaint"),
    trim(["w", -445.16], 42.92, 46.06, 11.64, 11.7, 0.13, "whitePaint"),
    ...[[46.56, 48.17], [49.87, 51.68]].map(([a, b]) => trim(north, a, b, 12.38, 12.43, 0.13, "whitePaint")),
    trim(north, 53.36, 56.1, 14.96, 15.62, 0.068, charcoal),
    trim(["w", -445.16], 46.56, 51.68, 13.84, 14.65, 0.18, white),
    ...[[46.56, 48.17], [49.87, 51.68]].map(([a, b]) => trim(["w", -445.16], a, b, 11.09, 12.4, 0.16, red)),
    ...[[52.15, 53.59], [55.87, 57.38]].map(([a, b]) => trim(north, a, b, 11.35, 12.17, 0.08, white)),
    ...[[57.84, 59.74], [61.26, 63.26]].map(([a, b]) => trim(north, a, b, 11.75, 12.55, 0.13, slate)),
    crest(north, [[48.5, 20.22], [48.52, 20.74], [56.2, 20.74], [56.22, 20.22]], 19.8, orange),
    plant({ at: [-436, 54], y: 19.73, size: [1.15, 0.86, 3.12], kind: "screen" }),
    trim(north, 48.46, 56.25, 20.48, 20.76, 0.13, rust),
    trim(north, 51.68, 53.06, 19.44, 20.05, 0.13, brown),
    brackets(north, 51.7, 53.04, 5, 19.94, tan),
    steps({ at: [-437.24, 64.24], faces: "w", top: 16.07, wide: 1.18, landing: 1.32, tread: 0.26, riser: 0.19, finish: "steel", cheeks: null }),
    railing({ path: [[-438.56, 16.07, 64.76], [-437.3, 16.07, 64.76], [-437.3, 16.07, 63.68]] }),
    ({ sink }) => block(sink, "steel", facing(-437.24, 0, 64.24, 90), [-0.59, 0.59], [11.3, 16.06], [-0.02, 0.01]),
  ],
}, shopBounds(["1138"], [tea, stock, southShop]));

// The market has a single central entrance. The old book store next door has a tall false front
// above a much lower roof. Its seven panels follow the facade across both tenancies.
const market = hallSite({
  name: "1124 to 1134 13th Street", floor: 0, walls: tan,
  masses: [
    boxOf("1130 to 1134 13th", ringOf("1130"), 21.88, tan, [
      { on: 4, rows: [
        display(70.12, 75.14, 13.24, 15.94, 3, "steel"), grocer.opening,
        display(78.79, 83.77, 13.43, 15.94, 4, "steel"),
        windows(street, 17.42, [71.06, 72.74, 74.42, 76.1, 77.78, 79.46, 81.14, 82.82], 1.02, 1.99, "metal"),
      ], bases: [{ to: 13.41, finish: red }] },
      { on: 0, rows: [windows(["n", 69.71], 17.42, [-444.6, -439.43], 1.02, 1.99, "metal")] },
    ], { roof: roof([-445.7, 21.55, 70.4, 5.05, 79.76]), bands: [{ y: 17.23, high: 0.17, finish: "buff" }, { y: 19.82, high: 0.13, finish: brown }] }),
    boxOf("1124 to 1128 13th", ringOf("1124"), 17.96, stucco, [
      { on: 6, rows: [
        display(84.66, 88.04, 13.36, 15.99, 1, redPaint), lowerShop.opening,
        display(90.04, 93.09, 13.86, 15.99, 1, redPaint),
        display(93.55, 96.22, 14.02, 16.04, 2, "black"), burrito.opening,
        display(98.32, 101.14, 14.02, 16.04, 2, "black"),
        row(level(street, 102.04), at(102.04), woodDoors({ w: 1.02, h: 2.37, surround: null, doors: { leaves: 1 } })),
      ], bases: [{ to: 16.5, finish: red }] },
    ]),
  ],
  parts: [
    grocer.draw, burrito.draw, lowerShop.draw,
    plant({ at: [-434.08, 79.45], y: 20.52, size: [1.96, 1.72, 2.04] }),
    vents({ at: [[-438.03, 80.02]], y: 21.03, high: 0.82, radius: 0.23 }),
    plant({ at: [-432.28, 87.37], y: 17.36, size: [2.58, 0.94, 1.43] }),
    plant({ at: [-434.59, 93.86], y: 17.36, size: [2.69, 1.37, 2.02] }),
    plant({ at: [-432.14, 97.78], y: 17.36, size: [2.03, 1.21, 1.42] }),
    plant({ at: [-439, 93.41], y: 17.36, size: [5.95, 1.05, 0.68], kind: "screen" }),
    // The bracketed canopy predates the change of tenant. Its current cloth is uncertain.
    ({ sink }) => {
      if (sink.far) return;
      const f = facing(-446.34, level(street, 76.95) + 2.55, 69.92, 270);
      block(sink, "steel", f, [0.02, 14.04], [-0.08, -0.034], [1.37, 1.49], { back: true });
      for (let i = 0; i < 8; i++) {
        const u = 0.11 + i * 1.97;
        block(sink, "steel", f, [u - 0.033, u + 0.033], [-0.09, -0.04], [-0.02, 1.48], { back: true });
        block(sink, "steel", f, [u - 0.065, u + 0.065], [-0.15, 0.16], [-0.02, 0.055]);
      }
      for (const u of [1.05, 5.01, 8.96, 12.95])
        block(sink, "whitePaint", f, [u - 0.71, u + 0.71], [-0.13, -0.05], [0.37, 0.5], { back: true });
    },
    awning(street, 69.92, 83.98, { up: 3.48, drop: 0.93, out: 1.52, cloth: green, stripe: white }),
    trim(street, 70.05, 83.83, 16.38, 17.2, 0.12, green),
    ...[71.06, 72.74, 74.42, 76.1, 77.78, 79.46, 81.14, 82.82].map(z => trim(street, z - 0.61, z + 0.61, 19.42, 19.61, 0.06, tan)),
    trim(street, 69.77, 84.12, 20.52, 20.64, 0.09, brown),
    ...[71.12, 74, 76.95, 79.9, 82.78].map(z => trim(street, z - 0.12, z + 0.12, 20.11, 20.35, 0.085, green)),
    brackets(street, 69.76, 84.16, 22, 21.32, "limestone"),
    trim(street, 69.72, 84.2, 21.32, 21.59, 0.44, "limestone"),
    trim(street, 69.7, 84.22, 21.59, 21.74, 0.53, white),
    trim(["n", 69.7], -446.34, -436.82, 21.32, 21.74, 0.4, "limestone"),
    // A blind bay between the two north windows and three inset panels below.
    trim(["n", 69.7], -442.61, -441.44, 17.42, 19.46, 0.071, brown),
    trim(["n", 69.7], -442.53, -441.52, 17.49, 19.38, 0.084, tan),
    ...[-444.6, -442.02, -439.43].map(x => trim(["n", 69.7], x - 0.98, x + 0.98, 16.11, 16.91, 0.09, brown)),
    trim(["n", 69.7], -445.87, -442.83, 12.04, 15.64, 0.06, red),
    ({ sink }) => {
      const f = facing(-446.31, 0, 84.23, 270);
      block(sink, stucco, f, [0, 18.6], [16.49, 19.99], [-0.55, 0.065], { back: true });
      for (let i = 0; i <= 7; i++) {
        const u = 0.07 + i * 18.46 / 7;
        block(sink, "wood", f, [u - 0.07, u + 0.07], [16.5, 20], [0.04, 0.14]);
      }
      block(sink, "metal", f, [0, 18.6], [19.98, 20.08], [-0.6, 0.17], { back: true });
      if (sink.far) return;
      // Ribs on the metal hood over the south shop.
      for (let u = 9.19; u < 17.18; u += 0.12) {
        sink.face(slate, [f.at(u, 16.04, 0.94), f.at(u + 0.04, 16.04, 0.96), f.at(u + 0.04, 16.86, 0.09), f.at(u, 16.86, 0.07)], f.out);
      }
    },
    trim(["w", -446.31], 84.59, 88.09, 13.72, 13.79, 0.065, redPaint),
    trim(["w", -446.31], 90.02, 93.12, 13.12, 13.86, 0.044, redPaint),
    ...[90.57, 91.57, 92.57].map(z => trim(["w", -446.31], z - 0.43, z + 0.43, 13.43, 13.78, 0.055, stucco)),
    trim(["w", -446.31], 84.25, 93.31, 16, 16.82, 0.15, redPaint),
    ...Array.from({ length: 21 }, (_, i) => trim(["w", -446.31], 84.4 + i * 0.43, 84.46 + i * 0.43, 16.01, 16.62, 0.19, rust)),
    trim(["w", -446.31], 84.25, 93.31, 16.62, 16.85, 1.1, slate),
    trim(street, 95.42, 99.16, 17.91, 18.71, 0.126, charcoal),
    awning(["w", -446.31], 93.33, 101.5, { up: 16.86 - level(street, 97.415), drop: 0.83, out: 0.94, cloth: "steel" }),
  ],
}, shopBounds(["1130", "1124"], [grocer, burrito, lowerShop]));

// Two rear wings drop by a storey at the turns in the mapped alley.
const gaia = ringOf("1116"), shack = ringOf("1110");
const arched = [104, 105.62, 107.24, 108.86];
const narrow = [118.56, 120.22, 121.88, 123.54];
const wine = plain([0.21, 0.047, 0.04]);
const cafe: Wall = ["w", -446.38], diner: Wall = ["w", -446.42];
const brickShops = hallSite({
  name: "1110 to 1118 13th Street", floor: 0, walls: buffBrick,
  masses: [
    boxOf("1118 13th", ringOf("1118"), 22.84, buffBrick, [
      { on: 4, rows: [
        ...[[103.26, 105.19], [105.33, 107.32]].map(([a, b]) => row(14.07, at((a + b) / 2), storefront({
          w: b - a, h: 2.35, deep: 0.11, cols: 2, stone: 0.046, stoneFinish: "black",
          fill: { kind: "sash", frame: 0.03, finish: "black", transom: 0.68 },
        }))), display(107.42, 108.04, 14.22, 16.42, 1),
        entry(108.84, 16.42, 1.31, "black", 0.32),
        display(103.26, 109.5, 16.54, 17.69, 3, "black", [2, 1]),
        row(18.56, beside(...arched.map(z => on(street, z))), {
          w: 1.04, h: 2.33, head: "round", deep: 0.17, surround: { finish: buffBrick, wide: 0.21, moulded: true, stones: 11 },
          sill: { finish: rust, high: 0.14, out: 0.12 }, fill: { kind: "sash", finish: "metal", hung: true },
        }),
      ], bases: [{ to: 17.76, finish: charcoal }] },
    ], { roof: roof([-445.7, 22.65, 103.8, 3.71, 90.08]) }),
    boxOf("1116 13th", [gaia[0], gaia[1], [-421.84, 117.33], gaia[7]], 23.52, tan, [
      { on: 3, rows: [
        row(level(cafe, 110.83), at(110.83), woodDoors({ w: 1, h: 2.78, surround: null, doors: { leaves: 1, finish: green, leaf: 2.15, upper: [5, 3] } })),
        display(111.74, 113.42, 14.64, 16.94, 2, "black"),
        display(113.5, 113.82, 14.46, 16.94, 1, "black"), masala.opening,
        display(115.51, 116.89, 14.64, 16.94, 2, "black"),
        row(18.97, beside(on(cafe, 111.91), on(cafe, 115.27)), storefront({
          w: 2.55, h: 1.87, cols: 2, stoneFinish: wine, stone: 0.19, surround: { finish: wine, wide: 0.14, out: 0.09 },
          fill: { kind: "sash", finish: "metal", hung: true },
        })),
      ] },
    ], { roof: roof([-445.7, 22.94, 110.64, 3.42, 98.31]) }),
    boxOf("1116 rear", [[-422.1, 112.81], ...gaia.slice(2, 7), [-422.1, 117.33]], 18.15, tan),
    boxOf("1110 13th", [shack[0], [-430.6, 117.28], [-430.6, 124.63], shack[8], shack[9]], 22.93, brown, [
      { on: 4, rows: [
        display(117.73, 118.67, 15.09, 17.36, 1), shackDoor.opening,
        display(121.15, 124.38, 15.09, 17.36, 2),
        row(19.06, beside(...narrow.map(z => on(diner, z))), {
          w: 1.03, h: 1.78, deep: 0.14, surround: { finish: wine, wide: 0.14, out: 0.08, moulded: true },
          lintel: { finish: white, high: 0.11 }, sill: { finish: "limestone", high: 0.12 },
          fill: { kind: "sash", finish: "whitePaint", hung: true },
        }),
      ], bases: [{ to: 15.1, finish: red }] },
    ], { roof: roof([-445.68, 22.42, 117.92, 3.86, 91.32]) }),
    boxOf("1110 rear", [[-430.94, 117.28], ...shack.slice(1, 8), [-430.94, 124.64]], 18.78, brown),
  ],
  parts: [
    masala.draw, shackDoor.draw,
    plant({ at: [-423.82, 105.6], y: 21.12, size: [1.35, 1.09, 1.12] }),
    plant({ at: [-427.05, 111.29], y: 21.61, size: [4.25, 1.56, 1.3], kind: "screen" }),
    plant({ at: [-417.54, 114.94], y: 17.55, size: [2.27, 1.76, 1.5] }),
    plant({ at: [-425.07, 120.82], y: 18.18, size: [2.34, 1.45, 2.56] }),
    vents({ at: [[-435.09, 121.11], [-437.5, 122.63]], y: 21.81, high: 0.37, radius: 0.2 }),
    patio([[-446.55, 111.64], [-448.27, 111.64], [-448.27, 113.69]], [[-448.27, 115.31], [-448.27, 117.14], [-446.55, 117.14]]),
    table(-447.39, 112.67), table(-447.39, 116.23),
    shade(-446.53, 112.64, 18.14), shade(-446.53, 115.88, 18.14),
    ...[103.06, 109.76].map(z => trim(["w", -446.31], z - 0.18, z + 0.18, 13.31, 22.59, 0.15, buffBrick)),
    trim(street, 102.98, 109.9, 17.73, 17.92, 0.14, "limestone"),
    ...[105.26, 107.37].map(z => trim(street, z - 0.078, z + 0.078, 14, 17.72, 0.095, "black")),
    ...[103.32, 105.26, 107.37, 109.48].map(z => trim(street, z - 0.07, z + 0.07, 17.75, 17.9, 0.17, "steel")),
    trim(street, 104.89, 107.91, 16.67, 17.41, 0.125, redPaint),
    trim(street, 103, 109.93, 18.24, 18.38, 0.14, tan),
    trim(street, 102.98, 109.93, 21.48, 21.62, 0.14, buffBrick),
    brackets(street, 103.03, 109.86, 27, 22.08, buffBrick),
    trim(street, 102.96, 109.94, 22.08, 22.33, 0.22, buffBrick),
    trim(street, 102.92, 109.96, 22.33, 22.63, 0.31, tan),
    trim(cafe, 111.68, 116.96, 16.96, 17.98, 0.14, charcoal),
    trim(cafe, 110.07, 117.14, 17.98, 18.21, 0.18, redPaint),
    ({ sink }) => {
      if (sink.far) return;
      const f = facing(-446.4, 0, 109.98, 270.32);
      for (let u = 0.1; u < 7.07; u += 0.083)
        block(sink, tan, f, [u, u + 0.075], [18.22, 18.36], [0, 0.087], { top: false, bottom: false });
      for (const u of [1.93, 5.29]) {
        const disk = Array.from({ length: 16 }, (_, i) => f.at(u + 0.11 * Math.cos(i * Math.PI / 8), 21.16 + 0.11 * Math.sin(i * Math.PI / 8), 0.088));
        sink.face("wood", disk, f.out);
      }
    },
    trim(cafe, 110.07, 117.14, 18.79, 18.96, 0.13, rust),
    ...[111.91, 115.27].map(z => crest(cafe, [[z - 1.57, 21.04], [z, 21.45], [z + 1.57, 21.04]], 20.91, wine)),
    trim(cafe, 110.1, 117.13, 21.97, 22.12, 0.09, tan),
    ...[110.61, 112.1, 113.59, 115.08, 116.57].map(z => trim(cafe, z - 0.11, z + 0.11, 21.64, 21.86, 0.08, green)),
    brackets(cafe, 110.06, 117.16, 14, 22.78, "limestone"),
    trim(cafe, 110.01, 117.2, 22.78, 23.09, 0.44, green),
    trim(cafe, 110.01, 117.2, 23.09, 23.27, 0.54, green),
    ...[117.46, 124.61].map(z => trim(["w", -446.4], z - 0.19, z + 0.19, 14.02, 22.91, 0.17, redPaint)),
    ({ sink }) => {
      const f = facing(-446.43, 0, 117.21, 270);
      block(sink, brown, f, [0.03, 7.64], [22.27, 22.89], [-0.38, 0.04], { back: true });
      if (sink.far) return;
      for (const u of [0.25, 7.4]) for (let y = 14.78; y < 22.5; y += 0.38)
        block(sink, wine, f, [u - 0.19, u + 0.19], [y, y + 0.032], [0.12, 0.16]);
      block(sink, "steel", f, [0.39, 7.23], [17.28, 17.34], [-0.02, 0.09]);
      block(sink, "steel", f, [0.39, 7.23], [16.94, 17.01], [1.06, 1.18], { back: true });
      for (let u = 0.46; u < 7.22; u += 1.11) {
        block(sink, "steel", f, [u, u + 0.036], [16.96, 17.01], [0.054, 1.16], { back: true });
        block(sink, "steel", f, [u, u + 0.036], [16.96, 17.29], [0.054, 0.09], { back: true });
      }
      for (const u of [0.38, 7.21]) block(sink, "black", f, [u, u + 0.04], [17, 17.48], [0, 1.14], { back: true });
      for (const z of narrow) {
        const ring = Array.from({ length: 12 }, (_, i) => f.at(z - 117.21 + 0.116 * Math.cos(i * Math.PI / 6), 21.64 + 0.116 * Math.sin(i * Math.PI / 6), 0.087));
        sink.face("limestone", ring, f.out);
      }
    },
    trim(diner, 117.66, 124.44, 17.39, 18.17, 0.1, redPaint),
    awning(diner, 117.59, 124.47, { up: 3.54, drop: 0.49, out: 1.18, cloth: "black" }),
    ({ sink }) => block(sink, "black", facing(-446.42, 0, 117.59, 270), [0, 6.88], [17, 17.54], [1.12, 1.19], { back: true }),
    trim(diner, 117.52, 124.58, 22.33, 22.58, 0.14, wine),
    brackets(diner, 117.65, 124.43, 25, 22.62, white),
    // White tympanum, dark border and a scooped-out middle.
    ...[0, 1].map(i => {
      const curve = Array.from({ length: 13 }, (_, j): Pt => {
        const a = j * Math.PI / 12, r = 0.72 + i * 0.15;
        return [121.04 - r * Math.cos(a), 24.12 - i * 0.13 - r * Math.sin(a)];
      });
      return crest(["w", -446.46 - i * 0.05], [[117.4 + i * 0.23, 22.99], ...curve, [124.68 - i * 0.23, 22.99]], 22.76, i ? white : wine);
    }),
    trim(diner, 117.35, 124.73, 22.61, 22.8, 0.25, wine),
  ],
}, shopBounds(["1118", "1116", "1110"], [masala, shackDoor]));

// The Corner has three open rails and a wood drink ledge inside the posts.
// Each length is level, with the post feet following the sidewalk.
function counter(...paths: Pt[][]): Part {
  return ({ sink, ground, low }) => {
    for (const path of paths) {
      for (let i = 1; i < path.length; i++) {
        const [x, z] = path[i - 1], [endX, endZ] = path[i];
        const length = Math.hypot(endX - x, endZ - z);
        const f = new Frame([x, 0, z], z - endZ, endX - x);
        const plan = (u: number, w: number): Pt => [f.at(u, 0, w)[0], f.at(u, 0, w)[2]];
        low([plan(0, -0.16), plan(length, -0.16), plan(length, 0.05), plan(0, 0.05)]);
        if (sink.far) continue;
        const y = (ground(x, z) + ground(endX, endZ)) / 2;
        const posts = Math.ceil(length / 1.32);
        for (let j = i === 1 ? 0 : 1; j <= posts; j++) {
          const u = length * j / posts, foot = ground(...plan(u, 0));
          block(sink, "black", f, [u - 0.033, u + 0.033], [foot, y + 1.04], [-0.033, 0.033], { back: true });
          block(sink, "black", f, [u - 0.074, u + 0.074], [foot - 0.03, foot + 0.048], [-0.074, 0.074], { back: true });
        }
        for (const h of [0.26, 0.64, 1.01])
          block(sink, "black", f, [0, length], [y + h - 0.023, y + h + 0.023], [-0.024, 0.024], { back: true });
        block(sink, "wood", f, [0.04, length - 0.04], [y + 0.995, y + 1.035], [-0.17, -0.024], { back: true });
      }
    }
  };
}

// Perimeter bulbs, hangers and a shallow folded edge under the silver patio hoods.
function canopy(f: Frame, length: number): Part {
  return ({ sink }) => {
    block(sink, "steel", f, [0, length], [18.13, 18.34], [-0.04, 1.15]);
    if (sink.far) return;
    block(sink, "metal", f, [0, length], [18.075, 18.14], [1.05, 1.15], { back: true });
    const count = Math.round(length / 0.52);
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) * length / count;
      block(sink, "steel", f, [u - 0.02, u + 0.02], [18.08, 18.13], [0, 1.06], { back: true });
      block(sink, "black", f, [u - 0.023, u + 0.023], [17.985, 18.09], [0.97, 1.02], { back: true });
      turnedShaft(sink, "whitePaint", f.at(u, 17.99, 1), [[-0.07, 0.012], [-0.032, 0.035], [0, 0.02]], 6, true);
    }
    for (const u of [0.28, length - 0.28]) {
      block(sink, "steel", f, [u - 0.09, u + 0.09], [18.74, 18.91], [-0.04, 0.06]);
      for (const d of [-0.014, 0.014]) sink.face("steel", [
        f.at(u + d, 18.32, 1.08), f.at(u + d, 18.36, 1.08),
        f.at(u + d, 18.85, 0.04), f.at(u + d, 18.81, 0.04),
      ], [f.nz * d, 0, -f.nx * d]);
    }
  };
}

// One opening across the chamfer. Join the two short, nearly collinear segments at the door,
// keeping the original surveyed outline for collision.
const corner = ringOf("1100");
const westPanel: Wall = ["w", -446.35];
const border = plain([0.32, 0.22, 0.19]);
const restaurant = hallSite({
  name: "The Corner", floor: 0, walls: buffBrick,
  masses: [
    boxOf("1100 to 1106 13th", [...corner.slice(0, 5), corner[6]], 23.56, buffBrick, [
      { on: 5, rows: [
        row(level(westPanel, 125.77), at(125.77), woodDoors({ w: 1.01, h: 2.52, surround: null, doors: { leaves: 1, finish: "whitePaint" } })),
        display(126.67, 130.03, 15.53, 17.93, 5), display(130.37, 133.73, 15.59, 17.93, 5),
        display(134.09, 136.34, 15.71, 17.93, 2), entry(137.12, 17.93, 1.21, "steel", 0.22),
        windows(westPanel, 19.77, [126.71, 130, 133.29, 136.58], 1.04, 1.67),
      ] },
      { on: 4, bases: [{ to: 18.98, finish: creamBrick }], rows: [
        row(level(college, -445.3), middle(), glassDoors({ w: 1.14, h: 2.66, deep: 0.19, surround: null, doors: { leaves: 1, leaf: 2.21, finish: "whitePaint" } })),
        row(15.52, middle(-0.82, 0.82), storefront({ w: 0.39, h: 2.3, cols: 1, sash: { finish: "steel" } })),
        row(19.77, middle(), storefront({ w: 1.07, h: 1.67, cols: 1, fill: { kind: "sash", finish: "whitePaint", hung: true } })),
      ] },
      { on: 3, rows: [
        ...shopfront(college, { from: -444.26, to: -441.82, sill: 0.65, head: 2.79, transom: 0, post: 0.8 }),
        ...shopfront(college, { from: -441.55, to: -439.06, sill: 0.65, head: 2.79, transom: 0, post: 0.8 }),
        windows(college, 19.77, [-443.28, -440.16], 1.04, 1.67),
      ] },
    ], {
      bases: [{ to: 18.98, finish: creamBrick }, { to: 21.92, finish: stucco }],
      bands: [{ y: 18.93, high: 0.17, out: 0.1, finish: "black" }, { y: 22.99, high: 0.23, out: 0.08, finish: buffBrick }],
    }),
  ],
  parts: [
    ({ sink }) => {
      const f = facing(-446.46, 0, 124.89, 268.9);
      for (const y of [19.46, 21.6]) block(sink, border, f, [0.82, 12.69], [y, y + 0.2], [-0.03, 0.1]);
      for (const u of [0.82, 12.49]) block(sink, border, f, [u, u + 0.2], [19.66, 21.6], [-0.03, 0.1]);
      const door = facing(-446.2, 0, 138.46, 222.89);
      block(sink, "black", door, [0, 2.3], [17.92, 18.16], [0, 0.67]);
      sink.face("black", [door.at(0, 18.16, 0.67), door.at(2.3, 18.16, 0.67), door.at(2.3, 18.84), door.at(0, 18.84)], door.out);
      for (const u of [0, 2.3]) sink.face("black", [door.at(u, 18.16), door.at(u, 18.16, 0.67), door.at(u, 18.84)], u ? door.right : [-door.nz, 0, door.nx]);
    },
    plant({ at: [-441.66, 128.52], y: 22.96, size: [2.83, 1.55, 1.18] }),
    plant({ at: [-441.82, 130.59], y: 22.96, size: [1.92, 1.82, 1.39] }),
    counter([[-446.6, 126.67], [-448.45, 126.67], [-448.45, 130.35]],
      [[-448.45, 131.72], [-448.45, 136.03], [-446.52, 136.03]],
      [[-444.07, 140.24], [-444.07, 142.03], [-442.4, 142.03]],
      [[-441.03, 142.03], [-439.13, 142.03], [-439.13, 140.24]]),
    ...[127.62, 129.41, 132.87, 135].map(z => table(-447.42, z)),
    table(-443.22, 141.01, 180), table(-440.09, 141.01, 180),
    shade(-445.35, 139.26, 19.2, 223), shade(-439.3, 140.03, 18.87, 180),
    lamp({ at: [-446.44, 128.48], style: "wall", faces: 270, y: 17.97 }),
    lamp({ at: [-446.26, 135.05], style: "wall", faces: 270, y: 17.97 }),
    lamp({ at: [-441.71, 140.04], style: "wall", faces: 180, y: 17.97 }),
    ({ sink, ground, low }) => {
      for (const [x, z] of [[-446.49, 138.75], [-444.82, 140.36]]) {
        low([[x - 0.2, z - 0.2], [x + 0.2, z - 0.2], [x + 0.2, z + 0.2], [x - 0.2, z + 0.2]]);
        if (sink.far) continue;
        const foot: [number, number, number] = [x, ground(x, z), z];
        turnedShaft(sink, slate, foot, [[-0.04, 0.24], [0.42, 0.29], [0.45, 0.31]], 4, true);
        turnedShaft(sink, "wood", foot, [[0.45, 0.034], [1.54, 0.026]], 6);
        for (let i = 0; i < 12; i++) {
          const r = 0.166 - 0.007 * i, a = i * 1.08;
          turnedShaft(sink, green, [x + 0.09 * Math.cos(a), foot[1] + 0.59 + i * 0.089, z + 0.09 * Math.sin(a)],
            [[-0.13, r * 0.65], [0, r], [0.16, r * 0.43]], 7, true);
        }
      }
    },
    canopy(facing(-446.46, 0, 124.89, 268.9).shift(1.61), 3.75),
    canopy(facing(-446.46, 0, 124.89, 268.9).shift(8.73), 4.64),
    canopy(facing(-444.31, 0, 140.03, 180), 5.27),
    trim(college, -443.23, -440.19, 18.33, 18.89, 1.1, "black"),
    trim(westPanel, 130.44, 133.44, 18.19, 18.81, 0.1, "black"),
    ...[19.46, 21.6].map(y => trim(college, -443.99, -439.45, y, y + 0.2, 0.1, border)),
    ...[-443.99, -439.65].map(x => trim(college, x, x + 0.2, 19.66, 21.6, 0.1, border)),
  ],
}, claim("1100"));

function east(text: string, z: number, y: number, w: number, h: number, out: number, ground: string, ink?: string): Sign {
  const wall = front(z);
  return { text, at: on(wall, z), up: y - level(wall, z), w, h, faces: "w", out, ground, ink };
}

const signs = shopSigns("East 13th Street shop signs", [
  east("EMI'S CHARM BAR", 44.5, 14.4, 2.83, 0.42, 0.07, "#78716a"),
  { text: "EMI'S CHARM BAR", at: [-443.81, 41.14], up: 3.33, w: 2.19, h: 0.55, faces: "n", ground: "#78716a" },
  { text: "LOLLICUP", at: [-443.81, 41.14], up: 2.68, w: 2.19, h: 0.55, faces: "n", ground: "#f6f1de", ink: "#323d75" },
  ...[47.44, 50.71].map(z => east("LOLLICUP", z, 14.16, 1.44, 0.39, 0.115, "#f6f1de", "#323d75")),
  east("SLCT STOCK", 54.73, 15.29, 2.69, 0.62, 0.08, "#42324a"),
  east("BOVA'S MARKET & GRILL", 76.95, 16.79, 11.96, 0.73, 0.15, "#f0ece1", "#154937"),
  east("ILLEGAL PETE'S", 97.29, 18.31, 3.67, 0.76, 0.14, "#20232c"),
  east("MEOW MEOW", 106.4, 17.08, 2.98, 0.63, 0.14, "#fff3ed", "#752828"),
  east("GAIA MASALA & BURGER", 114.29, 17.47, 4.12, 0.66, 0.22, "#edb766", "#841f15"),
  east("FAT SHACK", 121.03, 17.28, 3.39, 0.54, 1.29, "#1b1e22", "#ed5355"),
  east("THE CORNER", 131.94, 18.5, 2.9, 0.56, 0.13, "#1c1a19"),
  { text: "THE CORNER", at: [-441.71, 140.03], up: 18.61 - level(college, -441.71), w: 2.97, h: 0.51, faces: "s", out: 1.12, ground: "#1c1a19" },
]);

export const sites = [shops, market, brickShops, restaurant, signs];
