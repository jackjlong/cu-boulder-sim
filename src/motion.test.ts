import { extent } from "./districts.ts";
import { PerspectiveCamera } from "three";
import { createRideCamera } from "./rides/camera.ts";
import { testGround } from "./rides/testRoads.ts";
import { campusWorld } from "./testWorld.ts";
import { parking } from "./parking.ts";
import { basinRing } from "./trumbo.ts";
import { sewall } from "./halls/sewall.ts";
import { createShoulder, walkView } from "./walkView.ts";
import { bridgeWalk, bridgePoint, deck, lakeTerrain, shoreDistance } from "./varsitySite.ts";

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  advance,
  BODY_RADIUS,
  cameraReach,
  CHASE,
  CLOSE,
  createJump,
  followCamera,
  RUN,
  landingPoint,
  jumpFollow,
  WALK_LIMITS,
  MAX_ZOOM,
  resolve,
  travelTarget,
  WALK,
} from "./motion.ts";

const empty = { rings: [], nearTrunks: [] };
const zero = () => ({ x: 0, z: 0 });
const east = { x: RUN, z: 0 };
const strip = [
  { x: 1, z: -8 },
  { x: 1.1, z: -8 },
  { x: 1.1, z: 8 },
  { x: 1, z: 8 },
];

test("walk speed and braking distance are consistent at 30, 60 and 144 Hz", () => {
  for (const hz of [30, 60, 144]) {
    const p = zero();
    const v = zero();
    const speed = advance(p, v, { x: WALK, z: 0 }, 1 / hz, empty);
    assert(speed > 0 && speed < WALK);
    for (let i = 1; i < hz; i++) advance(p, v, { x: WALK, z: 0 }, 1 / hz, empty);
    assert(Math.abs(v.x - WALK) < 0.001);
    assert(Math.abs(p.x - WALK * (1 - 1 / 16)) < 0.001);
    const atRelease = p.x;
    for (let i = 0; i < hz; i++) advance(p, v, zero(), 1 / hz, empty);
    assert(Math.abs(p.x - atRelease - WALK / 19) < 0.001);
    assert.deepEqual(v, zero());
  }
});

test("run into a narrow wall and slide along it for both footprint windings", () => {
  for (const ring of [strip, [...strip].reverse()]) {
    const p = zero();
    const target = { x: RUN / Math.SQRT2, z: RUN / Math.SQRT2 };
    advance(p, { ...target }, target, 1, { ...empty, rings: [ring] });
    assert(Math.abs(p.x - 0.58) < 1e-6);
    assert(Math.abs(p.z - target.z) < 1e-6);
  }
});

test("tree trunks stop a runner and the camera boom", () => {
  const world = { ...empty, nearTrunks: [{ x: 2, z: 0, r: 0.3 }] };
  const p = zero();
  advance(p, { ...east }, east, 1, world);
  assert(Math.abs(p.x - 1.28) < 0.001);
  assert(cameraReach(zero(), Math.PI / 2, world) < 1.5);
});

test("camera arm shortens before crossing a wall, including a clear endpoint", () => {
  const world = { ...empty, rings: [strip] };
  assert.equal(cameraReach(zero(), -Math.PI / 2, world), 4.4);
  assert(cameraReach(zero(), Math.PI / 2, world) < 0.8);
});

test("third-person framing keeps the whole student below the entrance and above the lower edge", () => {
  const { up, back, pitch } = followCamera(CHASE, 0.06, CHASE, 52);
  const row = (height: number, depth = back) =>
    0.5 + Math.tan(Math.atan2(up - height, depth) + pitch) / (2 * Math.tan((26 * Math.PI) / 180));
  assert(row(0) > 0.84 && row(0) < 0.88);
  assert(row(1.82) > 0.54 && row(1.82) < 0.6);
  assert(row(1.82) > row(0, back + 70));
  assert(row(23, back + 70) > 0);
});

