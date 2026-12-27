import { beside, box, glassDoors, hallSite, railing, row, serviceDoor, vents, type Mass } from "../kit/index.ts";
import { deck, dresser, duct, grille, joints, pane, run, stack, stone, tiles } from "./parts/engineering.ts";
import { weathered } from "../engineeringDetail.ts";

// Engineering Center, north of the tower: the Mechanical, Electrical and Aerospace wings and the North Tower. Outlines:
// survey ways 205668778, 205668776, 205668771 and 205668779. Roofs: laser scan, 2020. The aerial of 2019 shows the south and
// east sides of the Electrical Wing. The Aerospace Wing and the North Tower were rebuilt in 2020 to 2023: their north and east fronts
// follow the drawing published by the university (August 2022), camera solved to 0.4 m. Hidden walls carry on, a GUESS.

const floor = -14;
const own = dresser(floor);
const dress: typeof own.dress = (...wall) => weathered(own.dress(...wall));
/** Windows of the wings rebuilt by 2023, with dark metal. */
const fresh = own.dress;
const roof = -2.57;
const upper = -3.9, storey = 3.7; // aerial: the heads of three rows of glass on the Electrical Wing
const rows = [upper, upper - storey, upper - 2 * storey];
const tall = { glass: 2, foot: 2.7, stone: [0.45, 2.85] as const };
const slope = 26.5;
const rebuilt = { glass: 1.85, foot: 2.35, stone: null };

