import { test } from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { advance, landingPoint, RUN, WALK, type Feet, type Indoors } from "../motion.ts";
import { createRoomCamera } from "./camera.ts";
import { Collider, Shapes } from "./collider.ts";
import { createDoor } from "./doors.ts";
import { hollowed } from "./hollow.ts";
import { BoxGeometry, BufferAttribute, Matrix4, Object3D } from "three";

// A house 10 m wide and 12 m deep with two floors, 3.6 m apart. A door in the south wall, a stair along the
// west wall that climbs north, and a hole in the upper floor above it.
const outline = [
  { x: 0, z: 0 },
  { x: 10, z: 0 },
  { x: 10, z: 12 },
  { x: 0, z: 12 },
];
const t = 0.3;
const s = new Shapes();
s.box("wall", 0, 10, 0, 7, 0, t);
s.box("wall", 0, t, 0, 7, 0, 12);
s.box("wall", 10 - t, 10, 0, 7, 0, 12);
s.box("wall", 0, 4.5, 0, 7, 12 - t, 12);
s.box("wall", 5.5, 10, 0, 7, 12 - t, 12);
s.box("wall", 4.5, 5.5, 2.1, 7, 12 - t, 12);
s.face("floor", [[0, 0, 0], [10, 0, 0], [10, 0, 12.7], [0, 0, 12.7]]);
s.box("floor", 2, 10, 3.3, 3.6, 0, 12);
s.box("floor", 0, 2, 3.3, 3.6, 0, 3);
s.face("floor", [[0, 0, 9], [2, 0, 9], [2, 3.6, 3], [0, 3.6, 3]]);
s.fence("block", [[2, 0, 9], [2, 3.6, 3]], 1.6);
s.fence("block", [[2, 3.6, 3], [2, 3.6, 12]], 1.6);
s.box("lid", 0, 10, 7, 7.1, 0, 12);
const house = new Collider(s);
const indoors: Indoors & { sweep: Collider["sweep"] } = {
  within: (x, z) => x > 0 && x < 10 && z > 0 && z < 12.6 && (z < 12 || (x > 4.5 && x < 5.5)),
  owns: (ring) => ring === outline,
  floorAt: (x, y, z) => house.floorAt(x, y, z),
  push: (p, low, high, r) => house.push(p, low, high, r),
  sweep: (a, b, r) => house.sweep(a, b, r),
};
const world = { rings: [outline], nearTrunks: [], indoors };

function walk(p: Feet, to: [number, number][], speed = WALK, hz = 60) {
  const v = { x: 0, z: 0 };
  const track: Feet[] = [];
  for (const [x, z] of to) {
    let time = 0;
    while (Math.hypot(x - p.x, z - p.z) > 0.15) {
      const far = Math.hypot(x - p.x, z - p.z);
      advance(p, v, { x: ((x - p.x) / far) * speed, z: ((z - p.z) / far) * speed }, 1 / hz, world);
      track.push({ ...p });
      assert((time += 1 / hz) < 20, "stuck at " + JSON.stringify(p) + " on the way to " + x + ", " + z);
    }
  }
  return track;
}

test("walks in through the door, up the stair and stands above where it came in", () => {
  for (const [speed, hz] of [
    [WALK, 60],
    [RUN, 30],
    [RUN, 144],
  ]) {
    const p: Feet = { x: 5, y: 0, z: 15 };
    const track = walk(p, [[5, 10], [1, 10], [1, 2], [5, 2], [5, 10]], speed, hz);
    assert(Math.abs(p.y! - 3.6) < 0.001, "floor " + p.y);
    for (let i = 1; i < track.length; i++) assert(Math.abs(track[i].y! - track[i - 1].y!) < 0.2);
  }
});

test("stops at the outer wall beside the door, inside and out", () => {
  const p: Feet = { x: 2, y: 0, z: 15 };
  advance(p, { x: 0, z: -RUN }, { x: 0, z: -RUN }, 1, world);
  assert(Math.abs(p.z - 12.42) < 0.001, String(p.z));
  const q: Feet = { x: 7, y: 0, z: 9 };
  advance(q, { x: 0, z: RUN }, { x: 0, z: RUN }, 1, world);
  assert(Math.abs(q.z - (12 - t - 0.3)) < 0.01, String(q.z));
});

test("a rail holds a runner, even in a jump", () => {
  const p: Feet = { x: 5, y: 3.6, z: 6, lift: 0.8 };
  advance(p, { x: -RUN, z: 0 }, { x: -RUN, z: 0 }, 2, world);
  assert(Math.abs(p.x - 2.3) < 0.01, String(p.x));
  assert(Math.abs(p.y! - 3.6) < 1e-5);
});

