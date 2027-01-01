import { glassLeaf } from "../../leeds/interior/common.ts";
import { S } from "../../leeds/interior/plan.ts";
import { assemble } from "../assemble.ts";
import { Builder } from "../build.ts";
import type { DoorSpec } from "../doors.ts";
import { createOpener } from "../hollow.ts";
import type { Interior, Rooms } from "../interior.ts";
import { createVisitors } from "./people.ts";
import { ANTE, CLIMB, COURT, CROSS, DOOR, EAST, F, GYM, HALL, L1, L3, LOUNGE, SPINE, STAIR, STRIP, UP, WAY } from "./plan.ts";
import { collect, grid } from "./room.ts";
import { HALLS, spaces } from "./shell.ts";

const pitch = (2 * DOOR.half) / 5;
/** Five leaves, as in the photographs. The map leads to the middle one. */
const doors: DoorSpec[] = Array.from({ length: 5 }, (_, i) => ({
  x: DOOR.x + (i - 2) * pitch, y: F, z: DOOR.z, way: "z", width: pitch - 0.07, hinge: i < 3 ? "low" : "high", swing: "both",
  name: i === 2 ? "Recreation Center, main entrance" : undefined, place: "CU Student Recreation Center",
}));

const lane = 113.75, gymLane = 126.05;
export const recCenterRooms: Interior = {
  name: "Student Recreation Center",
  parts: [
    { name: "Rec Center · Upper gym", plan: [GYM.w, GYM.e + 0.1, GYM.n - 0.1, ANTE.n] },
    { name: "Rec Center · Court hallway", plan: [ANTE.e, CROSS.e, CROSS.n, CROSS.s] },
    { name: "Rec Center · Gym entrance", plan: [LOUNGE.e, ANTE.e + 0.1, ANTE.n, ANTE.s + 0.1] },
    { name: "Rec Center · Climbing overlook", plan: [LOUNGE.w, LOUNGE.e, LOUNGE.n - 0.1, -180] },
    { name: "Rec Center · Lounge", plan: [LOUNGE.w, LOUNGE.e, LOUNGE.n, LOUNGE.s] },
    { name: "Rec Center · Arcade", plan: [STRIP.w - 0.1, STRIP.e, STRIP.n - 0.1, STRIP.s + 0.1] },
    { name: "Rec Center · Lobby", plan: [STRIP.e, HALL.e + 0.1, -114, -97] },
  ],
  entry: F,
  far: 240,
  doors,
  // The outside is a kit hall, which `shell` cannot cut. See hollow.ts.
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
    [LOUNGE.e - 0.1, ANTE.w + 0.1, WAY.lounge[0], WAY.lounge[1]],
    [LOUNGE.e - 0.1, ANTE.w + 0.1, WAY.stair[0], WAY.stair[1]],
    [ANTE.e - 0.1, CROSS.e + 0.05, CROSS.n, CROSS.s],
    [ANTE.w - 0.05, ANTE.e + 0.05, ANTE.n - 0.05, ANTE.s + 0.05],
    [WAY.gym[0], WAY.gym[1], GYM.s - 0.1, ANTE.n + 0.1],
    [GYM.w - 0.05, GYM.e + 0.05, GYM.n - 0.05, GYM.s + 0.05],
  ],
  dug: [
    [104.2, 109.2, STRIP.s, -98.3],
    [STRIP.w, EAST, STRIP.n - 0.8, STRIP.s],
    [110.7, EAST, STRIP.s, -99],
    [HALL.w, HALL.e, HALL.n, HALL.s],
    [SPINE.w, SPINE.e, SPINE.n, SPINE.s],
    [LOUNGE.w, LOUNGE.e, LOUNGE.n, LOUNGE.s],
    [CLIMB.w, CLIMB.e, CLIMB.n, CLIMB.s],
    [ANTE.e, CROSS.e, CROSS.n, CROSS.s],
    [LOUNGE.e, ANTE.e, ANTE.n, ANTE.s],
    [WAY.gym[0], WAY.gym[1], GYM.s, ANTE.n],
    [GYM.w, GYM.e, GYM.n, GYM.s],
  ],
  paths: [
    // In at the middle door, round the desk, through the gates and straight north to the overlook.
    [[DOOR.x, F, -97.4], [DOOR.x, F, -101.8], [111, F, -104.4], [112.1, F, -106.6], [112.1, F, -110], [lane, F, -113], [lane, F, -154], [115.4, F, -157], [115.4, F, -183.6]],
    // From the lounge past the cardio machines into the gym, and along the middle of its courts to the far end.
    [[115.4, F, -168.45], [gymLane, F, -168.45], [gymLane, F, -190.4], [COURT.between[0], F, COURT.z], [COURT.between[1], F, COURT.z], [184.2, F, COURT.z]],
    // Left up the stairs, right along the hall from the gym entrance.
    [[gymLane, F, UP.z], [UP.x + 0.4, F, UP.z], [UP.x - (UP.steps - 1) * UP.run, L3, UP.z], [UP.west + 1, L3, UP.z]],
    [[gymLane, F, -183.5], [CROSS.e - 1, F, -183.5]],
    // Up to the glass, between two courts.
    [[COURT.between[1], F, COURT.z], [COURT.between[1], F, -214.4]],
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
    const open = createOpener(() => rooms?.group.parent ?? null, HALLS, spaces);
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
