import { assemble } from "../../interiors/assemble.ts";
import { Builder } from "../../interiors/build.ts";
import type { P3 } from "../../interiors/collider.ts";
import type { DoorSpec } from "../../interiors/doors.ts";
import type { Interior, Plan, Space } from "../../interiors/interior.ts";
import type { GridBox } from "../../interiors/surface.ts";
import { atrium, RING, SPINE, TABLES } from "./atrium.ts";
import { CAFE, cafe, NECK } from "./cafe.ts";
import { glassLeaf } from "./common.ts";
import { entryHall, SOUTH_DOOR } from "./hall.ts";
import { DAYLIGHT, LIB, library, LIBRARY_DOOR, lowerCorridor, LOWER, spine, VOID } from "./library.ts";
import { DOOR, LIGHTS, OLSON, olson, UPPER } from "./olson.ts";
import { createSitters } from "./people.ts";
import { AXIS, CEILING, DOME_Z, HALL, L1, L2, L3, S } from "./plan.ts";
import { barredLeaf, LOBBY, PASSAGE, SINGLE, WEST_DOOR, westArrival, WINDOW } from "./west.ts";

/** The light grid covers every room that is walked in, up to the lounge ceiling. */
export const grid: GridBox = { min: [607, -12.9, 262.2], cells: [58, 19, 134], step: 0.85 };

const black = glassLeaf(S.frameBlack, S.steel);
const wood = glassLeaf(S.mapleUp, S.steel, 2.15);
const doors: { spec: DoorSpec; leaf: ReturnType<typeof glassLeaf> }[] = [
  { spec: { x: AXIS, y: L2, z: SOUTH_DOOR.z, width: 2 * SOUTH_DOOR.half - 0.04, way: "z", leaves: 2, name: "Koelbel Building, south doors", place: "Koelbel Building/Leeds School of Business" }, leaf: glassLeaf(S.frameBlack, S.steel, SOUTH_DOOR.high - 0.02) },
  { spec: { x: LIBRARY_DOOR.x, y: L1, z: LIBRARY_DOOR.z, width: 1, way: "z", hinge: "high" }, leaf: wood },
  ...[OLSON.x0 - 0.2, OLSON.x1 + 0.2].flatMap((x, side) =>
    DOOR.leaves.map((z, i) => ({
      spec: { x, y: HALL, z, width: DOOR.wide, way: "x" as const, hinge: i ? ("high" as const) : ("low" as const), name: i ? undefined : side ? "Rustandy Building, east doors" : "Rustandy Building, west doors", place: "Rustandy Building" },
      leaf: black,
    })),
  ),
  { spec: { x: WEST_DOOR.x, y: L2, z: WEST_DOOR.z, width: 2 * WEST_DOOR.half - 0.04, way: "x", leaves: 2, name: "Koelbel Building, west doors", place: "Koelbel Building/Leeds School of Business" }, leaf: barredLeaf(S.frameBlack, S.steel, WEST_DOOR.high - 0.02) },
];

/** Collect every surface. The baker calls this too, so it must not touch the page. */
export function* collect(b: Builder): Generator<void, void> {
  for (const part of [entryHall, (to: Builder) => westArrival(to, RING.x0), atrium, lowerCorridor, spine, library, cafe, olson]) {
    part(b);
    yield;
  }
}

