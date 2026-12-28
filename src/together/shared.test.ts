import assert from "node:assert/strict";
import { test } from "node:test";
import { alone } from "./shared.ts";
import { testRoom } from "./testShared.ts";

test("alone there is nobody, and everything still answers", () => {
  const shared = alone();
  assert.deepEqual([shared.me, shared.others()], [0, []]);
  assert(Math.abs(shared.clock() - Date.now()) < 5000);
  shared.hear("race", () => assert.fail("heard something"));
  shared.tell("race", [1], true);
  shared.left(() => assert.fail("somebody left"));
});

test("the room for tests carries news the way the server does", () => {
  const room = testRoom(50);
  const [ada, bo] = [room.join("Ada"), room.join("Bo")];
  const heard: unknown[] = [];
  for (const [who, player] of [["ada", ada], ["bo", bo]] as const) player.hear("race", (from, data, clock) => heard.push([who, from, data, clock - room.clock]));
  ada.tell("race", [1, 2], true);
  ada.tell("race", [3]);
  room.pass(40);
  assert.deepEqual(heard, []);
  room.pass(20);
  assert.deepEqual(heard.map((row) => (row as unknown[]).slice(0, 3)), [["bo", ada.me, [1, 2]], ["bo", ada.me, [3]]]);
  const cy = room.join("Cy"), late: unknown[] = [];
  cy.hear("race", (from, data) => late.push([from, data]));
  room.pass(60);
  assert.deepEqual(late, [[ada.me, [1, 2]]]);
  ada.stand(4, 5, 6);
  assert.deepEqual(bo.others().map(({ name, x }) => [name, x]), [["Ada", 4], ["Cy", 0]]);
  const gone: number[] = [];
  bo.left((id) => gone.push(id));
  ada.leave();
  assert.deepEqual([gone, bo.others().length], [[ada.me], 1]);
});
