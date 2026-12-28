import type { CampusWorld } from "../campus.ts";
import { COURT, F, GYM } from "../interiors/rec/plan.ts";
import { bone, blend, copyPose, type Pose } from "../people/skeleton.ts";
import { hints } from "../screens/hintArea.ts";
import { store } from "../screens/store.ts";
import { createClatter, heard } from "../sound.ts";
import type { createStudent } from "../student.ts";
import type { Over } from "../together/crowd.ts";
import { alone, type Shared } from "../together/shared.ts";
import type { Walker } from "../walk.ts";
import { inward, outward, type V } from "./ball.ts";
import { callUp, gymCourts, inGym, type Court } from "./court.ts";
import { createFriends, sameSpot, type Friend, type Friends, type Spot } from "./friends.ts";
import { HOUSE, WORD } from "./games.ts";
import { createBoard } from "./hud.ts";
import { createBall, createGoals, createMark, type Goals } from "./kit.ts";
import { ease } from "./moves.ts";
import { createPlayer, type Body, type News, type Player } from "./play.ts";
import { createSites } from "./sites.ts";
import { createCourtSound, type Floor } from "./sound.ts";

// Basketball: joins the player's ball and those of friends to the walker, the scene, the sounds and the score. The game itself is in
// play.ts, and what friends tell one another in friends.ts.

/** Seconds of a shootout, and metres from which one can join a friend's goal. */
const MINUTE = 60, JOIN = 12;
type Ball = ReturnType<typeof createBall>;

