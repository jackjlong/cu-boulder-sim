import assert from "node:assert/strict";
import test from "node:test";
import { advance, BODY_RADIUS, cameraReach, CHASE, RUN, stepLength, travelTarget, WALK } from "./motion.ts";
import { strideAt } from "./people/gait.ts";

const rates = [30, 60, 120];
const empty = { rings: [], nearTrunks: [] };
const box = (left: number, right: number, top: number, bottom: number) => [
  { x: left, z: top }, { x: right, z: top }, { x: right, z: bottom }, { x: left, z: bottom },
];

/** Hold a direction from rest, then let go. Times are the first frame at or past the mark. */
function dash(hz: number, speed: number, seconds: number) {
  const p = { x: 0, z: 0 }, v = { x: 0, z: 0 };
  let ninety = Infinity, gain = 0, loss = 0;
  for (let i = 1; i <= hz * seconds; i++) {
    const before = v.x;
    advance(p, v, { x: speed, z: 0 }, 1 / hz, empty);
    gain = Math.max(gain, (v.x - before) * hz);
    if (v.x >= speed * 0.9) ninety = Math.min(ninety, i / hz);
  }
  const far = p.x;
  for (let i = 0; i < hz; i++) {
    const before = v.x;
    advance(p, v, { x: 0, z: 0 }, 1 / hz, empty);
    loss = Math.max(loss, (before - v.x) * hz);
  }
  assert.equal(v.x, 0);
  return { ninety, gain, loss, far, brake: p.x - far };
}

test("both paces answer the keys quickly, and cover ground at a human speed", () => {
  // The world is in metres. Keep a walk below a jog and a sprint within reach of a fit student.
  assert.ok(WALK >= 2.2 && WALK <= 2.5 && RUN >= 7 && RUN <= 8);
  for (const hz of rates) {
    // One frame of rounding on top of the time itself.
    assert.ok(dash(hz, WALK, 1).ninety <= 0.145 + 1 / hz, `walk at ${hz} Hz`);
    assert.ok(dash(hz, RUN, 1).ninety <= 0.2 + 1 / hz, `sprint at ${hz} Hz`);
    assert.ok(dash(hz, WALK, 10).far > 22.8 && dash(hz, RUN, 10).far > 70.3);
  }
});

test("the camera is not shoved harder than before, and stops stay short", () => {
  for (const hz of rates) for (const speed of [WALK, RUN]) {
    const { gain, loss, brake } = dash(hz, speed, 1);
    assert.ok(gain <= 60.001 && loss <= 40.001, `${speed} m/s at ${hz} Hz: ${gain}, ${loss}`);
    assert.ok(brake < (speed === RUN ? 0.7 : 0.13), `${speed} m/s at ${hz} Hz: ${brake} m to stop`);
  }
});

test("starting, stopping, turning and changing pace end at the same place at every frame rate", () => {
  const ends = rates.map((hz) => {
    const p = { x: 0, z: 0 }, v = { x: 0, z: 0 };
    const legs = [[0, 1, 0, WALK], [0, 1, 0, RUN], [2, 1, 1, RUN], [2, -1, 0, RUN], [2, -1, 0, WALK], [2, 0, 0, WALK]];
    for (const [yaw, forward, right, speed] of legs)
      for (let i = 0; i < hz / 2; i++) advance(p, v, travelTarget(yaw, forward, right, speed), 1 / hz, empty);
    return p;
  });
  // Below a millimetre a second the body is put to rest, which can differ by a hair between rates.
  for (const p of ends) assert.ok(Math.hypot(p.x - ends[0].x, p.z - ends[0].z) < 1e-4);
});

test("a sprint cannot pass a thin wall, a rail's corner or a trunk, and backs away at once", () => {
  const wall = box(4, 4.1, -6, 6), trunk = { x: 4, z: 0, r: 0.2 };
  for (const hz of [...rates, 10]) for (let k = -8; k <= 8; k++) {
    const angle = k * 0.15, target = { x: RUN * Math.cos(angle), z: RUN * Math.sin(angle) };
    for (const world of [{ ...empty, rings: [wall] }, { ...empty, rings: [[...wall].reverse()] }, { rings: [], nearTrunks: [trunk] }]) {
      const p = { x: 0, z: 0 }, v = { x: 0, z: 0 };
      for (let i = 0; i < hz * 2; i++) {
        advance(p, v, target, 1 / hz, world);
        const dx = Math.max(4 - p.x, p.x - 4.1, 0), dz = Math.max(Math.abs(p.z) - 6, 0);
        const clear = world.rings.length ? Math.hypot(dx, dz) - BODY_RADIUS : Math.hypot(p.x - 4, p.z) - 0.2 - BODY_RADIUS;
        assert.ok(clear > -1e-6, `${clear} m into the obstacle at ${hz} Hz, ${angle}`);
      }
      // Steeper runs slide past the end of the wall or round the trunk, which is allowed.
      if (!world.rings.length || Math.abs(p.z) >= 6) continue;
      assert.ok(p.x < 4, "went through the wall");
      const x = p.x;
      advance(p, v, { x: -RUN, z: 0 }, 1 / hz, world);
      assert.ok(p.x < x, "stuck to the wall");
    }
  }
});

test("a sprint fits through a gap a little wider than the body", () => {
  const world = { ...empty, rings: [box(4, 5, -6, -0.5), box(4, 5, 0.5, 6)] };
  for (const hz of rates) for (const z of [-0.07, 0, 0.07]) {
    const p = { x: 0, z }, v = { x: 0, z: 0 };
    for (let i = 0; i < hz * 2; i++) advance(p, v, { x: RUN, z: 0 }, 1 / hz, world);
    assert.ok(p.x > 12 && Math.abs(p.z - z) < 1e-9);
  }
});

test("the camera arm stays out of a wall while backing into it at a sprint", () => {
  const world = { ...empty, rings: [box(4, 4.1, -20, 20)] };
  for (const hz of rates) {
    const p = { x: -4, z: 0 }, v = { x: 0, z: 0 };
    let last = cameraReach(p, Math.PI / 2, world, CHASE);
    for (let i = 0; i < hz * 2; i++) {
      const x = p.x;
      advance(p, v, { x: RUN, z: 0 }, 1 / hz, world);
      const reach = cameraReach(p, Math.PI / 2, world, CHASE);
      assert.ok(p.x + reach < 4 - 0.25);
      // The arm shortens with the body and never jumps ahead of it.
      assert.ok(last - reach <= p.x - x + 0.01, `${last - reach} m in a frame at ${hz} Hz`);
      last = reach;
    }
    assert.ok(p.x > 3.5 && p.x < 4);
  }
});

test("the quoted step length matches the drawn gait at both paces", () => {
  // On the level the player takes 94 percent of the recorded stride.
  for (const speed of [WALK, RUN]) assert.ok(Math.abs(stepLength(speed) - strideAt(speed) * 0.47) < 0.01);
});
