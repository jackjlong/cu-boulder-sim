import assert from "node:assert/strict";
import { test } from "node:test";
import { createFit, DOTS, LIGHT, SMOOTHEST } from "./fit.ts";

/** Plays for a while on a computer that needs `base` milliseconds a frame and `perMillion` more for each million dots. The
 * lighter levels take `off` that base. */
function play(base: number, perMillion: number, { start, seconds = 60, off = 0.2, pace = (ms: number) => ms }: { start?: unknown; seconds?: number; off?: number; pace?: (ms: number, i: number) => number } = {}) {
  const levels: number[] = [];
  const fit = createFit(start, (level) => levels.push(level));
  for (let t = 0, i = 0; t < seconds * 1000; i++) {
    const ms = pace(Math.max(1000 / 60, base * (fit.level < LIGHT ? 1 : 1 - off) + (DOTS[fit.level] / 1e6) * perMillion), i);
    fit.frame(ms, true);
    t += ms;
  }
  return { fit, levels };
}

test("a computer that keeps up is left alone, hitches and all", () => {
  assert.deepEqual(play(5, 2).levels, []);
  assert.deepEqual(play(10, 4).levels, []);
  assert.deepEqual(play(5, 2, { pace: (ms, i) => (i % 40 ? ms : 180) }).levels, []);
});

test("a slower chip gets the first picture that runs well, in one step where it can", () => {
  assert.deepEqual(play(3, 9).levels, [1]);
  assert.deepEqual(play(3, 14).levels, [2]);
  assert.equal(play(5, 40, { seconds: 8 }).fit.level, LIGHT);
});

test("a slow chip draws less of the campus before the picture gets soft", () => {
  assert.deepEqual(play(18, 8).levels, [2, LIGHT]);
  // 43 frames a second are better than a soft picture, and 28 are not.
  assert.deepEqual(play(5, 24).levels, [LIGHT]);
  assert.deepEqual(play(5, 40).levels, [LIGHT, SMOOTHEST]);
  // Where drawing less brings nothing, the lawn keeps its blades.
  assert.deepEqual(play(30, 4, { off: 0 }).levels, [3, LIGHT, 3]);
});

test("when fewer dots do not help, the picture goes back and stays", () => {
  assert.deepEqual(play(40, 0.5).levels.slice(-1), [0]);
  assert.equal(play(40, 0.5, { seconds: 600 }).levels.length, 2);
  // Safari holds pages to 30 frames a second while a laptop saves power.
  assert.deepEqual(play(5, 2, { pace: (ms) => Math.max(ms, 1000 / 30) }).levels.slice(-1), [0]);
});

test("it never swings back and forth", () => {
  for (let base = 2; base < 40; base += 3)
    for (let per = 0; per < 40; per += 3) {
      const { levels } = play(base, per, { seconds: 300, pace: (ms, i) => ms * (1 + 0.25 * Math.sin(i * 0.37)) });
      assert(levels.length <= SMOOTHEST + 1, `${base} and ${per}: ${levels}`);
      // Down only, except for one last step back.
      const down = levels.slice(0, -1);
      assert.deepEqual(down, [...new Set(down)].sort(), `${base} and ${per}: ${levels}`);
    }
});

test("the next visit starts one level sharper, and nonsense starts at the sharpest", () => {
  const level = (start: unknown) => createFit(start, () => {}).level;
  assert.deepEqual([undefined, 0, 1, 3, 99, -4, 1.5, "2", null].map(level), [0, 0, 0, 2, 4, 0, 0, 0, 0]);
});

test("behind the title and after a pause nothing is measured", () => {
  const levels: number[] = [];
  const fit = createFit(0, (level) => levels.push(level));
  for (let i = 0; i < 500; i++) fit.frame(80, false);
  for (let i = 0; i < 500; i++) fit.frame(i % 12 ? 80 : 900, true);
  assert.deepEqual(levels, []);
});
