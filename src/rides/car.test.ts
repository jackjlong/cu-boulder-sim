import assert from "node:assert/strict";
import { test } from "node:test";
import { createCar } from "./car.ts";

function driver(hz = 60, wall = false) {
  const car = createCar({
    rings: wall ? [[{ x: -20, z: -60 }, { x: 20, z: -60 }, { x: 20, z: -61 }, { x: -20, z: -61 }]] : [],
    nearTrunks: [], streetAt: () => 5, elevationAt: () => 0,
  }, []);
  const hold = (seconds: number, go: number, steer = 0, handbrake = false, fast = false) => {
    for (let i = 0; i < Math.round(seconds * hz); i++) car.update(1 / hz, { go, steer, fast, lift: 0 }, handbrake);
  };
  return { s: car.state, hold };
}

test("the handbrake still slows the car when the throttle is down", () => {
  const { s, hold } = driver();
  hold(2, 1);
  const v = s.speed;
  hold(0.5, 1, 0, true);
  assert(s.speed < v - 1);
  assert.equal(s.slip, 0);
});

test("the car eases to a stop before an occupied crossing and pulls away once clear", () => {
  const person = { x: 0, z: -50 };
  const car = createCar({ rings: [], nearTrunks: [], streetAt: () => 5, elevationAt: () => 0 }, [person]);
  const drive = () => car.update(1 / 60, { go: 1, steer: 0, fast: false, lift: 0 }, false);
  for (let frame = 0; frame < 360; frame++) {
    const previous = car.state.speed;
    drive();
    assert(previous - car.state.speed < 0.31);
  }
  assert.equal(car.state.speed, 0);
  assert(car.state.z > -47 && car.state.z < -46);
  person.x = 3;
  drive();
  assert(car.state.speed > 0);
});

test("braking leaves a moment at rest before reverse, and steering needs rolling wheels", () => {
  const { s, hold } = driver();
  hold(2, 1);
  let still = 0;
  for (let i = 0; i < 160; i++) {
    hold(1 / 60, -1);
    if (!s.speed) still++;
  }
  assert(still >= 10 && s.speed < 0);
  hold(2, 0, 0, true);
  const face = s.yaw;
  hold(1, 0, 1);
  assert.equal(s.yaw, face);
});

test("a bumper stops at a narrow wall under full throttle even at 15 fps", () => {
  const { s, hold } = driver(15, true);
  hold(7, 1, 0, false, true);
  assert(s.z > -57.7 && s.z < -57 && Math.abs(s.speed) < 0.01);
  hold(1, -1);
  assert(s.z > -57);
});

test("Shift adds speed above 30 mph and eases back to cruise when released", () => {
  const normal = driver(), fast = driver();
  normal.hold(1.8, 1);
  fast.hold(1.8, 1, 0, false, true);
  assert.equal(normal.s.speed, fast.s.speed);
  normal.hold(3, 1);
  fast.hold(3, 1, 0, false, true);
  assert.equal(Math.round(normal.s.speed * 2.23694), 60);
  assert(fast.s.speed > normal.s.speed);
  fast.hold(5, 1, 0, false, true);
  assert.equal(Math.round(fast.s.speed * 2.23694), 105);
  fast.hold(0.5, 1);
  assert(fast.s.speed > 43 && fast.s.speed < 46);
  fast.hold(4, 1);
  assert.equal(fast.s.speed, normal.s.speed);
});

test("a short steering tap finishes close to where the driver let go", () => {
  for (const hz of [30, 60, 120]) {
    const { s, hold } = driver(hz);
    hold(5, 1);
    hold(0.1, 1, 1);
    const released = s.yaw;
    assert(released < -0.004, "the car should respond during the tap");
    hold(0.2, 1);
    assert(Math.abs(s.turn) < 0.02);
    assert(Math.abs(s.yaw - released) < 0.014, "excess rotation after release");
    const straight = s.yaw;
    hold(0.5, 1);
    assert(Math.abs(s.yaw - straight) < 0.001);
  }
});

test("changing direction smoothly unwinds the old turn before the next bend", () => {
  const { s, hold } = driver(120);
  hold(2, 1);
  hold(0.5, 1, 1);
  assert(s.turn < -0.55);
  hold(1 / 60, 1, -1);
  assert(s.turn < -0.4);
  hold(1 / 12, 1, -1);
  assert(s.turn > 0);
  hold(0.4, 1, -1);
  assert(s.turn > 0.4);
});

test("lifting and reapplying the throttle progressively changes acceleration", () => {
  const { s, hold } = driver();
  hold(1.5, 1);
  let acceleration = 7;
  for (const go of [0, 1]) {
    for (let i = 0; i < 15; i++) {
      const before = s.speed;
      hold(1 / 60, go);
      const next = (s.speed - before) * 60;
      assert(Math.abs(next - acceleration) < 3.2);
      acceleration = next;
    }
    assert(go ? acceleration > 5 : acceleration < -1);
  }
});

test("body movement under braking and cornering settles independently of the ground", () => {
  const { s, hold } = driver();
  hold(2, 1);
  assert(s.bodyPitch > 0);
  hold(0.5, 1, 1);
  assert(s.bodyRoll > 0);
  hold(0.25, -1);
  assert(s.bodyPitch < 0);
  assert.equal(s.pitch, 0);
  assert.equal(s.lean, 0);
  hold(3, 0, 0, true);
  assert(Math.abs(s.bodyPitch) + Math.abs(s.bodyRoll) < 0.0001);
});

for (const arcade of [false, true]) {
  test((arcade ? "Arcade" : "Throttle") + " eases into and out of a drift without snapping the body", () => {
    const { s, hold } = driver();
    s.arcade = arcade;
    hold(2, 1);
    const frame = 1 / 60;
    let previous = 0;
    for (let i = 0; i < 64; i++) {
      const heading = s.yaw;
      hold(frame, 1, i < 27 ? 1 : arcade ? 0 : -1, i < 6);
      const change = s.yaw - heading;
      assert(Math.abs(change - previous) < 0.045, "sudden change in yaw rate");
      assert(Math.abs(change) < 0.105, "too much rotation in a single frame");
      if (i === 0) assert(Math.abs(s.slip) < 0.025);
      if (i === 26) assert(Math.abs(s.slip) > (arcade ? 0.88 : 0.55));
      previous = change;
    }
    assert(Math.abs(s.slip) < 0.07);
  });

  test((arcade ? "Arcade" : "Throttle") + " starts a slide on a tap and recovers under control at different frame rates", () => {
    const samples = [30, 60, 144].map(hz => {
      const { s, hold } = driver(hz);
      s.arcade = arcade;
      hold(2, 1);
      hold(1/6, 1, 1, true);
      hold(1/3, 1, 1);
      assert(-s.slip > (arcade ? 0.79 : 0.41));
      hold(1, 1);
      if (arcade) assert(Math.abs(s.slip) < 0.04);
      else {
        assert(-s.slip > 0.26);
        hold(1/3, 1, -1);
        assert(Math.abs(s.slip) < 0.07);
      }
      return s;
    });
    for (const s of samples) {
      assert(Math.hypot(s.x - samples[0].x, s.z - samples[0].z) < 0.4);
      assert(s.speed > 9 && s.yaw < -0.35 && s.yaw > -2.4);
    }
  });
}