test("camera rises clear of the player when a wall blocks retraction", () => {
  const world = { ...empty, rings: [strip] };
  for (const distance of [CHASE, CLOSE]) {
    for (let x = -6; x < 0.59; x += 0.05) {
      const reach = cameraReach({ x, z: 0 }, Math.PI / 2, world, distance);
      const pose = followCamera(distance, 0.06, reach, 52);
      assert(pose.back + x <= 0.741);
      assert(Math.hypot(pose.back, pose.up - 1.82) > 1.5);
      assert(Number.isFinite(pose.pitch));
    }
  }
});

test("speed is normalized for diagonal keys and scales with partial input", () => {
  for (const speed of [WALK, RUN]) {
    for (const [forward, right, fraction] of [
      [1, 0, 1],
      [1, 1, 1],
      [0.3, 0.4, 0.5],
    ]) {
      const v = travelTarget(2.73, forward, right, speed);
      assert(Math.abs(Math.hypot(v.x, v.z) - speed * fraction) < 1e-8);
    }
  }
});

test("a jump cannot restart in midair, lands on time and can be reset", () => {
  const arc = createJump();
  assert.equal(arc.height, 0);
  arc.begin();
  arc.update(0.36);
  assert(arc.airborne && arc.height > 0.8);
  arc.begin();
  arc.update(0.36);
  assert(!arc.airborne && arc.height === 0);
  arc.begin();
  assert(arc.airborne);
  arc.reset();
  assert(!arc.airborne && arc.height === 0);
});

test("release from a corner works immediately in the opposite direction", () => {
  const p = { x: WALK_LIMITS.right - 0.1, z: WALK_LIMITS.bottom - 0.1 };
  const v = { x: 3, z: 3 };
  advance(p, v, { ...v }, 0.2, empty);
  assert.deepEqual(p, { x: WALK_LIMITS.right, z: WALK_LIMITS.bottom });
  advance(p, v, { x: -3, z: -3 }, 1 / 60, empty);
  assert(p.x < WALK_LIMITS.right && p.z < WALK_LIMITS.bottom);
});

const buildings = campusWorld;

test("every vertex of every wall, rail and obstacle offers a clear landing and an exit direction", () => {
  for (const { x, z } of buildings.rings.flat()) {
    const p = landingPoint(x, z, buildings);
    let exit = false;
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      assert.equal(cameraReach(p, angle, buildings, 0.12), 0.12);
      const q = { ...p };
      const v = travelTarget(angle, 1, 0, RUN);
      advance(q, { ...v }, v, 0.1, buildings);
      if (Math.hypot(q.x - p.x, q.z - p.z) > 0.15) exit = true;
    }
    assert(exit, "No escape from vertex " + x + ", " + z);
  }
});

test("camera and player remain on terrain around buildings crossing every map edge", () => {
  const limits = WALK_LIMITS;
  for (let i = 0; i <= 80; i++) {
    const x = limits.left + ((limits.right - limits.left) * i) / 80;
    const z = limits.top + ((limits.bottom - limits.top) * i) / 80;
    for (const [px, pz, yaw] of [
      [x, limits.top, -Math.PI],
      [x, limits.bottom, 0],
      [limits.left, z, -Math.PI / 2],
      [limits.right, z, Math.PI / 2],
    ]) {
      const p = landingPoint(px, pz, buildings);
      const v = travelTarget(yaw, -1, 0, RUN);
      advance(p, { ...v }, v, 0.35, buildings);
      assert(p.x >= limits.left && p.x <= limits.right && p.z >= limits.top && p.z <= limits.bottom);
      const d = cameraReach(p, yaw, buildings, MAX_ZOOM);
      assert(d > 0.1);
      const cx = p.x + Math.sin(yaw) * d,
        cz = p.z + Math.cos(yaw) * d;
      assert(cx>extent.left&&cx<extent.right&&cz>extent.top&&cz<extent.bottom);
    }
  }
});

