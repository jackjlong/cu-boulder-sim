import assert from "node:assert/strict";
import { test } from "node:test";
import { alone } from "../together/shared.ts";
import { testRoom } from "../together/testShared.ts";
import { campusWorld } from "../testWorld.ts";
import { ARCH, clockText, courses, crossing, entry, grid, kindOf, ordinal, RING, type Gate } from "./courses.ts";
import { createRules, done, last } from "./rules.ts";
import { along, createRecorder, tidyRun } from "./runs.ts";

const at = (x: number, z: number, y = 0) => ({ x, y, z });
/** A point against a gate: so far past it and so far to its right. */
const by = ({ x, z, yaw }: Gate, ahead: number, aside: number, y = 0) => at(x - Math.sin(yaw) * ahead + Math.cos(yaw) * aside, z - Math.cos(yaw) * ahead - Math.sin(yaw) * aside, y);

test("a gate counts for whoever goes through it, at the instant they do, and not for whoever goes by", () => {
  const arch = courses[0].gates[2];
  const met = crossing(arch, by(arch, -1, 1), by(arch, 3, 1), 0)!;
  assert(met.hit && Math.abs(met.part - 0.25) < 1e-9);
  assert.equal(crossing(arch, by(arch, -3, 0), by(arch, -1, 0), 0), undefined);
  assert.equal(crossing(arch, by(arch, -1, ARCH + 3), by(arch, 1, ARCH + 3), 0)!.hit, false);
  // Somebody who comes back to it from the far side has gone through it too, and flying over it is no way round.
  assert(crossing(arch, by(arch, 1, 0), by(arch, -1, 0), 0)!.hit);
  assert.equal(crossing(arch, by(arch, -1, 0, 20), by(arch, 1, 0, 20), 0)!.hit, false);
  const ring: Gate = { x: 10, z: 5, y: 40, yaw: 1 };
  assert(crossing(ring, by(ring, -2, 3, 42), by(ring, 2, 3, 42), 0)!.hit);
  assert.equal(crossing(ring, by(ring, -2, 0, 40 - RING - 4), by(ring, 2, 0, 40 - RING - 4), 0)!.hit, false);
});

test("every course can be ridden: the gates stand apart, clear of the walls, and the racers have room at the start", () => {
  const walls = campusWorld.rings.flatMap((ring) => ring.map((p, i) => [p, ring[(i + 1) % ring.length]] as const));
  const away = ({ x, z }: { x: number; z: number }) =>
    Math.min(...walls.map(([{ x: ax, z: az }, { x: bx, z: bz }]) => {
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)));
      return Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z);
    }));
  assert.equal(new Set(courses.map(({ id }) => id)).size, courses.length);
  for (const course of courses) {
    assert(course.length > 300 && course.length < 1700, course.id);
    course.gates.forEach((gate, i) => {
      const next = course.gates[i + 1];
      if (next) assert(Math.hypot(next.x - gate.x, next.z - gate.z) > 18, `${course.id} ${i}`);
      // Room to go through the middle of an arch.
      if (gate.y === undefined) assert(away(gate) > 2, `${course.id} ${i} is ${away(gate)} m from a wall`);
    });
    for (let i = 0; i < 6; i++) assert(away(grid(course, i)) > 0.8, `${course.id} place ${i}`);
  }
});

test("a ride races only against its own kind, and only what flies goes over the roofs", () => {
  const [quad, , , roofs] = courses;
  assert.equal(kindOf("scooter"), kindOf("bike"));
  assert.equal(new Set(["bike", "skateboard", "board", "jetpack"].map(kindOf)).size, 4);
  assert.equal(entry(quad, "skateboard"), kindOf("skateboard"));
  assert.equal(entry(quad), kindOf("bike"));
  assert.equal(entry(roofs, "skateboard"), kindOf("jetpack"));
  assert.equal(entry(roofs, "board"), kindOf("board"));
  assert.deepEqual([clockText(64_250), clockText(9_999), ordinal(1), ordinal(2), ordinal(3), ordinal(11), ordinal(22)], ["1:04.2", "0:09.9", "1st", "2nd", "3rd", "11th", "22nd"]);
});

