import { asphaltShingles, beside, block, blocks, box, columns, curtain, even, facing, flat, Frame, glassDoors, hallSite, lamp, middle, open, plant, railing, ribbon, row, serviceDoor, steps, storefront, turnedShaft, type Part, type Pt, type Sink } from "../kit/index.ts";
import { awning, band, boxOf, charcoal, creamBrick, greyBrick, level, on, patio, plain, red, shopfront, stucco, tan, white, windows, type Wall } from "./kit.ts";
import { claim, outlines, ringOf, step } from "./plan.ts";
import { shopSigns, type Sign } from "./signs.ts";

// Roof decks are scene elevations from the 2020 scan. Doorsteps follow the pavement.
// The backs of the shops, window dimensions and arrangement of roof equipment are estimates.
const service = (wall: Wall, u: number) => row(level(wall, u), beside(on(wall, u)), serviceDoor());

// Behind the outer wall the ground continues uphill through both deep reveals.
// Carry a shallow concrete threshold up to the door behind the collision line.
function threshold(sink: Sink, f: Frame, lo: number, hi: number, deep: number, lip: number, top: number) {
  const a = f.at(lo, lip, 0.06), b = f.at(hi, lip, 0.06);
  sink.face("concrete", [a, b, f.at(hi, top, -deep), f.at(lo, top, -deep)], [0, 1, 0]);
  sink.face("concrete", [a, b, f.at(hi, lip - 0.27, 0.06), f.at(lo, lip - 0.27, 0.06)], f.out);
}

const metal = plain([0.39, 0.4, 0.41]);
const cream = plain([0.61, 0.53, 0.39]);
const ochre = plain([0.64, 0.35, 0.055]);

// The two corners at Broadway are in the core catalogue, outside the district extract.
const coreCorner = (p: "1350" | "1111B") => ({ ...claim(p), footprints: [`way/${outlines[p][0]}`] });

// Keep the lettering and the solid backing together even on sloping streets.
const signs: Sign[] = [];
function board(text: string, wall: Wall, u: number, y: number, w: number, h: number, out: number, ground?: string, ink?: string): Part {
  const at = on(wall, u), up = y - level(wall, u);
  signs.push({ text, at, up, faces: wall[0], w, h, out: out + 0.018, ground, ink });
  return ({ sink }) => {
    const f = facing(at[0], y, at[1], { n: 0, e: 90, s: 180, w: 270 }[wall[0]]);
    const lip = Math.min(0.035, h * 0.06);
    block(sink, charcoal, f, [-w / 2 - lip, w / 2 + lip], [-h / 2 - lip, h / 2 + lip], [-0.09, out], { back: true });
  };
}

// Two chairs face across each table. The rail leaves the central shop door clear.
const cafe: Part = ({ sink, low }) => {
  for (const x of [-423.92, -419.26, -415.49]) {
    const z = 141.18, y = step([x, z]);
    low(box(x - 0.86, x + 0.86, z - 0.4, z + 0.4));
    if (sink.far) continue;
    turnedShaft(sink, "black", [x, y, z], [[0, 0.24], [0.035, 0.24], [0.085, 0.074], [0.11, 0.04],
      [0.66, 0.04], [0.71, 0.14], [0.73, 0.14], [0.73, 0.38], [0.765, 0.38]], 16, true);
    for (const dir of [-1, 1]) {
      const px = x + 0.62 * dir, f = facing(px, step([px, z]), z, dir > 0 ? 270 : 90);
      // Folding frames. Each pair of straps crosses at the seat pivot.
      for (const side of [-0.19, 0.19]) {
        for (const end of [-1, 1]) {
          const u = side + end * 0.012;
          const at = (h: number, d: number, t: number) => f.at(u + d, h, end * (0.19 - 0.78 * h) + t);
          for (const edge of [-0.011, 0.011]) {
            sink.face("black", [at(0, edge, -0.011), at(0, edge, 0.011), at(0.46, edge, 0.011), at(0.46, edge, -0.011)], [0, 0, edge * dir]);
            sink.face("black", [at(0, -0.011, edge), at(0, 0.011, edge), at(0.46, 0.011, edge), at(0.46, -0.011, edge)], [-edge * dir, 0, 0]);
          }
        }
        block(sink, "black", f, [side - 0.013, side + 0.013], [0.41, 0.86], [-0.19, -0.15], { back: true });
      }
      for (const h of [0.64, 0.73, 0.82])
        block(sink, "metal", f, [-0.21, 0.21], [h, h + 0.05], [-0.18, -0.15], { back: true });
      for (let i = 0; i < 5; i++)
        block(sink, "metal", f, [-0.223, 0.223], [0.435, 0.459], [-0.17 + i * 0.08, -0.101 + i * 0.08], { back: true });
    }
  }
};

