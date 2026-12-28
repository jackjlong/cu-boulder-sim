import assert from "node:assert/strict";
import test from "node:test";
import { measured } from "../ground/land.ts";
import { drawHall } from "../kit/hall.ts";
import { Sink, type HallSite } from "../kit/index.ts";
import { advance, BODY_RADIUS, WALK } from "../motion.ts";
import { ringSet } from "../rings.ts";
import { claims } from "../sites.ts";
import { campusWorld } from "../testWorld.ts";
import { sites } from "./college.ts";

test("College shops replace the core corners and district buildings in both views", () => {
  const owners = claims();
  for (const id of ["way/167319414", "way/167319412", 908287063, 103498254, 167319415, 167319413]) {
    const site = owners.get(id);
    assert(site && sites.includes(site), `missing College or Broadway claim for ${id}`);
    for (const far of [false, true]) {
      const { sink, problems } = drawHall((site as HallSite).plan, new Sink(far), measured);
      assert.deepEqual(problems, []);
      const points = sink.position.list.subarray(0, sink.position.length);
      assert(points.length > 0 && points.every(Number.isFinite), site.name);
    }
  }
});

test("the Crown Institute overhang leaves a path between the columns up to the lobby", () => {
  for (const rings of [campusWorld.rings, campusWorld.cameraRings]) {
    const blocked = ringSet(rings);
    for (let z = 43; z < 63; z++) assert(!blocked(-414, z, BODY_RADIUS), `blocked below glass at ${z}`);
    assert(blocked(-414, 64));
    assert(blocked(-410.89, 47.39));
  }
});

test("seating leaves a path through the rail opening at 1313 College", () => {
  const blocked = ringSet(campusWorld.rings);
  const p = { x: -421.7, z: 143 }, velocity = { x: 0, z: 0 };
  for (let i = 0; i < 45; i++) advance(p, velocity, { x: 0, z: -WALK }, 1 / 30, campusWorld);
  // The surveyed glass line is at z 140.015 opposite the door.
  assert(Math.abs(p.z - (140.015 + BODY_RADIUS)) < 0.03);
  assert(Math.abs(p.x + 421.7) < 0.04);
  // A walker placed inside the west return must be able to pass the chair.
  for (let z = 140.5; z < 141.75; z += 0.1) assert(!blocked(-425.4, z, BODY_RADIUS));
  for (const x of [-423.92, -419.26, -415.49]) assert(blocked(x, 141.18));
});
