import assert from "node:assert/strict";
import { test } from "node:test";
import { fly, GREEN, powerAt, RIM, shoot, SWEET, type Shot } from "./ball.ts";

const run = (power: number): Shot => {
  const s = shoot(power);
  while (!s.done) fly(s, 1 / 60);
  return s;
};

test("the whole green zone scores", () => {
  for (let p = SWEET - GREEN; p <= SWEET + GREEN + 1e-9; p += 0.005) assert.equal(run(p).result, "made", `power ${p.toFixed(3)}`);
});

test("a sweet shot is a clean swish with a high arc", () => {
  const s = shoot(SWEET);
  let top = 0, rim = false;
  while (!s.result) { fly(s, 1 / 120); top = Math.max(top, s.p.y); rim ||= s.touched; }
  assert.equal(rim, false);
  assert.ok(top > RIM.y + 0.6 && top < 5, `apex ${top}`);
});

test("weak and strong shots miss", () => {
  for (const p of [0, 0.2, 0.4, 0.5, 0.9, 1]) assert.equal(run(p).result, "missed", `power ${p}`);
});

test("the meter swings between 0 and 1", () => {
  for (let t = 0; t < 6; t += 0.05) assert.ok(powerAt(t) >= 0 && powerAt(t) <= 1);
  assert.ok(Math.abs(powerAt(1.15) - 1) < 1e-9);
});
