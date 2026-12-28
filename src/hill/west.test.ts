import assert from "node:assert/strict";
import test from "node:test";
import { measured } from "../ground/land.ts";
import { drawHall } from "../kit/hall.ts";
import { Sink, type HallSite } from "../kit/index.ts";
import { advance, BODY_RADIUS, WALK } from "../motion.ts";
import { collisionRings, walkingSurface } from "../sites.ts";
import { sites } from "./west.ts";

const built = sites.map(site => ({ site }));
const { walker, camera } = collisionRings(built);
const world = { rings: walker, cameraRings: camera, nearTrunks: [] };
const height = walkingSurface(measured, built);

test("west shop walls and openings draw at both distances", () => {
  for (const site of sites.filter(site => "plan" in site) as HallSite[]) {
    for (const far of [true, false]) {
      const { sink, problems } = drawHall(site.plan, new Sink(far), measured);
      assert.deepEqual(problems, [], site.name);
      assert(sink.position.length && sink.position.list.subarray(0, sink.position.length).every(Number.isFinite));
    }
  }
});

function westFrom(x: number, z: number) {
  const p = { x, z }, speed = { x: 0, z: 0 };
  let last = height(x, z);
  for (let i = 0; i < 300; i++) {
    advance(p, speed, { x: -WALK, z: 0 }, 1 / 30, world);
    const next = height(p.x, p.z);
    assert(Math.abs(next - last) < 0.21, `step at ${p.x}, ${p.z} from ${last} to ${next}`);
    last = next;
  }
  return p.x - BODY_RADIUS;
}

test("the westward arrival reaches The Sink beside its patio", () => {
  assert(Math.abs(westFrom(-448.2, 10.4) + 470.53) < 0.03);
  assert(Math.abs(westFrom(-465, 13) + 467.92) < 0.03);
});

test("the two inset entrances lead to solid doors behind their street walls", () => {
  for (const z of [69.6, 71.8, 73.8]) assert(Math.abs(westFrom(-466, z) + 472.29) < 0.03);
  for (const z of [54.35, 56.49, 58.64]) assert(Math.abs(westFrom(-466, z) + 472.12) < 0.03);
  assert(Math.abs(westFrom(-466, 66) + 470.49) < 0.03);
});
