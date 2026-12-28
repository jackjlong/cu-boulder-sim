import { Group, Matrix4, Sphere, Vector3 } from "three";
import { bool } from "three/tsl";
import type { CampusWorld } from "../campus.ts";
import { createCast } from "../people/cast.ts";
import { duration, gesture, gestureWeight } from "../people/gesture.ts";
import { blend, bone, type Pose } from "../people/skeleton.ts";
import { wearing } from "../people/stock.ts";
import type { Rides } from "../rides/index.ts";
import { onBack } from "../rides/jetpackModel.ts";
import { lookOf } from "../screens/studentStudio.ts";
import { createStride } from "../stride.ts";
import type { Volumes } from "../visibility.ts";
import type { Walker } from "../walk.ts";
import { clearView } from "../worlds/boulder/main-campus/landscape/clearView.ts";
import { createDancer, danceOf, dapTurn } from "./moving.ts";
import { createMounts, tip, type Seat } from "./mounts.ts";
import { createTrack, type Track } from "./track.ts";
import { ROOM, type Act, type Doing, type Mode, type Moment, type Person as Known, type Style } from "./wire.ts";

// The other players, drawn as the player's own student is: the same clothes, the same walk and the same rides.

/** Metres at which people get simpler, and past which they are not drawn. */
const FINE = 14,
  FAIR = 34,
  FAR = 420;
/** Seconds to take or leave a held pose. */
const TAKE = 0.35;
/** Metres from which limbs move at half the pace of the picture. */
const HALF = 55;
/** Metres from which nobody sees the dust under a jetpack. */
const DUSTY = 70;
/** What comes off the back to wear a jetpack. */
const bags = wearing("pack", "tote");

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const ease = (t: number) => t * t * (3 - 2 * t);
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

export type Other = {
  id: number;
  name: string;
  /** Where they stood when they last told, or nothing until they have. */
  track?: Track;
  /** Where they are drawn now: the soles, the way they face, and how high the head is. Not `on` while they cannot be seen. */
  on: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number;
  tall: number;
  away: number;
  /** What carries them now. A jetpack with its engines off does not. */
  mode: Mode;
  speed: number;
  doing: Doing;
};
type Spot = { x: number; y: number; z: number };
type Level = { floor: number; rooms: boolean };
type Drawn = Other & {
  slot: number;
  style: Style;
  build: 0 | 1;
  body: Group;
  /** The floor they are on, which picks the storey in a building, and whether any rooms are near. */
  level: Level;
  /** Whether the last picture showed them or their shadow, and seconds since their body last moved. */
  seen: boolean;
  owed: number;
  stride: ReturnType<typeof createStride>;
  seconds: number;
  holding: number;
  held?: Pose;
  /** What is worn on the back, against the soles. */
  back: Matrix4;
  mounted?: Mode;
  rider?: ReturnType<ReturnType<typeof createMounts>["rider"]>;
  dancer: ReturnType<typeof createDancer>;
  /** What they do once, for how long already, and whom they do it with. */
  act?: { kind: Act; seconds: number; other?: () => Spot | undefined };
};

/** Changes how somebody walks, such as the arms of a friend with a ball. It may turn them with `yaw`. */
export type Over = (who: Other, walk: Pose, speed: number, dt: number) => Pose | undefined;

