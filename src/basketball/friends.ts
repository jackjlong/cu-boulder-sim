import type { Shared } from "../together/shared.ts";
import type { Pose } from "../people/skeleton.ts";
import { fly, start, type Arena, type Flight, type V } from "./ball.ts";
import { gymCourts, type Court } from "./court.ts";
import { eleven, horse, type Start, type Try } from "./games.ts";
import { createPlayer, type Act, type Body, type Kind, type News, type Player } from "./play.ts";

// Playing with others. Each friend is a second `createPlayer` that does what their computer says: it began this move, it let the ball go
// like that. The ball is not sent. Everybody flies the same one from the same start.

const kinds: readonly Kind[] = ["shot", "lay", "dunk"];
/** Friends are drawn this many milliseconds in the past, as in src/together/track.ts, and so is what they do. */
const PAST = 150;
/** The first number of a piece of news. */
const HERE = 0, ACT = 1, LOOSE = 2, DROP = 3, CAUGHT = 4, CALLED = 5, GAME = 6;
const LENGTHS = [7, 11, 15, 2, 2, 2, 5];

/** The goal, or the two of a gym court, that somebody plays at. */
export type Spot = { x: number; z: number; floor: number; yaw: number; gym: boolean };
export type Friend = {
  id: number;
  player: Player;
  spot: Spot;
  courts: readonly Court[];
  points: number;
  streak: number;
  queue: { at: number; data: readonly number[] }[];
};
export const sameSpot = (a?: Spot, b?: Spot) => !!a && !!b && Math.hypot(a.x - b.x, a.z - b.z) < 0.5;

export type FriendsOptions = {
  shared: Shared;
  /** The goal outdoors at a spot, on this computer's own ground. */
  courtAt(spot: Spot): Court;
  tall(id: number): number;
  /** What a friend's ball or body did, for the sounds. */
  news(friend: Friend, news: News): void;
};

