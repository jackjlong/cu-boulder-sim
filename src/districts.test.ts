import { test } from "node:test";
import assert from "node:assert/strict";
import { Texture, type Mesh, type PlaneGeometry } from "three";
import { banks, districtWalls, rails, ringOf, sites, surfaces } from "./districts.ts";
import { advance, landingPoint, RUN } from "./motion.ts";
import { gradeLeeds, leedsPatch } from "./leedsGround.ts";
import { campusSurface, continuousHeight, leedsSurface } from "./terrain.ts";
import { destination } from "./wayfinding/destination.ts";

test("turf, outer grade and the Leeds ground are drawn on the triangles the walker stands on", () => {
  const height = gradeLeeds(continuousHeight((x, z) => 0.002 * x + 0.004 * z, 12));
  const { x0, z0, x1, z1 } = leedsPatch;
  const check = ({ geometry }: Mesh<PlaneGeometry>, edge: number, stride: number, covered: (x: number, z: number) => boolean) => {
    const points = geometry.getAttribute("position");
    const { widthSegments: w, heightSegments: h } = geometry.parameters;
    assert(Number.isInteger(w) && Number.isInteger(h));
    assert(points.array.every(Number.isFinite));
    for (let j = edge; j < h - edge; j += stride)
      for (let i = edge; i < w - edge; i += stride) {
        const a = j * (w + 1) + i;
        for (const indices of [
          [a, a + 1, a + w + 1],
          [a + 1, a + w + 1, a + w + 2],
        ]) {
          const mean = (axis: number) =>
            indices.reduce((v, index) => v + points.getComponent(index, axis), 0) / 3;
          const off = mean(1) - height(mean(0), mean(2));
          // Where the finer ground lies on top, this one must stay out of sight below it.
          if (indices.some((k) => covered(points.getX(k), points.getZ(k)))) assert(off < -0.05, "old ground shows through");
          else assert(Math.abs(off) < 1e-4);
        }
      }
  };
  check(campusSurface(height, new Texture(), new Texture()), 9, 7, (x, z) => x > x0 && z > z0 && x < x1 && z < z1);
  const leeds = leedsSurface(height, new Texture());
  check(leeds, 0, 1, () => false);
  // Its border lies on the older ground, so there is no gap between them.
  const edge = leeds.geometry.getAttribute("position");
  const base = continuousHeight((x, z) => 0.002 * x + 0.004 * z, 12);
  for (let i = 0; i < edge.count; i++) {
    const [x, y, z] = [edge.getX(i), edge.getY(i), edge.getZ(i)];
    if (x === x0 || z === z0 || x === x1 || z === z1) assert(Math.abs(y - base(x, z)) < 1e-4);
  }
});

const world = { rings: [...districtWalls, ...banks, ...rails.map(ringOf)], nearTrunks: [] };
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
