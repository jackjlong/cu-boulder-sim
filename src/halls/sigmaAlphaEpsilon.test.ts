import assert from "node:assert/strict";
import test from "node:test";
import { LOD, Mesh, OrthographicCamera, PerspectiveCamera } from "three";
import { chapterHouses } from "../chapterHouses.ts";
import { turfMap } from "../ground/paint.ts";
import { fromPath, houseWalks } from "../houseWalks.ts";
import { drawHall } from "../kit/hall.ts";
import { Sink } from "../kit/index.ts";
import { mergeStatic } from "../landmarkMesh.ts";
import { advance, BODY_RADIUS, cameraReach, landingPoint, WALK } from "../motion.ts";
import { testGround } from "../rides/testRoads.ts";
import { claims } from "../sites.ts";
import { campusWorld, withBlankCanvas } from "../testWorld.ts";
import { door } from "./parts/sigmaAlphaEpsilonFront.ts";
import { plan, spot, walls } from "./parts/sigmaAlphaEpsilonTrim.ts";
import { sigmaAlphaEpsilon } from "./sigmaAlphaEpsilon.ts";

const close = (got: number, expected: number, tolerance = 0.05) =>
  assert(Math.abs(got - expected) < tolerance, `got ${got}, expected ${expected} within ${tolerance} m`);
/** How far a place stands out from the middle of the house toward Broadway. */
const out = ({ x, z }: { x: number; z: number }) => (x - plan.origin[0]) * plan.nx + (z - plan.origin[2]) * plan.nz;

test("walking straight from the Broadway sidewalk reaches the middle of the door and stays there", () => {
  const stop = chapterHouses.find(house => house.name === "Sigma Alpha Epsilon")!;
  assert.equal(claims().get(stop.id), sigmaAlphaEpsilon);
  const walk = houseWalks.find(({ house }) => house === stop.name)!, turf = turfMap();
  const target = { x: -Math.sin(stop.yaw) * WALK, z: -Math.cos(stop.yaw) * WALK };
  const [x, z] = spot(door, walls.front + BODY_RADIUS);
  for (const hz of [30, 60, 144]) {
    const p = landingPoint(stop.x, stop.z, campusWorld), velocity = { x: 0, z: 0 };
    assert.deepEqual(p, { x: stop.x, z: stop.z });
    let last = testGround(p.x, p.z), arrived = false;
    for (let i = 0; i < 11 * hz; i++) {
      advance(p, velocity, target, 1 / hz, campusWorld);
      const y = testGround(p.x, p.z), w = out(p);
      assert.equal(turf(p.x, p.z), 0, `grass on the walk ${w} m out`);
      if (w > 3.6 && w < 6.7) assert(fromPath(walk.path, p.x, p.z) < walk.half);
      assert(Math.abs(y - last) < 0.1, `disconnected walk ${w} m out`);
      last = y;
      if (w <= walls.front + BODY_RADIUS + 0.001) arrived = true;
      if (arrived) close(Math.hypot(p.x - x, p.z - z), 0);
    }
    assert(arrived);
    close(last, 9.1);
    close(cameraReach(p, stop.yaw, campusWorld, 6.2), 6.2);
  }
});

test("the centre of the patio falls to the walk between level sides", () => {
  close(testGround(...spot(0, 2)), 9.1);
  close(testGround(...spot(0, 3.2)), 8.95);
  close(testGround(...spot(0, 3.58)), 8.93);
  for (const u of [-3, 3]) close(testGround(...spot(u, 3.45)), 9.1);
});

test("the gate, courtyard wall, window guards and foot of the fire stair stop the walker", () => {
  const moved = (u: number, w: number) => {
    const [x, z] = spot(u, w), p = landingPoint(x, z, campusWorld);
    return Math.hypot(p.x - x, p.z - z);
  };
  for (const [u, w] of [[-12.2, 3.16], [-10.74, 1.45], [-15.4, 5.9], [-7.07, 0.18], [7.14, 0.18], [11.38, -7.7]])
    assert(moved(u, w) > 0.3, `walked through ironwork or brick at ${u}, ${w}`);
  for (const [u, w] of [[-12.2, 4], [7.14, 0.95], [12.35, -7.5], [-1, 3.4], [1, 3.4]])
    close(moved(u, w), 0);
});

// Compare the tops drawn near and far with the scan.
for (const far of [false, true]) test(`Sigma Alpha Epsilon keeps its parapet, chimneys and window band ${far ? "far" : "near"}`, () => {
  const { sink } = drawHall(sigmaAlphaEpsilon.plan, new Sink(far), () => 8.9);
  assert(sink.triangles < (far ? 3500 : 45000), `${sink.triangles} triangles`);
  const { list, length } = sink.position;
  const top = (u: number, w: number, reach: number) => {
    const [x, z] = spot(u, w);
    let high = -Infinity;
    for (let i = 0; i < length; i += 3) if (Math.hypot(list[i] - x, list[i + 2] - z) < reach) high = Math.max(high, list[i + 1]);
    return high;
  };
  close(top(walls.southeast, walls.front, 0.4), 19.58);
  close(top(walls.northwest, walls.front, 0.4), 19.58);
  close(top(10.52, -6.03, 1.1), far ? 21.45 : 21.9, 0.1);
  close(top(-3.27, -10.65, 1.2), 21.15, 0.1);
  close(top(-9.73, -3.42, 0.8), 21.4, 0.1);
  // The nine stone surrounds meet the top of their openings at the same level.
  for (let bay = -4; bay <= 4; bay++) {
    const [x, z] = spot(bay * 1.36 + 0.52, walls.front + 0.03);
    let found = false;
    for (let i = 0; i < length; i += 3)
      if (Math.abs(list[i + 1] - 18.16) < 0.02 && Math.hypot(list[i] - x, list[i + 2] - z) < 0.02) { found = true; break; }
    assert(found, `missing stone pier beside window ${bay + 5}`);
  }
});

test("Sigma Alpha Epsilon and its planting fit both budgets through the shadow pass", () => {
  const beds = mergeStatic(withBlankCanvas(() => sigmaAlphaEpsilon.props!(testGround)).group).children[0];
  assert(beds instanceof LOD);
  const camera = new PerspectiveCamera();
  for (const far of [false, true, false]) {
    camera.position.set(far ? -82 : -172, 11, 282);
    camera.updateMatrixWorld();
    beds.update(camera);
    beds.update(new OrthographicCamera());
    assert.equal(beds.getCurrentLevel(), far ? 1 : 0);
    let plants = 0;
    beds.traverseVisible(mesh => {
      if (mesh instanceof Mesh) plants += (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3;
    });
    const house = drawHall(sigmaAlphaEpsilon.plan, new Sink(far), testGround).sink.triangles;
    assert(plants > 0 && house + plants <= (far ? 3500 : 45000), `${house} house and ${plants} planting triangles`);
  }
});
