import assert from "node:assert/strict";
import { test } from "node:test";
import { loadProgress } from "./loadProgress.ts";

test("the wait after the last image advances as graphics finish, without claiming the first frame", () => {
  const shown: number[] = [];
  const progress = loadProgress((percent) => shown.push(percent));
  progress.images(1, 2);
  progress.images(2, 2);
  for (let loaded = 1; loaded <= 1000; loaded++) progress.programs({ loaded, total: 1000 });
  assert.deepEqual(shown, [50, ...Array.from({ length: 30 }, (_, i) => 70 + i)]);
});

test("graphics that finish early do not hide a pending download or send the bar backwards", () => {
  const shown: number[] = [];
  const progress = loadProgress((percent) => shown.push(percent));
  progress.programs({ loaded: 1, total: 2 });
  progress.images(9, 10);
  progress.programs({ loaded: 2, total: 2 });
  assert.deepEqual(shown, [66]);
  progress.images(10, 10);
  assert.deepEqual(shown, [66, 99]);
});

test("unknown totals and out-of-order reports never replace a useful percentage", () => {
  const shown: number[] = [];
  const progress = loadProgress((percent) => shown.push(percent));
  progress.images(1, 1);
  progress.programs({ loaded: 6, total: 9 });
  progress.programs({ loaded: 0, total: 0 });
  progress.programs({ loaded: 1, total: 9 });
  progress.programs({ loaded: 9, total: 9 });
  assert.deepEqual(shown, [70, 89, 99]);
});