const masses: Mass[] = [
  {
    name: "North Tower", outline: box(647.3, 680.9, 101.1, 110.4), roof: tiles([664.2, 3.65, 105.6, slope, 180]), bands: joints(floor, -2.6),
    faces: [
      { on: "n", bands: joints(floor, -0.15), rows: [
        ...fresh(["n", 101.1, 647.3, 680.9], [3.45], [670.9, 650.9], rebuilt), ...fresh(["n", 101.1, 647.3, 680.9], [-0.2], [679.2, 668.4, 666.88, 653.4], rebuilt),
        pane(floor, ["n", 101.1, 664.3, 667.6], 0.95, 3.6, 3), pane(floor, ["n", 101.1, 657, 662.6], 0.9, 3.6, 5), pane(floor, ["n", 101.1, 653, 655.2], 0.8, 3.6, 2), pane(floor, ["n", 101.1, 657, 662.6], -2.5, 0.05, 5),
      ] },
      { on: "s", bands: joints(floor, -2.6), rows: [pane(floor, ["s", 110.4, 650, 651.4], -2.2, -0.2), pane(floor, ["s", 110.4, 657.5, 658.9], -2.2, -0.2), pane(floor, ["s", 110.4, 665, 666.4], -2.2, -0.2), ...dress(["s", 110.4, 647.3, 671.5], [-5.5, -9.2], [651, 652.52, 657.8, 659.32, 664.6, 666.12])] },
      { on: "e", bands: joints(floor, -2.6), rows: [grille(floor, ["e", 680.9, 104.6, 105.6], -1.2, -0.3)] },
    ],
  },
  // Electrical.
  {
    name: "electrical shed", outline: box(671.5, 691.2, 122.5, 135.8), foot: -3, roof: tiles([681, 3.94, 129.6, slope, 0]), bands: joints(floor, 2.4),
    faces: [{ on: "s", bands: joints(floor, 2.4), rows: [pane(floor, ["s", 135.8, 672.7, 675.3], 3.6, 5.7), pane(floor, ["s", 135.8, 679.8, 682.6], 3.6, 5.7)] }, { on: "e", rows: [row(roof + 0.1 - floor, beside([691.2, 134.6]), serviceDoor({ w: 0.95, h: 2.1, doors: { finish: "limestone" } }))] }],
  },
  {
    name: "roof room", outline: box(690.8, 696.5, 122, 136.5), foot: -3, roof: deck(0.4),
    faces: [{ on: "e", rows: [pane(floor, ["e", 696.5, 122.6, 128.9], -1.6, -0.2, 5), pane(floor, ["e", 696.5, 129.5, 136], -1.6, -0.2, 5)] }],
  },
  {
    name: "Electrical Wing", outline: box(671.5, 738.84, 110.4, 147.6), roof: deck(roof, "metal", "concrete"),
    faces: [
      { on: "s", rows: [
        ...dress(["s", 147.6, 675, 720.6], [-3.55], [685.1, 686.62, ...run(691.4, 13)], { glass: 1.65, foot: 2.3, stone: null }),
        ...dress(["s", 147.6, 720.6, 738.84], rows, [724, 725.52, 735.1, 736.62], { ...tall, ends: [0.4, 0.5] }),
      ] },
      { on: "e", rows: [
        ...dress(["e", 738.84, 110.4, 131.9], rows.slice(0, 2), [122.3, 123.82], { ...tall, ends: [0.5, 0.2] }),
        ...dress(["e", 738.84, 110.4, 131.9], rows.slice(2), [122.3, 123.82], { ...tall, ends: [0.5, 0.2] }),
        stone(floor, ["e", 738.84, 138.6, 147.1], -14.2, -4.15), // aerial: one tall panel over three floors
      ] },
      { on: "n", rows: dress(["n", 110.4, 681, 738.84], rows, [685, 686.52, 694, 695.52, 702, 703.52, 712.5, 714.02, 723, 724.52, 733.4, 734.92], tall) },
      { on: "w", rows: dress(["w", 671.5, 110.4, 147], rows, [115, 116.52, 122, 123.52, 130, 131.52, 139, 140.52], tall) },
    ],
  },
  // Aerial: a narrow porch with a tile roof stands against the south wall. Scan: 7.2 to 8.5 below, falling south.
  { name: "south porch", outline: box(728.9, 731.8, 147, 150.4), roof: tiles([730.3, -7.45, 148.7, 26.5, 180]) },
  // Mechanical.
  { name: "mechanical shed", outline: box(603.8, 617.8, 100.98, 114.5), foot: -3, roof: tiles([610.8, 3.53, 107.7, slope, 180]), bands: joints(floor, -0.4) },
  {
    name: "Mechanical Wing", outline: box(598.4, 648, 101, 132.2), roof: deck(-2.56, "boards"),
    faces: [
      { on: "w", rows: dress(["w", 598.4, 101, 132.2], [-3.77, -7.54], [105.4, 106.92, 114, 115.52, 117.04, 124.8, 126.32]) },
      { on: "s", rows: dress(["s", 132.2, 598.4, 647.3], [-3.77, -7.54], [603, 604.52, 611.4, 612.92, 614.44, 622, 623.52, 631.6, 633.12, 640, 641.52]) },
      { on: "n", rows: dress(["n", 101, 598.4, 622.7], [-3.77, -7.54], [603, 604.52, 612, 613.52, 615.04]) },
      { on: "e", rows: dress(["e", 648, 110.6, 128], [-3.77, -7.54], [114, 115.52, 121.4, 122.92]) },
    ],
  },
  // Aerospace.
  {
    name: "west aerospace shed", outline: box(628, 642, 76.31, 89.3), foot: -6.7, roof: tiles([635, 2.7, 88, slope, 0]), bands: joints(floor, -3.4),
    faces: [{ on: "n", rows: [pane(floor, ["n", 76.31, 638.2, 641.4], -5.75, -3.9, 2), pane(floor, ["n", 76.31, 629.9, 633.6], -5.75, -3.9, 2)] }],
  },
  { name: "east aerospace shed", outline: box(689.7, 696.1, 88.3, 95.5), foot: -6.7, roof: tiles([692.9, -0.6, 88.6, 17, 180]) },
  {
    name: "Aerospace Wing", outline: box(622.7, 696.1, 76.33, 101.6), roof: deck(-6.25),
    faces: [
      { on: "n", rows: [
        ...fresh(["n", 76.33, 676.6, 694.05], [-7.3], [691.1, 689.58, 685.5, 683.98, 679.8, 678.28], { glass: 1.8, foot: 2.35, stone: [0.4, 2.3], ends: [0.2, 0.2] }),
        ...fresh(["n", 76.33, 622.7, 643.9], [-7.3], [642.4, 640.88, 636.2, 634.68, 629.6, 628.08], { glass: 1.8, foot: 2.35, stone: [0.4, 2.3], ends: [0.3, 0.1] }),
        ...([[695.32, 695.68, -12.9, 1], [694.25, 694.95, -12.9, 1], [675.17, 675.53, -12, 1], [673.7, 674.9, -12, 1]] as const).map(([p, q, y, n]) => pane(floor, ["n", 76.33, p, q], y, -6.9, n)),
        ...([[670.5, 673.3, 2], [669.33, 670.18, 1], [666.81, 667.46, 1], [665.7, 666.42, 1], [663.87, 665.36, 2], [662.61, 663.53, 1], [661.54, 662.26, 1], [657.93, 659.84, 2], [655.62, 657.46, 2], [649.31, 653.54, 4], [645.11, 646.29, 1]] as const).map(([p, q, n]) => pane(floor, ["n", 76.33, p, q], -9.68, -6.9, n)),
        ...([[667.84, 668.84], [660.22, 661.1], [653.97, 655.21], [647.25, 648.38]] as const).map(([p, q]) => stone(floor, ["n", 76.33, p, q], -9.62, -6.9)),
        ...[691.15, 689.74, 685.6, 684.17, 679.9, 678.48].map((x) => pane(floor, ["n", 76.33, x - 0.42, x + 0.42], -11.85, -10.98)),
        ...[669.73, 666.1, 662.1, 655.9, 651.3].map((x) => pane(floor, ["n", 76.33, x - 0.43, x + 0.43], -11.93, -10.2)),
        row(-12.56 - floor, beside([647.35, 76.33]), serviceDoor({ w: 1.15, h: 2.4, doors: { style: "glazed", finish: "metal" } })),
      ] },
      { on: "w", rows: dress(["w", 622.7, 76.33, 100.8], [-7.4, -11.1], [82, 83.52, 92, 93.52], tall) },
      { on: "e", rows: [
        stone(floor, ["e", 696.1, 76.9, 81.4], -14.4, -7.1), stone(floor, ["e", 696.1, 87.4, 96.6], -14.4, -7.1),
        row(-13.95 - floor, beside([696.1, 84.35]), glassDoors({ w: 5.4, h: 6.65, deep: 0.2, surround: null, doors: { leaves: 2, leaf: 2.3, upper: [5, 2], finish: "metal" } })),
      ] },
    ],
  },
];