test("Norlin doorway keeps the jumping student in frame against a compressed camera", () => {
  // At the doors, which are in the back wall of the open porch.
  const position = { x: -25, z: -1.95 };
  const clearance = cameraReach(position, Math.PI / 2, buildings, CHASE);
  assert(Math.abs(clearance - 1.74) < 0.02);
  for (const fov of [52, 67]) {
    const pose = followCamera(CHASE, 0.06, clearance, fov);
    const jump = createJump();
    jump.begin();
    for (let i = 0; i <= 48; i++) {
      const eye = pose.up + jumpFollow(pose.back, jump.height);
      for (const y of [jump.height, jump.height + 1.82]) {
        const angle = Math.atan2(eye - y, pose.back) + pose.pitch;
        const row = 0.5 + Math.tan(angle) / (2 * Math.tan((fov * Math.PI) / 360));
        assert(row > 0.04 && row < 0.96, "body outside frame at " + row);
      }
      assert.equal(jumpFollow(CHASE, jump.height), 0);
      jump.update(0.015);
    }
  }
});

test("Varsity Bridge crosses both shores on grade and parapets keep feet out of water", () => {
  const ground = bridgeWalk(lakeTerrain(() => 1));
  const world = { ...buildings, cameraRings: sewall.rings! };
  for (const sign of [-1, 1]) {
    const p = bridgePoint(sign * -17, 0);
    const end = bridgePoint(sign * 17, 0);
    const v = { x: ((end.x - p.x) / 34) * RUN, z: ((end.z - p.z) / 34) * RUN };
    let last = ground(p.x, p.z);
    for (let i = 0; i < 340; i++) {
      advance(p, { ...v }, v, 0.1 / RUN, world);
      const y = ground(p.x, p.z);
      assert(Math.abs(y - last) < 0.09);
      last = y;
    }
    assert(Math.hypot(p.x - end.x, p.z - end.z) < 0.01);
    const center = bridgePoint(0, 0);
    assert.equal(ground(center.x, center.z), deck(0));
    const push = { x: -v.z, z: v.x };
    const start = { ...center };
    advance(center, { ...push }, push, 1, world);
    assert(Math.abs(Math.hypot(center.x - start.x, center.z - start.z) - 1) < 0.001);
    assert.equal(cameraReach(center, Math.atan2(push.x, push.z), world, 6), 6);
  }
  const shore = { x: -285, z: -145 };
  advance(shore, { x: 0, z: RUN }, { x: 0, z: RUN }, 3, world);
  assert(shoreDistance(shore.x, shore.z) > 0.4);
});
test("Sewall west passage opens onto the inner court in both directions", () => {
  for (const sign of [-1, 1]) {
    const p = { x: sign > 0 ? -70 : -34, z: -202.5 };
    const v = { x: sign * RUN, z: 0 };
    advance(p, { ...v }, v, 36 / RUN, buildings);
    assert(Math.abs(p.x - (sign > 0 ? -34 : -70)) < 0.01);
    assert(Math.abs(p.z + 202.5) < 0.01);
  }
});
test("Folsom south approach stops outside the supports and the horseshoe", () => {
  for (const x of [323, 330.2, 336, 341.8, 349]) {
    const p = { x, z: 46 },
      v = { x: 0, z: -RUN };
    advance(p, { ...v }, v, 5, buildings);
    assert(p.z > 33 && p.z < 37);
    advance(p, zero(), { x: 0, z: RUN }, 0.5, buildings);
    assert(p.z > 35);
  }
});

test("new entrances, bronze and pool stop a sprint and allow a retreat", () => {
  for (const [x, z, goal] of [
    [-60.56, 250, 239.2],
    [108.39, -81, -97.77],
    [250.19, -10, -38.28],
    [82.5, -104, -108],
    [263.85, 30, 23.36],
    [258.5, 250, 222.26],
    [501.86, 426, 446.63],
  ]) {
    const p = { x, z },
      v = { x: 0, z: Math.sign(goal - z) * RUN };
    const velocity = zero();
    for (let i = 0; i < 360; i++) advance(p, velocity, v, 1 / 60, buildings);
    assert(Math.abs(p.z - goal) < 0.08, JSON.stringify(p));
    advance(p, velocity, { x: 0, z: -v.z }, 0.5, buildings);
    assert(Math.abs(p.z - goal) > 1.5);
  }
});

test("reverse jump at Baker keeps the sightline outside the projecting door cap", () => {
  const p = { x: 258.5, z: 230 };
  advance(p, zero(), { x: 0, z: -RUN }, 2, buildings);
  const reach = cameraReach(p, Math.PI, buildings, CHASE);
  const pose = followCamera(CHASE, 0.06, reach, 52);
  assert(p.z - pose.back > 221.84 + 0.23);
});

