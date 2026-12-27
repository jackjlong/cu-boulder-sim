import { glassLeaf } from "../../leeds/interior/common.ts";
import { S } from "../../leeds/interior/plan.ts";
import { assemble } from "../assemble.ts";
import { Builder } from "../build.ts";
import type { DoorSpec } from "../doors.ts";
import type { Interior, Rooms } from "../interior.ts";
import { createVisitors } from "./people.ts";
import { CLIMB, DOOR, EAST, F, HALL, L1, LOUNGE, SPINE, STAIR, STRIP } from "./plan.ts";
import { collect, grid } from "./room.ts";
import { createOpener } from "./shell.ts";

const pitch = (2 * DOOR.half) / 5;
/** Five leaves, as in the photographs. The map leads to the middle one. */
const doors: DoorSpec[] = Array.from({ length: 5 }, (_, i) => ({
  x: DOOR.x + (i - 2) * pitch, y: F, z: DOOR.z, way: "z", width: pitch - 0.07, hinge: i < 3 ? "low" : "high", swing: "both",
  name: i === 2 ? "Recreation Center, main entrance" : undefined, place: "CU Student Recreation Center",
}));

const lane = 113.75;
export const recCenterRooms: Interior = {
  name: "Student Recreation Center",
  parts: [
    { name: "Rec Center · Climbing overlook", plan: [LOUNGE.w, LOUNGE.e, LOUNGE.n - 0.1, -180] },
    { name: "Rec Center · Lounge", plan: [LOUNGE.w, LOUNGE.e, LOUNGE.n, LOUNGE.s] },
    { name: "Rec Center · Arcade", plan: [STRIP.w - 0.1, STRIP.e, STRIP.n - 0.1, STRIP.s + 0.1] },
    { name: "Rec Center · Lobby", plan: [STRIP.e, HALL.e + 0.1, -114, -97] },
  ],
  entry: F,
  far: 240,
  doors,
  // The outside is a kit hall, which `shell` cannot cut. See shell.ts.
  shell: [],
  hollow: [],
  plan: [
    [DOOR.x - DOOR.half + 0.01, DOOR.x + DOOR.half - 0.01, -98.3, -97.1],
    [104.2, 109.2, STRIP.s - 0.1, -98.2],
    [STRIP.e - 0.1, EAST + 0.05, HALL.s - 0.1, STRIP.s],
    [110.7, EAST + 0.05, STRIP.s - 0.1, -98.95],
    [STRIP.w - 0.05, STRIP.e, STRIP.n - 0.05, STRIP.s + 0.05],
    [HALL.w - 0.05, 111.4, HALL.n - 0.05, HALL.s],
    [111.4, HALL.e + 0.05, HALL.n - 0.05, HALL.s],
    [SPINE.w - 0.05, SPINE.e + 0.05, SPINE.n - 0.05, SPINE.s],
    [LOUNGE.w - 0.05, LOUNGE.e + 0.05, LOUNGE.n, LOUNGE.s],
    [CLIMB.w, CLIMB.e, CLIMB.n, CLIMB.s],
  ],
  dug: [
    [104.2, 109.2, STRIP.s, -98.3],
    [STRIP.w, EAST, STRIP.n - 0.8, STRIP.s],
    [110.7, EAST, STRIP.s, -99],
    [HALL.w, HALL.e, HALL.n, HALL.s],
    [SPINE.w, SPINE.e, SPINE.n, SPINE.s],
    [LOUNGE.w, LOUNGE.e, LOUNGE.n, LOUNGE.s],
    [CLIMB.w, CLIMB.e, CLIMB.n, CLIMB.s],
  ],
  paths: [
    // In at the middle door, round the desk, through the gates and straight north to the overlook.
    [[DOOR.x, F, -97.4], [DOOR.x, F, -101.8], [111, F, -104.4], [112.1, F, -106.6], [112.1, F, -110], [lane, F, -113], [lane, F, -154], [115.4, F, -157], [115.4, F, -183.6]],
    // The arcade.
    [[DOOR.x, F, -101.8], [103.4, F, -102.7], [101.6, F, -104.8], [90.6, F, -104.8]],
    // Down the stair.
    [[112.1, F, -110], [STAIR.x, F, -113.2], [STAIR.x, L1, -121], [107, L1, -123.5]],
    // The cardio floor.
    [[112.1, F, -110], [109.2, F, -113.3], [102.9, F, -114.6], [100.2, F, -117.6], [100.2, F, -132]],
  ],
  *build({ createExtras }) {
    const builder = new Builder();
    yield* collect(builder);
    const visitors = createVisitors(createExtras);
    yield;
    let rooms: Rooms | undefined;
    const open = createOpener(() => rooms?.group.parent ?? null);
    rooms = yield* assemble({
      builder,
      grid,
      doors: doors.map((spec) => ({ spec, leaf: glassLeaf(S.frameBlack, S.steel, DOOR.leaf, 0.085) })),
      light: {
        light: new URL("./tex/rec-light.webp", import.meta.url).href,
        grid: new URL("./tex/rec-grid.webp", import.meta.url).href,
        mirrors: new URL("./tex/rec-mirrors.webp?no-inline", import.meta.url).href,
      },
      extras: [visitors.group],
      show: open,
      animate: (_seconds, dt, feet) => visitors.update(feet, dt),
    });
    return rooms;
  },
};
