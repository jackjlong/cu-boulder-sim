import { test } from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { Builder } from "../../interiors/build.ts";
import { createRoomCamera } from "../../interiors/camera.ts";
import { Collider } from "../../interiors/collider.ts";
import { advance, RUN, WALK, type Feet, type Indoors } from "../../motion.ts";
import { collect, leeds } from "./index.ts";

// Walks the public route of Leeds without drawing it: every line of the guide, both ways, over every stair.

const builder = new Builder();
for (const _ of collect(builder));
const rooms = new Collider(builder.shapes);
const within = (x: number, z: number) => leeds.plan.some(([w, e, n, s]) => x > w && x < e && z > n && z < s);
const indoors: Indoors = {
  within,
  owns: () => true,
  floorAt: (x, y, z) => rooms.floorAt(x, y, z),
  push: (p, low, high, r) => rooms.push(p, low, high, r),
};
const world = { rings: [], nearTrunks: [], indoors };
type Step = Feet & { yaw: number };

function follow(line: readonly (readonly [number, number, number])[], speed: number, hz: number) {
  const [x, y, z] = line[0];
  const p: Feet = { x, y, z };
  const v = { x: 0, z: 0 };
  const track: Step[] = [];
  for (const [tx, ty, tz] of line.slice(1)) {
    let frames = 0;
    const most = (Math.hypot(tx - p.x, tz - p.z) / speed) * hz * 1.5 + hz;
    for (;;) {
      const far = Math.hypot(tx - p.x, tz - p.z);
      if (far < 0.35) break;
      advance(p, v, { x: ((tx - p.x) / far) * speed, z: ((tz - p.z) / far) * speed }, 1 / hz, world);
      track.push({ ...p, yaw: Math.atan2(p.x - tx, p.z - tz) });
      assert(++frames < most, `stuck at ${[p.x, p.y, p.z].map((n) => n!.toFixed(2))} on the way to ${[tx, ty, tz]}`);
    }
    assert(Math.abs(p.y! - ty) < 0.35, `at ${tx}, ${tz} the floor is ${p.y!.toFixed(2)}, not ${ty}`);
  }
  return track;
}

test("every line of the guide can be walked and run, both ways, with no falls or snags", () => {
  for (const path of leeds.paths!)
    for (const line of [path, [...path].reverse()])
      for (const [speed, hz] of [[WALK, 60], [RUN, 30]]) {
        const track = follow(line, speed, hz);
        for (let i = 1; i < track.length; i++) assert(Math.abs(track[i].y! - track[i - 1].y!) < 0.3, `drop at ${track[i].x}, ${track[i].z}`);
      }
});

test("the camera stays inside the rooms along the whole route", () => {
  const eye = new Vector3();
  const lens = { x: 0, z: 0 };
  for (const path of leeds.paths!)
    for (const line of [path, [...path].reverse()]) {
      const camera = createRoomCamera();
      let floor = line[0][1];
      for (const { x, y, z, yaw } of follow(line, WALK, 20)) {
        floor += (y! - floor) * 0.5;
        camera.place(eye, rooms, { x, z }, floor, 0, yaw, 0.06, 3.5, 52, 1 / 20);
        lens.x = eye.x;
        lens.z = eye.z;
        // Out through an open door is fine.
        if (leeds.doors.some((door) => door.name && Math.hypot(door.x - eye.x, door.z - eye.z) < 6) && !(rooms.headroom(eye.x, eye.y, eye.z, 40) < 40)) continue;
        // A window niche has no floor.
        const x0 = eye.z < 277 ? Math.min(644.4, Math.max(615.3, eye.x)) : eye.x;
        assert(rooms.floorAt(x0, eye.y, eye.z, 0) !== undefined, `no floor under the camera at ${eye.toArray()}`);
        assert(rooms.headroom(eye.x, eye.y, eye.z, 40) < 40, `no ceiling over the camera at ${eye.toArray()}`);
      }
    }
});

test("nobody falls or gets out except by a door, wherever they wander", () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const starts = leeds.paths!.flat();
  for (let k = 0; k < 120; k++) {
    const [x, y, z] = starts[k % starts.length];
    const p: Feet = { x, y, z };
    const v = { x: 0, z: 0 };
    let yaw = random() * 7;
    for (let i = 0; i < 700; i++) {
      if (i % 25 === 0) yaw += (random() - 0.5) * 3;
      const was = { ...p };
      advance(p, v, { x: Math.sin(yaw) * RUN, z: Math.cos(yaw) * RUN }, 1 / 30, world);
      if (!within(p.x, p.z)) {
        const out = leeds.doors.some((door) => door.name && Math.hypot(door.x - p.x, door.z - p.z) < 4);
        assert(out, `left the building at ${[was.x, was.y, was.z].map((n) => n!.toFixed(2))}`);
        break;
      }
      assert(Math.abs(p.y! - was.y!) < 0.3, `fell from ${[was.x, was.y, was.z].map((n) => n!.toFixed(2))} to ${p.y!.toFixed(2)}`);
      if (Math.hypot(p.x - was.x, p.z - was.z) < 0.02) yaw += 1.3;
    }
  }
});
