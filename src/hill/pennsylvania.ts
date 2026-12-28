import { beside, chimney, even, glassDoors, hallSite, hip, paintedWood, portal, punched, row, scanned, serviceDoor, steps, storefront, type Finish } from "../kit/index.ts";
import { awning, band, boxOf, charcoal, creamBrick, crest, level, patio, piers, red, shopfront, stucco, windows, type Wall } from "./kit.ts";
import { balcony, deck as hallFloor, plaza, roofDetails, shingles, tables, trim } from "./ellwood.ts";
import { outsideStair, seating, sideLanding, southFront, terrace, westRamp } from "./pennsylvaniaParts.ts";
import { claim, step } from "./plan.ts";
import { shopSigns } from "./signs.ts";

// North of Pennsylvania. Roof planes from the 2020 USGS Denver returns in scene metres.
// The service doors and windows away from the street are estimates.
const cafe: Wall = ["s", -11.78], corner: Wall = ["e", -468.3];
const front: Wall = ["e", -474.8];
const teal = paintedWood([0.024, 0.2, 0.22]);
const house = ["s", -11.7] as const;

// The metal frames of the north display are much slimmer than the masonry between shops.
const display = (z: number, finish: Finish) => [
  row(hallFloor, beside([-474.8, z - 1.56]), glassDoors({ w: 1.08, h: 2.66, deep: 0.18, surround: null, doors: { leaves: 1, finish } })),
  row(hallFloor + 0.24, beside([-474.8, z + 0.57]), storefront({ w: 3.1, h: 2.42, deep: 0.13, cols: [1, 1.46, 0.8], stone: 0.035, stoneFinish: finish,
    fill: { kind: "sash", finish, frame: 0.031, glass: "glassOffice" } })),
];