export function createFriends({ shared, courtAt, tall, news }: FriendsOptions) {
  const friends = new Map<number, Friend>(), gone = new Set<number>();
  let spot: Spot | undefined, game: Start | undefined, tries: Try[] = [], own: Player | undefined, told = "";

  const say = (data: number[], keep?: boolean) => shared.tell("hoop", data, keep);
  /** When a shot of this flight is decided. */
  function decided(flight: Flight, arena: Arena) {
    const ball: Flight = { ...flight, p: [...flight.p], v: [...flight.v], w: [...flight.w], home: [...flight.home], hits: [] };
    while (!ball.result && !ball.done) fly(ball, arena, 1 / 60);
    return { made: ball.result === "made", after: ball.seconds * 1000 };
  }
  function record(who: number, clock: number, n: Extract<News, { type: "loose" }>) {
    if (!game?.who.includes(who)) return;
    const { made, after } = decided(n.flight, n.arena), [x, , z] = n.flight.home;
    tries.push({ who, clock: clock + after, made, points: n.points, kind: n.kind, x, z });
  }

  shared.hear("hoop", (from, data, clock) => {
    if (!data.length) return void friends.delete(from);
    if (data.length !== LENGTHS[data[0]] && !(data[0] === GAME && data.length > LENGTHS[GAME])) return;
    if (data[0] === HERE) {
      const [, x, z, floor, yaw, points, streak] = data, gym = yaw === 9, at: Spot = { x, z, floor, yaw, gym };
      let friend = friends.get(from);
      if (friend && sameSpot(friend.spot, at)) return void Object.assign(friend, { points, streak });
      const player: Player = createPlayer((n) => friend && news(friend, n), { tall: () => tall(from), guest: true });
      friend = { id: from, player, spot: at, courts: gym ? gymCourts : [courtAt(at)], points, streak, queue: [] };
      return void friends.set(from, friend);
    }
    if (data[0] === GAME) {
      const [, begins, kind, seed, ...who] = data;
      if (kind === 0) { if (game?.who.includes(from)) leave(from); return; }
      // Only for people who stand there with a ball. Nobody else is asked.
      if (!spot || !who.includes(shared.me) || Math.abs(begins - clock) > 10_000 || (game && !over())) return;
      begin({ game: kind === 1 ? "eleven" : "horse", clock: begins, seed, who });
      return;
    }
    const friend = friends.get(from);
    // The writer's own clock says when, and a wrong one never puts news far from when it came.
    friend?.queue.push({ at: Math.min(clock + 300, Math.max(clock - 2000, data[1])), data });
  });
  shared.left((id) => { friends.delete(id); leave(id); });

  let begun: ((game: Start) => void) | undefined;
  function begin(next: Start) { game = next; tries = []; gone.clear(); begun?.(next); }
  function leave(id: number) { gone.add(id); }

  function play(friend: Friend, data: readonly number[]) {
    const { player } = friend, [what, clock, index, kind] = data, arena = friend.courts[index];
    if (what === DROP) return player.guest.drop();
    if (what === CAUGHT) return player.guest.caught();
    if (what === CALLED) return player.guest.called();
    if (!arena || !kinds[kind]) return;
    if (what === ACT) {
      const [, , , , t, yaw, rise, a, b, c, d] = data;
      return player.guest.act({ kind: kinds[kind], arena, t, yaw, run: [a, b], air: [c, d], rise });
    }
    const [, , , , points, ...n] = data, flight = start(n.slice(0, 3) as V, n.slice(3, 6) as V);
    flight.w = n.slice(6, 9) as V;
    const loose = { type: "loose", flight, arena, kind: kinds[kind], points: points === 3 ? 3 : 2, made: !!n[9], green: false, error: 0 } as const;
    record(friend.id, clock, loose);
    player.guest.loose(loose);
  }
  /** The state of the game now, or nothing without one. */
  function state() {
    if (!game) return;
    return game.game === "eleven" ? { ...game, ...eleven(game, tries, gone), kind: "eleven" as const } : { ...game, ...horse(game, tries, shared.clock(), gone), kind: "horse" as const };
  }
  const over = () => state()?.winner !== undefined;

  return {
    friends: friends as ReadonlyMap<number, Friend>,
    state,
    /** Called when a game starts here, whoever started it. */
    set begun(tell: (game: Start) => void) { begun = tell; },
    /** Say where this player has a ball, and the score. Nothing puts the ball away. */
    here(at: Spot | undefined, player?: Player, points = 0, streak = 0) {
      const data = at ? [HERE, at.x, at.z, at.floor, at.gym ? 9 : at.yaw, points, streak] : [], text = data.join();
      own = player;
      if (text === told) return;
      if (!at && game) { say([GAME, shared.clock(), 0, 0, 0]); game = undefined; }
      told = text;
      spot = at;
      say(data, true);
    },
    /** Tell the others what this player just did. */
    did(n: News, courts: readonly Arena[]) {
      if (!spot || !own) return;
      const clock = Math.round(shared.clock());
      if (n.type === "loose") {
        const { p, v, w } = n.flight;
        record(shared.me, clock, n);
        say([LOOSE, clock, courts.indexOf(n.arena), kinds.indexOf(n.kind), n.points, ...p, ...v, ...w, n.made ? 1 : 0]);
      } else if (n.type === "caught") say([CAUGHT, clock]);
      else if (n.type === "called") say([CALLED, clock]);
      else if (n.type === "dropped") say([DROP, clock]);
      else if (n.type === "begun") {
        const { arena, kind, t, yaw, rise, run, air } = n.act;
        say([ACT, clock, courts.indexOf(arena), kinds.indexOf(kind), t, yaw, rise, ...run, ...air]);
      }
    },
    /** Start a game for everybody who has a ball at this spot. */
    start(kind: Start["game"]) {
      if (!spot || (game && !over())) return;
      const who = [shared.me, ...[...friends.values()].filter((f) => sameSpot(f.spot, spot)).map(({ id }) => id).sort((a, b) => a - b)].slice(0, 8);
      const clock = Math.round(shared.clock()) + 3000, seed = Math.floor(clock / 1000) % 100_000;
      say([GAME, clock, kind === "eleven" ? 1 : 2, seed, ...who]);
      begin({ game: kind, clock, seed, who });
    },
    /** Give up the game that is on. */
    quit() { if (game && !over()) say([GAME, shared.clock(), 0, 0, 0]); game = undefined; },
    /** Do what friends did up to the moment in which they are drawn. */
    update() {
      const now = shared.clock() - PAST;
      for (const friend of friends.values()) {
        friend.queue.sort((a, b) => a.at - b.at);
        while (friend.queue.length && friend.queue[0].at <= now) play(friend, friend.queue.shift()!.data);
      }
    },
    /** Pose a friend over their walk, and move their ball. */
    pose(id: number, walk: Pose, body: Body, dt: number) {
      const friend = friends.get(id);
      if (!friend) return;
      friend.player.drive(dt);
      return friend.player.animate(walk, body, dt);
    },
  };
}
export type Friends = ReturnType<typeof createFriends>;
