import { hints } from "../../screens/hintArea.ts";
import { assemble } from "../assemble.ts";
import { Builder } from "../build.ts";
import type { DoorSpec } from "../doors.ts";
import type { Interior } from "../interior.ts";
import { DOOR, FLOOR, paths, ROOM as R, WELL } from "./plan.ts";
import { collect, grid, serviceLeaf } from "./room.ts";
import { createShow } from "./show.ts";

/** At the foot of the steps, looking down the aisle at the show and the podium. */
export const chapterRoomEntry = { x: -695.2, z: DOOR.z, yaw: -Math.PI / 2, pitch: 0.02 };
// It has a name of its own on the map, so that Sigma Nu itself is still reached by the front walk.
const door: DoorSpec = { x: DOOR.x, y: DOOR.y, z: DOOR.z, way: "x", width: DOOR.wide, name: "Sigma Nu, west service door" };

export const chapterRoom: Interior = {
  name: "Sigma Nu · Chapter Room",
  entry: FLOOR,
  doors: [door],
  shell: [], hollow: [],
  plan: [
    [-701.25, WELL.w + 0.1, DOOR.z - 0.6, DOOR.z + 0.6],
    [WELL.w, WELL.e + 0.1, WELL.n, WELL.s],
    [R.w, R.e, R.n, R.s],
  ],
  dug: [
    [-700.56, WELL.e, WELL.n, WELL.s],
    [R.w - 0.05, R.e + 0.05, R.n - 0.05, R.s + 0.05],
  ],
  paths,
  *build({ createExtras }) {
    const builder = new Builder();
    yield* collect(builder);
    const show = createShow(createExtras);
    yield;
    const rooms = yield* assemble({
      builder,
      grid,
      doors: [{ spec: door, leaf: serviceLeaf }],
      light: {
        light: new URL("./tex/sigma-nu-light.webp", import.meta.url).href,
        grid: new URL("./tex/sigma-nu-grid.webp", import.meta.url).href,
        mirrors: new URL("./tex/sigma-nu-mirrors.webp?no-inline", import.meta.url).href,
      },
      extras: [show.group],
      animate(_seconds, dt, feet) {
        // The room has no clear window, so nobody sees the show from farther off.
        const near = feet.x > -712 && feet.x < R.e + 4 && feet.z > R.n - 8 && feet.z < R.s + 8;
        show.group.visible = near;
        if (near) show.update(dt);
      },
    });
    const watching = (x: number) => x > -694.5;
    return {
      ...rooms,
      prompt: (x) => (watching(x) ? undefined : "Watch the pledge night pancake ballet by the podium"),
      action: (x) =>
        watching(x) && !show.cheering
          ? { does: "Cheer for the pancake ballet", run: () => { show.applaud(); hints.notice("The crowd goes wild. Somebody is still half a beat late.", 4); } }
          : undefined,
    };
  },
};
