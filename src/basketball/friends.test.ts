import { test } from "node:test";
import assert from "node:assert/strict";
import { gaitPose } from "../people/gait.ts";
import { alone, type Shared } from "../together/shared.ts";
import { testRoom } from "../together/testShared.ts";
import type { V } from "./ball.ts";
import { gymCourts } from "./court.ts";
import { createFriends, type Spot } from "./friends.ts";
import { eleven, horse, HOUSE, TURN, type Start, type Try } from "./games.ts";
import { JUMP } from "./moves.ts";
import { createPlayer, type News } from "./play.ts";

const { hoop } = gymCourts[2], spot: Spot = { x: 154.6, z: -201.2, floor: hoop.floor, yaw: 0, gym: true };
const DT = 1 / 60;

/** Somebody at the free throw line of the middle court, with a computer of their own. */
function seat(shared: Shared, x: number, z = -208.2) {
  const news: News[] = [], heard: News[] = [];
  const friends = createFriends({ shared, courtAt: () => assert.fail("nobody plays outdoors"), tall: () => 1, news: (_, n) => heard.push(n) });
  const player = createPlayer((n) => { news.push(n); friends.did(n, gymCourts); }, { luck: () => 0.5 });
  const body = { x, y: hoop.floor, z, yaw: Math.atan2(x - hoop.x, z - hoop.z), vx: 0, vz: 0 };
  let up = Infinity, lift = 0;
  return {
    friends, player, body, news, heard,
    here: () => friends.here(spot, player),
    shoot(hold = JUMP.best) { player.press(body, gymCourts, body.yaw); up = hold; },
    step(others: { id: number; body: typeof body; lift: () => number }[]) {
      if ((up -= DT) <= 0) { player.release(); up = Infinity; }
      const move = player.drive(DT);
      lift = move?.lift ?? 0;
      player.animate(gaitPose(0, 0), { ...body, y: body.y + lift }, DT);
      friends.update();
      for (const other of others) friends.pose(other.id, gaitPose(0, 0), { ...other.body, y: other.body.y + other.lift() }, DT);
    },
    lift: () => lift,
  };
}
type Seat = ReturnType<typeof seat>;
/** Both computers go on for some seconds. */
function run(room: ReturnType<typeof testRoom>, seconds: number, seats: [number, Seat][], look?: () => void) {
  for (let i = 0; i < seconds * 60; i++) {
    room.pass(1000 * DT);
    for (const [id, s] of seats) s.step(seats.filter(([other]) => other !== id).map(([other, o]) => ({ id: other, body: o.body, lift: o.lift })));
    look?.();
  }
}

function pair(delay = 60) {
  const room = testRoom(delay), one = room.join("Ada"), two = room.join("Bo");
  const ada = seat(one, 154.2), bo = seat(two, 155.2);
  ada.here(); bo.here();
  run(room, 0.5, [[one.me, ada], [two.me, bo]]);
  return { room, one, two, ada, bo, seats: [[one.me, ada], [two.me, bo]] as [number, Seat][] };
}

test("a friend's shot flies the same way on the other computer", () => {
  const { room, one, ada, bo, seats } = pair();
  const real = new Map<number, V>(), seen = new Map<number, V>(), key = (s: number) => Math.round(s * 240);
  ada.shoot();
  run(room, 2.6, seats, () => {
    const mine = ada.player.flight, theirs = bo.friends.friends.get(one.me)!.player.flight;
    if (mine) real.set(key(mine.seconds), [...mine.p]);
    if (theirs) seen.set(key(theirs.seconds), [...theirs.p]);
  });
  let same = 0;
  for (const [s, p] of seen) { const q = real.get(s); if (!q) continue; same++; assert.ok(Math.hypot(...p.map((v, k) => v - q[k])) < 1e-6, `after ${s / 240} s`); }
  assert.ok(same > 40, `${same} moments compared`);
  assert.ok(ada.news.some((n) => n.type === "scored") && bo.heard.some((n) => n.type === "scored"));
  ada.player.call();
  run(room, 1.4, seats);
  assert.ok(ada.player.has && bo.friends.friends.get(one.me)!.player.has, "the ball is back in the same hands");
  assert.ok(bo.player.has, "nobody lost their own");
});

