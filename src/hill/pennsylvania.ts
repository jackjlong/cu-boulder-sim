import { beside, block, even, facing, glassDoors, hallSite, hip, paintedWood, punched, railing, row, scanned, serviceDoor, steps, storefront, type Part } from "../kit/index.ts";
import { awning, band, boxOf, charcoal, creamBrick, crest, green, level, patio, piers, red, redPaint, shopfront, stucco, windows, type Wall } from "./kit.ts";
import { claim } from "./plan.ts";
import { shopSigns } from "./signs.ts";

// North of Pennsylvania. Roof planes from the 2020 USGS Denver returns in scene metres.
// The service doors and windows away from the street are estimates.
const cafe: Wall = ["s", -11.78], corner: Wall = ["e", -468.3];
const front: Wall = ["e", -474.8], hallFloor = 9.37;
const blue = paintedWood([0.025, 0.122, 0.24]);
const teal = paintedWood([0.024, 0.2, 0.22]);
const house = ["s", -11.7] as const;

// The glazed central bay projects over the arched entry. Two lights flank the central three.
const bay: Part = ({ sink }) => {
  const f = facing(-474.8, hallFloor, -34.45, 90);
  block(sink, "whitePaint", f, [-3.96, 3.96], [3.68, 7.35], [-0.08, 0.95]);
  block(sink, "boarding", f, [-4.38, 4.38], [7.35, 7.53], [-0.08, 1.46]);
  for (const [mid, span, count] of [[-2.65, 2.16, 2], [0, 2.72, 3], [2.65, 2.16, 2]]) {
    const left = mid - span / 2;
    block(sink, blue, f, [left, left + span], [4.02, 4.58], [0.95, 0.99]);
    // Shallow timber arches beneath the overhanging cornice.
    for (let i = 0; i < 12; i++) {
      const arc = (j: number) => {
        const t = Math.PI * j / 12;
        return f.at(mid - 0.51 * span * Math.cos(t), 6.57 + 0.59 * Math.sin(t), 1.025);
      };
      const a = arc(i), b = arc(i + 1);
      sink.face("wood", [a, b, [b[0], hallFloor + 7.35, b[2]], [a[0], hallFloor + 7.35, a[2]]], f.out);
    }
    for (let i = 0; i < count; i++) {
      const a = left + i * span / count + 0.055, b = left + (i + 1) * span / count - 0.055;
      block(sink, "glassHome", f, [a, b], [4.93, 6.68], [0.95, 1]);
      if (!sink.far) block(sink, "paintedWood", f, [a, b], [6.08, 6.15], [1, 1.04]);
    }
  }
  for (const u of [-3.88, -1.48, 1.48, 3.88])
    block(sink, "wood", f, [u - 0.08, u + 0.08], [3.7, 7.35], [0.94, 1.08]);
};

