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
  ride.update(1.9, { ...push, steer: 1 });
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

test("the ride is the same at any frame rate, through carves, tricks and manuals", () => {
  const plan = [[1.5, { ...push, fast: true }], [0.5, { ...push, steer: 1 }, "tre"], [1, { ...coast, steer: -1 }], [0.5, { ...coast, manual: true }], [0.25, { ...push, manual: true }], [0.5, coast, "shove"], [0.75, coast]] as const;
  function run(frames: () => number) {
    const ride = createSkateboard(ground);
    ride.place(0, 0, 0);
    for (const [seconds, input, trick] of plan) {
      if (trick) ride.hop(trick);
      for (let left = seconds; left > 1e-9; ) {
        const dt = Math.min(left, frames());
        ride.update(dt, input);
        left -= dt;
      }
    }
    return ride.state;
  }
  const smooth = run(() => 1 / 120);
  let n = 0;
  for (const frames of [() => 1 / 30, () => 1 / 60, () => 1 / 144, () => 1 / 240, () => [0.004, 0.031, 0.1, 0.0167][n++ % 4]]) {
    const other = run(frames);
    for (const key of ["x", "y", "z", "yaw", "speed", "lean", "roll", "balance", "facing"] as const)
      assert(Math.abs(other[key] - smooth[key]) < 1e-6, `${key}: ${other[key]} and ${smooth[key]}`);
  }
});

test("uneven frames move the board evenly", () => {
  const ride = createSkateboard(ground);
  ride.place(0, 0, 0);
  ride.update(2, push);
  for (const dt of [0.005, 0.0121, 0.0167, 0.0069, 0.0083]) {
    const { z } = ride.state;
    ride.update(dt, coast);
    assert(Math.abs((z - ride.state.z) / dt - ride.state.speed) < 0.02);
  }
});

test("each trick turns the board its own way, clears the shoes and lands wheels down", () => {
  const model = createSkateboardModel();
  for (const [trick, flip, spin, facing] of [["ollie", 0, 0, 1], ["heelflip", -1, 0, 1], ["shove", 0, 0.5, -1], ["tre", 1, 1, 1]] as const) {
    const ride = createSkateboard(ground);
    const s = ride.state;
    ride.place(0, 0, 0);
    ride.update(2, push);
    ride.hop(trick);
    let flips = 0, spins = 0;
    while (s.airborne) {
      ride.update(1 / 60, coast);
      if (!s.airborne) break;
      flips = s.flip / (2 * Math.PI);
      spins = s.spin / (2 * Math.PI);
      if (s.tuck < 0.99) continue;
      model.pose(s);
      const top = new Box3().setFromObject(model.group, true).max.y, frame = place(onSkateboard(s));
      if (Math.abs(Math.sin(s.flip)) > 0.9) for (const foot of [bone.footL, bone.footR])
        assert(frame.at[foot][1] - ANKLE + model.group.position.y > top - 0.01, trick);
    }
    assert.deepEqual([flips + 0, spins, s.facing], [flip, spin, facing]);
    ride.update(1.5, coast);
    model.pose(s);
    assert(Math.abs(new Box3().setFromObject(model.group, true).min.y) < 0.002, trick);
  }
});

test("a well timed second press lands clean, an early one is spent, and a loose 360 flip costs speed", () => {
  function fly(...presses: number[]) {
    const said: string[] = [];
    const ride = createSkateboard(ground, (words) => said.push(words));
    ride.place(0, 0, 0);
    ride.hop("tre");
    assert.match(said.pop()!, /Roll faster/);
    assert(!ride.state.airborne);
    ride.update(2, push);
    const { speed } = ride.state;
    ride.hop("tre");
    let time = 0;
    for (const at of presses) {
      ride.update(at - time, coast);
      ride.hop("tre");
      time = at;
    }
    ride.update(0.81 - time, coast);
    assert(!ride.state.airborne);
    return { said: said[0], kept: ride.state.speed / speed };
  }
  const clean = fly(0.68), loose = fly(), early = fly(0.3, 0.68);
  assert.match(clean.said, /^Clean 360 flip \+375$/);
  assert(clean.kept > 0.98 && loose.kept < 0.87);
  assert.match(loose.said, /^Sketchy/);
  assert.match(early.said, /^Sketchy/);
});

test("a manual falls unless the rider balances it, and links tricks into a line", () => {
  const said: string[] = [];
  const ride = createSkateboard(ground, (words) => said.push(words));
  const s = ride.state, model = createSkateboardModel();
  ride.place(0, 0, 0);
  ride.update(3, push);
  // Keeping W down from the last push does not count as leaning.
  ride.update(0.5, { ...push, manual: true });
  assert(s.balancing && s.tilt > 0.15);
  model.pose(s);
  assert(Math.abs(new Box3().setFromObject(model.group, true).min.y) < 0.002);
  ride.update(3, { ...coast, manual: true });
  assert(!s.balancing && /Nose dropped|Fell back/.test(said.pop()!));

  ride.update(3, push);
  ride.hop("heelflip");
  ride.update(0.7, coast);
  for (let i = 0; i < 120; i++) ride.update(1 / 60, { ...coast, manual: true, go: Math.abs(s.balance) > 0.12 ? Math.sign(s.balance) : 0 });
  assert(s.balancing && Math.abs(s.balance) < 0.6);
  ride.hop("shove");
  ride.update(2.6, coast);
  assert.match(said[0], /^Heelflip \+100$/);
  assert.match(said[1], /^Manual .* line ×2$/);
  assert.match(said[2], /^Shove-it \+120, line ×3$/);
  assert.match(said[3], /^Best line: \d+ points$/);
});

test("the shoulders lead a carve, the knees load, and the body settles upright", () => {
  const ride = createSkateboard(ground);
  const s = ride.state;
  ride.place(0, 0, 0);
  ride.update(3, push);
  ride.update(0.06, { ...coast, steer: 1 });
  assert(s.lead < -0.2 && Math.abs(s.lead) < 0.6 && Math.abs(s.lean) < 0.1);
  ride.update(0.5, { ...coast, steer: 1 });
  assert(s.lean < -0.3 && s.load > 0.8);
  ride.update(1, coast);
  assert(Math.abs(s.lean) < 0.01 && s.load < 0.01);
});
