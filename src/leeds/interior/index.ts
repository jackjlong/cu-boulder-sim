import { assemble } from "../../interiors/assemble.ts";
import { Builder } from "../../interiors/build.ts";
import type { P3 } from "../../interiors/collider.ts";
import type { DoorSpec } from "../../interiors/doors.ts";
import type { Interior, Plan, Space } from "../../interiors/interior.ts";
import type { GridBox } from "../../interiors/surface.ts";
import { atrium, RING, SPINE, TABLES } from "./atrium.ts";
import { CAFE, cafe, NECK } from "./cafe.ts";
import { glassLeaf } from "./common.ts";
import { entryHall } from "./hall.ts";
import { LIB, library, LIBRARY_DOOR, lowerCorridor, LOWER, spine, VOID } from "./library.ts";
import { DOOR, LIGHTS, OLSON, olson } from "./olson.ts";
import { AXIS, CEILING, DOME_Z, HALL, L1, L2, L3, S } from "./plan.ts";

/** The light grid covers every room that is walked in, up to the lounge ceiling. */
export const grid: GridBox = { min: [607, -13.4, 262.2], cells: [58, 19, 134], step: 0.85 };

const black = glassLeaf(S.frameBlack, S.steel);
const wood = glassLeaf(S.mapleUp, S.steel, 2.15);
const doors: { spec: DoorSpec; leaf: ReturnType<typeof glassLeaf> }[] = [
  { spec: { x: AXIS - 0.9, y: L2, z: 371.42, width: 1.76, way: "z", leaves: 2, name: "Koelbel Building, south doors" }, leaf: glassLeaf(S.frameBlack, S.steel, 2.34) },
  { spec: { x: AXIS + 0.9, y: L2, z: 371.42, width: 1.76, way: "z", leaves: 2 }, leaf: glassLeaf(S.frameBlack, S.steel, 2.34) },
  { spec: { x: LIBRARY_DOOR.x, y: L1, z: LIBRARY_DOOR.z, width: 1, way: "z", hinge: "high" }, leaf: wood },
  ...[OLSON.x0 - 0.2, OLSON.x1 + 0.2].flatMap((x, side) =>
    DOOR.leaves.map((z, i) => ({
      spec: { x, y: HALL, z, width: DOOR.wide, way: "x" as const, hinge: i ? ("high" as const) : ("low" as const), name: i ? undefined : side ? "Rustandy Building, east doors" : "Rustandy Building, west doors" },
      leaf: black,
    })),
  ),
];

/** Collect every surface. The baker calls this too, so it must not touch the page. */
export function* collect(b: Builder): Generator<void, void> {
  for (const part of [entryHall, atrium, lowerCorridor, spine, library, cafe, olson]) {
    part(b);
    yield;
  }
}

const room = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Space => [x0, x1, y0, y1, z0, z1];
const top2 = L2 + CEILING;
const spaces: Space[] = [
  // Entry hall, suites and doors.
  room(AXIS - 9, AXIS + 9, L2 - 0.05, top2 + 0.3, 361, 371.1),
  room(AXIS - 1.8, AXIS + 1.8, L2 - 0.05, top2, 371, 372.3),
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
  room(VOID.x0 - 0.05, SPINE.x0, L1 + 3, top2 + 0.05, 310.5, VOID.z1 + 0.05),
  room(SPINE.x0 - 0.05, SPINE.x1 + 0.05, L2 - 0.1, top2 + 0.05, 305.9, 347.3),
  // Cafe, neck and Rustandy.
  room(CAFE.x0 - 0.05, CAFE.x1 + 0.05, L2 - 0.1, top2 + 0.4, CAFE.z0 - 0.05, CAFE.z1 + 0.05),
  room(NECK.x0 - 0.05, NECK.x1 + 0.05, L2 - 0.1, top2 + 0.4, 276.9, CAFE.z0),
  room(OLSON.x0 - 0.05, OLSON.x1 + 0.05, HALL - 0.1, 3.3, OLSON.z0 - 0.05, OLSON.z1 + 0.05),
  // Windows and doors through the walls of Rustandy.
  room(623.95, 632.55, -8.8, -5.35, 262.6, OLSON.z0),
  room(633.95, 638.05, -8.8, -5.35, 262.6, OLSON.z0),
  ...[[612.2, OLSON.x0], [OLSON.x1, 645.8]].flatMap(([x0, x1]) => [
    room(x0, x1, HALL - 0.02, HALL + DOOR.high, DOOR.z0, DOOR.z1),
    room(x0, x1, HALL + 0.6, HALL + 4.3, 265.45, 266.95),
    room(x0, x1, HALL + 0.6, HALL + 4.3, 274.65, 276.15),
    ...LIGHTS.map(([a, c]) => room(x0, x1, -4.2, x0 < 620 ? 2.95 : -1.3, a - 0.03, c + 0.03)),
  ]),
  // High library windows.
  ...[[295.95, 296.85], [298.95, 299.85], [302.2, 306.2], [308.65, 309.55], [311.75, 312.65]].map(([a, c]) => room(LIB.x1, 653.4, -10.35, -8.75, a, c)),
];

