import { beside, lamp, middle, box, punched, row, serviceDoor, steps, wall, type Pt } from "../kit/index.ts";
import { attic, bedroom, board, cellar, flights, frontDoor, ledge, lounge, many, narrow, service, serviceEntry, serviceRows, sills, slopes, stack, underEave, openHall } from "./parts/housing.ts";

// Crosman Hall, 1957. The plan it shares with Aden and the others is explained in parts/housing.ts. Here the lounge ends in a gable.
// Outline: survey. Roofs: laser scan, 2020. Windows: photographs "Cockerell Hall, East side" (it shows Crosman),
// "Crosman Hall" from the west and CROS-crosman-cu from the south-west. The north end is in no photograph. GUESS.

const eave = -0.06, floor = eave - underEave; // scan: eave -0.06
const up = (y: number) => y - floor;
const low = -2.81; // scan: eave of the lounge
const [west, east, north, south] = [512.5, 527.05, 237.68, 294.9];
const eastSlope = east + 0.6; // scan: the east slopes sit 0.26 m higher than the west ones
const front = (d: number): Pt => [0, 283.25 - d]; // photo: the service side's pattern, 0.55 m further south

export const crosman = openHall(
  {
    name: "Crosman Hall",
    floor,
    walls: ledge,
    masses: [
      {
        name: "bar",
        outline: [[west, north], [516.99, north], [516.99, 235.02], [east, 235.02], [east, 284.45], [522.3, 284.45], [522.3, 282.5], [517.8, 282.5], [517.8, 281.9], [west, 281.9]],
        roof: slopes(eave, { w: west, e: eastSlope, n: north }, { ...many, pipes: [[3, 10.95], [3, 27.45], [9, 43.92]] }),
        faces: [
          { on: "all", rows: [] },
          { on: 3, rows: [...serviceRows((d) => [0, 282.7 - d]), ...serviceEntry([0, 282.7], up(-7.2))] },
          {
            on: 9,
            rows: [
              { at: beside(...service.single.map(front)), sill: [sills.lower, sills.upper], put: bedroom },
              { at: beside(...service.narrow.map(front)), sill: [sills.lower, sills.upper], put: narrow },
              { ...row(up(-6.5), beside(...[11.2, 15.4, 19.7, 24.4, 28, 32.3, 36.4, 41].map(front)), cellar(1.2)), far: false },
            ],
          },
          { on: 2, rows: [row(up(-7.15), middle(), serviceDoor({ w: 1.1, h: 2.2, surround: { wide: 0.16 } })), row(sills.lower, middle(-3.2, 3.2), bedroom)] }, // GUESS
          { on: 0, rows: [row([sills.lower, sills.upper], middle(), narrow)] }, // GUESS
        ],
      },
      {
        name: "lounge",
        outline: [[west, 284.5], [513.9, 284.5], [513.9, 280], [521.5, 280], [521.5, 284.45], [east, 284.45], [east, south], [west, south]],
        roof: slopes(low, { w: west, e: eastSlope }, { ...many, pipes: [[5, 0.5]] }),
        faces: [
          { on: "all", rows: [] },
          { on: 1, rows: [row(up(-5.25), beside([0, 283.4]), frontDoor(1.45))] },
          { on: 5, rows: [row(up(-5.05), beside([0, 293], [0, 289.65], [0, 286.2]), lounge()), { ...row(up(-6.78), beside([0, 293.2], [0, 288.9], [0, 286.2]), cellar(0.95, 0.4)), far: false }] },
          { on: 6, rows: [row(up(-5.23), beside([519.95, 0]), lounge(1.5, 2.0)), { ...row(up(-6.9), beside([519.95, 0]), cellar(0.95, 0.4)), far: false }] },
          { on: 7, rows: [row(up(-5.2), beside([0, 286.7], [0, 289.6], [0, 293.1]), lounge(1.45, 2.0))] },
        ],
      },
      { name: "porch", outline: box(west, 513.9, 281.7, 284.5), foot: low - 0.32, soffit: "boarding", walls: "limestone", roof: slopes(low, { w: west }, many) },
      attic({ look: many, outline: [[517.6, 273.3], [522.5, 273.3], [522.5, 283.15], [518.5, 283.15], [518.5, 284.4], [517.6, 284.4]], along: "n", eave: eave + 3.77, foot: low - 0.5, on: "e", windows: [282.45, 279.1, 275.6], more: [{ on: "w", rows: [row(up(2.5), beside([0, 282.45], [0, 279.1], [0, 275.6]), punched({ w: 0.62, h: 0.66, surround: { wide: 0.09, out: 0.02 } }))] }] }),
      stack({ look: many, at: [520.5, 283.76], size: [4, 1.28], foot: low - 0.5, top: 6.25, holes: [5, 1] }),
      stack({ look: many, at: [519.2, 274.25], size: [2.4, 1.25], foot: eave, top: 6.25, holes: [2, 1] }),
      stack({ look: many, at: [520.3, 243.9], size: [4.2, 1.3], foot: eave, top: 4.75, holes: [4, 1] }),
    ],
    parts: [
      ...flights({ at: [513.9, 283.2], faces: "w", wide: 2.1, top: -5.25, landing: 2.3 }),
      board([east, 282.7], "e", -3.6),
      board([west, 285.45], "w", -3.62),
      steps({ at: [east, 282.7], faces: "e", wide: 1.8, top: -7.2, landing: 1.2, cheeks: null, rails: null }),
      steps({ at: [522.03, 235.02], faces: "n", wide: 1.7, top: -7.15, landing: 1.1, cheeks: null, rails: null }),
      lamp({ at: [west + 1.38, 282.35], faces: "w", style: "wall", y: -3.6 }),
      // A low stone wall keeps the ground away from the cellar windows of the lounge.
      wall({ from: [528.6, 284.6], to: [528.6, 294.9], thick: 0.4, finish: ledge, top: -6.75 }),
      wall({ from: [511.0, 296.4], to: [527, 296.4], thick: 0.4, finish: ledge, top: -5.85 }),
    ],
  },
  {
    footprints: ["Crosman Hall"],
    // The photographs show open ground here, and the last places are doorsteps. Trees of the survey stay.
    clearPlanted: [[503, 512.5, 281.5, 286], [527.2, 546, 280, 299], { x: 522, z: 232.5, r: 2.5 }],
  },
);
