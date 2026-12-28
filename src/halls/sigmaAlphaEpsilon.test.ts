import assert from "node:assert/strict";
import test from "node:test";
import { chapterHouses } from "../chapterHouses.ts";
import { turfMap } from "../ground/paint.ts";
import { drawHall } from "../kit/hall.ts";
import { Sink } from "../kit/index.ts";
import { advance, landingPoint, WALK } from "../motion.ts";
import { testGround } from "../rides/testRoads.ts";
import { claims } from "../sites.ts";
import { campusWorld } from "../testWorld.ts";
import { plan, spot, walls } from "./parts/sigmaAlphaEpsilonTrim.ts";
import { sigmaAlphaEpsilon } from "./sigmaAlphaEpsilon.ts";

const close = (got: number, expected: number, tolerance = 0.05) =>
  assert(Math.abs(got - expected) < tolerance, `got ${got}, expected ${expected} within ${tolerance} m`);
/** How far a place stands out from the middle of the house toward Broadway. */
const out = ({ x, z }: { x: number; z: number }) => (x - plan.origin[0]) * plan.nx + (z - plan.origin[2]) * plan.nz;

test("the Sigma Alpha Epsilon arrival leads from the sidewalk over the patio to the door", () => {
  const stop = chapterHouses.find(house => house.name === "Sigma Alpha Epsilon")!;
  assert.equal(claims().get(stop.id), sigmaAlphaEpsilon);
  const p = landingPoint(stop.x, stop.z, campusWorld), velocity = { x: 0, z: 0 };
  close(p.x, stop.x);
  close(p.z, stop.z);
  const target = { x: -Math.sin(stop.yaw) * WALK, z: -Math.cos(stop.yaw) * WALK }, turf = turfMap();
  let last = testGround(p.x, p.z), reached = NaN;
  for (let i = 0; i < 200; i++) {
    advance(p, velocity, target, 1 / 30, campusWorld);
    const y = testGround(p.x, p.z), w = out(p);
    if (w > 3.7 && w < 5.8) assert.equal(turf(p.x, p.z), 0, `grass on the walk ${w} m out`);
    assert(Math.abs(y - last) < 0.2, `disconnected walk ${w} m out`);
    last = y;
    // Where the player comes to the wall. The door is 1.75 m wide around 0.
    if (w < 0.4 && Number.isNaN(reached)) reached = (p.x - plan.origin[0]) * plan.right[0] + (p.z - plan.origin[2]) * plan.right[2];
  }
  close(last, 9.1);
  close(reached, 0, 0.6);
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
  close(top(-3.27, -10.65, 1.2), 21.15, 0.1);
  close(top(-9.73, -3.42, 0.8), 21.4, 0.1);
});
