import {
  beside, box, facing, flat, block, hallSite, louvred, open, row, serviceDoor, vents,
  type Mass, type Part, type Pt,
} from "../kit/index.ts";
import { deck, dresser, duct, grille, joints, pane, run, skylight, spot, stack, stone, tiles } from "./parts/engineering.ts";

// Engineering Center, south of the tower: the South Tower shed, the Chemical, Civil and Administration wings, and the
// workshops at the service yard. Outlines: survey ways 205668772, 205668773, 205668781, 205668783 and relation 2762971.
// Roofs: laser scan, 2020. South and east fronts: photograph `lawn` (0.2 m) and the aerial of 2019 (0.5 m). Walls toward the
// inner courts are a GUESS that carries the same windows on.

const floor = -13.7;
const up = (y: number) => y - floor;
const roof = -6.24;
/** Roofs with a pale skin, as in the aerial. */
const pale = (y: number) => deck(y, "metal", "concrete");
const own = dresser(floor);
const { dress } = own;
const hooded = { glass: 1.95, foot: 2.65, stone: [0.55, 2.72] as const };
const slope = 26.5;

const chem: Pt[] = [[637.6, 217.6], [699.3, 217.6], [699.3, 254.37], [653.32, 254.37], [637.6, 236.7]];
const plainDoors = (w: number, h: number) => serviceDoor({ w, h, doors: { leaves: 2, finish: "metal" } });
const shutter = (w: number, h: number) => louvred({ w, h, deep: 0.2, fill: { kind: "louvre", finish: "steel", pitch: 0.12 } });