export function createCrowd(world: CampusWorld, walker: Walker, { blow }: Pick<Rides, "blow">, over?: Over) {
  const cast = createCast({ capacity: ROOM, builds: ["m", "f"], details: [0, 1, 2], mask: clearView, shadowMask: bool(true), shadowsTo: 1 });
  const mounts = createMounts(ROOM);
  const group = new Group();
  group.name = "other players";
  group.add(cast.group, mounts.group);
  const people = new Map<number, Drawn>(),
    free = Array.from({ length: ROOM }, (_, i) => ROOM - 1 - i);
  const ball = new Sphere(new Vector3(), 1.4);
  const place = new Matrix4(),
    size = new Vector3();
  let frame = 0;
  /** Seconds of the clock that everybody dances to. */
  let beat = 0;

  /** The floor at somebody's own height, or that height itself where the rooms they are in have not been built here. */
  function floorAt(x: number, z: number, { floor: near, rooms }: Level) {
    const floor = (rooms ? walker.indoors.floorAt(x, near, z) : undefined) ?? walker.outdoorHeight(x, z);
    return Math.abs(floor - near) < 0.8 ? floor : near;
  }
  function dress(p: Drawn, style: Style) {
    const look = lookOf((p.style = style));
    p.build = look.build === "m" ? 0 : 1;
    p.tall = look.tall;
    cast.dress(p.slot, p.mounted === "jetpack" ? { ...look, wears: look.wears & ~bags } : look);
  }

  function join({ id, name, style }: Known) {
    const slot = free.pop();
    if (slot === undefined || people.has(id)) return;
    const body = new Group(),
      level = { floor: 0, rooms: false };
    const stride = createStride(body, (x, z) => floorAt(x, z, level), (x, z) => {
      const inside = level.rooms ? walker.indoors.treadAt(x, level.floor, z) : undefined;
      return inside === undefined ? world.treadAt(x, z) : inside;
    });
    const p: Drawn = { id, name, slot, style, body, level, stride, back: new Matrix4(), build: 0, tall: 1, on: false, x: 0, y: 0, z: 0, yaw: 0, away: Infinity, mode: "foot", speed: 0, doing: "nothing", dancer: createDancer(id % 7), seconds: id * 1.7, holding: 0, seen: true, owed: 0 };
    dress(p, style);
    people.set(id, p);
  }
  function leave(id: number) {
    const p = people.get(id);
    if (!p) return;
    free.push(p.slot);
    people.delete(id);
  }

  /** What somebody does instead of walking. */
  function hold(p: Drawn, m: Moment, dt: number) {
    if (p.mounted !== m.mode) {
      p.mounted = m.mode;
      p.rider = mounts.rider(m.mode);
      dress(p, p.style);
    }
    return p.rider?.(m, dt, p.seconds, m.y - walker.outdoorHeight(m.x, m.z));
  }

  function show(p: Drawn, m: Moment, dt: number) {
    p.speed = m.speed;
    p.doing = m.doing;
    p.seconds += dt;
    p.away = Math.hypot(m.x - walker.position.x, m.y - walker.position.y, m.z - walker.position.z);
    p.on = m.mode !== "bus" && p.away < FAR;
    p.mode = m.mode;
    if (!p.on) return;
    const seat = hold(p, m, dt),
      { level } = p;
    if (!seat) p.mode = "foot";
    level.floor = m.y;
    level.rooms = walker.indoors.places.some((place) => place.distance(m.x, m.z) < 2);
    const ground = seat ? m.y : floorAt(m.x, m.z, level);
    const dance = seat ? -1 : danceOf(m.doing);
    level.floor = ground;
    const { body } = p;
    body.position.set(m.x, ground + (seat ? 0 : m.jump), m.z);
    body.rotation.y = m.yaw;
    p.holding = clamp(p.holding + (seat || dance >= 0 ? dt : -dt) / TAKE, 0, 1);
    const part = ease(p.holding);
    p.x = m.x;
    p.z = m.z;
    p.y = body.position.y;
    if (seat) {
      p.y += seat.up * part;
      p.x += Math.sin(m.yaw) * seat.back * part;
      p.z += Math.cos(m.yaw) * seat.back * part;
    }
    p.yaw = m.yaw + wrap(p.stride.facing - m.yaw) * (1 - part);
    cast.stand(p.slot, p.x, p.y, p.z, p.yaw);
    p.owed += dt;
    // Whoever is far away or out of the picture moves their limbs in fewer steps.
    if ((frame + p.slot) % (!p.seen ? 3 : p.away > HALF ? 2 : 1) === 0) {
      move(p, m, seat, dance, part);
      p.owed = 0;
    }
    if (m.mode !== "jetpack") return;
    mounts.wear("jetpack", place.makeRotationY(p.yaw).scale(size.setScalar(p.tall)).setPosition(p.x, p.y, p.z).multiply(p.back));
    if (seat && p.away < DUSTY) blow(dt, m, m.power);
  }

  function pose(p: Drawn, shown: Pose, sudden?: boolean) {
    cast.pose(p.slot, shown, sudden);
    if (p.mounted === "jetpack") onBack(shown, p.back);
  }
  /** The limbs. */
  function move(p: Drawn, m: Moment, seat: Seat | undefined, dance: ReturnType<typeof danceOf>, part: number) {
    const now = seat ? tip(seat.pose(), seat) : dance === -1 ? undefined : p.dancer(beat, dance);
    if (p.act && (p.act.seconds += p.owed) > duration) p.act = undefined;
    if (now) p.held = now;
    // On a ride nothing of the walk is left to see.
    if (p.held && part === 1) return pose(p, p.held);
    const { pose: walk, gaze, sudden } = p.stride.animate(p.owed, now ? 0 : Math.abs(m.speed), now ? 0 : m.jump);
    cast.mind(p.slot, gaze, 0);
    let shown = (m.mode === "foot" && !now && over?.(p, walk, m.speed, p.owed)) || walk;
    if (shown !== walk) cast.stand(p.slot, p.x, p.y, p.z, p.yaw);
    if (p.act) {
      const { kind, seconds, other } = p.act;
      shown = kind === "dap" ? dapTurn(shown, seconds, p, other?.()) : gesture(shown, kind, seconds * 1.8, gestureWeight(seconds));
    }
    if (p.held && part) {
      shown = blend(shown, p.held, part);
      shown.turns[bone.bag] = walk.turns[bone.bag];
    }
    pose(p, shown, sudden);
  }

  return {
    group,
    people: people as ReadonlyMap<number, Other>,
    join,
    leave,
    dress(id: number, style: Style) {
      const p = people.get(id);
      if (p) dress(p, style);
    },
    /** Something done once. `other` is where the partner of a dap stands. */
    act(id: number, kind: Act, other?: () => Spot | undefined) {
      const p = people.get(id);
      if (p) p.act = { kind, seconds: 0, other };
    },
    hear(id: number, place: Moment, clock: number) {
      const p = people.get(id);
      if (!p) return;
      if (p.track) p.track.hear(place, clock);
      else p.track = createTrack(place, clock);
    },
    clear() {
      for (const id of [...people.keys()]) leave(id);
    },
    /** `time` is the server's clock at the instant to draw, and `now` its clock now, in seconds. */
    update(time: number, dt: number, now: number) {
      beat = now;
      frame++;
      mounts.start();
      for (const p of people.values()) if (p.track) show(p, p.track.show(time, dt), dt);
      mounts.finish();
    },
    /** Choose who is drawn, and how finely. */
    cull(view: Volumes) {
      const seen = [0, 1].map(() => [[], [], []] as number[][]),
        unseen = [0, 1].map(() => [[], [], []] as number[][]);
      for (const p of people.values()) {
        if (!p.on || !p.track) continue;
        ball.center.set(p.x, p.y + 0.9, p.z);
        const level = p.away < FINE ? 0 : p.away < FAIR ? 1 : 2;
        const visible = view.sphere(ball);
        p.seen = visible || (level < 2 && view.castsIntoView(ball));
        if (p.seen) (visible ? seen : unseen)[p.build][level].push(p.slot);
      }
      cast.show(seen, unseen);
    },
  };
}
export type Crowd = ReturnType<typeof createCrowd>;