test("historic approaches, field entrances and arts lobbies permit retreat", () => {
  for (const [x, z, tx, tz] of [
    [-125.61, -35, -125.61, -54.7],
    // Guggenheim: up the south steps to the door, and through the open portico on the north.
    [-287.5, 90, -287.5, 66.52],
    [-287.95, 25, -287.95, 48.98],
    [-162.57, 77, -162.57, 109.4],
    // Off the stage of the outdoor theater, to the first bench.
    [-162, 169, -162, 159.33],
    [159.72, 350, 159.72, 339.97],
    // The work fence in front of Farrand Hall.
    [370, 298.08, 377.58, 298.08],
    // ATLAS: a body's width before the tower door as drawn, not half inside it.
    [92.62, 96, 92.62, 101.38],
  ]) {
    const p = { x, z },
      v = { x: Math.sign(tx - x) * RUN, z: Math.sign(tz - z) * RUN };
    // Check 300 ms after first contact, matching the keyboard approach.
    // Continuing to push against a skew wall slides along its tangent.
    const duration = Math.hypot(tx - x, tz - z) / RUN + 0.3;
    advance(p, { ...v }, v, duration, buildings);
    assert(Math.hypot(p.x - tx, p.z - tz) < 0.2, JSON.stringify({ x, z, p }));
    advance(p, zero(), { x: -v.x, z: -v.z }, 0.55, buildings);
    assert(Math.hypot(p.x - tx, p.z - tz) > 1.6);
  }
});

test("new lecture and residence hall entries reach the wall and allow retreat", () => {
  for (const [x, z, tx, tz] of [
    [-350.17, -34, -350.17, -44.17],
    [84, -2.58, 94.47, -2.58],
    [-162.3, 219, -162.3, 205.14],
    [-79.96, 96, -79.96, 107.99],
    [381.2, 173, 381.2, 190.78],
    [373, 388.54, 384.99, 388.54],
    [502.44, 387, 502.44, 400.75],
    [256.6, 360, 256.6, 376.78],
  ]) {
    const p = { x, z },
      v = { x: Math.sign(tx - x) * RUN, z: Math.sign(tz - z) * RUN };
    advance(p, { ...v }, v, Math.hypot(tx - x, tz - z) / RUN + 0.3, buildings);
    assert(Math.hypot(p.x - tx, p.z - tz) < 0.12, JSON.stringify(p));
    advance(p, zero(), { x: -v.x, z: -v.z }, 0.55, buildings);
    assert(Math.hypot(p.x - tx, p.z - tz) > 1.6);
  }
});

test("walls stop a runner where they are drawn, also where the survey puts them metres further back, and porches stay open", () => {
  for (const [name, x, z, tx, tz] of [
    ["CASE, north wall", 18, 232, 18, 236.98],
    ["CASE, west wall", 6, 271.4, 9.68, 271.4],
    ["Imig Music, between two porches", 116, 322.5, 123.18, 322.5],
    ["Imig Music, into a porch", 116, 319.8, 125.58, 319.8],
    ["CASE, into the south porch", 24.8, 300, 24.8, 289.72],
    ["CASE, across the plaza to the terrace", 47, 236, 47, 282.58],
    ["Carlson, into the porch", 168, -84, 177.53, -84],
    ["Carlson, side wall of the great stair", 167, -88, 167, -88.95],
    ["Hill, rail of the alley stair", -441, 67, -441, 65.51],
    ["OB1, up on a landing", -246, -234, -233.5, -234],
    ["Continuing Education, chimney that starts below the ground", -276, -235, -281.68, -235],
  ] as const) {
    const p = { x, z }, v = { x: Math.sign(tx - x) * RUN, z: Math.sign(tz - z) * RUN };
    advance(p, { ...v }, v, Math.hypot(tx - x, tz - z) / RUN + 0.5, buildings);
    assert(Math.hypot(p.x - tx, p.z - tz) < 0.3, name + " " + JSON.stringify(p));
  }
});

