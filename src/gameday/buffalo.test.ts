import assert from "node:assert/strict";
import { test } from "node:test";
import { createBuffalo, footAt, GALLOP, gallop, legs } from "./buffalo.ts";

test("a foot that is down moves back exactly as fast as the buffalo moves on", () => {
  for (const [n, leg] of legs.entries()) {
    let worst = 0;
    for (let k = 0; k <= 20; k++) {
      const part = leg.lands + (GALLOP.down * k * 0.999) / 20, want = footAt(leg, part), rig = gallop(part), o = (3 + n * 4 + 2) * 4, [s, y] = leg.joints[3];
      assert.ok(want.down);
      assert.ok(Math.abs(want.s + (part - leg.lands) * GALLOP.seconds * GALLOP.speed - leg.ahead) < 1e-6);
      worst = Math.max(worst, Math.hypot(s * rig[o] - y * rig[o + 1] + rig[o + 2] - want.s, s * rig[o + 1] + y * rig[o] + rig[o + 3] - want.y));
    }
    assert.ok(worst < 0.03, `leg ${n} misses its place by ${worst.toFixed(3)} m`);
  }
});

test("the buffalo never sinks into the turf or leaves it for long", () => {
  const cow = createBuffalo(), p = cow.mesh.geometry.getAttribute("position").array;
  let air = 0;
  for (let i = 0; i < 64; i++) {
    cow.pose(i / 64);
    let low = 9;
    for (let k = 1; k < p.length; k += 3) low = Math.min(low, p[k]);
    assert.ok(low > -0.025, `sinks ${low.toFixed(3)} m`);
    if (low > 0.03) air++;
  }
  assert.ok(air < 16, `${air} of 64 moments in the air`);
});