// The survey follows the face of the building across the open vestibule.
const hallBounds = claim("1203");
hallBounds.rings.push([[-500.61, -35.06], [-499.78, -35.06], [-499.78, -33.98], [-500.61, -33.98]].map(([x, z]) => ({ x, z })));
hallBounds.rings[0].splice(3, 0, ...[[-474.82, -35.77], [-476.85, -35.77], [-476.85, -33.13], [-474.8, -33.13]].map(([x, z]) => ({ x, z })));
const universityHall = hallSite({
  name: "University Hall and Café Aion", floor: 0, walls: red,
  masses: [
    boxOf("13th and Pennsylvania", [[-482, -25.4], [-468.36, -25.49], [-468.3, -11.8], [-482, -11.74]], 13.76, charcoal, [
      { on: "e", rows: [
        ...shopfront(corner, { from: -24.95, to: -19.1, doors: [-22.2], frame: "black" }),
        ...shopfront(corner, { from: -18.32, to: -12.32, doors: [-14.1], frame: "black" }),
      ] },
      { on: "s", walls: creamBrick, rows: [
        row(level(cafe, -471.1), beside([-471.1, -11.78]), glassDoors({ w: 1.1, h: 2.96, surround: null, doors: { leaves: 1, finish: teal } })),
        row(10.27, beside([-479.65, -11.78], [-476.52, -11.78], [-473.39, -11.78]), storefront({ w: 2.93, h: 2.3, deep: 0.19,
          stoneFinish: teal, fill: { kind: "sash", finish: teal, lights: [2, 3], upper: [2, 1], transom: 0.24 } })),
        row(10.13, beside([-469.63, -11.78]), storefront({ w: 1.46, h: 2.4, cols: 2,
          stoneFinish: teal, fill: { kind: "sash", finish: teal, lights: [2, 3], upper: [2, 1], transom: 0.24 } })),
      ] },
    ]),
    { name: "Pennsylvania house", outline: [[-495.96, -25.35], [-482, -25.4], [-482, -11.74], [-495.9, -11.68]], walls: stucco,
      roof: hip({ eave: 17.36, pitch: 32, over: 0.55, cover: "shingle", edge: "whitePaint", soffit: "whitePaint", gutter: null, caps: null }),
      faces: [
        { on: "s", rows: [windows(house, 14.65, [-493, -489, -485]), windows(house, 11.12, [-493, -485]), row(level(house, -489), beside([-489, -11.7]), serviceDoor())] },
        { on: "e", rows: [windows(["e", -482], 14.65, [-22, -18.5, -15])] },
        { on: "w", rows: [windows(["w", -495.93], 14.65, [-22, -18.5, -15])] },
      ] },
    balcony,
    chimney({ at: [-500.19, -34.52], size: [0.82, 1.08], top: 22.8, foot: 8, style: "plain", walls: red }),
    { name: "University Hall", outline: [[-500.3, -43.39], [-474.85, -43.49], [-474.77, -25.47], [-500.22, -25.34]],
      roof: scanned([[-490, 22.5, -35, 32, 0], [-490, 22.5, -35, 32, 180], [-475, 17.32, -35, 34, 90]],
        { over: 0.76, overRake: 0.5, cover: shingles, flatAt: 22.19, flatCover: shingles, edge: "wood", soffit: "boarding", gutter: "metal", caps: null }),
      faces: [
        { on: "e", bases: [{ to: 12.76, finish: creamBrick }], rows: [
          ...display(-38.38, "steel"), ...display(-30.52, "black"),
          row(hallFloor, beside([-474.8, -34.45]), portal({
            w: 2.64, h: 3.24, head: "segment", rise: 0.53, surround: { finish: creamBrick, wide: 0.24 },
            room: { deep: 2.04, walls: red, ceiling: "whitePaint",
              back: [{ at: 1.73, put: glassDoors({ w: 1.04, h: 2.53, surround: null, doors: { leaves: 1 } }) }] },
          })),
          row(hallFloor, beside([-474.8, -41.94]), punched({ w: 1.37, h: 3, head: "segment", rise: 0.44, deep: 0.08,
            surround: { finish: creamBrick, wide: 0.15, stones: 11 }, sill: null, fill: { kind: "blind", finish: creamBrick } })),
          row(8.78, beside([-474.8, -26.64]), glassDoors({ w: 1.14, h: 2.38, surround: null, doors: { leaves: 1 } })),
          row(13.84, beside(...[-41.13, -39.59, -29.31, -27.77].map(z => [-474.8, z] as const)),
            punched({ w: 1.18, h: 2.32, deep: 0.16, surround: null, sill: null,
              fill: { kind: "sash", finish: "whitePaint", transom: 0.21, glass: "glassHome" } })),
        ] },
        { on: "n", rows: [
          windows(["n", -43.45], 13.85, [-498, -496.56, -492, -490.56, -489.12, -484, -482.56, -478.6, -477.16], 1.02, 1.74),
          windows(["n", -43.45], 10.62, [-497, -494, -491], 1.08, 0.86),
          windows(["n", -43.45], 9.1, [-477.6], 1.14, 2.12),
        ] },
        { on: "s", rows: [windows(["s", -25.4], 14.2, [-498])] },
        // The chimney occupies the centre of the gable. The fire door is
        // beside it. The side and run of the stair are estimates.
        { on: "w", rows: [
          row(13.16, beside([-500.25, -35.96]), serviceDoor({ w: 1, h: 2.18 })),
          row(13.7, beside([-500.25, -40], [-500.25, -29]), punched({ head: "segment", rise: 0.17, w: 1.22, h: 2,
            surround: null, fill: { kind: "sash", transom: 0.24, finish: "whitePaint" } })),
          windows(["w", -500.25], 17.67, [-36.4, -32.65], 1, 1.54),
          row(10, beside([-500.25, -39.7], [-500.25, -32.25], [-500.25, -29.3]),
            punched({ w: 1.2, h: 1.16, surround: null, fill: { kind: "sash", finish: "metal", lights: [6, 2], bar: 0.034 } })),
        ] },
      ] },
  ],
  parts: [
    piers(corner, [-25.2, -18.7, -12.06], 0.4, 4.13, 0.18, charcoal),
    band(corner, -25.47, -11.82, 3.94, 4.1, 0.28, "metal"),
    band(cafe, -482, -468.34, 3.05, 3.75, 0.16, creamBrick),
    band(cafe, -481.4, -471.78, 0.48, 0.59, 0.12, teal),
    seating([-480.12, -477.25, -474.38], -10.63),
    patio([[-481.45, -11.65], [-481.45, -9.74], [-472.6, -9.74]]),
    outsideStair(-501, -35.15, 13.16, -43.15, step([-501, -43.15]), 26),
    plaza, tables, trim, roofDetails,
  ],
}, hallBounds);

