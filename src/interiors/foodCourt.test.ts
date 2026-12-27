import { test } from "node:test";
import assert from "node:assert/strict";
import { Builder, bakeKey } from "./build.ts";
import { collect } from "./umc/room.ts";
import baked from "./umc/tex/umc.json" with { type: "json" };
import { campusWorld } from "../testWorld.ts";

import { advance, type Indoors } from "../motion.ts";
import { foodCourt, diningEntry, lunchTray } from "./foodCourt.ts";
import { Collider } from "./collider.ts";

import { wayOut } from "./guide.ts";

test("the UMC north approach, map arrival and service aisle connect in both directions", () => {
  const rooms = new Builder();
  for (const _ of collect(rooms));
  const meal = lunchTray();
  const collider = new Collider(rooms.shapes);
  const indoors: Indoors = {
    within: (x, z) => foodCourt.plan.some(([w, e, n, s]) => x > w && x < e && z > n && z < s),
    owns: () => true,
    floorAt: (x, y, z) => collider.floorAt(x, y, z),
    push: (p, lo, hi, r) => collider.push(p, lo, hi, r),
  };
  const map = diningEntry;
  assert.ok(indoors.within(map.x, map.z));
  assert.ok(wayOut(foodCourt, { ...map, y: foodCourt.entry }, () => 0));
  const p = { x: -80.45, y: 2.28, z: 169 },
    v = { x: 0, z: 0 };
  for (const sign of [1, -1]) {
    for (let i = 0; i < 400 && (sign > 0 ? p.z < 191 : p.z > 169); i++)
      advance(p, v, { x: 0, z: sign * 2 }, 1 / 30, { ...campusWorld, indoors });
    if (sign === 1) {
      assert.ok(p.z >= 191);
      assert.match(meal.action(p.x, p.z)!.does, /grain bowl/);
      meal.action(p.x, p.z)!.run();
      assert.equal(meal.action(p.x, p.z), undefined);
      meal.action(-82.3, 179)!.run();
      assert.equal(meal.tray.visible, true);
      assert.ok(Math.abs(p.y - foodCourt.entry) < 0.01);
    } else assert.ok(p.z <= 169);
  }
});

test("the UMC lighting matches the final geometry", () => {
  const b = new Builder();
  for (const _ of collect(b));
  b.pack();
  assert.equal(baked.rooms, bakeKey(b), "Run node scripts/interiors/bake.mjs umc");
  assert.equal(baked.draft, false);
});

test("each UMC counter serves its own order and the booth accepts one tray at a time", () => {
  const meal = lunchTray();
  for (const [x, item] of [
    [-83.8, "coffee"],
    [-80.7, "a grain bowl"],
    [-77.5, "a sandwich"],
  ] as const) {
    const counter = meal.action(x, 190.8)!;
    assert.equal(counter.does, "Order " + item);
    counter.run();
    assert.equal(meal.tray.visible, false);
    assert.equal(meal.action(-80.7, 190.8), undefined);
    const booth = meal.action(-82.3, 179)!;
    assert.equal(booth.does, "Set down " + item);
    booth.run();
    assert.equal(meal.tray.visible, true);
    assert.equal(meal.action(-82.3, 179), undefined);
  }
});

test("North Dining has a continuous aisle to the stage and back to the exit route", () => {
  const builder = new Builder();
  for (const _ of collect(builder));
  const collider = new Collider(builder.shapes);
  const indoors: Indoors = {
    within: (x, z) => foodCourt.plan.some(([w, e, n, s]) => x > w && x < e && z > n && z < s),
    owns: () => true,
    floorAt: (x, y, z) => collider.floorAt(x, y, z),
    push: (p, lo, hi, r) => collider.push(p, lo, hi, r),
  };
  const p = { x: diningEntry.x, y: foodCourt.entry, z: 183.55 },
    v = { x: 0, z: 0 };
  for (const sign of [1, -1]) {
    for (let i = 0; i < 640 && (sign > 0 ? p.x < -49 : p.x > diningEntry.x + 0.15); i++) {
      advance(p, v, { x: sign * 2, z: 0 }, 1 / 30, { ...campusWorld, indoors });
      assert.ok(indoors.within(p.x, p.z));
      assert.ok(Math.abs(p.y - foodCourt.entry) < 0.01);
    }
    assert.ok(sign > 0 ? p.x >= -49 : p.x <= diningEntry.x + 0.15);
    assert.ok(wayOut(foodCourt, p, () => 0));
    assert.equal(lunchTray().action(p.x, p.z), undefined);
  }
});
