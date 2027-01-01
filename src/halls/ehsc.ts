import { beside, box, flat, glassDoors, hallSite, plant, punched, row, type Mass, type Opening } from "../kit/index.ts";
import { duct, joints, pane, stack, tiles } from "./parts/engineering.ts";

// Environmental Health and Safety Center: a two storey concrete block with tall narrow windows, a lower wing, and a tile
// tower at the back. Outline: survey way/46938873. Roofs: laser scan, 2020. West and south sides: the aerial of the energy
// plant and photograph edep3. The north and east sides are hidden: GUESS.

const floor = -19.2;
const up = (y: number) => y - floor;
const slit: Opening = punched({ w: 0.98, h: 2.2, deep: 0.2, surround: null, sill: null, fill: { kind: "sash", glass: "glassOffice", frame: 0.05 } });
const west = [274.2, 277.3, 280.7, 282, 285.4, 288.7, 290.1, 293.4, 296.6], south = [921.7, 926.6, 928, 931.3, 934.3, 936, 939.9];

const masses: Mass[] = [
  {
    name: "main block", outline: box(920.45, 941.6, 271.3, 297.45), roof: flat({ y: -11.4, parapet: 0.2, cover: "gravel", wall: 0.3, coping: "metal", copingHigh: 0.08, copingOut: 0.03 }), bands: joints(floor, -12.75, -15.9),
    faces: [
      { on: "w", rows: [row(up(-15.1), beside(...west.map((z) => [920.45, z] as const)), slit), row(up(-18.6), beside(...west.slice(0, 7).map((z) => [920.45, z] as const)), slit), row(up(-19.15), beside([920.45, 294.9]), glassDoors({ w: 1.9, h: 2.4, deep: 0.5, surround: null, doors: { leaf: 2.1, finish: "metal" } }))] },
      { on: "s", rows: [row(up(-15.1), beside(...south.map((x) => [x, 297.45] as const)), slit)] },
      { on: "n", rows: [row(up(-15.1), beside([921.9, 271.3], [939.4, 271.3]), slit)] },
    ],
  },
  { name: "east wing", outline: [[941.4, 277.6], [946.85, 277.6], [946.85, 274.3], [951.85, 274.3], [951.85, 272.1], [968.65, 272.1], [968.65, 297.4], [941.4, 297.4]], roof: flat({ y: -15.95, parapet: 0.5, cover: "gravel", wall: 0.3, coping: "metal", copingHigh: 0.08, copingOut: 0.03 }), faces: [{ on: 4, rows: [pane(floor, ["n", 272.1, 955, 958], -19.6, -17.2, 2), pane(floor, ["n", 272.1, 961, 964], -19.6, -17.2, 2)] }] },
  { name: "tower, north roof", outline: box(923.4, 931, 262.4, 270.6), roof: tiles([927.2, -6.34, 265.71, 27.4, 0]) },
  { name: "tower, south roof", outline: box(930.7, 938, 263.5, 272.8), roof: tiles([933.84, -4.51, 266.87, 26.6, 180]), faces: [{ on: "e", rows: [pane(floor, ["e", 938, 266.4, 268], -11, -8.6, 1)] }] },
];

export const ehsc = hallSite(
  {
    name: "Environmental Health and Safety Center", floor, walls: "boards", masses,
    parts: [
      stack(934.6, 266.2, -4.6, -1.2, 0.2, "metal"), duct(944, 945.2, 278, 279, -15.95, -14.7), duct(943.5, 945, 288, 289, -15.95, -14.8), duct(943.6, 944.7, 291.4, 293, -15.95, -13.2),
      plant({ at: [950.3, 286.3], y: -15.95, size: [2.2, 1, 1] }), duct(927.5, 928.7, 276, 277, -11.4, -10.9),
    ],
  },
  { footprints: [46938873], asDrawn: true },
);