// The corbelled sill of the two-storey shop continues along its neighbours as a cornice.
const northRow: Wall = ["s", 139.96];
const cornice = [{ y: 18.87, high: 0.09, out: 0.05, finish: tan }, { y: 18.97, high: 0.11, out: 0.095, finish: tan }];
const barberBlade = board("1321", ["e", -408.85], 140.47, 18.39, 0.79, 0.82, 0.09);
signs.push({ text: "1321", faces: "w", at: [-408.85, 140.47], up: 18.39 - level(["w", -408.85], 140.47), out: 0.108, w: 0.79, h: 0.82 });
const collegeNorth = hallSite({
  name: "1309 to 1321 College Avenue", floor: 0,
  masses: [
    boxOf("1309 College", ringOf("1309"), 21.91, tan, [
      { on: 2, rows: [
        ...shopfront(northRow, { from: -434.35, to: -426.61, doors: [-430.53], head: 2.56, sill: 0.32, frame: "black", post: 1.65, transom: 0 }),
        windows(northRow, 19.42, [-433.15, -427.83], 1.05, 1.58, "metal"),
      ], bands: [...cornice, { y: 21.49, high: 0.19, out: 0.1, finish: tan }] },
      { on: 5, rows: [row(15.81, middle(), storefront({ w: 1.49, h: 1.53, cols: 1, sash: { transom: 0 } }))] },
      { on: 4, rows: [row(15.03, middle(), glassDoors({ w: 0.94, h: 2.4, surround: null, doors: { leaves: 1 } }))] },
      { on: 0, rows: [service(["n", 125.8], -434.1), windows(["n", 125.8], 19.33, [-434, -430])] },
    ]),
    boxOf("1313 College", ringOf("1313"), 19.23, tan, [
      { on: 2, bands: cornice, rows: shopfront(northRow, { from: -426, to: -417.3, doors: [-421.7], head: 3.06, sill: 0.25, frame: "black", post: 1.23, transom: 0 }) },
      { on: 0, rows: [service(["n", 125.7], -420)] },
    ]),
    boxOf("1313 rear wing", [[-426.4, 125.77], [-417.14, 125.77], [-417.14, 129], [-424.69, 129], [-424.69, 134.07], [-426.31, 134.07]], 21.35, greyBrick, [], { foot: 18.55 }),
    boxOf("1321 College", ringOf("1321"), 19.19, tan, [
      { on: 2, bands: cornice, rows: [
        row(15.14, beside([-415.3, 139.97]), curtain({ w: 2.59, h: 2.07, cols: 3, rows: 2, stoneFinish: "black" })),
        row(14.72, beside([-413.04, 139.95]), glassDoors({ w: 1.64, h: 2.47, deep: 0.86, surround: null, doors: { finish: "black" } })),
        row(15.08, beside([-410.39, 139.94]), storefront({ w: 3.16, h: 2.13, cols: [3.2, 1], stoneFinish: "black", sash: { transom: 0, finish: "black" } })),
      ] },
      { on: 1, rows: [row(15.08, 1.39, storefront({ w: 2.17, h: 2.13, cols: 2, stone: 0.042, stoneFinish: "black", sash: { transom: 0, finish: "black" } }))] },
      { on: 0, rows: [service(["n", 125.61], -411)] },
    ]),
  ],
  parts: [
    awning(["s", 139.85], -434.48, -426.46, { up: 3.93, drop: 1.02, out: 1.32, cloth: asphaltShingles(0x776d68) }),
    ({ sink }) => {
      // Folded metal skirt and a flat soffit below the shingled hood.
      const hood = facing(-430.47, 0, 139.85, 180);
      block(sink, metal, hood, [-4.02, 4.02], [17.63, 17.94], [1.29, 1.35], { back: true });
      block(sink, charcoal, hood, [-4, 4], [17.62, 17.66], [-0.02, 1.32]);
      const tea = facing(-421.7, 0, 140, 180);
      for (const u of [-0.59, 0.59]) block(sink, "black", tea, [u - 0.107, u + 0.107], [14.68, 17.82], [-0.13, 0.09]);
      block(sink, "black", tea, [-4.37, 4.43], [17.73, 17.83], [-0.07, 0.09]);
    },
    board("TRIBAL RITES", northRow, -430.53, 18.41, 3.5, 0.51, 0.96),
    lamp({ at: [-435.25, 138.51], y: 17.49, style: "wall" }),
    board("ICHIGO MATCHA", northRow, -421.7, 18.19, 3.82, 0.61, 0.18, "#354a32"),
    board("THE BARBER JOINT", northRow, -411.88, 18.36, 4.08, 0.49, 0.09, "#8a674e"),
    barberBlade,
    ({ sink }) => {
      const f = facing(-416.63, 0, 139.94, 180);
      threshold(sink, f, 2.76, 4.42, 0.89, 14.58, 14.72);
      block(sink, metal, f, [0, 7.87], [17.24, 17.88], [-0.05, 0.1]);
      block(sink, "black", f, [0, 7.87], [17.205, 17.245], [-0.07, 0.125]);
      block(sink, tan, f, [4.62, 7.93], [14.94, 15.08], [-0.05, 0.085]);
      block(sink, tan, facing(-408.44, 0, 139.91, 90), [0, 2.5], [14.94, 15.08], [-0.08, 0.07]);
      block(sink, "black", f, [7.67, 7.92], [17.96, 18.79], [-0.1, 0.05]);
      block(sink, "black", f, [7.71, 7.86], [18.29, 18.48], [-0.07, 0.42], { back: true });
      if (!sink.far) for (let i = 0; i < 79; i++) block(sink, "steel", f, [0.1 * i, 0.1 * i + 0.021], [17.24, 17.88], [0.1, 0.13]);
    },
    patio([[-425.98, 140.11], [-425.98, 142.21], [-422.72, 142.21]], [[-420.72, 142.21], [-414.26, 142.21], [-414.26, 140.1]]),
    cafe,
    plant({ at: [-420.5, 136], y: 18.63, size: [2.54, 0.92, 1.52] }),
    plant({ at: [-419.34, 132.12], y: 18.63, size: [2.51, 1.46, 1.64] }),
  ],
}, claim("1309", "1313", "1321"));

