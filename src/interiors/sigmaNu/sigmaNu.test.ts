import assert from "node:assert/strict";
import { test } from "node:test";
import { Group, Vector3 } from "three";
import { sigmaNu } from "../../halls/sigmaNu.ts";
import { drawHall } from "../../kit/hall.ts";
import { Sink } from "../../kit/index.ts";
import { advance, landingPoint, RUN, WALK, type Feet, type Indoors } from "../../motion.ts";
import type { Extra } from "../../people/extras.ts";
import { wearing } from "../../people/pieces.ts";
import { BONES, bone, place } from "../../people/skeleton.ts";
import { testGround } from "../../rides/testRoads.ts";
import { ringSet } from "../../rings.ts";
import { campusWorld } from "../../testWorld.ts";
import { bakeKey, Builder } from "../build.ts";
import { createRoomCamera } from "../camera.ts";
import { Collider } from "../collider.ts";
import { roomName } from "../list.ts";
import { chapterRoom, chapterRoomEntry } from "./index.ts";
import { audience, CEILING, DESK, DOOR, FLOOR, ROOM, STAGE } from "./plan.ts";
import { collect } from "./room.ts";
import { createShow, dance, LOOP } from "./show.ts";
import baked from "./tex/sigma-nu.json" with { type: "json" };

const builder = new Builder();
for (const _ of collect(builder));
const rooms = new Collider(builder.shapes);
const within = (x: number, z: number) => chapterRoom.plan.some(([w, e, n, s]) => x > w && x < e && z > n && z < s);
// The same rule as in world.ts: the outside gives way where it runs around the middle of a room.
const owned = new Set(campusWorld.rings.filter((ring) => chapterRoom.plan.some(([w, e, n, s]) => ringSet([ring])((w + e) / 2, (n + s) / 2))));
const indoors: Indoors = {
  within,
  owns: (ring) => owned.has(ring as never),
  floorAt: (x, y, z) => rooms.floorAt(x, y, z),
  push: (p, low, high, r) => rooms.push(p, low, high, r),
};
const world = { ...campusWorld, indoors };

function follow(line: readonly (readonly number[])[], speed: number, hz: number) {
  const [x, z] = [line[0][0], line[0].at(-1)!];
  const p = { x, y: within(x, z) ? line[0][1] : testGround(x, z), z }, v = { x: 0, z: 0 };
  const track = [{ ...p, yaw: 0 }];
  for (const corner of line.slice(1)) {
    const [tx, tz] = [corner[0], corner.at(-1)!];
    for (let frames = 0; Math.hypot(tx - p.x, tz - p.z) > 0.25; frames++) {
      const far = Math.hypot(tx - p.x, tz - p.z);
      advance(p, v, { x: ((tx - p.x) / far) * speed, z: ((tz - p.z) / far) * speed }, 1 / hz, world);
      if (!within(p.x, p.z)) p.y = testGround(p.x, p.z);
      track.push({ ...p, yaw: Math.atan2(p.x - tx, p.z - tz) });
      assert(frames < 30 * hz, `stuck at ${[p.x, p.y, p.z].map((n) => n.toFixed(2))} on the way to ${corner}`);
    }
  }
  for (let i = 1; i < track.length; i++) assert(Math.abs(track[i].y - track[i - 1].y) < 0.36, `drop at ${track[i].x}, ${track[i].z}`);
  return track;
}
function shove(x: number, y: number, z: number, dx: number, dz: number) {
  const p: Feet = { x, y, z }, v = { x: 0, z: 0 };
  for (let i = 0; i < 90; i++) advance(p, v, { x: dx * RUN, z: dz * RUN }, 1 / 30, world);
  return p;
}

