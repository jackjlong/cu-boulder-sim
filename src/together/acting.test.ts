import assert from "node:assert/strict";
import { test } from "node:test";
import { bone, place, type Pose } from "../people/skeleton.ts";
import { hints } from "../screens/hintArea.ts";
import { danceMove } from "../social/moves.ts";
import { createActing, partnerOf } from "./acting.ts";
import { createDancer, dapTurn } from "./moving.ts";
import { clearLine } from "./sight.ts";
import type { ToServer } from "./wire.ts";

const person = (over: object = {}) => ({ id: 5, on: true, x: 1.2, y: 0, z: 0, away: 1.2, mode: "foot" as const, speed: 0, doing: "nothing" as const, ...over });

test("a dap is offered to the closest person who stands within reach with free hands", () => {
  const me = { x: 0, y: 0, z: 0 };
  assert.equal(partnerOf([person({ id: 1, x: 1.6 }), person({ id: 2 })], me)?.id, 2);
  for (const not of [{ x: 2.1 }, { x: 0.2 }, { y: 1 }, { speed: 2 }, { mode: "scooter" }, { doing: "party" }, { on: false }]) assert.equal(partnerOf([person(not)], me), undefined, JSON.stringify(not));
});

test("both hands of a dap meet, however the two stand and face", () => {
  const base = danceMove(0, 0, 0);
  for (const [x, z] of [[1.2, 0], [-0.7, 0.8], [0, -1.6], [1.85, 0]])
    for (const yaw of [0, 2, -3]) {
      const me = { x: 0, y: 0, z: 0, yaw },
        other = { x, y: 0.05, z, yaw: 1 };
      const hand = (a: typeof me, b: typeof me) => {
        const [hx, hy, hz] = place(dapTurn(base, 0.8, a, b)).at[bone.fingersR];
        return [a.x + hx * Math.cos(a.yaw) + hz * Math.sin(a.yaw), a.y + hy, a.z - hx * Math.sin(a.yaw) + hz * Math.cos(a.yaw)];
      };
      const p = hand(me, other),
        q = hand(other, me);
      assert(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.06, `${x} ${z} ${yaw}: ${p} and ${q}`);
    }
});

test("two dancers move together, and a new dance does not begin with a jump", () => {
  const a = createDancer(3),
    b = createDancer(3);
  for (let t = 0; t < 3; t += 0.1) assert.deepEqual(a(1000 + t, 1), b(1000 + t, 1));
  const hand = (pose: Pose) => place(pose).at[bone.handR];
  let last = hand(a(1003, 1));
  for (let t = 1003.01; t < 1003.5; t += 0.01) {
    const next = hand(a(t, 2));
    assert(Math.hypot(...next.map((v, i) => v - last[i])) < 0.12, `a hand jumps at ${t}`);
    last = next;
  }
});

test("a name is hidden behind a hall, and shows under a porch and over a low wall", () => {
  const hall = (x: number) => (x > 10 && x < 30 ? 12 : -Infinity);
  const eye = { x: 0, y: 2.5, z: 0 },
    at = (x: number, y = 1.8) => ({ x, y, z: 0 });
  assert(clearLine(eye, at(8), hall));
  assert(!clearLine(eye, at(40), hall));
  assert(clearLine({ ...eye, y: 30 }, at(80, 1.8), hall));
  assert(clearLine(eye, at(12), hall), "under the edge of the roof");
  assert(!clearLine(eye, at(22), hall), "deep inside");
  assert(clearLine(eye, at(40), (x) => (x > 10 && x < 11 ? 1.2 : -Infinity)));
});

test("the keys do nothing alone, and speak, dance and dap in company", () => {
  Object.assign(globalThis, { document: { body: { classList: { contains: () => false } } } });
  const said: ToServer[] = [],
    own: number[] = [];
  let held: unknown = null;
  const walker = { position: { x: 0, y: 0, z: 0 }, speed: 0, airborne: false, ride: undefined, inside: undefined, yaw: 0 };
  const student = { hold: (pose: unknown) => void (held = pose), holds: (pose: unknown) => held === pose, get free() { return !held; }, greet: () => true, facing: 1 };
  const people = [person()];
  const acting = createActing({ walker, student, tell: (m: ToServer) => (said.push(m), true), chat: { open: () => false, close() {} }, say: (n: number) => own.push(n), people: () => people, beat: () => 0 } as unknown as Parameters<typeof createActing>[0]);
  acting.update(0.1, false);
  for (const code of ["Enter", "Digit1", "KeyF"]) assert.equal(acting.key(code), false, code);

  acting.update(0.1, true);
  assert(hints.uses("F", ""));
  assert(acting.key("KeyF"));
  assert.deepEqual(said.pop(), { type: "act", act: "dap", to: 5 });
  hints.put("bus", "action", { keys: [{ key: "F", does: "Sit" }] });
  assert.equal(acting.key("KeyF"), false, "the bus has the key");
  hints.put("bus", "action");

  assert(acting.key("Enter"));
  assert(acting.key("Digit8"));
  assert.deepEqual([said.pop(), own.pop()], [{ type: "say", phrase: 7 }, 7]);
  assert.equal(acting.key("Digit8"), false, "the phrases are closed again");

  hints.put("ride", "notice", { keys: [{ key: "1", does: "Jetpack" }] });
  assert.equal(acting.key("Digit1"), false, "the strip of rides has the digits");
  hints.put("ride", "notice");

  assert(acting.key("Digit2"));
  acting.update(0.1, true);
  assert.deepEqual([acting.doing, acting.facing], ["step", 1]);
  assert(!hints.uses("F", ""), "nobody daps while dancing");
  walker.speed = 2;
  acting.update(0.1, true);
  assert.deepEqual([acting.doing, held], ["nothing", null]);
});
