import { Group, InstancedMesh, Matrix4, Mesh, MeshStandardNodeMaterial, Object3D, type Material } from "three/webgpu";
import { uniform, vec3 } from "three/tsl";
import { createCast } from "../people/cast.ts";
import type { Pose as Body } from "../people/skeleton.ts";
import { createLegs, rock } from "../rides/bike.ts";
import { createBikeModel } from "../rides/bikeModel.ts";
import { createJetpackModel, onBack } from "../rides/jetpackModel.ts";
import { hang, onBike, onJetpack } from "../rides/pose.ts";
import { lookOf, wornStyle } from "../screens/studentStudio.ts";
import { createMounts, tip } from "../together/mounts.ts";
import type { Moment } from "../together/wire.ts";
import { screenDoor } from "../worlds/boulder/main-campus/landscape/clearView.ts";
import { along, type Run } from "./runs.ts";

// The player's best run, seen through: the same student on the same ride, a little gold. It is built when there is first a
// run to race against.

/** Metres from the player at which it starts to fade, so that it is never in the way. */
const FADE = 7;

export function createGhost() {
  const group = new Group();
  group.name = "ghost";
  group.visible = false;
  const share = uniform(0);
  const mask = screenDoor.lessThan(share);
  const cloth = new MeshStandardNodeMaterial({ name: "ghost", vertexColors: true, roughness: 0.6 });
  cloth.maskNode = mask as never;
  cloth.emissiveNode = vec3(0.16, 0.1, 0.02) as never;
  /** Everything on a ride sees through, except what glows already. */
  const pale = (model: Object3D) => {
    model.traverse((part) => {
      if (!(part instanceof Mesh)) return;
      part.castShadow = false;
      const { vertexColors, transparent } = part.material as Material;
      if (vertexColors) part.material = cloth;
      else if (!transparent) part.visible = false;
    });
    return model;
  };

  const look = lookOf(wornStyle());
  const cast = createCast({ capacity: 1, builds: [look.build], details: [0], mask, shadowsTo: -1 });
  cast.dress(0, look);
  const mounts = createMounts(1);
  group.add(cast.group, pale(mounts.group));
  const bike = createBikeModel().create();
  const pack = createJetpackModel().create();
  const legs = createLegs();
  bike.group.rotation.order = "YXZ";
  pack.group.matrixAutoUpdate = false;
  group.add(pale(bike.group), pack.group);
  pack.group.traverse((part) => part instanceof Mesh && part.material.vertexColors && ((part.material = cloth), (part.castShadow = false)));

  const body = new Object3D(),
    chest = new Matrix4();
  let rider: ReturnType<typeof mounts.rider>,
    seconds = 0;
  function stand(pose: Body, m: Pick<Moment, "yaw" | "pitch" | "lean">, x: number, y: number, z: number) {
    cast.stand(0, x, y, z, m.yaw);
    cast.pose(0, tip(pose, m.pitch, m.lean));
  }

  return {
    group,
    begin(run: Run) {
      rider = mounts.rider(run.mode);
      seconds = 0;
      bike.group.visible = run.mode === "bike";
      pack.group.visible = run.mode === "jetpack";
    },
    /** Where it was at this time, for a player who is at `you`. */
    update(run: Run | undefined, ms: number, dt: number, you: { x: number; y: number; z: number }) {
      group.visible = !!run;
      if (!run) return;
      seconds += dt;
      const p = along(run, ms);
      const late = Math.max(0, ms - run.ms) / 1000;
      share.value = 0.5 * Math.min(1, Math.max(0, Math.hypot(p.x - you.x, p.y - you.y, p.z - you.z) - 1) / FADE) * Math.max(0, 1 - late);
      const steer = Math.max(-1, Math.min(1, -p.turn / 2));
      const m: Moment = { ...p, steer, power: 0, jump: 0, mode: run.mode, doing: "nothing" };
      mounts.start();
      if (run.mode === "bike") {
        legs.update(dt, p.speed);
        const lean = p.lean + rock(legs.legs),
          turned = Math.max(-0.4, Math.min(0.4, p.turn / Math.max(2, p.speed)));
        bike.group.position.set(p.x, p.y, p.z);
        bike.group.rotation.set(p.pitch, p.yaw, lean);
        bike.set({ ...legs.legs, steer: turned });
        stand(onBike({ ...legs.legs, steer: turned, speed: p.speed }), { ...p, lean }, p.x, p.y, p.z);
      } else if (run.mode === "jetpack") {
        const thrust = 0.75,
          flight = { ...p, steer, thrust };
        const pose = onJetpack(seconds, flight);
        hang(body, flight);
        body.updateMatrixWorld();
        pack.group.matrix.copy(body.matrixWorld).multiply(onBack(pose, chest));
        pack.group.matrixWorldNeedsUpdate = true;
        pack.set({ thrust, t: seconds });
        stand(pose, p, body.position.x, body.position.y, body.position.z);
      } else {
        const seat = rider?.(m, dt, seconds);
        if (seat) stand(seat.pose(), { ...p, pitch: seat.pitch, lean: seat.lean }, p.x + Math.sin(p.yaw) * seat.back, p.y + seat.up, p.z + Math.cos(p.yaw) * seat.back);
      }
      mounts.finish();
      cast.show([[[0]]]);
    },
  };
}
export type Ghost = ReturnType<typeof createGhost>;
