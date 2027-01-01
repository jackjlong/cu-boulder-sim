import { createTrail } from "./props.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { fly, goal, kickOff, net, powerFor, spotFor, straightAt, type Flight, type Hit } from "./ball.ts";
import { holdFor, hookFor, keepBest, ladder, meter, MISSES, newContest, readBest, record, SAFE, windFor, windWords } from "./contest.ts";
import { createDay } from "./day.ts";
import { seats } from "../stadium/plan.ts";

const still = { x: 0, z: 0 };
function run(f: Flight, wind = still) {
  const hits: Hit[] = [];
  let top = f.p.y;
  while (!f.done) { fly(f, wind, 1 / 60); hits.push(...f.hits.map(({ what }) => what)); top = Math.max(top, f.p.y); }
  return { f, hits, top };
}
const shot = (yards: number, power: number, { side = 0, off = 0, curl = 0, wind = still } = {}) => {
  const spot = spotFor(yards, side);
  return run(kickOff(spot, power, straightAt(spot) + off, curl), wind);
};

test("a kick with enough power is good from every spot, and one with too little is short", () => {
  for (const yards of ladder)
    for (const side of [-1, 0, 1]) {
      const need = powerFor(yards, side)!;
      assert(need > 0.1 && need < 1, `${yards} yards needs ${need}`);
      assert.equal(shot(yards, Math.min(1, need + 0.01), { side }).f.outcome, "good", `${yards} from ${side}`);
      assert.equal(shot(yards, need * 0.8, { side }).f.outcome, "short");
    }
  assert(powerFor(50)! > powerFor(30)!, "farther needs more");
  assert(powerFor(50)! < SAFE, "50 yards can be made without a hook");
  assert.equal(powerFor(80), undefined);
});

test("a straight kick flies like a real one", () => {
  const { f, top } = shot(40, powerFor(40)! + 0.02);
  assert(f.settled! > 1.8 && f.settled! < 3.2, `${f.settled} s to the goal`);
  assert(top - spotFor(40).y > 8 && top - spotFor(40).y < 20, `${top} high`);
});

test("wide to either side, and the names are the kicker's own left and right", () => {
  const p = powerFor(40)! + 0.05;
  assert.equal(shot(40, p, { off: 0.12 }).f.outcome, "wide right");
  assert.equal(shot(40, p, { off: -0.12 }).f.outcome, "wide left");
  // The kicker looks south, so a kick to the right goes west.
  assert(kickOff(spotFor(40), 0.5, 0.2).v.x < 0);
});

test("wind pushes the ball its own way, and a head wind costs distance", () => {
  const p = powerFor(45)! + 0.03;
  const across = (x: number) => { const f = kickOff(spotFor(45), p, 0); while (f.p.z < goal.z && !f.done) fly(f, { x, z: 0 }, 1 / 240); return f.p.x - goal.x; };
  assert(across(5) > 0.8 && across(5) < 5);
  assert(Math.abs(across(5) + across(-5)) < 0.1);
  assert(Math.abs(across(0)) < 0.02);
  assert.equal(shot(45, p, { wind: { x: 0, z: -7 } }).f.outcome, "short");
  assert.equal(shot(45, p, { wind: { x: 0, z: 5 } }).f.outcome, "good");
});

test("the crossbar and the uprights send the ball away", () => {
  let bar = 0, post = 0, fell = 0, through = 0;
  for (let i = 0; i < 60; i++) {
    const { f, hits } = shot(35, powerFor(35)! - 0.03 + i * 0.001);
    if (hits.includes("bar")) { bar++; f.outcome === "good" ? through++ : fell++; }
    if (hits.includes("bar")) assert(f.hits.length < 9);
  }
  for (let i = 0; i < 60; i++) {
    const { f, hits } = shot(35, 0.6, { off: 0.07 + i * 0.001 });
    if (!hits.includes("post")) continue;
    post++;
    assert(f.outcome === "good" || f.outcome === "no good" || f.outcome === "wide right", f.outcome);
  }
  assert(bar > 3, `${bar} hits on the bar`);
  assert(fell > 0, "some fall back");
  assert(through > 0, "some bounce over");
  assert(post > 3, `${post} hits on a post`);
});

test("the ball never passes through the bar", () => {
  for (let i = 0; i < 40; i++) {
    const f = kickOff(spotFor(25), powerFor(25)! - 0.05 + i * 0.002, 0);
    while (!f.done) {
      fly(f, still, 1 / 480);
      if (Math.abs(f.p.x - goal.x) < goal.half) assert(Math.hypot(f.p.y - goal.bar, f.p.z - goal.z) > goal.barR + 0.05);
    }
  }
});

test("a good kick stays good, and the ball comes to rest in the net, on the turf or in the crowd", () => {
  const { f, hits } = shot(20, 0.65);
  assert.equal(f.outcome, "good");
  assert(hits.includes("net"));
  assert(f.p.z < net.z);
  const far = shot(20, 1);
  assert(far.f.caught || far.hits.includes("net") || far.hits.includes("crowd"));
});

