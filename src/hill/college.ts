import { beside, block, blocks, box, columns, curtain, even, facing, flat, Frame, glassDoors, hallSite, lamp, middle, open, plant, railing, ribbon, row, serviceDoor, storefront, turnedShaft, type Part, type Pt } from "../kit/index.ts";
import { awning, band, boxOf, charcoal, creamBrick, greyBrick, level, on, patio, plain, red, shopfront, stucco, tan, white, windows, type Wall } from "./kit.ts";
import { claim, outlines, ringOf, step } from "./plan.ts";
import { shopSigns, type Sign } from "./signs.ts";

// Roof decks are scene elevations from the 2020 scan. Doorsteps follow the pavement.
// The backs of the shops, window dimensions and arrangement of roof equipment are estimates.
const service = (wall: Wall, u: number) => row(level(wall, u), beside(on(wall, u)), serviceDoor());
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
    block(sink, charcoal, f, [-w / 2 - 0.035, w / 2 + 0.035], [-h / 2 - 0.035, h / 2 + 0.035], [-0.09, out], { back: true });
  };
}

// Two chairs face across each table. The rail leaves the central shop door clear.
const cafe: Part = ({ sink, low }) => {
  for (const x of [-423.92, -419.26, -415.49]) {
    const z = 141.18, y = step([x, z]);
    low(box(x - 0.86, x + 0.86, z - 0.4, z + 0.4));
    if (sink.far) continue;
    turnedShaft(sink, "black", [x, y, z], [[0, 0.22], [0.05, 0.22], [0.09, 0.048], [0.73, 0.048], [0.73, 0.38], [0.77, 0.38]], 16, true);
    for (const dir of [-1, 1]) {
      const px = x + 0.62 * dir, f = facing(px, step([px, z]), z, dir > 0 ? 270 : 90);
      for (const side of [-0.19, 0.19]) {
        for (const end of [-0.19, 0.19])
          block(sink, "black", f, [side - 0.016, side + 0.016], [-0.02, end < 0 ? 0.88 : 0.43], [end - 0.016, end + 0.016], { back: true });
      }
      for (const h of [0.64, 0.74, 0.84])
        block(sink, "metal", f, [-0.19, 0.19], [h, h + 0.038], [-0.21, -0.17], { back: true });
      block(sink, "metal", f, [-0.23, 0.23], [0.43, 0.46], [-0.22, 0.22], { back: true });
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
        row(level(northRow, -413.04), beside([-413.04, 139.95]), glassDoors({ w: 1.64, h: 2.69, deep: 0.86, surround: null, doors: { finish: "black" } })),
        row(15.08, beside([-410.39, 139.94]), storefront({ w: 3.16, h: 2.13, cols: [3.2, 1], stoneFinish: "black", sash: { transom: 0, finish: "black" } })),
      ] },
      { on: 1, rows: [row(15.08, 1.39, storefront({ w: 2.17, h: 2.13, cols: 1, sash: { transom: 0, finish: "black" } }))] },
      { on: 0, rows: [service(["n", 125.61], -411)] },
    ]),
  ],
  parts: [
    awning(["s", 140.05], -434.48, -426.46, { up: 3.93, drop: 1.15, out: 1.24, cloth: "asphalt" }),
    board("TRIBAL RITES", northRow, -430.53, 18.41, 3.5, 0.51, 0.85),
    lamp({ at: [-435.25, 138.51], y: 17.49, style: "wall" }),
    board("ICHIGO MATCHA", northRow, -421.7, 18.19, 3.82, 0.61, 0.18, "#354a32"),
    board("THE BARBER JOINT", northRow, -411.88, 18.36, 4.08, 0.49, 0.09, "#8a674e"),
    barberBlade,
    ({ sink }) => {
      const f = facing(-416.63, 0, 139.94, 180);
      block(sink, "concrete", f, [2.76, 4.42], [14.22, level(northRow, -413.04) + 0.035], [-0.89, 0.07]);
      block(sink, metal, f, [0, 7.87], [17.24, 17.88], [-0.05, 0.1]);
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
const hilltop = hallSite({
  name: "1310 to 1326 College Avenue", floor: 0,
  masses: [
    boxOf("Hilltop Plaza", ringOf("1310"), 21.55, red, [
      { on: 0, rows: [
        row(17.79, beside([-441.15, 164.32]), curtain({ w: 9.05, h: 2.39, cols: 7, rows: 1, stoneFinish: metal, sash: { finish: metal } })),
        row(16.31, beside([-441.15, 164.32]), ribbon({ w: 9.05, h: 0.83, cols: 7, stoneFinish: metal, sash: { finish: metal } })),
        row(level(south, -434.47), beside([-434.47, 164.33]), glassDoors({ w: 2.16, h: 3.98, deep: 0.41, surround: null, doors: { finish: metal, leaf: 2.22 } })),
        row(17.79, beside([-430.02, 164.36]), curtain({ w: 6.24, h: 2.39, cols: 5, rows: 1, stoneFinish: metal, sash: { finish: metal } })),
        row(15.82, beside([-430.02, 164.36]), ribbon({ w: 6.24, h: 1.32, cols: 5, stoneFinish: metal, sash: { finish: metal } })),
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
    ...[[-445.82, -436.52], [-433.25, -426.48]].map(([a, b]) => {
      const y = level(south, (a + b) / 2);
      return band(south, a, b, 17.18 - y, 17.78 - y, 0.08, charcoal);
    }),
    awning(south, -436.43, -432.38, { up: 5.55, drop: 1.05, out: 1.09, cloth: charcoal }),
    board("FOUR STAR", south, -441.15, 20.77, 4.2, 0.74, 0.14, "#cb8734", "#18274a"),
    board("KITCHENS ON COLLEGE", south, -434.41, 20.27, 4.12, 0.33, 1.13, "#18437d"),
    ({ sink }) => {
      const f = facing(-445.86, 0, 164.3, 0);
      for (const ends of [[-9.36, -0.11], [-19.35, -12.63]] as const) {
        block(sink, metal, f, ends, [17.71, 17.81], [-0.14, 0.11]);
        block(sink, blue, f, ends, [17.81, 18], [-0.15, -0.03]);
      }
      block(sink, metal, f, [-0.16, 0.04], [16.09, 20.2], [-0.21, 0.06], { back: true });
      const west = facing(-445.91, 0, 164.38, 270);
      block(sink, metal, west, [0, 14.27], [17.71, 17.81], [-0.09, 0.09]);
      block(sink, blue, west, [0, 14.27], [17.81, 18], [-0.17, -0.08]);
    },
    board("PLAYA BOWLS", south, -434.47, 19.46, 2.46, 0.42, 0.13, "#234056"),
    board("FLOWER PEPPER", south, -434.47, 18.96, 2.46, 0.42, 0.13, "#883b2e"),
    board("D.P. DOUGH", south, -434.47, 18.46, 2.46, 0.42, 0.13),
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
        row(level(retail, -368.04), beside([-368.04, 163.66]), glassDoors({ w: 1.78, h: 3.66, deep: 1.03, surround: null, doors: { finish: "black" } })),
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
    lamp({ at: [-366.64, 163.61], y: 16.42, faces: "n", style: "wall", finish: metal }),
    ({ sink }) => {
      const f = new Frame([-366.26, 0, 163.62], -0.6, -37.22);
      block(sink, "concrete", f, [0.84, 2.68], [13.31, level(retail, -368.04) + 0.035], [-1.09, 0.06]);
      block(sink, "metal", f, [0.48, 2.8], [16.46, 16.75], [-0.95, 0.06]);
      block(sink, "metal", f, [0.39, 2.93], [17.53, 17.91], [-0.3, 0.09]);
      block(sink, "concrete", f, [2.93, 8.51], [13.48, 14.22], [-0.06, 0.07]);
      for (const u of [0.26, 2.83, 8.66, 18.13, 22.88, 30.58, 37.02])
        block(sink, slabs, f, [u - 0.15, u + 0.15], [13.38, 18.97], [-0.03, 0.13]);
      block(sink, "metal", facing(-366.15, 0, 175.28, 90), [-15.05, 0], [18.25, 18.4], [-0.28, 1.19], { back: true });
    },
    board("COLLEGE OPTICAL", ["n", 164.13], -399.97, 18.46, 4.67, 0.62, 0.16),
    board("1350", retail, -386.73, 18.46, 1.65, 0.62, 0.14),
    board("STARBUCKS", ["n", 163.84], -379.72, 18.46, 3.68, 0.62, 0.14, "#264436"),
    board("UNDERGROUND PRINTING", ["n", 163.69], -370.72, 18.46, 5.06, 0.62, 0.14),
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
      { on: 3, walls: creamBrick, rows: [service(["w", -399.93], 136), row(13.8, beside([-399.93, 125]), serviceDoor({ w: 3.22, h: 3.46, doors: { finish: "steel" } }))] },
      { on: 0, walls: creamBrick },
    ] },
    { name: "Concrete canopy", outline: box(-401.24, -362.05, 119.86, 143.59), foot: 18.45, soffit: cream, walls: cream, roof: flat({ y: 19.05, coping: cream }) },
  ],
  parts: [
    waffle,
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
const officeTrim: Part = ({ sink }) => {
  block(sink, cream, officeFace, [3.74, 6.14], [15.01, 15.18], [-0.1, 1.13], { back: true });
  for (const u of [0.25, 3.62])
    block(sink, "sandstoneThin", officeFace, [u - 0.23, u + 0.23], [11.92, 18.99], [-0.12, 0.56], { back: true });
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
        row(12.64, 1.91, curtain({ w: 2.82, h: 5.55, cols: 2, rows: 5, stoneFinish: metal })),
        officeDoor(4.97), row(12.64, 6.88, storefront({ w: 1.88, h: 2.28, cols: 2, stoneFinish: metal })),
        row(16.01, 5.96, ribbon({ w: 3.78, h: 2.19, cols: 3, stoneFinish: metal })),
      ] },
      { on: 1, walls: stucco, rows: [
        officeDoor(9.02), row(12.41, 3, storefront({ w: 1.96, h: 2.51, cols: 2, stoneFinish: metal, sash: { finish: metal } })),
        officeDoor(13.04), row(12.41, 6.99, storefront({ w: 1.92, h: 2.51, cols: 2, stoneFinish: metal, sash: { lights: [4, 8], bar: 0.02, finish: metal } })),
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
    board("THE ROOT", ["e", -373.11], 105.14, 15.54, 2.08, 0.47, 0.71),
    board("KUNG FU TEA", ["e", -375.15], 101.45, 15.54, 2.38, 0.47, 0.78, "#e9dec9", "#9e2821"),
  ],
}, claim("1121B"));

// At the Crown Institute the surveyed outline follows the glass over the car park.
// Only the south two bays and the columns reach the ground.
const crown = ringOf("1135B");
const lobby = crown.slice(6);
const crownClaim = claim("1135B");
const screen = box(-423.39, -410.53, 41.02, 41.4);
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
        ...[1, 2, 3, 4, 5, 6, 7, 9, 10].map(i => {
          const w = Math.hypot(crown[i][0] - crown[i + 1][0], crown[i][1] - crown[i + 1][1]);
          return { on: i, rows: [row(14.65, middle(), curtain({ w: w - 0.11, h: 2.83, deep: 0.055, cols: Math.round(w / 1.04), rows: 2, stone: 0.04, stoneFinish: "black", sash: { finish: "black", frame: 0.024 } }))] };
        }),
        { on: [0, 11, 12], bases: [] },
        { on: 13, bases: [], rows: [windows(["w", -423.28], 15.24, [65.42, 67.71, 70.02, 72.33], 1.06, 1.41, "black")] },
        { on: 14, bases: [], rows: [windows(["w", -423.35], 15.24, [45], 2.04, 1.41, "black")] },
      ] },
  ],
  parts: [
    ({ wall }) => wall(screen),
    columns({ at: [[-410.89, 42.26], [-410.89, 47.39], [-407.02, 54.98], [-403.24, 62.43], [-421.94, 42.26], [-421.94, 47.39], [-421.94, 54.98], [-421.94, 62.43]], foot: 9.31, top: 14.04, radius: 0.18, finish: stucco }),
    ...[[-416.6, 43.95], [-414.47, 48], [-417.05, 49.88], [-417.12, 60.96], [-413.84, 68.52]].map(([x, z]) => plant({ at: [x, z], y: 17.69, size: [1.62, 0.92, 1.67] })),
    ...[[-407.86, 69.9], [-405.39, 73.94]].map(([x, z]) => plant({ at: [x, z], y: 17.69, size: [2.4, 1, 1.46], kind: "screen" })),
    lamp({ at: [-398.14, 65.13], y: 13.48, faces: "e", style: "wall" }),
    board("CROWN WELLNESS INSTITUTE", ["e", -398.17], 67.09, 14.33, 4.53, 0.43, 0.11),
  ],
}, { ...crownClaim, shade: crownClaim.rings, rings: [lobby.map(([x, z]) => ({ x, z }))] });

export const sites = [collegeNorth, hilltop, lofts, walgreens, offices, institute, shopSigns("College Avenue and Broadway signs", signs)];
