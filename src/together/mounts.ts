import { InstancedMesh, Group, Matrix4, Mesh, type Object3D } from "three";
import { bone, mul, spin, turn, type Pose } from "../people/skeleton.ts";
import { createLegs, rock } from "../rides/bike.ts";
import { createBikeModel } from "../rides/bikeModel.ts";
import { createBoardModel, deckHeight } from "../rides/boardModel.ts";
import { board as hover } from "../rides/hoverboard.ts";
import type { Rides } from "../rides/index.ts";
import { createJetpackModel } from "../rides/jetpackModel.ts";
import { footing, onBike, onBoard, onJetpack, onScooter, onSkateboard, PIVOT } from "../rides/pose.ts";
import { scooter as pedal } from "../rides/scooter.ts";
import { createScooterModel, footrest } from "../rides/scooterModel.ts";
import { createSkateboard, skate, tricks, type Trick } from "../rides/skateboard.ts";
import { createSkateboardModel } from "../rides/skateboardModel.ts";
import type { Mode, Moment } from "./wire.ts";

// What other players ride. To add a ride, add its line to `mounts`.

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const isTrick = (doing: string): doing is Trick => doing in tricks;
/** Less thrust than this is an engine that is off. */
const OFF = 0.02;

/** The player's own ride, as the others are told. Every ride uses the same names for the same things. */
export function ownRide(state: Rides["state"]): (Partial<Moment> & { mode: Mode }) | undefined {
  const { mode, trick } = state;
  if (!mode || mode === "car") return;
  // Somebody with a jetpack walks, runs and jumps like anybody else until the engines carry them.
  if (mode === "bus" || (mode === "jetpack" && state.jetpack.thrust <= OFF)) return { mode };
  const { x, y, z, yaw, speed, pitch, lean } = state[mode];
  const s = { mode, x, y, z, yaw, speed, pitch, lean };
  if (mode === "board") return { ...s, steer: clamp(-state.board.turn / 2, -1, 1) };
  if (mode === "scooter" || mode === "bike") return { ...s, steer: state[mode].steer, power: state[mode].braking ? -1 : 0 };
  if (mode === "jetpack") return { ...s, steer: state.jetpack.steer, power: state.jetpack.thrust };
  const { steer, push, braking, balancing } = state.skateboard;
  return { ...s, steer, power: braking ? -1 : push > 0 ? 1 : 0, doing: trick ?? (balancing ? "manual" : "nothing") };
}

/** Where a rider's soles are over the ride, how the body tilts with it, and how it is held. The tilt is about the soles, or
 * about a point `pivot` metres over them. */
export type Seat = { pose(): Pose; up: number; back: number; pitch: number; lean: number; pivot?: number };
/** `m` is one rider now, `seconds` a clock of their own and `high` how far they are over the ground. The model is put where
 * that ride is. No answer means that they are on their feet. */
type Rider = (m: Moment, dt: number, seconds: number, high: number) => Seat | undefined;
/** What is `worn` goes on the body, so it is drawn once the body has its pose. */
type Mount = { model: Object3D; rider(): Rider; worn?: true };

/** Stand the model where the ride is. */
function settle(model: Object3D, m: Moment) {
  model.rotation.order = "YXZ";
  model.position.set(m.x, m.y, m.z);
  model.rotation.set(m.pitch, m.yaw, m.lean);
}

const mounts: Record<Exclude<Mode, "foot" | "bus">, () => Mount> = {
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
  bike() {
    const { group, set } = createBikeModel().create();
    return {
      model: group,
      rider() {
        const { legs, update } = createLegs();
        return (m, dt) => {
          update(dt, m.speed);
          const lean = m.lean + rock(legs);
          settle(group, { ...m, lean });
          set({ ...legs, steer: m.steer });
          return { pose: () => onBike({ ...legs, steer: m.steer, speed: m.speed }), up: 0, back: 0, pitch: m.pitch, lean };
        };
      },
    };
  },
  jetpack() {
    const { group, set } = createJetpackModel().create();
    group.matrixAutoUpdate = false;
    // One paint burns for everybody, so the length of a flame alone shows the thrust.
    group.traverse((part) => void ("power" in part.userData && (part.userData.power = 0.8)));
    return {
      model: group,
      worn: true,
      rider: () => (m, _dt, t, high) => {
        set({ thrust: m.power, t, back: clamp(m.pitch * 0.25, -0.2, 0.2), right: clamp(m.lean * 0.3, -0.2, 0.2) });
        if (m.power <= OFF) return;
        const { x, y, z, yaw, pitch, lean, steer } = m;
        const flight = { x, y, z, yaw, pitch, lean, steer, thrust: m.power, low: clamp(1 - high / 3, 0, 1) };
        return { pose: () => onJetpack(t, flight), up: 0, back: 0, pitch, lean, pivot: PIVOT };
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

/** A part that is not shown. */
const gone = new Matrix4().makeScale(0, 0, 0);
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
    const [{ geometry, material, castShadow, receiveShadow, renderOrder, userData }] = kind.parts;
    kind.mesh = Object.assign(new InstancedMesh(geometry, material, most * kind.parts.length), { castShadow, receiveShadow, renderOrder, userData: { ...userData }, frustumCulled: false, count: 0 });
    group.add(kind.mesh);
  }
  let used = 0;
  return {
    group,
    start: () => void (used = 0),
    /** One more, the way the model stands now. */
    add() {
      model.updateMatrixWorld(true);
      for (const { parts, mesh } of kinds.values()) parts.forEach((part, i) => mesh.setMatrixAt(used * parts.length + i, part.visible ? part.matrixWorld : gone));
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
    /** Somebody new on this ride. Each frame, the answer poses them and draws the ride, unless the ride is worn. */
    rider(mode: Mode): Rider | undefined {
      const kind = all.get(mode);
      if (!kind) return;
      const ride = kind.mount.rider();
      return (m, dt, seconds, high) => {
        const seat = ride(m, dt, seconds, high);
        if (!kind.mount.worn) kind.flock.add();
        return seat;
      };
    },
    /** Draw what the last rider wears, at its place on the body. */
    wear(mode: Mode, place: Matrix4) {
      const { mount, flock } = all.get(mode)!;
      mount.model.matrix.copy(place);
      flock.add();
    },
  };
}

/** Tilt a whole pose with its ride, nose up and to the side. */
export function tip(pose: Pose, { pitch, lean, pivot = 0 }: Pick<Seat, "pitch" | "lean" | "pivot">) {
  const q = mul(turn(1, 0, 0, pitch), turn(0, 0, 1, lean)),
    [x, y, z] = pose.pelvis;
  pose.pelvis = spin(q, [x, y - pivot, z]);
  pose.pelvis[1] += pivot;
  pose.turns[bone.pelvis] = mul(q, pose.turns[bone.pelvis]);
  return pose;
}
