import { beside, middle, box, punched, row, serviceDoor, steps, type Pt } from "../kit/index.ts";
import { attic, bedroom, board, cellar, flights, frontDoor, ledge, lounge, narrow, sills, slopes, stack, underEave, openHall } from "./parts/housing.ts";

// Cockerell Hall, 1957. The plan it shares with Aden and the others is explained in parts/housing.ts. It is the lowest of the five:
// the ground falls east, so its east side shows three full storeys and the west side two.
// Outline: survey. Roofs: laser scan, 2020. Windows: photographs "Cockerell Hall, West side" and "Cockerell Hall 1", which
// shows the east side. The south and north ends are in no photograph. They follow Aden and Crosman. GUESS.

const eave = -1.18, floor = eave - underEave; // scan: eave -1.18
const up = (y: number) => y - floor;
const low = -4.0; // scan: eave of the lounge
const [west, east, north] = [535.45, 549.09, 180.84];
const front = [225.9, 222.2, 218.6, 215.1, 211.6, 208, 204.4, 200.8, 197.5, 193.6, 190.2, 186.6, 183.1].map((z) => [0, z] as Pt); // photo
const back = Array.from({ length: 13 }, (_, i) => [0, 225 - 3.6 * i] as Pt); // photo: 3.6 m apart, the last four are out of the picture

export const cockerell = openHall(
  {
    name: "Cockerell Hall",
    floor,
    walls: ledge,
    masses: [
      {
        name: "bar",
        outline: [[west, north], [539.46, north], [539.46, 178.14], [546.64, 178.14], [546.64, north], [east, north], [east, 231], [544.9, 231], [544.9, 228.5], [541.2, 228.5], [541.2, 228.2], [west, 228.2]],
        roof: slopes(eave, { w: west, e: east, n: north }),
        faces: [
          { on: "all", rows: [] },
          {
            on: 11,
            rows: [
              row(sills.upper, beside(...front), bedroom),
              row(sills.lower, beside(...front.slice(1)), bedroom),
              { ...row(up(-7.4), beside(...front.slice(1)), cellar(0.98, 0.42)), far: false },
              row(up(-6.42), beside([0, 225.7]), frontDoor(1.57)),
            ],
          },
          {
            on: 5,
            rows: [
              row([up(-8.45), sills.lower, sills.upper], beside(...back), bedroom),
              row(sills.upper, beside([0, 228.5]), bedroom),
              row(up(-5.97), beside([0, 228.4]), punched({ w: 0.6, h: 0.97 })),
              row(up(-8.6), beside([0, 228.4]), serviceDoor({ w: 1.05, h: 2.15, surround: { wide: 0.16 } })),
            ],
          },
          { on: 2, rows: [row(up(-8.95), middle(), serviceDoor({ w: 1.1, h: 2.2, surround: { wide: 0.16 } })), row(sills.lower, middle(-2, 2), bedroom)] },
          { on: [0, 4], rows: [row(sills.upper, middle(), narrow)] },
        ],
      },
      {
        name: "lounge",
        outline: [[534.06, 227.55], [547, 227.55], [547, 229.75], [550.34, 229.75], [550.34, 238.69], [534.06, 238.69]],
        roof: slopes(low, { w: 534.06, e: 550.34, s: 238.69 }),
        faces: [
          { on: "all", rows: [] },
          { on: 5, rows: [row(up(-6.31), beside([0, 234.8]), lounge(1.5, 1.87)), row(up(-5.42), beside([0, 228.75]), punched({ w: 0.6, h: 0.95 }))] },
          { on: 4, rows: [row(up(-6.31), beside([538.1, 0], [542.2, 0], [546.3, 0]), lounge(1.5, 1.95))] },
          { on: 3, rows: [row(up(-6.31), beside([0, 234.8]), lounge(1.5, 1.95))] },
        ],
      },
      { name: "porch", outline: box(534.06, 536.8, 224.9, 228), foot: low - 0.35, soffit: "boarding", walls: "limestone", roof: slopes(low, { w: 534.06 }) },
      attic({ outline: [[540.9, 219.6], [545.2, 219.6], [545.2, 231], [543.2, 231], [543.2, 229.75], [540.9, 229.75]], along: "n", eave: 2.3, foot: low - 0.5, on: "w", windows: [229.3, 226.2, 223.05] }),
      stack({ at: [542.05, 230.37], size: [2.3, 1.26], foot: low - 0.5, top: 4.9, holes: [2, 1] }),
      stack({ at: [542.7, 186.2], size: [3.9, 1.2], foot: eave, top: 3.25, holes: [4, 1] }),
    ],
    parts: [
      ...flights({ at: [west, 225.7], faces: "w", wide: 2.1, top: -6.42, landing: 2.2 }),
      steps({ at: [east, 228.4], faces: "e", wide: 1.8, top: -8.6, landing: 1.2, cheeks: null, rails: null }),
      steps({ at: [543.05, 178.14], faces: "n", wide: 1.7, top: -8.95, landing: 1.1, cheeks: null, rails: null }),
    ],
  },
  {
    footprints: ["Cockerell Hall"],
    // The photographs show open ground here. Trees of the survey stay.
    clearPlanted: [[484, 522, 186, 214], [550.5, 568, 194, 213]],
  },
);
