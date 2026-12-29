import assert from "node:assert/strict";
import test from "node:test";
import { Group, LOD, Mesh, OrthographicCamera, PerspectiveCamera } from "three";
import { chapterHouses } from "../chapterHouses.ts";
import { turfMap } from "../ground/paint.ts";
import { installFinishes } from "../kit/finishes.ts";
import { drawHall } from "../kit/hall.ts";
import { Sink } from "../kit/index.ts";
import { mergeStatic } from "../landmarkMesh.ts";
import { advance, BODY_RADIUS, landingPoint, WALK } from "../motion.ts";
import { testGround } from "../rides/testRoads.ts";
import { claims } from "../sites.ts";
import { campusWorld, withBlankCanvas } from "../testWorld.ts";
import { thetaXi } from "./thetaXi.ts";

const close = (got: number, expected: number, tolerance = 0.05) =>
  assert(Math.abs(got - expected) < tolerance, `got ${got}, expected ${expected} within ${tolerance} m`);

test("the mapped Theta Xi arrival leads between the planters and up the open steps to the door", () => {
  const stop = chapterHouses.find((house) => house.name === "Theta Xi")!;
  assert.equal(claims().get(stop.id), thetaXi);
  const p = landingPoint(stop.x, stop.z, campusWorld), velocity = { x: 0, z: 0 };
  const target = { x: -Math.sin(stop.yaw) * WALK, z: -Math.cos(stop.yaw) * WALK };
  const turf = turfMap(), sole = thetaXi.treads!(testGround), levels = new Set<number>();
  let last = testGround(p.x, p.z);
  for (let i = 0; i < 210; i++) {
    advance(p, velocity, target, 1 / 30, campusWorld);
    const y = testGround(p.x, p.z), tread = sole(p.x, p.z);
    if (p.x < -549) assert.equal(turf(p.x, p.z), 0, `grass on the walk at ${p.x}`);
    assert(Math.abs(y - last) < 0.19, `disconnected walk at ${p.x}`);
    if (tread !== null && tread > 13.8) levels.add(tread);
    last = y;
  }
  assert.equal(levels.size, 3);
  close(last, 14.44);
  close(p.x, -544.75 - BODY_RADIUS);
  close(p.z, 55.33);
});

test("rails, planters, walls and the fire stair of Theta Xi stop the player", () => {
  const p = { x: -547, z: 58 }, velocity = { x: 0, z: 0 };
  assert.deepEqual(landingPoint(p.x, p.z, campusWorld), p);
  for (let i = 0; i < 40; i++) advance(p, velocity, { x: -WALK, z: 0 }, 1 / 30, campusWorld);
  assert(p.x > -549.6, `walked through the rail to ${p.x}`);
  for (const [x, z] of [[-550.1, 52], [-541, 45], [-542, 50], [-540, 57], [-532, 62], [-527, 55], [-536.3, 45], [-534, 49]]) assert.notDeepEqual(landingPoint(x, z, campusWorld), { x, z });
});

// Drop a plumb line on the faces actually drawn, in both versions of the hall, where the scan was read.
for (const far of [false, true]) test(`Theta Xi keeps its measured roofs ${far ? "far" : "near"}`, () => {
  const { sink } = drawHall(thetaXi.plan, new Sink(far), testGround);
  const { list } = sink.position;
  const top = (x: number, z: number) => {
    let high = -Infinity;
    for (const { index } of sink.batches.values()) for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => index.list[i + k] * 3);
      const ux = list[b] - list[a], uz = list[b + 2] - list[a + 2], vx = list[c] - list[a], vz = list[c + 2] - list[a + 2], area = ux * vz - uz * vx;
      if (Math.abs(area) < 1e-7) continue;
      const px = x - list[a], pz = z - list[a + 2], s = (px * vz - pz * vx) / area, t = (ux * pz - uz * px) / area;
      if (s >= 0 && t >= 0 && s + t <= 1) high = Math.max(high, list[a + 1] + s * (list[b + 1] - list[a + 1]) + t * (list[c + 1] - list[a + 1]));
    }
    return high;
  };
  close(top(-541.1, 45.2), 21.28); // north wing
  close(top(-542.27, 50.3), 20.18); // link
  close(top(-539.6, 56), 23.45, 0.08); // main ridge
  close(top(-532, 57.29), 21.98, 0.08); // east wing
  for (const z of [55.26, 59.28]) close(top(-545.2, z), 21.88, 0.08); // bays
  close(top(-538.48, 61.92), 24.5); // rim of the chimney
  close(top(-528, 55.5), 17.17, 0.1); // flat wing
  assert(sink.triangles < (far ? 3500 : 45000));
});

test("the Theta Xi hedge keeps its street detail and fits the distant budget with the house", () => {
  installFinishes();
  const { group } = withBlankCanvas(() => thetaXi.build!(testGround, new Group()));
  const hedge = mergeStatic(group).getObjectByName("theta-xi-hedge");
  assert(hedge instanceof LOD);
  const camera = new PerspectiveCamera();
  const count = (x: number) => {
    camera.position.set(x, 15, 55);
    camera.updateMatrixWorld();
    hedge.update(camera);
    hedge.update(new OrthographicCamera());
    const visible = hedge.children.filter(child => child.visible);
    assert.equal(visible.length, 1);
    const mesh = visible[0];
    assert(mesh instanceof Mesh);
    return mesh.geometry.index.count / 3;
  };
  assert.equal(count(-557), 5432);
  const far = count(-690);
  const house = drawHall(thetaXi.plan, new Sink(true), testGround).sink.triangles;
  assert(far > 0 && far + house <= 3500, `${house} house and ${far} hedge triangles`);
  assert.equal(count(-552), 5432);
});
