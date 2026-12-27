import { test } from "node:test";
import assert from "node:assert/strict";
import { courts, deck, fenced, halfway, inner, midway } from "../../halls/parts/recCourts.ts";
import { advance, RUN, type Indoors } from "../../motion.ts";
import { Collider } from "../collider.ts";
import { deckEntry, deckShapes, roofCourts } from "./roof.ts";

const collider = new Collider(deckShapes());
const indoors: Indoors = {
  within: (x, z) => roofCourts.plan.some(([w, e, n, s]) => x > w && x < e && z > n && z < s),
  owns: () => false,
  floorAt: (x, y, z) => collider.floorAt(x, y, z),
  push: (p, low, high, radius) => collider.push(p, low, high, radius),
};
const world = { rings: [], nearTrunks: [], indoors };

for (const hz of [30, 60, 120]) test(`Rec roof keeps runners on the deck and allows passage between courts at ${hz} Hz`, () => {
  function run(x: number, z: number, dx: number, dz: number, lift = 0) {
    const p = { x, z, y: deck, lift };
    const v = { x: 0, z: 0 };
    for (let i = 0; i < 2 * hz; i++) {
      advance(p, v, { x: dx * RUN, z: dz * RUN }, 1 / hz, world);
      assert(indoors.within(p.x, p.z));
      assert(Math.abs(indoors.floorAt(p.x, p.y, p.z)! - deck) < 0.001);
    }
    return p;
  }
  for (const x of courts) {
    for (const z of [midway - halfway, midway, midway + halfway])
      assert(Math.abs(run(x, z - 3, 0, 1).z - (z - 0.3)) < 0.01);
    assert(run(x, fenced.s - 2, 0, 1, 0.8).z < fenced.s);
    assert(run(x, fenced.n + 2, 0, -1, 0.8).z > fenced.n);
  }
  assert(run(deckEntry.x, deckEntry.z, 1, 0).x < fenced.e);
  assert(run(inner + 2, midway + 3, -1, 0).x > inner);
  assert(run(inner + 2, fenced.s - 1.95, -1, 0).x < courts[1]);
});

test("the roof map sends walkers around the nets and through the divider opening", () => {
  for (const [a, b] of roofCourts.paths!) {
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.1);
    for (let i = 0; i <= steps; i++) {
      const p = { x: a[0] + (b[0] - a[0]) * i / steps, z: a[2] + (b[2] - a[2]) * i / steps };
      assert(!collider.push(p, deck + 0.36, deck + 1.76, 0.3));
    }
  }
});
