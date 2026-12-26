import { beside, lamp, middle, box, punched, row, serviceDoor, steps, wall, type Pt } from "../kit/index.ts";
import { attic, bedroom, board, cellar, flights, frontDoor, ledge, lounge, narrow, service, serviceEntry, serviceRows, sills, slopes, stack, underEave, openHall } from "./parts/housing.ts";

// Reed Hall, 1957. The plan it shares with Aden and the others is explained in parts/housing.ts. It is Crosman turned end for end,
// on higher ground, with a bump at the south that is narrower than the bar.
// Outline: survey. Roofs: laser scan, 2020. Windows: photograph "Reed Hall, East side". The west, north and south sides
// are in no photograph. They follow Crosman. GUESS. The doors on the west and south are in the survey.

const eave = 0.05, floor = eave - underEave; // scan: eave 0.05 to 0.11
const up = (y: number) => y - floor;
const low = -2.86; // scan: eave of the lounge
const [west, east, north, south] = [512.34, 526.9, 300.95, 357.76];
const front = (d: number): Pt => [0, 313.45 + d];

export const reed = openHall(
  {
    name: "Reed Hall",
    floor,
    walls: ledge,
    masses: [
      {
        name: "bar",
        outline: [[west, 314.1], [517.8, 314.1], [517.8, 313.5], [522.5, 313.5], [522.5, 311.7], [east, 311.7], [east, south], [525.21, south], [525.21, 360.35], [516.87, 360.35], [516.87, south], [west, south]],
        roof: slopes(eave, { w: west, e: east, s: south }, { pipes: [[5, south - 324.5], [11, 0.3]] }),
        faces: [
          { on: "all", rows: [] },
          { on: 5, rows: [...serviceRows((d) => [0, 314 + d]), ...serviceEntry([0, 314], up(-7.1))] },
          {
            on: 11,
            rows: [
              { at: beside(...service.single.map(front)), sill: [sills.lower, sills.upper], put: bedroom },
              { at: beside(...service.narrow.map(front)), sill: [sills.lower, sills.upper], put: narrow },
            ],
          },
          { on: 8, rows: [row(up(-5.95), beside([519.54, 0]), serviceDoor({ w: 1.1, h: 2.2, surround: { wide: 0.16 } })), row(sills.lower, beside([523, 0]), bedroom)] },
          { on: 10, rows: [row([sills.lower, sills.upper], middle(), narrow)] },
        ],
      },
      {
        name: "lounge",
        outline: [[west, north], [east, north], [east, 311.7], [521.5, 311.7], [521.5, 316], [513.75, 316], [513.75, 311.5], [west, 311.5]],
        roof: slopes(low, { w: west, e: east }, { pipes: [[1, 311.7 - 301.9]] }),
        faces: [
          { on: "all", rows: [] },
          { on: 1, rows: [row(up(-5.05), beside([0, 303.25], [0, 306.65], [0, 310.35]), lounge()), { ...row(up(-6.75), beside([0, 303.15], [0, 305.9], [0, 310.3]), cellar(0.95, 0.38)), far: false }] },
          { on: 0, rows: [row(up(-5.2), beside([519.9, 0]), lounge(1.5, 2.0))] },
          { on: 5, rows: [row(up(-5.25), beside([0, 312.7]), frontDoor(1.45))] },
          { on: 7, rows: [row(up(-5.2), beside([0, 302.8], [0, 306.1], [0, 309.3]), lounge(1.45, 2.0))] },
        ],
      },
      { name: "porch", outline: box(west, 513.75, 311.5, 314.3), foot: low - 0.32, soffit: "boarding", walls: "limestone", roof: slopes(low, { w: west }) },
      attic({ outline: [[517.6, 311.75], [518.6, 311.75], [518.6, 313], [522.7, 313], [522.7, 322.8], [517.6, 322.8]], along: "n", eave: eave + 3.5, foot: low - 0.5, on: "e", windows: [313.7, 317.15, 320.65], more: [{ on: "w", rows: [row(up(2.6), beside([0, 313.7], [0, 317.15], [0, 320.65]), punched({ w: 0.62, h: 0.66, surround: { wide: 0.09, out: 0.02 } }))] }] }),
      stack({ at: [520.65, 312.38], size: [4.1, 1.26], foot: low - 0.5, top: 6.25, holes: [5, 1] }),
      stack({ at: [519.25, 321.8], size: [2.4, 1.25], foot: eave, top: 6.25, holes: [2, 1] }),
      stack({ at: [520.2, 352.2], size: [4.1, 1.1], foot: eave, top: 4.75, holes: [4, 1] }),
    ],
    parts: [
      ...flights({ at: [513.75, 312.8], faces: "w", wide: 2.1, top: -5.25, landing: 2.2 }),
      board([east, 314], "e", -1.35),
      steps({ at: [east, 314], faces: "e", wide: 1.8, top: -7.1, landing: 1.2, cheeks: null, rails: null }),
      steps({ at: [519.54, 360.35], faces: "s", wide: 1.7, top: -5.95, landing: 1.1, cheeks: null, rails: null }),
      lamp({ at: [west + 1.24, 313.65], faces: "w", style: "wall", y: -3.6 }),
      wall({ from: [528.4, 302.3], to: [528.4, 312.6], thick: 0.4, finish: ledge, top: -6.75 }),
    ],
  },
  {
    footprints: ["Reed Hall"],
    // The photographs show open ground here, and the last places are doorsteps. Trees of the survey stay.
    clearPlanted: [[523, 540, 297, 313], { x: 510.5, z: 312.7, r: 2.5 }],
  },
);
