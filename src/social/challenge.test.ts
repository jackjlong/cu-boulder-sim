import assert from "node:assert/strict";
import { test } from "node:test";
import { challenge, interval } from "./challenge.ts";

test("each dance call counts once, changes moves and finishes after six rounds", () => {
  const game = challenge(() => 0);
  for (let i = 0; i < 6; i++) {
    const target = game.target;
    assert.equal(game.pick(target), true);
    assert.equal(game.pick(target), false);
    game.update(interval);
    if (i < 5) assert.notEqual(game.target, target);
  }
  assert.equal(game.done, true);
  assert.match(game.label, /6\/6 matched/);
  assert.equal(game.pick(0), false);
});

test("missed and unanswered calls award no points", () => {
  const game = challenge(() => 0.9);
  game.pick(0);
  assert.match(game.label, /Missed/);
  game.update(interval * 7);
  assert.match(game.label, /0\/6 matched/);
});
