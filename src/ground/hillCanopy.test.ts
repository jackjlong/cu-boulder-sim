import assert from "node:assert/strict";
import test from "node:test";
import canopy from "../../data/processed/boulder/districts/hillCanopy.json" with { type: "json" };
import hill from "../../data/processed/boulder/districts/hill.json" with { type: "json" };
import paving from "../../scripts/ground/hillPaving.json" with { type: "json" };
import boulder from "./boulder.json" with { type: "json" };
import surveyed from "./trees.json" with { type: "json" };
import { groundTrees } from "./trees.ts";

type Line = number[][];
const all = groundTrees();
const yard = all.slice(surveyed.length / 5);
const street = all.slice(0, surveyed.length / 5).filter(({ x }) => x < -500);

function inside(ring: Line, x: number, z: number) {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [[a, b], [c, d]] = [ring[i], ring[j]];
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) odd = !odd;
  }
  return odd;
}

/** Metres from the shape's edge, negative inside it. Holes count as outside. */
function gap(rings: Line[], x: number, z: number) {
  let near = Infinity;
  for (const ring of rings) for (let i = 0; i < ring.length; i++) {
    const [[a, b], [c, d]] = [ring[i], ring[(i + 1) % ring.length]];
    const [u, v] = [c - a, d - b];
    const t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1)));
    near = Math.min(near, Math.hypot(x - a - u * t, z - b - v * t));
  }
  return inside(rings[0], x, z) && !rings.slice(1).some((hole) => inside(hole, x, z)) ? -near : near;
}

const name = ({ x, z }: { x: number; z: number }) => `tree at ${x}, ${z}`;

test("the scan fills the yards of the Hill with believable trees", () => {
  assert.equal(yard.length, canopy.length / 5);
  assert(yard.length > 1800 && yard.length < 3200, `${yard.length} trees`);
  for (const tree of yard) {
    assert(!tree.mapped && tree.height >= 3 && tree.height < 30, name(tree));
    assert(tree.crown >= 0.15 * tree.height - 0.1 && tree.crown <= 0.6 * tree.height + 0.1, name(tree));
  }
  // Every quarter between 9th and 12th gets some, so the yards are not filled in one corner only.
  for (let x = -940; x < -580; x += 90) for (let z = -100; z < 900; z += 125)
    assert(yard.some((t) => t.x >= x && t.x < x + 90 && t.z >= z && t.z < z + 125), `bare block at ${x}, ${z}`);
});

test("yard trees stand clear of homes, streets, walks, drives and lots", () => {
  const homes = hill.map(({ ring }) => [ring] as Line[]);
  const paved = [...boulder.asphalt, ...paving.walks, ...paving.drives, ...paving.parking] as Line[][];
  for (const [kind, shapes, least] of [["wall", homes, 1.1], ["paving", paved, 0.5]] as const)
    for (const rings of shapes) {
      const [xs, zs] = [rings[0].map((p) => p[0]), rings[0].map((p) => p[1])];
      const [x0, x1, z0, z1] = [Math.min(...xs) - 2, Math.max(...xs) + 2, Math.min(...zs) - 2, Math.max(...zs) + 2];
      for (const tree of yard) if (tree.x > x0 && tree.x < x1 && tree.z > z0 && tree.z < z1)
        assert(gap(rings, tree.x, tree.z) >= least, `${name(tree)} in ${kind}`);
    }
});

test("yard trees leave the street trees and Sigma Nu alone", () => {
  for (const [i, tree] of yard.entries()) {
    assert(!(tree.x > -768 && tree.x < -673 && tree.z > -139 && tree.z < -94), name(tree));
    assert(!yard.some((o, j) => j > i && Math.hypot(o.x - tree.x, o.z - tree.z) < 1.3), `${name(tree)} is doubled`);
  }
  for (const old of street) for (const tree of yard)
    assert(Math.hypot(old.x - tree.x, old.z - tree.z) > 2.3, `${name(tree)} repeats a street tree`);
});
