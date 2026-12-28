import { Group, Matrix4, Mesh, MeshStandardNodeMaterial, type Material } from "three/webgpu";
import { uniform, vec3 } from "three/tsl";
import { createCast } from "../people/cast.ts";
import { onBack } from "../rides/jetpackModel.ts";
import { lookOf, wornStyle } from "../screens/studentStudio.ts";
import { createMounts, tip } from "../together/mounts.ts";
import type { Moment } from "../together/wire.ts";
import { screenDoor } from "../worlds/boulder/main-campus/landscape/clearView.ts";
import { along, type Run } from "./runs.ts";

// The player's best run, seen through: the same student on the same ride, a little gold. It is built when there is first a
// run to race against, out of the parts that draw other players.

/** Metres from the player over which it fades, so that it is never in the way. */
const FADE = 7;

export function createGhost() {
  const group = new Group();
  group.name = "ghost";
  const share = uniform(0);
  const mask = screenDoor.lessThan(share);
  const cloth = new MeshStandardNodeMaterial({ name: "ghost", vertexColors: true, roughness: 0.6 });
  cloth.maskNode = mask as never;
  cloth.emissiveNode = vec3(0.16, 0.1, 0.02) as never;

  const look = lookOf(wornStyle());
  const cast = createCast({ capacity: 1, builds: [look.build], details: [0], mask, shadowsTo: -1 });
  cast.dress(0, look);
  const mounts = createMounts(1);
  mounts.group.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    part.castShadow = false;
    const { vertexColors, transparent } = part.material as Material;
    if (vertexColors) part.material = cloth;
    else if (!transparent) part.visible = false;
  });
  group.add(cast.group, mounts.group);

  const back = new Matrix4(),
    place = new Matrix4();
  let rider: ReturnType<typeof mounts.rider>,
    seconds = 0;

  return {
    group,
    begin(run: Run) {
      rider = mounts.rider(run.mode);
      seconds = 0;
    },
    /** Where it was at this time, for a player who is at `you`. */
    update(run: Run | undefined, ms: number, dt: number, you: { x: number; y: number; z: number }) {
      group.visible = false;
      if (!run) return;
      seconds += dt;
      const p = along(run, ms),
        away = Math.hypot(p.x - you.x, p.y - you.y, p.z - you.z);
      share.value = 0.5 * Math.min(1, Math.max(0, away - 1) / FADE) * Math.min(1, Math.max(0, 1 - (ms - run.ms) / 1000));
      const steer = run.mode === "bike" ? p.turn / Math.max(2, p.speed) : -p.turn / 2;
      const m: Moment = { ...p, steer: Math.max(-1, Math.min(1, steer)), power: run.mode === "jetpack" ? 0.75 : 0, jump: 0, mode: run.mode, doing: "nothing" };
      mounts.start();
      const seat = rider?.(m, dt, seconds, 9);
      if (seat) {
        const pose = tip(seat.pose(), seat),
          [x, y, z] = [p.x + Math.sin(p.yaw) * seat.back, p.y + seat.up, p.z + Math.cos(p.yaw) * seat.back];
        cast.stand(0, x, y, z, p.yaw);
        cast.pose(0, pose);
        cast.show([[[0]]]);
        if (run.mode === "jetpack") mounts.wear("jetpack", place.makeRotationY(p.yaw).setPosition(x, y, z).multiply(onBack(pose, back)));
        group.visible = share.value > 0.04;
      }
      mounts.finish();
    },
  };
}
export type Ghost = ReturnType<typeof createGhost>;
