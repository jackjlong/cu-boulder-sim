import assert from "node:assert/strict";
import { test } from "node:test";
import { createSharing } from "./sharing.ts";
import type { ToServer } from "./wire.ts";

function setup() {
  const said: ToServer[] = [],
    room = { me: 0, time: undefined as number | undefined, people: [] as { id: number; name: string; x: number; y: number; z: number; track?: unknown }[] };
  return { said, room, ...createSharing({ me: () => room.me, clock: () => room.time, people: () => room.people, tell: (m) => said.push(m) > 0 }) };
}

test("the shared clock is the computer's own until a room is found, and never runs backwards in it", () => {
  const { shared, room } = setup();
  assert(Math.abs(shared.clock() - Date.now()) < 100);
  room.time = Date.now() - 180_000;
  assert.equal(shared.clock(), room.time, "a wrong clock on this computer is put right once");
  room.time += 1000;
  const time = shared.clock();
  room.time -= 40;
  assert.equal(shared.clock(), time);
});

test("news goes out only in a room, and what is kept is told again in the next one", () => {
  const { shared, room, said, welcome } = setup();
  shared.tell("race", [1, 2], true);
  shared.tell("hoop", [3]);
  assert.deepEqual([said, shared.me], [[], 0]);
  room.me = 7;
  welcome();
  assert.deepEqual(said.splice(0), [{ type: "game", game: "race", data: [1, 2], keep: true }]);
  shared.tell("hoop", [3]);
  shared.tell("race", [], true);
  assert.deepEqual(said.splice(0), [{ type: "game", game: "hoop", data: [3] }, { type: "game", game: "race", data: [], keep: true }]);
  welcome();
  assert.deepEqual(said, []);
});

test("every listener of a game hears its news, and hears who left", () => {
  const { shared, room, news, left } = setup(),
    heard: unknown[] = [];
  shared.hear("race", (...n) => heard.push(["a", ...n]));
  shared.hear("race", (...n) => heard.push(["b", ...n]));
  shared.hear("hoop", () => assert.fail("another game"));
  shared.left((id) => heard.push(id));
  news({ type: "game", id: 4, game: "race", data: [9], clock: 5 });
  left([4, 5]);
  assert.deepEqual(heard, [["a", 4, [9], 5], ["b", 4, [9], 5], 4, 5]);
  room.people = [{ id: 4, name: "Maya", x: 1, y: 2, z: 3, track: {} }, { id: 5, name: "Theo", x: 0, y: 0, z: 0 }];
  assert.deepEqual(shared.others().map(({ name }) => name), ["Maya"], "nobody knows yet where Theo is");
});
