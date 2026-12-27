import type { Extra } from "../../people/extras.ts";
import { sit } from "../../people/postures.ts";
import { glassLeaf } from "../../leeds/interior/common.ts";
import { S } from "../../leeds/interior/plan.ts";
import { assemble } from "../assemble.ts";
import { Builder } from "../build.ts";
import type { DoorSpec } from "../doors.ts";
import type { Interior } from "../interior.ts";
import { DOOR, EAST, ENTRY, FLOOR, HALL, NICHE, SOUTH, WEST, X } from "./plan.ts";
import { chairOut, collect, grid, sofaAt, tables } from "./room.ts";
import { H } from "./skins.ts";

/** Where the map puts a visitor: in the cross hall, facing the commons. */
export const hellemsEntry = { x: X, z: 119.6, yaw: Math.PI, pitch: 0.05 };
const door: DoorSpec = { x: X, y: DOOR, z: 110.3, way: "z", width: 1.68, leaves: 2, name: "Hellems main entrance" };

// The loop runs around the sofa and the tables, and back to the door it came in by.
const [aisleW, aisleE, first, middle, last] = [-167.55, -157.5, 121.2, 128.2, 135.3];

export const hellemsRooms: Interior = {
  name: "Hellems Arts and Sciences",
  // Before the near version of the hall shows its open doorway.
  near: 105,
  parts: [
    { name: "Hellems · Commons", plan: [WEST, EAST, HALL.south, NICHE + 0.2] },
    { name: "Hellems · Main entrance", plan: [HALL.ends[0], HALL.ends[1], 109, HALL.south] },
  ],
  entry: FLOOR,
  doors: [door],
  // The outside keeps a real opening for the door, and its other walls and windows cannot be seen from behind.
  shell: [],
  hollow: [],
  plan: [
    [X - 1.18, X + 1.18, 109, 110.7],
    [ENTRY.west, ENTRY.east, 110.3, 116.9],
    [HALL.ends[0], HALL.ends[1], 116.7, 122.9],
    [WEST, EAST, 122.7, SOUTH + 0.1],
    // Around the niche, in the front of the gable.
    [-166.4, -158.6, 137.1, 137.9],
  ],
  dug: [
    [ENTRY.west - 0.1, ENTRY.east + 0.1, 109.85, 116.9],
    [HALL.ends[0], HALL.ends[1], 116.4, 122.9],
    [WEST - 0.15, EAST + 0.15, 122.6, 137.65],
  ],
  paths: [
    [[X, DOOR, 109.3], [X, DOOR, ENTRY.top - 0.1], [X, FLOOR, 113.8], [X, FLOOR, first]],
    [[X, FLOOR, first], [aisleW, FLOOR, first], [aisleW, FLOOR, middle], [aisleW, FLOOR, last], [aisleE, FLOOR, last], [aisleE, FLOOR, middle], [aisleE, FLOOR, first], [X, FLOOR, first]],
    [[aisleW, FLOOR, middle], [aisleE, FLOOR, middle]],
  ],
  *build({ createExtras }) {
    const builder = new Builder();
    yield* collect(builder);
    const people: Extra[] = [
      { x: sofaAt.x - 1.1, y: FLOOR, z: sofaAt.z - 0.6, yaw: 0, seed: 411, pose: (t) => sit(t, { height: 0.45, doing: "phone" }) },
      { x: sofaAt.x + 1.2, y: FLOOR, z: sofaAt.z + 0.6, yaw: Math.PI, seed: 902, pose: (t) => sit(t, { height: 0.45, doing: "read", legs: "crossed" }) },
      { x: tables[0][0] - chairOut, y: FLOOR, z: tables[0][1] - 0.52, yaw: -Math.PI / 2, seed: 1187, pose: (t) => sit(t, { height: 0.45, doing: "talk" }) },
      { x: tables[0][0] + chairOut, y: FLOOR, z: tables[0][1] - 0.52, yaw: Math.PI / 2, seed: 633, pose: (t) => sit(t, { height: 0.45, doing: "talk" }) },
      { x: tables[3][0] + chairOut, y: FLOOR, z: tables[3][1] + 0.52, yaw: Math.PI / 2, seed: 2090, pose: (t) => sit(t, { height: 0.45, doing: "read" }) },
    ];
    const students = createExtras(people, { shadows: false });
    return yield* assemble({
      builder,
      grid,
      doors: [{ spec: door, leaf: glassLeaf(H.black, S.steel, 2.4, 0.13) }],
      light: {
        light: new URL("./tex/hellems-light.webp", import.meta.url).href,
        grid: new URL("./tex/hellems-grid.webp", import.meta.url).href,
        mirrors: new URL("./tex/hellems-mirrors.webp?no-inline", import.meta.url).href,
      },
      extras: [students.group],
      animate(_seconds, dt, feet) {
        if (Math.hypot(feet.x - X, feet.z - 124) < 45) students.update(dt);
      },
    });
  },
};
