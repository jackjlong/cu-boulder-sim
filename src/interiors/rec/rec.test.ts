import { test } from "node:test";
import assert from "node:assert/strict";
import { BoxGeometry, Group, Matrix4, MeshBasicMaterial, Raycaster, Vector3, type Mesh } from "three";
import { layLand, measured } from "../../ground/land.ts";
import { recCenter, recHalls } from "../../halls/recCenter.ts";
import { supplyFinishes, type HallModel } from "../../kit/site.ts";
import { readFileSync } from "node:fs";
import { advance, RUN, WALK, type Feet, type Indoors } from "../../motion.ts";
import { buildProps, gradedGround, walkingSurface } from "../../sites.ts";
import { campusWorld, withBlankCanvas } from "../../testWorld.ts";
import { walkingGrid } from "../../wayfinding/routes.ts";
import { bakeKey, Builder } from "../build.ts";
import { createRoomCamera } from "../camera.ts";
import { Collider } from "../collider.ts";
import { doorsOf, wayOut } from "../guide.ts";
import { interiors } from "../list.ts";
import { recCenterRooms as rec } from "./index.ts";
import { ARCADE, BAYS, CLIFF, CLIMB, DESK, DOOR, F, L1, LOUNGE, STRIP, WELL } from "./plan.ts";
import { collect } from "./room.ts";
import { createOpener, HALLS, spaces, split } from "./shell.ts";
import baked from "./tex/rec.json" with { type: "json" };

// Walks the Recreation Center without drawing it, among the real outlines of the campus.

const builder = new Builder();
for (const _ of collect(builder));
const rooms = new Collider(builder.shapes);
const within = (x: number, z: number) => rec.plan.some(([w, e, n, s]) => x > w && x < e && z > n && z < s);
type Point = { x: number; z: number };
const inRing = (ring: Point[], x: number, z: number) => {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = [ring[j], ring[i]];
    if (a.z > z !== b.z > z && x < a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z)) odd = !odd;
  }
  return odd;
};
// The same rule as in world.ts: only outlines round the middle of a room let the walker through.
const owned = new Set(campusWorld.rings.filter((ring) => rec.plan.some(([w, e, n, s]) => inRing(ring, (w + e) / 2, (n + s) / 2))));
const indoors: Indoors = {
  within,
  owns: (ring) => owned.has(ring as Point[]),
  floorAt: (x, y, z) => rooms.floorAt(x, y, z),
  push: (p, low, high, r) => rooms.push(p, low, high, r),
};
const world = { ...campusWorld, indoors };

function follow(line: readonly (readonly [number, number, number])[], speed: number, hz: number) {
  const [x, y, z] = line[0];
  const p: Feet = { x, y, z }, v = { x: 0, z: 0 }, track: (Feet & { yaw: number })[] = [];
  for (const [tx, ty, tz] of line.slice(1)) {
    const most = (Math.hypot(tx - p.x, tz - p.z) / speed) * hz * 1.5 + hz;
    for (let frames = 0; ; frames++) {
      const far = Math.hypot(tx - p.x, tz - p.z);
      if (far < 0.35) break;
      advance(p, v, { x: ((tx - p.x) / far) * speed, z: ((tz - p.z) / far) * speed }, 1 / hz, world);
      track.push({ ...p, yaw: Math.atan2(p.x - tx, p.z - tz) });
      assert(frames < most, `stuck at ${[p.x, p.y, p.z].map((n) => n!.toFixed(2))} on the way to ${[tx, ty, tz]}`);
    }
    if (within(p.x, p.z)) assert(Math.abs(p.y! - ty) < 0.35, `at ${tx}, ${tz} the floor is ${p.y!.toFixed(2)}, not ${ty}`);
  }
  return track;
}

test("the Rec is registered once, under the map's name, with its door where the outside model has it", () => {
  assert.equal(interiors.filter((i) => i === rec).length, 1);
  const place = "CU Student Recreation Center";
  // map.ts needs the browser build, so its text is read. The Rec's door reaches it through this name.
  assert(readFileSync(new URL("../../map.ts", import.meta.url), "utf8").includes(`of: "${place}"`));
  assert.deepEqual(doorsOf(interiors, place).map(({ x, z }) => [x, z]), [[DOOR.x, DOOR.z]]);
  // The middle of the surveyed portal: 103.56 to 109.36, opening at 3.14 m.
  assert(Math.abs(DOOR.x - (103.56 + 3.14)) < 1e-9);
  assert(recCenter.footprints!.includes(place));
});

test("the plaza meets the lobby floor without a step", () => {
  const land = layLand(gradedGround(measured)).elevationAt;
  const surface = walkingSurface(land, withBlankCanvas(() => buildProps(land)));
  for (const z of [-97.05, -96, -94]) assert(Math.abs(surface(DOOR.x, z) - F) < 0.25, `${surface(DOOR.x, z).toFixed(2)} at ${z}`);
});