// Hilltop Plaza. The corner glass and basement lights wrap onto 13th Street.
// The western names share the food court entrance. Farther downhill each shop has its own door.
const south: Wall = ["n", 164.32];
const blue = plain([0.024, 0.09, 0.27]);
// Three pairs of doors under one hood. The food directory is on the middle transom,
// with a shorter office directory to its left and a blank panel to its right.
const foodDoor = -434.47, landing = 16.14;
const doorPitch = (6.3 + 0.16) / 3;
const vendors = ["PLAYA BOWLS", "FLOWER PEPPER", "CHABA THAI", "CURRY N BURGER FUSION", "SEOUL KITCHEN", "BENTO-RIA SUSHI & POKE", "D.P. DOUGH"];
const directory: Part[] = [
  ...vendors.map((name, i) => board(name, south, foodDoor, 19.59 - i * 0.185, 1.66, 0.157, 0.124, "#373843", "#f0c675")),
  board("FOUR STAR REALTY", south, foodDoor + doorPitch, 19.38, 1.66, 0.157, 0.124, "#373843", "#f0c675"),
  ({ sink }) => {
    const f = facing(foodDoor, 0, south[1], 0);
    block(sink, blue, f, [-3.48, 3.48], [19.99, 20.27], [1.04, 1.14], { back: true });
    block(sink, cream, f, [-3.41, 3.41], [20.04, 20.09], [-0.08, 1.04]);
    for (const sign of [-1, 1])
      block(sink, metal, f, [sign * 3.25 - 0.14, sign * 3.25 + 0.14], [16.12, 20.04], [-0.27, 0.05]);
    // Follow the slightly oblique glass line for the push bars and pull mounts.
    const frames = new Frame([foodDoor, 0, 164.348], 0.16, -38.35);
    for (const u of [-doorPitch, 0, doorPitch]) {
      block(sink, metal, f, [u - 0.955, u + 0.955], u ? [18.79, 19.53] : [18.32, 19.93], [-0.16, 0.084], { back: true });
      if (sink.far) continue;
      if (u) for (const y of u < 0 ? [19.16, 18.96] : [19.36, 19.16, 18.96])
        block(sink, charcoal, f, [u - 0.84, u + 0.84], [y - 0.08, y + 0.08], [0.08, 0.12]);
      block(sink, metal, frames, [u - 0.97, u + 0.97], [17.14, 17.2], [-0.22, -0.165]);
      for (const side of [-1, 1]) {
        const grip = u + side * 0.079;
        for (const y of [16.93, 17.49])
          block(sink, "steel", frames, [grip - 0.015, grip + 0.015], [y, y + 0.03], [-0.22, -0.15]);
      }
      turnedShaft(sink, "black", f.at(u, 19.94, 0.24), [[0, 0.078], [0.035, 0.078], [0.08, 0.05], [0.12, 0.05]], 8, true);
    }
  },
];
const hilltop = hallSite({
  name: "1310 to 1326 College Avenue", floor: 0,
  masses: [
    boxOf("Hilltop Plaza", ringOf("1310"), 21.55, red, [
      { on: 0, rows: [
        row(17.79, beside([-441.78, 164.32]), curtain({ w: 7.77, h: 2.39, cols: 7, rows: 1, stoneFinish: metal, sash: { finish: metal } })),
        row(16.31, beside([-441.78, 164.32]), ribbon({ w: 7.77, h: 0.83, cols: 7, stoneFinish: metal, sash: { finish: metal } })),
        row(landing, beside([foodDoor, 164.35]), glassDoors({ w: 6.3, h: 3.91, deep: 0.25, surround: null, cols: 3, stone: 0.16, stoneFinish: metal, doors: { finish: metal, leaf: 2.13, upper: [1, 1] } })),
        row(17.79, beside([-428.98, 164.36]), curtain({ w: 4.27, h: 2.39, cols: 4, rows: 1, stoneFinish: metal, sash: { finish: metal } })),
        row(15.82, beside([-428.98, 164.36]), ribbon({ w: 4.27, h: 1.32, cols: 4, stoneFinish: metal, sash: { finish: metal } })),
        ...shopfront(south, { from: -425.96, to: -418.73, doors: [-424.45], head: 2.68, frame: "black" }),
        ...shopfront(south, { from: -418.37, to: -412.4, doors: [-414.04], head: 2.74 }),
        ...shopfront(south, { from: -412.09, to: -407.86, doors: [-410.97], head: 2.69 }),
        row(19.16, beside([-422.36, 164.4], [-415.42, 164.43]), ribbon({ w: 5.46, h: 1.27, cols: 4 })),
        row(19.16, beside([-409.96, 164.44]), ribbon({ w: 3.54, h: 1.27, cols: 3 })),
      ] },
      { on: 3, walls: ochre, bases: [{ to: 17.13, finish: "buffAshlar" }, { to: 17.78, finish: charcoal }], rows: [
        row(17.79, middle(), curtain({ w: 14.04, h: 2.39, cols: 11, rows: 1, stoneFinish: metal, sash: { finish: metal } })),
      ] },
      { on: 2, rows: [-440, -428, -416].map(x => service(["s", 178.85], x)) },
      { on: 1, rows: [row(19.16, even(3), ribbon({ w: 3.67, h: 1.28, cols: 3 })), service(["e", -407.53], 173.5)] },
    ], { roof: flat({ y: 21, parapet: 0.32, coping: "metal" }) }),
  ],
  parts: [
    band(south, -445.86, -426.48, 20.18 - level(south, -436.17), 21.32 - level(south, -436.17), 0.1, ochre),
    ...[[-445.82, -437.69], [-431.25, -426.48]].map(([a, b]) => {
      const y = level(south, (a + b) / 2);
      return band(south, a, b, 17.18 - y, 17.78 - y, 0.08, charcoal);
    }),
    awning(south, foodDoor - 3.48, foodDoor + 3.48, { up: 21.31 - level(south, foodDoor), drop: 1.05, out: 1.09, cloth: charcoal }),
    // Take the bottom from the downhill end. A centre sample would leave
    // a first rise of 24 cm at the eastern pair of doors.
    steps({ at: [foodDoor, 164.35], faces: "n", wide: 6.4, top: landing, bottom: 15.69, landing: 0.75, cheeks: null, rails: null }),
    ...directory,
    board("FOUR STAR", south, -441.15, 20.77, 4.2, 0.74, 0.14, "#cb8734", "#18274a"),
    board("KITCHENS ON COLLEGE", south, foodDoor, 20.76, 3.18, 0.45, 0.85, "#242631"),
    ({ sink }) => {
      const f = facing(-445.86, 0, 164.3, 0);
      for (const ends of [[-8.17, -0.11], [-19.35, -14.62]] as const) {
        block(sink, metal, f, ends, [17.71, 17.81], [-0.14, 0.11]);
        block(sink, blue, f, ends, [17.81, 18], [-0.15, -0.03]);
      }
      block(sink, metal, f, [-0.16, 0.04], [16.09, 20.2], [-0.21, 0.06], { back: true });
      const west = facing(-445.91, 0, 164.38, 270);
      block(sink, metal, west, [0, 14.27], [17.71, 17.81], [-0.09, 0.09]);
      block(sink, blue, west, [0, 14.27], [17.81, 18], [-0.17, -0.08]);
    },
    board("KATHI KLUB", south, -422.34, 18.61, 3.78, 0.6, 0.14, "#783a2a"),
    board("DELI ZONE", south, -415.42, 18.43, 3.2, 0.65, 0.14, "#872d22"),
    board("EYEBROW THREADING", south, -409.96, 18.22, 3.63, 0.56, 0.14),
    plant({ at: [-434.25, 173.76], y: 21, size: [2.78, 1.58, 7.48], kind: "screen" }),
    plant({ at: [-426.15, 169.48], y: 21, size: [4.75, 1.05, 1.83] }),
    plant({ at: [-414.21, 175.42], y: 21, size: [3.85, 2.06, 3.02], kind: "screen" }),
    ...[[-440.72, 166.94], [-441.15, 170.63], [-441.17, 173.42], [-426.43, 173.14]].map(([x, z]) => plant({ at: [x, z], y: 21, size: [1.4, 0.83, 1.47] })),
    plant({ at: [-413.56, 172.09], y: 21, size: [9.03, 1.89, 4.1], kind: "screen" }),
  ],
}, claim("1310"));

