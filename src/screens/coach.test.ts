import { test } from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { interiors } from "../interiors/list.ts";
import { placeName, placeOf } from "../map.ts";
import { SPAWN } from "../motion.ts";

test("the compass names the room of a walker, and the building when a rider is over it", () => {
  for (const [x, z, room, building] of [[-20, -2, "Norlin Library · West reading room", "Norlin Library"], [106.7, -100, "Rec Center · Lobby", "Student Recreation Center"], [-688, -115, "Sigma Nu · Chapter Room", "Sigma Nu"]] as const) {
    const inside = interiors.find(({ plan }) => plan.some(([west, east, north, south]) => x > west && x < east && z > north && z < south))!;
    const position = new Vector3(x, 40, z);
    assert.equal(placeOf({ position, ride: null, inside }), room);
    assert.equal(placeOf({ position, ride: {}, inside }), building);
  }
  assert.equal(placeOf({ position: new Vector3(SPAWN.x, 40, SPAWN.z), ride: {}, inside: undefined }), placeName(SPAWN.x, SPAWN.z));
});