test("a walker goes from the plaza to the climbing overlook and back out by the front door", () => {
  const [way] = rec.paths!;
  const line = [[DOOR.x, F, -92] as const, ...way];
  for (const [speed, hz] of [[WALK, 60], [RUN, 30]]) {
    const there = follow(line, speed, hz), end = there[there.length - 1];
    assert(end.z < -183 && Math.abs(end.y! - F) < 0.01);
    const home = follow([...line].reverse(), speed, hz);
    assert(home[home.length - 1].z > -93);
  }
});

test("every line of the guide works both ways, and each finds the way out", () => {
  for (const path of rec.paths!) {
    for (const line of [path, [...path].reverse()])
      for (const [speed, hz] of [[WALK, 60], [RUN, 30]]) {
        const track = follow(line, speed, hz);
        for (let i = 1; i < track.length; i++) assert(Math.abs(track[i].y! - track[i - 1].y!) < 0.3, `drop at ${track[i].x}, ${track[i].z}`);
      }
    for (const [x, y, z] of path) {
      const out = wayOut(rec, { x, y, z }, () => 0);
      assert(out && out[out.length - 1][2] > -97.5, `no way out from ${[x, y, z]}`);
    }
  }
  assert(walkingGrid(campusWorld).route({ x: -100.75, z: -1.12 }, DOOR), "no route from the quad");
});

test("walls beside the door, desk, railings and the overlook hold a runner", () => {
  const push = (x: number, y: number, z: number, dx: number, dz: number) => {
    const p: Feet = { x, y, z };
    for (let i = 0; i < 90; i++) advance(p, { x: dx * RUN, z: dz * RUN }, { x: dx * RUN, z: dz * RUN }, 1 / 30, world);
    return p;
  };
  for (const x of [103.4, 110.1]) assert(push(x, F, -93, 0, -1).z > -98, `through the wall at ${x}`);
  // A runner slides round the curve of the desk, never into it.
  const beside = push(DOOR.x, F, -101.8, 0, -1);
  assert(Math.hypot(beside.x - DESK.x, beside.z - DESK.z) > DESK.r, "through the desk");
  for (const x of ARCADE) assert(push(x + 0.5, F, -102.1, 0, 1).z < STRIP.s, `out of the arcade window at ${x}`);
  assert(push(116.5, F, -180, 0, -1).z > LOUNGE.n + 0.3, "over the overlook");
  assert(Math.abs(push(101.5, F, -120, 1, 0).y! - F) < 0.01, "into the opening");
  assert(push(114, F, -118, 1, 0).x < 115.6, "out of a window");
  // Sliding along both sides of the opening never drops anyone.
  assert(Math.abs(push(113.6, F, -122, -1, 0).y! - F) < 0.01);
});

test("nobody falls or gets out except by the door, wherever they wander", () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const starts = rec.paths!.flat();
  for (let k = 0; k < 90; k++) {
    const [x, y, z] = starts[k % starts.length];
    const p: Feet = { x, y, z }, v = { x: 0, z: 0 };
    let yaw = random() * 7;
    for (let i = 0; i < 600; i++) {
      if (i % 25 === 0) yaw += (random() - 0.5) * 3;
      const was = { ...p };
      advance(p, v, { x: Math.sin(yaw) * RUN, z: Math.cos(yaw) * RUN }, 1 / 30, world);
      if (!within(p.x, p.z)) {
        assert(Math.abs(p.x - DOOR.x) < 2.4 && p.z > -98.4, `left the building at ${[was.x, was.y, was.z].map((n) => n!.toFixed(2))}`);
        break;
      }
      assert(Math.abs(p.y! - was.y!) < 0.3, `fell from ${[was.x, was.y, was.z].map((n) => n!.toFixed(2))} to ${p.y!.toFixed(2)}`);
      assert(p.z > CLIMB.s, "into the climbing hall");
      if (Math.hypot(p.x - was.x, p.z - was.z) < 0.02) yaw += 1.3;
    }
  }
});

test("the camera stays in the rooms along the guide", () => {
  const eye = new Vector3();
  for (const path of rec.paths!)
    for (const line of [path, [...path].reverse()]) {
      const camera = createRoomCamera();
      let floor = line[0][1];
      for (const { x, y, z, yaw } of follow(line, WALK, 20)) {
        floor += (y! - floor) * 0.5;
        camera.place(eye, rooms, { x, z }, floor, 0, yaw, 0.06, 3.5, 52, 1 / 20);
        if (Math.hypot(DOOR.x - eye.x, DOOR.z - eye.z) < 6 && rooms.headroom(eye.x, eye.y, eye.z, 40) >= 40) continue;
        assert(rooms.headroom(eye.x, eye.y, eye.z, 40) < 40, `no ceiling over the camera at ${eye.toArray()}`);
        assert(rooms.floorAt(eye.x, eye.y, eye.z, 0) !== undefined, `no floor under the camera at ${eye.toArray()}`);
      }
    }
});

