import assert from "node:assert/strict";
import test from "node:test";
import { Group, Vector3 } from "three";
import { RUN } from "./motion.ts";
import { createTurn } from "./turn.ts";

function runner(hz = 60, initial = 0) {
  const body = new Group(), turn = createTurn();
  function frame(direction: number, speed = RUN, yaw = initial, enabled = true) {
    body.position.x -= Math.sin(direction) * speed / hz;
    body.position.z -= Math.cos(direction) * speed / hz;
    body.rotation.set(0, yaw, 0, "YXZ");
    const feet = body.position.clone();
    turn(body, 1 / hz, speed, enabled);
    assert.deepEqual(body.position, feet);
    return {
      up: new Vector3(0, 1, 0).applyQuaternion(body.quaternion),
      forward: new Vector3(0, 0, -1).applyQuaternion(body.quaternion),
    };
  }
  frame(initial);
  return { body, frame };
}

test("corners lead and lean into travel, independent of pointer yaw", () => {
  for (const side of [-1, 1]) {
    const { frame } = runner();
    const { up, forward } = frame(side * Math.PI / 2, RUN, 0.7);
    assert.ok(up.x * side < -0.005);
    assert.ok((forward.x + Math.sin(0.7)) * side < -0.01);
    assert.ok(up.y > 0.998);
  }
});

test("reversals pivot without a sideways lurch and wrap at north", () => {
  const pivot = runner().frame(Math.PI);
  assert.ok(Math.abs(pivot.forward.x) > 0.02);
  assert.ok(Math.abs(pivot.up.x) < 1e-8);
  const seam = runner(60, Math.PI - 0.001).frame(-Math.PI + 0.001);
  assert.ok(Math.abs(seam.forward.x) < 0.002);
});

test("braking settles and idle pointer turns add no lean or yaw", () => {
  const { frame } = runner();
  assert.ok(frame(0, 0).up.z > 0.01);
  for (let i = 0; i < 120; i++) frame(0, 0);
  const { up, forward } = frame(0, 0, 1.2);
  assert.equal(up.y, 1);
  assert.ok(Math.abs(forward.x + Math.sin(1.2)) < 1e-10);
});

test("teleports and disabled modes discard residual turns", () => {
  for (const teleport of [true, false]) {
    const { body, frame } = runner();
    frame(1);
    if (teleport) body.position.x += 10;
    assert.equal(frame(0, 0, 0, teleport).up.y, 1);
    assert.equal(frame(0, 0).forward.z, -1);
  }
});

test("turns stay close across frame rates", () => {
  function sample(hz: number) {
    const { frame } = runner(hz);
    for (let i = 1; i < hz / 6; i++) frame(1);
    return frame(1);
  }
  const slow = sample(30), fast = sample(120);
  assert.ok(slow.forward.distanceTo(fast.forward) < 0.01);
  assert.ok(slow.up.distanceTo(fast.up) < 0.005);
});