const masses: Mass[] = [
  // South Tower and the Chemical Wing.
  {
    name: "South Tower", outline: box(637.6, 674.8, 208.1, 217.8), roof: tiles([656.5, 3.21, 213.2, slope, 180]), bands: joints(floor, -0.4),
    faces: [
      { on: "s", rows: dress(["s", 217.8, 638, 674.8], [-3.75], [642.5, 644.02, 649.2, 650.72, 656.2, 657.72, 665.5], { glass: 1.6, foot: 2.2, stone: null }), bands: joints(floor, -0.4) },
      { on: "n", rows: dress(["n", 208.1, 638.1, 665.2], [-2.45, -5.55, -8.65], [642.5, 644.02, 650.5, 652.02, 658.5, 660.02]) },
    ],
  },
  {
    name: "west chemistry shed", outline: box(662.4, 675, 241.5, 254.37), foot: -6.7, roof: tiles([668.7, 3, 254.4, slope, 0]), bands: joints(floor, -0.4, -3.4),
    faces: [{ on: "s", bands: joints(floor, -0.4, -3.4), rows: [grille(floor, ["s", 254.37, 663.4, 666.1], -5.95, -4.15), grille(floor, ["s", 254.37, 671.3, 673.8], -5.95, -4.15)] }, { on: "e", bands: joints(floor, -0.4, -3.4), rows: [grille(floor, ["e", 675, 250.6, 253.4], -5.9, -1.2)] }],
  },
  {
    name: "east chemistry shed", outline: box(680.7, 687.1, 247.8, 254.37), foot: -6.7, roof: tiles([683.9, 3, 254.4, slope, 0]), bands: joints(floor, -0.4, -3.4),
    faces: [{ on: "e", bands: joints(floor, -0.4, -3.4), rows: [grille(floor, ["e", 687.1, 250.4, 252.7], -5.9, -0.95)] }],
  },
  { name: "north chemistry shed", outline: box(680.5, 687.3, 216, 224.5), foot: -6.7, roof: tiles([683.9, 3, 217.6, slope, 180]), bands: joints(floor, -0.4) },
  {
    name: "Chemical Wing", outline: chem, roof: pale(roof),
    faces: [
      { on: 0, none: true }, { on: 4, none: true },
      { on: 1, rows: [
        ...dress(["e", 699.3, 217.6, 254.37], [-7.23], [248.5, 246.98, 242.55, 241.03, 230.5, 228.98, 223.9, 222.38], { ...hooded, ends: [0.6, 0.45] }),
        row(up(-13.7), beside(spot("e", 699.3, 251.9)), plainDoors(2.8, 2.25)),
      ] },
      { on: 2, rows: [
        ...dress(["s", 254.37, 653.32, 699.3], [-7.23], [654.9, 656.42, ...run(663.7, 10), ...run(681.5, 4), 689.05, 690.57, 696.1, 697.62], { ...hooded, ends: 0.4 }),
        row(up(-12.95), beside([690.8, 254.37]), serviceDoor({ w: 0.95, h: 2.1 })),
        row(up(-13.42), beside([667.52, 254.37]), plainDoors(1.8, 2.15)),
      ] },
    ],
  },
  // Scan: a small shed beside the passage to Rustandy, high at the wing.
  { name: "passage shed", outline: box(648, 652, 253.4, 259.4), roof: tiles([650, -3.95, 254.75, 24.5, 180]) },
  // The workshops and the yard.
  { name: "workshop shed", outline: box(681.2, 693.2, 208.2, 218), foot: -6.7, roof: tiles([687.7, -1.63, 212.8, 26.9, 0]) },
  { name: "yard stair", outline: box(711.2, 714.7, 216.8, 223.8), roof: tiles([712.9, -4.83, 220.6, 26.4, 180]), faces: [{ on: "e", rows: [row(up(-13.7), beside([714.7, 218.5]), shutter(3, 3.4))] }] },
  { name: "workshops", outline: box(674.5, 714.4, 208.1, 217.8), roof: deck(roof), faces: [{ on: "e", none: true }, { on: "s", rows: dress(["s", 217.8, 699.8, 711], [-7.23], [702.6, 704.12, 709.2], { ...hooded, foot: 2.5 }) }] },
  {
    name: "yard shed", outline: box(701, 708.2, 235.2, 242.3), roof: tiles([705, -5.81, 239.2, 26.4, 0]),
    faces: [
      { on: "e", rows: [grille(floor, ["e", 708.2, 237.6, 240.2], -10, -7.4), row(up(-14.7), beside([708.2, 238.85]), shutter(3.1, 2.95)), row(up(-14.65), beside([708.2, 236.3]), serviceDoor({ w: 0.95, h: 2.2 }))] },
      { on: "s", rows: [stone(floor, ["s", 242.3, 701.3, 707.9], -15.4, -10.9)] },
    ],
  },
  {
    name: "stores", outline: box(698.5, 708.2, 217, 242), roof: deck(-9.87),
    faces: [{ on: "e", rows: [stone(floor, ["e", 708.2, 218.3, 226.3], -15.6, -10.6), stone(floor, ["e", 708.2, 227.7, 234.9], -15.6, -10.6), row(up(-14.5), beside([708.2, 227.05]), serviceDoor({ w: 0.95, h: 2.15 }))] }, { on: "s", rows: [stone(floor, ["s", 242, 699.8, 700.8], -15.4, -10.6)] }],
  },
  // Civil and Environmental.
  { name: "west civil shed", outline: box(665.3, 690.3, 189.6, 202.3), foot: -6.7, roof: tiles([678.4, -0.04, 196, slope, 180]), bands: joints(floor, -3.4), faces: [{ on: "e", rows: [grille(floor, ["e", 690.3, 194.6, 195.6], -5.7, -4.6)], bands: joints(floor, -3.4) }] },
  {
    name: "east civil shed", outline: box(719.8, 732.5, 189.2, 202.5), foot: -6.7, roof: tiles([725.7, -0.03, 196, slope, 0]), bands: joints(floor, -0.4),
    faces: [{ on: "s", rows: [grille(floor, ["s", 202.5, 720.7, 724.1], -6.05, -3.9), grille(floor, ["s", 202.5, 727.8, 731.2], -6.05, -3.9)] }],
  },
  { name: "small civil shed", outline: box(720.8, 724, 208, 214.8), foot: -6.7, roof: tiles([722.4, -3.99, 211.2, slope, 180]) },
  { name: "civil upper room", outline: box(671.5, 684.8, 171.3, 189), roof: deck(-2.47), faces: [{ on: "e", rows: [stone(floor, ["e", 684.8, 171.8, 188.6], -5.6, -3.4)] }, { on: "n", rows: dress(["n", 171.3, 671.5, 684.8], [-3.6], [674.6, 676.12, 681], { foot: 2.5 }) }] },
  {
    name: "Civil and Environmental Wing", outline: [[665.3, 165.6], [668.6, 165.6], [668.6, 171.3], [732.5, 171.3], [732.5, 218.7], [720.2, 218.7], [720.2, 208.3], [665.3, 208.3]], roof: pale(roof),
    faces: [
      { on: 3, rows: [
        ...dress(["e", 732.5, 201, 218.7], [-7.85], [...run(201.65, 4), 212.05, 213.6], { ...hooded, foot: 2.85, stone: [0.5, 2.95], ends: [0.02, 0.35] }),
        stone(floor, ["e", 732.5, 184, 185], -10.8, -7.35), stone(floor, ["e", 732.5, 187.6, 200.9], -10.8, -7.35), pane(floor, ["e", 732.5, 185.2, 187.4], -10.6, -7.4, 1),
        stone(floor, ["e", 732.5, 187.2, 202.4], -15.6, -11.2), stone(floor, ["e", 732.5, 202.6, 218.3], -15.6, -11.2),
      ] },
      { on: 4, rows: dress(["s", 218.7, 720.2, 732.5], [-7.85], [724, 725.52], { ...hooded, stone: [0.5, 1.7] }) },
      { on: 7, rows: dress(["w", 665.3, 165.6, 208.3], [-7.1, -10.2], [176, 177.52, 184, 185.52, 192, 193.52, 200, 201.52]) },
      { on: 2, rows: dress(["n", 171.3, 720.6, 732.5], [-7.1, -10.2], [724.5, 726.02]) },
    ],
  },
  {
    name: "civil apron", outline: box(720.2, 732.6, 217.5, 226.4), roof: deck(-9.7),
    faces: [{ on: "e", rows: [stone(floor, ["e", 732.6, 219.1, 226], -15.8, -10.75)] }, { on: "s", rows: [stone(floor, ["s", 226.4, 720.6, 732.2], -15.8, -10.75)] }, { on: "w", rows: [stone(floor, ["w", 720.2, 224, 226], -15.6, -10.75)] }],
  },
  // Administration stands around a small open court. Scan: its bottom is 14.2 below, near the ground outside.
  { name: "court shed", outline: box(707.2, 720, 165, 171.4), foot: -6.7, roof: tiles([713.3, -1.72, 168.3, 26.7, 0]), faces: [{ on: "s", rows: [pane(floor, ["s", 171.4, 708.6, 711.4], -4.9, -2.4, 2)] }] },
  { name: "Administration, corner room", outline: box(671.5, 675.2, 147, 152.8), roof: deck(-3.1) },
  {
    name: "Administration, west side", outline: box(674.9, 697, 147, 165.6), roof: pale(-6.28),
    faces: [{ on: "e", rows: dress(["e", 697, 153.5, 165], [-7.1, -10.6], run(155.2, 5, 2.05), { stone: null }) }, { on: "s", rows: dress(["s", 165.6, 675, 683.5], [-7.1, -10.2], [677.5, 679.02]) }],
  },
  { name: "Administration, south side", outline: box(683.5, 707.4, 165, 171.6), roof: pale(-6.28), faces: [{ on: "n", rows: dress(["n", 165, 697, 706.5], [-7.1, -10.6], run(698.4, 4, 2.05), { stone: null }) }] },
  { name: "Administration, north side", outline: box(696.5, 707.4, 147, 153.5), roof: pale(-6.28), faces: [{ on: "s", rows: dress(["s", 153.5, 697, 706.5], [-7.1, -10.6], run(698.4, 4, 2.05), { stone: null }) }] },
  {
    name: "Administration, east side", outline: box(706.5, 720.5, 147, 171.6), roof: pale(-6.28),
    faces: [
      { on: "e", rows: dress(["e", 720.5, 147.7, 171.2], [-7.1, -10.2], [151, 152.52, 158.3, 159.82, 166, 167.52]) },
      { on: "w", rows: dress(["w", 706.5, 153.5, 165], [-7.1, -10.6], run(155.2, 5, 2.05), { stone: null }) },
    ],
  },
  { name: "plant room", outline: box(694.2, 702.8, 196.2, 201.8), foot: -6.7, roof: flat({ y: -3.2 }), walls: "steel" },
  { name: "roof vent", outline: box(674.5, 680, 176, 180), foot: -2.9, roof: open(-0.95), walls: "metal", far: false },
];