const plan: Plan[] = [
  [AXIS - 1.9, AXIS + 1.9, 370, 372.2],
  [AXIS - 9, AXIS + 9, 346.3, 371.1],
  [LOWER.x0 - 3, LOWER.x1 + 0.1, LOWER.z0 - 0.4, 351.1],
  [LIB.x0 - 0.1, LIB.x1 + 0.1, LIB.z0 - 0.1, LIB.z1 + 0.1],
  [LIB.x0 - 0.1, LIB.x2 + 0.1, LIB.z1, LIB.z2 + 0.1],
  [SPINE.x0 - 0.1, SPINE.x1 + 0.1, 305.9, 347.3],
  [CAFE.x0, CAFE.x1, CAFE.z0, CAFE.z1 + 0.1],
  [NECK.x0, NECK.x1, 276.9, CAFE.z0],
  [OLSON.x0, OLSON.x1, OLSON.z0, OLSON.z1 + 0.1],
  [612.1, OLSON.x0, DOOR.z0, DOOR.z1],
  [OLSON.x1, 645.9, DOOR.z0, DOOR.z1],
];

const lane = 635.75;
const stair = 640;
const paths: P3[][] = [
  // South doors, round the well, north to the cafe, down to the hall and out.
  [[AXIS, L2, 372], [AXIS, L2, 362.2], [AXIS + 6.6, L2, 362.2], [AXIS + 6.6, L2, 348.8], [634.8, L2, 348.8], [634.8, L2, 306], [lane, L2, 304.6], [lane, L2, 289.6], [636.4, L2, 288.2], [636.4, L2, 279], [635.7, L2, 277.6], [635.7, L2, 275.5], [639, L2, 275.05], [639, HALL, 271.4], [637.5, HALL, 270], [613, HALL, 269.78]],
  [[637.5, HALL, 270], [645.4, HALL, 269.78]],
  // Main stair.
  [[AXIS, L2, 362.2], [AXIS, L2, 360.3], [AXIS, L3, 350.6], [AXIS, L3, 349]],
  // Down to the tables, along the lower corridor to the library, and up its stair.
  [[AXIS + 6.6, L2, 351.4], [AXIS + 4.4, L2, 351.4], [AXIS, (L1 + L2) / 2, 351.4], [AXIS, L1, 355.6], [AXIS + 0.6, L1, 356.4], [AXIS + 5.6, L1, 351.6], [AXIS + 7, L1, 348.7], [645.4, L1, 348.7], [LIBRARY_DOOR.x, L1, 340], [LIBRARY_DOOR.x, L1, 316.6], [643, L1, 311.6], [634, L1, 311.6], [622, L1, 312.4], [622.2, L1, 315.7], [623.8, L1, 315.7], [632.8, L2, 315.7], [634.8, L2, 315.7]],
  // Up to the lounge.
  [[635.7, L2, 275.9], [637.6, L2, 276.15], [643.9, L3, 276.15], [644, L3, 274.6], [641.4, L3, 270], [640, L3, 266], [629, L3, 266], [623, L3, 268.4], [618, L3, 269]],
  [[AXIS - 0.01, L2, 362.2], [AXIS - 6.6, L2, 362.2], [AXIS - 6.6, L2, 348.8], [634.8, L2, 348.8]],
  [[639, L2, 275.05], [635.7, L2, 275.9]],
  [[stair, L2, 275.05], [639, L2, 275.05]],
];

/** What can be seen from each part. Everything else is skipped while the eye is there. */
const north = ["olson", "lounge", "cafe", "spine"];
const south = ["hall", "undergraduate", "graduate", "atrium", "ring", "tables"];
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
  if (z > 346) return y < L2 - 0.3 && x > 640.8 ? new Set([...views.south, ...middle]) : views.south;
  if (y < L2 - 0.3 && z > 293) return views.library;
  if (z > 306) return views.spine;
  return views.north;
}

export const leeds: Interior = {
  name: "Leeds School of Business",
  plan,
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
  *build() {
    const builder = new Builder();
    yield* collect(builder);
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
    });
  },
};
