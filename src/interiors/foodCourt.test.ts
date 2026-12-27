import { test } from "node:test";
import assert from "node:assert/strict";
import { BufferGeometry, Float32BufferAttribute, FrontSide, Ray, Vector3 } from "three";
import { MeshBVH } from "three-mesh-bvh";
import { umc } from "../halls/umc.ts";
import { drawHall } from "../kit/hall.ts";
import { Sink } from "../kit/mesh.ts";
import { advance, RUN, WALK, type Feet, type Indoors } from "../motion.ts";
import { campusWorld } from "../testWorld.ts";
import { Builder, bakeKey } from "./build.ts";
import { createRoomCamera } from "./camera.ts";
import { Collider } from "./collider.ts";
import { foodCourt, diningEntry, lunchTray } from "./foodCourt.ts";
import { wayOut } from "./guide.ts";
import { roomName } from "./list.ts";
import { ATRIUM, BOOTH_X, booths, CORRIDOR, COUNTER, COUNTER_STEP, GRILL, NORTH, NORTH_DOORS, STAIR, UP, X, Y } from "./umc/plan.ts";
import { collect, counters } from "./umc/room.ts";
import baked from "./umc/tex/umc.json" with { type: "json" };

const builder = new Builder();
for (const _ of collect(builder));
const collider = new Collider(builder.shapes);
const within = (x: number, z: number) => foodCourt.plan.some(([w, e, n, s]) => x > w && x < e && z > n && z < s);
const indoors: Indoors = {
  within,
  owns: () => true,
  floorAt: (x, y, z) => collider.floorAt(x, y, z),
  push: (p, lo, hi, r) => collider.push(p, lo, hi, r),
};
const world = { ...campusWorld, indoors };
const lane = (CORRIDOR.north + CORRIDOR.south) / 2;

/** Walk to each corner in turn, as a player steering straight at it. */
function follow(p: Feet, corners: readonly (readonly [number, number])[], speed = WALK, hz = 30) {
  const v = { x: 0, z: 0 };
  const track: (Feet & { yaw: number })[] = [];
  for (const [x, z] of corners) {
    let frames = 0;
    const most = (Math.hypot(x - p.x, z - p.z) / speed) * hz * 1.5 + hz;
    for (;;) {
      const far = Math.hypot(x - p.x, z - p.z);
      if (far < 0.35) break;
      const was = p.y!;
      advance(p, v, { x: ((x - p.x) / far) * speed, z: ((z - p.z) / far) * speed }, 1 / hz, world);
      assert(Math.abs(p.y! - was) < 0.3, `drop at ${p.x.toFixed(2)}, ${p.z.toFixed(2)}: ${was.toFixed(2)} to ${p.y!.toFixed(2)}`);
      track.push({ ...p, yaw: Math.atan2(p.x - x, p.z - z) });
      assert(++frames < most, `stuck at ${[p.x, p.y, p.z].map((n) => n!.toFixed(2))} on the way to ${x}, ${z}`);
    }
  }
  return track;
}

test("lunch goes from the fountain court to the grill, across to North Dining and back out", () => {
  assert.ok(within(diningEntry.x, diningEntry.z));
  const meal = lunchTray();
  const p: Feet = { x: -80.45, y: 2.28, z: 169 };
  const toGrill = [[X, 178], [X, lane], [COUNTER.x, lane], [COUNTER.x, COUNTER.z - 1.2]] as const;
  follow(p, toGrill);
  assert.ok(Math.abs(p.y! - Y) < 0.01);
  assert.match(meal.action(p.x, p.z)!.does, /grain bowl/);
  meal.action(p.x, p.z)!.run();
  follow(p, [[COUNTER.x, lane], [NORTH_DOORS[0], lane], [NORTH_DOORS[0], 187.6], [-64.4, 186.3]]);
  assert.match(meal.action(p.x, p.z)!.does, /Set down a grain bowl/);
  meal.action(p.x, p.z)!.run();
  assert.equal(meal.tray.visible, true);
  follow(p, [[NORTH_DOORS[0], 187.6], [NORTH_DOORS[0], lane], [X, lane], [X, 178], [-80.45, 169]]);
  assert.ok(p.z < 169.6);
});

