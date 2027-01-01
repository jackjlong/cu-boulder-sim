import assert from "node:assert/strict";
import { test } from "node:test";
import { createFit, DOTS, LIGHT, onNewScreen, SMOOTHEST, timePicture } from "./fit.ts";

/** Plays for a while on a computer that needs `base` milliseconds a frame and `perMillion` more for each million dots. The
 * lighter levels take `off` that base. `most` is how many dots the window has, and `wait` what the chip needed behind the title. */
function play(base: number, perMillion: number, { start, seconds = 30, off = 0.2, most = Infinity, wait = 0, pace = (ms: number) => ms }: { start?: unknown; seconds?: number; off?: number; most?: number; wait?: number; pace?: (ms: number, i: number, t: number) => number } = {}) {
  const levels: number[] = [];
  const fit = createFit(start, (level) => levels.push(level), () => most);
  fit.begin(wait);
  for (let t = 0, i = 0; t < seconds * 1000; i++) {
    const ms = pace(Math.max(1000 / 60, base * (fit.level < LIGHT ? 1 : 1 - off) + (Math.min(DOTS[fit.level], most) / 1e6) * perMillion), i, t);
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

test("in a small window it passes over the sizes that change nothing there", () => {
  // A laptop with 1366 by 768 dots, at 30 and at 41 frames a second.
  assert.deepEqual(play(5, 32, { most: 0.89e6 }).levels, [LIGHT]);
  assert.deepEqual(play(5, 22, { most: 0.89e6 }).levels, [LIGHT]);
  // 1920 by 970: the second size takes off less than a tenth, and the third runs well.
  assert.deepEqual(play(3, 12, { most: 1.86e6 }).levels, [2]);
});

test("a slow chip starts with the picture that suits it", () => {
  const begun = (wait: number, start?: unknown) => play(0, 0, { start, wait, seconds: 0 }).levels;
  // What was measured on an M3 Pro, and with that many times more dots to draw: 2, 3.1 and 8 times, in Chrome and in Safari.
  assert.deepEqual([11.6, 12, 18, 20.5].map((wait) => begun(wait)), [[], [], [], []]);
  assert.deepEqual([24.6, 29].map((wait) => begun(wait)), [[2], [2]]);
  assert.deepEqual([53.4, 65].map((wait) => begun(wait)), [[LIGHT], [LIGHT]]);
  // The next visit starts one level sharper and comes back here at once.
  assert.deepEqual(begun(35, LIGHT), [LIGHT]);
  // The last level is only for computers that need it.
  assert.deepEqual(begun(28, SMOOTHEST), []);
  assert.deepEqual(begun(45, SMOOTHEST), [SMOOTHEST]);
  // The game goes on watching, and leaves a picture alone that runs well.
  assert.deepEqual(play(3, 11, { wait: 25 }).levels, [2]);
});

test("a start that was only held up gets its sharp picture back", () => {
  assert.deepEqual(play(40, 0.5, { wait: 38 }).levels.slice(0, 2), [3, 0]);
});

/** Times pictures on a chip that gives these answers, one after another. The page itself needs `own` milliseconds for each. */
async function time(answers: number[], own = 30) {
  let now = 0, drawn = 0;
  const wait = await timePicture(() => void ((now += own), drawn++), async () => void (now += drawn ? answers[Math.min(drawn, answers.length) - 1] : 400), () => now);
  return [wait, drawn];
}

test("one good answer is enough, whatever held up the others", async () => {
  assert.deepEqual(await time([12]), [12, 1]);
  // The page's own first moments say nothing about the chip.
  assert.deepEqual(await time([12], 90), [12, 1]);
  assert.deepEqual(await time([33, 29, 1200, 29, 34, 18]), [18, 6]);
});

test("a slow chip is not asked for long", async () => {
  assert.deepEqual(await time([66, 63, 70]), [63, 3]);
  // A chip that is only a little slow gets more chances to prove the opposite.
  assert.deepEqual(await time([31, 25, 29]), [25, 15]);
  // One that stands still gets three chances.
  assert.deepEqual(await time([1000]), [1000, 3]);
});

test("the slowest computers get a smaller picture too", () => {
  // More than half a second a frame, as long as a hidden page can take.
  assert.deepEqual(play(60, 200).levels, [LIGHT, SMOOTHEST]);
  assert.deepEqual(play(100, 1500, { seconds: 90 }).levels, [LIGHT, SMOOTHEST]);
  // Half of the frames are that long.
  assert.deepEqual(play(60, 150, { pace: (ms, i) => ms * (i % 2 ? 0.8 : 1.2) }).levels, [LIGHT, SMOOTHEST]);
});

test("when fewer dots do not help, the picture goes back, and after two more tries it stays", () => {
  assert.deepEqual(play(40, 0.5).levels, [3, 0]);
  assert.deepEqual(play(40, 0.5, { seconds: 3600 }).levels, [3, 0, 3, 0, 3, 0]);
  // Safari holds pages to 30 frames a second while a laptop saves power.
  assert.deepEqual(play(5, 2, { pace: (ms) => Math.max(ms, 1000 / 30) }).levels.slice(-1), [0]);
});

test("a computer that was busy at first still gets the picture that suits it", () => {
  // Another program holds everything up for the first nine seconds of play. The chip itself needs a smaller picture.
  const { levels, fit } = play(3, 14, { seconds: 90, pace: (ms, _, t) => (t < 9000 ? 60 : ms) });
  assert.deepEqual([levels[1], fit.level], [0, 2], `${levels}`);
});

test("it never swings back and forth", () => {
  for (let base = 2; base < 40; base += 3)
    for (let per = 0; per < 40; per += 3) {
      const { levels } = play(base, per, { seconds: 45, pace: (ms, i) => ms * (1 + 0.25 * Math.sin(i * 0.37)) });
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

test("a window gets a new picture on every screen it comes to, not only on the first", () => {
  const asked: string[] = [];
  let move = () => {}, drawn = 0;
  const matchMedia = (query: string) => (asked.push(query), { addEventListener: (_: string, then: () => void) => (move = then) });
  Object.assign(globalThis, { devicePixelRatio: 1, matchMedia });
  onNewScreen(() => drawn++);
  for (const devicePixelRatio of [2, 1, 1.25]) {
    Object.assign(globalThis, { devicePixelRatio });
    move();
  }
  assert.equal(drawn, 3);
  assert.deepEqual(asked, [1, 2, 1, 1.25].map((density) => `(resolution: ${density}dppx)`));
});

test("behind the title and after a pause nothing is measured", () => {
  const levels: number[] = [];
  const fit = createFit(0, (level) => levels.push(level));
  for (let i = 0; i < 500; i++) fit.frame(80, false);
  for (let i = 0; i < 500; i++) fit.frame(i % 12 ? 80 : 900, true);
  assert.deepEqual(levels, []);
});
