import { test } from "node:test";
import assert from "node:assert/strict";
import { layLand, measured } from "../ground/land.ts";
import { advance, WALK } from "../motion.ts";
import { buildProps, gradedGround, walkingSurface } from "../sites.ts";
import { campusWorld, withBlankCanvas } from "../testWorld.ts";

type Path = [number, number][];
const ground = layLand(gradedGround(measured)).elevationAt;
const surface = walkingSurface(ground, withBlankCanvas(() => buildProps(ground)));
/** The work fence round Farrand, which keeps people out of its court for now. */
const fence = campusWorld.rings.filter((ring) => ring.length === 4 && ring.every(({ x, z }) => (x === 378 || x === 474) && (z === 254 || z === 343)));

/** Walk from point to point and give the height at the end. No step on the way may be higher than a stair. */
function stroll(name: string, path: Path, world = campusWorld) {
  const p = { x: path[0][0], z: path[0][1] };
  let y = surface(p.x, p.z);
  for (const [x, z] of path.slice(1)) {
    const velocity = { x: 0, z: 0 };
    for (let i = 0; i < 2400 && Math.hypot(x - p.x, z - p.z) > 0.06; i++) {
      const away = Math.hypot(x - p.x, z - p.z), pace = Math.min(WALK, away * 8) / away;
      advance(p, velocity, { x: (x - p.x) * pace, z: (z - p.z) * pace }, 1 / 60, world);
      const next = surface(p.x, p.z);
      assert(Math.abs(next - y) < 0.3, `${name}: a step of ${(next - y).toFixed(2)} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
      y = next;
    }
    assert(Math.hypot(x - p.x, z - p.z) < 0.1, `${name}: stopped at ${p.x.toFixed(2)}, ${p.z.toFixed(2)} on the way to ${x}, ${z}`);
  }
  return y;
}
const near = (y: number, goal: number) => assert(Math.abs(y - goal) < 0.12, `ends at ${y.toFixed(2)}, not ${goal}`);

test("people walk under the porches of the small halls up to their front doors", () => {
  near(stroll("Aden", [[485, 225.25], [473.4, 225.25]]), -5.7);
  near(stroll("Brackett", [[489.2, 192], [489.2, 178.4]]), -6.42);
  near(stroll("Cockerell", [[524, 225.7], [534.95, 225.7]]), -6.42);
  near(stroll("Crosman", [[500, 283.2], [513.3, 283.2]]), -5.25);
  near(stroll("Reed", [[500, 312.8], [513.2, 312.8]]), -5.25);
});

test("the colonnades of Libby and Cheyenne Arapaho are open behind their columns", () => {
  stroll("Libby, north", [[381.2, 172], [381.2, 190.6], [371, 190], [395, 190]]);
  stroll("Libby, south walk", [[374, 232], [374, 222.4]]);
  stroll("Libby, south canopy", [[383, 236], [383, 223.5]]);
  stroll("Cheyenne Arapaho, north", [[256.6, 358], [256.6, 375.6], [246, 375.6], [270.8, 375.6]]);
  stroll("Cheyenne Arapaho, south canopy", [[258.4, 422], [258.4, 409.5]]);
});

test("Sewall's porch and its passage lead into the court", () => {
  stroll("passage", [[-78, -202.5], [-34, -202.5], [-78, -202.5]]);
  stroll("porch", [[-72, -202.6], [-65.5, -202.6], [-65.6, -199.4]]);
});

test("behind the work fence, Farrand's court rises in two levels to its doors and the curved stairs", () => {
  assert.equal(fence.length, 1);
  const world = { ...campusWorld, rings: campusWorld.rings.filter((ring) => ring !== fence[0]) };
  near(stroll("front steps", [[390, 292.4], [410, 292.4]], world), -2.35);
  near(stroll("terrace", [[390, 303.75], [422, 303.7], [423.5, 308], [426.7, 309]], world), -1.35);
  near(stroll("tower doors", [[410, 295], [416.2, 288], [416.2, 285.2]], world), -1.25);
  near(stroll("curved stairs", [[422, 292], [423.8, 292.1], [425.4, 292.6], [426.3, 293.8], [426.2, 298]], world), 1.3);
});

test("the Center for Community opens to its plaza, court, pergola and south terraces", () => {
  near(stroll("north door", [[502.5, 432], [502.5, 446.5]]), -2.47);
  stroll("court porch", [[539, 478], [539, 463.2]]);
  stroll("pergola", [[558, 467], [563.5, 466], [567.5, 464.6], [570, 463]]);
  near(stroll("terraces", [[457, 499.7], [463.9, 499.7], [463.9, 507], [489, 507], [493, 505.5], [514, 505.5], [518, 507], [546, 507], [546.6, 501]]), -2.05);
  // Nobody falls off them, and nobody walks in below them.
  for (const [x, z, dx, dz] of [[500, 505.5, 0, 1], [530, 512, 0, 1], [546, 507, 1, 0], [480, 507, 0, 1], [500, 520, 0, -1], [530, 525, 0, -1], [558, 507, -1, 0]]) {
    const p = { x, z }, above = surface(x, z) > -3;
    advance(p, { x: 0, z: 0 }, { x: dx * WALK, z: dz * WALK }, 14 / WALK, campusWorld);
    assert.equal(surface(p.x, p.z) > -3, above, `from ${x}, ${z} to ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
  }
});
