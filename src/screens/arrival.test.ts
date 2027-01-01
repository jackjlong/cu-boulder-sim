import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { doorstep, lampPosts, lines } from "../ground/lamps.ts";
import { sites } from "../map.ts";
import { cameraReach, CHASE, landingPoint, SPAWN } from "../motion.ts";
import { plantCampus, rooted } from "../planting.ts";
import { ringSet } from "../rings.ts";
import { bus } from "../rides/busDriver.ts";
import { busLoop, clearOfBuses } from "../rides/route.ts";
import { testGround } from "../rides/testRoads.ts";
import { buildProps, campusSites, collisionRings, openDoors, walkingSurface } from "../sites.ts";
import { campusWorld, withBlankCanvas } from "../testWorld.ts";
import { destination } from "../wayfinding/destination.ts";
import { walkingGrid } from "../wayfinding/routes.ts";
import type { View } from "./arrival.ts";
import { choiceFor, choices, viewOf, type Choice } from "./choices.ts";

// The test world with the trees and lamp posts that createCampus adds to it, by the same rules.
const survey = JSON.parse(readFileSync(new URL("../../data/processed/boulder/main-campus/grounds/roads.geojson", import.meta.url), "utf8"));
const outdoors = withBlankCanvas(() => buildProps(testGround)), surface = walkingSurface(testGround, outdoors), doors = openDoors(surface);
const built = (x: number, z: number) => surface(x, z) - testGround(x, z);
const trees = plantCampus(campusSites, collisionRings(outdoors).planting).trees.filter(clearOfBuses).filter(rooted(built, doors));
const posts = lampPosts(lines(survey), campusWorld.rings, [...trees, ...doors.flatMap(doorstep), { ...SPAWN, clear: 6.5 }], (x, z) => built(x, z) > 0.06);
const trunks = [...trees.map(({ x, z, trunk }) => ({ x, z, r: Math.max(0.18, trunk) })), ...posts.map(({ x, z }) => ({ x, z, r: 0.13 }))];
const world = { ...campusWorld, trees, trunks };

/** Metres from a point to the first edge of any ring along (dx, dz), at most `most`. */
function edge(rings: number[][][], [x, z]: number[], dx: number, dz: number, most: number) {
  for (const ring of rings)
    for (const [i, [bx, bz]] of ring.entries()) {
      const [ax, az] = ring.at(i - 1)!;
      const cross = dx * (bz - az) - dz * (bx - ax);
      const far = ((ax - x) * (bz - az) - (az - z) * (bx - ax)) / cross;
      const along = ((ax - x) * dz - (az - z) * dx) / cross;
      if (far > 0 && far < most && along >= 0 && along <= 1) most = far;
    }
  return most;
}
/** Whether an upright egg lies on the line from a to b. All are x, y and z in metres. */
function hides([x, y, z]: number[], wide: number, high: number, a: number[], b: number[]) {
  const p = [(a[0] - x) / wide, (a[1] - y) / high, (a[2] - z) / wide],
    d = [(b[0] - a[0]) / wide, (b[1] - a[1]) / high, (b[2] - a[2]) / wide];
  const t = Math.min(1, Math.max(0, -(p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)));
  return Math.hypot(p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t) < 1;
}
const walls = campusWorld.cameraRings.map((ring) => ({ has: ringSet([ring]), ring: ring.map(({ x, z }) => [x, z]) }));

/** How much of the middle of the picture shows a place, from 0 to 1. */
function shown({ x, z, yaw }: View, { name, ring: [[ax, az]] }: { name: string; ring: number[][] }) {
  const lens = [x + Math.sin(yaw) * CHASE, 2.2, z + Math.cos(yaw) * CHASE];
  const near = ([px, pz]: number[]) => Math.abs(px - lens[0]) < 120 && Math.abs(pz - lens[2]) < 120;
  const leaves = trees.filter((t) => near([t.x, t.z]));
  const own = sites.filter((s) => s.name === name).flatMap((s) => [s.ring, ...(s.extra ?? [])]);
  // A building site is seen over the fence around it.
  const other = walls.filter((w) => w.ring.some(near) && !w.has(ax, az)).map((w) => w.ring);
  let seen = 0;
  for (let i = -4; i <= 4; i++) {
    const dx = -Math.sin(yaw + i * 0.05),
      dz = -Math.cos(yaw + i * 0.05);
    const far = edge(own, [lens[0], lens[2]], dx, dz, 100);
    // Porches and steps stand up to three metres in front of the outline.
    if (far === 100 || edge(other, [lens[0], lens[2]], dx, dz, far) < far - 3) continue;
    for (const top of [2, 5, 8]) {
      const wall = [lens[0] + dx * far, top, lens[2] + dz * far];
      const hidden = leaves.some(
        (t) => hides([t.x, t.height * 0.64, t.z], t.crown, t.height * 0.38, lens, wall) || hides([t.x, 0, t.z], 0.3, t.height, lens, wall),
      );
      if (!hidden) seen += 1 / 27;
    }
  }
  return seen;
}

test("a jump to any place lands in the open, with room for the camera, the place in view and a way to its door", () => {
  const grid = walkingGrid(world);
  const known = new Set(choices.map(({ landmark }) => landmark));
  const all: Choice[] = [...choices, ...sites.filter((site) => !known.has(site)).map(choiceFor)];
  assert(all.length > 300);
  for (const choice of all) {
    const view = viewOf(choice, world);
    assert(view, choice.title + " cannot be reached");
    const { x, z, yaw } = view;
    const around = { ...world, nearTrunks: trunks.filter((p) => Math.hypot(p.x - x, p.z - z) < 16) };
    assert.deepEqual(landingPoint(x, z, around), { x, z }, choice.title + " lands inside something");
    assert.equal(cameraReach(view, yaw, around, CHASE), CHASE, choice.title + " has a wall behind the player");
    assert(grid.route(view, destination(choice.place, SPAWN)!), choice.title + " has no way out");
    // This pavilion fills the gap between two other houses, and the towers rise behind other wings.
    if (choice.landmark && !["Pamela Krasney Pavillion", "North Tower", "South Tower"].includes(choice.title)) {
      const share = shown(view, choice.landmark);
      assert(share > 0.3, `${choice.title}: ${(share * 100).toFixed(0)}% of the view shows it`);
    }
  }
});

test("a bus stop on the map is on the pavement, beside the lane", () => {
  const route = busLoop();
  for (const choice of choices.filter(({ group }) => group === "bus")) {
    const { x, z } = viewOf(choice, world)!;
    const lane = route.at(route.nearest(x, z).distance);
    const away = Math.hypot(lane.x - x, lane.z - z);
    // The bus brakes for anyone within 0.7 m of its side.
    assert(away > bus.width / 2 + 0.9 && away < 8, `${choice.title}: ${away.toFixed(1)} m from the middle of the lane`);
    assert.deepEqual(choice.place.entrances, [{ x, z }]);
  }
});
