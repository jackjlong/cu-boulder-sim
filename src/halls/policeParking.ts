import { beside, box, flat, hallSite, plant, punched, row, serviceDoor, type Mass, type Opening } from "../kit/index.ts";
import { grille, pane, stone, tiles } from "./parts/engineering.ts";

// Police and Parking Services: steep tile sheds back to back along Regent Drive, one of them a storey higher, over a low flat
// block. Outline: survey way/46938870. Roofs: laser scan, 2020. South and east sides: the aerial of the Events Center
// published in 2018. The street side and the north end are hidden: GUESS.

const floor = -15;
const up = (y: number) => y - floor;
const window: Opening = punched({ w: 1.4, h: 1.35, deep: 0.14, surround: null, sill: { high: 0.08 }, fill: { kind: "sash", lights: [2, 1], glass: "glassOffice" } });
const low: Opening = { ...window, w: 1.3, h: 1.5 };
const east = (...zs: number[]) => row(up(-10.25), beside(...zs.map((z) => [841, z] as const)), window);

const masses: Mass[] = [
  { name: "south pier", outline: box(833.35, 834.95, 224, 227.35), walls: "concrete", roof: tiles([830.85, -6.25, 211.54, 36.7, 270]), faces: [{ on: "e", rows: [stone(floor, ["e", 834.95, 224.4, 227.1], -15.6, -4.2)] }] },
  {
    name: "street shed", outline: box(827.8, 834.8, 188.5, 227.25), walls: "sandstone", roof: tiles([830.85, -6.25, 211.54, 36.7, 270]),
    faces: [{ on: "w", rows: [row(up(-12.2), beside(...[193, 198.5, 204, 209.5, 215, 220.5].map((z) => [827.8, z] as const)), { ...window, h: 1.9 })] }],
  },
  { name: "tall shed", outline: box(834.2, 841, 203.8, 212.2), walls: "concrete", roof: tiles([837.58, -2.71, 207.82, 36.7, 90]), faces: [{ on: "e", rows: [pane(floor, ["e", 841, 205, 210.4], -7.9, -5.75, 3), east(206.4, 210)] }, { on: "w", walls: "sandstone" }] },
  {
    name: "south shed", outline: box(834.5, 841, 212, 224.1), walls: "concrete", roof: tiles([837.69, -6.1, 218.48, 36.8, 90]),
    faces: [{ on: "e", rows: [east(213.2, 215.8, 219, 221.9)] }, { on: "s", rows: [row(up(-10.4), beside([836.05, 224.1], [839, 224.1]), { ...window, h: 1.5, w: 1.5 }), row(up(-15), beside([836, 224.1]), serviceDoor({ w: 1.2, h: 2.1 }))] }],
  },
  { name: "north shed", outline: box(834.5, 841, 191.8, 204), walls: "concrete", roof: tiles([837.86, -6.24, 197.92, 36.6, 90]), faces: [{ on: "e", rows: [east(194.4, 197.2, 200.2)] }, { on: "n", rows: [row(up(-10.4), beside([838, 191.8]), window)] }] },
  {
    name: "low block", outline: [[840.6, 191.8], [846.9, 191.8], [846.9, 193.4], [857.4, 193.4], [857.4, 204.6], [846.95, 204.6], [846.95, 224.1], [840.6, 224.1]], walls: "concrete",
    roof: flat({ y: -10.9, parapet: 0.4, cover: "gravel", wall: 0.3, coping: "concrete" }),
    faces: [
      { on: 5, rows: [row(up(-14.3), beside(...[215.1, 218.4, 221.6].map((z) => [846.95, z] as const)), low), row(up(-14.3), beside([846.95, 207.5], [846.95, 211]), low)] },
      { on: 6, rows: [grille(floor, ["s", 224.1, 841.4, 843.4], -15, -12.9, 1), grille(floor, ["s", 224.1, 844.3, 846.3], -15, -12.9, 1)] },
      { on: 3, rows: [row(up(-14.3), beside([857.4, 196.5], [857.4, 201.5]), low)] },
      { on: 2, rows: [row(up(-14.3), beside([850, 193.4], [854.5, 193.4]), low)] },
    ],
  },
];

export const policeParking = hallSite(
  {
    name: "Police and Parking Services", floor, walls: "concrete", masses,
    parts: [
      plant({ at: [851.2, 196.2], y: -10.9, size: [6, 1.9, 2.1] }), plant({ at: [850.8, 200.3], y: -10.9, size: [5.4, 1.9, 2.3] }),
      plant({ at: [844.2, 205], y: -10.9, size: [1.6, 1.5, 1.6] }), plant({ at: [844, 216], y: -10.9, size: [1, 0.7, 1] }),
    ],
  },
  { footprints: [46938870] },
);
