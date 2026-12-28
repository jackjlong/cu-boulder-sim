import assert from "node:assert/strict";
import { test } from "node:test";
import { createClock, createTrack } from "./track.ts";
import { createPost, SLOWEST } from "./post.ts";
import { BEAT, type Moment } from "./wire.ts";

const rest: Moment = { x: 0, y: 0, z: 0, yaw: 0, speed: 0, pitch: 0, lean: 0, steer: 0, power: 0, jump: 0, mode: "foot", doing: "nothing" };

/** One player at 60 frames a second, a server that beats, and a viewer. `delay` gives the milliseconds each message takes. */
function play(path: (seconds: number) => Moment, seconds: number, delay: (n: number) => number, { watch = 60, skew = 123456 } = {}) {
  const post = createPost(),
    clock = createClock();
  const up: { at: number; place: Moment }[] = [],
    down: { at: number; clock: number; place: Moment }[] = [];
  let latest: Moment | undefined,
    track: ReturnType<typeof createTrack> | undefined,
    n = 0,
    lastUp = 0,
    lastDown = 0,
    beat = 37;
  const seen: (Moment & { t: number })[] = [];
  for (let ms = 0, frame = 0; ms < seconds * 1000; ms++) {
    if (ms >= (frame * 1000) / 60) {
      const place = path(ms / 1000);
      // Messages stay in order, so one that is late holds up those behind it.
      if (post.due(place, ms, true)) up.push({ at: (lastUp = Math.max(lastUp, ms + delay(n++))), place });
      if (track && frame % (60 / watch) === 0) seen.push({ ...track.show(clock.draw(ms, 1 / watch), 1 / watch), t: ms / 1000 });
      frame++;
    }
    while (up.length && up[0].at <= ms) latest = up.shift()!.place;
    if (ms >= beat) {
      beat += BEAT;
      if (latest) down.push({ at: (lastDown = Math.max(lastDown, ms + delay(n++))), clock: ms + skew, place: latest });
      latest = undefined;
    }
    while (down.length && down[0].at <= ms) {
      const { clock: when, place } = down.shift()!;
      clock.hear(when, ms);
      if (track) track.hear(place, when);
      else track = createTrack(place, when);
    }
  }
  return seen;
}
/** A repeatable delay between two bounds, in milliseconds. */
const uneven = (least: number, most: number) => {
  let seed = 7;
  return () => least + ((seed = (seed * 16807) % 2147483647) / 2147483647) * (most - least);
};
const steps = (seen: (Moment & { t: number })[]) => seen.slice(1).map((m, i) => Math.hypot(m.x - seen[i].x, m.z - seen[i].z) / (m.t - seen[i].t));

test("someone who runs in a straight line is seen at an even speed, however unevenly the messages come", () => {
  const run = (t: number): Moment => ({ ...rest, z: -7 * t, speed: 7 });
  for (const [least, most, slack] of [[20, 25, 0.1], [20, 70, 0.2], [60, 160, 0.6]]) {
    const speeds = steps(play(run, 12, uneven(least, most))).slice(240);
    const worst = Math.max(...speeds.map((v) => Math.abs(v / 7 - 1)));
    assert(worst < slack, `messages that take ${least} to ${most} ms: speed is off by ${(worst * 100).toFixed(0)} percent`);
  }
});

test("someone is drawn a quarter of a second late at the most on an ordinary network", () => {
  const seen = play((t) => ({ ...rest, z: -7 * t, speed: 7 }), 8, uneven(20, 40));
  const late = seen.at(-1)!.t + seen.at(-1)!.z / 7;
  assert(late > 0.1 && late < 0.33, `${late} s late`);
});

test("a stop does not run on, and a start does not creep", () => {
  // Stands for 4 s, runs for 2 s, and stands again.
  const path = (t: number): Moment => ({ ...rest, z: -7 * Math.min(2, Math.max(0, t - 4)), speed: t > 4 && t < 6 ? 7 : 0 });
  const seen = play(path, 9, uneven(20, 60));
  for (const m of seen) {
    if (m.t < 4) assert(Math.abs(m.z) < 0.01, `moves ${m.z} m before the start`);
    assert(m.z > -14.3, `ran on to ${m.z}`);
    if (m.t > 7) assert(Math.abs(m.z + 14) < 0.05 && m.speed === 0, `stands at ${m.z}`);
  }
  for (const [i, m] of seen.entries()) if (i) assert(m.z <= seen[i - 1].z + 0.06, `went back at ${m.t}`);
});

test("when news stops somebody goes on for a moment, stands, and later catches up without a jump", () => {
  const run = (t: number): Moment => ({ ...rest, x: 5 * t, yaw: -Math.PI / 2, speed: 5 });
  let n = 0;
  // Everything sent in the fourth second arrives after it.
  const seen = play(run, 8, () => (n++ > 60 && n < 64 ? 1200 : 25));
  const speeds = steps(seen);
  assert(speeds.some((v, i) => v < 0.01 && seen[i].t > 3), "never stood still");
  assert(Math.max(...speeds) < 32, `jumped at ${Math.max(...speeds)} m/s`);
  assert(Math.abs(seen.at(-1)!.x - 5 * seen.at(-1)!.t) < 2.8, "never caught up");
});

test("a jump on the map is a jump, and the way round the compass is the short one", () => {
  const seen = play((t) => ({ ...rest, x: t < 3 ? 0 : 400, yaw: t < 3 ? 3.1 : -3.1 }), 6, uneven(20, 60));
  for (const { x, yaw } of seen) {
    assert(x === 0 || x === 400, `slid through ${x}`);
    assert(Math.abs(yaw) > 3, `turned through ${yaw}`);
  }
  assert.equal(seen.at(-1)!.x, 400);
});

test("the clock never runs backwards and stays behind", () => {
  const clock = createClock(),
    delay = uneven(20, 300);
  let shown = -Infinity;
  for (let ms = 0; ms < 20000; ms += 16) {
    if (ms % 96 === 0) clock.hear(ms + 5000 - delay(), ms);
    const next = clock.draw(ms, 0.016);
    if (ms > 3000) assert(next > shown && next < clock.now(ms) - 100);
    shown = next;
  }
});

test("places are sent ten times a second while something changes, and seldom otherwise", () => {
  const count = (path: (t: number) => Moment, company: boolean, fps: number) => {
    const post = createPost();
    let sent = 0;
    for (let i = 0; i < 20 * fps; i++) if (post.due(path(i / fps), (i * 1000) / fps, company)) sent++;
    return sent;
  };
  const run = (t: number): Moment => ({ ...rest, x: 5 * t, speed: 5 });
  for (const fps of [30, 60, 75, 120, 144]) {
    const sent = count(run, true, fps);
    assert(sent > 170 && sent <= 201, `${sent} in 20 s at ${fps} frames a second`);
  }
  assert.equal(count(() => rest, true, 60), 20000 / SLOWEST);
  assert.equal(count(run, false, 60), 20000 / SLOWEST);
  // The last place of a walk is always sent.
  const post = createPost();
  assert(post.due({ ...rest, speed: 5 }, 0, true));
  assert(!post.due({ ...rest, speed: 0 }, 16, true));
  assert(post.due({ ...rest, speed: 0 }, 112, true));
  assert(!post.due({ ...rest, speed: 0 }, 300, true));
  post.renew();
  assert(post.due({ ...rest, speed: 0 }, 316, true));
});