const room = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Space => [x0, x1, y0, y1, z0, z1];
const top2 = L2 + CEILING;
const spaces: Space[] = [
  // Entry hall, suites and doors.
  room(AXIS - 9, AXIS + 9, L2 - 0.05, top2 + 0.3, 361, 371.1),
  room(AXIS - SOUTH_DOOR.half - 0.01, AXIS + SOUTH_DOOR.half + 0.01, L2 - 0.01, -5.34, 371, 371.75),
  // West lobby and corridor, with the doors, the fixed leaf and the window.
  room(LOBBY.x0, LOBBY.x1 + 0.05, L2 - 0.05, top2 + 0.02, LOBBY.z0, LOBBY.z1 + 0.05),
  room(LOBBY.x1, RING.x0, L2 - 0.05, top2 + 0.02, PASSAGE.z0 - 0.05, PASSAGE.z1 + 0.05),
  room(611.95, LOBBY.x0, L2 - 0.01, -5.4, WEST_DOOR.z - WEST_DOOR.half, WEST_DOOR.z + WEST_DOOR.half),
  room(611.95, LOBBY.x0, L2 - 0.01, -5.4, SINGLE[0], SINGLE[1]),
  room(WINDOW[0], WINDOW[1], WINDOW[2], WINDOW[3], 344.3, LOBBY.z0),
  // Atrium with its aisles, the inner rooms, the well and the drum.
  room(RING.x0 - 0.05, RING.x1 + 0.05, L1 - 0.1, top2 + 0.02, RING.z0 - 0.05, 364.35),
  room(TABLES.x0 - 0.05, TABLES.x1 + 0.05, L1 - 0.1, L1 + CEILING, TABLES.z0 - 0.05, TABLES.z1 + 0.05),
  room(AXIS - 8.5, AXIS + 8.5, L2 + 2.6, 2.8, 347.2, 364.2),
  room(AXIS - 3.52, AXIS + 3.52, 2.6, 13.7, DOME_Z - 1.4, DOME_Z + 1.4),
  room(AXIS - 1.4, AXIS + 1.4, 2.6, 13.7, DOME_Z - 3.52, DOME_Z + 3.52),
  room(AXIS - 2.46, AXIS + 2.46, 2.6, 13.7, DOME_Z - 2.46, DOME_Z + 2.46),
  // Lower corridor, library and the corridor above.
  room(LOWER.x0 - 0.05, LOWER.x1 + 0.05, L1 - 0.1, L1 + CEILING, LOWER.z0 - 0.3, LOWER.z1 + 0.05),
  room(TABLES.x1, LOWER.x0, L1 - 0.1, L1 + 2.5, 347.1, 350.3),
  room(LIB.x0 - 0.05, LIB.x1 + 0.05, L1 - 0.1, L1 + 3.25, LIB.z0 - 0.05, LIB.z1 + 0.05),
  room(LIB.x0 - 0.05, LIB.x2 + 0.05, L1 - 0.1, L1 + 3.25, LIB.z1, LIB.z2 + 0.05),
  ...DAYLIGHT.map(([from, to, low, high]) => room(LIB.x1, LIB.x1 + 0.8, low - 0.02, high, from - 0.02, to + 0.02)),
  room(VOID.x0 - 0.05, SPINE.x0, L1 + 3, top2 + 0.05, 310.5, VOID.z1 + 0.05),
  room(SPINE.x0 - 0.05, SPINE.x1 + 0.05, L2 - 0.1, top2 + 0.05, 305.9, 347.3),
  // Cafe, neck and Rustandy.
  room(CAFE.x0 - 0.05, CAFE.x1 + 0.05, L2 - 0.1, top2 + 0.4, CAFE.z0 - 0.05, CAFE.z1 + 0.05),
  room(NECK.x0 - 0.05, NECK.x1 + 0.05, L2 - 0.1, top2 + 0.4, 276.9, CAFE.z0),
  room(OLSON.x0 - 0.05, OLSON.x1 + 0.05, HALL - 0.1, 3.3, OLSON.z0 - 0.05, OLSON.z1 + 0.05),
  // Windows and doors through the walls of Rustandy.
  room(623.95, 632.55, -8.7, -5.48, 262.6, OLSON.z0),
  room(633.95, 638.05, -8.7, -5.48, 262.6, OLSON.z0),
  ...[[613.9, OLSON.x0], [OLSON.x1, 645.9]].flatMap(([x0, x1]) => [
    room(x0, x1, HALL - 0.02, HALL + DOOR.high, DOOR.z0, DOOR.z1),
    room(x0, x1, HALL + 0.6, HALL + 4.3, 265.45, 266.95),
    room(x0, x1, HALL + 0.6, HALL + 4.3, 274.65, 276.15),
    ...LIGHTS.map(([a, c]) => room(x0, x1, -3.95, x0 < 620 ? 2.95 : -1.3, a - 0.03, c + 0.03)),
  ]),
];

