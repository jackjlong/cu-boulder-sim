import { InstancedMesh, Group, Mesh, type Object3D } from "three";
import { bone, mul, spin, turn, type Pose } from "../people/skeleton.ts";
import { stand } from "../people/postures.ts";
import { createBoardModel, deckHeight } from "../rides/boardModel.ts";
import { board as hover } from "../rides/hoverboard.ts";
import type { Rides } from "../rides/index.ts";
import { footing, onBoard, onScooter, onSkateboard } from "../rides/pose.ts";
import { scooter as pedal } from "../rides/scooter.ts";
import { createScooterModel, footrest } from "../rides/scooterModel.ts";
import { createSkateboard, skate, tricks, type Trick } from "../rides/skateboard.ts";
import { createSkateboardModel } from "../rides/skateboardModel.ts";
import type { Mode, Moment } from "./wire.ts";

// What other players ride. To add a ride, add its line to `mounts`.

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const isTrick = (doing: string): doing is Trick => doing in tricks;

/** The player's own ride, as the others are told. Every ride uses the same names for the same things. */
export function ownRide(state: Rides["state"]): (Partial<Moment> & { mode: Mode }) | undefined {
  const { mode, trick } = state;
  if (!mode) return;
  if (mode === "bus") return { mode };
  const { x, y, z, yaw, speed, pitch, lean } = state[mode];
  const s = { mode, x, y, z, yaw, speed, pitch, lean };
  if (mode === "board") return { ...s, steer: clamp(-state.board.turn / 2, -1, 1) };
  if (mode === "scooter") return { ...s, steer: state.scooter.steer, power: state.scooter.braking ? -1 : 0 };
  const { steer, push, braking, balancing } = state.skateboard;
  return { ...s, steer, power: braking ? -1 : push > 0 ? 1 : 0, doing: trick ?? (balancing ? "manual" : "nothing") };
}

/** Where a rider's soles are over the ride, how the body tilts with it, and how it is held. */
export type Seat = { pose(): Pose; up: number; back: number; pitch: number; lean: number };
/** `m` is one rider now, and `seconds` a clock of their own. The model is put where that ride is. */
type Rider = (m: Moment, dt: number, seconds: number) => Seat;
type Mount = { model: Object3D; rider(): Rider };

/** Stand the model where the ride is. */
function settle(model: Object3D, m: Moment) {
  model.rotation.order = "YXZ";
  model.position.set(m.x, m.y, m.z);
  model.rotation.set(m.pitch, m.yaw, m.lean);
}

const mounts: Partial<Record<Mode, () => Mount>> = {
  board() {
    const { group, setPower } = createBoardModel();
    setPower(0.6);
    return {
      model: group,
      rider: () => (m, _dt, t) => {
        settle(group, m);
        const fast = Math.min(1, Math.abs(m.speed) / hover.boost);
        return { pose: () => onBoard({ t, steer: m.steer, crouch: 0.25 + 0.4 * fast + Math.min(0.3, Math.abs(m.lean) * 0.6) }), up: deckHeight, back: 0, pitch: m.pitch, lean: m.lean * 0.85 };
      },
    };
  },
  scooter() {
    const { group, setSteer, setParked } = createScooterModel().create();
    setParked(false);
    return {
      model: group,
      rider: () => (m, _dt, t) => {
        settle(group, m);
        setSteer(m.steer);
        return { pose: () => onScooter(t, m.steer, clamp((m.speed / pedal.fast) * 0.25 + (m.power < 0 ? 0.3 : 0), 0, 1)), up: footrest, back: footing, pitch: m.pitch, lean: m.lean };
      },
    };
  },
  skateboard() {
    const { group, pose } = createSkateboardModel();
    return {
      model: group,
      rider() {
        // A board of their own on a level floor, ridden with the same feet. It gives the pushes, tricks and landings, and
        // the place comes from the news.
        const own = createSkateboard({ rings: [], nearTrunks: [], elevationAt: () => 0 });
        own.place(900, 300, 0);
        let doing: Moment["doing"] = "nothing";
        return (m, dt) => {
          if (Math.hypot(own.state.x - 900, own.state.z - 300) > 700 && !own.state.airborne) own.place(900, 300, 0);
          if (m.doing !== doing && isTrick(m.doing) && !own.state.airborne) own.hop(m.doing);
          doing = m.doing;
          own.update(dt, { go: Math.sign(m.power), steer: 0, fast: m.speed > skate.cruise + 0.3, lift: 0, manual: doing === "manual" });
          const s = { ...own.state, x: m.x, y: m.y + own.state.y, z: m.z, yaw: m.yaw, speed: m.speed, pitch: m.pitch, lean: m.lean, steer: m.steer, load: Math.min(1, Math.abs(m.lean) * 1.6) };
          pose(s);
          return { pose: () => onSkateboard(s), up: group.position.y - m.y, back: 0, pitch: s.pitch + 0.35 * s.pop + s.tilt, lean: s.lean * 0.65 + s.wobble * 0.5 };
        };
      },
    };
  },
};

