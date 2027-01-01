import { test } from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { layLand, measured } from "../ground/land.ts";
import { norlin } from "../halls/norlin.ts";
import { drawHall } from "../kit/hall.ts";
import { Sink } from "../kit/mesh.ts";
import { advance, BODY_RADIUS, landingPoint, RUN, SPAWN, SPAWN_YAW, WALK, type Feet, type Indoors } from "../motion.ts";
import { buildProps, collisionRings, gradedGround, walkingSurface } from "../sites.ts";
import { withBlankCanvas } from "../testWorld.ts";
import { destination } from "../wayfinding/destination.ts";
import { followRoute, walkingGrid } from "../wayfinding/routes.ts";
import { coreBuildings } from "../worlds/boulder/main-campus/core/footprints.ts";
import { bakeKey, Builder } from "./build.ts";
import { createRoomCamera } from "./camera.ts";
import { Collider } from "./collider.ts";
import { doorsOf, shutDoorsOf, throughRooms, wayOut } from "./guide.ts";
import { collect, DOOR, enclosed, inRoom, MID, WEST, Y } from "./norlin/room.ts";
import baked from "./norlin/tex/norlin.json" with { type: "json" };
import { norlinEntry, norlinLibrary } from "./norlinLibrary.ts";

// Walks in and out of Norlin on the ground and between the walls of the game, which own only the outlines the game would give up.

const builder = new Builder();
for (const _ of collect(builder));
const rooms = new Collider(builder.shapes);
const within = (x: number, z: number) => norlinLibrary.plan.some(([w, e, n, s]) => x > w && x < e && z > n && z < s);

const ground = layLand(gradedGround(measured)).elevationAt;
const built = withBlankCanvas(() => buildProps(ground));
const surface = walkingSurface(ground, built);
const { walker, camera } = collisionRings(built);
type Ring = (typeof walker)[number];
const holds = (ring: Ring, x: number, z: number) => {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = [ring[j], ring[i]];
    if (a.z > z !== b.z > z && x < a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z)) odd = !odd;
  }
  return odd;
};
// The same rule as createPlace in world.ts.
const owned = new Set([...walker, ...camera].filter((ring) => norlinLibrary.plan.some(([w, e, n, s]) => holds(ring, (w + e) / 2, (n + s) / 2))));
const indoors: Indoors = {
  within,
  owns: (ring) => owned.has(ring as Ring),
  floorAt: (x, y, z) => rooms.floorAt(x, y, z),
  push: (p, low, high, r) => rooms.push(p, low, high, r),
};
const world = { rings: walker, cameraRings: camera, nearTrunks: [], indoors };
type Step = Feet & { y: number };
/** Metres from the middle of a person to the west wall beside the doorway. */
const toJamb = (x: number, z: number) => Math.hypot(Math.max(0, x - WEST, -23 - x), Math.max(0, DOOR.half - Math.abs(z - MID)));

/** One frame as src/walk.ts runs it: the floor indoors, and the ground of the campus outside. */
function step(p: Step, v: { x: number; z: number }, to: { x: number; z: number }, dt: number) {
  advance(p, v, to, dt, world);
  p.y = (within(p.x, p.z) ? rooms.floorAt(p.x, p.y, p.z) : undefined) ?? surface(p.x, p.z);
}
function follow(line: readonly (readonly number[])[], speed: number, hz: number, start?: Step) {
  const p: Step = start ?? { x: line[0][0], y: line[0][1], z: line[0][2] }, v = { x: 0, z: 0 };
  const track: Step[] = [];
  for (const [tx, , tz] of line) {
    const most = (Math.hypot(tx - p.x, tz - p.z) / speed) * hz * 1.6 + hz;
    for (let n = 0; Math.hypot(tx - p.x, tz - p.z) > 0.35; n++) {
      const far = Math.hypot(tx - p.x, tz - p.z);
      step(p, v, { x: ((tx - p.x) / far) * speed, z: ((tz - p.z) / far) * speed }, 1 / hz);
      track.push({ ...p });
      assert(n < most, `stuck at ${[p.x, p.y, p.z].map((c) => c.toFixed(2))} on the way to ${[tx, tz]}`);
    }
  }
  return track;
}
const level = (track: Step[], most: number) => {
  for (let i = 1; i < track.length; i++) assert(Math.abs(track[i].y - track[i - 1].y) < most, `a jump of ${(track[i].y - track[i - 1].y).toFixed(3)} at ${track[i].x.toFixed(2)}, ${track[i].z.toFixed(2)}`);
};

test("a student walks from the quad to the bay window and back out, without a snag or a jump", () => {
  const way = norlinLibrary.paths![0];
  for (const [speed, hz] of [[WALK, 60], [RUN, 30], [RUN, 144]]) {
    const start = { x: -48, y: surface(-48, MID), z: MID };
    const inward = follow([[-30, 0, MID], ...way], speed, hz, start);
    level(inward, 0.25);
    const door = inward.filter(({ x }) => x > -25.5 && x < -20.5);
    assert(door.length > 3 && door.every(({ y }) => Math.abs(y - Y) < 0.005), "the threshold is level");
    assert(start.x > 4.8 && inRoom(start.x, start.z));
    const outward = follow([...[...way].reverse(), [-30, 0, MID], [-48, 0, MID]], speed, hz, start);
    level(outward, 0.25);
    assert(start.x < -47.5 && !within(start.x, start.z));
  }
});

