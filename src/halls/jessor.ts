import { beside, box, even, every, flat, glassDoors, hallSite, loggia, middle, panel, punched, row, scanned, serviceDoor, steps, type Mass, type Row } from "../kit/index.ts";
import { blocks } from "../kit/finish.ts";
import { paint, slab } from "./parts/west.ts";

// Richard Jessor Building, on the map as Institute of Behavioral Science: four storeys of tan brick under one long gable.
// Outline: survey way/209345512. Roofs and overhangs: laser scan, May 2020. South end: photograph "ibs-2025", camera
// solved on the scan to about 0.4 m. West, north and east sides are a guess that repeats those windows. The roof covering is a guess.

const floor = -2.7, up = (y: number) => y - floor;
const xs = (...list: number[]) => beside(...list.map((x) => [x, 0] as const)), zs = (...list: number[]) => beside(...list.map((z) => [0, z] as const));
const tan = blocks({ high: 0.1, long: 0.4, gap: 0.01, rough: 0, vary: 0.12, joint: [0.4, 0.31, 0.21], mix: [{ color: [0.38, 0.255, 0.15], share: 6 }, { color: [0.33, 0.19, 0.11], share: 2 }, { color: [0.27, 0.205, 0.145], share: 2 }] });
const green = paint(0.045, 0.06, 0.05), pale = paint(0.44, 0.36, 0.26);
const roofing = { cover: "tile", edge: green, soffit: pale, gutter: green, caps: "tile" } as const;

const sash = (lights: [number, number]) => ({ finish: "black", frame: 0.07, bar: 0.05, lights } as const);
const stone = { sill: { finish: "limestone", high: 0.16, horn: 0.1, out: 0.08 }, surround: null } as const;
const big = punched({ w: 1.7, h: 2.5, deep: 0.2, ...stone, sash: sash([2, 3]) }), slim = punched({ w: 1.0, h: 2.45, deep: 0.2, ...stone, sash: sash([2, 3]) });
const small = punched({ w: 0.65, h: 1.5, deep: 0.2, ...stone, sash: sash([1, 1]) });
/** Photo: the floors are 4.25 m apart. */
const three = (place: Row["at"]): Row[] => [row([up(3.25), up(7.5)], place, big), row(up(11.45), place, { ...big, h: 1.85 })];
/** Photo: open balconies with a stone sill and dark rails. */
const balcony = (w: number, h: number) => loggia({ w, h, bays: 1, deep: 2.3, columns: null, rail: 0.95, surround: null, sill: { finish: "limestone", high: 0.2, out: 0.1 }, room: { deep: 2.2, walls: tan, ceiling: pale, back: [{ at: w / 2, put: serviceDoor({ w: 1, h: 2.1 }) }] } });
/** Photo: a covered walk on the ground floor, with the same windows behind it. */
const walk = (bays: number, w: number) => loggia({ w, h: 4.0, bays, pier: 0.9, deep: 2.4, columns: null, surround: null, sill: null, room: { deep: 2.3, walls: tan, ceiling: pale, back: Array.from({ length: bays }, (_, i) => ({ at: w / 2 + i * (w + 0.9), sill: 0.85, put: big })) } });

const west = [-313.91, 15.19, -297.99, 18.5, 270] as const, east = [-302.5, 15.12, -297.52, 18.4, 90] as const, low = [-292.69, 1.5, -290.2, 16.6, 90] as const;
const long = (over: number, overRake: number) => scanned([west, east], { over, overRake, ...roofing });

