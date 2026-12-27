import { test } from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { layLand, measured } from "../../ground/land.ts";
import { advance, landingPoint, RUN, WALK, type Feet, type Indoors } from "../../motion.ts";
import { buildProps, gradedGround, walkingSurface } from "../../sites.ts";
import { campusWorld, withBlankCanvas } from "../../testWorld.ts";
import { ringSet } from "../../rings.ts";
import { bakeKey, Builder } from "../build.ts";
import { createRoomCamera } from "../camera.ts";
import { Collider } from "../collider.ts";
import { wayOut } from "../guide.ts";
import { roomName } from "../list.ts";
import { hellemsEntry, hellemsRooms as hellems } from "./index.ts";
import { columns, DOOR, EAST, FLOOR, porches, SOUTH, VOID, WEST, X } from "./plan.ts";
import { collect, sofaAt } from "./room.ts";
import baked from "./tex/hellems.json" with { type: "json" };

// Walks Hellems as the game does: on the measured ground outside, past the hall's own walls, and in through the open door.

const builder = new Builder();
for (const _ of collect(builder));
const rooms = new Collider(builder.shapes);
const within = (x: number, z: number) => hellems.plan.some(([w, e, n, s]) => x > w && x < e && z > n && z < s);
// The same rule as in world.ts: a wall of the outside gives way where it runs around the middle of a room.
const owned = new Set(campusWorld.rings.filter((ring) => hellems.plan.some(([w, e, n, s]) => ringSet([ring])((w + e) / 2, (n + s) / 2))));
const indoors: Indoors = {
  within,
  owns: (ring) => owned.has(ring as never),
  floorAt: (x, y, z) => rooms.floorAt(x, y, z),
  push: (p, low, high, r) => rooms.push(p, low, high, r),
};
const world = { ...campusWorld, indoors };
const ground = layLand(gradedGround(measured)).elevationAt;
const surface = walkingSurface(ground, withBlankCanvas(() => buildProps(ground)));

type Step = Feet & { y: number; yaw: number };
/** Walk from corner to corner. Outside, the feet follow the drawn ground and steps. */
function follow(line: readonly (readonly number[])[], speed: number, hz: number) {
  const [x, z] = [line[0][0], line[0].at(-1)!];
  const p = { x, y: within(x, z) ? line[0][1] : surface(x, z), z };
  const v = { x: 0, z: 0 };
  const track: Step[] = [];
  for (const corner of line.slice(1)) {
    const [tx, tz] = [corner[0], corner.at(-1)!];
    for (let frames = 0; Math.hypot(tx - p.x, tz - p.z) > 0.3; frames++) {
      const far = Math.hypot(tx - p.x, tz - p.z);
      advance(p, v, { x: ((tx - p.x) / far) * speed, z: ((tz - p.z) / far) * speed }, 1 / hz, world);
      if (!within(p.x, p.z)) p.y = surface(p.x, p.z);
      track.push({ ...p, yaw: Math.atan2(p.x - tx, p.z - tz) });
      assert(frames < 60 * hz, `stuck at ${[p.x, p.y, p.z].map((n) => n.toFixed(2))} on the way to ${corner}`);
    }
  }
  for (let i = 1; i < track.length; i++) assert(Math.abs(track[i].y - track[i - 1].y) < 0.3, `drop at ${track[i].x}, ${track[i].z}`);
  return track;
}
/** Push in one direction for a while, and say where that ends. */
function shove(x: number, z: number, dx: number, dz: number, seconds = 4) {
  const p: Feet = { x, y: FLOOR, z }, v = { x: 0, z: 0 };
  for (let i = 0; i < seconds * 30; i++) advance(p, v, { x: dx * RUN, z: dz * RUN }, 1 / 30, world);
  return p;
}

test("one walk leads from the lawn up the steps, around the commons and out by the same door", () => {
  const [entry, loop] = hellems.paths!;
  const line = [[X, 98], ...entry, ...loop, ...[...entry].reverse(), [X, 98]];
  for (const [speed, hz] of [[WALK, 60], [RUN, 30], [RUN, 144]]) {
    const track = follow(line, speed, hz);
    assert(Math.abs(track[track.length - 1].z - 98) < 0.4);
    const door = track.filter(({ z }) => Math.abs(z - 110) < 0.4);
    assert(door.length > 1 && door.every(({ x, y }) => Math.abs(x - X) < 0.8 && Math.abs(y - DOOR) < 0.02), "level with the landing in the doorway");
    assert(track.some(({ y, z }) => z > 135 && Math.abs(y - FLOOR) < 0.001));
  }
});

test("every line of the guide can be walked both ways", () => {
  for (const path of hellems.paths!) for (const line of [path, [...path].reverse()]) follow(line, WALK, 30);
});

