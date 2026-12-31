import { test } from "node:test";
import assert from "node:assert/strict";
import { Group, MeshBasicMaterial, PerspectiveCamera, Raycaster, Vector3, type Mesh } from "three";
import { c4c as hall } from "../../halls/c4c.ts";
import { supplyFinishes, type HallModel } from "../../kit/site.ts";
import { advance, landingPoint, RUN, WALK, type Feet, type Indoors } from "../../motion.ts";
import { campusWorld } from "../../testWorld.ts";
import { destination } from "../../wayfinding/destination.ts";
import { followRoute, walkingGrid } from "../../wayfinding/routes.ts";
import { bakeKey, Builder } from "../build.ts";
import { createRoomCamera } from "../camera.ts";
import { Collider } from "../collider.ts";
import { throughRooms, wayOut } from "../guide.ts";
import { createOpener } from "../hollow.ts";
import { interiors, roomName } from "../list.ts";
import { slices } from "./face.ts";
import { c4c, c4cEntry, collect, HALL, spaces } from "./index.ts";
import { windows } from "./market.ts";
import { ATRIUM, CLEAR, DRUM, entry, MARKET, NORTH, Y } from "./plan.ts";
import baked from "./tex/c4c.json" with { type: "json" };

const builder = new Builder();
for (const _ of collect(builder));
const rooms = new Collider(builder.shapes);
const within = (x: number, z: number) => c4c.plan.some(([w, e, n, s]) => x > w && x < e && z > n && z < s);
const inRing = (ring: { x: number; z: number }[], x: number, z: number) => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = [ring[j], ring[i]];
    if (a.z > z !== b.z > z && x < a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z)) inside = !inside;
  }
  return inside;
};
// The same rule as src/interiors/world.ts.
const owned = new Set(campusWorld.rings.filter((ring) => c4c.plan.some(([w, e, n, s]) => inRing(ring, (w + e) / 2, (n + s) / 2))));
const indoors: Indoors = {
  within,
  owns: (ring) => owned.has(ring),
  floorAt: (x, y, z) => rooms.floorAt(x, y, z),
  push: (p, low, high, r) => rooms.push(p, low, high, r),
};
const world = { ...campusWorld, indoors };

function follow(line: readonly (readonly [number, number, number])[], speed: number, hz: number) {
  const [x, y, z] = line[0];
  const p: Feet = { x, y, z }, v = { x: 0, z: 0 }, track: (Feet & { yaw: number })[] = [];
  for (const [tx, , tz] of line.slice(1)) {
    let frames = 0;
    const most = (Math.hypot(tx - p.x, tz - p.z) / speed) * hz * 1.5 + hz;
    for (;;) {
      const far = Math.hypot(tx - p.x, tz - p.z);
      if (far < 0.35) break;
      advance(p, v, { x: ((tx - p.x) / far) * speed, z: ((tz - p.z) / far) * speed }, 1 / hz, world);
      track.push({ ...p, yaw: Math.atan2(p.x - tx, p.z - tz) });
      assert(++frames < most, `stuck at ${[p.x, p.z].map((n) => n.toFixed(2))} on the way to ${[tx, tz]}`);
    }
  }
  return track;
}

test("the doors stand in the surveyed north wall, level with the plaza", () => {
  const front = hall.plan.masses.find(({ name }) => name === "entrance block")!;
  assert.equal(Math.min(...front.outline.map(([, z]) => z)), NORTH);
  assert(Math.abs(hall.plan.floor - Y) < 0.05);
  for (const x of entry) assert(c4c.doors.some((d) => d.x === x && Math.abs(d.z - NORTH) < 0.3));
  // The plaza outside and the floor inside meet without a step.
  const ground = hall.walk!(() => -2.5);
  for (const x of entry) assert(Math.abs(ground(x, 446.1) - rooms.floorAt(x, Y, 446.5)!) < 0.05, String(ground(x, 446.1)));
});

test("rooms stay inside the surveyed building", () => {
  const masses = hall.plan.masses.filter(({ foot }) => foot === undefined).map(({ outline }) => outline.map(([x, z]) => ({ x, z })));
  for (const [w, e, n, s] of c4c.plan.slice(entry.length))
    for (let x = w + 0.05; x < e; x += 0.5)
      for (let z = n + 0.05; z < s; z += 0.5) {
        // Between the scanned masses lies the flat roof of the core.
        const core = x > 484.6 && x < 520.6 && z > 455.3 && z < 495.3;
        assert(core || masses.some((ring) => inRing(ring, x, z)), `${x.toFixed(1)}, ${z.toFixed(1)} is outside`);
      }
  const roof = (name: string) => hall.plan.masses.find((m) => m.name === name)!.outline;
  for (const [name, w, e, n, s] of [["north light", 498.2, 506.8, DRUM.z - DRUM.r, DRUM.back], ["atrium", ATRIUM.w, ATRIUM.e, ATRIUM.lift, ATRIUM.back]] as const) {
    const xs = roof(name).map(([x]) => x), zs = roof(name).map(([, z]) => z);
    assert(w > Math.min(...xs) && e < Math.max(...xs) && n > Math.min(...zs) && s < Math.max(...zs), name);
  }
});

