import assert from "node:assert/strict";
import test from "node:test";
import { Group } from "three";
import { advance, RUN, stepLength } from "./motion.ts";
import { createStride } from "./stride.ts";

const empty = { rings: [], nearTrunks: [] };

test("sprint builds speed and brakes within a short step across frame rates", () => {
  assert.equal(RUN, 7.1);
  const distances = [30, 60, 120, 144].map(hz => {
    const p = { x: 0, z: 0 }, v = { ...p };
    for (let i = 0; i < hz; i++) {
      const before = v.x;
      advance(p, v, { x: RUN, z: 0 }, 1 / hz, empty);
      assert.ok(v.x > before && v.x <= RUN && (v.x - before) * hz <= 60.001);
    }
    assert.ok(RUN - v.x < 0.001);
    const release = p.x;
    for (let i = 0; i < hz; i++) {
      const before = v.x;
      advance(p, v, { x: 0, z: 0 }, 1 / hz, empty);
      assert.ok(v.x >= 0 && v.x <= before && (before - v.x) * hz <= 40.001);
    }
    assert.equal(v.x, 0);
    assert.ok(p.x - release > 0.5 && p.x - release < 0.7);
    return [release, p.x];
  });
  for (const pair of distances) pair.forEach((d, i) => assert.ok(Math.abs(d - distances[0][i]) < 0.0001));
});

test("sprint cadence and ground contact follow actual player travel", () => {
  for (const hz of [30, 60, 120, 144]) {
    const group = new Group();
    const stride = createStride(group, () => 0, () => null);
    let previous = stride.feet(), support = 0;
    const strikes: number[] = [];
    for (let frame = 0; frame < hz * 6; frame++) {
      group.position.z = -frame * RUN / hz;
      stride.animate(1 / hz, RUN);
      const feet = stride.feet();
      if (frame >= hz) feet.forEach((foot, i) => {
        if (!foot.down) return;
        support++;
        if (!previous[i].down) strikes.push(-foot.z);
      });
      previous = feet;
    }
    const length = (strikes.at(-1)! - strikes[0]) / (strikes.length - 1);
    const cadence = 60 * RUN / length;
    const contact = support / hz / strikes.length;
    assert.ok(Math.abs(length - stepLength(RUN)) < 0.01);
    assert.ok(cadence > 210 && cadence < 235);
    assert.ok(contact > 0.11 && contact < 0.15);
  }
});