test("each UMC counter serves its own order and the booth accepts one tray at a time", () => {
  const meal = lunchTray();
  const booth = [BOOTH_X + 1.3, booths[2]] as const;
  for (const [step, item] of [[-1, "coffee"], [0, "a grain bowl"], [1, "a sandwich"]] as const) {
    const at = [COUNTER.x + step * COUNTER_STEP, COUNTER.z - 1.2] as const;
    const counter = meal.action(...at)!;
    assert.equal(counter.does, "Order " + item);
    counter.run();
    assert.equal(meal.tray.visible, false);
    assert.equal(meal.action(...at), undefined);
    const table = meal.action(...booth)!;
    assert.equal(table.does, "Set down " + item);
    table.run();
    assert.equal(meal.tray.visible, true);
    assert.equal(meal.action(...booth), undefined);
  }
  // The tray stands on the table, and nothing is served in the corridor or the atrium.
  assert.ok(Math.hypot(meal.tray.position.x - BOOTH_X, meal.tray.position.z - booths[2]) < 0.6);
  for (const [x, z] of [[COUNTER.x, lane], [X, lane], [X, 205]]) assert.equal(lunchTray().action(x, z), undefined);
});

test("every line of the guide can be walked and run, both ways, and leads out", () => {
  for (const path of foodCourt.paths!)
    for (const line of [path, [...path].reverse()])
      for (const [speed, hz] of [[WALK, 60], [RUN, 30]] as const) {
        const [x, y, z] = line[0];
        const p: Feet = { x, y, z };
        for (const [tx, ty, tz] of line.slice(1)) {
          follow(p, [[tx, tz]], speed, hz);
          assert.ok(Math.abs(p.y! - ty) < 0.35, `floor ${p.y} at ${tx}, ${tz}, not ${ty}`);
        }
      }
  for (const [x, y, z] of foodCourt.paths!.flat()) {
    const way = wayOut(foodCourt, { x, y, z }, () => 0);
    assert.ok(way && way.at(-1)![2] < 176, `no way out from ${[x, y, z]}`);
  }
});

test("the grand stair climbs to the balcony, and the passage beside it stays on the first floor", () => {
  const p: Feet = { x: X, y: Y, z: 200 };
  follow(p, [[-77.8, 201.5], [-77.8, 216], [-83.5, 217]]);
  assert.ok(Math.abs(p.y! - UP) < 0.01);
  const below: Feet = { x: X, y: Y, z: 200 };
  follow(below, [[-82.4, 202], [-82.4, 220.5]]);
  assert.ok(Math.abs(below.y! - Y) < 0.01);
  // The balcony rail and the closed side of the stair hold.
  const push = (from: Feet, x: number, z: number) => {
    const v = { x: 0, z: 0 };
    for (let i = 0; i < 90; i++) advance(from, v, { x, z }, 1 / 30, world);
    return from;
  };
  assert.ok(push({ x: -83, y: UP, z: 217 }, 0, -RUN).z > STAIR.head);
  assert.ok(push({ x: -82, y: Y, z: 208 }, RUN, 0).x < STAIR.west);
  assert.ok(push({ x: -78, y: Y + 3, z: 209 }, -RUN, 0).x > STAIR.west);
});

test("soles rest on the drawn steps", () => {
  const p: Feet = { x: -77.8, y: Y, z: 202.6 };
  const levels = new Set<string>();
  for (const { x, y, z } of follow(p, [[-77.8, 215]], WALK, 60)) {
    const step = collider.treadAt(x, y!, z);
    if (step === null) continue;
    levels.add(step.toFixed(2));
    assert.ok(Math.abs(step - y!) < 0.21, `step ${step} under ${y} at ${z}`);
  }
  assert.ok(levels.size > 25, `${levels.size} steps`);
});

test("the camera stays inside along every line", () => {
  const eye = new Vector3();
  for (const path of foodCourt.paths!)
    for (const line of [path, [...path].reverse()]) {
      const camera = createRoomCamera();
      const [x0, y0, z0] = line[0];
      let floor = y0;
      for (const { x, y, z, yaw } of follow({ x: x0, y: y0, z: z0 }, line.slice(1).map(([x, , z]) => [x, z] as const), WALK, 20)) {
        floor += (y! - floor) * 0.5;
        camera.place(eye, collider, { x, z }, floor, 0, yaw, 0.06, 3.5, 52, 1 / 20);
        if (eye.z < ATRIUM.north + 0.3) continue; // Back through the open north doors.
        assert.ok(collider.headroom(eye.x, eye.y, eye.z, 40) < 40, `no ceiling over ${eye.toArray()}`);
        assert.ok(collider.floorAt(eye.x, eye.y, eye.z, 0) !== undefined, `no floor under ${eye.toArray()}`);
      }
    }
});