test("two people play first to eleven, and both computers name the same winner", () => {
  const { room, one, ada, bo, seats } = pair();
  ada.friends.start("eleven");
  run(room, 3.2, seats);
  assert.equal(bo.friends.state()?.kind, "eleven");
  for (let i = 0; i < 6; i++) { ada.shoot(); bo.shoot(i % 2 ? JUMP.best : 0.3); run(room, 2.4, seats); for (const s of [ada, bo]) s.player.call(); run(room, 1.2, seats); }
  const [a, b] = [ada.friends.state()!, bo.friends.state()!];
  assert.equal(a.winner, one.me);
  assert.equal(b.winner, one.me);
  assert(a.kind === "eleven" && b.kind === "eleven");
  assert.deepEqual([...a.points], [...b.points]);
});

test("two people play H-O-R-S-E: a miss from the mark is a letter on both computers", () => {
  const { room, one, two, ada, bo, seats } = pair();
  bo.body.x = ada.body.x;
  bo.friends.start("horse");
  run(room, 3.2, seats);
  bo.shoot(); run(room, 3, seats);
  for (const s of [ada, bo]) { const g = s.friends.state()!; assert(g.kind === "horse"); assert.equal(g.turn, one.me); assert(g.mark); }
  ada.shoot(0.2); run(room, 3, seats);
  for (const s of [ada, bo]) { const g = s.friends.state()!; assert(g.kind === "horse"); assert.equal(g.letters.get(one.me), 1); assert.equal(g.turn, two.me); }
  one.leave(); run(room, 0.2, [seats[1]]);
  assert.equal(bo.friends.state()!.winner, two.me, "whoever stays wins");
});

test("somebody who only walks past is not asked, and hears of the ball only to see it", () => {
  const { room, ada, seats } = pair(), cy = room.join("Cy"), passer = seat(cy, 150);
  run(room, 0.3, seats);
  ada.friends.start("eleven");
  run(room, 1, seats);
  passer.friends.update();
  assert.equal(passer.friends.state(), undefined);
  assert.equal(passer.friends.friends.size, 2);
  ada.friends.here(undefined);
  room.pass(200);
  assert.equal(passer.friends.friends.size, 1, "a ball put away is gone");
});

test("strange news from another computer does nothing", () => {
  const room = testRoom(10), bad = room.join("Bad"), s = seat(room.join("Ada"), 154);
  s.here();
  for (const data of [[9], [1], [2, 1, 2], [0, 1, 2], [1, 0, 99, 9, 0, 0, 0, 0, 0, 0, 0], [6, 0, 1, 0, 2]]) bad.tell("hoop", data);
  bad.tell("hoop", [0, spot.x, spot.z, spot.floor, 9, 0, 0]);
  bad.tell("hoop", [1, room.clock, 99, 9, 0, 0, 0, 0, 0, 0, 0]);
  room.pass(400);
  s.friends.update();
  assert.equal(s.friends.state(), undefined);
});

const start: Start = { game: "horse", clock: 0, seed: 4, who: [1, 2, 3] };
const shot = (who: number, clock: number, made = true, x = 0): Try => ({ who, clock, made, points: 2, kind: "shot", x, z: 4 });
test("the rules do not depend on the order in which shots are heard", () => {
  const tries = [shot(1, 1000), shot(2, 3000), shot(3, 5000, false), shot(1, 7000, false), shot(2, 9000)];
  const a = horse(start, tries, 9500), b = horse(start, [...tries].reverse(), 9500);
  assert.deepEqual(a, b);
  assert.deepEqual([...a.letters], [[1, 0], [2, 0], [3, 1]]);
  assert.equal(a.setter, 2);
  assert.equal(a.turn, 3);
  const t = tries.map((one) => ({ ...one, points: 3 as const }));
  assert.deepEqual(eleven(start, t), eleven(start, [...t].reverse()));
});
test("a shot from the wrong place does not count, and a turn runs out", () => {
  assert.equal(horse(start, [shot(1, 1000), shot(2, 3000, true, 3)], 4000).turn, 2);
  const late = horse(start, [shot(1, 1000)], 1000 + TURN + 1);
  assert.equal(late.letters.get(2), 1);
  assert.equal(late.turn, 3);
});
test("alone, the game itself sets the marks until the word is full", () => {
  const solo = { ...start, who: [0] }, first = horse(solo, [], 10);
  assert.equal(first.setter, HOUSE);
  assert(first.mark && first.turn === 0);
  const tries: Try[] = [];
  for (let i = 1; i < 12; i++) { const { mark } = horse(solo, tries, i * 1000); if (mark) tries.push({ ...shot(0, i * 1000, i % 2 === 0), ...mark }); }
  const end = horse(solo, tries, 12_000);
  assert.equal(end.winner, HOUSE);
  assert.equal(end.matched, 4);
  const me = seat(alone(), 154);
  me.here();
  me.friends.start("horse");
  assert.equal(me.friends.state()?.kind, "horse");
});
