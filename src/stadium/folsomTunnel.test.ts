import assert from "node:assert/strict";
import { test } from "node:test";
import { gateTunnel } from "./folsomTunnel.ts";
import { GATE, PROUD, wallGates } from "./gates.ts";
import { Kit } from "./kit.ts";
import { centre } from "./plan.ts";
import { WALL } from "./rim.ts";

test("south gate vaults meet the street arches and keep the centre of each passage clear", () => {
  for (const gate of wallGates) {
    const kit = new Kit();
    gateTunnel(kit, gate.u);
    const [dx, dz] = gate.out;
    let outer = 0, crown = -Infinity;
    for (const { point } of kit.buckets.values()) {
      for (let i = 0; i < point.length; i += 3) {
        const x = point[i] - centre.x, y = point[i + 1], z = point[i + 2] - centre.z;
        const r = x * dx + z * dz;
        outer = Math.max(outer, r);
        crown = Math.max(crown, y);
        assert(r >= WALL - 0.7 && r <= WALL + PROUD - GATE.deep + 0.04, gate.name);
        if (Math.abs(x * dz - z * dx) < 0.8) assert(y > gate.floor + 2.1, gate.name);
      }
    }
    assert(outer >= WALL + PROUD - GATE.deep);
    assert(crown >= GATE.top);
  }
});
