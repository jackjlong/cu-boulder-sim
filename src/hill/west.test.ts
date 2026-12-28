import assert from "node:assert/strict";
import test from "node:test";
import { measured } from "../ground/land.ts";
import { drawHall } from "../kit/hall.ts";
import { Sink, type HallSite } from "../kit/index.ts";
import { advance, BODY_RADIUS, WALK } from "../motion.ts";
import { ringSet } from "../rings.ts";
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

test("The Sink has a clear diagonal entry and a walkable aisle behind each row of chairs", () => {
  const blocked = ringSet(walker), solid = ringSet(camera);
  for (const [x, z] of [[-468.5, 13], [-475, 5.3]]) {
    assert(blocked(x, z));
    assert(!solid(x, z));
  }
  for (let i = 0; i <= 30; i++) {
    const d = i / 10;
    assert(!blocked(-469.8, 11.52 + d, BODY_RADIUS));
    assert(!blocked(-473.4 - d, 6.47, BODY_RADIUS));
    assert(!blocked(-471.29 + d, 7.87 - d, BODY_RADIUS));
  }
});

test("a walker can round the College counter and stand at the corner door", () => {
  const blocked = ringSet(walker);
  assert(blocked(-474, 141.61) && blocked(-468.65, 135));
  for (let i = 0; i <= 30; i++) {
    const d = i / 10;
    assert(!blocked(-471.1 + d, 139.61 + d, BODY_RADIUS));
    assert(!blocked(-473.5 - d, 140.73, BODY_RADIUS));
  }
});

test("the curved ends of The Sink patios leave a direct route to the diagonal door", () => {
  const p = { x: -467.9, z: 4.58 }, speed = { x: 0, z: 0 };
  const forward = { x: -WALK / Math.SQRT2, z: WALK / Math.SQRT2 };
  for (let i = 0; i < 84; i++) advance(p, speed, forward, 1 / 30, world);
  const distance = Math.hypot(p.x + 471.71, p.z - 8.285);
  assert(Math.abs(distance - BODY_RADIUS) < 0.07, `stopped ${distance} m from the door`);
  const blocked = ringSet(walker);
  for (const [x, z] of [[-468.57, 10.97], [-472.93, 4.89]]) {
    assert(blocked(x, z));
    assert(!ringSet(camera)(x, z));
  }
});

test("1163 has a street door next to The Sink and a recessed studio door", () => {
  for (const z of [15.99, 21.2, 27.5]) assert(Math.abs(westFrom(-465, z) + 470.52) < 0.04);
  assert(Math.abs(westFrom(-465, 25.28) + 471.6) < 0.04);
  const blocked = ringSet(camera);
  assert(!blocked(-471, 25.28, BODY_RADIUS) && blocked(-471.7, 25.28));
});