test("straight ahead from the start of the game lies the open door", () => {
  for (const speed of [WALK, RUN]) {
    const p: Step = { ...SPAWN, y: surface(SPAWN.x, SPAWN.z) }, v = { x: 0, z: 0 };
    for (let i = 0; i < (90 / speed) * 60; i++) step(p, v, { x: -Math.sin(SPAWN_YAW) * speed, z: -Math.cos(SPAWN_YAW) * speed }, 1 / 60);
    assert(inRoom(p.x, p.z), `stopped at ${p.x.toFixed(2)}, ${p.z.toFixed(2)}`);
  }
});

test("the doorway cannot trap or leak: from every angle people get in through it, or stop at the wall beside it", () => {
  for (const hz of [30, 144])
    for (let z = MID - 5; z <= MID + 5; z += 0.35)
      for (let turn = -60; turn <= 60; turn += 15) {
        const a = (turn * Math.PI) / 180, p: Step = { x: -24.6, y: Y, z }, v = { x: 0, z: 0 };
        for (let i = 0; i < hz * 1.2; i++) {
          step(p, v, { x: Math.cos(a) * RUN, z: Math.sin(a) * RUN }, 1 / hz);
          assert(toJamb(p.x, p.z) > 0.28, `in the wall at ${p.x.toFixed(2)}, ${p.z.toFixed(2)}`);
          assert(Math.abs(p.y - Y) < 0.05, `height ${p.y} at ${p.x}, ${p.z}`);
        }
        // Whatever happened, turning round frees them.
        for (const [x, zz] of [[-24.6, MID], [-30, MID]]) for (let i = 0; i < hz * 6 && Math.hypot(x - p.x, zz - p.z) > 0.35 && p.x < -22; i++) step(p, v, { x: Math.sign(x - p.x) * Math.min(WALK, Math.abs(x - p.x) * 5), z: Math.sign(zz - p.z) * Math.min(WALK, Math.abs(zz - p.z) * 5) }, 1 / hz);
        assert(p.x > -22 || Math.hypot(p.x + 30, p.z - MID) < 0.5, `held at ${p.x.toFixed(2)}, ${p.z.toFixed(2)} from ${z.toFixed(2)}, ${turn}`);
      }
});

test("every line of the guide can be walked both ways, and the camera stays in the room", () => {
  const eye = new Vector3();
  for (const path of norlinLibrary.paths!)
    for (const line of [path, [...path].reverse()]) {
      level(follow(line, RUN, 30), 0.02);
      const lens = createRoomCamera();
      let was = { x: line[0][0], z: line[0][2] }, yaw = Math.atan2(line[0][0] - line[1][0], line[0][2] - line[1][2]);
      for (const { x, y, z } of follow(line, WALK, 20)) {
        if (Math.hypot(x - was.x, z - was.z) > 0.02) yaw = Math.atan2(was.x - x, was.z - z);
        was = { x, z };
        lens.place(eye, rooms, { x, z }, y, 0, yaw, 0.06, 3.5, 52, 1 / 20);
        if (x < WEST + 4.5 && Math.abs(z - MID) < 1.2) continue; // It may still be out in the porch.
        // The glass of the bay stands 0.18 m back in its wall, so a camera may reach a little way into a window.
        assert(inRoom(eye.x, eye.z, -0.02) && eye.y > Y + 0.2 && rooms.headroom(eye.x, eye.y, eye.z) < 5, `camera at ${eye.toArray().map((c) => c.toFixed(2))}`);
      }
    }
});

test("nobody gets out except by the doors, wherever they wander", () => {
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const starts = norlinLibrary.paths!.flat().filter(([x]) => x > WEST + 1);
  let left = 0;
  for (let k = 0; k < 160; k++) {
    const [x, y, z] = starts[k % starts.length], p: Step = { x, y, z }, v = { x: 0, z: 0 };
    let yaw = random() * 7;
    for (let i = 0; i < 700; i++) {
      if (i % 25 === 0) yaw += (random() - 0.5) * 3;
      const was = { ...p };
      step(p, v, { x: Math.sin(yaw) * RUN, z: Math.cos(yaw) * RUN }, 1 / 30);
      if (p.x < WEST) {
        assert(Math.abs(p.z - MID) < 0.6, `out through the wall at ${p.x.toFixed(2)}, ${p.z.toFixed(2)}`);
        left++;
        break;
      }
      assert((inRoom(p.x, p.z, 0.15) || (p.x < WEST + 0.3 && toJamb(p.x, p.z) > 0.28)) && Math.abs(p.y - Y) < 0.01, `out of the room at ${[p.x, p.y, p.z].map((c) => c.toFixed(2))}`);
      if (Math.hypot(p.x - was.x, p.z - was.z) < 0.02) yaw += 1.3;
    }
  }
  assert(left > 0, "somebody finds the door");
});

