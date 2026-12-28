import type { CampusWorld } from "../campus.ts";
import { GYM } from "../interiors/rec/plan.ts";
import { bone, blend, copyPose, type Pose } from "../people/skeleton.ts";
import { hints } from "../screens/hintArea.ts";
import { store } from "../screens/store.ts";
import { createClatter, heard } from "../sound.ts";
import type { createStudent } from "../student.ts";
import type { Walker } from "../walk.ts";
import { inward } from "./ball.ts";
import { callUp, gymCourts, inGym, type Court } from "./court.ts";
import { createBoard } from "./hud.ts";
import { createBall, createGoals, createStand, type Goals } from "./kit.ts";
import { ease } from "./moves.ts";
import { createPlayer, type Body, type News } from "./play.ts";
import { createCourtSound, type Floor } from "./sound.ts";

// Basketball: joins the player's ball to the walker, the scene, the sounds and the score. The game itself is in play.ts.

/** Seconds of a shootout. */
const MINUTE = 60;

export function createBasketball(world: CampusWorld, walker: Walker, student: ReturnType<typeof createStudent>) {
  const board = createBoard(), clatter = createClatter(), sound = createCourtSound(clatter);
  let ball: ReturnType<typeof createBall> | undefined, stand: ReturnType<typeof createStand> | undefined;
  /** The goals of the Rec, and the one called up. */
  let gym: Goals | undefined, outside: Goals | undefined;
  let courts: readonly Court[] = [], player: ReturnType<typeof createPlayer> | undefined;
  let points = 0, streak = 0, baskets = 0, warning = 0;
  /** Seconds left of a shootout, and those since the last ball went in or missed. */
  let clock: number | undefined, idle = 0;
  let last: Pose | undefined, leaving = 0;
  const post = { x: 0, z: 0, r: 0.6 };

  const goals = () => (courts === gymCourts ? gym : outside);
  const body = (yaw: number): Body => ({ x: walker.position.x, y: walker.position.y, z: walker.position.z, yaw, vx: walker.velocity.x, vz: walker.velocity.z });
  const floorAt = (x: number, z: number): Floor => (courts === gymCourts ? "wood" : world.turf(x, z) > 0.3 ? "grass" : "stone");
  const from = (x: number, z: number) => void clatter.at(heard(walker.position, walker.yaw, x, z));

  function tally() {
    const best = Number(store.get("shootout")) || 0;
    board.score(points, clock !== undefined ? `${Math.ceil(clock)} s` : streak > 1 ? `${streak} in a row` : best ? `Best minute ${best}` : "");
  }
  function news(n: News) {
    const [x, , z] = player!.ball, feet = walker.position, floor = floorAt(feet.x, feet.z);
    if (n.type === "hit") {
      from(n.at[0], n.at[2]);
      const { what, speed } = n.hit;
      if (what === "floor") sound.bounce(floorAt(n.at[0], n.at[2]), speed);
      else if (what === "wall") sound.bounce("stone", speed * 0.8);
      else {
        sound[what](speed);
        if (what === "rim") goals()?.knock(courts.indexOf(n.arena as Court), speed);
      }
    } else if (n.type === "dribble") { from(x, z); sound.bounce(floor, 3.6); }
    else if (n.type === "caught") { from(x, z); sound.catch(); }
    else if (n.type === "jump" || n.type === "land") { from(feet.x, feet.z); sound.feet(floor, n.type === "land" ? 1 : 0.35); }
    else if (n.type === "slam") {
      from(x, z);
      sound.slam();
      goals()?.knock(courts.indexOf(player!.act!.arena as Court), 7);
    } else if (n.type === "loose" && n.kind === "shot") {
      if (n.green) board.say("Perfect", true);
      else if (n.error) board.say(n.error < 0 ? "Early" : "Late");
    } else if (n.type === "scored") {
      idle = 0;
      points += n.points;
      streak++;
      baskets++;
      board.say(n.kind === "dunk" ? `Dunk +${n.points}` : `${n.clean ? "Swish " : ""}+${n.points}`, true);
      tally();
    } else if (n.type === "missed") {
      idle = streak = 0;
      tally();
    }
  }

  function put(dt: number) {
    if (!player || !ball) return;
    const { flight, flown, act } = player, turned = flight && flown ? flown.arena.hoop.yaw : player.facing, c = Math.cos(turned), s = Math.sin(turned);
    const [a, b, d] = flight ? flight.w : act ? [0, 0, 0] : [-5, 0, 0];
    ball.position.set(...player.ball);
    ball.spin((a * c + d * s) * dt, b * dt, (d * c - a * s) * dt);
    const court = flown?.arena ?? act?.arena, index = court ? courts.indexOf(court as Court) : -1;
    if (index >= 0) goals()?.pull(index, act?.kind === "dunk" && act.gone && act.dropped === undefined ? 1 : 0);
    goals()?.update(dt, index, court && inward(court.hoop, player.ball));
  }
  function over(base: Pose, facing: number, dt: number) {
    if (!player) {
      leaving -= dt;
      if (leaving <= 0 || !last) { student.over = null; return base; }
      const pose = blend(base, last, ease(leaving / 0.25));
      pose.turns[bone.bag] = base.turns[bone.bag];
      return pose;
    }
    const pose = player.animate(base, body(facing), dt);
    if (player.act) student.facing = player.facing;
    put(dt);
    return (last = copyPose(pose));
  }

  function stop() {
    if (!player) return;
    player = undefined;
    courts = [];
    clock = undefined;
    leaving = 0.25;
    walker.drive = null;
    board.root.hidden = true;
    hints.put("hoops", "ride");
    for (const thing of [ball, stand, outside?.group]) thing?.removeFromParent();
    const at = world.nearTrunks.indexOf(post);
    if (at >= 0) world.nearTrunks.splice(at, 1);
  }
  function toggle() {
    if (player) return stop();
    if (walker.ride || walker.airborne) return;
    if (inGym(walker.position)) courts = gymCourts;
    else {
      const court = walker.inside ? undefined : callUp(world, walker.indoors.within, walker.position, walker.yaw);
      if (!court) return hints.notice(walker.inside ? "Play in the Rec gym or outdoors" : "Face open, level ground");
      const { hoop } = court;
      courts = [court];
      outside ??= createGoals([{ x: 0, z: 0, floor: 0, yaw: 0 }]);
      stand ??= createStand();
      for (const thing of [stand, outside.group]) {
        thing.position.set(hoop.x, hoop.floor, hoop.z);
        thing.rotation.y = hoop.yaw;
        world.scene.add(thing);
      }
      const c = Math.cos(hoop.yaw), s = Math.sin(hoop.yaw);
      stand.chalk((x, z) => {
        const a = hoop.x + x * c + z * s, b = hoop.z - x * s + z * c, high = world.elevationAt(a, b) - hoop.floor;
        return Math.abs(high) < 0.6 && world.treadAt(a, b) === null && !walker.indoors.within(a, b) ? high : undefined;
      });
      post.x = hoop.x - 1.43 * s;
      post.z = hoop.z - 1.43 * c;
    }
    clatter.wake();
    clatter.echo = courts === gymCourts ? 0.5 : 0;
    points = streak = baskets = idle = 0;
    clock = undefined;
    ball ??= createBall();
    world.scene.add(ball);
    player = createPlayer(news, { tall: () => student.tall });
    walker.drive = player.drive;
    student.over = over;
    board.root.hidden = false;
    board.say("");
    tally();
  }
  function shootout() {
    if (!player) return;
    if (clock !== undefined) { clock = undefined; board.say(""); return tally(); }
    clock = MINUTE;
    points = streak = 0;
    board.say("Go", true);
    tally();
  }
  function time(dt: number) {
    if (clock === undefined || !player) return;
    const before = Math.ceil(clock);
    clock = Math.max(0, clock - dt);
    if (Math.ceil(clock) !== before) {
      tally();
      if (clock <= 5) { from(walker.position.x, walker.position.z); clatter.tone(880, 880, 0.08, 0.2); }
    }
    // A ball in the air at the end still counts.
    if (clock || (player.flight && !player.flight.result) || player.act?.gone === false) return;
    const best = Number(store.get("shootout")) || 0;
    for (const pitch of [233, 294]) clatter.tone(pitch, pitch, 0.9, 0.35);
    if (points > best) store.set("shootout", points);
    board.say(points > best ? `${points} points, your best` : `${points} points`, true, 4);
    clock = undefined;
    points = streak = 0;
    tally();
  }
  function keys() {
    const near = !player && !walker.ride && inGym(walker.position);
    hints.put("ball", "action", near ? { keys: [{ key: "O", does: "Take a ball", run: toggle }] } : undefined);
    if (!player) return;
    const shoot = !player.has ? { key: "Space", does: "Get the ball back" } : { key: "Space", does: baskets > 3 ? "Shoot" : "Hold, let go in the green" };
    const more = clock !== undefined ? [] : [
      ...(baskets > 1 ? [{ key: "Shift + Space", does: "Run in and dunk" }] : []),
      { key: "1", does: "One minute shootout", run: shootout },
      { key: "O", does: "Put the ball away", run: stop },
    ];
    hints.put("hoops", "ride", { keys: [shoot, ...more] });
  }

  function update(dt: number) {
    const { x, z } = walker.position;
    const close = x > GYM.w - 45 && x < GYM.e + 45 && z > GYM.n - 45 && z < GYM.s + 60;
    if (close && !gym) world.scene.add((gym = createGoals(gymCourts.map(({ hoop }) => hoop))).group);
    if (gym) gym.group.visible = close;
    if (player) {
      const { hoop } = courts[0];
      if (walker.ride || (courts === gymCourts ? !inGym(walker.position, 1.5) : walker.inside || Math.hypot(x - hoop.x, z - hoop.z) > 24)) stop();
      else {
        if (courts !== gymCourts && !world.nearTrunks.includes(post)) world.nearTrunks.push(post);
        time(dt);
        idle += dt;
        // In a shootout the ball comes back by itself.
        if (!player.has && player.flight?.result && idle > (clock !== undefined ? 0.35 : 6)) player.call();
        board.time(dt, player.meter);
      }
    }
    keys();
  }
  return {
    toggle, stop, update, shootout,
    press() {
      if (!player) return;
      clatter.wake();
      player.press(body(student.facing), courts, walker.yaw);
    },
    release: () => player?.release(),
    cancelCharge: () => player?.settle(),
    get on() { return !!player; },
    /** For checks. */
    get player() { return player; },
  };
}
