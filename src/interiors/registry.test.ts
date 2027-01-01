import { test } from "node:test";
import assert from "node:assert/strict";
import { halls } from "../halls.ts";
import { campusWorld } from "../testWorld.ts";
import { passes } from "./interior.ts";
import { interiors } from "./list.ts";
import { wayOut } from "./guide.ts";

type Ring = { x: number; z: number }[];
const touches = (ring: Ring, x: number, z: number, radius: number) =>
  ring.some((a, i) => {
    const b = ring[(i + 1) % ring.length], dx = b.x - a.x, dz = b.z - a.z;
    const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(x - a.x - dx * t, z - a.z - dz * t) < radius;
  });

// A nearby interior can take over collision and camera handling if its plan
// overlaps another building's doorway. Exercise the registered set together.
for (const room of interiors) {
  const outside = room.doors.filter((door) => door.name);
  if (!outside.length) continue;
  test(room.name + " owns its public thresholds and has an exit from every guide segment", () => {
    for (const door of outside) {
      const owners = interiors.filter(({ plan }) => plan.some(([w, e, n, s]) => door.x > w && door.x < e && door.z > n && door.z < s));
      assert.deepEqual(owners.map(({ name }) => name), [room.name], door.name);
    }
    assert.ok(room.paths?.length, "Missing indoor directions");
    for (const line of room.paths) {
      assert.ok(line.length >= 2);
      for (const [x, y, z] of line) {
        const route = wayOut(room, { x, y, z }, () => 0);
        assert.ok(route?.length, "No exit from " + [x, y, z]);
        assert.ok(route.flat().every(Number.isFinite));
        // The last step leads out by a door. In the doorway and on a porch it is the only step.
        const [a, , b] = route.at(-2) ?? [x, y, z];
        assert.ok(outside.some((door) => Math.hypot(door.x - a, door.z - b) < (route.length > 1 ? 2 : 6)), "Out by no door from " + [x, y, z]);
      }
    }
  });
  test("no outer wall shuts a way through " + room.name, () => {
    const solid = campusWorld.rings.filter((ring) => !interiors.some((interior) => passes(interior, ring)));
    for (const line of room.paths ?? [])
      for (let i = 1; i < line.length; i++) {
        const [ax, , az] = line[i - 1], [bx, , bz] = line[i], steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.2);
        for (let k = 0; k <= steps; k++) {
          const x = ax + ((bx - ax) * k) / steps, z = az + ((bz - az) * k) / steps;
          assert.ok(!solid.some((ring) => touches(ring, x, z, 0.3)), "Shut at " + [x.toFixed(1), z.toFixed(1)]);
        }
      }
  });
}

test("no interior cuts a kit hall with `shell`", () => {
  for (const { name, shell } of interiors)
    for (const hall of halls) assert.ok(!shell.includes(hall.name), `${name}: open ${hall.name} with createOpener`);
});