test("levels and spans keep to the survey", () => {
  assert(Math.abs(L1 - F + 3.55) < 1e-9);
  // 38 ft of roped climbing fits under the scanned roof of the north tongue, 4.85.
  assert(CLIMB.top < 4.85 && CLIMB.top - L1 > 38 * 0.3048);
  assert(CLIMB.w > 110.9 && CLIMB.e < 123.6 && CLIMB.n > -214.6);
  assert(WELL.every(([x, z]) => x > 101 && x < 112.73 && z <= -113.99 && z > -129));
});

test("the outside is opened at the door and windows, and only there", () => {
  const wall = new BoxGeometry(60, 20, 0.02).translate(100, -2, -98.15);
  const cut = split(wall, new Matrix4())!;
  const area = [cut.clear, cut.rest!].reduce((sum, g) => {
    const flat = g.index ? g.toNonIndexed() : g, p = flat.attributes.position, n = new Vector3(), q = new Vector3();
    for (let i = 0; i < p.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(p, i + k));
      n.copy(b.sub(a)).cross(q.copy(c.sub(a)));
      if (Math.abs(n.z) > 1e-9) sum += Math.abs(n.z) / 2;
    }
    return sum;
  }, 0);
  // Two faces of the wall, each less a doorway of 4.55 m under a flat arch. The south window ends behind this wall.
  const gone = (2 * 60 * 20 - area) / 2;
  assert(gone > 13.6 && gone < 15.6 + 2.2 * 2.5, String(gone));
  assert.equal(split(new BoxGeometry().translate(60, 0, 0), new Matrix4()), undefined);
  for (const [x0, x1, y0, y1, z0, z1] of spaces) assert(x0 < x1 && y0 < y1 && z0 < z1);
});

test("the real outside model lets light and eyes through the door and windows, and keeps its walls", () => {
  const paint = new MeshBasicMaterial({ side: 2 });
  supplyFinishes(() => ({ plain: paint, leaving: paint, arriving: paint }));
  const scene = new Group(), land = layLand(gradedGround(measured)).elevationAt;
  for (const site of [recCenter, recHalls]) scene.add(site.build!(land, new Group()).group);
  scene.updateMatrixWorld(true);
  const halls = HALLS.map((name) => scene.getObjectByName(name) as HallModel);
  for (const hall of halls) assert(hall, "the outside model was renamed");
  const open = createOpener(() => scene);
  open();
  for (const hall of halls) hall.ready();
  scene.updateMatrixWorld(true);
  const ray = new Raycaster();
  const hits = (from: number[], to: number[]) => {
    const a = new Vector3(...from), b = new Vector3(...to);
    ray.set(a, b.clone().sub(a).normalize());
    ray.far = a.distanceTo(b);
    return halls.flatMap(({ near }) => ray.intersectObjects<Mesh>(near!.seen, true));
  };
  const eye = F + 1.6;
  const through: [string, number[], number[]][] = [["door", [DOOR.x, eye, -96.5], [DOOR.x, eye, -103]]];
  for (const x of ARCADE) through.push([`arcade ${x}`, [x + 0.3, eye, -100.5], [x + 0.3, eye, -103]]);
  for (const z of BAYS) through.push([`bay ${z}`, [117, -2.3, z + 0.4], [113, -2.3, z + 0.4]]);
  for (const z of CLIFF.slice(1)) through.push([`cliff ${z}`, [110, -2.8, z + 0.4], [114, -2.8, z + 0.4]]);
  const walls: [string, number[], number[]][] = [["by the door", [102.9, eye, -96], [102.9, eye, -101]], ["over the door", [DOOR.x, 1, -96.5], [DOOR.x, 1, -99.5]], ["between bays", [117, -2.3, -110.84], [115.7, -2.3, -110.84]]];
  for (const [name, from, to] of [...through, ...walls]) assert(hits(from, to).length, `nothing at the ${name} before the cut`);
  open();
  scene.updateMatrixWorld(true);
  for (const [name, from, to] of through) assert.deepEqual(hits(from, to).map(({ object, point }) => `${object.name} at ${point.toArray().map((n) => n.toFixed(2))}`), [], name);
  for (const [name, from, to] of walls) assert(hits(from, to).length, `the wall ${name} is gone`);
  // Nothing of the outside stands in the rooms: look along the guide at three heights.
  for (const path of rec.paths!)
    for (let i = 1; i < path.length; i++)
      for (const up of [0.1, 1.6, 2.6]) {
        const [a, b] = [path[i - 1], path[i]].map(([x, y, z]) => [x, y + up, z]);
        if (a[2] > -98.3 || b[2] > -98.3) continue;
        assert.equal(hits(a, b).length, 0, `the outside crosses ${a} to ${b}`);
      }
});

test("the baked light was made from these rooms", () => {
  const again = new Builder();
  for (const _ of collect(again));
  again.pack();
  assert.equal(baked.rooms, bakeKey(again), "Run scripts/interiors/bake.mjs rec");
  assert(!baked.draft, "Bake again without `draft`");
});
