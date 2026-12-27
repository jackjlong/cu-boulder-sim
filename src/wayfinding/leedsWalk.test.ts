import { test } from "node:test";
import assert from "node:assert/strict";
import { createGuide } from "./guide.ts";
import { collect, leeds } from "../leeds/interior/index.ts";
import { Builder } from "../interiors/build.ts";
import { Collider } from "../interiors/collider.ts";
import { advance, RUN, WALK, type Indoors } from "../motion.ts";
import { campusWorld } from "../testWorld.ts";
import type { Walker } from "../walk.ts";
import type { CampusWorld } from "../campus.ts";

test("following the aerial Leeds guide reaches the west exit on foot and at a sprint", () => {
  const builder = new Builder();
  for (const _ of collect(builder));
  const rooms = new Collider(builder.shapes);
  const indoors: Indoors = {
    within: (x, z) => leeds.plan.some(([w, e, n, s]) => x > w && x < e && z > n && z < s),
    owns: () => true,
    floorAt: rooms.floorAt.bind(rooms),
    push: rooms.push.bind(rooms),
  };
  const world = { ...campusWorld, indoors };
  // Read the displayed arrow, so a wrong turn or premature stop fails even if the underlying path is sound.
  const nodes: Record<string, { style: { transform?: string }; dataset: { state?: string } }> = {};
  const scope = globalThis as { document?: unknown; window?: unknown };
  scope.document = {
    getElementById(id: string) {
      return (nodes[id] ??= { style: {}, dataset: {} });
    },
  };
  scope.window = { clearTimeout() {}, setTimeout() {} };
  try {
    for (const speed of [WALK, RUN]) {
      const position = { x: 632, y: leeds.entry, z: 378 },
        velocity = { x: 0, z: 0 };
      const guide = createGuide({ position, yaw: 0 } as Walker, () => {}, world as unknown as CampusWorld);
      guide.startLeeds();
      const visited = new Set<string>();
      for (let i = 0; i < 4000 && nodes.destinationGuide.dataset.state !== "arrived"; i++) {
        visited.add(guide.place);
        const a = parseFloat(nodes.destinationArrow.style.transform!.slice("rotate(".length));
        advance(position, velocity, { x: Math.sin(a) * speed, z: -Math.cos(a) * speed }, 1 / 30, world);
        guide.update();
      }
      assert.equal(visited.size, 5);
      assert.equal(nodes.destinationGuide.dataset.state, "arrived");
      assert.ok(position.x < 613.8 && !indoors.within(position.x, position.z));
    }
  } finally {
    delete scope.document;
    delete scope.window;
  }
});
