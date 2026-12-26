import { test } from "node:test";
import assert from "node:assert/strict";
import { gradeLeeds, leedsTrees } from "../leedsGround.ts";
import { advance, WALK } from "../motion.ts";
import { campusWorld } from "../testWorld.ts";
import { laid, walkLeeds } from "./grounds.ts";

const ground = gradeLeeds(() => -9.5);
const surface = walkLeeds(ground);
const world = { ...campusWorld, nearTrunks: leedsTrees().map(({ x, z, trunk }) => ({ x, z, r: Math.max(0.18, trunk) })) };

const ways: Record<string, [number, number][]> = {
  "drive, south steps and porch to the doors": [[631.8, 398], [631.8, 383], [631.8, 373]],
  "level way to the south porch": [[603, 385.6], [609, 381.6], [617, 379.9], [627, 378.8]],
  "lawn walk, landing and arched porch": [[593, 372], [592.5, 354], [600, 349.5], [606.5, 347.45], [611.2, 347.45]],
  "side door of the arched porch": [[606, 343], [610.3, 343.3], [610.3, 346]],
  "terrace and its stairs": [[602.1, 274], [602.4, 281], [601.9, 283], [602.1, 288.6], [598.6, 288.6], [598.2, 298], [595.2, 303], [595.2, 320], [593, 351]],
  "west canopy": [[598, 298.6], [603, 298.6], [611.5, 297.6]],
  "west lawn to Rustandy's doors": [[556, 291], [570, 283.6], [584, 275], [588, 270], [613.5, 270.8]],
  "under the bridge": [[608, 257.5], [640, 258], [650, 261], [690, 261.4], [708, 261]],
  "Rustandy's east stair": [[664, 267.7], [654, 267.7], [647, 270.8]],
  "service yard": [[666.6, 390], [666.6, 356], [666, 346], [656, 345]],
};
test("walk every way into Leeds, through both porches and under the bridge", () => {
  for (const [name, line] of Object.entries(ways))
    for (const path of [line, line.slice().reverse()]) {
      const p = { x: path[0][0], z: path[0][1] };
      let y = surface(p.x, p.z);
      for (const [x, z] of path.slice(1)) {
        const v = { x: 0, z: 0 };
        for (let left = Infinity; ; ) {
          const d = Math.hypot(x - p.x, z - p.z);
          if (d < 0.25) break;
          assert(d < left, `${name}: stuck at ${p.x.toFixed(2)}, ${p.z.toFixed(2)} on the way to ${x}, ${z}`);
          left = d + 1e-6;
          advance(p, v, { x: ((x - p.x) * WALK) / d, z: ((z - p.z) * WALK) / d }, 0.05, world);
          const next = surface(p.x, p.z);
          assert(Math.abs(next - y) < 0.24, `${name}: a step of ${(next - y).toFixed(2)} m at ${p.x.toFixed(2)}, ${p.z.toFixed(2)}`);
          y = next;
        }
      }
    }
});

test("the drawn ground stays under the paving", () => {
  let [over, all] = [0, 0];
  for (const outline of laid.paving) {
    const [xs, zs] = [0, 1].map((n) => outline.map((p) => p[n]));
    for (let x = Math.min(...xs) + 0.1; x < Math.max(...xs); x += 0.2)
      for (let z = Math.min(...zs) + 0.1; z < Math.max(...zs); z += 0.2) {
        const stands = surface(x, z);
        if (stands === ground(x, z)) continue;
        all++;
        if (ground(x, z) > stands) over++;
      }
  }
  assert(all > 20000 && over < all / 2000, `${over} of ${all} points show grass through the paving`);
});
