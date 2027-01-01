import { beside, box, flat, glassDoors, hallSite, plant, punched, ribbon, row, serviceDoor, type Mass, type Opening } from "../kit/index.ts";
import { duct, joints } from "./parts/engineering.ts";

// Grounds and Recycling Operations Center: plain concrete workshops with flat roofs at three heights, round a yard. Outline:
// survey way/359421635. Roofs: laser scan, 2020. No photograph was found, so every door and window is a GUESS.

const floor = -21.3;
const up = (y: number) => y - floor;
const roof = (y: number, parapet: number) => flat({ y, parapet, cover: "gravel", wall: 0.3, coping: "metal", copingHigh: 0.08, copingOut: 0.03 });
const window: Opening = punched({ w: 1.5, h: 1.3, deep: 0.16, surround: null, sill: { high: 0.1 }, fill: { kind: "sash", lights: [2, 1], glass: "glassOffice" } });
const sectional: Opening = ribbon({ w: 3.4, h: 3.6, cols: 1, rows: 5, deep: 0.2, stone: 0.05, stoneFinish: "steel", sill: null, fill: { kind: "blind", finish: "steel" } });

const masses: Mass[] = [
  { name: "north shop", outline: box(938, 961, 177, 184.6), roof: roof(-16.3, 0.6), faces: [{ on: "n", rows: [row(up(-21.75), beside([942, 177], [947, 177], [952, 177], [957, 177]), sectional)] }, { on: "w", rows: [row(up(-19), beside([938, 180.8]), window)] }] },
  { name: "middle shop", outline: box(938, 960.9, 184.3, 199.4), roof: roof(-13.95, 0.6), bands: joints(floor, -17.4), faces: [{ on: "w", rows: [row(up(-16.4), beside([938, 187], [938, 190.5], [938, 194], [938, 197]), window), row(up(-20.4), beside([938, 187], [938, 190.5], [938, 194]), window)] }, { on: "e", rows: [row(up(-16.4), beside([960.9, 187]), window)] }] },
  { name: "south offices", outline: box(944.6, 967.8, 199.3, 221), roof: roof(-12.85, 0.55), bands: joints(floor, -16.9), faces: [
    { on: "w", rows: [row(up(-15.8), beside(...[207, 211, 215, 218.6].map((z) => [944.6, z] as const)), window), row(up(-20), beside([944.6, 211], [944.6, 215], [944.6, 218.6]), window), row(up(-21.35), beside([944.6, 206.9]), glassDoors({ w: 1.9, h: 2.6, deep: 0.3, surround: null, doors: { finish: "metal" } }))] },
    { on: "s", rows: [row(up(-15.8), beside(...[947.5, 951.5, 955.5, 959.5, 963.5].map((x) => [x, 221] as const)), window), row(up(-20), beside([947.5, 221], [951.5, 221], [955.5, 221]), window)] },
    { on: "e", rows: [row(up(-15.8), beside([967.8, 206], [967.8, 211], [967.8, 216]), window), row(up(-18.72), beside([967.8, 213.5]), serviceDoor({ w: 1.1, h: 2.2 }))] },
  ] },
  { name: "stair", outline: box(960.6, 964.9, 194, 199.6), roof: roof(-14.3, 0.2) },
  { name: "dock", outline: box(960.6, 981, 191.1, 199.6), roof: flat({ y: -17.85, cover: "metal", coping: "metal" }) },
];

export const groundsRecycling = hallSite(
  {
    name: "Grounds and Recycling Operations Center", floor, walls: "concrete", masses,
    parts: [
      duct(943.5, 957, 194.6, 195.8, -13.95, -11.75), duct(951.5, 953, 192.2, 193.4, -13.95, -11.8), duct(948.5, 950, 204.6, 205.8, -12.85, -11.3), duct(958, 959, 209.8, 210.8, -12.85, -11.7),
      plant({ at: [965.6, 201.6], y: -12.85, size: [1.4, 1.3, 2.4] }), plant({ at: [966, 212.8], y: -12.85, size: [1.2, 1.3, 1.2] }), duct(961.4, 962.8, 179.6, 183, -19.4, -14.9, "concrete"),
    ],
  },
  { footprints: [359421635], asDrawn: true },
);