const universityHall = hallSite({
  name: "University Hall and Café Aion", floor: 0, walls: red,
  masses: [
    boxOf("13th and Pennsylvania", [[-482, -25.4], [-468.36, -25.49], [-468.3, -11.8], [-482, -11.74]], 13.76, charcoal, [
      { on: "e", rows: [
        ...shopfront(corner, { from: -24.95, to: -19.1, doors: [-22.2], frame: "black" }),
        ...shopfront(corner, { from: -18.32, to: -12.32, doors: [-14.1], frame: "black" }),
      ] },
      { on: "s", rows: shopfront(cafe, { from: -481.5, to: -469.1, doors: [-471.1], frame: teal, post: 1.05 }) },
    ]),
    { name: "Pennsylvania house", outline: [[-495.96, -25.35], [-482, -25.4], [-482, -11.74], [-495.9, -11.68]], walls: stucco,
      roof: hip({ eave: 17.36, pitch: 32, over: 0.55, cover: "shingle", edge: "whitePaint", soffit: "whitePaint", gutter: null, caps: null }),
      faces: [
        { on: "s", rows: [windows(house, 14.65, [-493, -489, -485]), windows(house, 11.12, [-493, -485]), row(level(house, -489), beside([-489, -11.7]), serviceDoor())] },
        { on: "e", rows: [windows(["e", -482], 14.65, [-22, -18.5, -15])] },
        { on: "w", rows: [windows(["w", -495.93], 14.65, [-22, -18.5, -15])] },
      ] },
    { name: "University Hall", outline: [[-500.3, -43.39], [-474.85, -43.49], [-474.77, -25.47], [-500.22, -25.34]],
      roof: scanned([[-490, 22.5, -35, 32, 0], [-490, 22.5, -35, 32, 180], [-475, 17.54, -35, 34, 90]],
        { over: 0.76, overRake: 0.5, cover: "shingle", edge: "wood", soffit: "boarding", gutter: "metal", caps: null, tails: 0.72 }),
      faces: [
        { on: "e", rows: [
          ...[-39.5, -29.4].flatMap(z => {
            const sign = z < -34 ? 1 : -1;
            return [
              row(hallFloor, beside([-474.8, z + sign * 1.97]), glassDoors({ w: 1.24, h: 2.77, surround: null, doors: { leaves: 1, finish: "black" } })),
              row(hallFloor + 0.41, beside([-474.8, z - sign * 0.74]), storefront({ w: 3.85, h: 2.36, cols: 3, fill: { kind: "sash", finish: "black" } })),
            ];
          }),
          row(hallFloor, beside([-474.8, -34.45]), glassDoors({ w: 2.32, h: 3.23, head: "round", deep: 0.7, surround: { finish: "limestone", wide: 0.26 }, doors: { leaf: 2.1 } })),
          windows(front, 14.03, [-42, -40.4, -28.5, -26.9], 1.16, 2),
        ] },
        { on: "n", rows: [windows(["n", -43.45], 13.65, [-496, -490, -484, -478.5], 1.1, 1.5)] },
        { on: "s", rows: [windows(["s", -25.4], 14.2, [-498])] },
        { on: "w", rows: [windows(["w", -500.25], 13.7, [-40, -34.4, -29]), row(8.6, beside([-500.25, -34.4]), serviceDoor())] },
      ] },
  ],
  parts: [
    bay, piers(corner, [-25.2, -18.7, -12.06], 0.4, 4.13, 0.18, charcoal),
    band(corner, -25.47, -11.82, 3.94, 4.1, 0.28, "metal"),
    band(cafe, -482, -468.34, 3.05, 3.75, 0.16, creamBrick),
    patio([[-481.45, -11.65], [-481.45, -9.74], [-472.6, -9.74]]),
    awning(front, -32.2, -26.5, { up: 4.27, drop: 0.5, cloth: redPaint }),
    awning(front, -42.6, -36.6, { up: 5.13, drop: 0.55, cloth: charcoal }),
    steps({ at: [-474.8, -34.45], faces: "e", top: hallFloor, wide: 4.1, landing: 4.6, bottom: 8.09, rails: "middle", cheeks: null }),
    ...[-39.52, -29.38].map(z => steps({ at: [-474.8, z] as const, faces: "e", top: hallFloor, wide: 5.98, landing: 4.6, bottom: hallFloor, rails: null, cheeks: null })),
    ...[-39.52, -29.38].map(z => (site: Parameters<Part>[0]) => {
      const { sink, low } = site;
      const f = facing(-470.23, hallFloor, z, 90);
      block(sink, creamBrick, f, [-3, 3], [-2, 0.12], [-0.16, 0.16], { back: true });
      const end = z < -34 ? z - 3 : z + 3;
      low([[-470.39, z - 3], [-470.07, z - 3], [-470.07, z + 3], [-470.39, z + 3]]);
      low([[-474.8, end - 0.06], [-470.23, end - 0.06], [-470.23, end + 0.06], [-474.8, end + 0.06]]);
      railing({ stops: false, path: [[-474.8, hallFloor, end], [-470.23, hallFloor, end], [-470.23, hallFloor, 2 * z - end]], finish: "paintedRail" })(site);
    }),
  ],
}, claim("1203"));