test("two race and a third comes late: everyone sees the same places and times", () => {
  const room = testRoom(60);
  const [ada, bo] = [room.join("Ada"), room.join("Bo")];
  const [a, b] = [createRules(ada), createRules(bo)];
  a.start(0, 0, 10_000);
  room.pass(1000);
  const cy = room.join("Cy"),
    c = createRules(cy);
  room.pass(100);
  assert.equal(b.offer!.course, 0);
  b.join(b.offer!);
  c.join(c.offer!);
  room.pass(100);
  for (const rules of [a, b, c]) assert.deepEqual([rules.now!.go, rules.now!.others.size, rules.offer], [a.now!.go, 2, undefined]);
  // The one who asked for the race may start it sooner, and everyone hears of it.
  a.hurry(3500);
  room.pass(100);
  assert.equal(b.now!.go, a.now!.go);
  assert(b.now!.go - room.clock < 3500);
  // Between the same gates the nearer one is ahead.
  const gate = courses[0].gates[1];
  ada.stand(gate.x + 30, 0, gate.z);
  bo.stand(gate.x + 10, 0, gate.z);
  cy.stand(gate.x + 20, 0, gate.z);
  assert.deepEqual(a.order({ x: gate.x + 30, z: gate.z }).map(({ name }) => name), ["Bo", "Cy", "You"]);
  const end = last(a.now!);
  for (let i = 1; i <= end; i++) {
    a.pass(i * 5000);
    b.pass(i * 5000 + 300);
    room.pass(100);
  }
  assert(done(b.now!, b.now!.others.get(ada.me)!));
  assert.deepEqual(a.order(at(0, 0)).map(({ name, at }) => [name, at]), [["You", end * 5000], ["Bo", end * 5000 + 300], ["Cy", 0]]);
  assert.deepEqual(b.order(at(0, 0)).map(({ name }) => name), ["Ada", "You", "Cy"]);
  // A time stands after its racer goes home. Somebody who never came in is taken off.
  ada.leave();
  cy.leave();
  assert.deepEqual(b.order(at(0, 0)).map(({ name }) => name), ["Ada", "You"]);
});

test("a race goes on without the one who started it, and nonsense from the net changes nothing", () => {
  const room = testRoom(20);
  const [ada, bo, cy] = [room.join("Ada"), room.join("Bo"), room.join("Cy")];
  const [a, b] = [createRules(ada), createRules(bo)];
  a.start(1, 1, 5000);
  room.pass(50);
  const { number } = a.now!;
  b.join(b.offer!);
  room.pass(50);
  for (const data of [[], [1], [1, cy.me, 5, 99, 0, room.clock + 900], [1, cy.me, 5, 3, 0, room.clock + 900], [1, cy.me, 5, 0, 0, room.clock + 9e6], [1, ada.me, number, 0, 0, 0], [3, ada.me, number, 99, 5], [3, ada.me, number, 1.5, 5], [3, ada.me, number, 2, -5], [7, 7, 7]]) cy.tell("race", data);
  room.pass(50);
  assert.equal(b.offer, undefined);
  assert.deepEqual([...b.now!.others.values()].filter(({ passed }) => passed), []);
  assert.equal(b.now!.go, a.now!.go);
  a.quit();
  room.pass(6000);
  assert.deepEqual([b.now!.others.size, b.order(at(0, 0)).length], [0, 1]);
  b.pass(3000);
  assert.equal(b.now!.mine.passed, 1);
});

test("alone it is a race all the same", () => {
  const rules = createRules(alone());
  const race = rules.start(3, 3, 4000);
  assert.equal(rules.offer, undefined);
  for (let i = 1; i <= last(race); i++) rules.pass(i * 1000);
  assert(done(race, race.mine));
  rules.pass(1e6);
  assert.equal(race.mine.at, last(race) * 1000);
  rules.quit();
  assert.equal(rules.now, undefined);
});

test("the best run comes back from storage as it was ridden, and anything else is left out", () => {
  const record = createRecorder();
  record.begin();
  const rode = (ms: number) => ({ x: 20 * Math.sin(ms / 4000), y: 1, z: 20 * Math.cos(ms / 4000), yaw: 3 + ms / 4000, pitch: 0, lean: 0.2 });
  for (let ms = 0; ms < 9000; ms += 16) record.keep(ms, rode(ms));
  const run = record.run(8990, "bike", [4000, 8990]);
  const back = tidyRun(JSON.parse(JSON.stringify(run)), 2)!;
  for (let ms = 100; ms < 8700; ms += 37) {
    const now = along(back, ms),
      then = rode(ms);
    assert(Math.hypot(now.x - then.x, now.z - then.z) < 0.12, `${ms} ms`);
    assert(Math.abs(Math.sin(now.yaw - then.yaw)) < 0.06 && Math.abs(now.speed - 5) < 0.4);
  }
  assert(Number.isFinite(along(back, -50).x) && Number.isFinite(along(back, 1e7).x));
  for (const bad of [undefined, 3, {}, { ...run, splits: [1] }, { ...run, mode: "bus" }, { ...run, path: [1, 2] }, { ...run, path: run.path.map(() => null) }]) assert.equal(tidyRun(bad, 2), undefined);
  // A minute and a half fits in the storage of a browser many times over.
  assert(JSON.stringify(run).length < 9 * 5 * 6 * 8);
});
