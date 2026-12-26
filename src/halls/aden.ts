import { beside, box, middle, punched, row, serviceDoor, steps, vents, type Pt } from "../kit/index.ts";
import { attic, atticLight, bedroom, board, cellar, flights, frontDoor, ledge, lounge, many, narrow, serviceEntry, serviceRows, sills, slopes, stack, underEave, openHall } from "./parts/housing.ts";

// Aden Hall, 1957. One of five small halls that share a plan, explained in parts/housing.ts.
// Outline: survey. Roofs: laser scan, 2020. Windows: photographs "Aden hall" and ADEN-aden-cu, both from the south-east.
// The west and north sides are in no photograph. The west side follows the service side of Crosman. GUESS.

const eave = -0.32, floor = eave - underEave; // scan: eave -0.32
const up = (y: number) => y - floor;
const low = -2.97; // scan: eave of the lounge
const [west, east, north] = [459.2, 472.87, 180.66];
const rooms = Array.from({ length: 12 }, (_, i) => [0, 221.6 - 3.57 * i] as Pt); // photo: 3.57 m apart, over 12 windows

export const aden = openHall(
  {
    name: "Aden Hall",
    floor,
    walls: ledge,
    masses: [
      {
        name: "bar",
        outline: [[west, north], [462.13, north], [462.13, 178.07], [468.9, 178.07], [468.9, north], [east, north], [east, 227.9], [463.9, 227.9], [463.9, 231], [west, 231]],
        // Scan: the north slope runs on down over the bump.
        roof: slopes(eave, { w: west, e: east, n: north }, { ...many, pipes: [[5, 8.3], [5, 23.2]] }),
        faces: [
          { on: "all", rows: [] },
          {
            on: 5,
            rows: [
              row(sills.upper, beside([0, 225.2]), bedroom),
              row([sills.lower, sills.upper], beside(...rooms), bedroom),
              { ...row(up(-6.95), beside(...rooms), cellar(0.98, 0.55)), far: false },
              row(up(-5.7), beside([0, 225.25]), frontDoor()),
            ],
          },
          { on: 9, rows: [...serviceRows((d) => [0, 227.0 - d]), ...serviceEntry([0, 227.0], up(-6.85))] }, // GUESS
          { on: 2, rows: [row(up(-7.75), middle(), serviceDoor({ w: 1.1, h: 2.2, surround: { wide: 0.16 } })), row(sills.lower, middle(-1.9, 1.9), bedroom)] }, // GUESS
          { on: [0, 4], rows: [row(sills.upper, middle(), narrow)] }, // GUESS
        ],
      },
      {
        name: "lounge",
        outline: [[458.15, 229.62], [461, 229.62], [461, 227.2], [474.2, 227.2], [474.2, 238.5], [458.15, 238.5]],
        roof: slopes(low, { w: 458.15, e: 474.2, s: 238.5 }, many),
        faces: [
          { on: "all", rows: [] },
          { on: "e", rows: [row(up(-5.34), beside([0, 234.85]), lounge(1.6, 2.0)), row(up(-4.45), beside([0, 228.4]), punched({ w: 0.75, h: 0.95 }))] },
          { on: "s", rows: [row(up(-5.34), beside([470.1, 0], [466.2, 0], [462.5, 0]), lounge(1.6, 2.0))] },
          { on: "w", rows: [row(up(-5.34), beside([0, 234.85]), lounge(1.6, 2.0))] }, // GUESS
        ],
      },
      {
        // Photo: the lounge roof runs on over the front door and hangs in the air.
        name: "porch", outline: box(471.5, 474.2, 222.9, 228), foot: low - 0.35, soffit: "boarding", walls: "limestone",
        roof: slopes(low, { e: 474.2 }, many),
      },
      attic({ look: many, outline: [[463.8, 219.7], [468.95, 219.7], [468.95, 229.8], [466.65, 229.8], [466.65, 231], [463.8, 231]], along: "n", eave: 3.2, foot: low - 0.5, on: "e", windows: [228.3, 225.2, 222.1], more: [{ on: "w", rows: [row(7.95, beside([0, 228.3], [0, 225.2], [0, 222.1]), atticLight)] }, { on: 4, rows: [row(8.05, beside([464.9, 0]), punched({ w: 0.7, h: 0.7, surround: { wide: 0.09, out: 0.02 } }))] }] }),
      stack({ look: many, at: [467.8, 230.36], size: [2.3, 1.3], foot: low - 0.5, top: 5.8, holes: [2, 1] }),
      stack({ look: many, at: [466.5, 186.1], size: [4, 1.2], foot: eave, top: 4.15, holes: [4, 1] }),
    ],
    parts: [
      board([east, 226.75], "e", -1.3),
      vents({ at: [[471.1, 231.9]], y: low + 1.5, high: 0.35, radius: 0.13 }),
      ...flights({ at: [east, 225.25], faces: "e", wide: 1.9, top: -5.7, landing: 2.2 }),
      steps({ at: [west, 227.0], faces: "w", wide: 1.6, top: -6.85, landing: 1.1, cheeks: null, rails: null }),
      steps({ at: [465.5, 178.07], faces: "n", wide: 1.7, top: -7.75, landing: 1.1, cheeks: null, rails: null }),
    ],
  },
  {
    footprints: ["Aden Hall"],
    // The photographs show open ground here. Trees of the survey stay.
    clearPlanted: [[474.5, 497, 219, 246]],
  },
);
