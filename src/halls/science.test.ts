import { test } from "node:test";
import assert from "node:assert/strict";
import { layLand, measured } from "../ground/land.ts";
import { advance, WALK } from "../motion.ts";
import { buildProps, gradedGround, walkingSurface } from "../sites.ts";
import { campusWorld, withBlankCanvas } from "../testWorld.ts";
import { inside } from "../kit/plan.ts";
import { poolYard } from "./recCenter.ts";

type Path = readonly (readonly [x: number, z: number])[];
const ground = layLand(gradedGround(measured)).elevationAt;
const surface = walkingSurface(ground, withBlankCanvas(() => buildProps(ground)));

/** Walk from point to point and give the height at the end. No step on the way may be higher than `stair`. */
function stroll(name: string, path: Path, stair = 0.3) {
  const p = { x: path[0][0], z: path[0][1] };
  let y = surface(p.x, p.z);
  for (const [x, z] of path.slice(1)) {
    const velocity = { x: 0, z: 0 };
    for (let i = 0; i < 3000 && Math.hypot(x - p.x, z - p.z) > 0.06; i++) {
      const away = Math.hypot(x - p.x, z - p.z), pace = Math.min(WALK, away * 8) / away;
      advance(p, velocity, { x: (x - p.x) * pace, z: (z - p.z) * pace }, 1 / 60, campusWorld);
      const next = surface(p.x, p.z);
      assert(Math.abs(next - y) < stair, `${name}: a step of ${(next - y).toFixed(2)} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
      y = next;
    }
    assert(Math.hypot(x - p.x, z - p.z) < 0.1, `${name}: stopped at ${p.x.toFixed(2)}, ${p.z.toFixed(2)} on the way to ${x}, ${z}`);
  }
  return y;
}
const near = (y: number, goal: number) => assert(Math.abs(y - goal) < 0.12, `ends at ${y.toFixed(2)}, not ${goal}`);
/** Walk straight ahead for a while and say where the walls stop. */
function push([x, z]: readonly [number, number], dx: number, dz: number) {
  const p = { x, z };
  advance(p, { x: 0, z: 0 }, { x: dx * WALK, z: dz * WALK }, 12 / WALK, campusWorld);
  return p;
}

test("people walk between the legs of both office towers, round their lobbies", () => {
  stroll("Gamow Tower", [[245, 58.2], [257.5, 58.2], [264.4, 58.2], [264.4, 72], [270, 72]]);
  stroll("Gamow Tower, west", [[245, 65], [251, 65], [251, 75], [251, 58]]);
  stroll("JILA Tower", [[206, 125], [206, 131.7], [213.2, 131.7], [213.2, 146], [206, 146], [206, 152]]);
  // The lobby itself stays shut, and so do the legs.
  assert(push([257.7, 50], 0, 1).z < 60.4);
  assert(push([251.8, 50], 0, 1).z < 58.5);
  assert(push([220, 139], -1, 0).x > 210.3);
});

test("the porch round the D-Wing and the walk under Duane are open to their doors", () => {
  near(stroll("D-Wing", [[214.2, 101], [214.2, 96], [238, 96]], 0.35), -4.2);
  near(stroll("D-Wing, west", [[197.3, 94], [197.3, 88.6], [207, 88.6]]), -3.9);
  near(stroll("Duane", [[246.5, 94], [246.5, 89], [270, 89]]), -6);
  for (const x of [290, 300.9, 310, 321]) assert(push([x, 106], 0, -1).z < 101.2, `recess at ${x}`);
  assert(push([297, 106], 0, -1).z > 102.4);
});

test("Porter's covered walk is open between its piers and closed at the back", () => {
  near(stroll("Porter", [[176.3, -41], [176.3, -35.4], [207.3, -35.4], [207.3, -41]], 0.45), -6.85);
  assert(push([180.15, -41], 0, 1).z < -37);
  assert(push([191.8, -41], 0, 1).z < -34);
});

test("the passage under CIRES leads from one side to the other", () => {
  stroll("wide gap", [[-40, 96], [-56, 96], [-64, 96]]);
  stroll("round trip", [[-40, 92.2], [-55.2, 92.2], [-55.2, 103.2], [-62, 103.2]]);
  // The stair stands in the way farther south.
  assert(push([-40, 103.2], -1, 0).x > -48);
});

test("the porches and covered walks of Mathematics are open, 60 cm above the lawn", () => {
  stroll("east porch", [[588, 103], [574.5, 103]]);
  stroll("west porch", [[508, 103], [517.3, 103]]);
  near(stroll("up the steps", [[553, 118], [553, 109.5], [551.5, 106.5]]), -8.87);
  near(stroll("library walk", [[553, 118], [553, 110.5], [550.2, 111], [550.2, 121.4], [547.8, 121.4], [547.8, 130.8]]), -8.87);
  // Nobody steps off it past the end of the yard.
  assert(push([547.8, 136.7], 1, 0).x < 549.4);
  assert(push([556, 136.7], -1, 0).x > 549.4);
});

test("the Recreation Center opens its arcade and terrace, and keeps people out of the pool court", () => {
  near(stroll("arcade", [[89, -93], [89, -99.6], [101.2, -99.6], [101.2, -93]]), -4.4);
  near(stroll("terrace", [[85.2, -95], [85.2, -109.6]], 0.35), -4.32);
  assert(push([85.2, -107], 0, -1).z > -110.7);
  assert(push([85.2, -104], -1, 0).x > 83.3);
  // From the plaza, the bank and the lawn in the west.
  for (const [from, dx, dz] of [[[77, -104], 0, -1], [[66, -108], 0, -1], [[55, -130], 1, 0], [[55, -145], 1, 0]] as const) {
    const p = push(from, dx, dz);
    assert(!inside(poolYard as [number, number][], p.x, p.z), `into the pool court at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
  }
});