const plan: Plan[] = [
  [AXIS - 1, AXIS + 1, 370, 372.2],
  [AXIS - 9, AXIS + 9, 346.3, 371.1],
  [611.3, LOBBY.x0, WEST_DOOR.z - WEST_DOOR.half, WEST_DOOR.z + WEST_DOOR.half],
  [LOBBY.x0, LOBBY.x1, LOBBY.z0, LOBBY.z1],
  [LOBBY.x1, AXIS - 9, PASSAGE.z0, PASSAGE.z1],
  [LOWER.x0 - 3, LOWER.x1 + 0.1, LOWER.z0 - 0.4, 351.1],
  [LIB.x0 - 0.1, LIB.x1 + 0.1, LIB.z0 - 0.1, LIB.z1 + 0.1],
  [LIB.x0 - 0.1, LIB.x2 + 0.1, LIB.z1, LIB.z2 + 0.1],
  [SPINE.x0 - 0.1, SPINE.x1 + 0.1, 305.9, 347.3],
  [CAFE.x0, CAFE.x1, CAFE.z0, CAFE.z1 + 0.1],
  [NECK.x0, NECK.x1, 276.9, CAFE.z0],
  [OLSON.x0, OLSON.x1, OLSON.z0, OLSON.z1 + 0.1],
  [613.8, OLSON.x0, DOOR.z0, DOOR.z1],
  [OLSON.x1, 645.9, DOOR.z0, DOOR.z1],
];

const lane = 635.75;
const stair = 640;
const paths: P3[][] = [
  // South doors, round the well, north to the cafe, down to the hall and out.
  [[AXIS, L2, 372], [AXIS, L2, 362.2], [AXIS + 6.6, L2, 362.2], [AXIS + 6.6, L2, 348.8], [634.8, L2, 348.8], [634.8, L2, 306], [lane, L2, 304.6], [lane, L2, 289.6], [636.4, L2, 288.2], [636.4, L2, 279], [635.7, L2, 277.6], [635.7, L2, 275.5], [639, L2, 275.15], [639, HALL, 270.9], [637.5, HALL, 270], [614.6, HALL, 269.78]],
  [[637.5, HALL, 270], [645.4, HALL, 269.78]],
  // Main stair.
  [[AXIS, L2, 362.2], [AXIS, L2, 360.3], [AXIS, L3, 350.6], [AXIS, L3, 349]],
  // Down to the tables, along the lower corridor to the library, and up its stair.
  [[AXIS + 6.6, L2, 351.4], [AXIS + 4.4, L2, 351.4], [AXIS, (L1 + L2) / 2, 351.4], [AXIS, L1, 355.9], [AXIS + 1.4, L1, 355.6], [AXIS + 1.5, L1, 353.2], [AXIS + 3.6, L1, 352.8], [AXIS + 5.6, L1, 351.7], [AXIS + 7, L1, 348.7], [645.4, L1, 348.7], [LIBRARY_DOOR.x, L1, 340], [LIBRARY_DOOR.x, L1, 316.6], [643, L1, 311.6], [634, L1, 311.6], [622, L1, 312.4], [622.2, L1, 315.7], [623.8, L1, 315.7], [632.8, L2, 315.7], [634.8, L2, 315.7]],
  // Up to the lounge.
  [[635.7, L2, 275.9], [638.9, L2, 276.15], [643.9, UPPER.land, 276.15], [643.9, UPPER.land, 274.85], [640.1, L3, 274.85], [640.2, L3, 273.2], [641.4, L3, 270], [640, L3, 266], [629, L3, 266], [623, L3, 268.4], [619.7, L3, 269.2]],
  [[AXIS - 0.01, L2, 362.2], [AXIS - 6.6, L2, 362.2], [AXIS - 6.6, L2, 348.8], [634.8, L2, 348.8]],
  [[639, L2, 275.15], [635.7, L2, 275.9]],
  [[stair, L2, 275.22], [639, L2, 275.15]],
  // West doors, through the lobby and along the corridor to the aisle.
  [[611.5, L2, 347.4], [614.4, L2, 347.4], [616, L2, 348.8], [AXIS - 6.6, L2, 348.8]],
];