// Lofts on College. The top floor steps back from both streets, returning on
// either side of the lower roof at the back. The exact loft bay divisions are estimates.
const retail: Wall = ["n", 163.92];
const slabs = blocks({ high: 0.38, long: 0.86, gap: 0.009, rough: 0.02, vary: 0.06, joint: [0.33, 0.27, 0.19],
  mix: [{ color: [0.54, 0.43, 0.3], share: 4 }, { color: [0.46, 0.38, 0.28], share: 1 }] });
const loftLights = ribbon({ w: 2.62, h: 1.86, cols: 2, sash: { finish: "black", transom: 0.25 } });
const lofts = hallSite({
  name: "1350 College Avenue", floor: 0,
  masses: [
    boxOf("Lofts on College", ringOf("1350"), 22.19, red, [
      { on: 0, walls: slabs, rows: [
        ...shopfront(retail, { from: -402.95, to: -397.04, doors: [-398.3], head: 3.35, frame: "black" }),
        ...shopfront(retail, { from: -396.58, to: -389.42, doors: [-391.25], head: 3.47, frame: "black" }),
        ...shopfront(retail, { from: -388.86, to: -384.71, doors: [-386.79], wide: 1.94, head: 3.52 }),
        ...shopfront(retail, { from: -384.11, to: -375.28, doors: [-382.29], head: 3.6, frame: "black" }),
        row(13.84, beside([-368.04, 163.66]), glassDoors({ w: 1.78, h: 3.46, deep: 1.03, surround: null, doors: { finish: "black" } })),
        row(14.25, beside([-371.92, 163.69]), curtain({ w: 5.32, h: 3.25, rows: [7, 1, 1], cols: 2, stoneFinish: "black", sash: { finish: "black" } })),
        row(19.27, even(9), loftLights),
      ] },
      { on: 1, walls: slabs, rows: [
        ...shopfront(["e", -366.15], { from: 164.17, to: 174.01, doors: [166.1], head: 3.65, frame: "black" }),
        row(19.27, even(7), loftLights),
        row(15.7, even(4, 0, 11), ribbon({ w: 3.15, h: 1.97, cols: 3 })),
      ] },
      { on: 2, rows: [row(19.27, even(8), loftLights), service(["s", 194], -396), service(["s", 194], -378)] },
      { on: 3, rows: [row(19.27, even(6), loftLights), service(["w", -403.18], 180)] },
    ], { bases: [{ to: 14.57, finish: "concrete" }], bands: [{ y: 18.97, high: 0.19, out: 0.13, finish: "metal" }] }),
    boxOf("Setback floor", [[-402.89, 168.29], [-370.42, 167.65], [-370.09, 193.32], [-380.71, 193.49], [-381, 178.25], [-388.26, 178.37], [-388.1, 191.45], [-401.34, 191.68], [-401.51, 177.8], [-402.74, 177.82]], 25.3, charcoal, [
      { on: 0, rows: [row(22.21, even(8), loftLights)] },
      { on: 1, rows: [row(22.21, even(6), loftLights)] },
      { on: [2, 9], rows: [row(22.21, even(2), loftLights)] },
      { on: [3, 5, 6, 7], rows: [row(22.21, even(3), loftLights)] },
    ], { foot: 21.5 }),
  ],
  parts: [
    railing({ path: [[-402.94, 22.09, 164.54], [-366.58, 22.09, 163.96], [-366.15, 22.09, 193.19]], high: 0.67, gap: 0.16, stops: false }),
    plant({ at: [-378.33, 176.5], y: 24.7, size: [3.93, 1.48, 3.47], kind: "screen" }),
    plant({ at: [-375.72, 182.87], y: 24.7, size: [5.04, 1.67, 1.33], kind: "screen" }),
    plant({ at: [-384.46, 173.04], y: 24.7, size: [1.38, 1.15, 1.55] }),
    lamp({ at: [-369.11, 163.64], y: 16.42, faces: "n", style: "wall", finish: metal }),
    lamp({ at: [-374.91, 163.63], y: 16.42, faces: "n", style: "wall", finish: metal }),
    lamp({ at: [-366.64, 163.61], y: 16.42, faces: "n", style: "wall", finish: metal }),
    ({ sink }) => {
      const f = new Frame([-366.26, 0, 163.62], -0.6, -37.22);
      threshold(sink, f, 0.84, 2.68, 1.09, 13.76, 13.84);
      block(sink, "black", f, [0.48, 2.8], [16.46, 16.75], [-0.95, 0.06]);
      // The corner recess has two dark beams with a shallow gridded guard above.
      block(sink, charcoal, f, [0.39, 2.93], [18.02, 18.94], [-0.05, 0.028]);
      block(sink, slabs, f, [0.39, 2.93], [17.92, 18.06], [-0.06, 0.17]);
      if (!sink.far) {
        for (let i = 0; i <= 16; i++) {
          const u = 0.46 + 0.15 * i;
          block(sink, "black", f, [u - 0.013, u + 0.013], [18.04, 18.95], [0.1, 0.13], { back: true });
        }
        for (let i = 0; i < 7; i++) {
          const y = 18.11 + 0.132 * i;
          block(sink, "black", f, [0.4, 2.92], [y, y + 0.017], [0.12, 0.141], { back: true });
        }
        for (const u of [0.26, 2.83, 8.66]) for (let i = 0; i < 6; i++) {
          const y = 14.3 + i * 0.76;
          block(sink, "concrete", f, [u - 0.15, u + 0.15], [y, y + 0.014], [0.129, 0.137]);
        }
      }
      block(sink, "metal", f, [0.39, 2.93], [17.53, 17.91], [-0.3, 0.09]);
      block(sink, "concrete", f, [2.93, 8.51], [13.48, 14.22], [-0.06, 0.07]);
      for (const u of [0.26, 2.83, 8.66, 18.13, 22.88, 30.58, 37.02])
        block(sink, slabs, f, [u - 0.15, u + 0.15], [13.38, 18.97], [-0.03, 0.13]);
      block(sink, "metal", facing(-366.15, 0, 175.28, 90), [-15.05, 0], [18.25, 18.4], [-0.28, 1.19], { back: true });
    },
    board("COLLEGE OPTICAL", ["n", 164.13], -399.97, 18.46, 4.67, 0.62, 0.16),
    board("1350", retail, -386.73, 18.46, 1.65, 0.62, 0.14),
    board("STARBUCKS", ["n", 163.84], -379.72, 18.46, 3.68, 0.62, 0.14, "#264436"),
    board("UNDERGROUND PRINTING", ["n", 163.71], -372, 18.46, 5.06, 0.62, 0.14),
  ],
}, coreCorner("1350"));

