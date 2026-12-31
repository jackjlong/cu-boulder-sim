import { test } from "node:test";
import assert from "node:assert/strict";
import { createGuide } from "./guide.ts";
import { destination } from "./destination.ts";
import { advance, RUN, SPAWN } from "../motion.ts";
import { campusWorld } from "../testWorld.ts";
import { coreBuildings } from "../worlds/boulder/main-campus/core/footprints.ts";
import type { Walker } from "../walk.ts";
import type { CampusWorld } from "../campus.ts";

test("the arrow and distance of Walk here lead a player from the quad to the UMC", () => {
  // Read the displayed arrow, so a wrong turn or premature stop fails even if the underlying path is sound.
  const nodes: Record<string, { style: { transform?: string }; dataset: { state?: string }; textContent?: string; onclick?(): void }> = {};
  const scope = globalThis as { document?: unknown; window?: unknown };
  scope.document = {
    getElementById(id: string) {
      return (nodes[id] ??= { style: {}, dataset: {} });
    },
  };
  scope.window = { clearTimeout() {}, setTimeout() {} };
  try {
    const umc = coreBuildings.find(({ name }) => name === "University Memorial Center")!;
    const door = destination(umc, SPAWN)!;
    const position = { ...SPAWN, y: 0 }, velocity = { x: 0, z: 0 }, yaw = 0.7;
    const guide = createGuide({ position, yaw } as Walker, () => {}, campusWorld as unknown as CampusWorld);
    const metres = () => parseInt(nodes.destinationMeters.textContent!);
    // A field has no entrance, and "to edge" says nothing to a visitor.
    guide.select({ name: "Farrand Field", ring: [[300, 300], [310, 300], [310, 310]] }, "");
    assert.match(nodes.mapLabel.textContent!, /^Farrand Field · \d+ m away$/);
    guide.select(umc, "");
    nodes.pinDestination.onclick!();
    assert.ok(metres() >= Math.hypot(door.x - SPAWN.x, door.z - SPAWN.z));
    let left = metres();
    for (let i = 0; nodes.destinationGuide.dataset.state === "walking"; i++) {
      assert.ok(i < 1200, "stalled at " + JSON.stringify(position));
      left = metres();
      const a = parseFloat(nodes.destinationArrow.style.transform!.slice("rotate(".length)) - yaw;
      advance(position, velocity, { x: Math.sin(a) * RUN, z: -Math.cos(a) * RUN }, 1 / 30, campusWorld);
      guide.update();
    }
    assert.equal(nodes.destinationName.textContent, "Arrived · University Memorial Center");
    assert.ok(left <= 5 && Math.hypot(door.x - position.x, door.z - position.z) <= 4);
  } finally {
    delete scope.document;
    delete scope.window;
  }
});