export const engineeringNorth = hallSite(
  {
    name: "Engineering Center North Wings", floor, walls: "boards", masses,
    parts: [
      own.hoods,
      duct(720.5, 726.5, 122.3, 125.8, roof, 0.9), duct(706.4, 709.2, 131, 133.8, roof, -1.2), duct(700, 704, 139.5, 141.5, roof, -0.6), duct(699.2, 702.6, 143.6, 145.4, roof, -0.2),
      stack(710.5, 139.5, roof, 1, 0.45, "steel"), stack(729.5, 119, roof, 0.4, 0.3), stack(632.1, 91.5, -6.25, 6.6, 0.36, "steel"), stack(629.4, 91.5, -6.25, 6.6, 0.36, "steel"), stack(626.7, 91.5, -6.25, 6.6, 0.36, "steel"), stack(666, 96, -6.25, -3, 0.35), stack(672, 94, -6.25, -3.4, 0.3), stack(677, 92, -6.25, -3, 0.5),
      // The long run across the roof steps down to the south, and its east half is lower.
      duct(600, 628.7, 116.9, 118.05, roof, 0.7), duct(601, 628.7, 118.05, 120, roof, 0.28), duct(601, 628.7, 120, 120.9, roof, -0.45), duct(628.7, 640.2, 117, 119.9, roof, -0.35), duct(634.6, 636.6, 119.9, 122, roof, -0.42),
      duct(600, 601, 104, 116.9, roof, 0.05), duct(621.9, 623.9, 114.8, 116, roof, -1.2), duct(633.4, 636.6, 111.5, 114.5, -2.56, 0.2), duct(633.4, 636.6, 123.4, 126.4, -2.56, 0.2),
      duct(667.5, 670.5, 84, 87, -6.25, -4), duct(650, 653, 90, 93, -6.25, -4.4),
      railing({ path: [[691, 0.5, 122.2], [696.3, 0.5, 122.2], [696.3, 0.5, 136.3], [691.2, 0.5, 136.3]], stops: false, gap: 1.2 }),
      vents({ at: [[730, 134], [717, 142], [712, 117], [700, 115], [686, 140], [623, 105], [625, 126], [645, 84]], y: roof, high: 0.6, radius: 0.12 }),
    ],
  },
  { footprints: [205668778, 205668776, 205668771, 205668779] },
);
