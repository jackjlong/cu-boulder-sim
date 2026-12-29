import assert from "node:assert/strict";
import test from "node:test";
import { LOD, Mesh, OrthographicCamera, PerspectiveCamera } from "three";
import { chapterHouses } from "../chapterHouses.ts";
import { turfMap } from "../ground/paint.ts";
import { drawHall } from "../kit/hall.ts";
import { Sink } from "../kit/index.ts";
import { mergeStatic } from "../landmarkMesh.ts";
import { advance, BODY_RADIUS, cameraReach, landingPoint, WALK } from "../motion.ts";
import { testGround } from "../rides/testRoads.ts";
import { claims } from "../sites.ts";
import { campusWorld, withBlankCanvas } from "../testWorld.ts";
import { kappaKappaGamma } from "./kappaKappaGamma.ts";

const close = (got: number, expected: number, tolerance = 0.05) =>
  assert(Math.abs(got - expected) < tolerance, `got ${got}, expected ${expected} within ${tolerance} m`);
const center = -587.8;

test("the mapped Kappa Kappa Gamma arrival leads up both flights to the front door", () => {
  const stop = chapterHouses.find(({ name }) => name === "Kappa Kappa Gamma")!;
  assert.equal(claims().get(stop.id), kappaKappaGamma);
  const p = landingPoint(stop.x, stop.z, campusWorld), velocity = { x: 0, z: 0 };
  const target = { x: -Math.sin(stop.yaw) * WALK, z: -Math.cos(stop.yaw) * WALK };
  const turf = turfMap(), sole = kappaKappaGamma.treads!(testGround);
  const street = new Set<number>(), porch = new Set<number>();
  let last = testGround(p.x, p.z);
  close(last, 3.44, 0.1);
  for (let i = 0; i < 400; i++) {
    advance(p, velocity, target, 1 / 30, campusWorld);
    const y = testGround(p.x, p.z), tread = sole(p.x, p.z);
    assert.equal(turf(p.x, p.z), 0, `grass on the walk at ${p.z}`);
    assert(Math.abs(y - last) < 0.19, `disconnected walk at ${p.z}`);
    if (tread !== null) (p.z < -183 ? street : porch).add(tread);
    last = y;
  }
  assert.equal(street.size, 4); // and a fifth riser up to the level walk
  assert.equal(porch.size, 4);
  close(last, 5.72);
  close(p.z, -171.35 - BODY_RADIUS);
  close(p.x, center, 0.1);
});

test("the portico is open, and its columns, walls and planters stop the player", () => {
  const p = { x: center, z: -173 }, velocity = { x: 0, z: 0 };
  assert.deepEqual(landingPoint(p.x, p.z, campusWorld), p);
  close(cameraReach(p, Math.PI, campusWorld, 6), 6);
  const between = { x: center, z: -171.35 - 2.83 };
  for (let i = 0; i < 40; i++) advance(between, velocity, { x: WALK, z: 0 }, 1 / 30, campusWorld);
  close(between.x, center + 1.52 - 0.26 - BODY_RADIUS);
  for (const [x, z] of [[-574, -160], [-601, -165], [-610, -157], [-621, -160], [center, -156]]) assert.notDeepEqual(landingPoint(x, z, campusWorld), { x, z });
  // Up the lawn into the terrace, whose floor is most of a metre higher.
  const lawn = { x: -582.4, z: -178 }, still = { x: 0, z: 0 };
  for (let i = 0; i < 120; i++) advance(lawn, still, { x: 0, z: WALK }, 1 / 30, campusWorld);
  assert(lawn.z < -174.6, `walked onto the terrace at ${lawn.z}`);
});

// Compare the tops actually drawn with the scan in both versions of the hall.
for (const far of [false, true]) test(`Kappa Kappa Gamma keeps its measured heights ${far ? "far" : "near"}`, () => {
  const { sink } = drawHall(kappaKappaGamma.plan, new Sink(far), () => 5);
  const { list, length } = sink.position;
  const top = (x: number, z: number, dx: number, dz: number) => {
    let high = -Infinity;
    for (let i = 0; i < length; i += 3) if (Math.abs(list[i] - x) <= dx && Math.abs(list[i + 2] - z) <= dz) high = Math.max(high, list[i + 1]);
    return high;
  };
  close(top(-578.9, -165.17, 0.5, 0.2), 17.61); // coping over the east end of the ridge, which is 17.2
  close(top(-587.8, -174.35, 3, 0.3), 13.76); // portico rail
  close(top(-596.75, -165.15, 0.7, 1.4), 18); // west chimney
  close(top(-622.55, -163.47, 0.7, 0.9), 13.85); // annex chimney
  close(top(-573, -160.5, 3.2, 10.5), 13); // east wing parapet
  close(top(-621.5, -169.8, 7, 0.5), 13); // annex parapet
});

test("Kappa Kappa Gamma fits both triangle budgets with its clipped beds and hydrangeas", () => {
  const { group } = withBlankCanvas(() => kappaKappaGamma.props!(testGround));
  const beds = mergeStatic(group).children[0];
  assert(beds instanceof LOD);
  const camera = new PerspectiveCamera();
  const count = (z: number) => {
    camera.position.set(center, 5, z);
    camera.updateMatrixWorld();
    beds.update(camera);
    beds.update(new OrthographicCamera());
    assert.equal(beds.children.filter(child => child.visible).length, 1);
    let triangles = 0;
    group.traverseVisible(child => {
      if (child instanceof Mesh) triangles += (child.geometry.index?.count ?? child.geometry.attributes.position.count) / 3;
    });
    return triangles;
  };
  const near = count(-188.6), far = count(-310);
  assert(near > far && far > 0);
  assert.equal(count(-179), near);
  for (const [distant, plants, budget] of [[false, near, 45000], [true, far, 3500]] as const) {
    const house = drawHall(kappaKappaGamma.plan, new Sink(distant), testGround).sink.triangles;
    assert(house + plants <= budget, `${house} house and ${plants} planting triangles exceed ${budget}`);
  }
});