test("nobody is lifted or dropped a storey in one step where stairs, porches and footbridges stand above the ground", () => {
  for (const [name, x, z] of [
    ["bridge over the area at the Integrated Teaching and Learning Laboratory", 778.8, 215.5],
    ["the same bridge, south-west corner", 778.8, 217.8],
    ["alley stair on the Hill", -440.7, 64.9],
    ["Carlson, behind the arches", 175, -84],
    ["UMC, corner of the south terrace", -20.4, 256.9],
    ["Phi Kappa Psi, head of the back stair", -597, -245.1],
    ["19th Street bridge, bend", 114.6, -250.5],
    ["19th Street bridge, south end", 87, -340.6],
    ["22nd Street bridge, north end", 449.2, -237],
    ["22nd Street bridge, bend", 413.6, -259],
    ["22nd Street bridge, lower bend", 397.2, -296.6],
  ] as const) {
    for (let i = 0; i < 24; i++) {
      const [east, south] = [Math.cos((i * Math.PI) / 12), Math.sin((i * Math.PI) / 12)];
      const p = { x: x - east * 3.5, z: z - south * 3.5 }, v = { x: east * RUN, z: south * RUN };
      if (resolve({ ...p }, campusWorld, BODY_RADIUS)) continue;
      for (let y = testGround(p.x, p.z), t = 0; t < 1; t += 1 / 60) {
        advance(p, { ...v }, v, 1 / 60, campusWorld);
        const next = testGround(p.x, p.z);
        assert(Math.abs(next - y) < 1, `${name}: ${y.toFixed(2)} to ${next.toFixed(2)} at ${p.x.toFixed(2)}, ${p.z.toFixed(2)}`);
        y = next;
      }
    }
  }
});

test("turning round at a low door keeps the camera under the roof of the porch, on foot and on a ride", () => {
  for (const [name, x, z, [west, east, north, south], roof] of [
    ["Willard", 384.5, 388.8, [384.2, 385.6, 387.8, 391.1], 2.22],
    ["Buchanan", -225.4, 165.6, [-226, -223.4, 163.3, 167.9], 9.55],
    ["Hallett", 502.4, 416.8, [486.4, 518.1, 416.2, 417.2], -1.32],
    ["Duane D-Wing", 223, 94.9, [209.2, 240.4, 91, 98], -1.7],
    ["Mathematics, a walk cut into the building", 554, 107.4, [551, 557, 105.4, 108.4], -5.9],
  ] as const) {
    let under = 0;
    const shoulder = createShoulder(buildings), lens = new PerspectiveCamera(55);
    const ride = createRideCamera({ ...buildings, elevationAt: testGround, topAt: () => -Infinity }, { matches: true });
    for (let i = 0; i < 24; i++) {
      const yaw = (i * Math.PI) / 12, floor = testGround(x, z);
      const eye = walkView({ x, z }, floor, 0, yaw, CHASE, 0, cameraReach({ x, z }, yaw, buildings, CHASE), 55, testGround, shoulder);
      const riding = (high: number, low: boolean) => ride.follow(lens, 0.02, { focus: { x, y: floor + high, z }, yaw, tilt: 0, arm: CHASE, pace: 0, high, low, lean: 0 });
      riding(6, false);
      assert(lens.position.y > floor + 6, `${name}: a roof pulls the lens down to ${lens.position.y.toFixed(2)} behind a flyer above it`);
      riding(0, true);
      assert(lens.position.distanceTo({ x: eye.x, y: floor + eye.up, z: eye.z }) < 0.01, `${name}: a rider sees from ${lens.position.toArray().map((v) => v.toFixed(2))}`);
      if (eye.x < west || eye.x > east || eye.z < north || eye.z > south) continue;
      under++;
      assert(floor + eye.up < roof, `${name}: lens at ${(floor + eye.up).toFixed(2)}`);
    }
    assert(under > 5, name + " " + under);
  }
});