test("nobody falls or gets out except by the north doors, wherever they wander", () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const starts = foodCourt.paths!.flat();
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
        assert.ok(Math.hypot(p.x - X, p.z - 169.6) < 2, `left the building at ${was.x.toFixed(2)}, ${was.z.toFixed(2)}`);
        break;
      }
      assert.ok(Math.abs(p.y! - was.y!) < 0.3, `fell at ${was.x.toFixed(2)}, ${was.z.toFixed(2)}`);
      if (Math.hypot(p.x - was.x, p.z - was.z) < 0.02) yaw += 1.3;
    }
  }
});

test("the rooms stand where the survey, the model and the plan put them", () => {
  // Survey: the north doors keep their place on the porch.
  assert.deepEqual([foodCourt.doors[0].x, foodCourt.doors[0].y, foodCourt.doors[0].z], [-80.665, 2.72, 176.06]);
  // Every room lies inside the surveyed outline of the building.
  assert.ok(ATRIUM.west > -86.08 && ATRIUM.east < -75.2 && ATRIUM.south < 222.6);
  assert.ok(NORTH.east < -24.1 && CORRIDOR.east < -24.1 && NORTH.north > 176.8);
  // CU's plan: the grill is 30 to 55 m east of the entrance axis, and North Dining is about 42 m long.
  assert.ok(GRILL.west - X > 25 && GRILL.east - X < 56);
  assert.equal(NORTH.east - NORTH.west, 42);
  for (const [x, z, name] of [[X, 200, "Atrium"], [-50, lane, "Dining Corridor"], [-50, 183, "North Dining"], [-29, 183, "North Dining Stage"], [-39, 200, "Alferd Packer Grill"]] as const)
    assert.equal(roomName(x, z), "UMC · " + name);
});

test("no wall of the outer shell shows inside the rooms", () => {
  // The hall draws its near version for anyone this close.
  const sink = new Sink(false);
  drawHall(umc.plan, sink, () => 0);
  const shell = new BufferGeometry();
  shell.setAttribute("position", new Float32BufferAttribute(sink.position.done(), 3));
  shell.setIndex([...sink.batches.values()].flatMap(({ index }) => [...index.done()]));
  const outside = new MeshBVH(shell);
  const eyes = [[X, Y + 1.6, 180], [X, Y + 1.6, lane], [-82.5, Y + 1.6, 218], [-78, UP + 1.6, 216], [-70, Y + 1.6, lane], [-39, Y + 1.6, lane], [-39, Y + 1.6, 202], [-63, Y + 1.6, 183], [-39, Y + 1.6, 184]];
  const rays = 3000;
  for (const [x, y, z] of eyes)
    for (let i = 0; i < rays; i++) {
      const h = 1 - (2 * (i + 0.5)) / rays,
        flat = Math.sqrt(1 - h * h),
        turn = i * 2.39996;
      const eye = new Vector3(x, y, z);
      const way = new Vector3(Math.cos(turn) * flat, h, Math.sin(turn) * flat);
      const room = collider.sweep(eye, eye.clone().addScaledVector(way, 60), 0.01) * 60;
      // Only front faces are drawn. The porch is seen through the north doors.
      const hit = outside.raycastFirst(new Ray(eye, way), FrontSide, 0, room - 0.05);
      assert.ok(!hit || hit.point.z < ATRIUM.north, `shell at ${hit?.point.toArray().map((n) => n.toFixed(2))} seen from ${[x, y, z]}`);
    }
});

test("the counters can be placed anywhere", () => {
  const spread = (x: number, z: number) => {
    const b = new Builder();
    b.enter("counters", [0, 1, 0, 1, 0, 1]);
    counters(b, { x, z });
    const { position } = b.sections[0].loose;
    return [0, 2].map((k) => position.filter((_, i) => i % 3 === k).reduce((least, n) => Math.min(least, n), Infinity));
  };
  const [a, b] = [spread(0, 0), spread(10, -20)];
  assert.ok(Math.abs(b[0] - a[0] - 10) < 1e-6 && Math.abs(b[1] - a[1] + 20) < 1e-6);
});

test("the UMC lighting matches the final geometry", () => {
  const b = new Builder();
  for (const _ of collect(b));
  b.pack();
  assert.equal(baked.rooms, bakeKey(b), "Run node --experimental-strip-types scripts/interiors/bake.mjs umc");
  assert.equal(baked.draft, false);
});