test("hitting too hard hooks left, and the safe part does not", () => {
  assert.equal(hookFor(SAFE), 0);
  assert(hookFor(1) < 0);
  const f = kickOff(spotFor(55), 1, 0, hookFor(1));
  while (f.p.z < goal.z && !f.done) fly(f, still, 1 / 240);
  assert(f.p.x > goal.x + 2, "left of someone who looks south is east");
});

test("the power bar climbs, falls back and stays inside 0 to 1", () => {
  assert.equal(meter(0), 0);
  let top = 0;
  for (let t = 0; t < 8; t += 0.01) { const m = meter(t); assert(m >= 0 && m <= 1); top = Math.max(top, m); }
  assert(top > 0.99);
  for (let p = 0; p <= 1; p += 0.05) assert(Math.abs(meter(holdFor(p)) - p) < 1e-9, `holding ${holdFor(p)} s gives ${p}`);
});

test("the wind in words tells the kicker, who looks south, where it comes from", () => {
  for (const [x, z, says] of [[3, 0, "from the right"], [-3, 0.5, "from the left"], [0, 3, "from behind"], [0.4, -3, "from ahead"], [-3, 3, "from the left and from behind"]] as const)
    assert.equal(windWords({ x, z, mph: 7 }), `Wind 7 mph ${says}`);
  assert.equal(windWords({ x: 0, z: 0, mph: 0 }), "No wind");
});

test("scoring: three points a kick, farther each time, three misses end it", () => {
  const c = newContest(4);
  assert.equal(c.yards, 20);
  for (let i = 0; i < ladder.length + 3; i++) {
    const from: number = c.yards;
    assert(Math.hypot(c.wind.x, c.wind.z) < 8);
    record(c, "good");
    assert.equal(c.points, 3 * (i + 1));
    assert.equal(c.longest, from);
    assert(c.yards > from);
  }
  assert(ladder.at(-1)! > 50 && c.yards === ladder.at(-1)! + 4);
  const at = c.yards;
  for (let i = 1; i <= MISSES; i++) {
    assert.equal(c.over, false);
    record(c, i % 2 ? "short" : "wide left");
    assert.equal(c.misses, i);
    assert.equal(c.yards, at, "a miss is tried again from the same distance");
  }
  assert.equal(c.over, true);
  const kicks = c.kicks;
  record(c, "good");
  assert.equal(c.kicks, kicks, "nothing counts after the end");
});

test("a contest goes on after two misses and ends with the third", () => {
  const c = newContest(8), kick = (outcome: "good" | "short") => record(c, outcome).over;
  assert.deepEqual([kick("short"), kick("good"), kick("short"), kick("good"), kick("short")], [false, false, false, false, true]);
  assert.deepEqual([c.points, c.misses, c.kicks], [6, 3, 5]);
});

test("the wind is steady for a seed, calm at first and stronger later", () => {
  assert.deepEqual(windFor(3, 5, 4), windFor(3, 5, 4));
  const mean = (made: number) => { let s = 0; for (let i = 0; i < 200; i++) s += windFor(i, 1 + made, made).mph; return s / 200; };
  assert(windFor(9, 0, 0).mph <= 2);
  assert(mean(12) > mean(2) + 4);
});

test("the best run is kept, and a broken store does no harm", () => {
  const box = new Map<string, string>();
  const store = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v) };
  assert.deepEqual(readBest(store), { points: 0, longest: 0 });
  assert.equal(keepBest(store, { points: 9, longest: 30 }), true);
  assert.equal(keepBest(store, { points: 6, longest: 60 }), false);
  assert.equal(keepBest(store, { points: 9, longest: 34 }), true);
  assert.deepEqual(readBest(store), { points: 9, longest: 34 });
  for (const k of box.keys()) box.set(k, "{broken");
  assert.deepEqual(readBest(store), { points: 0, longest: 0 });
  assert.deepEqual(readBest(undefined), { points: 0, longest: 0 });
  const shut = { getItem: () => { throw new Error("no"); }, setItem: () => { throw new Error("no"); } };
  assert.doesNotThrow(() => keepBest(shut, { points: 3, longest: 20 }));
});

test("the day changes once for each change, and its clock runs only on game day", () => {
  const day = createDay(), heard: string[] = [];
  const stop = day.on((now) => heard.push(now));
  day.tick(5);
  assert.equal(day.seconds, 0);
  day.set("ordinary");
  day.set("game");
  day.set("game");
  day.tick(61);
  assert.equal(day.seconds, 61);
  day.set("ordinary");
  assert.equal(day.seconds, 0);
  stop();
  day.set("game");
  assert.deepEqual(heard, ["game", "ordinary"]);
});

test("the ground has 43,282 seats", () => {
  let n = 0;
  for (const _ of seats()) n++;
  assert.equal(n, 43282);
});

test("the trail behind the ball starts afresh for every kick", () => {
  const trail = createTrail();
  for (let kick = 0; kick < 3; kick++) { for (let i = 0; i < 5; i++) trail.follow(i, 2, 0, 20, 0.016); assert.ok(trail.mesh.visible); trail.clear(); assert.ok(!trail.mesh.visible); }
});