test("a jump from the map lands on the floor asked for", () => {
  assert.equal(landingPoint(5, 6, world, 3.6).x, 5);
  const p = landingPoint(0.1, 6, world, 0);
  assert(p.x > 0.29, "pushed out of the wall");
});

test("the camera stays in the room, whichever way it turns", () => {
  const eye = new Vector3();
  const camera = createRoomCamera();
  for (const [x, y, z] of [[5, 0, 10], [9.4, 0, 11.4], [1, 1.8, 6], [5, 3.6, 0.7]] as const)
    for (let i = 0; i < 48; i++) {
      camera.place(eye, indoors, { x, z }, y, 0, (i * Math.PI) / 24, 0.06, 3.5, 52, 1 / 60);
      assert(eye.x > t + 0.1 && eye.x < 10 - t - 0.1, `x ${eye.x} from ${x}, ${z}`);
      assert(eye.z > t + 0.1 && (eye.z < 12 - t - 0.1 || Math.abs(eye.x - 5) < 0.5), `z ${eye.z} from ${x}, ${z}`);
      assert(eye.y > y + 0.3 && (y > 3 || eye.y < 3.2 || eye.x < 2), `y ${eye.y} from ${y}`);
    }
});

test("with the back against a wall the camera looks over a shoulder, not out of the neck", () => {
  const eye = new Vector3();
  // The north wall upstairs, the east wall below. The yaw turns the back to it.
  for (const [x, y, z, yaw] of [[5, 3.6, t + 0.3, Math.PI], [10 - t - 0.3, 0, 6, Math.PI / 2]] as const)
    for (let turn = -1.2; turn < 1.3; turn += 0.3) {
      const camera = createRoomCamera();
      for (let i = 0; i < 30; i++) camera.place(eye, indoors, { x, z }, y, 0, yaw + turn, 0.06, 3.5, 52, 1 / 60);
      const far = Math.hypot(eye.x - x, eye.z - z);
      assert(far > 0.4, `${far.toFixed(2)} m from the student at ${x}, ${z}, turned by ${turn.toFixed(1)}`);
    }
});

test("doors open away from the walker and close again", () => {
  for (const way of ["x", "z"] as const)
    for (const side of [-1, 1]) {
      const door = createDoor({ x: 3, y: 0, z: 4, width: 1.8, way, leaves: 2 }, () => new Object3D());
      const feet = { x: 3 + (way === "x" ? side * 1.5 : 0), y: 0, z: 4 + (way === "z" ? side * 1.5 : 0) };
      for (let i = 0; i < 120; i++) door.update(feet, 1 / 60);
      assert(door.open > 0.95);
      door.group.updateMatrixWorld(true);
      const tip = new Vector3(0.9, 0, 0).applyMatrix4(door.group.children[0].matrixWorld);
      assert((way === "x" ? tip.x - 3 : tip.z - 4) * side < -0.8, "swings away");
      for (let i = 0; i < 300; i++) door.update({ x: 30, y: 0, z: 0 }, 1 / 60);
      assert.equal(door.open, 0);
    }
});

test("hollowing cuts a wall at the edge of the room", () => {
  const cut = hollowed(new BoxGeometry(4, 4, 4), new Matrix4(), [[-1, 1, -1, 1, 0, 9]])!;
  cut.computeBoundingBox();
  assert.deepEqual(cut.boundingBox!.max.toArray(), [2, 2, 2]);
  const p = cut.attributes.position;
  let area = 0;
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1).sub(a);
    c.fromBufferAttribute(p, i + 2).sub(a);
    area += b.cross(c).length() / 2;
  }
  assert(Math.abs(area - (6 * 16 - 4)) < 1e-4, String(area));
  assert.equal(hollowed(new BoxGeometry(), new Matrix4(), [[5, 6, 5, 6, 5, 6]]), undefined);
});

test("hollowing keeps colors that are stored as bytes", () => {
  const wall = new BoxGeometry(4, 4, 4), bytes = new Uint8Array(wall.attributes.position.count * 4).fill(200);
  wall.setAttribute("color", new BufferAttribute(bytes, 4, true));
  const { color } = hollowed(wall, new Matrix4(), [[-1, 1, -1, 1, 0, 9]])!.attributes;
  assert(color.normalized && color.array.every((part) => part === 200), "the walls turned black");
});