test("windows on the east court match the outside", () => {
  const wall = hall.plan.masses.find(({ name }) => name === "east aisle")!;
  assert.equal(Math.max(...wall.outline.map(([x]) => x)), MARKET.face);
  for (const gap of windows)
    for (const [from, to, low, high] of slices(gap)) {
      assert(from >= gap.at - gap.w / 2 - 1e-9 && to <= gap.at + gap.w / 2 + 1e-9 && low >= gap.low && high <= gap.high + 1e-9);
      if (!gap.round) continue;
      const r = gap.w / 2, up = high - (gap.high - r);
      if (up > 0) assert(Math.hypot((to - from) / 2, up) <= r + 1e-9, "a cut leaves the arch");
    }
});

test("the outside keeps its walls and colors and opens for the rooms, each time somebody comes near", () => {
  const paint = new MeshBasicMaterial({ side: 2 });
  supplyFinishes(() => ({ plain: paint, leaving: paint, arriving: paint }));
  const scene = new Group(), eye = new PerspectiveCamera(), ray = new Raycaster();
  scene.add(hall.build!(() => Y, new Group()).group);
  const model = scene.getObjectByName(HALL) as HallModel;
  assert(model, "the outside model was renamed");
  const open = createOpener(() => scene, [HALL], spaces);
  const look = (z: number) => {
    eye.position.set(502.5, Y + 1.6, z);
    eye.updateMatrixWorld();
    model.update(eye);
    scene.updateMatrixWorld(true);
  };
  const seen = () => model.near!.seen.flatMap((mesh) => [mesh, ...(mesh.children as Mesh[])]).map(({ geometry }) => geometry);
  const triangles = () => seen().reduce((sum, g) => sum + Math.min(g.drawRange.count, g.index?.count ?? g.attributes.position.count) / 3, 0);
  const hits = (from: number[], to: number[]) => {
    const a = new Vector3(...from), b = new Vector3(...to);
    ray.set(a, b.clone().sub(a).normalize());
    ray.far = a.distanceTo(b);
    return ray.intersectObjects<Mesh>(model.near!.seen, true).map(({ object, point }) => `${object.name} at ${point.toArray().map((n) => n.toFixed(2))}`);
  };
  for (const visit of ["first", "second"]) {
    look(430);
    const whole = triangles(), door: [number[], number[]] = [[502.5, Y + 1.6, 446], [502.5, Y + 1.6, 448]];
    assert(hits(...door).length, `the door is shut before the ${visit} visit`);
    open();
    scene.updateMatrixWorld(true);
    assert.deepEqual(hits(...door), [], `the door is open on the ${visit} visit`);
    assert(hits([498, Y + 1.6, 446], [498, Y + 1.6, 448]).length, "the wall beside the doors stands");
    assert(triangles() < whole * 1.1, "each finish draws only its own walls");
    for (const { attributes: { color } } of seen()) if (color.count) assert(color.array.some((part, i) => i % 4 < 3 && part > 40), "a wall turned black");
    // Nothing of the outside stands in the rooms: look along the guide at three heights.
    for (const path of c4c.paths!)
      for (let i = 1; i < path.length; i++)
        for (const up of [0.1, 1.6, 2.2]) {
          const [a, b] = [path[i - 1], path[i]].map(([x, y, z]) => [x, y + up, z]);
          assert.deepEqual(hits(a, b), [], `the outside crosses ${a} to ${b}`);
        }
    look(-300);
    assert.equal(model.near, undefined, "thrown away far off");
  }
});

test("every line of the guide can be walked and run, both ways", () => {
  for (const path of c4c.paths!)
    for (const line of [path, [...path].reverse()])
      for (const [speed, hz] of [[WALK, 60], [RUN, 30]]) {
        const track = follow(line, speed, hz);
        for (const p of track) assert(Math.abs(p.y! - Y) < 0.06, `floor ${p.y} at ${p.x}, ${p.z}`);
      }
});

test("from the plaza through the atrium to the windows, and back out", () => {
  const p: Feet = { x: 502.5, y: Y, z: 437 }, v = { x: 0, z: 0 };
  const there = [[502.5, 444], [502.5, 459.6], [501.3, 460], [501.3, 467.4], [502.5, 473.3], [526.6, 473.3]];
  for (const [x, z] of [...there, ...[...there].reverse(), [502.5, 437]]) {
    for (let i = 0; Math.hypot(x - p.x, z - p.z) > 0.3; i++) {
      assert(i < 1500, `stuck at ${p.x.toFixed(2)}, ${p.z.toFixed(2)} on the way to ${x}, ${z}`);
      const far = Math.hypot(x - p.x, z - p.z);
      advance(p, v, { x: ((x - p.x) / far) * WALK, z: ((z - p.z) / far) * WALK }, 1 / 30, world);
    }
  }
  assert(!within(p.x, p.z));
});

