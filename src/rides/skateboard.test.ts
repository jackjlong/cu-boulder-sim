import assert from "node:assert/strict";
import test from "node:test";
import { Box3 } from "three";
import { ANKLE, bone, place } from "../people/skeleton.ts";
import { onSkateboard } from "./pose.ts";
import { createSkateboard } from "./skateboard.ts";
import { createSkateboardModel } from "./skateboardModel.ts";

const ground = { rings: [], nearTrunks: [], elevationAt: () => 0 };
const coast = { go: 0, fast: false, steer: 0, lift: 0 };
const push = { ...coast, go: 1 };

test("skateboard gains speed in strokes, coasts, carves and brakes to a stop", () => {
  const ride = createSkateboard(ground);
  ride.place(0, 0, 0);
  const s = ride.state;
  ride.update(3, push);
  assert(s.speed > 5 && s.z < -10);
  const speed = s.speed;
  ride.update(0.5, { ...coast, steer: 1 });
  assert(s.speed < speed && s.speed > speed * 0.8);
  assert(s.x > 0 && s.yaw < 0 && s.lean < 0);
  ride.update(1, { ...coast, go: -1 });
  assert.equal(s.speed, 0);
});

test("kickflip clears the shoes, carries momentum, catches upright and cannot double jump", () => {
  const ride = createSkateboard(ground);
  const model = createSkateboardModel();
  ride.place(0, 0, 0);
  const s = ride.state;
  model.pose(s);
  assert(Math.abs(new Box3().setFromObject(model.group, true).min.y) < 0.001);
  ride.update(2, push);
  const speed = s.speed;
  ride.hop();
  ride.update(0.34, { ...push, steer: 1 });
  ride.hop();
  model.pose(s);
  assert(s.airborne && s.y > 0.6 && Math.abs(s.flip - Math.PI) < 0.1);
  assert.equal(s.yaw, 0);
  assert.equal(s.speed, speed);
  const frame = place(onSkateboard(s));
  const top = new Box3().setFromObject(model.group, true).max.y;
  for (const foot of [bone.footL, bone.footR])
    assert(frame.at[foot][1] - ANKLE + model.group.position.y > top);
  ride.update(0.28, coast);
  assert(s.airborne && s.flip === 2 * Math.PI);
  ride.update(0.12, coast);
  assert(!s.airborne && s.y === 0 && s.flip === 0 && s.impact > 0);
});

test("skateboard respects obstacles in flight and resets on remount", () => {
  const ride = createSkateboard({ ...ground, nearTrunks: [{ x: 0, z: -2, r: 0.4 }] });
  ride.place(0, 0, 0);
  ride.update(0.5, push);
  ride.hop();
  ride.update(0.5, coast);
  assert(ride.state.z > -1.3);
  ride.place(1, 2, 0);
  assert(!ride.state.airborne && ride.state.speed === 0 && ride.state.flip === 0);
});

test("a stationary board stays put, but a push can pivot it away from a blocked nose", () => {
  const ride = createSkateboard({ ...ground, nearTrunks: [{ x: 0, z: -1.2, r: 0.4 }] });
  ride.place(0, 0, 0);
  ride.update(1, { ...coast, steer: 1 });
  assert.equal(ride.state.yaw, 0);
  ride.place(0, 0, 0);
  ride.update(1, push);
  assert(ride.state.z >= -0.381 && ride.state.speed < 0.01);
  ride.update(1.5, { ...push, steer: 1 });
  assert(ride.state.x > 0.8);
});

test("braking and popping mid-stroke recover the pushing foot gradually", () => {
  const ride = createSkateboard(ground);
  ride.place(0, 0, 0);
  ride.update(0.36, push);
  const s = ride.state;
  assert(s.push > 0.99);
  ride.update(0.01, { ...coast, go: -1 });
  assert(s.push > 0.95 && s.brake > 0 && s.brake < 0.2);
  ride.hop();
  assert(s.push > 0.95);
  ride.update(0.2, coast);
  assert(s.push < 0.01 && s.tuck > 0.99);
});

test("landing builds knee compression after the catch and delays the next stroke", () => {
  const ride = createSkateboard(ground);
  ride.place(0, 0, 0.73);
  ride.update(1, push);
  const s = ride.state;
  const speed = s.speed;
  ride.hop();
  ride.update(0.73, push);
  assert(!s.airborne && s.impact < 0.1 && s.speed > speed * 0.98);
  ride.update(0.095, push);
  assert(s.impact > 0.95 && s.push === 0);
  ride.update(0.34, push);
  assert.equal(s.impact, 0);
  assert(s.push > 0.9);
});