const masses: Mass[] = [
  {
    name: "long part", outline: box(-318.07, -297.3, -315.34, -277.7), roof: scanned([west, east], { over: 0, overRake: 0, ...roofing, gutter: null }),
    faces: [
      { on: "w", rows: [...three(zs(-313.2, -309.8, -306.4, -303, -299.7, -296.5, -293.3, -290, -286.6, -283.2, -279.9)), row(0, zs(-306.6, -286.4), walk(4, 3.05)), row(0.02, zs(-296.5), glassDoors({ w: 2.6, h: 3.1, deep: 0.5, surround: { finish: "limestone", wide: 0.3 }, doors: { finish: "black", leaf: 2.3 } }))] },
      { on: "s", rows: [row([up(3.55), up(7.85)], xs(-316.75), small), row(up(12.0), xs(-316.75), { ...small, h: 1.3 }), row(0, xs(-316.2), loggia({ w: 1.9, h: 4.0, bays: 1, deep: 1.0, columns: null, surround: null, sill: null, room: { deep: 0.8, walls: tan, ceiling: pale } }))] },
      { on: "e", rows: [...three(zs(-313.2, -309.8, -306.4, -303, -299.7, -296.3, -293, -289.6, -286.2, -282.9, -279.7)), row(up(-1.3), zs(-313.2, -309.8, -306.4, -303, -299.7), big)] },
    ],
  },
  {
    // Photo: a tower of balconies at the corner, ribbed brick beside it, and slim windows at the east end.
    name: "south end", outline: box(-314.31, -298.05, -277.8, -273.12), roof: long(0.25, 0.3),
    faces: [
      { on: "s", rows: [
        row([up(3.1), up(7.45)], xs(-310.75), balcony(4.95, 2.8)), row(up(11.7), xs(-310.75), balcony(4.95, 2.55)), row(0, xs(-310.75), loggia({ w: 4.95, h: 3.95, bays: 1, deep: 2.5, columns: null, surround: null, sill: null, room: { deep: 2.4, walls: tan, ceiling: pale, back: [{ at: 2.5, put: glassDoors({ w: 2.0, h: 2.6, surround: null, doors: { finish: "black" } }) }] } })),
        row([up(3.3), up(7.5)], xs(-306.4), big), row(up(11.5), xs(-306.4), big), row([up(1.4), up(5.65)], xs(-299.25), slim), row(up(9.9), xs(-299.25), slim),
        row([up(4.25), up(8.5)], xs(-299.25), panel({ w: 1.0, h: 1.2, deep: 0.05, surround: null, sill: null, fill: { kind: "blind", finish: "limestone" } })),
      ] },
      { on: "w", rows: [row([up(3.1), up(7.45)], zs(-275.95), balcony(2.6, 2.8)), row(up(11.7), zs(-275.95), balcony(2.6, 1.9))] },
      { on: "e", rows: three(zs(-275.4)) },
    ],
  },
  { name: "north part", outline: box(-316.9, -297.35, -322.5, -315.2), roof: long(0.2, 0.25), faces: [{ on: "w", rows: three(zs(-317.9)) }, { on: "e", rows: [...three(zs(-317, -320.3)), row(up(-1.3), zs(-317, -320.3), big)] }, { on: "n", rows: three(xs(-300.6)) }] },
  { name: "north end", outline: box(-316.9, -304.1, -325.7, -322.3), roof: scanned([[-310.56, 14.66, -324.5, 17.7, 0], west], { over: 0.3, overRake: 0.2, ...roofing }), faces: [{ on: "n", rows: [...three(xs(-314.8, -311.8, -308.8, -305.9)), row(up(-1.3), xs(-314.8, -311.8, -308.8), big)] }] },
  { name: "north-west balconies", outline: box(-318.5, -316.8, -325.64, -320.42), roof: scanned([[-318.6, 11.48, -323.09, 18, 270]], { over: 1.3, overRake: 0.2, ...roofing }), faces: [{ on: "w", rows: [row([up(3.1), up(7.45)], middle(), { ...balcony(3.6, 2.7), deep: 1.4 })] }, { on: "n", rows: [row([up(3.4), up(7.7)], middle(), small)] }] },
  { name: "north-west notch", outline: box(-318.2, -316.8, -320.5, -315.2), roof: flat({ y: 6.0, parapet: 0.25, coping: "limestone" }), faces: [{ on: "w", rows: [row(up(3.25), middle(), big), row(up(-1.3), middle(), big)] }] },
  { name: "low north room", outline: box(-304.2, -297.3, -325.62, -322.3), roof: scanned([[-302.2, 1.99, -323.67, 18.1, 0]], { over: 0.25, overRake: 0.15, ...roofing, caps: null }), faces: [{ on: "n", rows: [row(up(-1.6), every(2.1, 0.8), { ...big, h: 1.9 })] }] },
  // Scan: a lean-to along the east side over a sunken court. Its glass and door are a guess.
  { name: "east room", outline: box(-297.4, -287.0, -297.3, -282.95), roof: scanned([low], { over: 0.35, overRake: 0.25, ...roofing, caps: null }), faces: [{ on: "e", rows: [row(up(-4.0), zs(-295.3, -292.7, -287.5, -284.9), { ...big, w: 2.0, h: 2.3 })] }, { on: ["n", "s"], rows: [row(up(-3.4), xs(-295, -291.8), big)] }] },
  { name: "east room, south part", outline: box(-297.4, -293.7, -283.1, -278.1), roof: scanned([low], { over: 0.35, overRake: 0.25, ...roofing, caps: null }), faces: [{ on: "s", rows: [row(up(-3.4), even(1), big)] }] },
  // Scan: the main roof runs 2 m past the wall on the west side and 1.5 m on half of the east side.
  { name: "west overhang", outline: box(-320.1, -317.9, -315.45, -277.6), foot: 12.95, walls: green, soffit: pale, roof: scanned([west], { over: 0.08, overRake: 0.05, ...roofing, caps: null }), faces: [] },
  { name: "east overhang, north half", outline: box(-297.45, -296.95, -315.45, -289.3), foot: 13.02, walls: green, soffit: pale, roof: scanned([east], { over: 0.08, overRake: 0.05, ...roofing, caps: null }), faces: [] },
  { name: "east overhang", outline: box(-297.45, -295.9, -289.4, -277.95), foot: 12.72, walls: green, soffit: pale, roof: scanned([east], { over: 0.08, overRake: 0.05, ...roofing, caps: null }), faces: [] },
];

/** Photo: panels of brick laid in ribs between the windows, one to a floor. */
const ribs = [[3.35, 6.25, 9], [7.55, 10.45, 9], [11.65, 13.6, 6]].flatMap(([a, b, n]) => Array.from({ length: n }, (_, i) => slab({ at: [-302.7, -273.12], faces: 180, u: [-1.95, 1.95], y: [a + ((b - a) * i) / (n - 1), a + ((b - a) * i) / (n - 1) + 0.09], out: [0, 0.07], finish: tan, far: false })));

export const jessor = hallSite(
  { name: "Institute of Behavioral Science", floor, walls: tan, masses, parts: [...ribs, steps({ at: [-318.07, -296.5], faces: "w", wide: 3.6, top: floor, landing: 1.3, cheeks: null, rails: null })] },
  { footprints: ["Institute of Behavioral Science"] },
);