test("nothing of the outside stands in the rooms, and the ground lies under their floor", () => {
  const { sink } = drawHall(norlin.plan, new Sink(), ground);
  const at = sink.position.list, found = new Map<string, number>();
  for (const batch of sink.batches.values())
    for (let i = 0; i < batch.index.length; i += 3) {
      const c = [0, 1, 2].map((k) => batch.index.list[i + k] * 3).map((o) => [at[o], at[o + 1], at[o + 2]]);
      const across = Math.max(...c.map((q, k) => Math.hypot(...q.map((n, j) => n - c[(k + 1) % 3][j]))));
      const n = Math.min(40, Math.ceil(across / 0.4) + 1);
      search: for (let p = 0; p <= n; p++)
        for (let q = 0; q <= n - p; q++) {
          const [x, y, z] = [0, 1, 2].map((j) => (c[0][j] * p + c[1][j] * q + c[2][j] * (n - p - q)) / n);
          if (!enclosed(x, y - 0.02, z) || !enclosed(x, y + 0.02, z) || x < WEST + 0.03) continue;
          found.set(`${typeof batch.finish === "string" ? batch.finish : "blocks"} ${x.toFixed(1)} ${y.toFixed(1)} ${z.toFixed(1)}`, 1);
          break search;
        }
    }
  assert.deepEqual([...found.keys()].slice(0, 12), []);
  for (let x = -22.4; x < 15; x += 0.5) for (let z = -17; z < 13.5; z += 0.5) if (enclosed(x, Y + 1, z)) assert(ground(x, z) < Y - 0.05, `ground ${ground(x, z)} at ${x}, ${z}`);
});

test("the map leads to the open doors from the quad and still knows the east side, and Go inside lands clear", () => {
  // As src/map.ts lists it.
  const record = coreBuildings.find(({ name }) => name === "Norlin Library")!;
  const site = { ...record, entrances: [...doorsOf([norlinLibrary], record.name), ...shutDoorsOf([norlinLibrary], record)] };
  const door = norlinLibrary.doors[0];
  const west = destination(site, { x: -100.75, z: -1.12 })!;
  assert.deepEqual([west.x, west.z, west.target], [door.x, door.z, "entrance"]);
  assert(destination(site, { x: 75, z: 0 })!.x > 40);
  const grid = walkingGrid({ ...world, walks: [], trunks: [] } as never);
  assert(grid.route({ x: -100.75, z: -1.12 }, west));
  const spot = landingPoint(norlinEntry.x, norlinEntry.z, world, norlinLibrary.entry);
  assert(Math.hypot(spot.x - norlinEntry.x, spot.z - norlinEntry.z) < 0.01);
  // From anywhere on the paths the guide finds the way out to the quad.
  const goal = { x: -100.75, z: -1.12 };
  for (const [x, y, z] of norlinLibrary.paths!.flat().filter(([x]) => x > WEST)) {
    assert(wayOut(norlinLibrary, { x, y, z }, () => 0));
    const p: Step = { x, y, z }, v = { x: 0, z: 0 };
    const guide = throughRooms(followRoute(grid, goal), goal, () => (within(p.x, p.z) ? norlinLibrary : undefined));
    for (let i = 0; within(p.x, p.z); i++) {
      assert(i < 3000, `the guide is stuck at ${[p.x, p.z]} from ${[x, z]}`);
      const { next } = guide.update(p), far = Math.hypot(next.x - p.x, next.z - p.z) || 1;
      step(p, v, { x: ((next.x - p.x) / far) * WALK, z: ((next.z - p.z) / far) * WALK }, 1 / 20);
    }
    assert(p.x < -23.9 + BODY_RADIUS);
  }
});

test("the baked light was made from these rooms", () => {
  const fresh = new Builder();
  for (const _ of collect(fresh));
  fresh.pack();
  assert.equal(baked.rooms, bakeKey(fresh), "Run node --experimental-strip-types scripts/interiors/bake.mjs norlin");
  assert(!baked.draft, "Bake again without `draft`");
});

test("a jump on the west porch keeps the full player in view beneath the lintel", () => {
  const lens = createRoomCamera(), eye = new Vector3();
  for (let frame = 0; frame <= 60; frame++) {
    const lift = 0.8 * Math.sin(Math.PI * frame / 60);
    const pitch = lens.place(eye, rooms, { x: -25, z: MID }, Y, lift, Math.PI / 2, 0.06, 6.2, 52, 1 / 60);
    for (const height of [0, 1.85]) {
      const angle = Math.atan2(Y + lift + height - eye.y, eye.x + 25);
      assert(Math.abs(angle - pitch) < 26 * Math.PI / 180, JSON.stringify({ frame, height, angle, pitch }));
    }
  }
});
