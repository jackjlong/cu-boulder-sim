import { test } from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { bakeKey, Builder } from "../../interiors/build.ts";
import { createRoomCamera } from "../../interiors/camera.ts";
import { Collider } from "../../interiors/collider.ts";
import { advance, RUN, WALK, type Feet, type Indoors } from "../../motion.ts";
import { throughRooms, wayOut } from "../../interiors/guide.ts";
import { campusWorld } from "../../testWorld.ts";
import { followRoute, walkingGrid } from "../../wayfinding/routes.ts";
import { walkLeeds } from "../grounds.ts";
import { arch } from "../wing.ts";
import { collect, leeds } from "./index.ts";
import { AXIS, HALL, L2 } from "./plan.ts";
import baked from "./tex/leeds.json" with { type: "json" };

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
const world: Parameters<typeof advance>[4] = { rings: [], nearTrunks: [], indoors };
type Step = Feet & { yaw: number };

/** Walks a line and fails where it gets stuck. `reach` is how near a corner the walker comes before turning to the next. */
function follow(line: readonly (readonly [number, number, number])[], speed: number, hz: number, ground = world, reach = 0.35) {
  const [x, y, z] = line[0];
  const p: Feet = { x, y, z };
  const v = { x: 0, z: 0 };
  const track: Step[] = [];
  for (const [tx, ty, tz] of line.slice(1)) {
    let frames = 0;
    const most = (Math.hypot(tx - p.x, tz - p.z) / speed) * hz * 1.5 + hz;
    for (;;) {
      const far = Math.hypot(tx - p.x, tz - p.z);
      if (far < reach) break;
      advance(p, v, { x: ((tx - p.x) / far) * speed, z: ((tz - p.z) / far) * speed }, 1 / hz, ground);
      track.push({ ...p, yaw: Math.atan2(p.x - tx, p.z - tz) });
      assert(++frames < most, `stuck at ${[p.x, p.y, p.z].map((n) => n!.toFixed(2))} on the way to ${[tx, ty, tz]}`);
    }
    assert(Math.abs(p.y! - ty) < reach, `at ${tx}, ${tz} the floor is ${p.y!.toFixed(2)}, not ${ty}`);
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

test("a player can cross Leeds from the south approach to the west exit, walking or running", () => {
  // The lines above end at the doors and know no walls outside. This walk starts and ends on the campus, among all of
  // its walls, and also cuts the corners by a metre, as a player does.
  const line = [[632, leeds.entry, 378], ...leeds.paths![0], [611, HALL, 269.78]] as const;
  for (const speed of [WALK, RUN])
    for (const reach of [0.35, 1.1]) {
      const { x, z } = follow(line, speed, 30, { ...campusWorld, indoors }, reach).at(-1)!;
      assert(x < 613.8 && !within(x, z), `ended at ${x}, ${z}`);
    }
});

test("whoever stops at the foot of the main stair stands on the floor", () => {
  for (const x of [AXIS - 0.4, AXIS, AXIS + 0.4])
    for (let z = 361.2; z > 359.8; z -= 0.01) assert(rooms.floorAt(x, L2, z)! > L2 - 0.1, `the floor at ${z.toFixed(2)} is ${rooms.floorAt(x, L2, z)?.toFixed(2)}`);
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

test("the guide leads out of the building by the door that suits the place, and in to any door from the quad", () => {
  const [south, west, east] = leeds.doors.filter(({ name }) => name);
  const grid = walkingGrid(campusWorld);
  for (const door of [south, west, east]) assert(grid.route({ x: -100.75, z: -1.12 }, door), door.name);
  const starts = leeds.paths!.flat().filter((_, i) => i % 5 === 0);
  for (const [goal, door] of [[{ x: 632, z: 420 }, south], [{ x: 560, z: 265 }, west], [{ x: 700, z: 268 }, east]] as const)
    for (const [x, y, z] of starts) {
      assert(wayOut(leeds, { x, y, z }, () => 0), `no way out from ${[x, y, z]}`);
      // Follow the cues with the walker's own steps, all the way outside.
      const p: Feet = { x, y, z };
      const v = { x: 0, z: 0 };
      const guide = throughRooms(followRoute(grid, goal), goal, () => (within(p.x, p.z) ? leeds : undefined));
      for (let i = 0; within(p.x, p.z); i++) {
        assert(i < 6000, `stuck at ${[p.x, p.y, p.z]}`);
        const { next } = guide.update(p as Feet & { y: number });
        const far = Math.hypot(next.x - p.x, next.z - p.z) || 1;
        advance(p, v, { x: ((next.x - p.x) / far) * WALK, z: ((next.z - p.z) / far) * WALK }, 1 / 20, world);
      }
      const used = leeds.doors.find((d) => d.name && Math.hypot(p.x - d.x, p.z - d.z) < 2.5);
      assert(used, `left at ${[p.x, p.z]}`);
      if (Math.hypot(x - door.x, z - door.z) < 20) assert.equal(used, door);
    }
});

test("the west doors lead in from the arched porch, through the lobby and on to the south doors and the cafe", () => {
  const west = leeds.doors.find(({ name }) => name === "Koelbel Building, west doors")!;
  // The measured opening of the outside model: 1.9 m wide, on the main floor.
  assert(Math.abs(west.z - 347.4) < 0.01 && west.x > 612 && west.x < 612.2 && west.width <= 1.9);
  assert.equal(west.y, leeds.entry);
  assert(walkingGrid(campusWorld).route({ x: 593, z: 372 }, west), "no way to the porch");
  const inside = [[610.9, west.y, west.z], [614.4, west.y, 347.4], [616, west.y, 348.8], [625.17, west.y, 348.8]] as const;
  for (const line of [inside, [...inside].reverse()]) for (const [speed, hz] of [[WALK, 60], [RUN, 30]] as const) follow(line, speed, hz);
  // The porch floor is flush with the lobby, and a camera on the porch does not enter the wall beside the doors.
  const porch = walkLeeds(() => -9.5);
  for (let x = arch.x; x < arch.back; x += 0.1) assert.equal(porch(x, west.z), leeds.entry);
  for (const z of [345.6, 348.7, 350]) {
    const [from, to] = [new Vector3(610.5, west.y + 1.5, z), new Vector3(614, west.y + 1.7, z)];
    assert(from.clone().lerp(to, rooms.sweep(from, to, 0.17)).x < arch.back - 0.16, `the camera enters the wall at ${z}`);
  }
  // The walls hold on both sides of the doorway, and the single leaf beside it stays shut.
  for (const z of [345.6, 348.7, 349.45]) {
    const p: Feet = { x: 613.2, y: west.y, z };
    const v = { x: 0, z: 0 };
    for (let i = 0; i < 90; i++) advance(p, v, { x: -RUN, z: 0 }, 1 / 30, world);
    assert(p.x > 612.2, `through the wall at ${z}`);
  }
  for (const [goal, door] of [[{ x: 632, z: 420 }, "Koelbel Building, south doors"], [{ x: 590, z: 350 }, "Koelbel Building, west doors"]] as const) {
    const way = wayOut(leeds, { x: 625.17, y: west.y, z: 356 }, (d) => Math.hypot(d.x - goal.x, d.z - goal.z))!;
    const [x, , z] = way[way.length - 2];
    const used = leeds.doors.find((d) => d.name === door)!;
    assert(Math.hypot(x - used.x, z - used.z) < 2, `${door} is not the way to ${goal.x}, ${goal.z}`);
  }
});

test("soles rest on the drawn step of the level the walker is on", () => {
  for (const path of leeds.paths!) {
    const levels = new Set<string>();
    let climbed = 0;
    const track = follow(path, WALK, 60);
    for (const [i, { x, y, z }] of track.entries()) {
      // A sole lands up to a stride ahead of the walker.
      const ahead = track[Math.min(track.length - 1, i + 14)];
      const step = rooms.treadAt(ahead.x, y!, ahead.z);
      if (i) climbed = Math.max(climbed, Math.abs(y! - track[0].y!));
      if (step === null) continue;
      levels.add(step.toFixed(2));
      assert(Math.abs(step - ahead.y!) < 0.21, `the step at ${ahead.x.toFixed(2)}, ${ahead.z.toFixed(2)} is ${(step - ahead.y!).toFixed(2)} off`);
    }
    if (climbed > 1.5) assert(levels.size >= 11, `${levels.size} steps on the way from ${path[0]}`);
  }
});

test("the baked light was made from these rooms", () => {
  const rooms = new Builder();
  for (const _ of collect(rooms));
  rooms.pack();
  assert.equal(baked.rooms, bakeKey(rooms), "Run scripts/interiors/bake.mjs leeds");
  assert(!baked.draft, "Bake again without `draft`");
});
