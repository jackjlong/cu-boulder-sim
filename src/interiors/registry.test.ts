import { test } from "node:test";
import assert from "node:assert/strict";
import { halls } from "../halls.ts";
import { interiors } from "./list.ts";
import { wayOut } from "./guide.ts";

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
        assert.ok(route && route.length >= 2, "No exit from " + [x, y, z]);
        assert.ok(route.flat().every(Number.isFinite));
        const [a, , b] = route[route.length - 2];
        assert.ok(outside.some((door) => Math.hypot(door.x - a, door.z - b) < 2));
      }
    }
  });
}

test("no interior cuts a kit hall with `shell`", () => {
  for (const { name, shell } of interiors)
    for (const hall of halls) assert.ok(!shell.includes(hall.name), `${name}: open ${hall.name} with createOpener`);
});
