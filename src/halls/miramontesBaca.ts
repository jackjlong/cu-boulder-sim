import { beside, box, flat, glassDoors, hallSite, plant, ribbon, row, type Mass, type Opening } from "../kit/index.ts";
import { duct, tiles } from "./parts/engineering.ts";

// Miramontes Baca Education Building: a wide flat centre with a five storey tower and low wings of rough sandstone round it,
// each under its own single slope of tile. Outline: survey way/46938905. Roofs: laser scan, 2020. The dark paired windows
// follow a photograph of the tower wall, 2020. Where they sit on each front is a GUESS.

const floor = -4.6;
const up = (y: number) => y - floor;
const pair = (w = 2.3, h = 1.65): Opening => ribbon({ w, h, cols: 2, deep: 0.2, stone: 0.09, sill: { high: 0.1, out: 0.05, horn: 0.1, finish: "sandstone" }, fill: { kind: "sash", frame: 0.07, glass: "glassOffice" } });
const doors = glassDoors({ w: 3.6, h: 2.7, deep: 0.6, surround: null, doors: { leaves: 4, leaf: 2.2, finish: "metal" } });
type Way = "n" | "e" | "s" | "w";
const line = (way: Way, at: number, y: number, xs: readonly number[], put = pair()) => row(up(y), beside(...xs.map((x) => (way === "n" || way === "s" ? ([x, at] as const) : ([at, x] as const)))), put);
const flatRoof = (y: number) => flat({ y, parapet: 0.2, cover: "gravel", wall: 0.3, coping: "metal", copingHigh: 0.1, copingOut: 0.04 });

const masses: Mass[] = [
  {
    name: "tower", outline: box(579, 609.4, 746.2, 759.6), roof: tiles([594.23, 10.86, 753.46, 22.6, 180]),
    faces: [
      { on: "s", rows: [2.75, 6.1].map((y) => line("s", 759.6, y, [582, 586.2, 590.4, 594.6, 598.8, 603, 607.2])).concat(line("s", 759.6, -4.6, [604.72], doors)) },
      { on: "n", rows: [2.75, 6.1, 9.45].map((y) => line("n", 746.2, y, [582, 586.2, 590.4, 594.6, 598.8, 603, 607.2])).concat(line("n", 746.2, -3.6, [581.8, 586, 600.4])) },
      { on: "w", rows: [-3.6, -0.6, 2.75, 6.1].map((y) => line("w", 579, y, [749.6, 753.6])) },
      { on: "e", rows: [6.1].map((y) => line("e", 609.4, y, [749.6, 753.6])) },
    ],
  },
  {
    name: "centre", outline: box(609, 670.2, 716.8, 752.6), roof: flatRoof(1.65),
    faces: [
      { on: "n", rows: [-5.3, -1.6].map((y) => line("n", 716.8, y, [613, 618, 623, 628, 633, 638, 643, 648, 653, 658, 663])) },
      { on: "w", rows: [-4.2, -1.2].map((y) => line("w", 609, y, [720, 724])) },
      { on: "e", rows: [-6, -1.6].map((y) => line("e", 670.2, y, [720.5, 725.5, 730.5, 735.5])) },
    ],
  },
  {
    name: "south hall", outline: box(609.2, 673.6, 752, 762.75), roof: tiles([636, 3.52, 759.94, 22.4, 180], [639.39, 3.5, 754.28, 22.4, 0]),
    faces: [{ on: "s", rows: [line("s", 762.75, -1.1, [613, 617.6, 622.2, 626.8, 631.4, 636, 640.6, 645.2, 649.8, 654.4, 659, 663.6, 668.2]), line("s", 762.75, -5, [613, 617.6, 631.4, 636, 640.6, 645.2, 649.8, 654.4, 659, 663.6]), line("s", 762.75, -6, [626.28], { ...doors, h: 2.9 })] }],
  },
  { name: "south hall, east end", outline: box(672, 681, 757.3, 763.6), roof: tiles([636, 3.52, 759.94, 22.4, 180]) },
  {
    name: "north-east wing", outline: box(669.9, 697.15, 739.3, 749.3), roof: tiles([682.16, -0.18, 743.3, 22.6, 0]),
    faces: [{ on: "n", rows: [line("n", 739.3, -4.2, [673.5, 678.5, 683.5, 688.5, 693.5]), line("n", 739.3, -7.4, [673.5, 678.5, 683.5, 688.5, 693.5])] }, { on: "e", rows: [line("e", 697.15, -6.6, [744.5])] }],
  },
  {
    name: "south-east wing", outline: box(672, 697.1, 756.7, 767), roof: tiles([683.99, -0.12, 761.96, 22.6, 180]),
    faces: [{ on: "s", rows: [line("s", 767, -4.4, [675.5, 680.5, 685.5, 690.5, 694.6])] }, { on: "e", rows: [line("e", 697.1, -6.4, [762])] }],
  },
  { name: "east entry", outline: box(687.4, 697.05, 749, 757), roof: tiles([691.65, -2.89, 752.66, 22.5, 90]), faces: [{ on: "e", rows: [line("e", 697.05, -8, [755], glassDoors({ w: 2, h: 2.6, deep: 0.4, surround: null, doors: { leaf: 2.15, finish: "metal" } }))] }] },
  { name: "east roof", outline: box(670, 687.8, 749, 757.4), roof: flatRoof(1.75) },
  { name: "south-west room", outline: box(581.7, 601.75, 759.3, 770), roof: tiles([589.38, 0.42, 763.77, 22.7, 180]), faces: [{ on: "s", rows: [line("s", 770, -4.3, [585, 590, 595], pair(2.3, 1.4))] }, { on: "w", rows: [line("w", 581.7, -3.6, [764.5])] }] },
  { name: "west room", outline: box(602.8, 609.3, 726.8, 746.6), roof: tiles([606.18, 0.36, 737.65, 22, 270]), faces: [{ on: "w", rows: [line("w", 602.8, -4, [731, 737], pair(2.3, 1.7))] }] },
  { name: "north-west room", outline: box(590.6, 598.75, 737.6, 746.6), roof: tiles([594.32, 0.1, 741.85, 22.8, 0]), faces: [{ on: "n", rows: [line("n", 737.6, -4, [594.7])] }] },
];

export const miramontesBaca = hallSite(
  {
    name: "Miramontes Baca Education Building", floor, walls: "sandstone", masses,
    parts: [plant({ at: [636, 728], y: 1.65, size: [3, 1.1, 2] }), plant({ at: [652, 738], y: 1.65, size: [2.4, 1, 2] }), duct(622, 623.2, 722.6, 723.8, 1.65, 2.5)],
  },
  { footprints: [46938905] },
);
