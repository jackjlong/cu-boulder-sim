import assert from "node:assert/strict";
import { test } from "node:test";
import { createSound, groan, shout, talk, voices } from "./sound.ts";

test("the voices of the crowd are even and never clip", () => {
  for (const [name, seconds, count, sing] of [["talk", 2, 8, talk(2)], ["shout", 2, 8, shout(2)], ["groan", 2.4, 12, groan]] as const)
    for (const side of voices(11, seconds, count, sing)) {
      let peak = 0, sum = 0;
      for (const v of side) { peak = Math.max(peak, Math.abs(v)); sum += v * v; }
      const loud = Math.sqrt(sum / side.length);
      assert(peak < 0.9 && loud > 0.05 && loud < 0.25, `${name}: peak ${peak}, loudness ${loud}`);
    }
});

test("sound is off until the player asks for it", () => {
  const sound = createSound();
  assert.equal(sound.on, false);
  // None of these may start anything: there is no audio in this test, so a try would throw.
  sound.near(true); sound.kick(1); sound.groan(); sound.whistle(); sound.net(); sound.post(9);
  sound.update(0.016, { inside: 1, muffled: 0, drums: 20, side: 0 }, 0);
  assert.equal(sound.on, false);
  sound.volume = 4;
  assert.equal(sound.volume, 1);
});