const pub: Wall = ["s", -11.38];
// The narrow outside tiers climb in short steps. Split the centre
// above the sashes so the parapet never covers their upper panes.
const crown = [
  [-450.69, 14.24], [-449.84, 14.24], [-449.83, 14.64], [-448.51, 14.64], [-448.5, 15.08],
  [-447.04, 15.08], [-447.03, 15.52], [-446.12, 15.52], [-446.11, 15.93], [-445.34, 15.93],
  [-445.33, 16.35], [-443.07, 16.35], [-443.06, 15.93], [-442.29, 15.93], [-442.28, 15.52],
  [-441.37, 15.52], [-441.36, 15.08], [-439.9, 15.08], [-439.89, 14.64], [-438.57, 14.64],
  [-438.56, 14.24], [-437.46, 14.24],
] as const;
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
          row(terrace, beside([-444.2, -11.38]), glassDoors({ w: 1.17, h: 2.67, deep: 0.24, surround: null, doors: { leaves: 1, finish: "metal" } })),
          row(terrace + 0.26, beside([-447.56, -11.38], [-440.84, -11.38]),
            storefront({ w: 4.56, h: 2.46, deep: 0.12, cols: 5, stone: 0.046, fill: { kind: "sash", finish: "metal", frame: 0.035 } })),
          row(13.11, beside([-445.72, -11.38], [-442.68, -11.38]),
            storefront({ w: 1.84, h: 1.56, cols: 2, stone: 0.05, stoneFinish: "whitePaint", deep: 0.12,
              surround: { finish: "metal", wide: 0.083 }, fill: { kind: "sash", finish: "whitePaint", hung: true } })),
        ] },
        { on: 3, rows: [
          row(sideLanding, beside([-451, -18.14]), glassDoors({ w: 1.07, h: 2.34, surround: null, doors: { leaves: 1 } })),
          row(11.82, beside([-451.13, -23.9]), serviceDoor({ w: 1.02, h: 1.98 })),
        ] },
      ] },
    boxOf("1212 13th", [[-447.82, -39.93], [-441.75, -25.65], [-451.19, -25.65], [-451.62, -38.75]], 11.95, stucco, [
      { on: 0, rows: [row(8, 4.8, serviceDoor()), row(9.4, [8, 11.5], punched({ w: 1.26, h: 1.05, surround: null }))] },
      { on: 3, rows: [row(8.21, 2, storefront({ w: 2.23, h: 2.74, cols: 2 }))] },
      { on: 2, rows: shopfront(["w", -451.4], { from: -37.85, to: -26.5, doors: [-32.22], head: 2.54, frame: "black" }) },
    ]),
  ],
  parts: [
    crest(pub, crown.slice(0, 6), 13.95, creamBrick),
    crest(pub, crown.slice(5, 17), 14.8, creamBrick),
    crest(pub, crown.slice(16), 13.95, creamBrick),
    southFront,
    steps({ at: [-444.2, -9.16], top: terrace, bottom: step([-444.2, -8.23]), riser: 0.105, faces: "s", wide: 2.28, landing: 0.29, cheeks: null, rails: null }),
    seating([-449.02, -446.62, -441.78, -439.38], -10.28, terrace),
    westRamp, outsideStair(-451.76, -24.68, 11.82, -18.95, sideLanding, 16),
    awning(["w", -451], -19.14, -17.15, { up: 3.22, out: 1.33, cloth: charcoal }),
  ],
}, claim("1301"));

export const pennsylvania = [universityHall, pennCorner, shopSigns("Pennsylvania shop signs", [
  { text: "CAFÉ AION", at: [-471.8, -11.76], up: 3.32, w: 3.1, h: 0.54, faces: "s", out: 0.2, ink: "#f4d476" },
  { text: "THE GINGER PIG", at: [-468.3, -15.4], up: 3.44, w: 4.6, h: 0.59, faces: "e" },
  { text: "RUSH BOWLS", at: [-468.34, -22], up: 3.58, w: 3.6, h: 0.6, faces: "e" },
  { text: "SNAG", at: [-474.8, -30.52], up: hallFloor + 3.18 - level(front, -30.52), w: 4.52, h: 0.86, faces: "e", out: 0.18, ground: "#972035" },
  { text: "HALF FAST SUBS", at: [-474.8, -38.38], up: hallFloor + 3.18 - level(front, -38.38), w: 4.52, h: 0.86, faces: "e", out: 0.18, ground: "#ae4932" },
  { text: "K & K PIERCING", at: [-451.4, -32.2], up: 3.08, w: 3, h: 0.49, faces: "w" },
])];
