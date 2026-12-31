import assert from "node:assert/strict";
import { test } from "node:test";
import { collect as leedsRooms, leeds } from "../leeds/interior/index.ts";
import { advance, createJump, RUN, WALK, type Feet, type Indoors } from "../motion.ts";
import { Builder } from "./build.ts";
import { Collider } from "./collider.ts";
import { foodCourt } from "./foodCourt.ts";
import { hellemsRooms } from "./hellems/index.ts";
import { collect as hellems } from "./hellems/room.ts";
import type { Interior } from "./interior.ts";
import { collect as umc } from "./umc/room.ts";

// Sills, benches, bins and counters stand against thin walls. Whoever jumps onto one has to stay on this side of the wall.

/** What to jump at, the floor, a line of places in front of it, the way to run, and where the wall is. */
type Spot = [what: string, y: number, from: [number, number], to: [number, number], way: "n" | "e" | "w", wall: number];
const ways = { n: [0, -1], e: [1, 0], w: [-1, 0] } as const;
const rooms: [Interior, (b: Builder) => Iterable<unknown>, Spot[]][] = [
  [foodCourt, umc, [-60.3, -55.5, -50.7, -45.9].map((x): Spot => [`the window at ${x}`, 2.72, [x - 0.9, 178.3], [x + 0.9, 178.3], "n", 177.2])],
  [leeds, leedsRooms, [
    ["the window by the east doors", -9.95, [643.6, 265.7], [643.6, 266.7], "e", 644.5],
    ["the window by the west doors", -9.95, [616.1, 265.7], [616.1, 266.7], "w", 615.2],
    ["the window of the west lobby", -8.05, [612.4, 345.4], [613.8, 345.4], "n", 344.62],
    ["the bin with a closed room behind it", -12.35, [617.7, 308.5], [618.4, 308.5], "n", 307.3],
    ["the bench in the atrium", -8.05, [639.1, 352], [639.1, 353.4], "e", 640.17],
  ]],
  [hellemsRooms, hellems, [["the cafe counter", 6.2, [-156.95, 123], [-156.95, 126.9], "e", -155.85]]],
];

for (const [room, collect, spots] of rooms) test(`${room.name}: whoever jumps at a window or onto furniture stays in the room`, () => {
  const builder = new Builder();
  for (const _ of collect(builder));
  const solid = new Collider(builder.shapes);
  const indoors: Indoors = {
    within: (x, z) => room.plan.some(([w, e, n, s]) => x > w && x < e && z > n && z < s),
    owns: () => true, floorAt: (x, y, z) => solid.floorAt(x, y, z), push: (p, low, high, r) => solid.push(p, low, high, r),
  };
  for (const [what, y, from, to, way, wall] of spots) {
    const [dx, dz] = ways[way];
    let through = 0, all = 0;
    for (let i = 0; i <= 10; i++) for (const speed of [WALK, RUN]) for (const lean of [-0.84, -0.36, 0, 0.36, 0.84]) for (const hz of [60, 30, 15]) {
      const p: Feet = { x: from[0] + ((to[0] - from[0]) * i) / 10, z: from[1] + ((to[1] - from[1]) * i) / 10, y };
      const v = { x: 0, z: 0 }, go = { x: (dx - dz * lean) * speed, z: (dz + dx * lean) * speed }, jump = createJump();
      all++;
      jump.begin();
      for (let t = 0; t < 1; t += 1 / hz) {
        jump.update(1 / hz);
        p.lift = jump.height;
        advance(p, v, go, 1 / hz, { rings: [], nearTrunks: [], indoors });
        // Past the end of the window there can be an open door.
        if (dx ? p.z < from[1] - 0.2 || p.z > to[1] + 0.2 : p.x < from[0] - 0.2 || p.x > to[0] + 0.2) break;
        if (p.x * dx + p.z * dz > wall * (dx + dz)) { through++; break; }
      }
    }
    assert.equal(through, 0, `${what}: ${through} of ${all} jumps go through the wall`);
  }
});