test("the front wall is solid beside the open door, inside and out", () => {
  for (const x of [X - 2.6, X + 2.6]) {
    const track = shove(x, 106, 0, 1);
    assert(track.z < 109.5, `came through the wall at ${track.x}, ${track.z}`);
  }
  for (const [x, z, dx, dz] of [[X - 2.4, 111.5, 0, -1], [X + 2.4, 111.5, 0, -1]] as const) {
    const p: Feet = { x, y: DOOR, z }, v = { x: 0, z: 0 };
    for (let i = 0; i < 60; i++) advance(p, v, { x: dx * RUN, z: dz * RUN }, 1 / 30, world);
    assert(p.z > 110.5, `left through the wall at ${p.x}, ${p.z}`);
  }
});

test("columns, sofa, counter, windows and the shut porch doors stop a runner", () => {
  for (const [x, z] of columns) assert(shove(x, z - 1.2, 0, 1, 0.25).z < z - 0.4, `column at ${x}, ${z}`);
  assert(Math.abs(shove(sofaAt.x, 121.5, 0, 1).z - (sofaAt.z - 0.88 - 0.3)) < 0.05);
  assert(shove(-158, 125, 1, 0).x < EAST - 0.75 - 0.25);
  for (const z of porches) {
    assert(shove(WEST + 1.2, z, -1, 0).x > WEST - 0.1, "west porch door");
    assert(shove(EAST - 1.2, z, 1, 0).x < EAST + 0.1, "east porch door");
  }
  assert(shove(-162.5, 135.3, 0, 1).z < SOUTH + 0.4);
});

test("the camera stays under a roof along the walk", () => {
  const eye = new Vector3();
  for (const path of hellems.paths!) for (const line of [path, [...path].reverse()]) {
    const camera = createRoomCamera();
    for (const { x, y, z, yaw } of follow(line, WALK, 20)) {
      camera.place(eye, rooms, { x, z }, y, 0, yaw, 0.06, 3.5, 52, 1 / 20);
      if (eye.z < 112) continue;
      assert(rooms.headroom(eye.x, eye.y, eye.z, 40) < 40, `no ceiling over the camera at ${eye.toArray()}`);
      assert(rooms.floorAt(eye.x, eye.y, eye.z, 0) !== undefined, `no floor under the camera at ${eye.toArray()}`);
    }
  }
});

test("nobody falls or gets out except by the main door, wherever they wander", () => {
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const starts = hellems.paths!.flat();
  for (let k = 0; k < 90; k++) {
    const [x, y, z] = starts[k % starts.length];
    const p = { x, y, z }, v = { x: 0, z: 0 };
    let yaw = random() * 7;
    for (let i = 0; i < 500; i++) {
      if (i % 25 === 0) yaw += (random() - 0.5) * 3;
      const was = { ...p };
      advance(p, v, { x: Math.sin(yaw) * RUN, z: Math.cos(yaw) * RUN }, 1 / 30, world);
      if (!within(p.x, p.z)) {
        assert(was.z < 109.6 && Math.abs(was.x - X) < 1.3, `left the building at ${was.x}, ${was.z}`);
        break;
      }
      assert(Math.abs(p.y - was.y) < 0.3, `fell from ${was.x}, ${was.z} to ${p.y}`);
      if (Math.hypot(p.x - was.x, p.z - was.z) < 0.02) yaw += 1.3;
    }
  }
});

test("the map lands inside, names the place, and the guide leads back to the door", () => {
  const p = landingPoint(hellemsEntry.x, hellemsEntry.z, world, hellems.entry);
  assert(Math.hypot(p.x - hellemsEntry.x, p.z - hellemsEntry.z) < 0.01);
  assert(Math.abs(rooms.floorAt(p.x, hellems.entry, p.z)! - FLOOR) < 0.001);
  assert.equal(roomName(-162, 130), "Hellems · Commons");
  for (const [x, y, z] of hellems.paths!.flat()) {
    const way = wayOut(hellems, { x, y, z }, () => 0)!;
    assert(way && way.at(-1)![2] < 109 && Math.abs(way.at(-1)![0] - X) < 0.1, `no way out from ${[x, y, z]}`);
  }
});

test("the opening rises clear to the roof, and the hanging pieces stay above heads", () => {
  const [w, e, n, s] = VOID;
  assert(rooms.headroom((w + e) / 2, FLOOR + 1.6, n + 1, 30) > 9);
  assert(rooms.headroom(-164, FLOOR + 1.6, s + 2, 30) < 3);
  const threads = builder.sections.find(({ name }) => name === "threads")!;
  const heights = threads.loose.position.filter((_, i) => i % 3 === 1);
  assert(heights.reduce((a, b) => Math.min(a, b)) > FLOOR + 2.5);
});

test("the baked light was made from these rooms", () => {
  const fresh = new Builder();
  for (const _ of collect(fresh));
  fresh.pack();
  assert.equal(baked.rooms, bakeKey(fresh), "Run scripts/interiors/bake.mjs hellems");
  assert(!baked.draft, "Bake again without `draft`");
});