// Five shallow arches on Broadway, nine on College. Doors meet at the southeast corner.
const cast = plain([0.57, 0.47, 0.28]);
const pavilionGlass = (w: number, h: number) => curtain({ w, h, cols: 2, rows: 2, head: "segment", rise: 0.31, deep: 0.28, stoneFinish: metal, sash: { finish: metal } });
const entrance = (wall: Wall, u: number) => {
  const foot = level(wall, u);
  return [
    row(foot, beside(on(wall, u)), glassDoors({ w: 1.97, h: 18.13 - foot, surround: null, doors: { finish: metal, leaf: 2.33, upper: [2, 2] } })),
    row(foot + 0.12, beside(on(wall, u - 1.38), on(wall, u + 1.38)), curtain({ w: 0.65, h: 17.91 - foot, cols: 1, rows: 2, stoneFinish: metal })),
  ];
};
const waffle: Part = ({ sink }) => {
  if (sink.far) return;
  // Cross ribs only on the visible soffit.
  const f = facing(-401.24, 0, 119.86, 180);
  const rib = (a: number, b: number, c: number, d: number) =>
    block(sink, cream, f, [a, b], [18.27, 18.46], [c, d], { back: true, top: false });
  for (let i = 1; i < 40; i++) {
    const x = i * 0.98;
    if (x < 1.25 || x > 37.42) rib(x, x + 0.09, 0, 23.73);
    else { rib(x, x + 0.09, 0, 1.2); rib(x, x + 0.09, 22.05, 23.73); }
  }
  for (let j = 1; j < 24; j++) {
    const z = j * 0.99;
    if (j === 1 || j === 23) rib(0, 39.19, z, z + 0.09);
    else { rib(0, 1.35, z, z + 0.09); rib(37.32, 39.19, z, z + 0.09); }
  }
};
const walgreens = hallSite({
  name: "1111 Broadway", floor: 0,
  masses: [
    { name: "Book store pavilion", outline: ringOf("1111B"), walls: cast, roof: open(18.46), faces: [
      { on: 1, rows: [row(13.72, even(4, 4.2), pavilionGlass(3.74, 4.52)), ...entrance(["e", -363.84], 139.85)] },
      { on: 2, rows: [
        row(14.05, even(3, 20, 4), pavilionGlass(3.54, 4.19)),
        row(14.05, even(5, 0, 16), storefront({ w: 3.54, h: 4.19, head: "segment", rise: 0.31, cols: 1, deep: 0.27, fill: { kind: "blind", finish: creamBrick } })),
        ...entrance(["s", 141.96], -365.84),
      ] },
      { on: 3, walls: creamBrick, rows: [service(["w", -399.93], 136), row(13.8, beside([-399.93, 125]), storefront({ w: 3.22, h: 3.46, cols: 1, deep: 0.1, fill: { kind: "blind", finish: "steel" } }))] },
      { on: 0, walls: creamBrick },
    ] },
    { name: "Concrete canopy", outline: box(-401.24, -362.05, 119.86, 143.59), foot: 18.45, soffit: cream, walls: cream, roof: flat({ y: 19.05, coping: cream }) },
  ],
  parts: [
    waffle,
    // The lower loading bay on the alley has a roll-up door. The scan puts the
    // low roof edge near 17.7 m. Slat pitch and the reveal are estimates.
    ({ sink }) => {
      const rear = facing(-399.93, 0, 125, 270);
      block(sink, cream, rear, [-3.94, 4.02], [17.54, 17.72], [-0.2, 0.21]);
      for (const u of [-1.63, 1.63])
        block(sink, "metal", rear, [u - 0.067, u + 0.067], [13.73, 17.36], [-0.12, 0.06]);
      if (!sink.far) for (let i = 1; i < 17; i++) {
        const y = 13.8 + 0.2 * i;
        block(sink, metal, rear, [-1.55, 1.55], [y, y + 0.024], [-0.12, -0.076]);
      }
    },
    columns({ at: Array.from({ length: 6 }, (_, i) => [-363.73, 121.06 + i * 4.15] as Pt), foot: 11.81, top: 18.45, radius: 0.19, square: true, finish: cast }),
    columns({ at: Array.from({ length: 9 }, (_, i) => [-399.8 + i * 3.995, 142.11] as Pt), foot: 12.6, top: 18.45, radius: 0.19, square: true, finish: cast }),
    plant({ at: [-388.17, 122.38], y: 19.05, size: [3.46, 1.14, 2.44] }),
    plant({ at: [-377.71, 127.4], y: 19.05, size: [3.34, 1.11, 2.48] }),
    plant({ at: [-371.48, 127.14], y: 19.05, size: [2.7, 1.14, 3.61] }),
    plant({ at: [-391.58, 134.65], y: 19.05, size: [2.32, 1.18, 2.51] }),
    board("WALGREENS", ["e", -362.05], 131.73, 19, 5.56, 0.91, 0.09, "#f0e9d6", "#9d2929"),
    board("WALGREENS", ["s", 143.59], -373.19, 19, 5.56, 0.91, 0.09, "#f0e9d6", "#9d2929"),
  ],
}, coreCorner("1111B"));