/** The same aisle and stairs used by the indoor route planner, in walking order. */
export const leedsWalk = [
  { name: "Koelbel south doors", note: "Step inside and look up at the dome.", path: paths[0].slice(0, 1) },
  { name: "Atrium", note: "Turn right to follow the balcony around the open stair.", path: paths[0].slice(1, 2) },
  { name: "Café", note: "Continue past the café toward Rustandy.", path: paths[0].slice(2, 8) },
  { name: "Rustandy hall", note: "Head west through the glass doors to finish.", path: paths[0].slice(8, 15) },
  { name: "West exit", note: "You crossed Leeds. Press P twice to save a postcard.", path: [...paths[0].slice(15), [611, HALL, 269.78] as P3] },
];

/** What can be seen from each part. Everything else is skipped while the eye is there. */
const north = ["olson", "lounge", "cafe", "spine"];
const south = ["west", "hall", "undergraduate", "graduate", "atrium", "ring", "tables"];
const middle = ["library", "lower", "stairwell"];
const all = undefined;
const views = {
  south: new Set([...south, "spine", "lower", "cafe"]),
  spine: new Set([...south, ...north, "stairwell", "library"]),
  library: new Set([...middle, "spine", "tables"]),
  north: new Set([...north, "ring", "stairwell"]),
};
function sees(x: number, y: number, z: number) {
  if (x < 611 || x > 655.4 || z < 263.2 || z > 371.3) return all;
  if (z > 346 || (z > 344 && x < 622)) return y < L2 - 0.3 && x > 640.8 ? new Set([...views.south, ...middle]) : views.south;
  if (y < L2 - 0.3 && z > 293) return views.library;
  if (z > 306) return views.spine;
  return views.north;
}

export const leeds: Interior = {
  name: "Leeds School of Business",
  plan,
  parts: [{ name: "Rustandy Building", plan: [613.7, 646, 262.9, 277.2] }],
  entry: L2,
  doors: doors.map(({ spec }) => spec),
  shell: ["leeds-koelbel"],
  hollow: spaces,
  dug: [
    [609.4, 654.6, 344.6, 369.2],
    [LIB.x0, LIB.x1, LIB.z0, 339.9],
    [LIB.x2 - 3, 648, 339, 345],
    [OLSON.x0 - 0.4, OLSON.x1 + 0.4, OLSON.z0 - 0.3, OLSON.z1 + 1],
    [NECK.x0, NECK.x1, 276, 294],
  ],
  paths,
  *build({ createExtras }) {
    const builder = new Builder();
    yield* collect(builder);
    const people = createSitters(createExtras, sees);
    yield;
    return yield* assemble({
      builder,
      grid,
      light: {
        light: new URL("./tex/leeds-light.webp", import.meta.url).href,
        grid: new URL("./tex/leeds-grid.webp", import.meta.url).href,
        mirrors: new URL("./tex/leeds-mirrors.webp", import.meta.url).href,
      },
      doors,
      sees,
      extras: [people.group],
      show: people.show,
      animate: (_seconds, dt, feet) => people.update(feet, dt),
    });
  },
};
