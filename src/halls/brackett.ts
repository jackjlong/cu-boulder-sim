import { beside, middle, box, punched, row, serviceDoor, steps, type Pt } from "../kit/index.ts";
import { attic, bedroom, board, cellar, flights, frontDoor, ledge, lounge, many, narrow, serviceEntry, serviceRows, sills, slopes, stack, underEave, openHall } from "./parts/housing.ts";

// Brackett Hall, 1957. The plan it shares with Aden and the others is explained in parts/housing.ts. It is the one that lies east to
// west, on ground that falls 1.4 m along its front, and its front door is a double one.
// Outline: survey. Roofs: laser scan, 2020. Windows: photograph "Brackett Hall", from the south-west. The north side and the
// east end are in no photograph. They follow the service side of Crosman. GUESS. Their doors are in the survey.

const eave = -0.91, floor = eave - underEave; // scan: eave -0.91
const up = (y: number) => y - floor;
const low = -3.72; // scan: eave of the lounge
const [north, south, east] = [164.2, 177.87, 532.45];
const rooms = Array.from({ length: 12 }, (_, i) => [493.05 + 3.45 * i, 0] as Pt); // photo: 3.45 m apart

export const brackett = openHall(
  {
    name: "Brackett Hall",
    floor,
    walls: ledge,
    masses: [
      {
        name: "bar",
        outline: [[484.1, north], [east, north], [east, 167.16], [535.13, 167.16], [535.13, 173.85], [east, 173.85], [east, south], [486.8, south], [486.8, 173.2], [486, 173.2], [486, 168.9], [484.1, 168.9]],
        roof: slopes(eave, { n: north, s: south, e: east }, { ...many, pipes: [[7, 8.25], [7, 23.2]] }),
        faces: [
          { on: "all", rows: [] },
          {
            on: 6,
            rows: [
              row(sills.upper, beside([489.2, 0]), bedroom),
              row([sills.lower, sills.upper], beside(...rooms), bedroom),
              { ...row(up(-7.4), beside(...rooms), cellar()), far: false },
              row(up(-6.42), beside([489.2, 0]), frontDoor(1.95)),
            ],
          },
          { on: 0, rows: [...serviceRows((d) => [485.9 + d, 0]), ...serviceEntry([485.9, 0], up(-8.25))] },
          { on: 3, rows: [row(up(-8.6), beside([0, 170.46]), serviceDoor({ w: 1.1, h: 2.2, surround: { wide: 0.16 } })), row(sills.lower, middle(-1.8, 1.8), bedroom)] },
          { on: [1, 5], rows: [row(sills.upper, middle(), narrow)] },
        ],
      },
      {
        name: "lounge",
        outline: [[474.6, 163.02], [483.51, 163.02], [483.51, 166], [487.15, 166], [487.15, 179.19], [474.6, 179.19]],
        roof: slopes(low, { n: 163.02, s: 179.19, w: 474.6 }, { ...many, pipes: [[4, 7.4]] }),
        faces: [
          { on: "all", rows: [] },
          { on: 4, rows: [row(up(-6.31), beside([478.9, 0]), lounge(1.5, 2.05)), row(up(-5.22), beside([485.7, 0]), punched({ w: 0.64, h: 0.96 }))] },
          { on: 5, rows: [row(up(-6.31), beside([0, 167], [0, 171.1], [0, 175.2]), lounge(1.5, 2.05))] }, // GUESS: as on the end of Aden
          { on: 0, rows: [row(up(-6.31), beside([478.9, 0]), lounge(1.5, 2.05))] },
        ],
      },
      { name: "porch", outline: box(486.5, 491.3, 176.5, 179.19), foot: low - 0.35, soffit: "boarding", walls: "limestone", roof: slopes(low, { s: 179.19 }, many) },
      attic({ look: many, outline: [[484.3, 168.6], [495, 168.6], [495, 173.5], [485.6, 173.5], [485.6, 171.2], [484.3, 171.2]], along: "e", eave: 2.55, foot: low - 0.5, on: "s", windows: [486.45, 489.7, 492.95] }),
      stack({ look: many, at: [484.95, 172.35], size: [1.3, 2.3], foot: low - 0.5, top: 5.15, holes: [2, 1] }),
      stack({ look: many, at: [528.2, 171.1], size: [1.3, 4.2], foot: eave, top: 3.6, holes: [4, 1] }),
    ],
    parts: [
      board([487.6, south], "s", -2.2),
      ...flights({ at: [489.2, south], faces: "s", wide: 2.4, top: -6.42, landing: 2.2 }),
      steps({ at: [485.9, north], faces: "n", wide: 1.8, top: -8.25, landing: 1.2, cheeks: null, rails: null }),
      steps({ at: [535.13, 170.46], faces: "e", wide: 1.7, top: -8.6, landing: 1.1, cheeks: null, rails: null }),
    ],
  },
  {
    footprints: ["Brackett Hall"],
    // The photographs show open ground here, and the last places are doorsteps. Trees of the survey stay.
    clearPlanted: [[477, 492, 180, 200], { x: 537.6, z: 170.5, r: 2.5 }],
  },
);