// Two almost parallel survey edges along Broadway. The stairs are at the south end.
const officeFace = new Frame([-370.71, 0, 109.48], 7.03, -3.78);
const officeTrim: Part = ({ sink, wall }) => {
  block(sink, cream, officeFace, [3.74, 6.14], [15.01, 15.18], [-0.1, 1.13], { back: true });
  for (const u of [0.25, 3.62]) {
    block(sink, "sandstoneThin", officeFace, [u - 0.23, u + 0.23], [11.92, 18.99], [-0.12, 0.56], { back: true });
    wall(box(u - 0.23, u + 0.23, -0.12, 0.56).map(([a, w]) => {
      const [x, , z] = officeFace.at(a, 0, w);
      return [x, z] as Pt;
    }));
  }
  // A metal lip on the stair canopy and a continuous cap under the office lights.
  block(sink, metal, officeFace, [3.74, 6.14], [15.12, 15.23], [1.08, 1.16], { back: true });
  block(sink, metal, officeFace, [3.86, 16.09], [15.91, 16.01], [-0.15, 0.19]);
  if (!sink.far) for (const y of [13.72, 14.83, 15.94, 17.05])
    block(sink, metal, officeFace, [0.5, 3.32], [y, y + 0.044], [-0.12, 0.055]);
  for (const u of [6.46, 7.26, 10.84, 12.36, 13.92, 15.47])
    block(sink, "boarding", officeFace, [u, u + 0.14], [15.25, 15.87], [-0.32, 0.4], { back: true });
};
const officeDoor = (along: number) => {
  const [x, , z] = officeFace.at(along, 0, 0.4), foot = step([x, z]);
  return row(foot, along > 8 ? along - 7.98 : along, glassDoors({ w: 1.67, h: 14.92 - foot, deep: 0.39, surround: null, doors: { leaf: 2.14, finish: metal } }));
};
const offices = hallSite({
  name: "1121 Broadway", floor: 0,
  masses: [
    { name: "University Hill Building", outline: ringOf("1121B"), walls: red, roof: open(18.42), faces: [
      { on: 2, walls: stucco, rows: [
        row(12.64, 1.91, curtain({ w: 2.82, h: 5.55, cols: 2, rows: 5, stone: 0.044, stoneFinish: metal, sash: { finish: metal, frame: 0.022 } })),
        officeDoor(4.97), row(12.64, 6.88, storefront({ w: 1.88, h: 2.28, cols: 2, stoneFinish: metal })),
        row(16.01, 5.96, ribbon({ w: 3.78, h: 2.19, cols: 3, stoneFinish: metal })),
      ] },
      { on: 1, walls: stucco, rows: [
        officeDoor(9.02), row(12.41, 3, storefront({ w: 1.96, h: 2.51, cols: 2, stoneFinish: metal, sash: { finish: metal } })),
        officeDoor(13.04), row(12.41, 6.99, storefront({ w: 1.92, h: 2.51, cols: 1, deep: 0.1, fill: { kind: "sash", lights: [10, 13], bar: 0.02, finish: "concrete", glass: "glassOffice" } })),
        row(16.01, middle(), ribbon({ w: 8.05, h: 2.19, cols: 6, stoneFinish: metal })),
      ] },
      { on: 0, walls: stucco, rows: [row(16.01, middle(), ribbon({ w: 22.82, h: 2.19, cols: 16, stoneFinish: metal })), row(12.44, 2.18, storefront({ w: 3.43, h: 2.48 }))] },
      { on: 3, rows: [row(14.55, beside([-398.33, 110]), ribbon({ w: 3.65, h: 0.98, cols: 3 }))] },
      { on: 4, walls: stucco, rows: [row(16.22, middle(), ribbon({ w: 12.66, h: 1.97, cols: 9 })), service(["w", -401.91], 102.5)] },
    ] },
    { name: "Office eaves", outline: [[-402.51, 94.86], [-378.05, 94.43], [-369.49, 109.97], [-402.41, 110.73]], foot: 18.39, soffit: "boarding", walls: cream, roof: flat({ y: 18.77, coping: cream }) },
  ],
  parts: [
    officeTrim,
    plant({ at: [-390.57, 102.13], y: 18.77, size: [1.42, 1.12, 1.19] }),
    plant({ at: [-389.72, 106.64], y: 18.77, size: [1.05, 0.44, 1.32] }),
    board("THE ROOT", ["e", -373.11], 105.14, 15.64, 2.08, 0.47, 0.71),
    board("KUNG FU TEA", ["e", -375.15], 101.45, 15.54, 2.38, 0.47, 0.78, "#e9dec9", "#9e2821"),
  ],
}, claim("1121B"));

