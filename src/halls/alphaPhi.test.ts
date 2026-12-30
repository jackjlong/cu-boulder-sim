import assert from "node:assert/strict";
import test from "node:test";
import { LOD, Mesh, OrthographicCamera, PerspectiveCamera } from "three";
import { chapterHouses } from "../chapterHouses.ts";
import { turfMap } from "../ground/paint.ts";
import { onHouseWalk } from "../houseWalks.ts";
import { drawHall } from "../kit/hall.ts";
import { Sink } from "../kit/index.ts";
import { mergeStatic } from "../landmarkMesh.ts";
import { advance, BODY_RADIUS, cameraReach, landingPoint, WALK } from "../motion.ts";
import { testGround } from "../rides/testRoads.ts";
import { claims } from "../sites.ts";
import { campusWorld, withBlankCanvas } from "../testWorld.ts";
import { alphaPhi } from "./alphaPhi.ts";

const close = (got: number, expected: number, tolerance = 0.05) =>
  assert(Math.abs(got - expected) < tolerance, `got ${got}, expected ${expected} within ${tolerance} m`);
const door = { x: -283.13, z: 318.62 };

test("the Alpha Phi arrival leads up the flagstones, between the piers and over the terrace to the door", () => {
  const stop = chapterHouses.find((house) => house.name === "Alpha Phi")!;
  assert.equal(claims().get(stop.id), alphaPhi);
  const p = landingPoint(stop.x, stop.z, campusWorld), velocity = { x: 0, z: 0 };
  assert.deepEqual(p, { x: stop.x, z: stop.z });
  const turf = turfMap(), sole = alphaPhi.treads!(testGround), levels = new Set<string>();
  let last = testGround(p.x, p.z);
  // Down the middle of the walk to the top of the steps, then straight to the door.
  const route = [[-275.64, 313.83], [-279.6, 315.95], [-281.2, door.z], [door.x, door.z]];
  for (const [x, z] of route)
    for (let i = 0; i < 300 && Math.hypot(x - p.x, z - p.z) > 0.12; i++) {
      const far = Math.hypot(x - p.x, z - p.z), before = p.x;
      advance(p, velocity, { x: ((x - p.x) / far) * WALK, z: ((z - p.z) / far) * WALK }, 1 / 60, campusWorld);
      const y = testGround(p.x, p.z), tread = sole(p.x, p.z);
      if (onHouseWalk(p.x, p.z)) assert.equal(turf(p.x, p.z), 0, `grass on the walk at ${p.x}`);
      assert(Math.abs(y - last) < 0.19, `a step of ${y - last} at ${p.x}, ${p.z}`);
      if (tread !== null) levels.add(tread.toFixed(2));
      last = y;
      if (x === door.x && Math.abs(before - p.x) < 1e-5) break;
    }
  assert(levels.size >= 4, `only ${levels.size} steps`);
  close(last, 14.38);
  close(p.x, door.x + BODY_RADIUS);
  close(p.z, door.z, 0.2);
  close(cameraReach(p, stop.yaw, campusWorld, 5), 5);
});

test("walking straight from the map reaches the middle of the door before sliding along the sill", () => {
  const stop = chapterHouses.find(house => house.name === "Alpha Phi")!;
  const forward = { x: -Math.sin(stop.yaw) * WALK, z: -Math.cos(stop.yaw) * WALK }, turf = turfMap();
  for (const hz of [30, 60, 144]) {
    const p = landingPoint(stop.x, stop.z, campusWorld), velocity = { x: 0, z: 0 };
    let contact = false;
    for (let i = 0; i < 11 * hz; i++) {
      advance(p, velocity, forward, 1 / hz, campusWorld);
      assert.equal(turf(p.x, p.z), 0, `grass on the approach at ${p.x}, ${p.z}`);
      if (!contact && p.x <= door.x + BODY_RADIUS + 1e-6) {
        close(p.z, door.z);
        contact = true;
      }
    }
    assert(contact);
    close(p.x, door.x + BODY_RADIUS);
    close(p.z, door.z, 0.56);
    close(testGround(p.x, p.z), 14.38);
  }
});

test("the brick piers, the bay, the fire escape and the garden wall stop the player, and the carport is open", () => {
  for (const [x, z] of [[-275.8, 312.3], [-274.6, 314.8], [-275.4, 324.2], [-262.5, 340], [-290, 302.5]]) assert.notDeepEqual(landingPoint(x, z, campusWorld), { x, z }, `${x}, ${z}`);
  const parked = { x: -291.5, z: 333 };
  assert.deepEqual(landingPoint(parked.x, parked.z, campusWorld), parked);
});

// Compare the tops actually drawn inside the survey boxes in both versions of the house.
for (const far of [false, true]) test(`Alpha Phi keeps its ridges and three chimneys ${far ? "far" : "near"}`, () => {
  const { sink, problems } = drawHall(alphaPhi.plan, new Sink(far), testGround);
  assert.deepEqual(problems, []);
  assert(sink.triangles < (far ? 3500 : 45000), `${sink.triangles} triangles`);
  const { list, length } = sink.position;
  const top = (x: number, z: number, dx: number, dz: number) => {
    let high = -Infinity;
    for (let i = 0; i < length; i += 3)
      if (Math.abs(list[i] - x) <= dx && Math.abs(list[i + 2] - z) <= dz) high = Math.max(high, list[i + 1]);
    return high;
  };
  close(top(-288.85, 338.9, 0.3, 0.4), 26.8, 0.08);
  close(top(-275.9, 324.2, 0.4, 0.3), 25.33, 0.08);
  close(top(-282.9, 318.54, 0.4, 0.3), 24.48, 0.08);
  for (const [x, z, high] of [[-284.2, 311, 27.1], [-282.1, 327.5, 27]]) close(top(x, z, 1, 1.2), high, 0.08);
  close(top(-293.6, 312.8, 0.8, 1.1), far ? 27.5 : 27.98, 0.1);
});

test("Alpha Phi and its planting fit both budgets through the shadow pass", () => {
  const beds = mergeStatic(withBlankCanvas(() => alphaPhi.props!(testGround)).group).children[0];
  assert(beds instanceof LOD);
  const camera = new PerspectiveCamera();
  for (const far of [false, true, false]) {
    camera.position.set(far ? -150 : -264, 15, 308);
    camera.updateMatrixWorld();
    beds.update(camera);
    beds.update(new OrthographicCamera());
    assert.equal(beds.getCurrentLevel(), far ? 1 : 0);
    let plants = 0;
    beds.traverseVisible(mesh => {
      if (mesh instanceof Mesh) plants += (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3;
    });
    const house = drawHall(alphaPhi.plan, new Sink(far), testGround).sink.triangles;
    assert(plants > 0 && house + plants <= (far ? 3500 : 45000), `${house} house and ${plants} planting triangles`);
  }
});