// Four exhaust units with bent stacks, fed by one long duct.
const exhaust: Part[] = [661.5, 667, 672.5, 678].flatMap((x) => [
  duct(x + 1.9, x + 4.4, 229.4, 231.8, roof, roof + 2.6), duct(x - 0.4, x + 0.9, 234.6, 236.8, roof, roof + 1.5),
  duct(x, x + 0.7, 231.8, 234.6, roof + 0.9, roof + 1.6), stack(x + 0.3, 234.9, roof + 1.4, -0.4, 0.42),
]);

/** The round garden wall at the south end of the Civil Wing, from the survey outline. */
const garden: Part = ({ sink, ground, low }) => {
  const ring: Pt[] = [[732.65, 226.41], [731.3, 228.12], [729.56, 229.38], [727.51, 230.03], [725.36, 230.04], [723.31, 229.41], [721.55, 228.19], [720.21, 226.49]];
  for (let i = 1; i < ring.length; i++) {
    const [[x0, z0], [x1, z1]] = [ring[i - 1], ring[i]], long = Math.hypot(x1 - x0, z1 - z0);
    const mid: Pt = [(x0 + x1) / 2, (z0 + z1) / 2], bearing = (Math.atan2(mid[0] - 726.4, -(mid[1] - 225.5)) * 180) / Math.PI;
    const y = ground(...mid), f = facing(mid[0], 0, mid[1], bearing);
    block(sink, "boards", f, [-long / 2 - 0.03, long / 2 + 0.03], [y - 0.6, y + 0.55], [-0.25, 0], { back: true, bottom: false });
    low([ring[i - 1], ring[i], [mid[0] + (x1 - mid[0]) * 0.9, mid[1] + (z1 - mid[1]) * 0.9 - 0.3], [mid[0] + (x0 - mid[0]) * 0.9, mid[1] + (z0 - mid[1]) * 0.9 - 0.3]]);
  }
};