test("running away from a door under a low roof and turning round there, the view stays level and the head never fills it", () => {
  const P = Math.PI;
  // Each door with the way out of it.
  for (const [name, x, z, out] of [
    ["Buchanan", -225.48, 164.88, -P / 2],
    ["Hale", -350.17, -44.17, P],
    ["Ramaley", 94.48, -2.58, P / 2],
    ["Willard", 385.01, 388.54, P / 2],
    ["Hallett", 502.44, 400.75, 0],
    ["Duane D-Wing", 223, 94.9, P],
  ] as const) {
    const shoulder = createShoulder(buildings);
    const pitchAt = (px: number, pz: number, yaw: number, clear = MAX_ZOOM) => {
      const p = { x: px, z: pz }, free = Math.min(clear, cameraReach(p, yaw, buildings, CHASE));
      const eye = walkView(p, testGround(px, pz), 0, yaw, CHASE, 0.06, free, 55, testGround, shoulder);
      const to = [px - eye.x, 1.64 - eye.up, pz - eye.z], away = Math.hypot(...to), level = Math.cos(eye.pitch);
      const off = Math.acos((-Math.sin(yaw) * level * to[0] + Math.sin(eye.pitch) * to[1] - Math.cos(yaw) * level * to[2]) / away);
      assert(away > 1.1 || off - Math.asin(0.15 / away) > 0.09, `${name}: the head covers the middle from ${away.toFixed(2)} m`);
      return eye.pitch;
    };
    let last = pitchAt(x, z, out), clear = cameraReach({ x, z }, out, buildings, CHASE);
    for (let i = 1; i <= 50; i++) {
      const px = x - Math.sin(out) * i * 0.1, pz = z - Math.cos(out) * i * 0.1;
      // The lens follows a runner late, up to a metre away from the wall.
      clear += (cameraReach({ x: px, z: pz }, out, buildings, CHASE) - clear) * 0.1;
      const pitch = pitchAt(px, pz, out, clear);
      assert(Math.abs(pitch - last) < 0.05, `${name}: from ${last.toFixed(2)} to ${pitch.toFixed(2)} at ${(i / 10).toFixed(1)} m`);
      last = pitch;
    }
    for (let i = 0; i < 360; i++) {
      const pitch = pitchAt(x, z, (i * P) / 180);
      assert(pitch > -0.12 && pitch < 0.12, `${name}: ${pitch.toFixed(2)} at ${i} degrees`);
    }
  }
});

test("benches and bicycle racks stop a runner, and the camera stays behind whoever stands beside them", () => {
  for (const [name, x, z, tx, tz] of [
    ["bench at Norlin", -36, -4.9, -38.94, -4.9],
    ["bicycle rack north of Norlin", 9.32, -76.13, 5.54, -76.13],
  ] as const) {
    const p = { x, z }, v = { x: -RUN, z: 0 };
    advance(p, { ...v }, v, 1, buildings);
    assert(Math.hypot(p.x - tx, p.z - tz) < 0.3, name + " " + JSON.stringify(p));
    for (let i = 0; i < 24; i++) assert.equal(cameraReach(p, (i * Math.PI) / 12, buildings, CHASE), CHASE, name);
  }
});

test("Trumbo basin edges and parked vehicles stop a runner while adjacent aisles stay open", () => {
  const parked: { x: number; z: number }[][] = [];
  const noop = () => {};
  parking(() => 0, noop, noop, parked);
  assert.equal(parked.length, 39);
  assert(parked.slice(30).every((ring) => ring.every((point) => point.z > 462)));
  const obstacles = { ...empty, rings: [...parked, basinRing.map(([x, z]) => ({ x, z }))] };
  for (const [x, z, end] of [
    [-89, 154.74, -79.65],
    [60, 332.375, 64.12],
  ]) {
    const p = { x, z },
      v = { x: RUN, z: 0 };
    advance(p, { ...v }, v, 3, obstacles);
    assert(Math.abs(p.x - end) < 0.04);
    advance(p, zero(), { x: -RUN, z: 0 }, 0.6, obstacles);
    assert(p.x < end - 1.5);
  }
  const p = { x: 75, z: 330 };
  advance(p, { x: 0, z: RUN }, { x: 0, z: RUN }, 8, obstacles);
  assert(p.z > 370 && p.x === 75);
});