test("the yard leads through the west door, down to the podium and back out", () => {
  const [way, north, south] = chapterRoom.paths!;
  const yard = [[-705.76, -112.6], [-705.76, DOOR.z]];
  const line = [...yard, ...way, ...north, ...[...south].reverse(), ...[...way].reverse(), ...[...yard].reverse()];
  for (const [speed, hz] of [[WALK, 60], [RUN, 30], [RUN, 144]]) {
    const track = follow(line, speed, hz);
    assert(track.some(({ x, y }) => x > -688 && Math.abs(y - FLOOR) < 0.001), "beside the podium");
    assert(!within(track.at(-1)!.x, track.at(-1)!.z), "outside again");
  }
  for (const path of chapterRoom.paths!) for (const each of [path, [...path].reverse()]) follow(each, WALK, 30);
});

test("the way in is the service door that the outside draws, and it is cut clear", () => {
  const across = (from: ArrayLike<number>) => {
    let hits = 0;
    const [a, b, c, o, d] = Array.from({ length: 5 }, () => new Vector3());
    for (let i = 0; i < from.length; i += 9) {
      [a, b, c].forEach((v, k) => v.fromArray(from as number[], i + k * 3));
      // A line along x through the doorway, 1.3 m up.
      o.set(0, DOOR.y + 1.3, DOOR.z);
      const area = (p: Vector3, q: Vector3) => (p.y - o.y) * (q.z - o.z) - (p.z - o.z) * (q.y - o.y);
      const [s, t, u] = [area(a, b), area(b, c), area(c, a)];
      const x = d.copy(a).add(b).add(c).x / 3;
      if (((s > 0 && t > 0 && u > 0) || (s < 0 && t < 0 && u < 0)) && x > -701 && x < ROOM.w) hits++;
    }
    return hits;
  };
  for (const far of [true, false]) {
    const { sink } = drawHall(sigmaNu.plan, new Sink(far), testGround);
    const xyz = sink.position.list, soup: number[] = [];
    for (const { index } of sink.batches.values()) for (let i = 0; i < index.length; i++)
      for (let k = 0; k < 3; k++) soup.push(xyz[index.list[i] * 3 + k]);
    if (far) assert(across(soup) > 0, "closed from afar");
    else assert.equal(across(soup), 0, "open when the moving door is in view");
  }
  assert(Math.abs(testGround(-701.1, DOOR.z) - DOOR.y) < 0.05, "the ground meets the sill");
});

test("walls, furniture and the show stop a runner", () => {
  for (const side of [-1, 1]) {
    assert(shove(-702.6, testGround(-702.6, DOOR.z + side * 1.1), DOOR.z + side * 1.1, 1, 0).x < -700.8, "beside the door");
    assert(Math.abs(shove(-698.6, 8.4, DOOR.z, 0, side).z - DOOR.z) < 0.7, "beside the steps");
  }
  assert(shove(-689.6, FLOOR, STAGE.z, 1, 0).x < STAGE.x - 0.6, "the show");
  assert(shove(-687.4, FLOOR, STAGE.z, 1, 0).x < DESK.w - 0.3, "the podium");
  assert(shove(-687.4, FLOOR, -118.9, 1, 0).x < ROOM.e);
  assert(shove(-689.6, FLOOR, -118.4, 0, -1).z > ROOM.n + 0.25);
  assert(shove(-689.6, FLOOR, -111.3, 0, 1).z < ROOM.s - 0.25);
});

test("nobody falls or leaves except by the service door", () => {
  let seed = 1869;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const starts = chapterRoom.paths!.flat().filter(([x]) => x > -700);
  for (let k = 0; k < 60; k++) {
    const [x, y, z] = starts[k % starts.length], p = { x, y, z }, v = { x: 0, z: 0 };
    let yaw = random() * 7;
    for (let i = 0; i < 450; i++) {
      if (i % 25 === 0) yaw += (random() - 0.5) * 3;
      const was = { ...p };
      advance(p, v, { x: Math.sin(yaw) * RUN, z: Math.cos(yaw) * RUN }, 1 / 30, world);
      if (!within(p.x, p.z)) {
        assert(was.x < -700.6 && Math.abs(was.z - DOOR.z) < 0.7, `left at ${was.x}, ${was.z}`);
        break;
      }
      assert(rooms.floorAt(p.x, p.y, p.z) !== undefined && Math.abs(p.y - was.y) < 0.36, `fell at ${was.x}, ${was.z}`);
      if (Math.hypot(p.x - was.x, p.z - was.z) < 0.02) yaw += 1.3;
    }
  }
});

