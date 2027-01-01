import { test } from "node:test";
import assert from "node:assert/strict";
import { banks, districtWalls, rails, ringOf, sites, surfaces } from "./districts.ts";
import { bridgeSite } from "./ground/bridges.ts";
import { advance, landingPoint, RUN } from "./motion.ts";
import { destination } from "./wayfinding/destination.ts";

const world = { rings: [...districtWalls, ...banks, ...rails.map(ringOf), ...bridgeSite.low!], nearTrunks: [] };
test("cross the three creek bridges in both directions without hitting water or rails", () => {
  for (const id of [896855306, 665208361, 663976513]) {
    const line = surfaces.streets.find((s) => s.id === id)!.line;
    for (const path of [line, line.slice().reverse()]) {
      const p = { x: path[0][0], z: path[0][1] };
      for (const [x, z] of path.slice(1)) {
        const d = Math.hypot(x - p.x, z - p.z);
        const v = { x: ((x - p.x) * RUN) / d, z: ((z - p.z) * RUN) / d };
        advance(p, { ...v }, v, d / RUN, world);
        assert(Math.hypot(x - p.x, z - p.z) < 0.02, JSON.stringify({ id, x, z, p }));
      }
    }
  }
});
test("Farrand and CHAP targets stop outside construction fences", () => {
  for (const name of ["Farrand Hall", "Chemistry and Applied Mathematics"]) {
    const target = destination({ name, ring: [] }, { x: 0, z: 0 })!;
    const p = landingPoint(target.x, target.z, world);
    assert.equal(p.x, target.x);
    advance(p, { x: RUN, z: 0 }, { x: RUN, z: 0 }, 4, world);
    assert(p.x > target.x && p.x < target.x + 2);
  }
});
test("retained district entrances align with building edges", () => {
  for (const b of sites) {
    assert(b.ring.length >= 3 && b.levels >= 1);
    for (const e of b.entrances) assert(b.ring.some(([x, z]) => Math.hypot(x - e.x, z - e.z) < 0.1));
  }
});

test("Baker's central stair stays open from the field across Baker Drive", () => {
  const p = { x: 258.5, z: 250 };
  const v = { x: 0, z: -RUN };
  advance(p, { ...v }, v, 27 / RUN, world);
  assert(Math.abs(p.z - 223) < 0.01);
});

test("the Engineering connector leaves its east-west footpath open below", () => {
  const p = { x: 797, z: 156 };
  const v = { x: -RUN, z: 0 };
  advance(p, { ...v }, v, 73 / RUN, world);
  assert.ok(Math.abs(p.x - 724) < 0.02);
});
