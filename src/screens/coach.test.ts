import { test } from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { interiors } from "../interiors/list.ts";
import { placeName, placeOf } from "../map.ts";
import { SPAWN } from "../motion.ts";
import { centre } from "../stadium/plan.ts";
import type { Walker } from "../walk.ts";
import { createTips } from "./coach.ts";
import { hints } from "./hintArea.ts";

test("once game day has begun a new player still gets tips, away from the stadium", () => {
  const walker = { position: new Vector3(SPAWN.x, 0, SPAWN.z), yaw: 0, speed: 0 } as Walker;
  const tips = createTips(walker);
  tips.connect({ state: {} }, { day: { now: "game" } });
  const shown = () => {
    tips.update(0.1);
    return hints.uses("W A S D", "");
  };
  assert(shown());
  walker.position.set(centre.x, 0, 60);
  assert(!shown());
  walker.position.set(SPAWN.x, 0, SPAWN.z);
  assert(shown());
});

test("whoever takes a parked scooter first still hears that they can fly", () => {
  const walker = { position: new Vector3(SPAWN.x, 0, SPAWN.z), yaw: 0, speed: 0 } as Walker;
  const tips = createTips(walker), rides: { state: { mode?: string } } = { state: { mode: "scooter" } };
  tips.connect(rides);
  for (let i = 0; i < 20; i++) tips.update(0.1);
  rides.state.mode = undefined;
  const heard = () => {
    tips.update(0.1);
    return hints.uses("Hold Space", "");
  };
  assert(Array.from({ length: 300 }, heard).some(Boolean));
  rides.state.mode = "jetpack";
  heard();
  rides.state.mode = undefined;
  assert(!Array.from({ length: 600 }, heard).some(Boolean));
});

test("the compass names the room of a walker, and the building when a rider is over it", () => {
  for (const [x, z, room, building] of [[-20, -2, "Norlin Library · West reading room", "Norlin Library"], [106.7, -100, "Rec Center · Lobby", "Student Recreation Center"], [-688, -115, "Sigma Nu · Chapter Room", "Sigma Nu"]] as const) {
    const inside = interiors.find(({ plan }) => plan.some(([west, east, north, south]) => x > west && x < east && z > north && z < south))!;
    const position = new Vector3(x, 40, z);
    assert.equal(placeOf({ position, ride: null, inside }), room);
    assert.equal(placeOf({ position, ride: {}, inside }), building);
  }
  assert.equal(placeOf({ position: new Vector3(SPAWN.x, 40, SPAWN.z), ride: {}, inside: undefined }), placeName(SPAWN.x, SPAWN.z));
});