// At the Crown Institute the surveyed outline follows the glass over the car park.
// Only the south two bays and the columns reach the ground.
const crown = ringOf("1135B");
const lobby = crown.slice(6);
const crownClaim = claim("1135B");
const screen = box(-423.39, -410.53, 41.02, 41.4);
// Thin edge channels turn with each glazed return. Horizontal breaks sit
// midway up the glass, over the heavier concrete slab and its drip edge.
const glazedEdges = [1, 2, 3, 4, 5, 6, 7, 9, 10];
const curtainEdges: Part = ({ sink }) => {
  for (const i of glazedEdges) {
    const [x, z] = crown[i + 1], dx = x - crown[i][0], dz = z - crown[i][1];
    const width = Math.hypot(dx, dz), f = new Frame([x, 0, z], dz, -dx);
    block(sink, white, f, [0, width], [17.49, 17.63], [-0.09, 0.064]);
    block(sink, cream, f, [0, width], [14.51, 14.65], [-0.08, 0.056]);
    if (sink.far) continue;
    block(sink, "metal", f, [0, width], [14.46, 14.51], [-0.04, 0.047]);
    for (const u of [0, width - 0.056])
      block(sink, "black", f, [u, u + 0.056], [14.65, 17.49], [-0.03, 0.042]);
  }
  if (sink.far) return;
  // Linear fixtures visible from the parking aisle. Positions are estimated.
  for (const [x, z] of [[-413, 45], [-410, 51], [-410, 59], [-405, 59]]) {
    const f = facing(x, 14.04, z, 180);
    block(sink, metal, f, [-0.7, 0.7], [-0.09, 0], [-0.075, 0.075], { back: true });
    block(sink, white, f, [-0.68, 0.68], [-0.13, -0.09], [-0.066, 0.066], { back: true });
  }
};
const institute = hallSite({
  name: "1135 Broadway", floor: 0,
  masses: [
    { name: "North screen wall", outline: screen, walls: stucco, roof: open(14.1) },
    { name: "Crown Institute entrance", outline: lobby, walls: stucco, roof: open(14.08), faces: [
      { on: 1, rows: shopfront(["e", -398.19], { from: 64.04, to: 69.98, doors: [67.1], wide: 1.84, head: 2.51, sill: 0.12, frame: "black" }) },
      { on: 4, rows: shopfront(["e", -393.7], { from: 71.43, to: 78.95, doors: [73.52], wide: 1.75, head: 2.27, sill: 0.28 }) },
      { on: 8, rows: [row(12.25, middle(), ribbon({ w: 18.78, h: 1.44, cols: 15 }))] },
      { on: 7, rows: [row(13, middle(), ribbon({ w: 4.37, h: 0.79, cols: 4 }))] },
    ] },
    { name: "Stepped glass bays", outline: crown, foot: 14.04, soffit: stucco, walls: stucco, roof: flat({ y: 17.69, coping: white }),
      bases: [{ to: 14.64, finish: stucco }, { to: 17.5, finish: charcoal }],
      faces: [
        ...glazedEdges.map(i => {
          const w = Math.hypot(crown[i][0] - crown[i + 1][0], crown[i][1] - crown[i + 1][1]);
          return { on: i, rows: [row(14.65, middle(), curtain({ w: w - 0.11, h: 2.83, deep: 0.09,
            cols: Math.round(w / 1.04), rows: 2, stone: 0.038, stoneFinish: "black", sash: { finish: "black", frame: 0.015, glass: "glassOffice" } }))] };
        }),
        { on: [0, 11, 12], bases: [] },
        { on: 13, bases: [], rows: [windows(["w", -423.28], 15.24, [65.42, 67.71, 70.02, 72.33], 1.06, 1.41, "black")] },
        { on: 14, bases: [], rows: [windows(["w", -423.35], 15.24, [45], 2.04, 1.41, "black")] },
      ] },
  ],
  parts: [
    ({ wall }) => wall(screen),
    curtainEdges,
    columns({ at: [[-410.89, 42.26], [-410.89, 47.39], [-407.02, 54.98], [-403.24, 62.43], [-421.94, 42.26], [-421.94, 47.39], [-421.94, 54.98], [-421.94, 62.43]], foot: 9.31, top: 14.04, radius: 0.18, finish: stucco }),
    ...[[-416.6, 43.95], [-414.47, 48], [-417.05, 49.88], [-417.12, 60.96], [-413.84, 68.52]].map(([x, z]) => plant({ at: [x, z], y: 17.69, size: [1.62, 0.92, 1.67] })),
    ...[[-407.86, 69.9], [-405.39, 73.94]].map(([x, z]) => plant({ at: [x, z], y: 17.69, size: [2.4, 1, 1.46], kind: "screen" })),
    lamp({ at: [-398.14, 65.13], y: 13.48, faces: "e", style: "wall" }),
    board("CROWN WELLNESS INSTITUTE", ["e", -398.17], 67.09, 14.33, 4.53, 0.43, 0.11),
  ],
}, { ...crownClaim, shade: crownClaim.rings, rings: [lobby.map(([x, z]) => ({ x, z }))] });

export const sites = [collegeNorth, hilltop, lofts, walgreens, offices, institute, shopSigns("College Avenue and Broadway signs", signs)];
