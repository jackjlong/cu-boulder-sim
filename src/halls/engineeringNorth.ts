import { beside, box, hallSite, railing, row, serviceDoor, vents, type Mass } from "../kit/index.ts";
import { deck, dresser, duct, grille, joints, pane, run, stack, stone, tiles } from "./parts/engineering.ts";

// Engineering Center, north of the tower: the Mechanical, Electrical and Aerospace wings and the North Tower. Outlines:
// survey ways 205668778, 205668776, 205668771 and 205668779. Roofs: laser scan, 2020. The aerial of 2019 shows the south and
// east sides of the Electrical Wing. No photograph shows the street fronts: they carry the same windows on, a GUESS.

const floor = -14;
const own = dresser(floor);
const { dress } = own;
const roof = -2.57;
const upper = -3.9, storey = 3.7; // aerial: the heads of three rows of glass on the Electrical Wing
const rows = [upper, upper - storey, upper - 2 * storey];
const tall = { glass: 2, foot: 2.7, stone: [0.45, 2.85] as const };
const slope = 26.5;

const masses: Mass[] = [
  {
    name: "North Tower", outline: box(647.3, 680.9, 101.1, 110.4), roof: tiles([664.2, 3.65, 105.6, slope, 180]), bands: joints(floor, -2.6),
    faces: [
      { on: "n", bands: joints(floor, 2.6, -0.4, -3.5), rows: [grille(floor, ["n", 101.1, 652, 655], 1.8, 4.2), grille(floor, ["n", 101.1, 672, 675], 1.8, 4.2)] },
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
  { name: "west aerospace shed", outline: box(628, 642, 76.31, 89.3), foot: -6.7, roof: tiles([635, 2.7, 88, slope, 0]), bands: joints(floor, -3.4) },
  { name: "east aerospace shed", outline: box(689.7, 696.1, 88.3, 95.5), foot: -6.7, roof: tiles([692.9, -0.6, 88.6, 17, 180]) },
  {
    name: "Aerospace Wing", outline: box(622.7, 696.1, 76.33, 101.6), roof: deck(-6.25),
    faces: [
      { on: "n", rows: [...dress(["n", 76.33, 622.7, 657.8], [-7.4, -11.1], [627, 628.52, 630.04, 640, 641.52, 652, 653.52, 655.04], tall), ...dress(["n", 76.33, 660.6, 696.1], [-7.4, -11.1], [666, 667.52, 678, 679.52, 681.04, 690.4, 691.92], tall), pane(floor, ["n", 76.33, 658.2, 660.2], -10, -7, 1), row(-13.6 - floor, beside([659.2, 76.33]), serviceDoor({ w: 1.9, h: 2.4, doors: { leaves: 2, style: "glazed", finish: "metal" } }))] },
      { on: "w", rows: dress(["w", 622.7, 76.33, 100.8], [-7.4, -11.1], [82, 83.52, 92, 93.52], tall) },
      { on: "e", rows: dress(["e", 696.1, 76.33, 101.6], [-7.4, -11.1], [81, 82.52, 93.6, 95.12], tall) },
    ],
  },
];

export const engineeringNorth = hallSite(
  {
    name: "Engineering Center North Wings", floor, walls: "boards", masses,
    parts: [
      own.hoods,
      duct(720.5, 726.5, 122.3, 125.8, roof, 0.9), duct(706.4, 709.2, 131, 133.8, roof, -1.2), duct(700, 704, 139.5, 141.5, roof, -0.6), duct(699.2, 702.6, 143.6, 145.4, roof, -0.2),
      stack(710.5, 139.5, roof, 1, 0.45, "steel"), stack(729.5, 119, roof, 0.4, 0.3), stack(666, 96, -6.25, -3, 0.35), stack(672, 94, -6.25, -3.4, 0.3), stack(677, 92, -6.25, -3, 0.5),
      duct(603, 640, 117, 118.6, -2.5, -1.4), duct(603, 640, 119.3, 120.6, -2.5, -1.6), duct(633.4, 636.6, 111.5, 114.5, -2.56, 0.2), duct(633.4, 636.6, 123.4, 126.4, -2.56, 0.2),
      duct(667.5, 670.5, 84, 87, -6.25, -4), duct(650, 653, 90, 93, -6.25, -4.4),
      railing({ path: [[691, 0.5, 122.2], [696.3, 0.5, 122.2], [696.3, 0.5, 136.3], [691.2, 0.5, 136.3]], stops: false, gap: 1.2 }),
      vents({ at: [[730, 134], [717, 142], [712, 117], [700, 115], [686, 140], [623, 105], [625, 126], [645, 84]], y: roof, high: 0.6, radius: 0.12 }),
    ],
  },
  { footprints: ["Mechanical Wing", "Electrical Wing", "Aerospace Wing", "North Tower"] },
);