test("straight ahead from the plaza, the host's stand stops a runner", () => {
  const p: Feet = { x: 502.5, y: Y, z: 426 }, v = { x: 0, z: 0 };
  for (let i = 0; i < 300; i++) advance(p, v, { x: 0, z: RUN }, 1 / 30, world);
  // scripts/verify.cjs runs the same line in a browser.
  assert(Math.abs(p.z - 460.71) < 0.08 && Math.abs(p.x - 502.5) < 0.1, `${p.x}, ${p.z}`);
});

test("nobody falls or gets out except by the doors, wherever they wander", () => {
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const starts = c4c.paths!.flat();
  for (let k = 0; k < 160; k++) {
    const [x, y, z] = starts[k % starts.length];
    const p: Feet = { x, y, z }, v = { x: 0, z: 0 };
    let yaw = random() * 7;
    let outsideDoor = z < NORTH && entry.some((e) => Math.abs(x - e) <= CLEAR / 2);
    for (let i = 0; i < 700; i++) {
      if (i % 25 === 0) yaw += (random() - 0.5) * 3;
      const was = { ...p };
      advance(p, v, { x: Math.sin(yaw) * RUN, z: Math.cos(yaw) * RUN }, 1 / 30, world);
      // Check the crossing at the actual wall. A diagonal sprint can leave
      // the narrow approach sideways after it clears the jamb.
      if (was.z >= NORTH && p.z < NORTH) {
        const atWall = was.x + (p.x - was.x) * (NORTH - was.z) / (p.z - was.z);
        outsideDoor = entry.some((e) => Math.abs(atWall - e) <= CLEAR / 2);
        assert(outsideDoor, "crossed the north wall at " + atWall);
      }
      if (p.z >= NORTH) outsideDoor = false;
      if (!within(p.x, p.z)) {
        assert(outsideDoor && p.z < NORTH && entry.some((e) => Math.abs(p.x - e) < 1.2), `left the building at ${was.x.toFixed(2)}, ${was.z.toFixed(2)}`);
        break;
      }
      assert(Math.abs(p.y! - Y) < 0.06, `floor ${p.y} at ${p.x.toFixed(2)}, ${p.z.toFixed(2)}`);
      if (Math.hypot(p.x - was.x, p.z - was.z) < 0.02) yaw += 1.3;
    }
  }
});

test("the camera stays inside the rooms along the whole route", () => {
  const eye = new Vector3(), lens = { x: 0, z: 0 };
  for (const path of c4c.paths!)
    for (const line of [path, [...path].reverse()]) {
      const camera = createRoomCamera();
      for (const { x, z, yaw } of follow(line, WALK, 20)) {
        camera.place(eye, rooms, { x, z }, Y, 0, yaw, 0.06, 3.5, 52, 1 / 20);
        [lens.x, lens.z] = [eye.x, eye.z];
        if (eye.z < NORTH + 0.5) continue; // Out through an open door is fine.
        assert(rooms.floorAt(eye.x, eye.y, eye.z, 0) !== undefined, `no floor under the camera at ${eye.toArray()}`);
        assert(rooms.headroom(eye.x, eye.y, eye.z, 40) < 40, `no ceiling over the camera at ${eye.toArray()}`);
      }
    }
});

test("the map leads to the door, lands inside, and leads out again", () => {
  const goal = destination({ name: "Center for Community (C4C)", ring: [] }, { x: 0, z: 0 })!;
  assert(!within(goal.x, goal.z) && Math.hypot(goal.x - 502.5, goal.z - NORTH) < 1.2);
  const grid = walkingGrid(campusWorld);
  assert(grid.route({ x: 496, z: 427.2 }, goal));
  const landed = landingPoint(c4cEntry.x, c4cEntry.z, world, c4c.entry);
  assert(Math.hypot(landed.x - c4cEntry.x, landed.z - c4cEntry.z) < 0.01, "the map stop is clear");
  assert.equal(roomName(502.5, 473), "C4C · Atrium");
  assert.equal(roomName(526, 473), "C4C · Dining Center");
  assert(interiors.includes(c4c));
  const outside = { x: 502.5, z: 420 };
  for (const [x, y, z] of c4c.paths!.flat()) {
    assert(wayOut(c4c, { x, y, z }, () => 0));
    const p: Feet = { x, y, z }, v = { x: 0, z: 0 };
    const guide = throughRooms(followRoute(grid, outside), outside, () => (within(p.x, p.z) ? c4c : undefined));
    for (let i = 0; within(p.x, p.z); i++) {
      assert(i < 2500, `stuck at ${[p.x, p.z]} from ${[x, z]}`);
      const { next } = guide.update(p as Feet & { y: number });
      const far = Math.hypot(next.x - p.x, next.z - p.z) || 1;
      advance(p, v, { x: ((next.x - p.x) / far) * WALK, z: ((next.z - p.z) / far) * WALK }, 1 / 20, world);
    }
    assert(p.z < NORTH, "left by the north doors");
  }
});

test("the baked light was made from these rooms", () => {
  const fresh = new Builder();
  for (const _ of collect(fresh));
  fresh.pack();
  assert.equal(baked.rooms, bakeKey(fresh), "Run node --experimental-strip-types scripts/interiors/bake.mjs c4c");
  assert(!baked.draft, "Bake again without `draft`");
});