test("the camera stays in the room, and the entry view is free", () => {
  const eye = new Vector3();
  for (const path of chapterRoom.paths!) for (const line of [path, [...path].reverse()]) {
    const camera = createRoomCamera();
    for (const { x, y, z, yaw } of follow(line, WALK, 20)) {
      camera.place(eye, rooms, { x, z }, y, 0, yaw, 0.06, 3.5, 52, 1 / 20);
      if (eye.x < -700) continue;
      assert(rooms.headroom(eye.x, eye.y, eye.z, 40) < 4 && rooms.floorAt(eye.x, eye.y, eye.z, 0) !== undefined, `camera out at ${eye.toArray()}`);
    }
  }
  const p = landingPoint(chapterRoomEntry.x, chapterRoomEntry.z, world, chapterRoom.entry);
  assert(Math.hypot(p.x - chapterRoomEntry.x, p.z - chapterRoomEntry.z) < 0.01);
  assert.equal(roomName(p.x, p.z), chapterRoom.name);
});

test("the ballet keeps time but for one, and every pancake lands", () => {
  for (let b = 0; b <= LOOP; b += 0.1) {
    for (let i = 0; i < 5; i++) {
      const { pose, height, slide } = dance(i, b), body = place(pose);
      assert.equal(pose.turns.length, BONES);
      assert(pose.turns.flat().every(Number.isFinite));
      assert(height >= 0 && FLOOR + body.at[bone.handR][1] + height + 0.2 < CEILING - 0.2, "under the beams");
      for (const foot of [bone.footL, bone.footR]) assert(body.at[foot][1] > 0.05, "feet above the boards");
      assert(Math.abs(slide) < 0.2);
    }
    if (b < 4 || b > 7.5) assert.deepEqual(dance(0, b).pose, dance(4, b).pose);
  }
  assert.notDeepEqual(dance(3, 9.5).pose, dance(0, 9.5).pose);
  const [start, end] = [dance(0, 0), dance(0, LOOP - 1e-6)];
  start.pose.turns.flat().forEach((q, k) => assert(Math.abs(q - end.pose.turns.flat()[k]) < 0.01, "the loop closes"));
});

test("the cast stands on the floor, wears what it should and answers a cheer", () => {
  let poses = 0;
  const show = createShow(((people: Extra[]) => ({ group: new Group(), people, update: () => people.forEach((p) => poses += p.pose(1).turns.length / BONES) })) as never);
  assert.equal(show.people.length, 5 + 1 + audience.length - 2);
  const clothes = wearing("sweater", "collar", "jeans");
  for (const dancer of show.people.slice(0, 5)) assert.equal(dancer.look!.wears & clothes, clothes);
  for (let i = 0; i < 700; i++) show.update(1 / 30);
  assert.equal(Math.round(poses), show.people.length * 701);
  for (const { x, y, z } of show.people) {
    assert.equal(y, FLOOR);
    assert(x > ROOM.w && x < ROOM.e && z > ROOM.n && z < ROOM.s);
  }
  for (const { tie, pan, pancake } of show.props) {
    assert(tie.matrix.elements.every(Number.isFinite));
    assert(pancake.position.y >= pan.position.y);
  }
  assert(!show.cheering);
  show.applaud();
  assert(show.cheering);
  for (let i = 0; i < 130; i++) show.update(1 / 30);
  assert(!show.cheering);
});

test("the baked light was made from these rooms", () => {
  const fresh = new Builder();
  for (const _ of collect(fresh));
  fresh.pack();
  assert.equal(baked.rooms, bakeKey(fresh), "Run scripts/interiors/bake.mjs sigmaNu");
  assert(!baked.draft, "Bake again without `draft`");
});