const pub: Wall = ["s", -11.38];
const pennCorner = hallSite({
  name: "1301 Pennsylvania Avenue", floor: 0, walls: creamBrick,
  masses: [
    { name: "Pennsylvania storefront", outline: [[-441.75, -25.65], [-437.6, -15.9], [-437.43, -11.4], [-450.72, -11.35], [-451.19, -25.65]],
      roof: scanned([[-444.36, 16.18, -15, 19, 270], [-444.36, 16.18, -15, 19, 90], [-445, 14.72, -25.65, 15, 0]],
        { cover: "shingle", edge: "whitePaint", soffit: "whitePaint", over: 0.35, overRake: 0, caps: null, gutter: "metal" }),
      faces: [
        // Continue the window rhythm on the less documented Broadway return.
        { on: 0, rows: [
          row([9.24, 12.18], even(3, 0.6, 0.6), punched({ w: 1.22, h: 1.32, surround: null, sash: { hung: true, finish: "whitePaint" } })),
        ] },
        { on: 2, rows: [
          ...shopfront(pub, { from: -449.8, to: -438.4, doors: [-444.2], wide: 1.72, frame: green, head: 2.73 }),
          row(12.46, beside([-446, -11.38], [-442.4, -11.38]), storefront({ w: 2.87, h: 1.68, cols: 3, fill: { kind: "sash", finish: "whitePaint", hung: true } })),
        ] },
        { on: 3, rows: [windows(["w", -451], 12.34, [-15, -19.5, -23], 1.18, 1.28), windows(["w", -451], 9.72, [-15, -19.5], 1.8, 1.46)] },
      ] },
    boxOf("1212 13th", [[-447.82, -39.93], [-441.75, -25.65], [-451.19, -25.65], [-451.62, -38.75]], 11.95, stucco, [
      { on: 0, rows: [row(8, 4.8, serviceDoor()), row(9.4, [8, 11.5], punched({ w: 1.26, h: 1.05, surround: null }))] },
      { on: 2, rows: shopfront(["w", -451.4], { from: -37.85, to: -26.5, doors: [-32.22], head: 2.54, frame: "black" }) },
    ]),
  ],
  parts: [
    crest(pub, [[-450.7, 14.32], [-449.12, 14.32], [-449.11, 15.29], [-447.1, 15.29], [-447.09, 16.35], [-441.2, 16.35], [-441.19, 15.29], [-439.2, 15.29], [-439.19, 14.32], [-437.45, 14.32]], 14.21, creamBrick),
    awning(pub, -450.1, -438.2, { up: 3.44, out: 1.32, cloth: green }),
    patio([[-445.6, -9.2], [-450.6, -9.2], [-450.6, -11.2]], [[-442.8, -9.2], [-438, -9.2], [-438, -11.2]]),
  ],
}, claim("1301"));

export const pennsylvania = [universityHall, pennCorner, shopSigns("Pennsylvania shop signs", [
  { text: "CAFÉ AION", at: [-471.8, -11.76], up: 3.32, w: 3.1, h: 0.54, faces: "s", out: 0.2, ink: "#f4d476" },
  { text: "THE GINGER PIG", at: [-468.3, -15.4], up: 3.44, w: 4.6, h: 0.59, faces: "e" },
  { text: "RUSH BOWLS", at: [-468.34, -22], up: 3.58, w: 3.6, h: 0.6, faces: "e" },
  { text: "SNAG", at: [-474.8, -29.4], up: 3.34, w: 2.25, h: 0.46, faces: "e", ground: "#7e1c23" },
  { text: "HALF FAST SUBS", at: [-474.8, -39.5], up: 4.06, w: 4.48, h: 0.59, faces: "e", ground: "#843620" },
  { text: "K & K PIERCING", at: [-451.4, -32.2], up: 3.08, w: 3, h: 0.49, faces: "w" },
])];