export function createBasketball(world: CampusWorld, walker: Walker, student: ReturnType<typeof createStudent>) {
  const board = createBoard(), clatter = createClatter(), sound = createCourtSound(clatter), sites = createSites(world, walker), mark = createMark();
  let gym: Goals | undefined, ball: Ball | undefined, courts: readonly Court[] = [], spot: Spot | undefined, player: Player | undefined;
  let points = 0, streak = 0, baskets = 0;
  /** Seconds left of a shootout, those since the last ball went in or missed, and those since a game was won. */
  let clock: number | undefined, idle = 0, won = 0;
  let last: Pose | undefined, leaving = 0;
  let shared: Shared, friends: Friends;
  /** The balls of friends, and whether each was moved in this frame. */
  const balls = new Map<number, { ball: Ball; fresh: boolean }>(), talls = new Map<number, number>();
  /** Every ball near a goal in this frame. */
  const near = new Map<Goals, { index: number; at: V }[]>();

  const goalsOf = (court: Court) => (gymCourts.includes(court) ? gym : sites.at(court.hoop).goals);
  const indexOf = (court: Court) => Math.max(0, gymCourts.indexOf(court));
  const body = (yaw: number): Body => ({ x: walker.position.x, y: walker.position.y, z: walker.position.z, yaw, vx: walker.velocity.x, vz: walker.velocity.z });
  const floorAt = (x: number, z: number): Floor => (inGym({ x, y: F, z }) ? "wood" : world.turf(x, z) > 0.3 ? "grass" : "stone");
  const from = (x: number, z: number) => void clatter.at(heard(walker.position, walker.yaw, x, z));
  const nameOf = (id: number) => shared.others().find((other) => other.id === id)?.name ?? "Somebody";
  const best = () => Number(store.get("shootout")) || 0;

  /** Sounds, and the shake of the ring. */
  function noise(n: News, who: Player, feet: { x: number; z: number }) {
    const [x, , z] = who.ball, floor = floorAt(feet.x, feet.z);
    if (n.type === "hit") {
      from(n.at[0], n.at[2]);
      const { what, speed } = n.hit, court = n.arena as Court;
      if (what === "floor") sound.bounce(floorAt(n.at[0], n.at[2]), speed);
      else if (what === "wall") sound.bounce("stone", speed * 0.8);
      else {
        sound[what](speed);
        if (what === "rim") goalsOf(court)?.knock(indexOf(court), speed);
      }
    } else if (n.type === "dribble") { from(x, z); sound.bounce(floor, 3.6); }
    else if (n.type === "caught") { from(x, z); sound.catch(); }
    else if (n.type === "jump" || n.type === "land") { from(feet.x, feet.z); sound.feet(floor, n.type === "land" ? 1 : 0.35); }
    else if (n.type === "slam" && who.act) {
      const court = who.act.arena as Court;
      from(x, z);
      sound.slam();
      goalsOf(court)?.knock(indexOf(court), 7);
    }
  }
  function news(n: News) {
    noise(n, player!, walker.position);
    friends.did(n, courts);
    if (n.type === "loose" && n.kind === "shot") {
      if (n.green) board.say("Perfect", true);
      else if (n.error) board.say(n.error < 0 ? "Early" : "Late");
    } else if (n.type === "scored") {
      idle = 0;
      points += n.points;
      streak++;
      baskets++;
      board.say(n.kind === "dunk" ? `Dunk +${n.points}` : `${n.clean ? "Swish " : ""}+${n.points}`, true);
    } else if (n.type === "missed") idle = streak = 0;
  }

  /** Move a ball, let it push the net, and pull the ring under somebody who hangs on it. */
  function put(who: Player, it: Ball, dt: number) {
    const { flight, flown, act } = who, turned = flight && flown ? flown.arena.hoop.yaw : who.facing, c = Math.cos(turned), s = Math.sin(turned);
    const [a, b, d] = flight ? flight.w : act ? [0, 0, 0] : [-5, 0, 0], court = (flown?.arena ?? act?.arena) as Court | undefined;
    it.position.set(...who.ball);
    it.spin((a * c + d * s) * dt, b * dt, (d * c - a * s) * dt);
    if (!court) return;
    const goals = goalsOf(court);
    if (!goals) return;
    near.set(goals, [...(near.get(goals) ?? []), { index: indexOf(court), at: inward(court.hoop, who.ball) }]);
    if (act?.kind === "dunk") goals.pull(indexOf(court), act.gone && act.dropped === undefined ? 1 : 0);
  }
  function over(base: Pose, facing: number, dt: number) {
    if (!player || !ball) {
      leaving -= dt;
      if (leaving <= 0 || !last) { student.over = null; return base; }
      const pose = blend(base, last, ease(leaving / 0.25));
      pose.turns[bone.bag] = base.turns[bone.bag];
      return pose;
    }
    const pose = player.animate(base, body(facing), dt);
    if (player.act) student.facing = player.facing;
    put(player, ball, dt);
    return (last = copyPose(pose));
  }
  /** The same for a friend. */
  const overFriend: Over = (who, walk, speed, dt) => {
    talls.set(who.id, who.tall);
    const pose = friends.pose(who.id, walk, { x: who.x, y: who.y, z: who.z, yaw: who.yaw, vx: -Math.sin(who.yaw) * speed, vz: -Math.cos(who.yaw) * speed }, dt);
    if (!pose) return;
    const other = friends.friends.get(who.id)!.player;
    let its = balls.get(who.id);
    if (!its) balls.set(who.id, (its = { ball: createBall(), fresh: true }));
    if (!its.ball.parent) world.scene.add(its.ball);
    its.fresh = true;
    if (other.act) who.yaw = other.facing;
    put(other, its.ball, dt);
    return pose;
  };

  function meet(next: Shared) {
    shared = next;
    friends = createFriends({
      shared,
      courtAt: ({ x, z, floor, yaw }) => sites.at({ x, z, floor, yaw }).court,
      tall: (id) => talls.get(id) ?? 1,
      news: ({ id, player }, n) => { if (balls.has(id)) noise(n, player, { x: player.ball[0], z: player.ball[2] }); },
    });
    friends.begun = ({ who }) => {
      clock = undefined;
      points = streak = won = 0;
      const first = who[0];
      if (first !== shared.me) hints.notice(`${nameOf(first)} started a game`, 3);
    };
  }
  meet(alone());

  function stop() {
    if (!player) return;
    player = spot = clock = undefined;
    courts = [];
    leaving = 0.25;
    walker.drive = null;
    board.root.hidden = true;
    mark.visible = false;
    hints.put("hoops", "ride");
    ball?.removeFromParent();
    friends.here(undefined);
  }
  /** A friend who plays at a goal outdoors within reach. */
  const host = () => [...friends.friends.values()].find(({ spot: { gym, x, z } }) => !gym && Math.hypot(x - walker.position.x, z - walker.position.z) < JOIN);
  function toggle() {
    if (player) return stop();
    if (walker.ride || walker.airborne) return;
    if (inGym(walker.position)) courts = gymCourts;
    else {
      const court = walker.inside ? undefined : (host()?.courts[0] ?? callUp(world, walker.indoors.within, walker.position, walker.yaw));
      if (!court) return hints.notice(walker.inside ? "Play in the Rec gym or outdoors" : "Face open, level ground");
      courts = [court];
      sites.at(court.hoop);
    }
    clatter.wake();
    clatter.echo = courts === gymCourts ? 2.2 : 0;
    points = streak = baskets = idle = won = 0;
    ball ??= createBall();
    world.scene.add(ball, mark);
    player = createPlayer(news, { tall: () => student.tall });
    walker.drive = player.drive;
    student.over = over;
    board.root.hidden = false;
    board.say("");
  }
  function shootout() {
    if (friends.state()) return;
    if (clock !== undefined) { clock = undefined; return board.say(""); }
    clock = MINUTE;
    points = streak = 0;
    board.say("Go", true);
  }
  function game(kind: "eleven" | "horse") {
    if (friends.state()) return friends.quit();
    friends.start(kind);
  }

  function minute(dt: number) {
    if (clock === undefined || !player) return;
    const before = Math.ceil(clock);
    clock = Math.max(0, clock - dt);
    if (Math.ceil(clock) !== before && clock <= 5) { from(walker.position.x, walker.position.z); clatter.tone(880, 880, 0.08, 0.2); }
    // A ball in the air at the end still counts.
    if (clock || (player.flight && !player.flight.result) || player.act?.gone === false) return;
    buzzer();
    const record = points > best();
    if (record) store.set("shootout", points);
    board.say(record ? `${points} points, your best` : `${points} points`, true, 4);
    clock = undefined;
    points = streak = 0;
  }
  function buzzer() {
    from(walker.position.x, walker.position.z);
    for (const pitch of [233, 294]) clatter.tone(pitch, pitch, 0.9, 0.35);
  }

  /** The points, the friends at this goal, and what the game says. */
  function tally(dt: number) {
    const state = friends.state(), here = [...friends.friends.values()].filter((f) => sameSpot(f.spot, spot));
    mark.visible = false;
    if (!state) {
      board.score(points, clock !== undefined ? `${Math.ceil(clock)} s` : streak > 1 ? `${streak} in a row` : best() ? `Best minute ${best()}` : "");
      return board.others(here.map((f) => `${nameOf(f.id)}  ${f.points}`));
    }
    const { me } = shared, before = (state.clock - shared.clock()) / 1000, others = state.who.filter((id) => id !== me);
    if (before > 0) board.say(String(Math.ceil(before)), true, 0.4);
    else if (before > -0.7) board.say("Go", true, 0.4);
    if (state.kind === "eleven") {
      board.score(state.points.get(me) ?? 0, "First to 11");
      board.others(others.map((id) => `${nameOf(id)}  ${state.points.get(id)}`));
    } else {
      const word = (id: number) => WORD.slice(0, state.letters.get(id) ?? 0).split("").join(" ") || "no letters";
      const mine = state.turn === me;
      board.score(word(me), before > 0 || state.winner !== undefined ? "" : mine ? `${state.mark ? "Make this shot" : "Your shot"}  ${Math.ceil(state.left)}` : `${nameOf(state.turn)} shoots`);
      board.others(others.map((id) => `${nameOf(id)}  ${word(id)}`));
      if (mine && state.mark && before <= 0) {
        const court = courts.reduce((a, b) => (Math.hypot(a.hoop.x - walker.position.x, a.hoop.z - walker.position.z) < Math.hypot(b.hoop.x - walker.position.x, b.hoop.z - walker.position.z) ? a : b));
        const [x, , z] = outward(court.hoop, [state.mark.x, 0, state.mark.z]);
        mark.position.set(x, court.ground(x, z) + 0.02, z);
        mark.visible = true;
      }
    }
    if (state.winner === undefined) return;
    if (!won) {
      buzzer();
      const words = state.winner === me ? (others.length ? "You win" : `11 in ${"seconds" in state ? state.seconds.toFixed(1) : ""} s`) : state.winner === HOUSE ? `${"matched" in state ? state.matched : 0} made` : `${nameOf(state.winner)} wins`;
      board.say(words, true, 4.5);
    }
    if ((won += dt) > 4.5) { friends.quit(); won = points = streak = 0; }
  }

  function keys() {
    const friend = !player && !walker.ride && !walker.inside ? host() : undefined, take = !player && !walker.ride && inGym(walker.position);
    hints.put("ball", "action", friend ? { keys: [{ key: "O", does: `Play with ${nameOf(friend.id)}`, run: toggle }] } : take ? { keys: [{ key: "O", does: "Take a ball", run: toggle }] } : undefined);
    if (!player) return;
    const shoot = !player.has ? { key: "Space", does: "Get the ball back" } : { key: "Space", does: baskets > 3 ? "Shoot" : "Hold, let go in the green" };
    const state = friends.state(), more = state ? [{ key: state.kind === "eleven" ? "2" : "3", does: "End the game", run: () => friends.quit() }] : clock !== undefined ? [] : [
      ...(baskets > 1 && baskets < 6 ? [{ key: "Shift + Space", does: "Run in and dunk" }] : []),
      { key: "1", does: "One minute", run: shootout },
      { key: "2", does: "First to 11", run: () => game("eleven") },
      { key: "3", does: "H-O-R-S-E", run: () => game("horse") },
      { key: "O", does: "Put the ball away", run: stop },
    ];
    hints.put("hoops", "ride", { keys: [shoot, ...more] });
  }

  function update(dt: number) {
    const { x, z } = walker.position;
    const close = x > GYM.w - 45 && x < GYM.e + 45 && z > GYM.n - 45 && z < GYM.s + 60;
    if (close && !gym) world.scene.add((gym = createGoals(gymCourts.map(({ hoop }) => hoop))).group);
    if (gym) gym.group.visible = close;
    // The balls moved after the last call of this, so the rings and nets follow them here.
    for (const goals of [gym, ...[...sites.all()].map((site) => site.goals)]) if (goals) goals.update(dt, near.get(goals) ?? []);
    near.clear();
    friends.update();
    for (const [id, its] of balls) {
      if (!friends.friends.has(id)) { its.ball.removeFromParent(); balls.delete(id); }
      its.ball.visible = its.fresh;
      its.fresh = false;
    }
    if (player) {
      const { hoop } = courts[0], inside = courts === gymCourts;
      if (walker.ride || (inside ? !inGym(walker.position, 1.5) : walker.inside || Math.hypot(x - hoop.x, z - hoop.z) > 24)) stop();
      else {
        const court = COURT.x.reduce((a, b) => (Math.abs(a - x) < Math.abs(b - x) ? a : b));
        if (!inside) spot = { ...hoop, gym: false };
        else if (!spot || Math.abs(spot.x - x) > 11) spot = { x: court, z: COURT.z, floor: F, yaw: 0, gym: true };
        friends.here(spot, player, points, streak);
        minute(dt);
        idle += dt;
        // In a game the ball comes back by itself.
        if (!player.has && player.flight?.result && idle > (clock !== undefined || friends.state() ? 0.35 : 6)) player.call();
        board.time(dt, player.meter);
        tally(dt);
      }
    }
    sites.keep([...(player && courts !== gymCourts ? [courts[0].hoop] : []), ...[...friends.friends.values()].filter((f: Friend) => !f.spot.gym).map((f) => f.spot)]);
    keys();
  }
  return {
    toggle, stop, update, meet,
    /** For the bodies of friends, in src/together/crowd.ts. */
    over: overFriend,
    /** Whether a key was for this: 1, 2 and 3 start the games. */
    key(code: string) {
      const act = { Digit1: shootout, Digit2: () => game("eleven"), Digit3: () => game("horse") }[code];
      if (!player || !act) return false;
      act();
      return true;
    },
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
    get friends() { return friends; },
  };
}