/** Draws one posed model many times. Parts of the same shape, such as four wheels, share a draw. */
function createFlock(model: Object3D, most: number) {
  const group = new Group(),
    kinds = new Map<string, { parts: Mesh[]; mesh: InstancedMesh }>();
  model.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    const key = part.geometry.uuid + part.material.uuid,
      kind = kinds.get(key);
    if (kind) return void kind.parts.push(part);
    kinds.set(key, { parts: [part], mesh: part as never });
  });
  for (const kind of kinds.values()) {
    const [{ geometry, material, castShadow, receiveShadow }] = kind.parts;
    kind.mesh = Object.assign(new InstancedMesh(geometry, material, most * kind.parts.length), { castShadow, receiveShadow, frustumCulled: false, count: 0 });
    group.add(kind.mesh);
  }
  let used = 0;
  return {
    group,
    start: () => void (used = 0),
    /** One more, the way the model stands now. */
    add() {
      model.updateMatrixWorld(true);
      for (const { parts, mesh } of kinds.values()) parts.forEach((part, i) => mesh.setMatrixAt(used * parts.length + i, part.matrixWorld));
      used++;
    },
    finish() {
      group.visible = used > 0;
      for (const { parts, mesh } of kinds.values()) {
        mesh.count = used * parts.length;
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

/** Every kind of ride that others can be seen on, for up to `most` people. */
export function createMounts(most: number) {
  const group = new Group();
  const all = new Map<Mode, { mount: Mount; flock: ReturnType<typeof createFlock> }>();
  for (const [mode, make] of Object.entries(mounts) as [Mode, () => Mount][]) {
    const mount = make(),
      flock = createFlock(mount.model, most);
    all.set(mode, { mount, flock });
    group.add(flock.group);
  }
  return {
    group,
    start: () => all.forEach(({ flock }) => flock.start()),
    finish: () => all.forEach(({ flock }) => flock.finish()),
    /** Somebody new on this ride, or nothing when it has no model here. Each frame, the answer poses them and draws the ride. */
    rider(mode: Mode): Rider | undefined {
      const kind = all.get(mode);
      if (!kind) return;
      const ride = kind.mount.rider();
      return (m, dt, seconds) => {
        const seat = ride(m, dt, seconds);
        kind.flock.add();
        return seat;
      };
    },
  };
}

/** Tilt a whole pose about the soles, nose up and to the side. */
export function tip(pose: Pose, pitch: number, roll: number) {
  const q = mul(turn(1, 0, 0, pitch), turn(0, 0, 1, roll));
  pose.pelvis = spin(q, pose.pelvis);
  pose.turns[bone.pelvis] = mul(q, pose.turns[bone.pelvis]);
  return pose;
}

/** Upright in the air with loose legs, for a ride that has no model here yet. */
export function floating(seconds: number) {
  const pose = stand(seconds);
  for (const [thigh, bend] of [[bone.thighL, 0.32], [bone.thighR, 0.2]]) {
    pose.turns[thigh] = mul(turn(1, 0, 0, bend * 0.6), pose.turns[thigh]);
    pose.turns[thigh + 1] = mul(turn(1, 0, 0, -bend), pose.turns[thigh + 1]);
    pose.turns[thigh + 2] = mul(turn(1, 0, 0, -0.5), pose.turns[thigh + 2]);
  }
  return pose;
}
