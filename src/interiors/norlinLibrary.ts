import { sit } from "../people/postures.ts";
import type { Extra } from "../people/extras.ts";
import { glassLeaf } from "../leeds/interior/common.ts";
import { S } from "../leeds/interior/plan.ts";
import { assemble } from "./assemble.ts";
import { Builder } from "./build.ts";
import type { P3 } from "./collider.ts";
import type { DoorSpec } from "./doors.ts";
import type { Interior } from "./interior.ts";
import { Piece } from "./parts.ts";
import { collect, CX, DOOR, grid, LOUNGE, MID, NORTH, R, SEAT, SOUTH, TABLES, WEST, Y } from "./norlin/room.ts";

/** Where a jump from the map lands: just inside the doors, looking down the room to the bay. */
export const norlinEntry = { x: -20.9, z: MID, yaw: -Math.PI / 2, pitch: 0.02 };

const door: DoorSpec = { x: -22.66, y: Y, z: MID, way: "x", width: 2 * DOOR.half - 0.04, leaves: 2, name: "Norlin Library west entrance" };
/** Two bronze rails cross the glass of each leaf, as in the photographs of the west front. */
const leaf = (b: Builder, width: number) => {
  glassLeaf(S.frameBlack, S.steel, DOOR.high - 0.02, 0.09)(b, width);
  for (const y of [1.0, 1.74]) new Piece(b, 0, 0, 0).box(S.frameBlack, 0.09, width - 0.09, y, y + 0.055, -0.02, 0.02, "we");
};

const p = (x: number, d: number): P3 => [x, Y, MID + d];
const past = LOUNGE.x - 3.2, beyond = LOUNGE.x + 3.2;

export const norlinLibrary: Interior = {
  name: "Norlin Library",
  parts: [
    { name: "Norlin Library · Study tables", plan: [-9.6, CX + R, NORTH, SOUTH] },
    { name: "Norlin Library · West reading room", plan: [WEST, -9.6, NORTH, SOUTH] },
  ],
  // The outside draws an open doorway once its close version shows, about 125 m out. The leaves must be there by then.
  near: 140,
  far: 170,
  plan: [
    // From the porch through the doors.
    [-23.95, WEST + 0.5, MID - 1.14, MID + 1.14],
    [WEST - 0.1, CX, NORTH - 0.1, SOUTH + 0.1],
    // The bay runs under the block behind the 1939 building, which has an outline of its own.
    [CX, 3.1, NORTH - 0.1, SOUTH + 0.1],
    [3.1, CX + R + 0.1, MID - 9.2, MID + 9.2],
  ],
  entry: Y,
  // Only the west doors open. The east doors stay on the map as places outside.
  partial: true,
  doors: [door],
  // The doorway is left open in halls/norlin.ts, whose model is rebuilt as you come and go. There is nothing to cut.
  shell: [],
  hollow: [],
  paths: [
    [p(-23.9, 0), p(-20.4, 0), p(past - 0.5, 0), p(past, 3.2), p(beyond, 3.2), p(beyond + 1.2, 0), p(5.2, 0)],
    [p(past - 0.5, 0), p(past, -3.2), p(beyond, -3.2), p(beyond + 1.2, 0)],
    // To the lift and security, and to the study rooms.
    [p(-20.4, 0), p(-20.4, -5.9), p(-16, -9.2), p(-8.8, -9.2)],
    [p(-20.4, 0), p(-20.4, 6.9), p(-12.6, 7.2)],
  ],
  *build({ createExtras }) {
    const builder = new Builder();
    yield* collect(builder);
    const people: Extra[] = ([
      [0, 0.72, 1, 412, "read"], [1, -0.72, 1, 2207, "talk"], [1, -0.72, -1, 918, "talk"], [2, -0.72, -1, 3051, "read"], [3, 0.72, -1, 677, "read"],
    ] as const).map(([table, d, side, seed, doing]) => ({
      x: TABLES[table][0] + d, y: Y, z: TABLES[table][1] + side * SEAT, yaw: side > 0 ? 0 : Math.PI, seed,
      pose: (t) => sit(t, { height: 0.455, doing, legs: seed === 918 ? "crossed" : "even" }),
    }));
    const readers = createExtras(people, { shadows: false });
    const rooms = yield* assemble({
      builder,
      grid,
      doors: [{ spec: door, leaf }],
      light: {
        light: new URL("./norlin/tex/norlin-light.webp", import.meta.url).href,
        grid: new URL("./norlin/tex/norlin-grid.webp", import.meta.url).href,
        mirrors: new URL("./norlin/tex/norlin-mirrors.webp?no-inline", import.meta.url).href,
      },
      extras: [readers.group],
      // Nobody outside can see the tables, so the readers rest until someone is at the doors.
      show: (x) => { readers.group.visible = x > -45; },
      animate(_seconds, dt, feet) {
        if (feet.x > -32 && feet.x < CX + R && feet.z > NORTH - 5 && feet.z < SOUTH + 5) readers.update(dt);
      },
    });
    return {
      ...rooms,
      prompt: (x) => (x > WEST && x < past ? "Study tables and the old bay window are past the lounge" : undefined),
    };
  },
};
