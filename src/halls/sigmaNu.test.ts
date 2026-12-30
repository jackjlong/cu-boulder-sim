import assert from "node:assert/strict";
import test from "node:test";
import { drawHall } from "../kit/hall.ts";
import { Sink } from "../kit/index.ts";
import { advance, landingPoint, WALK } from "../motion.ts";
import { createRoofs } from "../rides/ground.ts";
import { testGround } from "../rides/testRoads.ts";
import { ringSet } from "../rings.ts";
import { claims } from "../sites.ts";
import { campusWorld } from "../testWorld.ts";
import { sigmaNu, sigmaNuApproaches, sigmaNuId } from "./sigmaNu.ts";

test("both Pleasant Street approaches climb to the porch and stop at the closed doors", () => {
  assert.equal(claims().get(sigmaNuId), sigmaNu);
  for (const start of sigmaNuApproaches) {
    const p = landingPoint(start.x, start.z, campusWorld);
    assert.deepEqual(p, start);
    const v = { x: 0, z: -WALK };
    let y = testGround(p.x, p.z);
    assert(y < sigmaNu.plan.floor - 1);
    for (let i = 0; i < 160; i++) {
      advance(p, v, { x: 0, z: -WALK }, 1 / 60, campusWorld);
      const next = testGround(p.x, p.z);
      assert(Math.abs(next - y) < 0.21, "abrupt step at " + p.z);
      y = next;
    }
    assert.equal(y, sigmaNu.plan.floor);
    assert(Math.abs(p.z + 108.4) < 0.05);
    assert.equal(p.x, start.x);
  }
});

test("the porch, pergola and west deck stay open between solid piers and posts", () => {
  const solid = ringSet(campusWorld.rings), camera = ringSet(campusWorld.cameraRings);
  for (let x = -698.1; x <= -686.3; x += 0.1) {
    assert(!solid(x, -107.53, 0.42) && !camera(x, -107.53));
    assert.equal(testGround(x, -107.53), sigmaNu.plan.floor);
  }
  // An inner pier, the glass-block screen, a pergola post, a pier under the west deck and the sunroom.
  for (const [x, z] of [[-696.52, -106.2], [-694, -105.95], [-704.38, -110.45], [-704, -113.3], [-682, -117]]) {
    assert(solid(x, z) && camera(x, z));
  }
  assert(!solid(-702.93, -107.45) && !camera(-702.93, -107.45));
  assert(solid(-698.1, -105) && !camera(-698.1, -105), "low stair rail");
  assert(!solid(-702.4, -116.3, 0.42), "the way under the west deck to the chapter room");
});

test("the distant mesh used for flight clears the ridge, chimney and open pergola", () => {
  const roofs = createRoofs({ left: -710, right: -676, top: -130, bottom: -100 });
  const { sink } = drawHall(sigmaNu.plan, new Sink(true), testGround);
  const vertex = (i: number) => {
    const p = sink.position.list;
    return { x: p[i * 3], y: p[i * 3 + 1], z: p[i * 3 + 2] };
  };
  for (const { index } of sink.batches.values())
    for (let i = 0; i < index.length; i += 3)
      roofs.add(vertex(index.list[i]), vertex(index.list[i + 1]), vertex(index.list[i + 2]));
  assert(Math.abs(roofs.topAt(-694, -114.4) - 21.85) < 0.2);
  assert(roofs.topAt(-699.95, -115.58) > 22.7);
  assert(Math.abs(roofs.topAt(-703, -108) - 12) < 0.1);
});