export const engineeringSouth = hallSite(
  {
    name: "Engineering Center South Wings", floor, walls: "boards", masses,
    parts: [
      own.hoods, ...exhaust, garden,
      duct(646, 694, 225.8, 227.4, -5, -3.7), duct(687.3, 688.8, 227.4, 248, -5.3, -4.1), duct(646, 648, 219, 226, roof, -3.7),
      duct(697, 698.5, 201.8, 206, roof, -4.6), stack(700.4, 216, roof, -3, 0.55),
      skylight(694.2, 700.4, 208.9, 215.9, -6, -4.2, 7), skylight(702, 710, 208.9, 215.9, -6, -4.2, 9),
      skylight(701, 707.4, 219.4, 225, -9.7, -8.6, 7), skylight(701, 707.4, 228, 233.6, -9.7, -8.6, 7),
      skylight(723.7, 729.3, 208.6, 215.4, -5.95, -5.75, 7, true), skylight(721.9, 731.3, 220.4, 224.6, -9.5, -8.8, 9, true),
      vents({ at: [[655, 246], [646, 232], [693, 240], [712, 186], [704, 190], [717, 180]], y: roof, high: 0.6, radius: 0.12 }),
    ],
  },
  { footprints: ["Chemical Wing", "Civil & Environmental Wing", "South Tower", "Stores & Labs", "Administration Wing"] },
);
